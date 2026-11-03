const pool = require('../config/db');

// Listar clientes
const listarClientes = async () => {
  const [clientes] = await pool.query(`
    SELECT
      id_cliente,
      nome,
      cpf_cnpj,
      telefone
    FROM clientes
    ORDER BY nome
  `);

  return clientes;
};

// Cadastrar cliente
const cadastrarCliente = async (nome, cpf_cnpj, telefone) => {
  const [resultado] = await pool.query(
    `INSERT INTO clientes (nome, cpf_cnpj, telefone)
     VALUES (?, ?, ?)`,
    [nome, cpf_cnpj, telefone || null]
  );

  return resultado.insertId;
};

module.exports = {
  listarClientes,
  cadastrarCliente
};