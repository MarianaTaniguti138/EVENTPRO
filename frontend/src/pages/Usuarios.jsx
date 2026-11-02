import { useEffect, useState, useCallback } from 'react';
import './Usuarios.css';

const API = 'http://localhost:3000/api/usuarios';

function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [nivelAcesso, setNivelAcesso] = useState('Atendimento');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [editandoId, setEditandoId] = useState(null);

  // Buscar usuários cadastrados
  const carregarUsuarios = useCallback(async () => {
    try {
      const resposta = await fetch(API);

      if (!resposta.ok) {
        throw new Error('Não foi possível carregar os usuários.');
      }

      const dados = await resposta.json();
      setUsuarios(Array.isArray(dados) ? dados : []);
      setErro('');
    } catch (error) {
      setErro(error.message);
    }
  }, []);

  // Carregar a lista ao abrir a página
  useEffect(() => {
    let ativo = true;

    async function buscarUsuarios() {
      try {
        const resposta = await fetch(API);

        if (!resposta.ok) {
          throw new Error('Não foi possível carregar os usuários.');
        }

        const dados = await resposta.json();

        if (ativo) {
          setUsuarios(Array.isArray(dados) ? dados : []);
          setErro('');
        }
      } catch (error) {
        if (ativo) {
          setErro(error.message);
        }
      }
    }

    buscarUsuarios();

    return () => {
      ativo = false;
    };
  }, []);

  // Limpar o formulário
  function limparFormulario() {
    setNome('');
    setEmail('');
    setSenha('');
    setNivelAcesso('Atendimento');
    setEditandoId(null);
  }

  // Cadastrar ou editar usuário
  async function salvarUsuario(event) {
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
          body: JSON.stringify(
            editando
              ? { nome, email, nivel_acesso: nivelAcesso }
              : { nome, email, senha, nivel_acesso: nivelAcesso }
          )
        }
      );

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem ||
          dados.message ||
          'Não foi possível salvar o usuário.'
        );
      }

      setMensagem(
        editando
          ? 'Usuário atualizado com sucesso!'
          : 'Usuário cadastrado com sucesso!'
      );

      limparFormulario();
      await carregarUsuarios();

    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

  // Carregar dados para edição
  function editarUsuario(usuario) {
    setEditandoId(usuario.id_usuario);
    setNome(usuario.nome);
    setEmail(usuario.email);
    setNivelAcesso(usuario.nivel_acesso);
    setSenha('');
    setMensagem('');
    setErro('');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Desativar usuário
  async function desativarUsuario(id) {
    const confirmar = window.confirm(
      'Tem certeza de que deseja desativar este usuário?'
    );

    if (!confirmar) {
      return;
    }

    setMensagem('');
    setErro('');

    try {
      const resposta = await fetch(
        `${API}/${id}/desativar`,
        { method: 'PATCH' }
      );

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível desativar o usuário.'
        );
      }

      setMensagem('Usuário desativado com sucesso!');

      if (editandoId === id) {
        limparFormulario();
      }

      await carregarUsuarios();

    } catch (error) {
      setErro(error.message);
    }
  }

  return (
    <main className="usuarios-container">

      <h1>Gerenciar usuários</h1>

      <p>
        Gerencie os usuários do sistema e seus respectivos níveis de acesso.
      </p>

      <section className="usuarios-formulario">

        <h2>
          {editandoId ? 'Editar usuário' : 'Cadastrar usuário'}
        </h2>

        <form onSubmit={salvarUsuario}>

          <label htmlFor="nome">Nome</label>
          <input
            id="nome"
            type="text"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            required
          />

          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          {!editandoId && (
            <>
              <label htmlFor="senha">Senha</label>
              <input
                id="senha"
                type="password"
                value={senha}
                onChange={(event) => setSenha(event.target.value)}
                required
              />
            </>
          )}

          <label htmlFor="nivelAcesso">Nível de acesso</label>
          <select
            id="nivelAcesso"
            value={nivelAcesso}
            onChange={(event) => setNivelAcesso(event.target.value)}
          >
            <option value="Administrador">Administrador</option>
            <option value="Atendimento">Atendimento</option>
            <option value="Logística">Logística</option>
          </select>

          <button type="submit" disabled={carregando}>
            {carregando
              ? 'Salvando...'
              : editandoId
                ? 'Salvar alterações'
                : 'Cadastrar usuário'}
          </button>

          {editandoId && (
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

      <section className="usuarios-lista">

        <h2>Usuários cadastrados</h2>

        {usuarios.length === 0 ? (
          <p>Nenhum usuário encontrado.</p>
        ) : (

          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Nível de acesso</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>

            <tbody>
              {usuarios.map((usuario) => (
                <tr key={usuario.id_usuario}>
                  <td>{usuario.id_usuario}</td>
                  <td>{usuario.nome}</td>
                  <td>{usuario.email}</td>
                  <td>{usuario.nivel_acesso}</td>
                  <td>
                    {usuario.ativo ? 'Ativo' : 'Inativo'}
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => editarUsuario(usuario)}
                    >
                      Editar
                    </button>

                    {usuario.ativo ? (
                      <button
                        type="button"
                        onClick={() => desativarUsuario(usuario.id_usuario)}
                      >
                        Desativar
                      </button>
                    ) : (
                      <span>Desativado</span>
                    )}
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

export default Usuarios;



