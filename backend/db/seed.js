require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');

// Seed idempotente: pode ser executado várias vezes sem duplicar registros
async function seed() {
  const senhaHash = await bcrypt.hash('123456', 10);

  const usuarios = [
    ['Administrador', 'admin@eventpro.com', 'Administrador'],
    ['Atendente', 'atendimento@eventpro.com', 'Atendimento'],
    ['Logística', 'logistica@eventpro.com', 'Logística']
  ];

  for (const [nome, email, nivel] of usuarios) {
    await pool.query(
      `INSERT IGNORE INTO usuarios (nome, email, senha_hash, nivel_acesso)
       VALUES (?, ?, ?, ?)`,
      [nome, email, senhaHash, nivel]
    );
  }

  await pool.query(
    `INSERT IGNORE INTO funcionarios (nome, cargo, telefone, id_usuario)
     SELECT nome, nivel_acesso, '(18) 99999-0000', id_usuario
     FROM usuarios`
  );

  const categorias = [
    ['Som', 'Caixas, mesas e microfones'],
    ['Iluminação', 'Refletores e efeitos'],
    ['Mobiliário', 'Mesas, cadeiras e tendas'],
    ['Decoração', 'Itens decorativos']
  ];

  for (const [nome, descricao] of categorias) {
    await pool.query(
      'INSERT IGNORE INTO categorias (nome, descricao) VALUES (?, ?)',
      [nome, descricao]
    );
  }

  await pool.query(
    `INSERT IGNORE INTO fornecedores (nome, cnpj, telefone, email) VALUES
     ('Som & Cia Distribuidora', '11.111.111/0001-11', '(11) 3000-0001', 'contato@somecia.com'),
     ('LuzMax Equipamentos', '22.222.222/0001-22', '(11) 3000-0002', 'vendas@luzmax.com')`
  );

  await pool.query(
    `INSERT IGNORE INTO clientes (nome, cpf_cnpj, telefone, email, endereco) VALUES
     ('Maria Silva', '123.456.789-00', '(18) 98888-0001', 'maria@email.com', 'Rua A, 100'),
     ('Buffet Estrela Ltda', '33.333.333/0001-33', '(18) 3222-0003', 'buffet@estrela.com', 'Av. B, 200')`
  );

  const equipamentos = [
    ['SOM-001', 'Caixa de som 500W', 'Som', 80],
    ['SOM-002', 'Mesa de som 12 canais', 'Som', 120],
    ['ILU-001', 'Refletor LED PAR 64', 'Iluminação', 40],
    ['MOB-001', 'Mesa redonda 8 lugares', 'Mobiliário', 30],
    ['MOB-002', 'Cadeira de plástico', 'Mobiliário', 3]
  ];

  for (const [codigo, nome, categoria, valor] of equipamentos) {
    await pool.query(
      `INSERT IGNORE INTO equipamentos (codigo, nome, id_categoria, valor_diaria)
       SELECT ?, ?, id_categoria, ? FROM categorias WHERE nome = ?`,
      [codigo, nome, valor, categoria]
    );
  }

  console.log('Seed concluído. Usuários de teste com senha: 123456');
}

seed()
  .catch((error) => {
    console.error('Erro no seed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
