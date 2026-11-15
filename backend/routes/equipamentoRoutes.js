
const express = require('express');
const router = express.Router();

const equipamentoController = require('../controllers/equipamentoController');
const autenticarToken = require('../middleware/authMiddleware');
const verificarPermissao = require('../middleware/permissaoMiddleware');

// Todas as rotas exigem login
router.use(autenticarToken);

// Consultar equipamentos: Administrador, Atendimento e Logística
router.get(
  '/',
  verificarPermissao('Administrador', 'Atendimento', 'Logística'),
  equipamentoController.listarEquipamentos
);

// Cadastrar equipamentos: somente Administrador
router.post(
  '/',
  verificarPermissao('Administrador'),
  equipamentoController.cadastrarEquipamento
);

module.exports = router;
