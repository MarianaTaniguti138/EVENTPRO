import { useCallback, useEffect, useState } from 'react';
import AcaoTabela from '../components/AcaoTabela';
import DetalhesRegistro from '../components/DetalhesRegistro';
import Mensagem from '../components/Mensagem';
import Modal from '../components/Modal';
import { apiFetch } from '../utils/api';
import { formatarCpfCnpj, formatarTelefone, normalizarEmail } from '../utils/mascaras';
import './Equipamentos.css';
import './Clientes.css';

const API = 'http://localhost:3000/api/clientes';

function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [editandoId, setEditandoId] = useState(null);
  const [clienteVisualizado, setClienteVisualizado] = useState(null);
  const [nome, setNome] = useState('');
  const [cpfCnpj, setCpfCnpj] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [endereco, setEndereco] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [carregandoLista, setCarregandoLista] = useState(true);
  const [modalFormularioAberto, setModalFormularioAberto] = useState(false);

  const carregarClientes = useCallback(async () => {
    setCarregandoLista(true);
    try {
      const resposta = await apiFetch(API);
      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Erro ao carregar clientes.');
      }
      if (!Array.isArray(dados)) {
        throw new Error('A resposta do servidor para os clientes é inválida.');
      }
      setClientes(dados);
      setErro('');
    } finally {
      setCarregandoLista(false);
    }
  }, []);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        await carregarClientes();
      } catch (error) {
        if (ativo) setErro(error.message);
      }
    }

    carregar();
    return () => {
      ativo = false;
    };
  }, [carregarClientes]);

  function limparFormulario() {
    setEditandoId(null);
    setNome('');
    setCpfCnpj('');
    setTelefone('');
    setEmail('');
    setEndereco('');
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

  async function cadastrarCliente(event) {
    event.preventDefault();
    setMensagem('');
    setErro('');
    setCarregando(true);

    const editando = editandoId !== null;
    try {
      const resposta = await apiFetch(
        editando ? `${API}/${editandoId}` : API,
        {
          method: editando ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            nome,
            cpf_cnpj: cpfCnpj,
            telefone,
            email,
            endereco
          })
        }
      );
      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Erro ao salvar cliente.');
      }

      setMensagem(editando
        ? 'Cliente atualizado com sucesso!'
        : 'Cliente cadastrado com sucesso!');
      limparFormulario();
      setModalFormularioAberto(false);

      try {
        await carregarClientes();
      } catch (error) {
        setErro(error.message);
      }
    } catch (error) {
      setErro(error.message || 'Erro ao conectar com o servidor.');
    } finally {
      setCarregando(false);
    }
  }

  function editarCliente(cliente) {
    setEditandoId(cliente.id_cliente);
    setNome(cliente.nome);
    setCpfCnpj(formatarCpfCnpj(cliente.cpf_cnpj));
    setTelefone(formatarTelefone(cliente.telefone));
    setEmail(normalizarEmail(cliente.email));
    setEndereco(cliente.endereco || '');
    setMensagem('');
    setErro('');
    setModalFormularioAberto(true);
  }

  async function excluirCliente(cliente) {
    if (!window.confirm(`Deseja excluir o cliente "${cliente.nome}"?`)) return;

    setMensagem('');
    setErro('');
    try {
      const resposta = await apiFetch(`${API}/${cliente.id_cliente}`, {
        method: 'DELETE'
      });
      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Erro ao excluir cliente.');
      }
      setClientes((atuais) => atuais.filter(
        (item) => item.id_cliente !== cliente.id_cliente
      ));
      setMensagem(dados.mensagem || 'Cliente excluído com sucesso!');
      if (editandoId === cliente.id_cliente) fecharFormulario();
    } catch (error) {
      setErro(error.message || 'Erro ao conectar com o servidor.');
    }
  }

  return (
    <main className="equipamentos-container clientes-container">
      <header className="equipamentos-cabecalho">
        <h1>Gerenciar clientes</h1>
        <p>Cadastre e consulte os clientes do EVENTPRO.</p>
      </header>

      <div className="equipamentos-acoes">
        <button type="button" onClick={abrirFormulario}>
          Cadastrar cliente
        </button>
      </div>

      {!modalFormularioAberto && <Mensagem mensagem={mensagem} erro={erro} />}

      <section className="equipamentos-lista clientes-lista">
        <div className="secao-cabecalho">
          <h2>Clientes cadastrados</h2>
          <p>Consulte, edite ou exclua clientes existentes.</p>
        </div>

        {carregandoLista ? (
          <p>Carregando clientes...</p>
        ) : erro && clientes.length === 0 ? null : clientes.length === 0 ? (
          <div className="lista-vazia">
            <p>Nenhum cliente cadastrado.</p>
          </div>
        ) : (
          <div className="tabela-responsiva">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>CPF/CNPJ</th>
                  <th>Telefone</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map((cliente) => (
                  <tr key={cliente.id_cliente}>
                    <td>{cliente.nome}</td>
                    <td>{formatarCpfCnpj(cliente.cpf_cnpj)}</td>
                    <td>{cliente.telefone || '-'}</td>
                    <td>
                      <div className="acoes-tabela">
                        <AcaoTabela
                          tipo="visualizar"
                          aoClicar={() => setClienteVisualizado(cliente)}
                        />
                        <AcaoTabela
                          tipo="editar"
                          aoClicar={() => editarCliente(cliente)}
                        />
                        <AcaoTabela
                          tipo="excluir"
                          aoClicar={() => excluirCliente(cliente)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalFormularioAberto && (
        <Modal
          titulo={editandoId === null ? 'Cadastrar cliente' : 'Editar cliente'}
          aoFechar={fecharFormulario}
        >
          <section className="equipamentos-formulario clientes-formulario">
            <div className="secao-cabecalho">
              <h2>{editandoId === null ? 'Cadastrar cliente' : 'Editar cliente'}</h2>
              <p>Informe os dados do cliente.</p>
            </div>

            <form onSubmit={cadastrarCliente}>
              <div className="campo">
                <label htmlFor="cliente-nome">Nome</label>
                <input
                  id="cliente-nome"
                  type="text"
                  value={nome}
                  onChange={(event) => setNome(event.target.value)}
                  required
                />
              </div>

              <div className="campo">
                <label htmlFor="cliente-cpf-cnpj">CPF/CNPJ</label>
                <input
                  id="cliente-cpf-cnpj"
                  type="text"
                  inputMode="numeric"
                  maxLength={18}
                  value={cpfCnpj}
                  onChange={(event) => setCpfCnpj(formatarCpfCnpj(event.target.value))}
                  required
                />
              </div>

              <div className="campo">
                <label htmlFor="cliente-telefone">Telefone</label>
                <input
                  id="cliente-telefone"
                  type="tel"
                  inputMode="tel"
                  maxLength={15}
                  value={telefone}
                  onChange={(event) => setTelefone(formatarTelefone(event.target.value))}
                />
              </div>

              <div className="campo">
                <label htmlFor="cliente-email">E-mail (opcional)</label>
                <input
                  id="cliente-email"
                  type="email"
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(normalizarEmail(event.target.value))}
                />
              </div>

              <div className="campo campo-endereco">
                <label htmlFor="cliente-endereco">Endereço (opcional)</label>
                <input
                  id="cliente-endereco"
                  type="text"
                  value={endereco}
                  onChange={(event) => setEndereco(event.target.value)}
                />
              </div>

              <div className="formulario-acoes">
                <button type="submit" disabled={carregando}>
                  {carregando
                    ? 'Salvando...'
                    : editandoId === null
                      ? 'Cadastrar cliente'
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

      {clienteVisualizado && (
        <DetalhesRegistro
          titulo="Detalhes do cliente"
          aoFechar={() => setClienteVisualizado(null)}
          campos={[
            ['Nome', clienteVisualizado.nome],
            ['CPF/CNPJ', clienteVisualizado.cpf_cnpj],
            ['Telefone', clienteVisualizado.telefone],
            ['E-mail', clienteVisualizado.email],
            ['Endereço', clienteVisualizado.endereco]
          ]}
        />
      )}
    </main>
  );
}

export default Clientes;
