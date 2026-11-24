const pool = require('../config/db');

const listarFornecedores = async () => {
  const [fornecedores] = await pool.query(`
    SELECT id_fornecedor, nome, cnpj, telefone, email
    FROM fornecedores
    ORDER BY nome
  `);

  return fornecedores;
};

const cadastrarFornecedor = async (nome, cnpj, telefone, email) => {
  const [resultado] = await pool.query(
    `INSERT INTO fornecedores (nome, cnpj, telefone, email)
     VALUES (?, ?, ?, ?)`,
    [nome, cnpj, telefone, email]
  );

  return resultado.insertId;
};

const atualizarFornecedor = async (id, nome, cnpj, telefone, email) => {
  const [resultado] = await pool.query(
    `UPDATE fornecedores
     SET nome = ?, cnpj = ?, telefone = ?, email = ?
     WHERE id_fornecedor = ?`,
    [nome, cnpj, telefone, email, id]
  );

  return resultado.affectedRows;
};

const excluirFornecedor = async (id) => {
  const [resultado] = await pool.query(
    'DELETE FROM fornecedores WHERE id_fornecedor = ?',
    [id]
  );

  return resultado.affectedRows;
};

module.exports = {
  listarFornecedores,
  cadastrarFornecedor,
  atualizarFornecedor,
  excluirFornecedor
};