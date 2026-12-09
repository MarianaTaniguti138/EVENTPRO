const contasPagarService = require('../services/contasPagarService');

const formasPagamento = [
  'Dinheiro',
  'Pix',
  'Cartão',
  'Transferência',
  'Boleto'
];

function valorEmCentavos(valor) {
  const texto = String(valor ?? '').trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(texto)) return null;
  const numero = Number(texto);
  if (!Number.isFinite(numero) || numero <= 0 || numero > 99999999.99) return null;
  return Math.round(numero * 100);
}

function dataValida(data) {
  if (typeof data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const valor = new Date(`${data}T00:00:00.000Z`);
  return !Number.isNaN(valor.getTime()) && valor.toISOString().slice(0, 10) === data;
}

const listarContas = async (req, res) => {
  try {
    return res.json(await contasPagarService.listarContas());
  } catch (error) {
    console.error('Erro ao listar contas a pagar:', error);
    return res.status(500).json({ mensagem: 'Erro ao listar contas a pagar.' });
  }
};

const programarParcelas = async (req, res) => {
  const idConta = Number(req.params.id);
  const quantidadeParcelas = Number(req.body?.quantidade_parcelas);
  const primeiroVencimento = req.body?.primeiro_vencimento;
  if (!Number.isSafeInteger(idConta) || idConta <= 0) {
    return res.status(400).json({ mensagem: 'O identificador da conta é inválido.' });
  }
  if (!Number.isInteger(quantidadeParcelas) ||
      quantidadeParcelas < 1 || quantidadeParcelas > 60) {
    return res.status(400).json({ mensagem: 'Informe de 1 a 60 parcelas.' });
  }
  if (!dataValida(primeiroVencimento)) {
    return res.status(400).json({ mensagem: 'Informe uma data de vencimento válida.' });
  }

  try {
    await contasPagarService.programarParcelas({
      idConta,
      quantidadeParcelas,
      primeiroVencimento
    });
    return res.json({ mensagem: 'Parcelamento atualizado com sucesso.' });
  } catch (error) {
    if (error.code === 'CONTA_NAO_ENCONTRADA') {
      return res.status(404).json({ mensagem: error.message });
    }
    if (error.code === 'CONTA_INDISPONIVEL' ||
        error.code === 'PARCELAMENTO_INICIADO') {
      return res.status(409).json({ mensagem: error.message });
    }
    if (error.code === 'PARCELAS_INVALIDAS') {
      return res.status(400).json({ mensagem: error.message });
    }
    console.error('Erro ao programar parcelas:', error);
    return res.status(500).json({ mensagem: 'Erro ao programar parcelas.' });
  }
};

const registrarPagamento = async (req, res) => {
  const idConta = Number(req.params.id);
  const idParcela = Number(req.params.idParcela);
  const dataPagamento = req.body?.data_pagamento;
  const valorCentavos = valorEmCentavos(req.body?.valor_pago);
  const formaPagamento = req.body?.forma_pagamento;

  if (!Number.isSafeInteger(idConta) || idConta <= 0 ||
      !Number.isSafeInteger(idParcela) || idParcela <= 0) {
    return res.status(400).json({ mensagem: 'O identificador da conta ou parcela é inválido.' });
  }
  if (!dataValida(dataPagamento)) {
    return res.status(400).json({ mensagem: 'Informe uma data de pagamento válida.' });
  }
  if (valorCentavos === null) {
    return res.status(400).json({ mensagem: 'Informe um valor de pagamento positivo, com até duas casas decimais.' });
  }
  if (!formasPagamento.includes(formaPagamento)) {
    return res.status(400).json({ mensagem: 'Selecione uma forma de pagamento válida.' });
  }

  try {
    await contasPagarService.registrarPagamento({
      idConta,
      idParcela,
      dataPagamento,
      valorCentavos,
      formaPagamento
    });
    return res.json({ mensagem: 'Pagamento registrado com sucesso.' });
  } catch (error) {
    if (error.code === 'CONTA_NAO_ENCONTRADA' ||
        error.code === 'PARCELA_NAO_ENCONTRADA') {
      return res.status(404).json({ mensagem: error.message });
    }
    if (error.code === 'PAGAMENTO_EXCEDE_SALDO' ||
        error.code === 'CONTA_INDISPONIVEL') {
      return res.status(409).json({ mensagem: error.message });
    }
    console.error('Erro ao registrar pagamento:', error);
    return res.status(500).json({ mensagem: 'Erro ao registrar pagamento.' });
  }
};

module.exports = {
  listarContas,
  programarParcelas,
  registrarPagamento
};
