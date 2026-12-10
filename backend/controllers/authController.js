
const jwt = require('jsonwebtoken');
const usuarioService = require('../services/usuarioService');
const recuperacaoSenhaService = require('../services/recuperacaoSenhaService');

// Realizar login
const login = async (req, res) => {
  try {
    const { email, senha } = req.body;

    // Validar campos obrigatórios
    if (!email || !senha) {
      return res.status(400).json({
        mensagem: 'Informe o e-mail e a senha.'
      });
    }

    // Validar usuário e senha
    const usuario = await usuarioService.realizarLogin(
      email,
      senha
    );

    // Gerar token JWT
    const token = jwt.sign(
      {
        id_usuario: usuario.id_usuario,
        nome: usuario.nome,
        email: usuario.email,
        nivel_acesso: usuario.nivel_acesso
      },
      process.env.JWT_SECRET,
      {
        expiresIn: '8h'
      }
    );

    return res.status(200).json({
      mensagem: 'Login realizado com sucesso!',
      token,
      usuario
    });

  } catch (error) {
    console.error('Erro no login:', error.message);

    return res.status(401).json({
      mensagem: error.message
    });
  }
};

const redefinirSenha = async (req, res) => {
  const { token, senha } = req.body;

  if (
    typeof token !== 'string' ||
    token.length !== 64 ||
    typeof senha !== 'string' ||
    senha.length < 8 ||
    senha.length > 72
  ) {
    return res.status(400).json({
      mensagem: 'Informe um link válido e uma senha entre 8 e 72 caracteres.'
    });
  }

  try {
    const redefinida = await recuperacaoSenhaService.redefinirSenha(token, senha);

    if (!redefinida) {
      return res.status(400).json({
        mensagem: 'O link de redefinição é inválido ou expirou. Solicite um novo.'
      });
    }

    return res.status(200).json({ mensagem: 'Senha alterada com sucesso.' });
  } catch (error) {
    console.error('Erro ao redefinir senha:', error.message);
    return res.status(500).json({
      mensagem: 'Não foi possível alterar a senha. Tente novamente.'
    });
  }
};

module.exports = {
  login,
  redefinirSenha
};
