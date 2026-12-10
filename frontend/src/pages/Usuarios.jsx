
import { useEffect, useState } from 'react';
import AcaoTabela from '../components/AcaoTabela';
import DetalhesRegistro from '../components/DetalhesRegistro';
import Mensagem from '../components/Mensagem';
import Modal from '../components/Modal';
import { apiFetch } from '../utils/api';
import { normalizarEmail } from '../utils/mascaras';
import './Usuarios.css';
import './Equipamentos.css';

const API = 'http://localhost:3000/api/usuarios';
const API_FUNCIONARIOS = 'http://localhost:3000/api/funcionarios';

function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [funcionarios, setFuncionarios] = useState([]);

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [nivelAcesso, setNivelAcesso] = useState('Atendimento');
  const [funcionarioId, setFuncionarioId] = useState('');

  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [usuarioVisualizado, setUsuarioVisualizado] = useState(null);
  const [modalFormularioAberto, setModalFormularioAberto] = useState(false);
  const [linkRedefinicao, setLinkRedefinicao] = useState(null);
  const [gerandoLinkId, setGerandoLinkId] = useState(null);

  // Carregar usuários e funcionários
  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      try {
        const [respostaUsuarios, respostaFuncionarios] =
          await Promise.all([
            apiFetch(API),
            apiFetch(API_FUNCIONARIOS)
          ]);

        if (!respostaUsuarios.ok || !respostaFuncionarios.ok) {
          throw new Error('Não foi possível carregar os dados.');
        }

        const dadosUsuarios = await respostaUsuarios.json();
        const dadosFuncionarios = await respostaFuncionarios.json();

        if (ativo) {
          setUsuarios(
            Array.isArray(dadosUsuarios) ? dadosUsuarios : []
          );

          setFuncionarios(
            Array.isArray(dadosFuncionarios)
              ? dadosFuncionarios
              : []
          );

          setErro('');
        }
      } catch (error) {
        if (ativo) {
          setErro(error.message);
        }
      }
    }

    carregarDados();

    return () => {
      ativo = false;
    };
  }, []);

  // Atualizar listas
  async function carregarUsuarios() {
    const resposta = await apiFetch(API);

    if (!resposta.ok) {
      throw new Error('Não foi possível atualizar os usuários.');
    }

    const dados = await resposta.json();
    setUsuarios(Array.isArray(dados) ? dados : []);
  }

  async function carregarFuncionarios() {
    const resposta = await apiFetch(API_FUNCIONARIOS);

    if (!resposta.ok) {
      throw new Error('Não foi possível atualizar os funcionários.');
    }

    const dados = await resposta.json();

    setFuncionarios(
      Array.isArray(dados) ? dados : []
    );
  }

  // Limpar formulário
  function limparFormulario() {
    setNome('');
    setEmail('');
    setSenha('');
    setNivelAcesso('Atendimento');
    setFuncionarioId('');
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

  // Cadastrar ou editar usuário
  async function salvarUsuario(event) {
    event.preventDefault();

    setMensagem('');
    setErro('');
    setCarregando(true);

    try {
      const editando = editandoId !== null;

      const resposta = await apiFetch(
        editando ? `${API}/${editandoId}` : API,
        {
          method: editando ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(
            editando
              ? {
                  nome,
                  email,
                  nivel_acesso: nivelAcesso
                }
              : {
                  nome,
                  email,
                  senha,
                  nivel_acesso: nivelAcesso
                }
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

      const idUsuario = editando
        ? editandoId
        : dados.id;

      // Associar usuário ao funcionário selecionado
      const respostaAssociacao = await apiFetch(
        `${API}/${idUsuario}/funcionario`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            id_funcionario: funcionarioId
              ? Number(funcionarioId)
              : null
          })
        }
      );

      const dadosAssociacao = await respostaAssociacao.json();

      if (!respostaAssociacao.ok) {
        throw new Error(
          dadosAssociacao.mensagem ||
          'Não foi possível associar o funcionário.'
        );
      }

      setMensagem(
        editando
          ? 'Usuário atualizado com sucesso!'
          : 'Usuário cadastrado com sucesso!'
      );

      await carregarUsuarios();
      await carregarFuncionarios();
      fecharFormulario();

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
    setEmail(normalizarEmail(usuario.email));
    setNivelAcesso(usuario.nivel_acesso);
    setSenha('');
    setFuncionarioId(
      usuario.id_funcionario
        ? String(usuario.id_funcionario)
        : ''
    );

    setMensagem('');
    setErro('');
    setModalFormularioAberto(true);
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
      const resposta = await apiFetch(
        `${API}/${id}/desativar`,
        { method: 'PATCH' }
      );

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem ||
          'Não foi possível desativar o usuário.'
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

  async function criarLinkRedefinicao(usuario) {
    setErro('');
    setMensagem('');
    setLinkRedefinicao(null);
    setGerandoLinkId(usuario.id_usuario);

    try {
      const resposta = await apiFetch(
        `${API}/${usuario.id_usuario}/link-redefinicao`,
        { method: 'POST' }
      );
      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível criar o link.');
      }

      setLinkRedefinicao({ nome: usuario.nome, url: dados.link });
      setMensagem(dados.mensagem);
    } catch (error) {
      setErro(error.message);
    } finally {
      setGerandoLinkId(null);
    }
  }

  // Mostrar funcionário associado
  function nomeFuncionario(id) {
    const funcionario = funcionarios.find(
      (item) => item.id_funcionario === id
    );

    return funcionario ? funcionario.nome : '-';
  }

  // Mostrar apenas funcionários disponíveis
  const funcionariosDisponiveis = funcionarios.filter(
    (funcionario) =>
      !funcionario.id_usuario ||
      Number(funcionario.id_usuario) === Number(
        usuarios.find(
          (usuario) => usuario.id_usuario === editandoId
        )?.id_usuario
      )
  );

  return (
    <main className="equipamentos-container usuarios-container">
      <header className="equipamentos-cabecalho">
        <h1>Gerenciar usuários</h1>
        <p>Gerencie os usuários do sistema e seus respectivos níveis de acesso.</p>
      </header>

      <div className="equipamentos-acoes">
        <button type="button" onClick={abrirFormulario}>
          Cadastrar usuário
        </button>
      </div>

      <Mensagem mensagem={mensagem} erro={!modalFormularioAberto ? erro : ''} />

      {linkRedefinicao && (
        <section className="link-redefinicao" aria-live="polite">
          <h2>Link para redefinir a senha de {linkRedefinicao.nome}</h2>
          <p>Compartilhe este link diretamente com o usuário. Ele expira em uma hora e só pode ser usado uma vez.</p>
          <a href={linkRedefinicao.url} target="_blank" rel="noreferrer">
            {linkRedefinicao.url}
          </a>
        </section>
      )}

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
                <th>Funcionário</th>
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
                  <td>{nomeFuncionario(usuario.id_funcionario)}</td>
                  <td>{usuario.ativo ? 'Ativo' : 'Inativo'}</td>
                  <td>
                    <div className="acoes-tabela">
                      <AcaoTabela
                        tipo="visualizar"
                        aoClicar={() => setUsuarioVisualizado(usuario)}
                      />
                      <button
                        type="button"
                        className="botao-link-redefinicao"
                        onClick={() => criarLinkRedefinicao(usuario)}
                        disabled={!usuario.ativo || gerandoLinkId === usuario.id_usuario}
                      >
                        {gerandoLinkId === usuario.id_usuario ? 'Gerando...' : 'Link de senha'}
                      </button>
                      <AcaoTabela
                        tipo="editar"
                        aoClicar={() => editarUsuario(usuario)}
                      />
                      <AcaoTabela
                        tipo="excluir"
                        aoClicar={() => desativarUsuario(usuario.id_usuario)}
                        desabilitado={!usuario.ativo}
                        rotulo="Desativar"
                      />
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
          titulo={editandoId !== null ? 'Editar usuário' : 'Cadastrar usuário'}
          aoFechar={fecharFormulario}
        >
          <section className="equipamentos-formulario usuarios-formulario">
            <div className="secao-cabecalho">
              <h2>{editandoId !== null ? 'Editar usuário' : 'Cadastrar usuário'}</h2>
              <p>Informe os dados e o nível de acesso do usuário.</p>
            </div>

            <form onSubmit={salvarUsuario}>
              <div className="campo">
                <label htmlFor="nome">Nome</label>
                <input
                  id="nome"
                  type="text"
                  value={nome}
                  onChange={(event) => setNome(event.target.value)}
                  required
                />
              </div>

              <div className="campo">
                <label htmlFor="email">E-mail</label>
                <input
                  id="email"
                  type="email"
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(normalizarEmail(event.target.value))}
                  required
                />
              </div>

              {!editandoId && (
                <div className="campo">
                  <label htmlFor="senha">Senha</label>
                  <input
                    id="senha"
                    type="password"
                    value={senha}
                    onChange={(event) => setSenha(event.target.value)}
                    required
                  />
                </div>
              )}

              <div className="campo">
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
              </div>

              <div className="campo">
                <label htmlFor="funcionarioId">Funcionário associado (opcional)</label>
                <select
                  id="funcionarioId"
                  value={funcionarioId}
                  onChange={(event) => setFuncionarioId(event.target.value)}
                >
                  <option value="">Nenhum funcionário</option>
                  {funcionariosDisponiveis.map((funcionario) => (
                    <option
                      key={funcionario.id_funcionario}
                      value={funcionario.id_funcionario}
                    >
                      {funcionario.nome} - {funcionario.cargo}
                    </option>
                  ))}
                </select>
              </div>

              <div className="formulario-acoes">
                <button type="submit" disabled={carregando}>
                  {carregando
                    ? 'Salvando...'
                    : editandoId !== null
                      ? 'Salvar alterações'
                      : 'Cadastrar usuário'}
                </button>
                <button
                  type="button"
                  className="botao-secundario"
                  onClick={fecharFormulario}
                  disabled={carregando}
                >
                  {editandoId !== null ? 'Cancelar edição' : 'Cancelar'}
                </button>
              </div>
            </form>
            <Mensagem erro={erro} />
          </section>
        </Modal>
      )}

      {usuarioVisualizado && (
        <DetalhesRegistro
          titulo="Detalhes do usuário"
          aoFechar={() => setUsuarioVisualizado(null)}
          campos={[
            ['Código', usuarioVisualizado.id_usuario],
            ['Nome', usuarioVisualizado.nome],
            ['E-mail', usuarioVisualizado.email],
            ['Nível de acesso', usuarioVisualizado.nivel_acesso],
            ['Funcionário', nomeFuncionario(usuarioVisualizado.id_funcionario)],
            ['Status', usuarioVisualizado.ativo ? 'Ativo' : 'Inativo'],
            ['Criado em', usuarioVisualizado.data_criacao]
          ]}
        />
      )}

    </main>
  );
}

export default Usuarios;
