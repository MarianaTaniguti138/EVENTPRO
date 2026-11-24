const pool = require('../config/db');

// Listar clientes
const listarClientes = async () => {
  const [clientes] = await pool.query(`
    SELECT
      id_cliente,
      nome,
      cpf_cnpj,
      telefone,
      email,
      endereco
    FROM clientes
    ORDER BY nome
  `);

  return clientes;
};

const atualizarCliente = async (id, nome, cpfCnpj, telefone, email, endereco) => {
  const [resultado] = await pool.query(
    `UPDATE clientes
     SET nome = ?, cpf_cnpj = ?, telefone = ?, email = ?, endereco = ?
     WHERE id_cliente = ?`,
    [nome, cpfCnpj, telefone, email, endereco, id]
  );

  return resultado.affectedRows;
};

const excluirCliente = async (id) => {
  const [resultado] = await pool.query(
    'DELETE FROM clientes WHERE id_cliente = ?',
    [id]
  );

  return resultado.affectedRows;
};

// Cadastrar cliente
const cadastrarCliente = async (nome, cpf_cnpj, telefone, email, endereco) => {
  const [resultado] = await pool.query(
    `INSERT INTO clientes (nome, cpf_cnpj, telefone, email, endereco)
     VALUES (?, ?, ?, ?, ?)`,
    [nome, cpf_cnpj, telefone || null, email || null, endereco || null]
  );

  return resultado.insertId;
};

module.exports = {
  listarClientes,
  cadastrarCliente,
  atualizarCliente,
  excluirCliente
};