const express = require('express');
const router = express.Router();

const fornecedorController = require('../controllers/fornecedorController');

router.get('/', fornecedorController.listarFornecedores);
router.post('/', fornecedorController.cadastrarFornecedor);
router.put('/:id', fornecedorController.atualizarFornecedor);
router.delete('/:id', fornecedorController.excluirFornecedor);

module.exports = router;