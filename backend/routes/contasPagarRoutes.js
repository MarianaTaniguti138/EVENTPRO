const express = require('express');
const router = express.Router();

const contasPagarController = require('../controllers/contasPagarController');
const verificarPermissao = require('../middleware/permissaoMiddleware');

router.use(verificarPermissao('Administrador'));

router.get('/', contasPagarController.listarContas);
router.post('/:id/parcelas', contasPagarController.programarParcelas);
router.post('/:id/parcelas/:idParcela/pagamentos', contasPagarController.registrarPagamento);

module.exports = router;
