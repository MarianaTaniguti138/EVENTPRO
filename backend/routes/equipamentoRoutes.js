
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

router.get(
  '/manutencoes',
  verificarPermissao('Administrador', 'Atendimento', 'Logística'),
  equipamentoController.listarManutencoes
);

// Cadastrar equipamentos: somente Administrador
router.post(
  '/',
  verificarPermissao('Administrador'),
  equipamentoController.cadastrarEquipamento
);

router.put(
  '/:id',
  verificarPermissao('Administrador'),
  equipamentoController.atualizarEquipamento
);

router.patch(
  '/:id/situacao',
  verificarPermissao('Administrador', 'Logística'),
  equipamentoController.atualizarSituacaoEquipamento
);

router.delete(
  '/:id',
  verificarPermissao('Administrador'),
  equipamentoController.excluirEquipamento
);

router.post(
  '/entradas',
  verificarPermissao('Administrador', 'Logística'),
  equipamentoController.registrarEntrada
);

router.post(
  '/retiradas',
  verificarPermissao('Administrador', 'Atendimento'),
  equipamentoController.registrarRetirada
);

router.get(
  '/retiradas',
  verificarPermissao('Administrador', 'Atendimento'),
  equipamentoController.listarRetiradas
);

router.put(
  '/retiradas/:id',
  verificarPermissao('Administrador', 'Atendimento'),
  equipamentoController.atualizarRetirada
);

router.patch(
  '/retiradas/:id/equipamentos/:idEquipamento/devolver',
  verificarPermissao('Administrador', 'Atendimento'),
  equipamentoController.devolverEquipamento
);

router.patch(
  '/retiradas/:id/devolver-todos',
  verificarPermissao('Administrador', 'Atendimento'),
  equipamentoController.devolverTodosEquipamentos
);

router.patch(
  '/retiradas/:id/cancelar',
  verificarPermissao('Administrador', 'Atendimento'),
  equipamentoController.cancelarRetirada
);

module.exports = router;
