const categoriaService = require('../services/categoriaService');

const listarCategorias = async (req, res) => {
  try {
    const categorias = await categoriaService.listarCategorias();
    res.json(categorias);
  } catch (error) {
    console.error('Erro ao listar categorias:', error);
    res.status(500).json({ mensagem: 'Erro ao listar categorias.' });
  }
};

const cadastrarCategoria = async (req, res) => {
  try {
    const { nome, descricao } = req.body;

    if (typeof nome !== 'string' || !nome.trim()) {
      return res.status(400).json({ mensagem: 'O nome da categoria é obrigatório.' });
    }

    if (descricao != null && typeof descricao !== 'string') {
      return res.status(400).json({ mensagem: 'A descrição informada é inválida.' });
    }

    await categoriaService.cadastrarCategoria(
      nome.trim(),
      descricao?.trim() || null
    );

    res.status(201).json({ mensagem: 'Categoria cadastrada com sucesso!' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensagem: 'Esta categoria já está cadastrada.' });
    }

    console.error('Erro ao cadastrar categoria:', error);
    res.status(500).json({ mensagem: 'Erro ao cadastrar categoria.' });
  }
};

const atualizarCategoria = async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, descricao } = req.body;

    if (typeof nome !== 'string' || !nome.trim()) {
      return res.status(400).json({ mensagem: 'O nome da categoria é obrigatório.' });
    }

    if (descricao != null && typeof descricao !== 'string') {
      return res.status(400).json({ mensagem: 'A descrição informada é inválida.' });
    }

    const resultado = await categoriaService.atualizarCategoria(
      id,
      nome.trim(),
      descricao?.trim() || null
    );

    if (resultado === 0) {
      return res.status(404).json({ mensagem: 'Categoria não encontrada ou sem alterações.' });
    }

    res.json({ mensagem: 'Categoria atualizada com sucesso!' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensagem: 'Esta categoria já está cadastrada.' });
    }

    console.error('Erro ao atualizar categoria:', error);
    res.status(500).json({ mensagem: 'Erro ao atualizar categoria.' });
  }
};

module.exports = {
  listarCategorias,
  cadastrarCategoria,
  atualizarCategoria
};