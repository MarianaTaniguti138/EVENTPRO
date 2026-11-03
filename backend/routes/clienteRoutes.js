const express = require('express');
const router = express.Router();

const clienteController = require('../controllers/clienteController');

// Listar clientes
router.get('/', clienteController.listarClientes);

// Cadastrar cliente
router.post('/', clienteController.cadastrarCliente);

module.exports = router;