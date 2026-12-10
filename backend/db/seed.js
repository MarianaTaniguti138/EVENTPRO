
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/db');
const contasPagarService = require('../services/contasPagarService');

async function parcelarContaDeExemplo(conexao, idConta, primeiroVencimento) {
  const [[{ pagamentos }]] = await conexao.query(
    `SELECT COUNT(pg.id_pagamento) AS pagamentos
     FROM parcelas_pagar pp
     LEFT JOIN pagamentos_pagar pg ON pg.id_parcela = pp.id_parcela
     WHERE pp.id_conta = ?`,
    [idConta]
  );
  if (Number(pagamentos) > 0) return;

  const [[conta]] = await conexao.query(
    'SELECT valor_total FROM contas_pagar WHERE id_conta = ?',
    [idConta]
  );
  if (!conta) throw new Error(`Conta de exemplo ${idConta} não encontrada.`);

  const totalCentavos = Math.round(Number(conta.valor_total) * 100);
  if (totalCentavos < 2) {
    throw new Error('O valor da conta de exemplo não permite duas parcelas.');
  }

  await conexao.query('DELETE FROM parcelas_pagar WHERE id_conta = ?', [idConta]);

  const valorPrimeiraParcela = Math.floor(totalCentavos / 2);
  const valorSegundaParcela = totalCentavos - valorPrimeiraParcela;
  const [[datas]] = await conexao.query(
    `SELECT ? AS primeira, DATE_ADD(?, INTERVAL 1 MONTH) AS segunda`,
    [primeiroVencimento, primeiroVencimento]
  );
  const [primeiraParcela] = await conexao.query(
    `INSERT INTO parcelas_pagar
     (id_conta, numero_parcela, valor, data_vencimento, situacao)
     VALUES (?, 1, ?, ?, 'Pendente')`,
    [idConta, valorPrimeiraParcela / 100, datas.primeira]
  );
  await conexao.query(
    `INSERT INTO parcelas_pagar
     (id_conta, numero_parcela, valor, data_vencimento, situacao)
     VALUES (?, 2, ?, ?, 'Pendente')`,
    [idConta, valorSegundaParcela / 100, datas.segunda]
  );
  await conexao.query(
    `INSERT INTO pagamentos_pagar
     (id_parcela, data_pagamento, valor_pago, forma_pagamento)
     VALUES (?, CURRENT_DATE(), ?, 'Pix')`,
    [primeiraParcela.insertId, valorPrimeiraParcela / 100]
  );
  await conexao.query(
    `UPDATE parcelas_pagar SET situacao = 'Paga' WHERE id_parcela = ?`,
    [primeiraParcela.insertId]
  );
  await conexao.query(
    `UPDATE contas_pagar SET situacao = 'Parcial' WHERE id_conta = ?`,
    [idConta]
  );
}

async function criarExemplosDeLocacaoEManutencao(conexao, idAdministrador) {
  const [[cliente]] = await conexao.query(
    'SELECT id_cliente FROM clientes WHERE cpf_cnpj = ? LIMIT 1',
    ['12345678901']
  );
  if (!cliente) throw new Error('Cliente de exemplo Ana Souza não encontrado.');

  const [[equipamentoLocacao]] = await conexao.query(
    `SELECT e.id_equipamento, e.situacao, e.ativo, m.preco
     FROM equipamentos e
     INNER JOIN modelos m ON m.id_modelo = e.id_modelo
     WHERE e.numero_serie = ?
     LIMIT 1`,
    ['EVP-DEMO-LOC-001']
  );
  if (!equipamentoLocacao) {
    throw new Error('Equipamento de exemplo EVP-DEMO-LOC-001 não encontrado.');
  }

  const [[locacaoExistente]] = await conexao.query(
    `SELECT l.id_locacao, l.data_prevista_devolucao
     FROM locacoes l
     INNER JOIN locacao_equipamentos le ON le.id_locacao = l.id_locacao
     WHERE le.id_equipamento = ?
     LIMIT 1`,
    [equipamentoLocacao.id_equipamento]
  );

  let idLocacaoExemplo = locacaoExistente?.id_locacao;
  if (!locacaoExistente) {
    if (!equipamentoLocacao.ativo || equipamentoLocacao.situacao !== 'Disponível') {
      throw new Error(
        'O equipamento EVP-DEMO-LOC-001 precisa estar disponível para criar a locação de exemplo.'
      );
    }

    const [locacao] = await conexao.query(
      `INSERT INTO locacoes
       (id_cliente, id_usuario, data_retirada, data_prevista_devolucao)
       VALUES (?, ?, CURRENT_DATE(), DATE_ADD(CURRENT_DATE(), INTERVAL 7 DAY))`,
      [cliente.id_cliente, idAdministrador]
    );
    idLocacaoExemplo = locacao.insertId;
    await conexao.query(
      `INSERT INTO locacao_equipamentos
       (id_locacao, id_equipamento, quantidade)
       VALUES (?, ?, 1)`,
      [locacao.insertId, equipamentoLocacao.id_equipamento]
    );
    await conexao.query(
      `UPDATE equipamentos SET situacao = 'Locado' WHERE id_equipamento = ?`,
      [equipamentoLocacao.id_equipamento]
    );
    await conexao.query(
      `INSERT INTO movimentacoes_equipamentos
       (id_equipamento, id_usuario, id_locacao, tipo, quantidade)
       VALUES (?, ?, ?, 'Retirada', 1)`,
      [equipamentoLocacao.id_equipamento, idAdministrador, locacao.insertId]
    );

    const [[dadosLocacao]] = await conexao.query(
      'SELECT data_prevista_devolucao FROM locacoes WHERE id_locacao = ?',
      [locacao.insertId]
    );
    const idConta = await contasPagarService.criarContaAutomatica(conexao, {
      origem: 'Locação',
      descricao: `Locação de exemplo #${locacao.insertId}`,
      valorCentavos: Math.round(Number(equipamentoLocacao.preco) * 100),
      idLocacao: locacao.insertId,
      vencimento: dadosLocacao.data_prevista_devolucao
    });
    await parcelarContaDeExemplo(
      conexao,
      idConta,
      dadosLocacao.data_prevista_devolucao
    );
  }

  const [[equipamentoManutencao]] = await conexao.query(
    `SELECT e.id_equipamento, e.situacao, e.ativo, m.taxa_manutencao
     FROM equipamentos e
     INNER JOIN modelos m ON m.id_modelo = e.id_modelo
     WHERE e.numero_serie = ?
     LIMIT 1`,
    ['EVP-SOM-003']
  );
  if (!equipamentoManutencao) {
    throw new Error('Equipamento de exemplo EVP-SOM-003 não encontrado.');
  }

  let [[manutencao]] = await conexao.query(
    `SELECT id_manutencao, id_locacao, taxa_manutencao
     FROM manutencoes
     WHERE id_equipamento = ? AND data_conclusao IS NULL
     ORDER BY id_manutencao DESC
     LIMIT 1`,
    [equipamentoManutencao.id_equipamento]
  );
  let manutencaoHistorica = false;
  if (!manutencao) {
    const [[manutencaoAnterior]] = await conexao.query(
      `SELECT id_manutencao, id_locacao, taxa_manutencao
       FROM manutencoes
       WHERE id_equipamento = ?
       ORDER BY id_manutencao DESC
       LIMIT 1`,
      [equipamentoManutencao.id_equipamento]
    );
    if (manutencaoAnterior) {
      manutencao = manutencaoAnterior;
      manutencaoHistorica = true;
    }

    if (!manutencao && (
      !equipamentoManutencao.ativo ||
      equipamentoManutencao.situacao !== 'Em Manutenção'
    )) {
      throw new Error('O equipamento EVP-SOM-003 precisa estar em manutenção.');
    }

    if (!manutencao) {
      const [resultadoManutencao] = await conexao.query(
        `INSERT INTO manutencoes
         (id_equipamento, id_locacao, id_usuario, taxa_manutencao, observacao)
         VALUES (?, ?, ?, ?, ?)`,
        [
          equipamentoManutencao.id_equipamento,
          idLocacaoExemplo,
          idAdministrador,
          equipamentoManutencao.taxa_manutencao,
          'Exemplo de manutenção pendente gerado pelo seed.'
        ]
      );
      manutencao = {
        id_manutencao: resultadoManutencao.insertId,
        id_locacao: idLocacaoExemplo,
        taxa_manutencao: equipamentoManutencao.taxa_manutencao
      };
    }
  }

  if (Number(manutencao.id_locacao) !== Number(idLocacaoExemplo)) {
    await conexao.query(
      'UPDATE manutencoes SET id_locacao = ? WHERE id_manutencao = ?',
      [idLocacaoExemplo, manutencao.id_manutencao]
    );
    manutencao.id_locacao = idLocacaoExemplo;
  }

  const [[contaManutencao]] = await conexao.query(
    'SELECT id_conta FROM contas_pagar WHERE id_manutencao = ? LIMIT 1',
    [manutencao.id_manutencao]
  );
  if (!contaManutencao) {
    if (manutencaoHistorica) return;
    if (
      Number(manutencao.taxa_manutencao) !==
      Number(equipamentoManutencao.taxa_manutencao)
    ) {
      await conexao.query(
        'UPDATE manutencoes SET taxa_manutencao = ? WHERE id_manutencao = ?',
        [equipamentoManutencao.taxa_manutencao, manutencao.id_manutencao]
      );
      manutencao.taxa_manutencao = equipamentoManutencao.taxa_manutencao;
    }

    await contasPagarService.criarContaAutomatica(conexao, {
      origem: 'Manutenção',
      descricao: `Manutenção de exemplo #${manutencao.id_manutencao}`,
      valorCentavos: Math.round(Number(manutencao.taxa_manutencao) * 100),
      idManutencao: manutencao.id_manutencao
    });
  }
}

async function seed() {
  const conexao = await pool.getConnection();

  try {
    await conexao.beginTransaction();

    const senhaHash = await bcrypt.hash('123456', 10);

    const usuarios = [
      ['Administrador', 'admin@eventpro.com', 'Administrador', '(18) 99999-0001'],
      ['Atendente', 'atendimento@eventpro.com', 'Atendimento', '(18) 99999-0002'],
      ['Logística', 'logistica@eventpro.com', 'Logística', '(18) 99999-0003']
    ];

    // Criar ou localizar os funcionários
    for (const [nome, email, nivel, telefone] of usuarios) {
      const [funcionariosExistentes] = await conexao.query(
        `SELECT id_funcionario
         FROM funcionarios
         WHERE nome = ? AND cargo = ?
         LIMIT 1`,
        [nome, nivel]
      );

      let idFuncionario;

      if (funcionariosExistentes.length > 0) {
        idFuncionario = funcionariosExistentes[0].id_funcionario;
      } else {
        const [resultadoFuncionario] = await conexao.query(
          `INSERT INTO funcionarios (nome, cargo, telefone)
           VALUES (?, ?, ?)`,
          [nome, nivel, telefone]
        );
        idFuncionario = resultadoFuncionario.insertId;
      }

      // Criar usuário ou associar funcionário ao usuário existente
      await conexao.query(
        `INSERT INTO usuarios
         (nome, email, senha_hash, nivel_acesso, id_funcionario)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         nome = VALUES(nome),
         senha_hash = VALUES(senha_hash),
         nivel_acesso = VALUES(nivel_acesso),
         id_funcionario = COALESCE(id_funcionario, VALUES(id_funcionario))`,
        [nome, email, senhaHash, nivel, idFuncionario]
      );
    }

    const [administradores] = await conexao.query(
      'SELECT id_usuario FROM usuarios WHERE email = ? LIMIT 1',
      ['admin@eventpro.com']
    );
    const idAdministrador = administradores[0]?.id_usuario;
    if (!idAdministrador) {
      throw new Error('Usuário administrador de exemplo não encontrado.');
    }

    // Categorias
    const categorias = [
      ['Som', 'Caixas, mesas e microfones'],
      ['Iluminação', 'Refletores e efeitos'],
      ['Mobiliário', 'Mesas, cadeiras e tendas'],
      ['Decoração', 'Itens decorativos'],
      ['Equipamentos de áudio', 'Equipamentos de áudio para eventos']
    ];

    for (const [nome, descricao] of categorias) {
      await conexao.query(
        `INSERT IGNORE INTO categorias (nome, descricao)
         VALUES (?, ?)`,
        [nome, descricao]
      );
    }

    // Fornecedores
    await conexao.query(
      `INSERT IGNORE INTO fornecedores
       (nome, cnpj, telefone, email)
       VALUES
       (?, ?, ?, ?),
       (?, ?, ?, ?),
       (?, ?, ?, ?),
       (?, ?, ?, ?)`,
      [
        'Som & Cia Distribuidora',
        '11.111.111/0001-11',
        '(11) 3000-0001',
        'contato@somecia.com',
        'LuzMax Equipamentos',
        '22.222.222/0001-22',
        '(11) 3000-0002',
        'vendas@luzmax.com',
        'Decorações Primavera',
        '33.333.333/0001-33',
        '(18) 3000-0003',
        'comercial@decorprimavera.com',
        'Móveis para Eventos',
        '44.444.444/0001-44',
        '(18) 3000-0004',
        'contato@moveisparaeventos.com'
      ]
    );

    // Clientes
    await conexao.query(
      `INSERT IGNORE INTO clientes
       (nome, cpf_cnpj, telefone, email, endereco)
       VALUES
       (?, ?, ?, ?, ?),
       (?, ?, ?, ?, ?),
       (?, ?, ?, ?, ?)`,
      [
        'Ana Souza',
        '12345678901',
        '(18) 98888-0001',
        'ana.souza@email.com',
        'Rua das Flores, 100 - Presidente Prudente/SP',
        'Carlos Mendes',
        '98765432100',
        '(18) 98888-0002',
        'carlos.mendes@email.com',
        'Av. Brasil, 250 - Presidente Prudente/SP',
        'Festa & Eventos Ltda',
        '44556677000188',
        '(18) 98888-0003',
        'contato@festaeventos.com',
        'Rua do Comércio, 45 - Presidente Prudente/SP'
      ]
    );

    // Modelos e unidades de equipamentos
    const equipamentos = [
      ['Caixa de Som', 'Caixa amplificada de 500W', 80.00, 40.00, 'Disponível', 'Som', 'EVP-SOM-001'],
      ['Microfone Sem Fio', 'Microfone sem fio UHF', 35.00, 20.00, 'Disponível', 'Som', 'EVP-SOM-002'],
      ['Mesa de Som', 'Mesa de som com 12 canais', 100.00, 60.00, 'Em Manutenção', 'Som', 'EVP-SOM-003'],
      ['Kit de Refletores LED', 'Kit de iluminação LED', 120.00, 50.00, 'Disponível', 'Iluminação', 'EVP-LUZ-001'],
      ['Moving Head RGB', 'Moving head RGB', 150.00, 75.00, 'Disponível', 'Iluminação', 'EVP-LUZ-002'],
      ['Mesa Dobrável', 'Mesa dobrável para eventos', 20.00, 10.00, 'Disponível', 'Mobiliário', 'EVP-MOB-001'],
      ['Cadeira Plástica', 'Cadeira plástica empilhável', 5.00, 2.00, 'Disponível', 'Mobiliário', 'EVP-MOB-002'],
      ['Tenda 5x5m', 'Tenda para eventos de 5 x 5 metros', 250.00, 100.00, 'Disponível', 'Mobiliário', 'EVP-MOB-003'],
      ['Painel Decorativo', 'Painel decorativo modular', 100.00, 40.00, 'Disponível', 'Decoração', 'EVP-DEC-001'],
      ['Projetor Full HD', 'Projetor de alta definição', 120.00, 50.00, 'Disponível', 'Equipamentos de áudio', 'EVP-PROJ-001'],
      ['Caixa de Som', 'Caixa amplificada de 500W', 80.00, 40.00, 'Disponível', 'Som', 'EVP-DEMO-LOC-001']
    ];
    const fornecedoresPorCategoria = {
      Som: 'Som & Cia Distribuidora',
      Iluminação: 'LuzMax Equipamentos',
      Mobiliário: 'Móveis para Eventos',
      Decoração: 'Decorações Primavera',
      'Equipamentos de áudio': 'Som & Cia Distribuidora'
    };

    for (const [
      nome,
      descricao,
      preco,
      taxaManutencao,
      situacao,
      categoria,
      numeroSerie
    ] of equipamentos) {
      const [categoriasEncontradas] = await conexao.query(
        `SELECT id_categoria
         FROM categorias
         WHERE nome = ?
         LIMIT 1`,
        [categoria]
      );

      if (categoriasEncontradas.length === 0) {
        continue;
      }

      const [fornecedoresEncontrados] = await conexao.query(
        `SELECT id_fornecedor
         FROM fornecedores
         WHERE nome = ?
         LIMIT 1`,
        [fornecedoresPorCategoria[categoria]]
      );
      if (fornecedoresEncontrados.length === 0) {
        throw new Error(`O fornecedor dos modelos da categoria "${categoria}" não foi encontrado.`);
      }

      await conexao.query(
        `INSERT INTO modelos
         (nome, descricao, preco, taxa_manutencao, id_categoria, id_fornecedor)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         descricao = VALUES(descricao),
         preco = VALUES(preco),
         taxa_manutencao = VALUES(taxa_manutencao),
         id_fornecedor = VALUES(id_fornecedor)`,
        [
          nome,
          descricao,
          preco,
          taxaManutencao,
          categoriasEncontradas[0].id_categoria,
          fornecedoresEncontrados[0].id_fornecedor
        ]
      );
      const [modelosEncontrados] = await conexao.query(
        `SELECT id_modelo
         FROM modelos
         WHERE nome = ? AND id_categoria = ?
         LIMIT 1`,
        [nome, categoriasEncontradas[0].id_categoria]
      );

      const [resultadoEquipamento] = await conexao.query(
        `INSERT IGNORE INTO equipamentos
         (id_modelo, numero_serie, situacao)
         VALUES (?, ?, ?)`,
        [modelosEncontrados[0].id_modelo, numeroSerie, situacao]
      );

      if (resultadoEquipamento.affectedRows > 0) {
        await conexao.query(
          `INSERT INTO movimentacoes_equipamentos
           (id_equipamento, id_usuario, tipo, quantidade)
           VALUES (?, ?, 'Entrada', 1)`,
          [resultadoEquipamento.insertId, idAdministrador]
        );
      }
    }

    await criarExemplosDeLocacaoEManutencao(conexao, idAdministrador);

    await conexao.commit();

    console.log('Seed concluído com sucesso!');
    console.log('Usuários de teste: senha 123456');

  } catch (error) {
    await conexao.rollback();
    throw error;

  } finally {
    conexao.release();
  }
}

seed()
  .catch((error) => {
    console.error('Erro no seed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
