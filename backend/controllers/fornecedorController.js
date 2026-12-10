const fornecedorService = require('../services/fornecedorService');

const listarFornecedores = async (req, res) => {
  try {
    const fornecedores = await fornecedorService.listarFornecedores();
    res.json(fornecedores);
  } catch (error) {
    console.error('Erro ao listar fornecedores:', error);
    res.status(500).json({ mensagem: 'Erro ao listar fornecedores.' });
  }
};

const cadastrarFornecedor = async (req, res) => {
  try {
    const { nome, cnpj, telefone, email } = req.body;

    if (typeof nome !== 'string' || !nome.trim()) {
      return res.status(400).json({ mensagem: 'O nome do fornecedor é obrigatório.' });
    }

    if (typeof cnpj !== 'string') {
      return res.status(400).json({ mensagem: 'O CNPJ do fornecedor é obrigatório.' });
    }

    const documento = cnpj.replace(/\D/g, '');

    if (documento.length !== 14) {
      return res.status(400).json({ mensagem: 'Informe um CNPJ com 14 dígitos.' });
    }

    if (telefone != null && typeof telefone !== 'string') {
      return res.status(400).json({ mensagem: 'O telefone informado é inválido.' });
    }

    if (email != null && typeof email !== 'string') {
      return res.status(400).json({ mensagem: 'O e-mail informado é inválido.' });
    }

    await fornecedorService.cadastrarFornecedor(
      nome.trim(),
      documento,
      telefone?.trim() || null,
      email?.trim() || null
    );

    res.status(201).json({ mensagem: 'Fornecedor cadastrado com sucesso!' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensagem: 'Este CNPJ já está cadastrado.' });
    }

    console.error('Erro ao cadastrar fornecedor:', error);
    res.status(500).json({ mensagem: 'Erro ao cadastrar fornecedor.' });
  }
};

const atualizarFornecedor = async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, cnpj, telefone, email } = req.body;

    if (typeof nome !== 'string' || !nome.trim() || typeof cnpj !== 'string') {
      return res.status(400).json({ mensagem: 'Preencha o nome e o CNPJ do fornecedor.' });
    }

    const documento = cnpj.replace(/\D/g, '');

    if (documento.length !== 14) {
      return res.status(400).json({ mensagem: 'Informe um CNPJ com 14 dígitos.' });
    }

    if (telefone != null && typeof telefone !== 'string') {
      return res.status(400).json({ mensagem: 'O telefone informado é inválido.' });
    }

    if (email != null && typeof email !== 'string') {
      return res.status(400).json({ mensagem: 'O e-mail informado é inválido.' });
    }

    const resultado = await fornecedorService.atualizarFornecedor(
      id,
      nome.trim(),
      documento,
      telefone?.trim() || null,
      email?.trim() || null
    );

    if (resultado === 0) {
      return res.status(404).json({ mensagem: 'Fornecedor não encontrado ou sem alterações.' });
    }

    res.json({ mensagem: 'Fornecedor atualizado com sucesso!' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensagem: 'Este CNPJ já está cadastrado.' });
    }

    console.error('Erro ao atualizar fornecedor:', error);
    res.status(500).json({ mensagem: 'Erro ao atualizar fornecedor.' });
  }
};

const excluirFornecedor = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ mensagem: 'O identificador do fornecedor é inválido.' });
    }

    const resultado = await fornecedorService.excluirFornecedor(id);
    if (resultado === 0) {
      return res.status(404).json({ mensagem: 'Fornecedor não encontrado.' });
    }

    return res.json({ mensagem: 'Fornecedor excluído com sucesso!' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2' ||
        error.code === 'ER_ROW_IS_REFERENCED') {
      return res.status(409).json({
        mensagem: 'Não é possível excluir um fornecedor vinculado a modelos.'
      });
    }
    console.error('Erro ao excluir fornecedor:', error);
    return res.status(500).json({ mensagem: 'Erro ao excluir fornecedor.' });
  }
};

module.exports = {
  listarFornecedores,
  cadastrarFornecedor,
  atualizarFornecedor,
  excluirFornecedor
};