import { useCallback, useEffect, useState } from 'react';
import AcaoTabela from '../components/AcaoTabela';
import Modal from '../components/Modal';
import Mensagem from '../components/Mensagem';
import './Modelos.css';
import './Equipamentos.css';

const API = 'http://localhost:3000/api/modelos';
const API_CATEGORIAS = 'http://localhost:3000/api/categorias';
const formatadorMoeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

function Modelos({ aoExpirarSessao }) {
  const [modelos, setModelos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [preco, setPreco] = useState('0.00');
  const [taxaManutencao, setTaxaManutencao] = useState('0.00');
  const [idCategoria, setIdCategoria] = useState('');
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
    const [listaModelos, listaCategorias] = await Promise.all([
      requisitar(API),
      requisitar(API_CATEGORIAS)
    ]);
    if (!Array.isArray(listaModelos) || !Array.isArray(listaCategorias)) {
      throw new Error('A resposta do servidor para modelos ou categorias é inválida.');
    }
    setModelos(listaModelos);
    setCategorias(listaCategorias);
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
    setDescricao('');
    setPreco('0.00');
    setTaxaManutencao('0.00');
    setIdCategoria('');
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
          id_categoria: Number(idCategoria)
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
