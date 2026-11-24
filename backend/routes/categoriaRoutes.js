const express = require('express');
const router = express.Router();

const categoriaController = require('../controllers/categoriaController');
const autenticarToken = require('../middleware/authMiddleware');
const verificarPermissao = require('../middleware/permissaoMiddleware');

// Todas as rotas exigem login
router.use(autenticarToken);

// Consultar categorias
router.get(
  '/',
  verificarPermissao('Administrador', 'Atendimento', 'Logística'),
  categoriaController.listarCategorias
);

// Cadastrar categorias: somente Administrador
router.post(
  '/',
  verificarPermissao('Administrador'),
  categoriaController.cadastrarCategoria
);

// Atualizar categorias: somente Administrador
router.put(
  '/:id',
  verificarPermissao('Administrador'),
  categoriaController.atualizarCategoria
);

// Excluir categorias: somente Administrador
router.delete(
  '/:id',
  verificarPermissao('Administrador'),
  categoriaController.excluirCategoria
);

module.exports = router;
