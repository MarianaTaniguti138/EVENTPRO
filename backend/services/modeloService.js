const pool = require('../config/db');

const listarModelos = async () => {
  const [modelos] = await pool.query(`
    SELECT
      m.id_modelo,
      m.nome,
      m.descricao,
      m.preco,
      m.taxa_manutencao,
      m.id_categoria,
      c.nome AS categoria,
      m.id_fornecedor,
      f.nome AS fornecedor
    FROM modelos m
    INNER JOIN categorias c ON c.id_categoria = m.id_categoria
    LEFT JOIN fornecedores f ON f.id_fornecedor = m.id_fornecedor
    ORDER BY m.nome
  `);
  return modelos;
};

const cadastrarModelo = async (
  nome,
  descricao,
  preco,
  taxaManutencao,
  idCategoria,
  idFornecedor
) => {
  const [resultado] = await pool.query(
    `INSERT INTO modelos
     (nome, descricao, preco, taxa_manutencao, id_categoria, id_fornecedor)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [nome, descricao, preco, taxaManutencao, idCategoria, idFornecedor]
  );
  return resultado.insertId;
};

const atualizarModelo = async (
  id,
  nome,
  descricao,
  preco,
  taxaManutencao,
  idCategoria,
  idFornecedor
) => {
  const [resultado] = await pool.query(
    `UPDATE modelos
     SET nome = ?, descricao = ?, preco = ?, taxa_manutencao = ?,
         id_categoria = ?, id_fornecedor = ?
     WHERE id_modelo = ?`,
    [nome, descricao, preco, taxaManutencao, idCategoria, idFornecedor, id]
  );
  return resultado.affectedRows;
};

const excluirModelo = async (id) => {
  const [resultado] = await pool.query(
    'DELETE FROM modelos WHERE id_modelo = ?',
    [id]
  );
  return resultado.affectedRows;
};

module.exports = {
  listarModelos,
  cadastrarModelo,
  atualizarModelo,
  excluirModelo
};
