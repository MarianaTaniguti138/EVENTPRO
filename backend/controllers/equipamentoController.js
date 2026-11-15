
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
    const { nome, situacao, id_categoria } = req.body;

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
        categoriaId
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

module.exports = {
  listarEquipamentos,
  cadastrarEquipamento
};
