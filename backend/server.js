
const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Rotas
const usuariosRoutes = require('./routes/usuariosRoutes');
const funcionariosRoutes = require('./routes/funcionarioRoutes');
const clientesRoutes = require('./routes/clienteRoutes');
const fornecedoresRoutes = require('./routes/fornecedorRoutes');
const categoriasRoutes = require('./routes/categoriaRoutes');
const authRoutes = require('./routes/authRoutes');
const equipamentosRoutes = require('./routes/equipamentoRoutes');

// Middleware de autenticação
const autenticarToken = require('./middleware/authMiddleware');

const app = express();

// Middlewares gerais
app.use(cors());
app.use(express.json());

// Rota inicial
app.get('/', (req, res) => {
  res.json({
    mensagem: 'API do EVENTPRO funcionando!'
  });
});

// Login
app.use('/api/auth', authRoutes);

// Rotas existentes
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/funcionarios', funcionariosRoutes);
app.use('/api/clientes', clientesRoutes);
app.use('/api/fornecedores', fornecedoresRoutes);
app.use('/api/categorias', categoriasRoutes);

// Equipamentos: exige autenticação
app.use('/api/equipamentos', autenticarToken, equipamentosRoutes);

// Porta
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
