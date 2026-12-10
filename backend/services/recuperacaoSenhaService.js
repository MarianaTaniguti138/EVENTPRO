const { createHash, randomBytes } = require('crypto');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

async function criarLinkRedefinicao(idUsuario) {
  const token = randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const url = new URL(
    '/redefinir-senha',
    process.env.FRONTEND_URL || 'http://localhost:5173'
  );
  url.searchParams.set('token', token);
  const conexao = await pool.getConnection();

  try {
    await conexao.beginTransaction();
    const [usuarios] = await conexao.query(
      'SELECT id_usuario FROM usuarios WHERE id_usuario = ? AND ativo = 1 FOR UPDATE',
      [idUsuario]
    );

    if (usuarios.length === 0) {
      await conexao.rollback();
      return null;
    }

    await conexao.query(
      'DELETE FROM password_reset_tokens WHERE id_usuario = ?',
      [idUsuario]
    );
    await conexao.query(
      `INSERT INTO password_reset_tokens (token_hash, id_usuario, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))`,
      [tokenHash, idUsuario]
    );
    await conexao.commit();
    return url.toString();
  } catch (error) {
    await conexao.rollback();
    throw error;
  } finally {
    conexao.release();
  }
}

async function redefinirSenha(token, senha) {
  const conexao = await pool.getConnection();

  try {
    await conexao.beginTransaction();
    const [tokens] = await conexao.query(
      `SELECT t.id_usuario
       FROM password_reset_tokens t
       INNER JOIN usuarios u ON u.id_usuario = t.id_usuario
       WHERE t.token_hash = ? AND t.expires_at > NOW() AND u.ativo = 1
       FOR UPDATE`,
      [hashToken(token)]
    );

    if (tokens.length === 0) {
      await conexao.rollback();
      return false;
    }

    const senhaHash = await bcrypt.hash(senha, 10);
    await conexao.query(
      'UPDATE usuarios SET senha_hash = ? WHERE id_usuario = ?',
      [senhaHash, tokens[0].id_usuario]
    );
    await conexao.query(
      'DELETE FROM password_reset_tokens WHERE id_usuario = ?',
      [tokens[0].id_usuario]
    );
    await conexao.commit();
    return true;
  } catch (error) {
    await conexao.rollback();
    throw error;
  } finally {
    conexao.release();
  }
}

module.exports = {
  criarLinkRedefinicao,
  redefinirSenha
};
