
const pool = require('../config/db');

// Listar equipamentos cadastrados
const listarEquipamentos = async () => {
  const [equipamentos] = await pool.query(`
    SELECT
      e.id_equipamento,
      e.nome,
      e.situacao,
      e.id_categoria,
      c.nome AS categoria
    FROM equipamentos e
    INNER JOIN categorias c
      ON e.id_categoria = c.id_categoria
    ORDER BY e.id_equipamento
  `);

  return equipamentos;
};

// Cadastrar equipamento
const cadastrarEquipamento = async (nome, situacao, idCategoria) => {
  // Verificar se já existe equipamento com esse nome
  const [equipamentosExistentes] = await pool.query(
    `SELECT id_equipamento
     FROM equipamentos
     WHERE nome = ?
     LIMIT 1`,
    [nome]
  );

  if (equipamentosExistentes.length > 0) {
    const erro = new Error('Já existe um equipamento cadastrado com esse nome.');
    erro.code = 'EQUIPAMENTO_DUPLICADO';
    throw erro;
  }

  const [resultado] = await pool.query(
    `INSERT INTO equipamentos (nome, situacao, id_categoria)
     VALUES (?, ?, ?)`,
    [nome, situacao, idCategoria]
  );

  return resultado.insertId;
};

module.exports = {
  listarEquipamentos,
  cadastrarEquipamento
};
