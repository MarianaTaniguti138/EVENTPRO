
const clienteService = require('../services/clienteService');

// Listar clientes
const listarClientes = async (req, res) => {
  try {
    const clientes = await clienteService.listarClientes();

    res.json(clientes);
  } catch (error) {
    console.error('Erro ao listar clientes:', error);

    res.status(500).json({
      mensagem: 'Erro ao listar clientes.'
    });
  }
};

// Cadastrar cliente
const cadastrarCliente = async (req, res) => {
  try {
    const { nome, cpf_cnpj, telefone, email, endereco } = req.body;

    // Validar nome
    if (typeof nome !== 'string' || !nome.trim()) {
      return res.status(400).json({
        mensagem: 'O nome do cliente é obrigatório.'
      });
    }

    // Validar CPF/CNPJ
    if (typeof cpf_cnpj !== 'string' || !cpf_cnpj.trim()) {
      return res.status(400).json({
        mensagem: 'O CPF ou CNPJ é obrigatório.'
      });
    }

    // Remover pontos, traços, barras e outros caracteres
    const documento = cpf_cnpj.replace(/\D/g, '');

    if (documento.length !== 11 && documento.length !== 14) {
      return res.status(400).json({
        mensagem: 'Informe um CPF com 11 dígitos ou um CNPJ com 14 dígitos.'
      });
    }

    // Verificar se o documento já está cadastrado
    const clientes = await clienteService.listarClientes();

    const documentoExistente = clientes.some((cliente) => {
      const documentoCadastrado = String(cliente.cpf_cnpj).replace(/\D/g, '');
      return documentoCadastrado === documento;
    });

    if (documentoExistente) {
      return res.status(400).json({
        mensagem: 'Este CPF/CNPJ já está cadastrado.'
      });
    }

    // Validar telefone, quando informado
    if (telefone !== undefined && telefone !== null && typeof telefone !== 'string') {
      return res.status(400).json({
        mensagem: 'O telefone informado é inválido.'
      });
    }

    if (email != null && typeof email !== 'string') {
      return res.status(400).json({ mensagem: 'O e-mail informado é inválido.' });
    }

    if (endereco != null && typeof endereco !== 'string') {
      return res.status(400).json({ mensagem: 'O endereço informado é inválido.' });
    }

    // Cadastrar cliente
    const resultado = await clienteService.cadastrarCliente(
      nome.trim(),
      documento,
      telefone ? telefone.trim() : null,
      email?.trim() || null,
      endereco?.trim() || null
    );

    res.status(201).json({
      mensagem: 'Cliente cadastrado com sucesso!',
      id: resultado
    });

  } catch (error) {
    console.error('Erro ao cadastrar cliente:', error);

    res.status(500).json({
      mensagem: 'Erro ao cadastrar cliente.'
    });
  }
};

const validarDadosCliente = (req, res) => {
  const { nome, cpf_cnpj, telefone, email, endereco } = req.body || {};

  if (typeof nome !== 'string' || !nome.trim()) {
    res.status(400).json({ mensagem: 'O nome do cliente é obrigatório.' });
    return null;
  }

  if (typeof cpf_cnpj !== 'string' || !cpf_cnpj.trim()) {
    res.status(400).json({ mensagem: 'O CPF ou CNPJ é obrigatório.' });
    return null;
  }

  const documento = cpf_cnpj.replace(/\D/g, '');
  if (documento.length !== 11 && documento.length !== 14) {
    res.status(400).json({
      mensagem: 'Informe um CPF com 11 dígitos ou um CNPJ com 14 dígitos.'
    });
    return null;
  }

  for (const [campo, valor] of Object.entries({ telefone, email, endereco })) {
    if (valor != null && typeof valor !== 'string') {
      res.status(400).json({ mensagem: `O campo ${campo} informado é inválido.` });
      return null;
    }
  }

  return {
    nome: nome.trim(),
    documento,
    telefone: telefone?.trim() || null,
    email: email?.trim() || null,
    endereco: endereco?.trim() || null
  };
};

const atualizarCliente = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ mensagem: 'O identificador do cliente é inválido.' });
    }

    const dados = validarDadosCliente(req, res);
    if (!dados) return;

    const clientes = await clienteService.listarClientes();
    if (clientes.some((cliente) => (
      Number(cliente.id_cliente) !== id &&
      String(cliente.cpf_cnpj).replace(/\D/g, '') === dados.documento
    ))) {
      return res.status(409).json({ mensagem: 'Este CPF/CNPJ já está cadastrado.' });
    }

    const resultado = await clienteService.atualizarCliente(
      id,
      dados.nome,
      dados.documento,
      dados.telefone,
      dados.email,
      dados.endereco
    );

    if (resultado === 0) {
      const existe = clientes.some((cliente) => Number(cliente.id_cliente) === id);
      if (!existe) return res.status(404).json({ mensagem: 'Cliente não encontrado.' });
    }

    return res.json({ mensagem: 'Cliente atualizado com sucesso!' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensagem: 'Este CPF/CNPJ já está cadastrado.' });
    }
    console.error('Erro ao atualizar cliente:', error);
    return res.status(500).json({ mensagem: 'Erro ao atualizar cliente.' });
  }
};

const excluirCliente = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ mensagem: 'O identificador do cliente é inválido.' });
    }

    const resultado = await clienteService.excluirCliente(id);
    if (resultado === 0) {
      return res.status(404).json({ mensagem: 'Cliente não encontrado.' });
    }

    return res.json({ mensagem: 'Cliente excluído com sucesso!' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
      return res.status(409).json({
        mensagem: 'Não é possível excluir um cliente com retiradas registradas.'
      });
    }
    console.error('Erro ao excluir cliente:', error);
    return res.status(500).json({ mensagem: 'Erro ao excluir cliente.' });
  }
};

module.exports = {
  listarClientes,
  cadastrarCliente,
  atualizarCliente,
  excluirCliente
};
