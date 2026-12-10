const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const identificador = (valor) => `\`${String(valor).replace(/`/g, '``')}\``;

async function possuiColuna(conexao, tabela, coluna) {
  const [colunas] = await conexao.query(
    `SELECT COUNT(*) AS quantidade
     FROM information_schema.columns
     WHERE table_schema = DATABASE()
       AND table_name = ?
       AND column_name = ?`,
    [tabela, coluna]
  );
  return colunas[0].quantidade > 0;
}

async function adicionarColunaSeNecessario(conexao, tabela, coluna, definicao) {
  if (!(await possuiColuna(conexao, tabela, coluna))) {
    await conexao.query(
      `ALTER TABLE ${identificador(tabela)} ADD COLUMN ${identificador(coluna)} ${definicao}`
    );
  }
}

async function migrarEquipamentosLegados(conexao) {
  const colunasLegadas = {
    nome: await possuiColuna(conexao, 'equipamentos', 'nome'),
    categoria: await possuiColuna(conexao, 'equipamentos', 'id_categoria'),
    quantidade: await possuiColuna(conexao, 'equipamentos', 'quantidade_total'),
    descricao: await possuiColuna(conexao, 'equipamentos', 'descricao')
  };
  const legado = Object.values(colunasLegadas).some(Boolean);

  if (!legado) {
    await adicionarColunaSeNecessario(
      conexao,
      'equipamentos',
      'ativo',
      'TINYINT(1) NOT NULL DEFAULT 1'
    );
    return;
  }

  await adicionarColunaSeNecessario(conexao, 'equipamentos', 'id_modelo', 'INT NULL');
  await adicionarColunaSeNecessario(
    conexao,
    'equipamentos',
    'numero_serie',
    'VARCHAR(100) NULL'
  );
  await adicionarColunaSeNecessario(
    conexao,
    'equipamentos',
    'observacao',
    'TEXT NULL'
  );
  await adicionarColunaSeNecessario(
    conexao,
    'equipamentos',
    'ativo',
    'TINYINT(1) NOT NULL DEFAULT 1'
  );

  if (colunasLegadas.nome && colunasLegadas.categoria) {
    const [indicesNome] = await conexao.query(
      `SELECT DISTINCT index_name
       FROM information_schema.statistics
       WHERE table_schema = DATABASE()
         AND table_name = 'equipamentos'
         AND column_name = 'nome'
         AND non_unique = 0
         AND index_name <> 'PRIMARY'`
    );
    for (const { index_name: nomeIndice } of indicesNome) {
      await conexao.query(
        `ALTER TABLE equipamentos DROP INDEX ${identificador(nomeIndice)}`
      );
    }

    await conexao.beginTransaction();
    const [modelosLegados] = await conexao.query(
      `SELECT DISTINCT nome, id_categoria
       FROM equipamentos
       WHERE id_modelo IS NULL AND id_categoria IS NOT NULL`
    );
    for (const modelo of modelosLegados) {
      await conexao.query(
        `INSERT IGNORE INTO modelos (nome, descricao, id_categoria)
         VALUES (?, NULL, ?)`,
        [modelo.nome, modelo.id_categoria]
      );
    }
    await conexao.query(
      `UPDATE equipamentos e
       INNER JOIN modelos m
         ON m.nome = e.nome AND m.id_categoria = e.id_categoria
       SET e.id_modelo = m.id_modelo
       WHERE e.id_modelo IS NULL`
    );
  }

  if (colunasLegadas.descricao) {
    await conexao.query(
      `UPDATE equipamentos
       SET observacao = descricao
       WHERE observacao IS NULL AND descricao IS NOT NULL`
    );
  }

  if (colunasLegadas.nome && colunasLegadas.categoria) {
    const [equipamentos] = await conexao.query(
      `SELECT id_equipamento, id_modelo, numero_serie, observacao, situacao,
              ativo${colunasLegadas.quantidade ? ', quantidade_total' : ''}
       FROM equipamentos
       ORDER BY id_equipamento`
    );
    const unidadesPorEquipamento = new Map();
    const situacoesOriginais = new Map();

    for (const equipamento of equipamentos) {
      if (!equipamento.id_modelo) {
        throw new Error(
          `Não foi possível associar o equipamento ${equipamento.id_equipamento} a um modelo/categoria.`
        );
      }

      const quantidade = Math.max(1, Number(equipamento.quantidade_total) || 1);
      const idOriginal = equipamento.id_equipamento;
      const idsUnidades = [idOriginal];
      const serialOriginal = equipamento.numero_serie ||
        `LEG-${idOriginal}-1`;

      await conexao.query(
        `UPDATE equipamentos
         SET numero_serie = ?
         WHERE id_equipamento = ?`,
        [serialOriginal, idOriginal]
      );

      for (let indice = 2; indice <= quantidade; indice += 1) {
        const serial = `LEG-${idOriginal}-${indice}`;
        const situacao = equipamento.situacao === 'Baixado'
          ? 'Baixado'
          : equipamento.situacao === 'Em Manutenção'
            ? 'Em Manutenção'
            : 'Disponível';
        const colunas = [
          'numero_serie',
          'observacao',
          'situacao',
          'ativo',
          'id_modelo'
        ];
        const valores = [
          serial,
          equipamento.observacao,
          situacao,
          equipamento.ativo,
          equipamento.id_modelo
        ];

        if (colunasLegadas.nome) {
          colunas.push('nome');
          const [[origem]] = await conexao.query(
            'SELECT nome FROM equipamentos WHERE id_equipamento = ?',
            [idOriginal]
          );
          valores.push(origem.nome);
        }
        if (colunasLegadas.categoria) {
          colunas.push('id_categoria');
          const [[origem]] = await conexao.query(
            'SELECT id_categoria FROM equipamentos WHERE id_equipamento = ?',
            [idOriginal]
          );
          valores.push(origem.id_categoria);
        }

        const [insercao] = await conexao.query(
          `INSERT INTO equipamentos (${colunas.map(identificador).join(', ')})
           VALUES (${colunas.map(() => '?').join(', ')})`,
          valores
        );
        idsUnidades.push(insercao.insertId);
      }

      unidadesPorEquipamento.set(idOriginal, idsUnidades);
      situacoesOriginais.set(idOriginal, equipamento);
    }

    const idsAtivosLocados = new Set();
    for (const [idEquipamento, idsUnidades] of unidadesPorEquipamento) {
      const [locacoes] = await conexao.query(
        `SELECT le.id_locacao, le.quantidade, l.situacao
         FROM locacao_equipamentos le
         INNER JOIN locacoes l ON l.id_locacao = le.id_locacao
         WHERE le.id_equipamento = ?
         ORDER BY (l.situacao = 'Ativa') DESC, le.id_locacao`,
        [idEquipamento]
      );
      let proximaUnidadeAtiva = 0;

      for (const locacao of locacoes) {
        const quantidade = Math.max(1, Number(locacao.quantidade) || 1);
        const unidades = locacao.situacao === 'Ativa'
          ? idsUnidades.slice(proximaUnidadeAtiva, proximaUnidadeAtiva + quantidade)
          : idsUnidades.slice(0, quantidade);
        if (unidades.length < quantidade) {
          throw new Error(
            `O estoque do equipamento ${idEquipamento} é menor que as quantidades em locações ativas.`
          );
        }
        if (locacao.situacao === 'Ativa') {
          proximaUnidadeAtiva += quantidade;
          unidades.forEach((id) => idsAtivosLocados.add(id));
        }

        await conexao.query(
          `DELETE FROM locacao_equipamentos
           WHERE id_locacao = ? AND id_equipamento = ?`,
          [locacao.id_locacao, idEquipamento]
        );
        for (const idUnidade of unidades) {
          await conexao.query(
            `INSERT INTO locacao_equipamentos
             (id_locacao, id_equipamento, quantidade)
             VALUES (?, ?, 1)`,
            [locacao.id_locacao, idUnidade]
          );
        }
      }
    }

    for (const [idEquipamento, idsUnidades] of unidadesPorEquipamento) {
      const origem = situacoesOriginais.get(idEquipamento);
      for (const idUnidade of idsUnidades) {
        let situacao = 'Disponível';
        if (!origem.ativo || origem.situacao === 'Baixado') {
          situacao = 'Baixado';
        } else if (idsAtivosLocados.has(idUnidade)) {
          situacao = 'Locado';
        } else if (origem.situacao === 'Em Manutenção') {
          situacao = 'Em Manutenção';
        }
        await conexao.query(
          `UPDATE equipamentos SET situacao = ?, ativo = ? WHERE id_equipamento = ?`,
          [situacao, situacao === 'Baixado' ? 0 : origem.ativo, idUnidade]
        );
      }
    }
  } else {
    const [semModelo] = await conexao.query(
      `SELECT id_equipamento
       FROM equipamentos
       WHERE id_modelo IS NULL
       LIMIT 1`
    );
    if (semModelo.length > 0) {
      throw new Error(
        `O equipamento ${semModelo[0].id_equipamento} não possui modelo associado.`
      );
    }
  }

  const [semSerie] = await conexao.query(
    `SELECT id_equipamento
     FROM equipamentos
     WHERE numero_serie IS NULL OR numero_serie = ''
     LIMIT 1`
  );
  if (semSerie.length > 0) {
    throw new Error(
      `O equipamento ${semSerie[0].id_equipamento} não possui número de série.`
    );
  }

  if (colunasLegadas.nome && colunasLegadas.categoria) {
    await conexao.commit();
  }

  const [chavesEstrangeiras] = await conexao.query(
    `SELECT constraint_name
     FROM information_schema.key_column_usage
     WHERE table_schema = DATABASE()
       AND table_name = 'equipamentos'
       AND column_name = 'id_categoria'
       AND referenced_table_name IS NOT NULL`
  );
  for (const { constraint_name: nomeConstraint } of chavesEstrangeiras) {
    await conexao.query(
      `ALTER TABLE equipamentos DROP FOREIGN KEY ${identificador(nomeConstraint)}`
    );
  }

  for (const coluna of [
    'nome',
    'id_categoria',
    'quantidade_total',
    'quantidade_disponivel',
    'descricao'
  ]) {
    if (await possuiColuna(conexao, 'equipamentos', coluna)) {
      await conexao.query(
        `ALTER TABLE equipamentos DROP COLUMN ${identificador(coluna)}`
      );
    }
  }

  await conexao.query(
    `ALTER TABLE equipamentos
     MODIFY id_modelo INT NOT NULL,
     MODIFY numero_serie VARCHAR(100) NOT NULL`
  );

  const [indicesSerie] = await conexao.query(
    `SELECT COUNT(*) AS quantidade
     FROM information_schema.statistics
     WHERE table_schema = DATABASE()
       AND table_name = 'equipamentos'
       AND column_name = 'numero_serie'
       AND non_unique = 0`
  );
  if (indicesSerie[0].quantidade === 0) {
    await conexao.query(
      'ALTER TABLE equipamentos ADD UNIQUE KEY uq_equipamento_numero_serie (numero_serie)'
    );
  }

  const [fkModelo] = await conexao.query(
    `SELECT COUNT(*) AS quantidade
     FROM information_schema.key_column_usage
     WHERE table_schema = DATABASE()
       AND table_name = 'equipamentos'
       AND column_name = 'id_modelo'
       AND referenced_table_name = 'modelos'`
  );
  if (fkModelo[0].quantidade === 0) {
    await conexao.query(
      `ALTER TABLE equipamentos
       ADD CONSTRAINT fk_equipamento_modelo
       FOREIGN KEY (id_modelo) REFERENCES modelos(id_modelo)`
    );
  }
}

async function migrate() {
  const fresh = process.argv.includes('--fresh');
  const dbName = process.env.DB_NAME;

  if (!/^\w+$/.test(dbName || '')) {
    throw new Error('DB_NAME inválido ou não definido no .env.');
  }

  const sql = fs
    .readFileSync(path.join(__dirname, '..', 'eventpro.sql'), 'utf8')
    .replace(/^\s*CREATE DATABASE[^;]*;/im, '')
    .replace(/^\s*USE\s+[^;]*;/im, '');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    multipleStatements: true
  });

  try {
    if (fresh) {
      await connection.query(`DROP DATABASE IF EXISTS ${identificador(dbName)}`);
    }

    await connection.query(
      `CREATE DATABASE IF NOT EXISTS ${identificador(dbName)} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await connection.query(`USE ${identificador(dbName)}`);
    await connection.query(sql);
    await connection.query(
      `CREATE TABLE IF NOT EXISTS password_reset_tokens (
        token_hash CHAR(64) NOT NULL PRIMARY KEY,
        id_usuario INT NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_password_reset_tokens_usuario (id_usuario),
        CONSTRAINT fk_password_reset_usuario
          FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
          ON DELETE CASCADE
      )`
    );
    await connection.query(
      `ALTER TABLE contas_pagar
       MODIFY situacao ENUM('Pendente', 'Parcial', 'Paga', 'Cancelada')
       NOT NULL DEFAULT 'Pendente'`
    );
    await connection.query(
      `ALTER TABLE parcelas_pagar
       MODIFY situacao ENUM('Pendente', 'Parcial', 'Paga', 'Cancelada')
       NOT NULL DEFAULT 'Pendente'`
    );
    await adicionarColunaSeNecessario(
      connection,
      'modelos',
      'preco',
      'DECIMAL(10, 2) NOT NULL DEFAULT 0.00'
    );
    await adicionarColunaSeNecessario(
      connection,
      'modelos',
      'taxa_manutencao',
      'DECIMAL(10, 2) NOT NULL DEFAULT 0.00'
    );
    await adicionarColunaSeNecessario(
      connection,
      'modelos',
      'id_fornecedor',
      'INT NULL'
    );
    const [fkModeloFornecedor] = await connection.query(
      `SELECT COUNT(*) AS quantidade
       FROM information_schema.key_column_usage
       WHERE table_schema = DATABASE()
         AND table_name = 'modelos'
         AND column_name = 'id_fornecedor'
         AND referenced_table_name = 'fornecedores'`
    );
    if (fkModeloFornecedor[0].quantidade === 0) {
      await connection.query(
        `ALTER TABLE modelos
         ADD CONSTRAINT fk_modelo_fornecedor
         FOREIGN KEY (id_fornecedor) REFERENCES fornecedores(id_fornecedor)`
      );
    }
    await adicionarColunaSeNecessario(
      connection,
      'locacao_equipamentos',
      'data_devolucao',
      'DATETIME NULL'
    );
    await adicionarColunaSeNecessario(
      connection,
      'locacao_equipamentos',
      'observacao_devolucao',
      'TEXT NULL'
    );
    await adicionarColunaSeNecessario(
      connection,
      'locacao_equipamentos',
      'situacao_devolucao',
      'VARCHAR(30) NULL'
    );
    await migrarEquipamentosLegados(connection);
    await connection.query(
      `INSERT INTO manutencoes
       (id_equipamento, taxa_manutencao, observacao, data_inicio)
       SELECT e.id_equipamento, m.taxa_manutencao, e.observacao, CURRENT_TIMESTAMP
       FROM equipamentos e
       INNER JOIN modelos m ON m.id_modelo = e.id_modelo
       WHERE e.ativo = 1
         AND e.situacao = 'Em Manutenção'
         AND NOT EXISTS (
           SELECT 1
           FROM manutencoes mt
           WHERE mt.id_equipamento = e.id_equipamento
             AND mt.data_conclusao IS NULL
         )`
    );

    console.log(`Migration concluída no banco "${dbName}".`);
  } finally {
    await connection.end();
  }
}

migrate().catch((error) => {
  console.error('Erro na migration:', error.message);
  process.exit(1);
});
