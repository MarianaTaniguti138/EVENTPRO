
const pool = require('../config/db');

// Listar equipamentos cadastrados
const listarEquipamentos = async () => {
  const [equipamentos] = await pool.query(`
    SELECT
      e.id_equipamento,
      e.nome,
      e.situacao,
      e.quantidade_total,
      e.quantidade_disponivel,
      e.ativo,
      e.id_categoria,
      c.nome AS categoria
    FROM equipamentos e
    INNER JOIN categorias c
      ON e.id_categoria = c.id_categoria
    WHERE e.ativo = 1
    ORDER BY e.id_equipamento
  `);

  return equipamentos;
};

// Cadastrar equipamento
const cadastrarEquipamento = async (nome, situacao, idCategoria, idUsuario) => {
  const conexao = await pool.getConnection();

  try {
    await conexao.beginTransaction();

    // Verificar se já existe equipamento com esse nome
    const [equipamentosExistentes] = await conexao.query(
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

    const quantidadeDisponivel = situacao === 'Disponível' ? 1 : 0;
    const [resultado] = await conexao.query(
      `INSERT INTO equipamentos
       (nome, situacao, quantidade_total, quantidade_disponivel, id_categoria)
       VALUES (?, ?, 1, ?, ?)`,
      [nome, situacao, quantidadeDisponivel, idCategoria]
    );

    await conexao.query(
      `INSERT INTO movimentacoes_equipamentos
       (id_equipamento, id_usuario, tipo, quantidade)
       VALUES (?, ?, 'Entrada', 1)`,
      [resultado.insertId, idUsuario]
    );

    await conexao.commit();
    return resultado.insertId;
  } catch (error) {
    await conexao.rollback();
    throw error;
  } finally {
    conexao.release();
  }
};

const atualizarEquipamento = async (id, nome, idCategoria) => {
  const [resultado] = await pool.query(
    `UPDATE equipamentos
     SET nome = ?, id_categoria = ?
     WHERE id_equipamento = ? AND ativo = 1`,
    [nome, idCategoria, id]
  );

  return resultado.affectedRows;
};

const excluirEquipamento = async (id, idUsuario) => {
  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    const [equipamentos] = await conexao.query(
      `SELECT quantidade_total, quantidade_disponivel, ativo
       FROM equipamentos
       WHERE id_equipamento = ?
       FOR UPDATE`,
      [id]
    );

    if (equipamentos.length === 0 || !equipamentos[0].ativo) {
      await conexao.rollback();
      return 0;
    }

    const equipamento = equipamentos[0];
    if (equipamento.quantidade_total !== equipamento.quantidade_disponivel) {
      const erro = new Error(
        'Não é possível excluir um equipamento que ainda tenha unidades em uma retirada.'
      );
      erro.code = 'EQUIPAMENTO_COM_ESTOQUE_LOCADO';
      throw erro;
    }

    await conexao.query(
      `UPDATE equipamentos
       SET ativo = 0, situacao = 'Baixado', quantidade_disponivel = 0
       WHERE id_equipamento = ?`,
      [id]
    );
    if (equipamento.quantidade_total > 0) {
      await conexao.query(
        `INSERT INTO movimentacoes_equipamentos
         (id_equipamento, id_usuario, tipo, quantidade)
         VALUES (?, ?, 'Baixa', ?)`,
        [id, idUsuario, equipamento.quantidade_total]
      );
    }

    await conexao.commit();
    return 1;
  } catch (error) {
    await conexao.rollback();
    throw error;
  } finally {
    conexao.release();
  }
};

const registrarEntrada = async (nome, idCategoria, quantidade, idUsuario) => {
  const conexao = await pool.getConnection();

  try {
    await conexao.beginTransaction();

    const [equipamentos] = await conexao.query(
      `SELECT id_equipamento, id_categoria, situacao, ativo
       FROM equipamentos
       WHERE nome = ?
       FOR UPDATE`,
      [nome]
    );

    let idEquipamento;

    if (equipamentos.length > 0) {
      const equipamento = equipamentos[0];
      if (!equipamento.ativo) {
        const erro = new Error('Este equipamento foi baixado e não pode receber novas entradas.');
        erro.code = 'EQUIPAMENTO_BAIXADO';
        throw erro;
      }

      if (
        equipamento.situacao === 'Em Manutenção' ||
        equipamento.situacao === 'Baixado'
      ) {
        const erro = new Error(
          'Não é possível adicionar estoque a um equipamento em manutenção ou baixado.'
        );
        erro.code = 'EQUIPAMENTO_INDISPONIVEL';
        throw erro;
      }

      if (equipamento.id_categoria !== idCategoria) {
        const erro = new Error(
          'Já existe um equipamento com esse nome em outra categoria.'
        );
        erro.code = 'CATEGORIA_DIVERGENTE';
        throw erro;
      }

      idEquipamento = equipamento.id_equipamento;
      await conexao.query(
        `UPDATE equipamentos
         SET quantidade_total = quantidade_total + ?,
             quantidade_disponivel = quantidade_disponivel + ?,
             situacao = 'Disponível'
         WHERE id_equipamento = ?`,
        [quantidade, quantidade, idEquipamento]
      );
    } else {
      const [resultado] = await conexao.query(
        `INSERT INTO equipamentos
         (nome, situacao, quantidade_total, quantidade_disponivel, id_categoria)
         VALUES (?, 'Disponível', ?, ?, ?)`,
        [nome, quantidade, quantidade, idCategoria]
      );
      idEquipamento = resultado.insertId;
    }

    await conexao.query(
      `INSERT INTO movimentacoes_equipamentos
       (id_equipamento, id_usuario, tipo, quantidade)
       VALUES (?, ?, 'Entrada', ?)`,
      [idEquipamento, idUsuario, quantidade]
    );

    await conexao.commit();
    return idEquipamento;
  } catch (error) {
    await conexao.rollback();
    throw error;
  } finally {
    conexao.release();
  }
};

const registrarRetirada = async (
  idCliente,
  itens,
  dataRetirada,
  dataPrevistaDevolucao,
  idUsuario
) => {
  const conexao = await pool.getConnection();

  try {
    await conexao.beginTransaction();

    const [clientes] = await conexao.query(
      'SELECT id_cliente FROM clientes WHERE id_cliente = ? FOR UPDATE',
      [idCliente]
    );

    if (clientes.length === 0) {
      const erro = new Error('O cliente selecionado não existe.');
      erro.code = 'CLIENTE_NAO_ENCONTRADO';
      throw erro;
    }

    const itensOrdenados = [...itens].sort(
      (a, b) => a.id_equipamento - b.id_equipamento
    );
    const equipamentosBloqueados = [];

    for (const item of itensOrdenados) {
      const [equipamentos] = await conexao.query(
        `SELECT id_equipamento, nome, situacao, quantidade_disponivel, ativo
         FROM equipamentos
         WHERE id_equipamento = ?
         FOR UPDATE`,
        [item.id_equipamento]
      );

      if (equipamentos.length === 0) {
        const erro = new Error(
          `O equipamento ${item.id_equipamento} não foi encontrado.`
        );
        erro.code = 'EQUIPAMENTO_NAO_ENCONTRADO';
        throw erro;
      }

      const equipamento = equipamentos[0];
      if (!equipamento.ativo) {
        const erro = new Error(`O equipamento "${equipamento.nome}" foi baixado.`);
        erro.code = 'EQUIPAMENTO_BAIXADO';
        throw erro;
      }
      if (
        ['Em Manutenção', 'Baixado'].includes(equipamento.situacao) ||
        equipamento.quantidade_disponivel < item.quantidade
      ) {
        const erro = new Error(
          `Estoque insuficiente para "${equipamento.nome}". Disponível: ${equipamento.quantidade_disponivel}.`
        );
        erro.code = 'ESTOQUE_INSUFICIENTE';
        throw erro;
      }

      equipamentosBloqueados.push(item);
    }

    const [locacao] = await conexao.query(
      `INSERT INTO locacoes
       (id_cliente, id_usuario, data_retirada, data_prevista_devolucao)
       VALUES (?, ?, ?, ?)`,
      [idCliente, idUsuario, dataRetirada, dataPrevistaDevolucao]
    );

    for (const item of equipamentosBloqueados) {
      await conexao.query(
        `INSERT INTO locacao_equipamentos
         (id_locacao, id_equipamento, quantidade)
         VALUES (?, ?, ?)`,
        [locacao.insertId, item.id_equipamento, item.quantidade]
      );

      await conexao.query(
        `UPDATE equipamentos
         SET situacao = CASE
               WHEN quantidade_disponivel = ? THEN 'Locado'
               ELSE 'Disponível'
             END,
             quantidade_disponivel = quantidade_disponivel - ?
         WHERE id_equipamento = ?`,
        [item.quantidade, item.quantidade, item.id_equipamento]
      );

      await conexao.query(
        `INSERT INTO movimentacoes_equipamentos
         (id_equipamento, id_usuario, id_locacao, tipo, quantidade)
         VALUES (?, ?, ?, 'Retirada', ?)`,
        [item.id_equipamento, idUsuario, locacao.insertId, item.quantidade]
      );
    }

    await conexao.commit();
    return locacao.insertId;
  } catch (error) {
    await conexao.rollback();
    throw error;
  } finally {
    conexao.release();
  }
};

const atualizarRetirada = async (
  idLocacao,
  idCliente,
  itensNovos,
  dataRetirada,
  dataPrevistaDevolucao,
  idUsuario
) => {
  const conexao = await pool.getConnection();

  try {
    await conexao.beginTransaction();

    const [locacoes] = await conexao.query(
      'SELECT id_locacao, situacao FROM locacoes WHERE id_locacao = ? FOR UPDATE',
      [idLocacao]
    );
    if (locacoes.length === 0) {
      const erro = new Error('Retirada não encontrada.');
      erro.code = 'RETIRADA_NAO_ENCONTRADA';
      throw erro;
    }
    if (locacoes[0].situacao !== 'Ativa') {
      const erro = new Error('Somente retiradas ativas podem ser editadas.');
      erro.code = 'RETIRADA_INATIVA';
      throw erro;
    }

    const [clientes] = await conexao.query(
      'SELECT id_cliente FROM clientes WHERE id_cliente = ? FOR UPDATE',
      [idCliente]
    );
    if (clientes.length === 0) {
      const erro = new Error('O cliente selecionado não existe.');
      erro.code = 'CLIENTE_NAO_ENCONTRADO';
      throw erro;
    }

    const [itensAtuais] = await conexao.query(
      `SELECT id_equipamento, quantidade
       FROM locacao_equipamentos
       WHERE id_locacao = ?
       ORDER BY id_equipamento`,
      [idLocacao]
    );
    const atuaisPorId = new Map(
      itensAtuais.map((item) => [item.id_equipamento, item.quantidade])
    );
    const ids = [...new Set([
      ...itensAtuais.map((item) => item.id_equipamento),
      ...itensNovos.map((item) => item.id_equipamento)
    ])].sort((a, b) => a - b);
    const placeholders = ids.map(() => '?').join(', ');
    const [equipamentos] = await conexao.query(
      `SELECT id_equipamento, nome, situacao, quantidade_total, quantidade_disponivel, ativo
       FROM equipamentos
       WHERE id_equipamento IN (${placeholders})
       ORDER BY id_equipamento
       FOR UPDATE`,
      ids
    );
    const equipamentoPorId = new Map(
      equipamentos.map((equipamento) => [equipamento.id_equipamento, equipamento])
    );
    if (equipamentos.length !== ids.length) {
      const erro = new Error('Um ou mais equipamentos não foram encontrados.');
      erro.code = 'EQUIPAMENTO_NAO_ENCONTRADO';
      throw erro;
    }

    const disponivelAposEstorno = new Map();
    for (const equipamento of equipamentos) {
      const quantidadeEstornada = atuaisPorId.get(equipamento.id_equipamento) || 0;
      const disponivel = equipamento.quantidade_disponivel + quantidadeEstornada;
      if (disponivel > equipamento.quantidade_total) {
        const erro = new Error('O estoque atual não permite estornar esta retirada.');
        erro.code = 'ESTOQUE_INCONSISTENTE';
        throw erro;
      }
      disponivelAposEstorno.set(equipamento.id_equipamento, disponivel);
    }

    for (const item of itensNovos) {
      const equipamento = equipamentoPorId.get(item.id_equipamento);
      if (!equipamento.ativo) {
        const erro = new Error(`O equipamento "${equipamento.nome}" foi baixado.`);
        erro.code = 'EQUIPAMENTO_BAIXADO';
        throw erro;
      }
      const possuiSituacaoLocavel = ['Disponível', 'Locado'].includes(
        equipamento.situacao
      );
      if (
        !possuiSituacaoLocavel ||
        disponivelAposEstorno.get(item.id_equipamento) < item.quantidade
      ) {
        const erro = new Error(
          `Estoque insuficiente para "${equipamento.nome}". Disponível após o estorno: ${disponivelAposEstorno.get(item.id_equipamento)}.`
        );
        erro.code = 'ESTOQUE_INSUFICIENTE';
        throw erro;
      }
      disponivelAposEstorno.set(
        item.id_equipamento,
        disponivelAposEstorno.get(item.id_equipamento) - item.quantidade
      );
    }

    await conexao.query(
      `UPDATE locacoes
       SET id_cliente = ?, data_retirada = ?, data_prevista_devolucao = ?
       WHERE id_locacao = ?`,
      [idCliente, dataRetirada, dataPrevistaDevolucao, idLocacao]
    );
    await conexao.query(
      'DELETE FROM locacao_equipamentos WHERE id_locacao = ?',
      [idLocacao]
    );

    for (const item of itensAtuais) {
      await conexao.query(
        `INSERT INTO movimentacoes_equipamentos
         (id_equipamento, id_usuario, id_locacao, tipo, quantidade)
         VALUES (?, ?, ?, 'Estorno', ?)`,
        [item.id_equipamento, idUsuario, idLocacao, item.quantidade]
      );
    }

    for (const item of itensNovos) {
      await conexao.query(
        `INSERT INTO locacao_equipamentos
         (id_locacao, id_equipamento, quantidade)
         VALUES (?, ?, ?)`,
        [idLocacao, item.id_equipamento, item.quantidade]
      );
      await conexao.query(
        `INSERT INTO movimentacoes_equipamentos
         (id_equipamento, id_usuario, id_locacao, tipo, quantidade)
         VALUES (?, ?, ?, 'Retirada', ?)`,
        [item.id_equipamento, idUsuario, idLocacao, item.quantidade]
      );
    }

    for (const equipamento of equipamentos) {
      const quantidadeDisponivel = disponivelAposEstorno.get(equipamento.id_equipamento);
      const situacao = ['Em Manutenção', 'Baixado'].includes(equipamento.situacao)
        ? equipamento.situacao
        : quantidadeDisponivel === 0
          ? 'Locado'
          : 'Disponível';
      await conexao.query(
        `UPDATE equipamentos
         SET quantidade_disponivel = ?, situacao = ?
         WHERE id_equipamento = ?`,
        [quantidadeDisponivel, situacao, equipamento.id_equipamento]
      );
    }

    await conexao.commit();
  } catch (error) {
    await conexao.rollback();
    throw error;
  } finally {
    conexao.release();
  }
};

const cancelarRetirada = async (idLocacao, idUsuario) => {
  const conexao = await pool.getConnection();

  try {
    await conexao.beginTransaction();

    const [locacoes] = await conexao.query(
      'SELECT id_locacao, situacao FROM locacoes WHERE id_locacao = ? FOR UPDATE',
      [idLocacao]
    );
    if (locacoes.length === 0) {
      const erro = new Error('Retirada não encontrada.');
      erro.code = 'RETIRADA_NAO_ENCONTRADA';
      throw erro;
    }
    if (locacoes[0].situacao !== 'Ativa') {
      const erro = new Error('A retirada já está cancelada.');
      erro.code = 'RETIRADA_INATIVA';
      throw erro;
    }

    const [itens] = await conexao.query(
      `SELECT le.id_equipamento, le.quantidade,
              e.situacao, e.quantidade_total, e.quantidade_disponivel
       FROM locacao_equipamentos le
       INNER JOIN equipamentos e ON e.id_equipamento = le.id_equipamento
       WHERE le.id_locacao = ?
       ORDER BY le.id_equipamento
       FOR UPDATE`,
      [idLocacao]
    );

    for (const item of itens) {
      const disponivel = item.quantidade_disponivel + item.quantidade;
      if (disponivel > item.quantidade_total) {
        const erro = new Error('O estoque atual não permite estornar esta retirada.');
        erro.code = 'ESTOQUE_INCONSISTENTE';
        throw erro;
      }
      const situacao = ['Em Manutenção', 'Baixado'].includes(item.situacao)
        ? item.situacao
        : 'Disponível';
      await conexao.query(
        `UPDATE equipamentos
         SET quantidade_disponivel = ?, situacao = ?
         WHERE id_equipamento = ?`,
        [disponivel, situacao, item.id_equipamento]
      );
      await conexao.query(
        `INSERT INTO movimentacoes_equipamentos
         (id_equipamento, id_usuario, id_locacao, tipo, quantidade)
         VALUES (?, ?, ?, 'Estorno', ?)`,
        [item.id_equipamento, idUsuario, idLocacao, item.quantidade]
      );
    }

    await conexao.query(
      `UPDATE locacoes
       SET situacao = 'Cancelada'
       WHERE id_locacao = ?`,
      [idLocacao]
    );

    await conexao.commit();
  } catch (error) {
    await conexao.rollback();
    throw error;
  } finally {
    conexao.release();
  }
};

const listarRetiradas = async () => {
  const [retiradas] = await pool.query(`
    SELECT
      l.id_locacao,
      l.id_cliente,
      c.nome AS cliente,
      u.nome AS responsavel,
      l.data_retirada,
      l.data_prevista_devolucao,
      l.situacao,
      (
        SELECT JSON_ARRAYAGG(JSON_OBJECT(
          'id_equipamento', le.id_equipamento,
          'nome', e.nome,
          'quantidade', le.quantidade
        ))
        FROM locacao_equipamentos le
        INNER JOIN equipamentos e ON e.id_equipamento = le.id_equipamento
        WHERE le.id_locacao = l.id_locacao
      ) AS itens,
      (
        SELECT GROUP_CONCAT(
          CONCAT(e.nome, ' (', le.quantidade, ')')
          ORDER BY e.nome
          SEPARATOR ', '
        )
        FROM locacao_equipamentos le
        INNER JOIN equipamentos e ON e.id_equipamento = le.id_equipamento
        WHERE le.id_locacao = l.id_locacao
      ) AS equipamentos
    FROM locacoes l
    INNER JOIN clientes c ON c.id_cliente = l.id_cliente
    INNER JOIN usuarios u ON u.id_usuario = l.id_usuario
    ORDER BY l.id_locacao DESC
  `);

  return retiradas;
};

module.exports = {
  listarEquipamentos,
  cadastrarEquipamento,
  registrarEntrada,
  registrarRetirada,
  atualizarRetirada,
  cancelarRetirada,
  listarRetiradas,
  atualizarEquipamento,
  excluirEquipamento
};
