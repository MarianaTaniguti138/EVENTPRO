
const equipamentoService = require('../services/equipamentoService');

const situacoesPermitidas = [
  'Disponível',
  'Locado',
  'Em Manutenção',
  'Baixado'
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

// Cadastrar equipamento
const cadastrarEquipamento = async (req, res) => {
  try {
    const { nome, situacao, id_categoria } = req.body || {};

    if (typeof nome !== 'string' || !nome.trim()) {
      return res.status(400).json({
        mensagem: 'O nome do equipamento é obrigatório.'
      });
    }

    if (typeof situacao !== 'string' || !situacao.trim()) {
      return res.status(400).json({
        mensagem: 'A situação do equipamento é obrigatória.'
      });
    }

    if (!situacoesPermitidas.includes(situacao.trim())) {
      return res.status(400).json({
        mensagem: 'Situação inválida. Selecione uma situação permitida.'
      });
    }

    const categoriaId = Number(id_categoria);

    if (!Number.isInteger(categoriaId) || categoriaId <= 0) {
      return res.status(400).json({
        mensagem: 'Selecione uma categoria válida.'
      });
    }

    const equipamentoId =
      await equipamentoService.cadastrarEquipamento(
        nome.trim(),
        situacao.trim(),
        categoriaId,
        req.usuario.id_usuario
      );

    return res.status(201).json({
      mensagem: 'Equipamento cadastrado com sucesso!',
      id_equipamento: equipamentoId
    });

  } catch (error) {
    if (error.code === 'EQUIPAMENTO_DUPLICADO') {
      return res.status(409).json({
        mensagem: error.message
      });
    }

    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({
        mensagem: 'A categoria selecionada não existe.'
      });
    }

    console.error('Erro ao cadastrar equipamento:', error);

    return res.status(500).json({
      mensagem: 'Erro ao cadastrar equipamento.'
    });
  }
};

const atualizarEquipamento = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { nome, id_categoria } = req.body || {};
    const categoriaId = Number(id_categoria);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ mensagem: 'O identificador do equipamento é inválido.' });
    }
    if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 100) {
      return res.status(400).json({ mensagem: 'Informe uma descrição válida de até 100 caracteres.' });
    }
    if (!Number.isInteger(categoriaId) || categoriaId <= 0) {
      return res.status(400).json({ mensagem: 'Selecione uma categoria válida.' });
    }

    const resultado = await equipamentoService.atualizarEquipamento(
      id,
      nome.trim(),
      categoriaId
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
      return res.status(409).json({ mensagem: 'Já existe um equipamento com esse nome.' });
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ mensagem: 'A categoria selecionada não existe.' });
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
    if (error.code === 'EQUIPAMENTO_COM_ESTOQUE_LOCADO') {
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
    const { nome, id_categoria, quantidade } = req.body || {};
    const categoriaId = Number(id_categoria);
    const quantidadeEntrada = Number(quantidade);

    if (typeof nome !== 'string' || !nome.trim()) {
      return res.status(400).json({
        mensagem: 'A descrição do equipamento é obrigatória.'
      });
    }

    if (nome.trim().length > 100) {
      return res.status(400).json({
        mensagem: 'A descrição deve ter no máximo 100 caracteres.'
      });
    }

    if (!Number.isInteger(categoriaId) || categoriaId <= 0) {
      return res.status(400).json({
        mensagem: 'Selecione uma categoria válida.'
      });
    }

    if (!Number.isInteger(quantidadeEntrada) || quantidadeEntrada <= 0) {
      return res.status(400).json({
        mensagem: 'Informe uma quantidade inteira maior que zero.'
      });
    }

    const equipamentoId = await equipamentoService.registrarEntrada(
      nome.trim(),
      categoriaId,
      quantidadeEntrada,
      req.usuario.id_usuario
    );

    return res.status(201).json({
      mensagem: 'Entrada de equipamentos registrada com sucesso!',
      id_equipamento: equipamentoId
    });
  } catch (error) {
    if (error.code === 'EQUIPAMENTO_INDISPONIVEL') {
      return res.status(409).json({ mensagem: error.message });
    }

    if (error.code === 'EQUIPAMENTO_BAIXADO') {
      return res.status(409).json({ mensagem: error.message });
    }

    if (error.code === 'CATEGORIA_DIVERGENTE') {
      return res.status(409).json({ mensagem: error.message });
    }

    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({
        mensagem: 'A categoria selecionada não existe.'
      });
    }

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        mensagem: 'Outro registro de entrada foi realizado simultaneamente. Atualize os dados e tente novamente.'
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

      if (!Number.isInteger(quantidade) || quantidade <= 0) {
        return res.status(400).json({
          mensagem: 'Informe uma quantidade inteira maior que zero para cada equipamento.'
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
          !Number.isInteger(quantidade) || quantidade <= 0) {
        return res.status(400).json({ mensagem: 'Selecione equipamentos e quantidades válidos.' });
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
        error.code === 'ESTOQUE_INSUFICIENTE' ||
        error.code === 'ESTOQUE_INCONSISTENTE' ||
        error.code === 'EQUIPAMENTO_BAIXADO') {
      return res.status(409).json({ mensagem: error.message });
    }
    console.error('Erro ao atualizar retirada:', error);
    return res.status(500).json({ mensagem: 'Erro ao atualizar retirada.' });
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
    if (error.code === 'RETIRADA_INATIVA' || error.code === 'ESTOQUE_INCONSISTENTE') {
      return res.status(409).json({ mensagem: error.message });
    }
    console.error('Erro ao cancelar retirada:', error);
    return res.status(500).json({ mensagem: 'Erro ao cancelar retirada.' });
  }
};

module.exports = {
  listarEquipamentos,
  cadastrarEquipamento,
  atualizarEquipamento,
  excluirEquipamento,
  registrarEntrada,
  registrarRetirada,
  atualizarRetirada,
  cancelarRetirada,
  listarRetiradas
};
