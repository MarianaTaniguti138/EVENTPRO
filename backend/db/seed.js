
const bcrypt = require('bcryptjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/db');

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
    const idAdministrador = administradores[0].id_usuario;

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
        'comercial@decorprimavera.com'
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

    // Equipamentos
    const equipamentos = [
      ['Caixa de Som 500W', 'Disponível', 'Som'],
      ['Microfone Sem Fio', 'Disponível', 'Som'],
      ['Mesa de Som 12 Canais', 'Em Manutenção', 'Som'],
      ['Kit de Refletores LED', 'Disponível', 'Iluminação'],
      ['Moving Head RGB', 'Locado', 'Iluminação'],
      ['Mesa Dobrável', 'Disponível', 'Mobiliário'],
      ['Cadeira Plástica', 'Disponível', 'Mobiliário'],
      ['Tenda 5x5m', 'Disponível', 'Mobiliário'],
      ['Painel Decorativo', 'Disponível', 'Decoração'],
      ['Projetor Full HD', 'Disponível', 'Equipamentos de áudio']
    ];

    for (const [nome, situacao, categoria] of equipamentos) {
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

      const quantidadeDisponivel = situacao === 'Disponível' ? 1 : 0;

      const [resultadoEquipamento] = await conexao.query(
        `INSERT IGNORE INTO equipamentos
         (nome, situacao, quantidade_total, quantidade_disponivel, id_categoria)
         VALUES (?, ?, 1, ?, ?)`,
        [nome, situacao, quantidadeDisponivel, categoriasEncontradas[0].id_categoria]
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
