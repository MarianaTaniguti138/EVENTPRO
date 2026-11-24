const express = require('express');
const router = express.Router();

const funcionarioController = require('../controllers/funcionarioController');

// Listar funcionários
router.get('/', funcionarioController.listarFuncionarios);

// Cadastrar funcionário
router.post('/', funcionarioController.cadastrarFuncionario);

// Editar funcionário
router.put('/:id', funcionarioController.atualizarFuncionario);

// Excluir funcionário
router.delete('/:id', funcionarioController.excluirFuncionario);

module.exports = router;
console.log('Arquivo funcionarioRoutes.js carregado!');