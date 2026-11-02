const express = require('express');
const router = express.Router();

const usuariosController = require('../controllers/usuariosController');

// Listar usuários
router.get('/', usuariosController.listarUsuarios);

// Cadastrar usuário
router.post('/', usuariosController.cadastrarUsuario);

// Editar usuário
router.put('/:id', usuariosController.atualizarUsuario);

// Desativar usuário
router.patch('/:id/desativar', usuariosController.desativarUsuario);

module.exports = router;
