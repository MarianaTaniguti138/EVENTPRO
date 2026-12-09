
import { useCallback, useEffect, useState } from 'react';
import AcaoTabela from '../components/AcaoTabela';
import DetalhesRegistro from '../components/DetalhesRegistro';
import Mensagem from '../components/Mensagem';
import Modal from '../components/Modal';
import './Equipamentos.css';
import './Categorias.css';

const API = 'http://localhost:3000/api/categorias';

function Categorias({ aoExpirarSessao }) {
  const [categorias, setCategorias] = useState([]);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [carregandoLista, setCarregandoLista] = useState(true);
  const [editandoId, setEditandoId] = useState(null);
  const [categoriaVisualizada, setCategoriaVisualizada] = useState(null);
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
      throw new Error(
        dados.mensagem ||
        dados.message ||
        'Não foi possível concluir a operação com as categorias.'
      );
    }

    return dados;
  }, [aoExpirarSessao]);

  async function atualizarLista() {
    const dados = await requisitar(API);

    if (!Array.isArray(dados)) {
      throw new Error('A resposta do servidor para as categorias é inválida.');
    }

    setCategorias(dados);
  }

  useEffect(() => {
    let ativo = true;

    async function carregarCategorias() {
      try {
        const dados = await requisitar(API);

        if (!Array.isArray(dados)) {
          throw new Error('A resposta do servidor para as categorias é inválida.');
        }

        if (ativo) {
          setCategorias(dados);
          setErro('');
        }
      } catch (error) {
        if (ativo) {
          setErro(error.message);
        }
      } finally {
        if (ativo) {
          setCarregandoLista(false);
        }
      }
    }

    carregarCategorias();

    return () => {
      ativo = false;
    };
  }, [requisitar]);

  // Limpar formulário
  function limparFormulario() {
    setNome('');
    setDescricao('');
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

  // Cadastrar ou editar categoria
  async function salvarCategoria(event) {
    event.preventDefault();

    setMensagem('');
    setErro('');
    setCarregando(true);

    try {
      const editando = editandoId !== null;

      await requisitar(
        editando ? `${API}/${editandoId}` : API,
        {
          method: editando ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            nome: nome.trim(),
            descricao: descricao.trim()
          })
        }
      );

      await atualizarLista();

      setMensagem(
        editando
          ? 'Categoria atualizada com sucesso!'
          : 'Categoria cadastrada com sucesso!'
      );

      limparFormulario();
      setModalFormularioAberto(false);

    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

  // Carregar categoria para edição
  function editarCategoria(categoria) {
    setEditandoId(categoria.id_categoria);
    setNome(categoria.nome);
    setDescricao(categoria.descricao || '');
    setMensagem('');
    setErro('');
    setModalFormularioAberto(true);
  }

  async function excluirCategoria(categoria) {
    if (!window.confirm(`Deseja excluir a categoria "${categoria.nome}"?`)) {
      return;
    }

    setMensagem('');
    setErro('');

    try {
      await requisitar(`${API}/${categoria.id_categoria}`, {
        method: 'DELETE'
      });
      await atualizarLista();
      setMensagem('Categoria excluída com sucesso!');

      if (editandoId === categoria.id_categoria) {
        limparFormulario();
      }
    } catch (error) {
      setErro(error.message);
    }
  }

  return (
    <main className="equipamentos-container categorias-container">
      <header className="equipamentos-cabecalho">
        <h1>Gerenciar categorias</h1>
        <p>Cadastre e organize as categorias dos equipamentos do EVENTPRO.</p>
      </header>

      <div className="equipamentos-acoes">
        <button type="button" onClick={abrirFormulario}>
          Cadastrar categoria
        </button>
      </div>

      {!modalFormularioAberto && <Mensagem mensagem={mensagem} erro={erro} />}

      <section className="equipamentos-lista categorias-lista">
        <div className="secao-cabecalho">
          <h2>Categorias cadastradas</h2>
          <p>Consulte, edite ou exclua categorias existentes.</p>
        </div>

        {carregandoLista ? (
          <p>Carregando categorias...</p>
        ) : erro && categorias.length === 0 ? null : categorias.length === 0 ? (
          <p>Nenhuma categoria encontrada.</p>
        ) : (

          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Descrição</th>
                <th>Ações</th>
              </tr>
            </thead>

            <tbody>
              {categorias.map((categoria) => (
                <tr key={categoria.id_categoria}>
                  <td>{categoria.nome}</td>
                  <td>{categoria.descricao || '-'}</td>
                  <td>
                    <div className="acoes-tabela">
                      <AcaoTabela tipo="visualizar" aoClicar={() => setCategoriaVisualizada(categoria)} />
                      <AcaoTabela tipo="editar" aoClicar={() => editarCategoria(categoria)} />
                      <AcaoTabela tipo="excluir" aoClicar={() => excluirCategoria(categoria)} />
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
          titulo={editandoId !== null ? 'Editar categoria' : 'Cadastrar categoria'}
          aoFechar={fecharFormulario}
        >
          <section className="equipamentos-formulario categorias-formulario">
            <div className="secao-cabecalho">
              <h2>{editandoId !== null ? 'Editar categoria' : 'Cadastrar categoria'}</h2>
              <p>Informe os dados da categoria.</p>
            </div>

            <form onSubmit={salvarCategoria}>
              <div className="campo">
                <label htmlFor="nomeCategoria">Nome</label>
                <input
                  id="nomeCategoria"
                  type="text"
                  value={nome}
                  onChange={(event) => setNome(event.target.value)}
                  placeholder="Ex.: Equipamentos de áudio"
                  required
                />
              </div>

              <div className="campo campo-observacao">
                <label htmlFor="descricaoCategoria">Descrição</label>
                <textarea
                  id="descricaoCategoria"
                  value={descricao}
                  onChange={(event) => setDescricao(event.target.value)}
                  placeholder="Descreva a categoria"
                  rows="3"
                />
              </div>

              <div className="formulario-acoes">
                <button type="submit" disabled={carregando}>
                  {carregando
                    ? 'Salvando...'
                    : editandoId !== null
                      ? 'Salvar alterações'
                      : 'Cadastrar categoria'}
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

      {categoriaVisualizada && (
        <DetalhesRegistro
          titulo="Detalhes da categoria"
          aoFechar={() => setCategoriaVisualizada(null)}
          campos={[
            ['Código', categoriaVisualizada.id_categoria],
            ['Nome', categoriaVisualizada.nome],
            ['Descrição', categoriaVisualizada.descricao]
          ]}
        />
      )}

    </main>
  );
}

export default Categorias;
