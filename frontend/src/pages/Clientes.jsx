import { useEffect, useState } from 'react';
import AcaoTabela from '../components/AcaoTabela';
import DetalhesRegistro from '../components/DetalhesRegistro';
import { apiFetch } from '../utils/api';
import './Clientes.css';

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

  useEffect(() => {
    apiFetch('http://localhost:3000/api/clientes')
      .then((resposta) => {
        if (!resposta.ok) {
          throw new Error('Erro ao carregar clientes.');
        }
        return resposta.json();
      })
      .then((dados) => setClientes(dados))
      .catch(() => {
        setMensagem('Erro ao carregar clientes.');
      });
  }, []);

  const cadastrarCliente = async (e) => {
    e.preventDefault();
    setMensagem('');

    try {
      const resposta = await apiFetch(
        editandoId === null
          ? 'http://localhost:3000/api/clientes'
          : `http://localhost:3000/api/clientes/${editandoId}`,
        {
        method: editandoId === null ? 'POST' : 'PUT',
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
        setMensagem(dados.mensagem || 'Erro ao salvar cliente.');
        return;
      }

      setMensagem(editandoId === null
        ? 'Cliente cadastrado com sucesso!'
        : 'Cliente atualizado com sucesso!');
      setEditandoId(null);
      setNome('');
      setCpfCnpj('');
      setTelefone('');
      setEmail('');
      setEndereco('');

      const novaResposta = await apiFetch(
        'http://localhost:3000/api/clientes'
      );

      if (!novaResposta.ok) {
        throw new Error('Erro ao atualizar clientes.');
      }

      const novosClientes = await novaResposta.json();
      setClientes(novosClientes);

    } catch {
      setMensagem('Erro ao conectar com o servidor.');
    }
  };

  function editarCliente(cliente) {
    setEditandoId(cliente.id_cliente);
    setNome(cliente.nome);
    setCpfCnpj(cliente.cpf_cnpj);
    setTelefone(cliente.telefone || '');
    setEmail(cliente.email || '');
    setEndereco(cliente.endereco || '');
    setMensagem('');
  }

  async function excluirCliente(cliente) {
    if (!window.confirm(`Deseja excluir o cliente "${cliente.nome}"?`)) return;

    try {
      const resposta = await apiFetch(
        `http://localhost:3000/api/clientes/${cliente.id_cliente}`,
        { method: 'DELETE' }
      );
      const dados = await resposta.json();
      if (!resposta.ok) throw new Error(dados.mensagem || 'Erro ao excluir cliente.');
      setClientes((atuais) => atuais.filter(
        (item) => item.id_cliente !== cliente.id_cliente
      ));
      setMensagem(dados.mensagem || 'Cliente excluído com sucesso!');
      if (editandoId === cliente.id_cliente) {
        setEditandoId(null);
        setNome('');
        setCpfCnpj('');
        setTelefone('');
        setEmail('');
        setEndereco('');
      }
    } catch (error) {
      setMensagem(error.message);
    }
  }

  return (
    <div className="clientes-container">
      <h1>Gerenciar Clientes</h1>

      <form onSubmit={cadastrarCliente}>
        <input
          type="text"
          placeholder="Nome do cliente"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          required
        />

        <input
          type="email"
          placeholder="E-mail (opcional)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="text"
          placeholder="Endereço (opcional)"
          value={endereco}
          onChange={(e) => setEndereco(e.target.value)}
        />

        <input
          type="text"
          placeholder="CPF ou CNPJ"
          value={cpfCnpj}
          onChange={(e) => setCpfCnpj(e.target.value)}
          required
        />

        <input
          type="text"
          placeholder="Telefone"
          value={telefone}
          onChange={(e) => setTelefone(e.target.value)}
        />

        <button type="submit">
          {editandoId === null ? 'Cadastrar Cliente' : 'Salvar alterações'}
        </button>
        {editandoId !== null && (
          <button type="button" onClick={() => {
            setEditandoId(null);
            setNome('');
            setCpfCnpj('');
            setTelefone('');
            setEmail('');
            setEndereco('');
          }}>
            Cancelar edição
          </button>
        )}
      </form>

      {mensagem && (
        <p className="clientes-mensagem">
          {mensagem}
        </p>
      )}

      <h2>Clientes cadastrados</h2>

      <div className="clientes-tabela-wrapper">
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
                <td>{cliente.cpf_cnpj}</td>
                <td>{cliente.telefone || '-'}</td>
                <td>
                  <div className="acoes-tabela">
                    <AcaoTabela tipo="visualizar" aoClicar={() => setClienteVisualizado(cliente)} />
                    <AcaoTabela tipo="editar" aoClicar={() => editarCliente(cliente)} />
                    <AcaoTabela tipo="excluir" aoClicar={() => excluirCliente(cliente)} />
                  </div>
                </td>
              </tr>
            ))}

            {clientes.length === 0 && (
              <tr>
                <td colSpan="4">
                  Nenhum cliente cadastrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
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
    </div>
  );
}

export default Clientes;