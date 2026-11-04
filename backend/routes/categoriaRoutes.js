const express = require('express');
const router = express.Router();

const categoriaController = require('../controllers/categoriaController');

router.get('/', categoriaController.listarCategorias);
router.post('/', categoriaController.cadastrarCategoria);
router.put('/:id', categoriaController.atualizarCategoria);

module.exports = router;