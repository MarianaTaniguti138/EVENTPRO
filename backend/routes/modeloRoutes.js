const express = require('express');
const router = express.Router();

const modeloController = require('../controllers/modeloController');
const autenticarToken = require('../middleware/authMiddleware');
const verificarPermissao = require('../middleware/permissaoMiddleware');

router.use(autenticarToken);

router.get(
  '/',
  verificarPermissao('Administrador', 'Atendimento', 'Logística'),
  modeloController.listarModelos
);
router.post(
  '/',
  verificarPermissao('Administrador'),
  modeloController.cadastrarModelo
);
router.put(
  '/:id',
  verificarPermissao('Administrador'),
  modeloController.atualizarModelo
);
router.delete(
  '/:id',
  verificarPermissao('Administrador'),
  modeloController.excluirModelo
);

module.exports = router;
