
const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');

// Rota para realizar login
router.post('/login', authController.login);
router.post('/redefinir-senha', authController.redefinirSenha);

module.exports = router;
