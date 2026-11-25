
import { useEffect, useState } from 'react';
import AcaoTabela from '../components/AcaoTabela';
import DetalhesRegistro from '../components/DetalhesRegistro';
import { apiFetch } from '../utils/api';
import './Funcionarios.css';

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
    setTelefone(funcionario.telefone || '');
    setMensagem('');
    setErro('');

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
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
    <main className="funcionarios-container">

      <h1>Gerenciar funcionários</h1>

      <p>
        Cadastre e gerencie os funcionários da EVENTPRO.
      </p>

      <section className="funcionarios-formulario">

        <h2>
          {editandoId !== null
            ? 'Editar funcionário'
            : 'Cadastrar funcionário'}
        </h2>

        <form onSubmit={salvarFuncionario}>

          <label htmlFor="nomeFuncionario">Nome</label>
          <input
            id="nomeFuncionario"
            type="text"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            required
          />

          <label htmlFor="cargoFuncionario">Cargo</label>
          <input
            id="cargoFuncionario"
            type="text"
            value={cargo}
            onChange={(event) => setCargo(event.target.value)}
            required
          />

          <label htmlFor="telefoneFuncionario">Telefone</label>
          <input
            id="telefoneFuncionario"
            type="tel"
            value={telefone}
            onChange={(event) => setTelefone(event.target.value)}
          />

          <button type="submit" disabled={carregando}>
            {carregando
              ? 'Salvando...'
              : editandoId !== null
                ? 'Salvar alterações'
                : 'Cadastrar funcionário'}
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
