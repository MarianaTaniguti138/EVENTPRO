import { useCallback, useEffect, useState } from 'react';
import AcaoTabela from '../components/AcaoTabela';
import Modal from '../components/Modal';
import Mensagem from '../components/Mensagem';
import './Modelos.css';
import './Equipamentos.css';

const API = 'http://localhost:3000/api/modelos';
const API_CATEGORIAS = 'http://localhost:3000/api/categorias';
const API_FORNECEDORES = 'http://localhost:3000/api/fornecedores';
const formatadorMoeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

function Modelos({ aoExpirarSessao }) {
  const [modelos, setModelos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [nome, setNome] = useState('');
  const [buscaFornecedor, setBuscaFornecedor] = useState('');
  const [descricao, setDescricao] = useState('');
  const [preco, setPreco] = useState('0.00');
  const [taxaManutencao, setTaxaManutencao] = useState('0.00');
  const [idCategoria, setIdCategoria] = useState('');
  const [idFornecedor, setIdFornecedor] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [modalFormularioAberto, setModalFormularioAberto] = useState(false);

  const requisitar = useCallback(async (url, opcoes = {}) => {
    const token = localStorage.getItem('token');
    const resposta = await fetch(url, {
      ...opcoes,
      headers: {
        ...opcoes.headers,
        Authorization: `Bearer ${token}`
      }
    });
    const dados = await resposta.json();
    if (resposta.status === 401) {
      aoExpirarSessao();
    }
    if (!resposta.ok) {
      throw new Error(dados.mensagem || 'Não foi possível concluir a operação com os modelos.');
    }
    return dados;
  }, [aoExpirarSessao]);

  const carregarDados = useCallback(async () => {
    const [listaModelos, listaCategorias, listaFornecedores] = await Promise.all([
      requisitar(API),
      requisitar(API_CATEGORIAS),
      requisitar(API_FORNECEDORES)
    ]);
    if (
      !Array.isArray(listaModelos) ||
      !Array.isArray(listaCategorias) ||
      !Array.isArray(listaFornecedores)
    ) {
      throw new Error('A resposta do servidor para modelos, categorias ou fornecedores é inválida.');
    }
    setModelos(listaModelos);
    setCategorias(listaCategorias);
    setFornecedores(listaFornecedores);
  }, [requisitar]);

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      try {
        await carregarDados();
        if (ativo) setErro('');
      } catch (error) {
        if (ativo) setErro(error.message);
      }
    }
    carregar();
    return () => {
      ativo = false;
    };
  }, [carregarDados]);

  function limparFormulario() {
    setNome('');
    setBuscaFornecedor('');
    setDescricao('');
    setPreco('0.00');
    setTaxaManutencao('0.00');
    setIdCategoria('');
    setIdFornecedor('');
    setEditandoId(null);
  }

  function abrirFormulario() {
    limparFormulario();
    setMensagem('');
    setErro('');
    setModalFormularioAberto(true);
  }

  function fecharFormulario() {
    limparFormulario();
    setErro('');
    setModalFormularioAberto(false);
  }

  async function salvarModelo(event) {
    event.preventDefault();
    setMensagem('');
    setErro('');
    setCarregando(true);
    try {
      const editando = editandoId !== null;
      await requisitar(editando ? `${API}/${editandoId}` : API, {
        method: editando ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: nome.trim(),
          descricao: descricao.trim(),
          preco: Number(preco),
          taxa_manutencao: Number(taxaManutencao),
          id_categoria: Number(idCategoria),
          id_fornecedor: Number(idFornecedor)
        })
      });
      await carregarDados();
      setMensagem(editando ? 'Modelo atualizado com sucesso!' : 'Modelo cadastrado com sucesso!');
      limparFormulario();
      setModalFormularioAberto(false);
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

  function editarModelo(modelo) {
    setEditandoId(modelo.id_modelo);
    setNome(modelo.nome);
    setDescricao(modelo.descricao || '');
    setPreco(String(modelo.preco ?? 0));
    setTaxaManutencao(String(modelo.taxa_manutencao ?? 0));
    setIdCategoria(String(modelo.id_categoria));
    setIdFornecedor(modelo.id_fornecedor ? String(modelo.id_fornecedor) : '');
    setBuscaFornecedor(modelo.fornecedor || '');
    setMensagem('');
    setErro('');
    setModalFormularioAberto(true);
  }

  async function excluirModelo(modelo) {
    if (!window.confirm(`Deseja excluir o modelo "${modelo.nome}"?`)) return;
    setMensagem('');
    setErro('');
    try {
      await requisitar(`${API}/${modelo.id_modelo}`, { method: 'DELETE' });
      await carregarDados();
      setMensagem('Modelo excluído com sucesso!');
      if (editandoId === modelo.id_modelo) limparFormulario();
    } catch (error) {
      setErro(error.message);
    }
  }

  const fornecedoresFiltrados = fornecedores.filter((fornecedor) => {
    const termo = buscaFornecedor.trim().toLocaleLowerCase('pt-BR');
    const cnpj = String(fornecedor.cnpj || '');
    const cnpjNormalizado = cnpj.replace(/\D/g, '');
    const termoNormalizado = termo.replace(/\D/g, '');
    return !termo ||
      fornecedor.nome.toLocaleLowerCase('pt-BR').includes(termo) ||
      cnpj.toLocaleLowerCase('pt-BR').includes(termo) ||
      (termoNormalizado && cnpjNormalizado.includes(termoNormalizado));
  });

  return (
    <main className="equipamentos-container modelos-container">
      <header className="equipamentos-cabecalho">
        <h1>Gerenciar modelos</h1>
        <p>Cadastre os dados compartilhados pelos equipamentos de cada categoria.</p>
      </header>

      <div className="equipamentos-acoes modelos-acoes">
        <button type="button" onClick={abrirFormulario}>Cadastrar modelo</button>
      </div>

      {!modalFormularioAberto && <Mensagem mensagem={mensagem} erro={erro} />}

      <section className="modelos-lista">
        <h2>Modelos cadastrados</h2>
        {modelos.length === 0 ? (
          <p>Nenhum modelo encontrado.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Categoria</th>
                <th>Fornecedor</th>
                <th>Descrição</th>
                <th>Preço unitário</th>
                <th>Taxa de manutenção</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {modelos.map((modelo) => (
                <tr key={modelo.id_modelo}>
                  <td>{modelo.nome}</td>
                  <td>{modelo.categoria}</td>
                  <td>{modelo.fornecedor || 'Não vinculado'}</td>
                  <td>{modelo.descricao || '-'}</td>
                  <td>{formatadorMoeda.format(Number(modelo.preco))}</td>
                  <td>{formatadorMoeda.format(Number(modelo.taxa_manutencao || 0))}</td>
                  <td>
                    <div className="acoes-tabela">
                      <AcaoTabela tipo="editar" aoClicar={() => editarModelo(modelo)} />
                      <AcaoTabela tipo="excluir" aoClicar={() => excluirModelo(modelo)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {modalFormularioAberto && (
        <Modal
          titulo={editandoId === null ? 'Cadastrar modelo' : 'Editar modelo'}
          aoFechar={fecharFormulario}
        >
          <section className="equipamentos-formulario modelos-formulario">
            <div className="secao-cabecalho">
              <h2>{editandoId === null ? 'Cadastrar modelo' : 'Editar modelo'}</h2>
              <p>Informe os dados do modelo e seus valores de locação e manutenção.</p>
            </div>
            <form onSubmit={salvarModelo}>
              <div className="campo">
                <label htmlFor="nomeModelo">Nome</label>
                <input
                  id="nomeModelo"
                  value={nome}
                  onChange={(event) => setNome(event.target.value)}
                  maxLength={100}
                  required
                />
              </div>

              <div className="campo">
                <label htmlFor="buscaFornecedorModelo">Fornecedor</label>
                <input
                  id="buscaFornecedorModelo"
                  type="search"
                  value={buscaFornecedor}
                  onChange={(event) => {
                    setBuscaFornecedor(event.target.value);
                    setIdFornecedor('');
                  }}
                  placeholder="Pesquise por nome ou CNPJ"
                  autoComplete="off"
                />
                <select
                  id="fornecedorModelo"
                  aria-label="Selecionar fornecedor"
                  value={idFornecedor}
                  onChange={(event) => {
                    const fornecedorId = event.target.value;
                    setIdFornecedor(fornecedorId);
                    setBuscaFornecedor(
                      fornecedores.find((fornecedor) =>
                        String(fornecedor.id_fornecedor) === fornecedorId
                      )?.nome || ''
                    );
                  }}
                  required
                >
                  <option value="">Selecione um fornecedor</option>
                  {fornecedoresFiltrados.map((fornecedor) => (
                    <option
                      key={fornecedor.id_fornecedor}
                      value={fornecedor.id_fornecedor}
                    >
                      {fornecedor.nome} — {fornecedor.cnpj}
                    </option>
                  ))}
                </select>
                {fornecedores.length === 0 && (
                  <small>Cadastre um fornecedor antes de salvar o modelo.</small>
                )}
                {fornecedores.length > 0 && fornecedoresFiltrados.length === 0 && (
                  <small>Nenhum fornecedor encontrado para essa pesquisa.</small>
                )}
              </div>

              <div className="campo">
                <label htmlFor="categoriaModelo">Categoria</label>
                <select
                  id="categoriaModelo"
                  value={idCategoria}
                  onChange={(event) => setIdCategoria(event.target.value)}
                  required
                >
                  <option value="">Selecione uma categoria</option>
                  {categorias.map((categoria) => (
                    <option key={categoria.id_categoria} value={categoria.id_categoria}>
                      {categoria.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="campo">
                <label htmlFor="precoModelo">Preço unitário (R$)</label>
                <input
                  id="precoModelo"
                  type="number"
                  min="0"
                  step="0.01"
                  value={preco}
                  onChange={(event) => setPreco(event.target.value)}
                  required
                />
              </div>

              <div className="campo">
                <label htmlFor="taxaManutencaoModelo">Taxa de manutenção (R$)</label>
                <input
                  id="taxaManutencaoModelo"
                  type="number"
                  min="0"
                  step="0.01"
                  value={taxaManutencao}
                  onChange={(event) => setTaxaManutencao(event.target.value)}
                  required
                />
              </div>

              <div className="campo campo-observacao">
                <label htmlFor="descricaoModelo">Descrição</label>
                <textarea
                  id="descricaoModelo"
                  value={descricao}
                  onChange={(event) => setDescricao(event.target.value)}
                  maxLength={255}
                  rows="3"
                />
              </div>

              <div className="formulario-acoes">
                <button type="submit" disabled={carregando}>
                  {carregando
                    ? 'Salvando...'
                    : editandoId === null
                      ? 'Cadastrar modelo'
                      : 'Salvar alterações'}
                </button>
                <button
                  type="button"
                  className="botao-secundario"
                  onClick={fecharFormulario}
                  disabled={carregando}
                >
                  Cancelar
                </button>
              </div>
            </form>
            <Mensagem erro={erro} />
          </section>
        </Modal>
      )}
    </main>
  );
}

export default Modelos;
