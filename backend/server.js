const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Importar as rotas de usuários
const usuariosRoutes = require('./routes/usuariosRoutes');

// Importar as rotas de funcionários
const funcionariosRoutes = require('./routes/funcionarioRoutes');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Rota inicial da API
app.get('/', (req, res) => {
  res.json({
    mensagem: 'API do EVENTPRO funcionando!'
  });
});

// Rotas de usuários (RF_B1)
app.use('/api/usuarios', usuariosRoutes);

// Rotas de funcionários (RF_B2)
app.use('/api/funcionarios', funcionariosRoutes);

// Porta do servidor
const PORT = process.env.PORT || 3000;

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
