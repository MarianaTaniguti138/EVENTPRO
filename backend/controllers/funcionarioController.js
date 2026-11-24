
const funcionarioService = require('../services/funcionarioService');

// Listar funcionários
const listarFuncionarios = async (req, res) => {
  try {
    const funcionarios = await funcionarioService.listarFuncionarios();

    res.json(funcionarios);
  } catch (error) {
    console.error('Erro ao listar funcionários:', error);

    res.status(500).json({
      mensagem: 'Erro ao listar funcionários.'
    });
  }
};

// Cadastrar funcionário
const cadastrarFuncionario = async (req, res) => {
  try {
    const { nome, cargo, telefone } = req.body;

    if (!nome || !cargo) {
      return res.status(400).json({
        mensagem: 'Preencha o nome e o cargo do funcionário.'
      });
    }

    const resultado = await funcionarioService.cadastrarFuncionario(
      nome,
      cargo,
      telefone
    );

    res.status(201).json({
      mensagem: 'Funcionário cadastrado com sucesso!',
      id: resultado
    });
  } catch (error) {
    console.error('Erro ao cadastrar funcionário:', error);

    res.status(400).json({
      mensagem: error.message
    });
  }
};

// Editar funcionário
const atualizarFuncionario = async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, cargo, telefone } = req.body;

    if (!nome || !cargo) {
      return res.status(400).json({
        mensagem: 'Preencha o nome e o cargo do funcionário.'
      });
    }

    const resultado = await funcionarioService.atualizarFuncionario(
      id,
      nome,
      cargo,
      telefone
    );

    if (resultado === 0) {
      return res.status(404).json({
        mensagem: 'Funcionário não encontrado ou sem alterações.'
      });
    }

    res.json({
      mensagem: 'Funcionário atualizado com sucesso!'
    });
  } catch (error) {
    console.error('Erro ao atualizar funcionário:', error);

    res.status(400).json({
      mensagem: error.message
    });
  }
};

const excluirFuncionario = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ mensagem: 'O identificador do funcionário é inválido.' });
    }

    const resultado = await funcionarioService.excluirFuncionario(id);
    if (resultado === 0) {
      return res.status(404).json({ mensagem: 'Funcionário não encontrado.' });
    }

    return res.json({ mensagem: 'Funcionário excluído com sucesso!' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
      return res.status(409).json({
        mensagem: 'Desassocie o usuário vinculado antes de excluir este funcionário.'
      });
    }
    console.error('Erro ao excluir funcionário:', error);
    return res.status(500).json({ mensagem: 'Erro ao excluir funcionário.' });
  }
};

module.exports = {
  listarFuncionarios,
  cadastrarFuncionario,
  atualizarFuncionario,
  excluirFuncionario
};
