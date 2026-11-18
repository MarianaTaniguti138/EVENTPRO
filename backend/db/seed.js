
require('dotenv').config();

const bcrypt = require('bcryptjs');
const pool = require('../config/db');

async function seed() {
  const conexao = await pool.getConnection();

  try {
    await conexao.beginTransaction();

    const senhaHash = await bcrypt.hash('123456', 10);

    const usuarios = [
      ['Administrador', 'admin@eventpro.com', 'Administrador'],
      ['Atendente', 'atendimento@eventpro.com', 'Atendimento'],
      ['Logística', 'logistica@eventpro.com', 'Logística']
    ];

    // Criar ou localizar os funcionários
    for (const [nome, email, nivel] of usuarios) {
      await conexao.query(
        `INSERT INTO funcionarios (nome, cargo, telefone)
         SELECT ?, ?, ?
         WHERE NOT EXISTS (
           SELECT 1 FROM funcionarios
           WHERE nome = ? AND cargo = ?
         )`,
        [nome, nivel, '(18) 99999-0000', nome, nivel]
      );

      const [funcionarios] = await conexao.query(
        `SELECT id_funcionario
         FROM funcionarios
         WHERE nome = ? AND cargo = ?
         LIMIT 1`,
        [nome, nivel]
      );

      const idFuncionario = funcionarios[0].id_funcionario;

      // Criar usuário ou associar funcionário ao usuário existente
      await conexao.query(
        `INSERT INTO usuarios
         (nome, email, senha_hash, nivel_acesso, id_funcionario)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         id_funcionario = COALESCE(id_funcionario, VALUES(id_funcionario))`,
        [nome, email, senhaHash, nivel, idFuncionario]
      );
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
       (?, ?, ?, ?)`,
      [
        'Som & Cia Distribuidora',
        '11.111.111/0001-11',
        '(11) 3000-0001',
        'contato@somecia.com',
        'LuzMax Equipamentos',
        '22.222.222/0001-22',
        '(11) 3000-0002',
        'vendas@luzmax.com'
      ]
    );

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
