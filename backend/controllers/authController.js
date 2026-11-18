
const jwt = require('jsonwebtoken');
const usuarioService = require('../services/usuarioService');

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

module.exports = {
  login
};
