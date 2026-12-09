
const equipamentoService = require('../services/equipamentoService');

const situacoesPermitidas = [
  'Disponível',
  'Em Manutenção'
];

// Listar equipamentos
const listarEquipamentos = async (req, res) => {
  try {
    const equipamentos = await equipamentoService.listarEquipamentos();

    return res.status(200).json(equipamentos);
  } catch (error) {
    console.error('Erro ao listar equipamentos:', error);

    return res.status(500).json({
      mensagem: 'Erro ao listar equipamentos.'
    });
  }
};

const listarManutencoes = async (req, res) => {
  try {
    const manutencoes = await equipamentoService.listarManutencoes();
    return res.status(200).json(manutencoes);
  } catch (error) {
    console.error('Erro ao listar manutenções:', error);
    return res.status(500).json({ mensagem: 'Erro ao listar manutenções.' });
  }
};

const validarDadosEquipamento = (body, exigeSituacao) => {
  const {
    id_modelo: modeloRecebido,
    numero_serie: numeroSerieRecebido,
    observacao,
    situacao
  } = body || {};
  const idModelo = Number(modeloRecebido);
  const numeroSerie = typeof numeroSerieRecebido === 'string'
    ? numeroSerieRecebido.trim()
    : '';

  if (!Number.isSafeInteger(idModelo) || idModelo <= 0) {
    return { erro: 'Selecione um modelo válido.' };
  }
  if (!numeroSerie || numeroSerie.length > 100) {
    return { erro: 'Informe um número de série de até 100 caracteres.' };
  }
  if (observacao != null && typeof observacao !== 'string') {
    return { erro: 'A observação informada é inválida.' };
  }
  if (exigeSituacao && !situacoesPermitidas.includes(situacao)) {
    return { erro: 'Selecione uma situação válida.' };
  }
  return {
    dados: {
      idModelo,
      numeroSerie,
      observacao: observacao?.trim() || null,
      situacao
    }
  };
};

// Cadastrar equipamento
const cadastrarEquipamento = async (req, res) => {
  try {
    const validacao = validarDadosEquipamento(req.body, true);
    if (validacao.erro) {
      return res.status(400).json({ mensagem: validacao.erro });
    }

    const { idModelo, numeroSerie, observacao, situacao } = validacao.dados;
    const equipamentoId = await equipamentoService.cadastrarEquipamento(
      idModelo,
      numeroSerie,
      observacao,
      situacao,
      req.usuario.id_usuario
    );

    return res.status(201).json({
      mensagem: 'Equipamento cadastrado com sucesso!',
      id_equipamento: equipamentoId
    });

  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        mensagem: 'Este número de série já está cadastrado.'
      });
    }

    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({
        mensagem: 'O modelo selecionado não existe.'
      });
    }

    console.error('Erro ao cadastrar equipamento:', error);

    return res.status(500).json({
      mensagem: 'Erro ao cadastrar equipamento.'
    });
  }
};

const atualizarSituacaoEquipamento = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const situacao = req.body?.situacao;
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ mensagem: 'O identificador do equipamento é inválido.' });
    }
    if (!['Disponível', 'Em Manutenção'].includes(situacao)) {
      return res.status(400).json({ mensagem: 'Selecione uma situação válida.' });
    }
    const resultado = await equipamentoService.atualizarSituacaoEquipamento(
      id,
      situacao,
      req.usuario.id_usuario
    );
    if (!resultado) {
      return res.status(404).json({ mensagem: 'Equipamento não encontrado.' });
    }
    return res.json({
      mensagem: situacao === 'Disponível'
        ? 'Equipamento devolvido para disponibilidade!'
        : 'Equipamento encaminhado para manutenção!'
    });
  } catch (error) {
    console.error('Erro ao atualizar situação do equipamento:', error);
    return res.status(500).json({ mensagem: 'Erro ao atualizar a situação do equipamento.' });
  }
};

const atualizarEquipamento = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const validacao = validarDadosEquipamento(req.body, false);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ mensagem: 'O identificador do equipamento é inválido.' });
    }
    if (validacao.erro) {
      return res.status(400).json({ mensagem: validacao.erro });
    }

    const { idModelo, numeroSerie, observacao } = validacao.dados;
    const resultado = await equipamentoService.atualizarEquipamento(
      id,
      idModelo,
      numeroSerie,
      observacao
    );
    if (resultado === 0) {
      const equipamentos = await equipamentoService.listarEquipamentos();
      if (!equipamentos.some((equipamento) => Number(equipamento.id_equipamento) === id)) {
        return res.status(404).json({ mensagem: 'Equipamento não encontrado.' });
      }
    }

    return res.json({ mensagem: 'Equipamento atualizado com sucesso!' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensagem: 'Este número de série já está cadastrado.' });
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ mensagem: 'O modelo selecionado não existe.' });
    }
    console.error('Erro ao atualizar equipamento:', error);
    return res.status(500).json({ mensagem: 'Erro ao atualizar equipamento.' });
  }
};

const excluirEquipamento = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ mensagem: 'O identificador do equipamento é inválido.' });
    }

    const resultado = await equipamentoService.excluirEquipamento(
      id,
      req.usuario.id_usuario
    );
    if (resultado === 0) {
      return res.status(404).json({ mensagem: 'Equipamento não encontrado.' });
    }
    return res.json({
      mensagem: 'Equipamento excluído da listagem; o histórico foi preservado.'
    });
  } catch (error) {
    if (error.code === 'EQUIPAMENTO_LOCADO') {
      return res.status(409).json({ mensagem: error.message });
    }
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
      return res.status(409).json({
        mensagem: 'Não é possível excluir um equipamento com movimentações ou retiradas registradas.'
      });
    }
    console.error('Erro ao excluir equipamento:', error);
    return res.status(500).json({ mensagem: 'Erro ao excluir equipamento.' });
  }
};

const registrarEntrada = async (req, res) => {
  try {
    const validacao = validarDadosEquipamento(req.body, false);
    if (validacao.erro) {
      return res.status(400).json({ mensagem: validacao.erro });
    }

    const { idModelo, numeroSerie, observacao } = validacao.dados;
    const equipamentoId = await equipamentoService.registrarEntrada(
      idModelo,
      numeroSerie,
      observacao,
      req.usuario.id_usuario
    );

    return res.status(201).json({
      mensagem: 'Entrada do equipamento registrada com sucesso!',
      id_equipamento: equipamentoId
    });
  } catch (error) {
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({
        mensagem: 'O modelo selecionado não existe.'
      });
    }

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        mensagem: 'Este número de série já está cadastrado.'
      });
    }

    console.error('Erro ao registrar entrada de equipamentos:', error);
    return res.status(500).json({
      mensagem: 'Erro ao registrar entrada de equipamentos.'
    });
  }
};

const normalizarData = (valor) => {
  if (typeof valor !== 'string') return null;

  let iso;
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    iso = valor;
  } else {
    const brasileira = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valor);
    if (!brasileira) return null;
    iso = `${brasileira[3]}-${brasileira[2]}-${brasileira[1]}`;
  }

  const data = new Date(`${iso}T00:00:00.000Z`);
  return !Number.isNaN(data.getTime()) &&
    data.toISOString().slice(0, 10) === iso
    ? iso
    : null;
};

const registrarRetirada = async (req, res) => {
  try {
    const {
      id_cliente,
      itens,
      data_retirada: dataRetiradaRecebida,
      data_prevista_devolucao: dataDevolucaoRecebida
    } = req.body || {};
    const clienteId = Number(id_cliente);
    const data_retirada = normalizarData(dataRetiradaRecebida);
    const data_prevista_devolucao = normalizarData(dataDevolucaoRecebida);

    if (!Number.isInteger(clienteId) || clienteId <= 0) {
      return res.status(400).json({
        mensagem: 'Selecione um cliente válido.'
      });
    }

    if (!data_retirada || !data_prevista_devolucao) {
      return res.status(400).json({
        mensagem: 'Informe datas válidas para retirada e devolução prevista.'
      });
    }

    if (data_prevista_devolucao < data_retirada) {
      return res.status(400).json({
        mensagem: 'A data prevista para devolução não pode ser anterior à retirada.'
      });
    }

    if (!Array.isArray(itens) || itens.length === 0) {
      return res.status(400).json({
        mensagem: 'Selecione ao menos um equipamento para a locação.'
      });
    }

    const idsInformados = new Set();
    const itensValidados = [];

    for (const item of itens) {
      const equipamentoId = Number(item?.id_equipamento);
      const quantidade = Number(item?.quantidade);

      if (!Number.isInteger(equipamentoId) || equipamentoId <= 0) {
        return res.status(400).json({
          mensagem: 'Selecione equipamentos válidos.'
        });
      }

      if (quantidade !== 1) {
        return res.status(400).json({
          mensagem: 'Cada equipamento representa uma única unidade; selecione os itens individualmente.'
        });
      }

      if (idsInformados.has(equipamentoId)) {
        return res.status(400).json({
          mensagem: 'Cada equipamento deve aparecer apenas uma vez na locação.'
        });
      }

      idsInformados.add(equipamentoId);
      itensValidados.push({
        id_equipamento: equipamentoId,
        quantidade
      });
    }

    const locacaoId = await equipamentoService.registrarRetirada(
      clienteId,
      itensValidados,
      data_retirada,
      data_prevista_devolucao,
      req.usuario.id_usuario
    );

    return res.status(201).json({
      mensagem: 'Retirada registrada com sucesso!',
      id_locacao: locacaoId
    });
  } catch (error) {
    if (
      error.code === 'CLIENTE_NAO_ENCONTRADO' ||
      error.code === 'EQUIPAMENTO_NAO_ENCONTRADO'
    ) {
      return res.status(404).json({ mensagem: error.message });
    }

    if (error.code === 'ESTOQUE_INSUFICIENTE' ||
        error.code === 'EQUIPAMENTO_BAIXADO') {
      return res.status(409).json({ mensagem: error.message });
    }

    console.error('Erro ao registrar retirada de equipamentos:', error);
    return res.status(500).json({
      mensagem: 'Erro ao registrar retirada de equipamentos.'
    });
  }
};

const listarRetiradas = async (req, res) => {
  try {
    const retiradas = await equipamentoService.listarRetiradas();
    return res.status(200).json(retiradas);
  } catch (error) {
    console.error('Erro ao listar retiradas de equipamentos:', error);
    return res.status(500).json({
      mensagem: 'Erro ao listar retiradas de equipamentos.'
    });
  }
};

const atualizarRetirada = async (req, res) => {
  try {
    const idLocacao = Number(req.params.id);
    const {
      id_cliente,
      itens,
      data_retirada: dataRetiradaRecebida,
      data_prevista_devolucao: dataDevolucaoRecebida
    } = req.body || {};
    const clienteId = Number(id_cliente);
    const data_retirada = normalizarData(dataRetiradaRecebida);
    const data_prevista_devolucao = normalizarData(dataDevolucaoRecebida);

    if (!Number.isSafeInteger(idLocacao) || idLocacao <= 0) {
      return res.status(400).json({ mensagem: 'O identificador da retirada é inválido.' });
    }
    if (!Number.isInteger(clienteId) || clienteId <= 0) {
      return res.status(400).json({ mensagem: 'Selecione um cliente válido.' });
    }
    if (!data_retirada || !data_prevista_devolucao) {
      return res.status(400).json({ mensagem: 'Informe datas válidas para retirada e devolução prevista.' });
    }
    if (data_prevista_devolucao < data_retirada) {
      return res.status(400).json({ mensagem: 'A data prevista para devolução não pode ser anterior à retirada.' });
    }
    if (!Array.isArray(itens) || itens.length === 0) {
      return res.status(400).json({ mensagem: 'Selecione ao menos um equipamento para a locação.' });
    }

    const idsInformados = new Set();
    const itensValidados = [];
    for (const item of itens) {
      const equipamentoId = Number(item?.id_equipamento);
      const quantidade = Number(item?.quantidade);
      if (!Number.isInteger(equipamentoId) || equipamentoId <= 0 ||
          quantidade !== 1) {
        return res.status(400).json({
          mensagem: 'Cada equipamento representa uma única unidade; selecione os itens individualmente.'
        });
      }
      if (idsInformados.has(equipamentoId)) {
        return res.status(400).json({ mensagem: 'Cada equipamento deve aparecer apenas uma vez na locação.' });
      }
      idsInformados.add(equipamentoId);
      itensValidados.push({ id_equipamento: equipamentoId, quantidade });
    }

    await equipamentoService.atualizarRetirada(
      idLocacao,
      clienteId,
      itensValidados,
      data_retirada,
      data_prevista_devolucao,
      req.usuario.id_usuario
    );
    return res.json({ mensagem: 'Retirada atualizada com sucesso!' });
  } catch (error) {
    if (error.code === 'RETIRADA_NAO_ENCONTRADA' ||
        error.code === 'CLIENTE_NAO_ENCONTRADO' ||
        error.code === 'EQUIPAMENTO_NAO_ENCONTRADO') {
      return res.status(404).json({ mensagem: error.message });
    }
    if (error.code === 'RETIRADA_INATIVA' ||
        error.code === 'RETIRADA_COM_DEVOLUCAO' ||
        error.code === 'CONTA_LOCACAO_COM_PAGAMENTO' ||
        error.code === 'ESTOQUE_INSUFICIENTE' ||
        error.code === 'ESTOQUE_INCONSISTENTE' ||
        error.code === 'EQUIPAMENTO_BAIXADO') {
      return res.status(409).json({ mensagem: error.message });
    }
    console.error('Erro ao atualizar retirada:', error);
    return res.status(500).json({ mensagem: 'Erro ao atualizar retirada.' });
  }
};

const devolverEquipamento = async (req, res) => {
  const idLocacao = Number(req.params.id);
  const idEquipamento = Number(req.params.idEquipamento);
  const {
    observacao: observacaoRecebida,
    encaminhar_para_manutencao: encaminharRecebido
  } = req.body || {};
  const observacao = typeof observacaoRecebida === 'string'
    ? observacaoRecebida.trim()
    : observacaoRecebida;
  const encaminharParaManutencao = encaminharRecebido ?? false;

  if (!Number.isSafeInteger(idLocacao) || idLocacao <= 0) {
    return res.status(400).json({ mensagem: 'O identificador da locação é inválido.' });
  }
  if (!Number.isSafeInteger(idEquipamento) || idEquipamento <= 0) {
    return res.status(400).json({ mensagem: 'O identificador do equipamento é inválido.' });
  }
  if (observacao != null && typeof observacao !== 'string') {
    return res.status(400).json({ mensagem: 'A observação informada é inválida.' });
  }
  if (observacao?.length > 2000) {
    return res.status(400).json({ mensagem: 'A observação deve ter no máximo 2000 caracteres.' });
  }
  if (typeof encaminharParaManutencao !== 'boolean') {
    return res.status(400).json({
      mensagem: 'Informe se o equipamento deve ser encaminhado para manutenção.'
    });
  }

  try {
    const resultado = await equipamentoService.devolverEquipamento(
      idLocacao,
      idEquipamento,
      observacao || null,
      encaminharParaManutencao,
      req.usuario.id_usuario
    );
    return res.json({
      mensagem: resultado.locacaoConcluida
        ? 'Equipamento devolvido e locação concluída.'
        : 'Devolução do equipamento registrada.',
      situacao_equipamento: resultado.situacaoDevolucao,
      locacao_concluida: resultado.locacaoConcluida
    });
  } catch (error) {
    if (error.code === 'RETIRADA_NAO_ENCONTRADA' ||
        error.code === 'EQUIPAMENTO_NAO_ASSOCIADO') {
      return res.status(404).json({ mensagem: error.message });
    }
    if (
      error.code === 'RETIRADA_INATIVA' ||
      error.code === 'EQUIPAMENTO_JA_DEVOLVIDO' ||
      error.code === 'ESTOQUE_INCONSISTENTE'
    ) {
      return res.status(409).json({ mensagem: error.message });
    }
    console.error('Erro ao devolver equipamento:', error);
    return res.status(500).json({ mensagem: 'Erro ao devolver equipamento.' });
  }
};

const devolverTodosEquipamentos = async (req, res) => {
  const idLocacao = Number(req.params.id);
  const itensRecebidos = req.body?.itens;

  if (!Number.isSafeInteger(idLocacao) || idLocacao <= 0) {
    return res.status(400).json({ mensagem: 'O identificador da locação é inválido.' });
  }
  if (!Array.isArray(itensRecebidos) || itensRecebidos.length === 0) {
    return res.status(400).json({ mensagem: 'Selecione ao menos um equipamento para devolver.' });
  }

  const idsInformados = new Set();
  const itens = [];
  for (const item of itensRecebidos) {
    const idEquipamento = Number(item?.id_equipamento);
    const observacaoRecebida = item?.observacao;
    const observacao = typeof observacaoRecebida === 'string'
      ? observacaoRecebida.trim()
      : observacaoRecebida;
    const encaminharParaManutencao = item?.encaminhar_para_manutencao ?? false;

    if (!Number.isSafeInteger(idEquipamento) || idEquipamento <= 0) {
      return res.status(400).json({ mensagem: 'Um ou mais equipamentos selecionados são inválidos.' });
    }
    if (idsInformados.has(idEquipamento)) {
      return res.status(400).json({ mensagem: 'Não repita equipamentos na solicitação de devolução.' });
    }
    if (observacao != null && typeof observacao !== 'string') {
      return res.status(400).json({ mensagem: 'Uma das observações informadas é inválida.' });
    }
    if (observacao?.length > 2000) {
      return res.status(400).json({
        mensagem: 'Cada observação deve ter no máximo 2000 caracteres.'
      });
    }
    if (typeof encaminharParaManutencao !== 'boolean') {
      return res.status(400).json({
        mensagem: 'Informe se cada equipamento deve ser encaminhado para manutenção.'
      });
    }

    idsInformados.add(idEquipamento);
    itens.push({
      id_equipamento: idEquipamento,
      observacao: observacao || null,
      encaminhar_para_manutencao: encaminharParaManutencao
    });
  }

  try {
    const resultado = await equipamentoService.devolverEquipamentos(
      idLocacao,
      itens,
      req.usuario.id_usuario
    );
    const quantidade = resultado.quantidadeDevolvida;
    const equipamentoOuEquipamentos = quantidade === 1 ? 'equipamento' : 'equipamentos';
    return res.json({
      mensagem: resultado.locacaoConcluida
        ? `Devolução registrada para ${quantidade} ${equipamentoOuEquipamentos}; locação concluída.`
        : `Devolução registrada para ${quantidade} ${equipamentoOuEquipamentos}.`,
      quantidade_devolvida: quantidade,
      locacao_concluida: resultado.locacaoConcluida
    });
  } catch (error) {
    if (error.code === 'RETIRADA_NAO_ENCONTRADA' ||
        error.code === 'EQUIPAMENTO_NAO_ASSOCIADO') {
      return res.status(404).json({ mensagem: error.message });
    }
    if (
      error.code === 'RETIRADA_INATIVA' ||
      error.code === 'EQUIPAMENTO_JA_DEVOLVIDO' ||
      error.code === 'ESTOQUE_INCONSISTENTE'
    ) {
      return res.status(409).json({ mensagem: error.message });
    }
    console.error('Erro ao devolver todos os equipamentos:', error);
    return res.status(500).json({ mensagem: 'Erro ao registrar as devoluções.' });
  }
};

const cancelarRetirada = async (req, res) => {
  try {
    const idLocacao = Number(req.params.id);
    if (!Number.isSafeInteger(idLocacao) || idLocacao <= 0) {
      return res.status(400).json({ mensagem: 'O identificador da retirada é inválido.' });
    }

    await equipamentoService.cancelarRetirada(idLocacao, req.usuario.id_usuario);
    return res.json({ mensagem: 'Retirada cancelada e estoque estornado com sucesso!' });
  } catch (error) {
    if (error.code === 'RETIRADA_NAO_ENCONTRADA') {
      return res.status(404).json({ mensagem: error.message });
    }
    if (error.code === 'RETIRADA_INATIVA' ||
        error.code === 'RETIRADA_COM_DEVOLUCAO' ||
        error.code === 'CONTA_LOCACAO_COM_PAGAMENTO' ||
        error.code === 'ESTOQUE_INCONSISTENTE') {
      return res.status(409).json({ mensagem: error.message });
    }
    console.error('Erro ao cancelar retirada:', error);
    return res.status(500).json({ mensagem: 'Erro ao cancelar retirada.' });
  }
};

module.exports = {
  listarEquipamentos,
  listarManutencoes,
  cadastrarEquipamento,
  atualizarSituacaoEquipamento,
  atualizarEquipamento,
  excluirEquipamento,
  registrarEntrada,
  registrarRetirada,
  atualizarRetirada,
  devolverEquipamento,
  devolverTodosEquipamentos,
  cancelarRetirada,
  listarRetiradas
};
