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

const excluirCategoria = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ mensagem: 'O identificador da categoria é inválido.' });
    }

    const resultado = await categoriaService.excluirCategoria(id);

    if (resultado === 0) {
      return res.status(404).json({ mensagem: 'Categoria não encontrada.' });
    }

    return res.json({ mensagem: 'Categoria excluída com sucesso!' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
      return res.status(409).json({
        mensagem: 'Não é possível excluir uma categoria que possui equipamentos vinculados.'
      });
    }

    console.error('Erro ao excluir categoria:', error);
    return res.status(500).json({ mensagem: 'Erro ao excluir categoria.' });
  }
};

module.exports = {
  listarCategorias,
  cadastrarCategoria,
  atualizarCategoria,
  excluirCategoria
};