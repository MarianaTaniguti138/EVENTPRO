const pool = require('../config/db');
const contasPagarService = require('./contasPagarService');

const listarEquipamentos = async () => {
  const [equipamentos] = await pool.query(`
    SELECT
      e.id_equipamento,
      e.id_modelo,
      e.numero_serie,
      e.observacao,
      e.situacao,
      e.ativo,
      m.nome AS modelo,
      m.descricao AS descricao_modelo,
      m.preco AS preco_modelo,
      m.id_categoria,
      c.nome AS categoria
    FROM equipamentos e
    INNER JOIN modelos m ON m.id_modelo = e.id_modelo
    INNER JOIN categorias c ON c.id_categoria = m.id_categoria
    WHERE e.ativo = 1
    ORDER BY m.nome, e.numero_serie
  `);
  return equipamentos;
};

const criarEquipamento = async (
  conexao,
  idModelo,
  numeroSerie,
  observacao,
  situacao,
  idUsuario
) => {
  const [resultado] = await conexao.query(
    `INSERT INTO equipamentos
     (id_modelo, numero_serie, observacao, situacao)
     VALUES (?, ?, ?, ?)`,
    [idModelo, numeroSerie, observacao, situacao]
  );
  await conexao.query(
    `INSERT INTO movimentacoes_equipamentos
     (id_equipamento, id_usuario, tipo, quantidade)
     VALUES (?, ?, 'Entrada', 1)`,
    [resultado.insertId, idUsuario]
  );
  return resultado.insertId;
};

const cadastrarEquipamento = async (
  idModelo,
  numeroSerie,
  observacao,
  situacao,
  idUsuario
) => {
  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    const id = await criarEquipamento(
      conexao,
      idModelo,
      numeroSerie,
      observacao,
      situacao,
      idUsuario
    );
    await conexao.commit();
    return id;
  } catch (error) {
    await conexao.rollback();
    throw error;
  } finally {
    conexao.release();
  }
};

const atualizarEquipamento = async (
  id,
  idModelo,
  numeroSerie,
  observacao
) => {
  const [resultado] = await pool.query(
    `UPDATE equipamentos
     SET id_modelo = ?, numero_serie = ?, observacao = ?
     WHERE id_equipamento = ? AND ativo = 1`,
    [idModelo, numeroSerie, observacao, id]
  );
  return resultado.affectedRows;
};

const atualizarSituacaoEquipamento = async (id, situacao, idUsuario) => {
  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    const [[equipamento]] = await conexao.query(
      `SELECT e.situacao, e.ativo, m.taxa_manutencao
       FROM equipamentos e
       INNER JOIN modelos m ON m.id_modelo = e.id_modelo
       WHERE e.id_equipamento = ?
       FOR UPDATE`,
      [id]
    );
    if (!equipamento || !equipamento.ativo) {
      await conexao.rollback();
      return 0;
    }

    if (situacao === 'Em Manutenção') {
      const [[manutencaoAtiva]] = await conexao.query(
        `SELECT id_manutencao
         FROM manutencoes
         WHERE id_equipamento = ? AND data_conclusao IS NULL
         ORDER BY id_manutencao DESC
         LIMIT 1
         FOR UPDATE`,
        [id]
      );
      if (!manutencaoAtiva) {
        const [resultadoManutencao] = await conexao.query(
          `INSERT INTO manutencoes
           (id_equipamento, id_usuario, taxa_manutencao)
           VALUES (?, ?, ?)`,
          [id, idUsuario, equipamento.taxa_manutencao]
        );
        await contasPagarService.criarContaAutomatica(conexao, {
          origem: 'Manutenção',
          descricao: `Manutenção #${resultadoManutencao.insertId}`,
          valorCentavos: Math.round(Number(equipamento.taxa_manutencao) * 100),
          idManutencao: resultadoManutencao.insertId
        });
      }
    } else {
      await conexao.query(
        `UPDATE manutencoes
         SET data_conclusao = CURRENT_TIMESTAMP
         WHERE id_equipamento = ? AND data_conclusao IS NULL`,
        [id]
      );
    }

    await conexao.query(
      `UPDATE equipamentos
       SET situacao = ?
       WHERE id_equipamento = ? AND ativo = 1`,
      [situacao, id]
    );
    await conexao.commit();
    return 1;
  } catch (error) {
    await conexao.rollback();
    throw error;
  } finally {
    conexao.release();
  }
};

const listarManutencoes = async () => {
  const [manutencoes] = await pool.query(`
    SELECT
      mt.id_manutencao,
      mt.id_equipamento,
      mt.taxa_manutencao,
      mt.observacao,
      mt.data_inicio,
      mt.data_conclusao,
      CASE
        WHEN mt.data_conclusao IS NULL THEN 'Em Manutenção'
        ELSE 'Concluída'
      END AS situacao,
      e.numero_serie,
      m.nome AS modelo,
      c.nome AS categoria
    FROM manutencoes mt
    INNER JOIN equipamentos e ON e.id_equipamento = mt.id_equipamento
    INNER JOIN modelos m ON m.id_modelo = e.id_modelo
    INNER JOIN categorias c ON c.id_categoria = m.id_categoria
    ORDER BY mt.data_inicio DESC, mt.id_manutencao DESC
  `);
  return manutencoes;
};

const excluirEquipamento = async (id, idUsuario) => {
  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    const [equipamentos] = await conexao.query(
      `SELECT situacao, ativo
       FROM equipamentos
       WHERE id_equipamento = ?
       FOR UPDATE`,
      [id]
    );

    if (equipamentos.length === 0 || !equipamentos[0].ativo) {
      await conexao.rollback();
      return 0;
    }
    if (equipamentos[0].situacao === 'Locado') {
      const erro = new Error(
        'Não é possível baixar um equipamento que está em uma retirada ativa.'
      );
      erro.code = 'EQUIPAMENTO_LOCADO';
      throw erro;
    }

    await conexao.query(
      `UPDATE equipamentos
       SET ativo = 0, situacao = 'Baixado'
       WHERE id_equipamento = ?`,
      [id]
    );
    await conexao.query(
      `INSERT INTO movimentacoes_equipamentos
       (id_equipamento, id_usuario, tipo, quantidade)
       VALUES (?, ?, 'Baixa', 1)`,
      [id, idUsuario]
    );
    await conexao.commit();
    return 1;
  } catch (error) {
    await conexao.rollback();
    throw error;
  } finally {
    conexao.release();
  }
};

const registrarEntrada = async (
  idModelo,
  numeroSerie,
  observacao,
  idUsuario
) => cadastrarEquipamento(
  idModelo,
  numeroSerie,
  observacao,
  'Disponível',
  idUsuario
);

const validarUnidade = (item) => {
  if (Number(item.quantidade) !== 1) {
    const erro = new Error('Cada equipamento representa uma única unidade.');
    erro.code = 'QUANTIDADE_INVALIDA';
    throw erro;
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
    let valorLocacaoCentavos = 0;
    for (const item of itensOrdenados) {
      validarUnidade(item);
      const [[equipamento]] = await conexao.query(
        `SELECT e.id_equipamento, e.situacao, e.ativo,
                m.nome AS modelo, m.preco
         FROM equipamentos e
         INNER JOIN modelos m ON m.id_modelo = e.id_modelo
         WHERE e.id_equipamento = ?
         FOR UPDATE`,
        [item.id_equipamento]
      );
      if (!equipamento) {
        const erro = new Error(`O equipamento ${item.id_equipamento} não foi encontrado.`);
        erro.code = 'EQUIPAMENTO_NAO_ENCONTRADO';
        throw erro;
      }
      if (!equipamento.ativo || equipamento.situacao === 'Baixado') {
        const erro = new Error(`O equipamento "${equipamento.modelo}" foi baixado.`);
        erro.code = 'EQUIPAMENTO_BAIXADO';
        throw erro;
      }
      if (equipamento.situacao !== 'Disponível') {
        const erro = new Error(
          `O equipamento "${equipamento.modelo}" não está disponível para locação.`
        );
        erro.code = 'ESTOQUE_INSUFICIENTE';
        throw erro;
      }
      valorLocacaoCentavos += Math.round(Number(equipamento.preco) * 100);
    }

    const [locacao] = await conexao.query(
      `INSERT INTO locacoes
       (id_cliente, id_usuario, data_retirada, data_prevista_devolucao)
       VALUES (?, ?, ?, ?)`,
      [idCliente, idUsuario, dataRetirada, dataPrevistaDevolucao]
    );

    for (const item of itensOrdenados) {
      await conexao.query(
        `INSERT INTO locacao_equipamentos
         (id_locacao, id_equipamento, quantidade)
         VALUES (?, ?, 1)`,
        [locacao.insertId, item.id_equipamento]
      );
      await conexao.query(
        `UPDATE equipamentos SET situacao = 'Locado' WHERE id_equipamento = ?`,
        [item.id_equipamento]
      );
      await conexao.query(
        `INSERT INTO movimentacoes_equipamentos
         (id_equipamento, id_usuario, id_locacao, tipo, quantidade)
         VALUES (?, ?, ?, 'Retirada', 1)`,
        [item.id_equipamento, idUsuario, locacao.insertId]
      );
    }
    await contasPagarService.criarContaAutomatica(conexao, {
      origem: 'Locação',
      descricao: `Locação #${locacao.insertId}`,
      valorCentavos: valorLocacaoCentavos,
      idLocacao: locacao.insertId,
      vencimento: dataPrevistaDevolucao
    });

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
    const [[locacao]] = await conexao.query(
      `SELECT l.situacao,
              EXISTS(
                SELECT 1
                FROM locacao_equipamentos le
                WHERE le.id_locacao = l.id_locacao
                  AND le.data_devolucao IS NOT NULL
              ) AS possui_devolucao
       FROM locacoes l
       WHERE l.id_locacao = ?
       FOR UPDATE`,
      [idLocacao]
    );
    if (!locacao) {
      const erro = new Error('Retirada não encontrada.');
      erro.code = 'RETIRADA_NAO_ENCONTRADA';
      throw erro;
    }
    if (locacao.situacao !== 'Ativa') {
      const erro = new Error('Somente retiradas ativas podem ser editadas.');
      erro.code = 'RETIRADA_INATIVA';
      throw erro;
    }
    if (Number(locacao.possui_devolucao) === 1) {
      const erro = new Error(
        'Não é possível editar uma locação depois que um equipamento foi devolvido.'
      );
      erro.code = 'RETIRADA_COM_DEVOLUCAO';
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

    itensNovos.forEach(validarUnidade);
    const [itensAtuais] = await conexao.query(
      `SELECT id_equipamento
       FROM locacao_equipamentos
       WHERE id_locacao = ?
       ORDER BY id_equipamento`,
      [idLocacao]
    );
    const idsAtuais = new Set(itensAtuais.map((item) => item.id_equipamento));
    const idsNovos = new Set(itensNovos.map((item) => item.id_equipamento));
    const ids = [...new Set([...idsAtuais, ...idsNovos])].sort((a, b) => a - b);
    const [equipamentos] = await conexao.query(
      `SELECT id_equipamento, situacao, ativo
       FROM equipamentos
       WHERE id_equipamento IN (${ids.map(() => '?').join(', ')})
       ORDER BY id_equipamento
       FOR UPDATE`,
      ids
    );
    if (equipamentos.length !== ids.length) {
      const erro = new Error('Um ou mais equipamentos não foram encontrados.');
      erro.code = 'EQUIPAMENTO_NAO_ENCONTRADO';
      throw erro;
    }

    for (const item of itensNovos) {
      const equipamento = equipamentos.find(
        (atual) => atual.id_equipamento === item.id_equipamento
      );
      if (!equipamento.ativo || equipamento.situacao === 'Baixado') {
        const erro = new Error('Um dos equipamentos selecionados foi baixado.');
        erro.code = 'EQUIPAMENTO_BAIXADO';
        throw erro;
      }
      if (
        equipamento.situacao !== 'Disponível' &&
        !(equipamento.situacao === 'Locado' && idsAtuais.has(item.id_equipamento))
      ) {
        const erro = new Error('Um dos equipamentos selecionados não está disponível.');
        erro.code = 'ESTOQUE_INSUFICIENTE';
        throw erro;
      }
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
         VALUES (?, ?, ?, 'Estorno', 1)`,
        [item.id_equipamento, idUsuario, idLocacao]
      );
    }
    for (const item of itensNovos) {
      await conexao.query(
        `INSERT INTO locacao_equipamentos
         (id_locacao, id_equipamento, quantidade)
         VALUES (?, ?, 1)`,
        [idLocacao, item.id_equipamento]
      );
      await conexao.query(
        `INSERT INTO movimentacoes_equipamentos
         (id_equipamento, id_usuario, id_locacao, tipo, quantidade)
         VALUES (?, ?, ?, 'Retirada', 1)`,
        [item.id_equipamento, idUsuario, idLocacao]
      );
    }
    for (const equipamento of equipamentos) {
      const situacao = idsNovos.has(equipamento.id_equipamento)
        ? 'Locado'
        : equipamento.situacao === 'Locado'
          ? 'Disponível'
          : equipamento.situacao;
      await conexao.query(
        'UPDATE equipamentos SET situacao = ? WHERE id_equipamento = ?',
        [situacao, equipamento.id_equipamento]
      );
    }
    const [[{ valorTotal }]] = await conexao.query(
      `SELECT COALESCE(SUM(m.preco), 0) AS valorTotal
       FROM locacao_equipamentos le
       INNER JOIN equipamentos e ON e.id_equipamento = le.id_equipamento
       INNER JOIN modelos m ON m.id_modelo = e.id_modelo
       WHERE le.id_locacao = ?`,
      [idLocacao]
    );
    const [[{ cliente }]] = await conexao.query(
      'SELECT nome AS cliente FROM clientes WHERE id_cliente = ?',
      [idCliente]
    );
    await contasPagarService.atualizarContaLocacao(conexao, {
      idLocacao,
      valorCentavos: Math.round(Number(valorTotal) * 100),
      vencimento: dataPrevistaDevolucao,
      descricao: `Locação #${idLocacao} — ${cliente}`
    });

    await conexao.commit();
  } catch (error) {
    await conexao.rollback();
    throw error;
  } finally {
    conexao.release();
  }
};

const devolverEquipamentos = async (idLocacao, itens, idUsuario) => {
  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();

    const [[locacao]] = await conexao.query(
      'SELECT situacao FROM locacoes WHERE id_locacao = ? FOR UPDATE',
      [idLocacao]
    );
    if (!locacao) {
      const erro = new Error('Locação não encontrada.');
      erro.code = 'RETIRADA_NAO_ENCONTRADA';
      throw erro;
    }
    if (locacao.situacao !== 'Ativa') {
      const erro = new Error('Somente locações ativas aceitam devoluções.');
      erro.code = 'RETIRADA_INATIVA';
      throw erro;
    }

    const itensOrdenados = [...itens].sort(
      (a, b) => a.id_equipamento - b.id_equipamento
    );
    for (const itemDevolucao of itensOrdenados) {
      const [[item]] = await conexao.query(
        `SELECT le.data_devolucao, e.situacao, e.ativo, m.taxa_manutencao
         FROM locacao_equipamentos le
         INNER JOIN equipamentos e ON e.id_equipamento = le.id_equipamento
         INNER JOIN modelos m ON m.id_modelo = e.id_modelo
         WHERE le.id_locacao = ? AND le.id_equipamento = ?
         FOR UPDATE`,
        [idLocacao, itemDevolucao.id_equipamento]
      );
      if (!item) {
        const erro = new Error('O equipamento não pertence a esta locação.');
        erro.code = 'EQUIPAMENTO_NAO_ASSOCIADO';
        throw erro;
      }
      if (item.data_devolucao) {
        const erro = new Error('Este equipamento já foi devolvido.');
        erro.code = 'EQUIPAMENTO_JA_DEVOLVIDO';
        throw erro;
      }
      if (!item.ativo || item.situacao !== 'Locado') {
        const erro = new Error('A situação atual do equipamento não permite devolução.');
        erro.code = 'ESTOQUE_INCONSISTENTE';
        throw erro;
      }

      const situacaoDevolucao = itemDevolucao.encaminhar_para_manutencao
        ? 'Em Manutenção'
        : 'Disponível';
      await conexao.query(
        `UPDATE locacao_equipamentos
         SET data_devolucao = CURRENT_TIMESTAMP,
             observacao_devolucao = ?,
             situacao_devolucao = ?
         WHERE id_locacao = ? AND id_equipamento = ?`,
        [
          itemDevolucao.observacao,
          situacaoDevolucao,
          idLocacao,
          itemDevolucao.id_equipamento
        ]
      );
      await conexao.query(
        'UPDATE equipamentos SET situacao = ? WHERE id_equipamento = ?',
        [situacaoDevolucao, itemDevolucao.id_equipamento]
      );
      if (itemDevolucao.encaminhar_para_manutencao) {
        const [resultadoManutencao] = await conexao.query(
          `INSERT INTO manutencoes
           (id_equipamento, id_locacao, id_usuario, taxa_manutencao, observacao)
           VALUES (?, ?, ?, ?, ?)`,
          [
            itemDevolucao.id_equipamento,
            idLocacao,
            idUsuario,
            item.taxa_manutencao,
            itemDevolucao.observacao
          ]
        );
        await contasPagarService.criarContaAutomatica(conexao, {
          origem: 'Manutenção',
          descricao: `Manutenção #${resultadoManutencao.insertId}`,
          valorCentavos: Math.round(Number(item.taxa_manutencao) * 100),
          idManutencao: resultadoManutencao.insertId
        });
      }
      await conexao.query(
        `INSERT INTO movimentacoes_equipamentos
         (id_equipamento, id_usuario, id_locacao, tipo, quantidade)
         VALUES (?, ?, ?, 'Devolução', 1)`,
        [itemDevolucao.id_equipamento, idUsuario, idLocacao]
      );
    }

    const [[{ pendentes }]] = await conexao.query(
      `SELECT COUNT(*) AS pendentes
       FROM locacao_equipamentos
       WHERE id_locacao = ? AND data_devolucao IS NULL`,
      [idLocacao]
    );
    const locacaoConcluida = Number(pendentes) === 0;
    if (locacaoConcluida) {
      await conexao.query(
        `UPDATE locacoes SET situacao = 'Concluída' WHERE id_locacao = ?`,
        [idLocacao]
      );
    }

    await conexao.commit();
    return {
      quantidadeDevolvida: itensOrdenados.length,
      locacaoConcluida
    };
  } catch (error) {
    await conexao.rollback();
    throw error;
  } finally {
    conexao.release();
  }
};

const devolverEquipamento = async (
  idLocacao,
  idEquipamento,
  observacao,
  encaminharParaManutencao,
  idUsuario
) => {
  const resultado = await devolverEquipamentos(
    idLocacao,
    [{
      id_equipamento: idEquipamento,
      observacao,
      encaminhar_para_manutencao: encaminharParaManutencao
    }],
    idUsuario
  );
  return {
    ...resultado,
    situacaoDevolucao: encaminharParaManutencao ? 'Em Manutenção' : 'Disponível'
  };
};

const cancelarRetirada = async (idLocacao, idUsuario) => {
  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    const [[locacao]] = await conexao.query(
      `SELECT l.situacao,
              EXISTS(
                SELECT 1
                FROM locacao_equipamentos le
                WHERE le.id_locacao = l.id_locacao
                  AND le.data_devolucao IS NOT NULL
              ) AS possui_devolucao
       FROM locacoes l
       WHERE l.id_locacao = ?
       FOR UPDATE`,
      [idLocacao]
    );
    if (!locacao) {
      const erro = new Error('Retirada não encontrada.');
      erro.code = 'RETIRADA_NAO_ENCONTRADA';
      throw erro;
    }
    if (locacao.situacao !== 'Ativa') {
      const erro = new Error('A retirada já está cancelada.');
      erro.code = 'RETIRADA_INATIVA';
      throw erro;
    }
    if (Number(locacao.possui_devolucao) === 1) {
      const erro = new Error(
        'Não é possível cancelar uma locação depois que um equipamento foi devolvido.'
      );
      erro.code = 'RETIRADA_COM_DEVOLUCAO';
      throw erro;
    }

    const [itens] = await conexao.query(
      `SELECT le.id_equipamento, e.situacao
       FROM locacao_equipamentos le
       INNER JOIN equipamentos e ON e.id_equipamento = le.id_equipamento
       WHERE le.id_locacao = ?
       ORDER BY le.id_equipamento
       FOR UPDATE`,
      [idLocacao]
    );
    for (const item of itens) {
      if (item.situacao === 'Locado') {
        await conexao.query(
          `UPDATE equipamentos
           SET situacao = 'Disponível'
           WHERE id_equipamento = ?`,
          [item.id_equipamento]
        );
      }
      await conexao.query(
        `INSERT INTO movimentacoes_equipamentos
         (id_equipamento, id_usuario, id_locacao, tipo, quantidade)
         VALUES (?, ?, ?, 'Estorno', 1)`,
        [item.id_equipamento, idUsuario, idLocacao]
      );
    }
    await contasPagarService.cancelarContaLocacao(conexao, idLocacao);
    await conexao.query(
      `UPDATE locacoes SET situacao = 'Cancelada' WHERE id_locacao = ?`,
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
  const [linhas] = await pool.query(`
    SELECT
      l.id_locacao,
      l.id_cliente,
      c.nome AS cliente,
      u.nome AS responsavel,
      l.data_retirada,
      l.data_prevista_devolucao,
      l.situacao,
      EXISTS(
        SELECT 1
        FROM locacao_equipamentos le
        WHERE le.id_locacao = l.id_locacao
          AND le.data_devolucao IS NOT NULL
      ) AS possui_devolucao,
      le.id_equipamento AS item_id_equipamento,
      m.nome AS item_nome,
      e.numero_serie AS item_numero_serie,
      m.taxa_manutencao AS item_taxa_manutencao,
      le.data_devolucao AS item_data_devolucao,
      le.observacao_devolucao AS item_observacao_devolucao,
      le.situacao_devolucao AS item_situacao_devolucao
    FROM locacoes l
    INNER JOIN clientes c ON c.id_cliente = l.id_cliente
    INNER JOIN usuarios u ON u.id_usuario = l.id_usuario
    LEFT JOIN locacao_equipamentos le ON le.id_locacao = l.id_locacao
    LEFT JOIN equipamentos e ON e.id_equipamento = le.id_equipamento
    LEFT JOIN modelos m ON m.id_modelo = e.id_modelo
    ORDER BY l.id_locacao DESC, m.nome, e.numero_serie
  `);

  const retiradasPorId = new Map();
  for (const linha of linhas) {
    let retirada = retiradasPorId.get(linha.id_locacao);
    if (!retirada) {
      retirada = {
        id_locacao: linha.id_locacao,
        id_cliente: linha.id_cliente,
        cliente: linha.cliente,
        responsavel: linha.responsavel,
        data_retirada: linha.data_retirada,
        data_prevista_devolucao: linha.data_prevista_devolucao,
        situacao: linha.situacao,
        possui_devolucao: linha.possui_devolucao,
        itens: [],
        equipamentos: ''
      };
      retiradasPorId.set(linha.id_locacao, retirada);
    }

    if (linha.item_id_equipamento !== null) {
      retirada.itens.push({
        id_equipamento: linha.item_id_equipamento,
        nome: linha.item_nome,
        numero_serie: linha.item_numero_serie,
        taxa_manutencao: linha.item_taxa_manutencao,
        quantidade: 1,
        data_devolucao: linha.item_data_devolucao,
        observacao_devolucao: linha.item_observacao_devolucao,
        situacao_devolucao: linha.item_situacao_devolucao
      });
    }
  }

  const retiradas = [...retiradasPorId.values()];
  for (const retirada of retiradas) {
    retirada.equipamentos = retirada.itens
      .map((item) => `${item.nome} (${item.numero_serie})`)
      .join(', ');
  }
  return retiradas;
};

module.exports = {
  listarEquipamentos,
  listarManutencoes,
  cadastrarEquipamento,
  registrarEntrada,
  registrarRetirada,
  atualizarRetirada,
  devolverEquipamento,
  devolverEquipamentos,
  cancelarRetirada,
  listarRetiradas,
  atualizarEquipamento,
  atualizarSituacaoEquipamento,
  excluirEquipamento
};
