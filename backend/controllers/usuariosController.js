const usuariosService = require('../services/usuarioService');
const recuperacaoSenhaService = require('../services/recuperacaoSenhaService');

// Criar link de redefinição para o próprio usuário ou outro usuário, restrito a administradores
const criarLinkRedefinicao = async (req, res) => {
  if (req.usuario.nivel_acesso !== 'Administrador') {
    return res.status(403).json({
      mensagem: 'Somente administradores podem gerar links de redefinição.'
    });
  }

  const idUsuario = Number(req.params.id);
  if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
    return res.status(400).json({ mensagem: 'ID de usuário inválido.' });
  }

  try {
    const link = await recuperacaoSenhaService.criarLinkRedefinicao(idUsuario);
    if (!link) {
      return res.status(404).json({
        mensagem: 'Usuário não encontrado ou desativado.'
      });
    }

    return res.status(201).json({
      mensagem: 'Link de redefinição criado. Ele expira em uma hora.',
      link
    });
  } catch (error) {
    console.error('Erro ao criar link de redefinição:', error.message);
    return res.status(500).json({
      mensagem: 'Não foi possível criar o link de redefinição.'
    });
  }
};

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

// Associar usuário a um funcionário
const associarFuncionario = async (req, res) => {
  try {
    const { id } = req.params;
    const { id_funcionario } = req.body;

    const idUsuario = Number(id);

    if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
      return res.status(400).json({
        mensagem: 'ID de usuário inválido.'
      });
    }

    if (
      id_funcionario !== null &&
      (
        id_funcionario === undefined ||
        !Number.isInteger(Number(id_funcionario)) ||
        Number(id_funcionario) <= 0
      )
    ) {
      return res.status(400).json({
        mensagem: 'ID de funcionário inválido.'
      });
    }

    const resultado = await usuariosService.associarFuncionario(
      idUsuario,
      id_funcionario === null ? null : Number(id_funcionario)
    );

    if (!resultado) {
      return res.status(404).json({
        mensagem: 'Usuário não encontrado.'
      });
    }

    res.json({
      mensagem: 'Funcionário associado ao usuário com sucesso!'
    });

  } catch (error) {
    console.error('Erro ao associar funcionário:', error);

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
  criarLinkRedefinicao,
  listarUsuarios,
  cadastrarUsuario,
  atualizarUsuario,
  associarFuncionario,
  desativarUsuario
};
