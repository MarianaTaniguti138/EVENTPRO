
const pool = require('../config/db');
const bcrypt = require('bcryptjs');

// Listar usuários
const listarUsuarios = async () => {
  const [usuarios] = await pool.query(`
    SELECT
      id_usuario,
      nome,
      email,
      nivel_acesso,
      ativo,
      data_criacao,
      id_funcionario
    FROM usuarios
    ORDER BY nome
  `);

  return usuarios;
};

// Cadastrar usuário
const cadastrarUsuario = async (nome, email, senha, nivel_acesso) => {
  const senhaHash = await bcrypt.hash(senha, 10);

  const [resultado] = await pool.query(
    `INSERT INTO usuarios
    (nome, email, senha_hash, nivel_acesso)
    VALUES (?, ?, ?, ?)`,
    [nome, email, senhaHash, nivel_acesso]
  );

  return resultado.insertId;
};

// Editar usuário
const atualizarUsuario = async (id, nome, email, nivel_acesso) => {
  const [resultado] = await pool.query(
    `UPDATE usuarios
     SET nome = ?, email = ?, nivel_acesso = ?
     WHERE id_usuario = ?`,
    [nome, email, nivel_acesso, id]
  );

  return resultado.affectedRows;
};

// Associar ou desassociar usuário a um funcionário
const associarFuncionario = async (idUsuario, idFuncionario) => {
  const [usuarios] = await pool.query(
    `SELECT id_usuario
     FROM usuarios
     WHERE id_usuario = ?`,
    [idUsuario]
  );

  if (usuarios.length === 0) {
    return false;
  }

  if (idFuncionario !== null) {
    const [funcionarios] = await pool.query(
      `SELECT id_funcionario
       FROM funcionarios
       WHERE id_funcionario = ?`,
      [idFuncionario]
    );

    if (funcionarios.length === 0) {
      throw new Error('Funcionário não encontrado.');
    }

    const [vinculos] = await pool.query(
      `SELECT id_usuario
       FROM usuarios
       WHERE id_funcionario = ?
         AND id_usuario <> ?`,
      [idFuncionario, idUsuario]
    );

    if (vinculos.length > 0) {
      throw new Error('Este funcionário já está associado a outro usuário.');
    }
  }

  const [resultado] = await pool.query(
    `UPDATE usuarios
     SET id_funcionario = ?
     WHERE id_usuario = ?`,
    [idFuncionario, idUsuario]
  );

  return resultado.affectedRows;
};

// Desativar usuário
const desativarUsuario = async (id) => {
  const [resultado] = await pool.query(
    `UPDATE usuarios
     SET ativo = 0
     WHERE id_usuario = ? AND ativo = 1`,
    [id]
  );

  return resultado.affectedRows;
};

module.exports = {
  listarUsuarios,
  cadastrarUsuario,
  atualizarUsuario,
  associarFuncionario,
  desativarUsuario
};
