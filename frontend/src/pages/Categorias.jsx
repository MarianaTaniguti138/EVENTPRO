
import { useCallback, useEffect, useState } from 'react';
import AcaoTabela from '../components/AcaoTabela';
import DetalhesRegistro from '../components/DetalhesRegistro';
import './Cadastros.css';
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

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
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
    <main className="categorias-container">

      <h1>Gerenciar categorias</h1>

      <p>
        Cadastre e gerencie as categorias da EVENTPRO.
      </p>

      <section className="categorias-formulario">

        <h2>
          {editandoId !== null
            ? 'Editar categoria'
            : 'Cadastrar categoria'}
        </h2>

        <form onSubmit={salvarCategoria}>

          <label htmlFor="nomeCategoria">
            Nome
          </label>

          <input
            id="nomeCategoria"
            type="text"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            placeholder="Ex.: Equipamentos de áudio"
            required
          />

          <label htmlFor="descricaoCategoria">
            Descrição
          </label>

          <textarea
            id="descricaoCategoria"
            value={descricao}
            onChange={(event) => setDescricao(event.target.value)}
            placeholder="Descreva a categoria"
            rows="3"
          />

          <button type="submit" disabled={carregando}>
            {carregando
              ? 'Salvando...'
              : editandoId !== null
                ? 'Salvar alterações'
                : 'Cadastrar categoria'}
          </button>

          {editandoId !== null && (
            <button
              type="button"
              onClick={limparFormulario}
              disabled={carregando}
            >
              Cancelar edição
            </button>
          )}

        </form>

        {mensagem && (
          <p className="sucesso">{mensagem}</p>
        )}

        {erro && (
          <p className="erro">{erro}</p>
        )}

      </section>

      <section className="categorias-lista">

        <h2>Categorias cadastradas</h2>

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
