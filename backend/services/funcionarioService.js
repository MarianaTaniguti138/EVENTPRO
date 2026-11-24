
const pool = require('../config/db');

// Listar funcionários
const listarFuncionarios = async () => {
  const [funcionarios] = await pool.query(`
    SELECT
      f.id_funcionario,
      f.nome,
      f.cargo,
      f.telefone,
      u.id_usuario
    FROM funcionarios f
    LEFT JOIN usuarios u
      ON u.id_funcionario = f.id_funcionario
    ORDER BY f.nome
  `);

  return funcionarios;
};

// Cadastrar funcionário
const cadastrarFuncionario = async (nome, cargo, telefone) => {
  const [resultado] = await pool.query(
    `INSERT INTO funcionarios (nome, cargo, telefone)
     VALUES (?, ?, ?)`,
    [nome, cargo, telefone || null]
  );

  return resultado.insertId;
};

// Editar funcionário
const atualizarFuncionario = async (id, nome, cargo, telefone) => {
  const [resultado] = await pool.query(
    `UPDATE funcionarios
     SET nome = ?, cargo = ?, telefone = ?
     WHERE id_funcionario = ?`,
    [nome, cargo, telefone || null, id]
  );

  return resultado.affectedRows;
};

const excluirFuncionario = async (id) => {
  const [resultado] = await pool.query(
    'DELETE FROM funcionarios WHERE id_funcionario = ?',
    [id]
  );

  return resultado.affectedRows;
};

module.exports = {
  listarFuncionarios,
  cadastrarFuncionario,
  atualizarFuncionario,
  excluirFuncionario
};
