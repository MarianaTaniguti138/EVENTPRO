const jwt = require('jsonwebtoken');
const autenticarToken = (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return res.status(401).json({
      mensagem: 'Acesso negado. Faça login para continuar.'
    });
  }

  const token = authorization.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      mensagem: 'Token não informado.'
    });
  }

  try {
    const usuario = jwt.verify(token, process.env.JWT_SECRET);

    req.usuario = usuario;

    next();
  } catch (error) {
    return res.status(401).json({
      mensagem: 'Token inválido ou expirado.'
    });
  }
};

module.exports = autenticarToken;
