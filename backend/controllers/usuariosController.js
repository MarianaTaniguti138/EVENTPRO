
const usuariosService = require('../services/usuarioService');

// Listar usuários
const listarUsuarios = async (req, res) => {
  try {
    const usuarios = await usuariosService.listarUsuarios();

    res.json(usuarios);
  } catch (error) {
    console.error('Erro ao listar usuários:', error);

    res.status(500).json({
      mensagem: 'Erro ao listar usuários.'
    });
  }
};

// Cadastrar usuário
const cadastrarUsuario = async (req, res) => {
  try {
    const { nome, email, senha, nivel_acesso } = req.body;

    if (!nome || !email || !senha || !nivel_acesso) {
      return res.status(400).json({
        mensagem: 'Preencha todos os campos.'
      });
    }

    const resultado = await usuariosService.cadastrarUsuario(
      nome,
      email,
      senha,
      nivel_acesso
    );

    res.status(201).json({
      mensagem: 'Usuário cadastrado com sucesso!',
      id: resultado
    });
  } catch (error) {
    console.error('Erro ao cadastrar usuário:', error);

    res.status(400).json({
      mensagem: error.message
    });
  }
};

// Editar usuário
const atualizarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, email, nivel_acesso } = req.body;

    if (!nome || !email || !nivel_acesso) {
      return res.status(400).json({
        mensagem: 'Preencha nome, e-mail e nível de acesso.'
      });
    }

    const resultado = await usuariosService.atualizarUsuario(
      id,
      nome,
      email,
      nivel_acesso
    );

    if (resultado === 0) {
      return res.status(404).json({
        mensagem: 'Usuário não encontrado ou sem alterações.'
      });
    }

    res.json({
      mensagem: 'Usuário atualizado com sucesso!'
    });
  } catch (error) {
    console.error('Erro ao atualizar usuário:', error);

    res.status(400).json({
      mensagem: error.message
    });
  }
};

// Desativar usuário
const desativarUsuario = async (req, res) => {
  try {
    const { id } = req.params;

    const resultado = await usuariosService.desativarUsuario(id);

    if (resultado === 0) {
      return res.status(404).json({
        mensagem: 'Usuário não encontrado ou já desativado.'
      });
    }

    res.json({
      mensagem: 'Usuário desativado com sucesso!'
    });
  } catch (error) {
    console.error('Erro ao desativar usuário:', error);

    res.status(500).json({
      mensagem: 'Erro ao desativar usuário.'
    });
  }
};

module.exports = {
  listarUsuarios,
  cadastrarUsuario,
  atualizarUsuario,
  desativarUsuario
};
