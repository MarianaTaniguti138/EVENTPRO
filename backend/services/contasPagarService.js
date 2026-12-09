const pool = require('../config/db');

const listarContas = async () => {
  const [contas] = await pool.query(`
    SELECT
      cp.id_conta,
      cp.origem,
      cp.descricao,
      cp.valor_total,
      cp.situacao,
      cp.id_locacao,
      cp.id_manutencao,
      cp.data_criacao,
      COALESCE(c.nome, cm.nome) AS cliente,
      mt.data_inicio AS manutencao_data_inicio,
      mt.id_locacao AS manutencao_id_locacao,
      e.numero_serie AS manutencao_numero_serie,
      m.nome AS manutencao_modelo
    FROM contas_pagar cp
    LEFT JOIN locacoes l ON l.id_locacao = cp.id_locacao
    LEFT JOIN clientes c ON c.id_cliente = l.id_cliente
    LEFT JOIN manutencoes mt ON mt.id_manutencao = cp.id_manutencao
    LEFT JOIN locacoes lm ON lm.id_locacao = mt.id_locacao
    LEFT JOIN clientes cm ON cm.id_cliente = lm.id_cliente
    LEFT JOIN equipamentos e ON e.id_equipamento = mt.id_equipamento
    LEFT JOIN modelos m ON m.id_modelo = e.id_modelo
    ORDER BY cp.data_criacao DESC, cp.id_conta DESC
  `);
  if (contas.length === 0) return [];

  const idsContas = contas.map((conta) => conta.id_conta);
  const marcadores = idsContas.map(() => '?').join(', ');
  const [parcelas] = await pool.query(
    `SELECT id_parcela, id_conta, numero_parcela, valor, data_vencimento, situacao
     FROM parcelas_pagar
     WHERE id_conta IN (${marcadores})
     ORDER BY id_conta, numero_parcela`,
    idsContas
  );
  const idsParcelas = parcelas.map((parcela) => parcela.id_parcela);
  let pagamentos = [];
  if (idsParcelas.length > 0) {
    const marcadoresParcelas = idsParcelas.map(() => '?').join(', ');
    [pagamentos] = await pool.query(
      `SELECT id_pagamento, id_parcela, data_pagamento, valor_pago, forma_pagamento
       FROM pagamentos_pagar
       WHERE id_parcela IN (${marcadoresParcelas})
       ORDER BY data_pagamento, id_pagamento`,
      idsParcelas
    );
  }

  const pagamentosPorParcela = new Map();
  for (const pagamento of pagamentos) {
    const lista = pagamentosPorParcela.get(pagamento.id_parcela) || [];
    lista.push(pagamento);
    pagamentosPorParcela.set(pagamento.id_parcela, lista);
  }
  const parcelasPorConta = new Map();
  for (const parcela of parcelas) {
    parcela.pagamentos = pagamentosPorParcela.get(parcela.id_parcela) || [];
    const lista = parcelasPorConta.get(parcela.id_conta) || [];
    lista.push(parcela);
    parcelasPorConta.set(parcela.id_conta, lista);
  }
  return contas.map((conta) => ({
    ...conta,
    parcelas: parcelasPorConta.get(conta.id_conta) || []
  }));
};

const valorEmCentavos = (valor) => Math.round(Number(valor) * 100);

function dataComMeses(dataISO, meses) {
  const [ano, mes, dia] = dataISO.split('-').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1 + meses, 1));
  const ultimoDia = new Date(Date.UTC(
    data.getUTCFullYear(),
    data.getUTCMonth() + 1,
    0
  )).getUTCDate();
  data.setUTCDate(Math.min(dia, ultimoDia));
  return data.toISOString().slice(0, 10);
}

async function inserirParcelas(conexao, idConta, valorTotalCentavos, quantidade, vencimento) {
  const valorBase = Math.floor(valorTotalCentavos / quantidade);
  const restoCentavos = valorTotalCentavos % quantidade;
  for (let indice = 0; indice < quantidade; indice += 1) {
    const valorParcela = valorBase + (indice < restoCentavos ? 1 : 0);
    await conexao.query(
      `INSERT INTO parcelas_pagar
       (id_conta, numero_parcela, valor, data_vencimento, situacao)
       VALUES (?, ?, ?, ?, ?)`,
      [
        idConta,
        indice + 1,
        valorParcela / 100,
        dataComMeses(vencimento, indice),
        valorParcela === 0 ? 'Paga' : 'Pendente'
      ]
    );
  }
}

const criarContaAutomatica = async (
  conexao,
  { origem, descricao, valorCentavos, idLocacao = null, idManutencao = null, vencimento }
) => {
  const idOrigem = origem === 'Locação' ? idLocacao : idManutencao;
  const colunaOrigem = origem === 'Locação' ? 'id_locacao' : 'id_manutencao';
  const [[existente]] = await conexao.query(
    `SELECT id_conta FROM contas_pagar WHERE ${colunaOrigem} = ? FOR UPDATE`,
    [idOrigem]
  );
  if (existente) return existente.id_conta;

  const situacao = valorCentavos === 0 ? 'Paga' : 'Pendente';
  const dataVencimento = vencimento || (
    await conexao.query('SELECT CURRENT_DATE() AS hoje')
  )[0][0].hoje;
  const [resultado] = await conexao.query(
    `INSERT INTO contas_pagar
     (origem, descricao, valor_total, situacao, id_locacao, id_manutencao)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      origem,
      descricao,
      valorCentavos / 100,
      situacao,
      idLocacao,
      idManutencao
    ]
  );
  await inserirParcelas(
    conexao,
    resultado.insertId,
    valorCentavos,
    1,
    dataVencimento
  );
  return resultado.insertId;
};

const atualizarContaLocacao = async (
  conexao,
  { idLocacao, valorCentavos, vencimento, descricao }
) => {
  const [[conta]] = await conexao.query(
    'SELECT id_conta, valor_total FROM contas_pagar WHERE id_locacao = ? FOR UPDATE',
    [idLocacao]
  );
  if (!conta) {
    return criarContaAutomatica(conexao, {
      origem: 'Locação',
      descricao,
      valorCentavos,
      idLocacao,
      vencimento
    });
  }

  const [[{ pagamentos }]] = await conexao.query(
    `SELECT COUNT(pg.id_pagamento) AS pagamentos
     FROM parcelas_pagar pp
     LEFT JOIN pagamentos_pagar pg ON pg.id_parcela = pp.id_parcela
     WHERE pp.id_conta = ?`,
    [conta.id_conta]
  );
  if (Number(pagamentos) > 0) {
    const error = new Error(
      'A locação não pode ser editada porque já existem pagamentos registrados.'
    );
    error.code = 'CONTA_LOCACAO_COM_PAGAMENTO';
    throw error;
  }

  const situacao = valorCentavos === 0 ? 'Paga' : 'Pendente';
  await conexao.query(
    `UPDATE contas_pagar
     SET descricao = ?, valor_total = ?, situacao = ?
     WHERE id_conta = ?`,
    [descricao, valorCentavos / 100, situacao, conta.id_conta]
  );
  if (Number(pagamentos) === 0) {
    await conexao.query('DELETE FROM parcelas_pagar WHERE id_conta = ?', [conta.id_conta]);
    await inserirParcelas(conexao, conta.id_conta, valorCentavos, 1, vencimento);
  }
  return conta.id_conta;
};

const cancelarContaLocacao = async (conexao, idLocacao) => {
  const [[conta]] = await conexao.query(
    'SELECT id_conta FROM contas_pagar WHERE id_locacao = ? FOR UPDATE',
    [idLocacao]
  );
  if (!conta) return;

  const [[{ pagamentos }]] = await conexao.query(
    `SELECT COUNT(pg.id_pagamento) AS pagamentos
     FROM parcelas_pagar pp
     LEFT JOIN pagamentos_pagar pg ON pg.id_parcela = pp.id_parcela
     WHERE pp.id_conta = ?`,
    [conta.id_conta]
  );
  if (Number(pagamentos) > 0) {
    const error = new Error(
      'A locação não pode ser cancelada porque já existem pagamentos registrados.'
    );
    error.code = 'CONTA_LOCACAO_COM_PAGAMENTO';
    throw error;
  }
  await conexao.query(
    `UPDATE contas_pagar SET situacao = 'Cancelada' WHERE id_conta = ?`,
    [conta.id_conta]
  );
  await conexao.query(
    `UPDATE parcelas_pagar SET situacao = 'Cancelada' WHERE id_conta = ?`,
    [conta.id_conta]
  );
};

const programarParcelas = async ({
  idConta,
  quantidadeParcelas,
  primeiroVencimento
}) => {
  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    const [[conta]] = await conexao.query(
      'SELECT id_conta, valor_total, situacao FROM contas_pagar WHERE id_conta = ? FOR UPDATE',
      [idConta]
    );
    if (!conta) {
      const error = new Error('Conta a pagar não encontrada.');
      error.code = 'CONTA_NAO_ENCONTRADA';
      throw error;
    }
    if (conta.situacao === 'Cancelada' || conta.situacao === 'Paga') {
      const error = new Error('Esta conta não aceita alteração de parcelas.');
      error.code = 'CONTA_INDISPONIVEL';
      throw error;
    }

    const [[{ pagamentos }]] = await conexao.query(
      `SELECT COUNT(pg.id_pagamento) AS pagamentos
       FROM parcelas_pagar pp
       LEFT JOIN pagamentos_pagar pg ON pg.id_parcela = pp.id_parcela
       WHERE pp.id_conta = ?`,
      [idConta]
    );
    if (Number(pagamentos) > 0) {
      const error = new Error('Não é possível alterar o parcelamento após iniciar os pagamentos.');
      error.code = 'PARCELAMENTO_INICIADO';
      throw error;
    }

    await conexao.query('DELETE FROM parcelas_pagar WHERE id_conta = ?', [idConta]);
    const totalCentavos = valorEmCentavos(conta.valor_total);
    if (totalCentavos < quantidadeParcelas) {
      const error = new Error(
        'A quantidade de parcelas não pode exceder o valor total em centavos.'
      );
      error.code = 'PARCELAS_INVALIDAS';
      throw error;
    }
    await inserirParcelas(
      conexao,
      idConta,
      totalCentavos,
      quantidadeParcelas,
      primeiroVencimento
    );
    await conexao.query(
      `UPDATE contas_pagar SET situacao = 'Pendente' WHERE id_conta = ?`,
      [idConta]
    );
    await conexao.commit();
  } catch (error) {
    await conexao.rollback();
    throw error;
  } finally {
    conexao.release();
  }
};

const registrarPagamento = async ({
  idConta,
  idParcela,
  dataPagamento,
  valorCentavos,
  formaPagamento
}) => {
  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    const [[conta]] = await conexao.query(
      'SELECT id_conta, valor_total, situacao FROM contas_pagar WHERE id_conta = ? FOR UPDATE',
      [idConta]
    );
    if (!conta) {
      const error = new Error('Conta a pagar não encontrada.');
      error.code = 'CONTA_NAO_ENCONTRADA';
      throw error;
    }
    if (conta.situacao === 'Cancelada') {
      const error = new Error('Não é possível pagar uma conta cancelada.');
      error.code = 'CONTA_INDISPONIVEL';
      throw error;
    }

    const [[parcela]] = await conexao.query(
      `SELECT id_parcela, valor
       FROM parcelas_pagar
       WHERE id_parcela = ? AND id_conta = ?
       FOR UPDATE`,
      [idParcela, idConta]
    );
    if (!parcela) {
      const error = new Error('A parcela informada não pertence a esta conta.');
      error.code = 'PARCELA_NAO_ENCONTRADA';
      throw error;
    }

    const [[{ valorPago }]] = await conexao.query(
      `SELECT COALESCE(SUM(valor_pago), 0) AS valorPago
       FROM pagamentos_pagar
       WHERE id_parcela = ?`,
      [idParcela]
    );
    const valorParcelaCentavos = Math.round(Number(parcela.valor) * 100);
    const valorJaPagoCentavos = Math.round(Number(valorPago) * 100);
    if (valorJaPagoCentavos + valorCentavos > valorParcelaCentavos) {
      const error = new Error('O pagamento não pode exceder o saldo da parcela.');
      error.code = 'PAGAMENTO_EXCEDE_SALDO';
      throw error;
    }

    await conexao.query(
      `INSERT INTO pagamentos_pagar
       (id_parcela, data_pagamento, valor_pago, forma_pagamento)
       VALUES (?, ?, ?, ?)`,
      [idParcela, dataPagamento, valorCentavos / 100, formaPagamento]
    );
    const parcelaSituacao = valorJaPagoCentavos + valorCentavos === valorParcelaCentavos
      ? 'Paga'
      : 'Parcial';
    await conexao.query(
      'UPDATE parcelas_pagar SET situacao = ? WHERE id_parcela = ?',
      [parcelaSituacao, idParcela]
    );

    const [[{ totalPago }]] = await conexao.query(
      `SELECT COALESCE(SUM(pg.valor_pago), 0) AS totalPago
       FROM pagamentos_pagar pg
       INNER JOIN parcelas_pagar pp ON pp.id_parcela = pg.id_parcela
       WHERE pp.id_conta = ?`,
      [idConta]
    );
    const totalCentavos = Math.round(Number(conta.valor_total) * 100);
    const totalPagoCentavos = Math.round(Number(totalPago) * 100);
    const contaSituacao = totalPagoCentavos === totalCentavos
      ? 'Paga'
      : 'Parcial';
    await conexao.query(
      'UPDATE contas_pagar SET situacao = ? WHERE id_conta = ?',
      [contaSituacao, idConta]
    );
    await conexao.commit();
  } catch (error) {
    await conexao.rollback();
    throw error;
  } finally {
    conexao.release();
  }
};

module.exports = {
  listarContas,
  criarContaAutomatica,
  atualizarContaLocacao,
  cancelarContaLocacao,
  programarParcelas,
  registrarPagamento
};
