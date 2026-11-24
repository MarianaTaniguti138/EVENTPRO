const pool = require('../config/db');

const listarCategorias = async () => {
  const [categorias] = await pool.query(`
    SELECT id_categoria, nome, descricao
    FROM categorias
    ORDER BY nome
  `);

  return categorias;
};

const cadastrarCategoria = async (nome, descricao) => {
  const [resultado] = await pool.query(
    `INSERT INTO categorias (nome, descricao)
     VALUES (?, ?)`,
    [nome, descricao]
  );

  return resultado.insertId;
};

const atualizarCategoria = async (id, nome, descricao) => {
  const [resultado] = await pool.query(
    `UPDATE categorias
     SET nome = ?, descricao = ?
     WHERE id_categoria = ?`,
    [nome, descricao, id]
  );

  return resultado.affectedRows;
};

const excluirCategoria = async (id) => {
  const [resultado] = await pool.query(
    `DELETE FROM categorias
     WHERE id_categoria = ?`,
    [id]
  );

  return resultado.affectedRows;
};

module.exports = {
  listarCategorias,
  cadastrarCategoria,
  atualizarCategoria,
  excluirCategoria
};