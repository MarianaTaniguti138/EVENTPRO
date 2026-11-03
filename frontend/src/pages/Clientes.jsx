import { useEffect, useState } from 'react';
import './Clientes.css';

function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [nome, setNome] = useState('');
  const [cpfCnpj, setCpfCnpj] = useState('');
  const [telefone, setTelefone] = useState('');
  const [mensagem, setMensagem] = useState('');

  useEffect(() => {
    fetch('http://localhost:3000/api/clientes')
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
      const resposta = await fetch('http://localhost:3000/api/clientes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          nome,
          cpf_cnpj: cpfCnpj,
          telefone
        })
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        setMensagem(dados.mensagem || 'Erro ao cadastrar cliente.');
        return;
      }

      setMensagem('Cliente cadastrado com sucesso!');
      setNome('');
      setCpfCnpj('');
      setTelefone('');

      const novaResposta = await fetch(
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
          Cadastrar Cliente
        </button>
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
            </tr>
          </thead>

          <tbody>
            {clientes.map((cliente) => (
              <tr key={cliente.id_cliente}>
                <td>{cliente.nome}</td>
                <td>{cliente.cpf_cnpj}</td>
                <td>{cliente.telefone || '-'}</td>
              </tr>
            ))}

            {clientes.length === 0 && (
              <tr>
                <td colSpan="3">
                  Nenhum cliente cadastrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Clientes;