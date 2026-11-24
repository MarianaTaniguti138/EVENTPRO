const express = require('express');
const router = express.Router();

const clienteController = require('../controllers/clienteController');

// Listar clientes
router.get('/', clienteController.listarClientes);

// Cadastrar cliente
router.post('/', clienteController.cadastrarCliente);

// Atualizar cliente
router.put('/:id', clienteController.atualizarCliente);

// Excluir cliente
router.delete('/:id', clienteController.excluirCliente);

module.exports = router;