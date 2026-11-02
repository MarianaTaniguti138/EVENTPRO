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
      data_criacao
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
  desativarUsuario
};
