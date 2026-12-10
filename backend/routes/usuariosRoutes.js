const express = require('express');
const router = express.Router();

const usuariosController = require('../controllers/usuariosController');

// Listar usuários
router.get('/', usuariosController.listarUsuarios);

// Cadastrar usuário
router.post('/', usuariosController.cadastrarUsuario);

// Criar link de redefinição de senha
router.post('/:id/link-redefinicao', usuariosController.criarLinkRedefinicao);

// Atualizar usuário
router.put('/:id', usuariosController.atualizarUsuario);

// Associar ou desassociar funcionário
router.patch(
  '/:id/funcionario',
  usuariosController.associarFuncionario
);

// Desativar usuário
router.patch('/:id/desativar', usuariosController.desativarUsuario);

module.exports = router;
