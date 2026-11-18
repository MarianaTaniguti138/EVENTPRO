
import { useEffect, useState } from 'react';
import './Cadastros.css';
import './Categorias.css';

const API = 'http://localhost:3000/api/categorias';

function Categorias() {
  const [categorias, setCategorias] = useState([]);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [editandoId, setEditandoId] = useState(null);

  // Carregar categorias
  useEffect(() => {
    let ativo = true;

    async function carregarCategorias() {
      try {
        const resposta = await fetch(API);

        if (!resposta.ok) {
          throw new Error('Não foi possível carregar as categorias.');
        }

        const dados = await resposta.json();

        if (ativo) {
          setCategorias(Array.isArray(dados) ? dados : []);
          setErro('');
        }
      } catch (error) {
        if (ativo) {
          setErro(error.message);
        }
      }
    }

    carregarCategorias();

    return () => {
      ativo = false;
    };
  }, []);

  // Atualizar lista
  async function atualizarLista() {
    try {
      const resposta = await fetch(API);

      if (!resposta.ok) {
        throw new Error('Não foi possível atualizar as categorias.');
      }

      const dados = await resposta.json();

      setCategorias(Array.isArray(dados) ? dados : []);
      setErro('');
    } catch (error) {
      setErro(error.message);
    }
  }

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

      const resposta = await fetch(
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

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem ||
          dados.message ||
          'Não foi possível salvar a categoria.'
        );
      }

      setMensagem(
        editando
          ? 'Categoria atualizada com sucesso!'
          : 'Categoria cadastrada com sucesso!'
      );

      limparFormulario();

      await atualizarLista();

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

        {categorias.length === 0 ? (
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
                    <button
                      type="button"
                      onClick={() => editarCategoria(categoria)}
                    >
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

        )}

      </section>

    </main>
  );
}

export default Categorias;
