import { useEffect, useState } from 'react';
import './Cadastros.css';

const API = 'http://localhost:3000/api/categorias';

function Categorias() {
  const [categorias, setCategorias] = useState([]);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [editandoId, setEditandoId] = useState(null);

  async function atualizarLista() {
    try {
      const resposta = await fetch(API);

      if (!resposta.ok) {
        throw new Error('Não foi possível carregar as categorias.');
      }

      const dados = await resposta.json();
      setCategorias(Array.isArray(dados) ? dados : []);
      setErro('');
    } catch (error) {
      setErro(error.message);
    }
  }

  useEffect(() => {
    let ativo = true;

    fetch(API)
      .then((resposta) => {
        if (!resposta.ok) {
          throw new Error('Não foi possível carregar as categorias.');
        }

        return resposta.json();
      })
      .then((dados) => {
        if (ativo) {
          setCategorias(Array.isArray(dados) ? dados : []);
          setErro('');
        }
      })
      .catch((error) => {
        if (ativo) {
          setErro(error.message);
        }
      });

    return () => {
      ativo = false;
    };
  }, []);

  function limparFormulario() {
    setNome('');
    setDescricao('');
    setEditandoId(null);
  }

  async function salvarCategoria(event) {
    event.preventDefault();
    setMensagem('');
    setErro('');
    setCarregando(true);

    try {
      const editando = editandoId !== null;
      const resposta = await fetch(editando ? `${API}/${editandoId}` : API, {
        method: editando ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, descricao })
      });
      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível salvar a categoria.');
      }

      setMensagem(editando
        ? 'Categoria atualizada com sucesso!'
        : 'Categoria cadastrada com sucesso!');
      limparFormulario();
      await atualizarLista();
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

  function editarCategoria(categoria) {
    setEditandoId(categoria.id_categoria);
    setNome(categoria.nome);
    setDescricao(categoria.descricao || '');
    setMensagem('');
    setErro('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <main className="cadastros-container">
      <h1>Gerenciar categorias</h1>

      <section className="cadastros-formulario">
        <h2>{editandoId !== null ? 'Editar categoria' : 'Cadastrar categoria'}</h2>
        <form onSubmit={salvarCategoria}>
          <label htmlFor="nomeCategoria">Nome</label>
          <input
            id="nomeCategoria"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            required
          />

          <label htmlFor="descricaoCategoria">Descrição</label>
          <textarea
            id="descricaoCategoria"
            value={descricao}
            onChange={(event) => setDescricao(event.target.value)}
            rows="3"
          />

          <button type="submit" disabled={carregando}>
            {carregando ? 'Salvando...' : editandoId !== null ? 'Salvar alterações' : 'Cadastrar categoria'}
          </button>
          {editandoId !== null && (
            <button type="button" onClick={limparFormulario} disabled={carregando}>
              Cancelar edição
            </button>
          )}
        </form>

        {mensagem && <p className="sucesso">{mensagem}</p>}
        {erro && <p className="erro">{erro}</p>}
      </section>

      <section className="cadastros-lista">
        <h2>Categorias cadastradas</h2>
        {categorias.length === 0 ? (
          <p>Nenhuma categoria encontrada.</p>
        ) : (
          <table>
            <thead>
              <tr><th>Nome</th><th>Descrição</th><th>Ações</th></tr>
            </thead>
            <tbody>
              {categorias.map((categoria) => (
                <tr key={categoria.id_categoria}>
                  <td>{categoria.nome}</td>
                  <td>{categoria.descricao || '-'}</td>
                  <td>
                    <button type="button" onClick={() => editarCategoria(categoria)}>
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