
import { useEffect, useState } from 'react';
import AcaoTabela from '../components/AcaoTabela';
import DetalhesRegistro from '../components/DetalhesRegistro';
import Mensagem from '../components/Mensagem';
import Modal from '../components/Modal';
import { apiFetch } from '../utils/api';
import { formatarTelefone } from '../utils/mascaras';
import './Funcionarios.css';
import './Equipamentos.css';

const API = 'http://localhost:3000/api/funcionarios';

function Funcionarios() {
  const [funcionarios, setFuncionarios] = useState([]);
  const [nome, setNome] = useState('');
  const [cargo, setCargo] = useState('');
  const [telefone, setTelefone] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [funcionarioVisualizado, setFuncionarioVisualizado] = useState(null);
  const [modalFormularioAberto, setModalFormularioAberto] = useState(false);

  // Carregar funcionários ao abrir a página
  useEffect(() => {
    let ativo = true;

    apiFetch(API)
      .then((resposta) => {
        if (!resposta.ok) {
          throw new Error('Não foi possível carregar os funcionários.');
        }

        return resposta.json();
      })
      .then((dados) => {
        if (ativo) {
          setFuncionarios(Array.isArray(dados) ? dados : []);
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

  // Atualizar a lista de funcionários
  async function atualizarLista() {
    try {
      const resposta = await apiFetch(API);

      if (!resposta.ok) {
        throw new Error('Não foi possível atualizar os funcionários.');
      }

      const dados = await resposta.json();

      setFuncionarios(Array.isArray(dados) ? dados : []);
      setErro('');
    } catch (error) {
      setErro(error.message);
    }
  }

  // Limpar o formulário
  function limparFormulario() {
    setNome('');
    setCargo('');
    setTelefone('');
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

  // Cadastrar ou editar funcionário
  async function salvarFuncionario(event) {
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
          body: JSON.stringify({
            nome,
            cargo,
            telefone
          })
        }
      );

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem ||
          dados.message ||
          'Não foi possível salvar o funcionário.'
        );
      }

      setMensagem(
        editando
          ? 'Funcionário atualizado com sucesso!'
          : 'Funcionário cadastrado com sucesso!'
      );

      limparFormulario();

      await atualizarLista();
      setModalFormularioAberto(false);

    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

  // Carregar dados para edição
  function editarFuncionario(funcionario) {
    setEditandoId(funcionario.id_funcionario);
    setNome(funcionario.nome);
    setCargo(funcionario.cargo);
    setTelefone(formatarTelefone(funcionario.telefone));
    setMensagem('');
    setErro('');
    setModalFormularioAberto(true);
  }

  async function excluirFuncionario(funcionario) {
    if (!window.confirm(`Deseja excluir o funcionário "${funcionario.nome}"?`)) return;

    try {
      const resposta = await apiFetch(`${API}/${funcionario.id_funcionario}`, {
        method: 'DELETE'
      });
      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível excluir o funcionário.');
      }

      setFuncionarios((atuais) => atuais.filter(
        (item) => item.id_funcionario !== funcionario.id_funcionario
      ));
      setMensagem(dados.mensagem || 'Funcionário excluído com sucesso!');
      if (editandoId === funcionario.id_funcionario) limparFormulario();
    } catch (error) {
      setErro(error.message);
    }
  }

  return (
    <main className="equipamentos-container funcionarios-container">
      <header className="equipamentos-cabecalho">
        <h1>Gerenciar funcionários</h1>
        <p>Cadastre e gerencie os funcionários da EVENTPRO.</p>
      </header>

      <div className="equipamentos-acoes">
        <button type="button" onClick={abrirFormulario}>
          Cadastrar funcionário
        </button>
      </div>

      <Mensagem mensagem={mensagem} erro={!modalFormularioAberto ? erro : ''} />

      <section className="funcionarios-lista">

        <h2>Funcionários cadastrados</h2>

        {funcionarios.length === 0 ? (
          <p>Nenhum funcionário encontrado.</p>
        ) : (

          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nome</th>
                <th>Cargo</th>
                <th>Telefone</th>
                <th>Ações</th>
              </tr>
            </thead>

            <tbody>
              {funcionarios.map((funcionario) => (
                <tr key={funcionario.id_funcionario}>
                  <td>{funcionario.id_funcionario}</td>
                  <td>{funcionario.nome}</td>
                  <td>{funcionario.cargo}</td>
                  <td>{funcionario.telefone || '-'}</td>
                  <td>
                    <div className="acoes-tabela">
                      <AcaoTabela tipo="visualizar" aoClicar={() => setFuncionarioVisualizado(funcionario)} />
                      <AcaoTabela tipo="editar" aoClicar={() => editarFuncionario(funcionario)} />
                      <AcaoTabela tipo="excluir" aoClicar={() => excluirFuncionario(funcionario)} />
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
          titulo={editandoId !== null ? 'Editar funcionário' : 'Cadastrar funcionário'}
          aoFechar={fecharFormulario}
        >
          <section className="equipamentos-formulario funcionarios-formulario">
            <div className="secao-cabecalho">
              <h2>{editandoId !== null ? 'Editar funcionário' : 'Cadastrar funcionário'}</h2>
              <p>Informe os dados do funcionário.</p>
            </div>

            <form onSubmit={salvarFuncionario}>
              <div className="campo">
                <label htmlFor="nomeFuncionario">Nome</label>
                <input
                  id="nomeFuncionario"
                  type="text"
                  value={nome}
                  onChange={(event) => setNome(event.target.value)}
                  required
                />
              </div>

              <div className="campo">
                <label htmlFor="cargoFuncionario">Cargo</label>
                <input
                  id="cargoFuncionario"
                  type="text"
                  value={cargo}
                  onChange={(event) => setCargo(event.target.value)}
                  required
                />
              </div>

              <div className="campo">
                <label htmlFor="telefoneFuncionario">Telefone</label>
                <input
                  id="telefoneFuncionario"
                  type="tel"
                  inputMode="tel"
                  maxLength={15}
                  value={telefone}
                  onChange={(event) => setTelefone(formatarTelefone(event.target.value))}
                />
              </div>

              <div className="formulario-acoes">
                <button type="submit" disabled={carregando}>
                  {carregando
                    ? 'Salvando...'
                    : editandoId !== null
                      ? 'Salvar alterações'
                      : 'Cadastrar funcionário'}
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

      {funcionarioVisualizado && (
        <DetalhesRegistro
          titulo="Detalhes do funcionário"
          aoFechar={() => setFuncionarioVisualizado(null)}
          campos={[
            ['Código', funcionarioVisualizado.id_funcionario],
            ['Nome', funcionarioVisualizado.nome],
            ['Cargo', funcionarioVisualizado.cargo],
            ['Telefone', funcionarioVisualizado.telefone],
            ['Usuário associado', funcionarioVisualizado.id_usuario ? 'Sim' : 'Não']
          ]}
        />
      )}

    </main>
  );
}

export default Funcionarios;
