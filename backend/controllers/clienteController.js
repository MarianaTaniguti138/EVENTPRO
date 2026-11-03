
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
    const { nome, cpf_cnpj, telefone } = req.body;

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

    // Cadastrar cliente
    const resultado = await clienteService.cadastrarCliente(
      nome.trim(),
      documento,
      telefone ? telefone.trim() : null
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

module.exports = {
  listarClientes,
  cadastrarCliente
};
