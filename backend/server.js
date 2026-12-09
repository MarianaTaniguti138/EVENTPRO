
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

// Rotas
const usuariosRoutes = require('./routes/usuariosRoutes');
const funcionariosRoutes = require('./routes/funcionarioRoutes');
const clientesRoutes = require('./routes/clienteRoutes');
const fornecedoresRoutes = require('./routes/fornecedorRoutes');
const categoriasRoutes = require('./routes/categoriaRoutes');
const modelosRoutes = require('./routes/modeloRoutes');
const authRoutes = require('./routes/authRoutes');
const equipamentosRoutes = require('./routes/equipamentoRoutes');
const contasPagarRoutes = require('./routes/contasPagarRoutes');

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

// Todas as demais rotas da API exigem um token válido
app.use('/api', autenticarToken);

// Rotas protegidas
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/funcionarios', funcionariosRoutes);
app.use('/api/clientes', clientesRoutes);
app.use('/api/fornecedores', fornecedoresRoutes);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/modelos', modelosRoutes);
app.use('/api/contas-pagar', contasPagarRoutes);

app.use('/api/equipamentos', equipamentosRoutes);

// Porta
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
