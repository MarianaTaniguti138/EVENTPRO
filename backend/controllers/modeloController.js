const modeloService = require('../services/modeloService');

const validarModelo = (body) => {
  const {
    nome,
    descricao,
    preco: precoRecebido,
    taxa_manutencao: taxaManutencaoRecebida,
    id_categoria: categoriaRecebida,
    id_fornecedor: fornecedorRecebido
  } = body || {};
  const idCategoria = Number(categoriaRecebida);
  const idFornecedor = Number(fornecedorRecebido);
  const preco = Number(precoRecebido);
  const taxaManutencao = taxaManutencaoRecebida == null
    ? 0
    : Number(taxaManutencaoRecebida);

  if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 100) {
    return { erro: 'Informe um nome de modelo de até 100 caracteres.' };
  }
  if (descricao != null && typeof descricao !== 'string') {
    return { erro: 'A descrição informada é inválida.' };
  }
  if (descricao?.length > 255) {
    return { erro: 'A descrição deve ter no máximo 255 caracteres.' };
  }
  if (
    precoRecebido === undefined ||
    precoRecebido === null ||
    precoRecebido === '' ||
    !Number.isFinite(preco) ||
    preco < 0 ||
    preco > 99999999.99 ||
    Number(preco.toFixed(2)) !== preco
  ) {
    return { erro: 'Informe um preço válido, com até duas casas decimais.' };
  }
  if (
    taxaManutencaoRecebida === '' ||
    !Number.isFinite(taxaManutencao) ||
    taxaManutencao < 0 ||
    taxaManutencao > 99999999.99 ||
    Number(taxaManutencao.toFixed(2)) !== taxaManutencao
  ) {
    return { erro: 'Informe uma taxa de manutenção válida, com até duas casas decimais.' };
  }
  if (!Number.isSafeInteger(idCategoria) || idCategoria <= 0) {
    return { erro: 'Selecione uma categoria válida.' };
  }
  if (!Number.isSafeInteger(idFornecedor) || idFornecedor <= 0) {
    return { erro: 'Selecione um fornecedor válido.' };
  }

  return {
    dados: {
      nome: nome.trim(),
      descricao: descricao?.trim() || null,
      preco,
      taxaManutencao,
      idCategoria,
      idFornecedor
    }
  };
};

const listarModelos = async (req, res) => {
  try {
    return res.json(await modeloService.listarModelos());
  } catch (error) {
    console.error('Erro ao listar modelos:', error);
    return res.status(500).json({ mensagem: 'Erro ao listar modelos.' });
  }
};

const cadastrarModelo = async (req, res) => {
  const validacao = validarModelo(req.body);
  if (validacao.erro) {
    return res.status(400).json({ mensagem: validacao.erro });
  }

  try {
    const {
      nome,
      descricao,
      preco,
      taxaManutencao,
      idCategoria,
      idFornecedor
    } = validacao.dados;
    const idModelo = await modeloService.cadastrarModelo(
      nome,
      descricao,
      preco,
      taxaManutencao,
      idCategoria,
      idFornecedor
    );
    return res.status(201).json({
      mensagem: 'Modelo cadastrado com sucesso!',
      id_modelo: idModelo
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        mensagem: 'Já existe um modelo com esse nome nesta categoria.'
      });
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({
        mensagem: 'A categoria ou o fornecedor selecionado não existe.'
      });
    }
    console.error('Erro ao cadastrar modelo:', error);
    return res.status(500).json({ mensagem: 'Erro ao cadastrar modelo.' });
  }
};

const atualizarModelo = async (req, res) => {
  const id = Number(req.params.id);
  const validacao = validarModelo(req.body);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensagem: 'O identificador do modelo é inválido.' });
  }
  if (validacao.erro) {
    return res.status(400).json({ mensagem: validacao.erro });
  }

  try {
    const {
      nome,
      descricao,
      preco,
      taxaManutencao,
      idCategoria,
      idFornecedor
    } = validacao.dados;
    const alteradas = await modeloService.atualizarModelo(
      id,
      nome,
      descricao,
      preco,
      taxaManutencao,
      idCategoria,
      idFornecedor
    );
    if (!alteradas) {
      const modelos = await modeloService.listarModelos();
      if (!modelos.some((modelo) => Number(modelo.id_modelo) === id)) {
        return res.status(404).json({ mensagem: 'Modelo não encontrado.' });
      }
    }
    return res.json({ mensagem: 'Modelo atualizado com sucesso!' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        mensagem: 'Já existe um modelo com esse nome nesta categoria.'
      });
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({
        mensagem: 'A categoria ou o fornecedor selecionado não existe.'
      });
    }
    console.error('Erro ao atualizar modelo:', error);
    return res.status(500).json({ mensagem: 'Erro ao atualizar modelo.' });
  }
};

const excluirModelo = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensagem: 'O identificador do modelo é inválido.' });
  }

  try {
    const removidos = await modeloService.excluirModelo(id);
    if (!removidos) {
      return res.status(404).json({ mensagem: 'Modelo não encontrado.' });
    }
    return res.json({ mensagem: 'Modelo excluído com sucesso!' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2' ||
        error.code === 'ER_ROW_IS_REFERENCED') {
      return res.status(409).json({
        mensagem: 'Não é possível excluir um modelo com equipamentos vinculados.'
      });
    }
    console.error('Erro ao excluir modelo:', error);
    return res.status(500).json({ mensagem: 'Erro ao excluir modelo.' });
  }
};

module.exports = {
  listarModelos,
  cadastrarModelo,
  atualizarModelo,
  excluirModelo
};
