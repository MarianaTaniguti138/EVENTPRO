
import { useEffect, useState } from 'react';
import AcaoTabela from '../components/AcaoTabela';
import DetalhesRegistro from '../components/DetalhesRegistro';
import Mensagem from '../components/Mensagem';
import { apiFetch } from '../utils/api';
import { formatarCnpj, formatarTelefone, normalizarEmail } from '../utils/mascaras';
import './Fornecedores.css';
import './Equipamentos.css';

const API = 'http://localhost:3000/api/fornecedores';

function Fornecedores() {
  const [fornecedores, setFornecedores] = useState([]);
  const [nome, setNome] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [fornecedorVisualizado, setFornecedorVisualizado] = useState(null);

  // Carregar fornecedores
  useEffect(() => {
    let ativo = true;

    async function carregarFornecedores() {
      try {
        const resposta = await apiFetch(API);

        if (!resposta.ok) {
          throw new Error('Não foi possível carregar os fornecedores.');
        }

        const dados = await resposta.json();

        if (ativo) {
          setFornecedores(Array.isArray(dados) ? dados : []);
          setErro('');
        }
      } catch (error) {
        if (ativo) {
          setErro(error.message);
        }
      }
    }

    carregarFornecedores();

    return () => {
      ativo = false;
    };
  }, []);

  // Atualizar lista
  async function atualizarLista() {
    try {
      const resposta = await apiFetch(API);

      if (!resposta.ok) {
        throw new Error('Não foi possível atualizar os fornecedores.');
      }

      const dados = await resposta.json();
      setFornecedores(Array.isArray(dados) ? dados : []);
      setErro('');
    } catch (error) {
      setErro(error.message);
    }
  }

  // Limpar formulário
  function limparFormulario() {
    setNome('');
    setCnpj('');
    setTelefone('');
    setEmail('');
    setEditandoId(null);
  }

  // Cadastrar ou editar fornecedor
  async function salvarFornecedor(event) {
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
            nome: nome.trim(),
            cnpj: cnpj.trim(),
            telefone: telefone.trim(),
            email: email.trim()
          })
        }
      );

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem ||
          dados.message ||
          'Não foi possível salvar o fornecedor.'
        );
      }

      setMensagem(
        editando
          ? 'Fornecedor atualizado com sucesso!'
          : 'Fornecedor cadastrado com sucesso!'
      );

      limparFormulario();
      await atualizarLista();

    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

  // Carregar fornecedor para edição
  function editarFornecedor(fornecedor) {
    setEditandoId(fornecedor.id_fornecedor);
    setNome(fornecedor.nome);
    setCnpj(formatarCnpj(fornecedor.cnpj));
    setTelefone(formatarTelefone(fornecedor.telefone));
    setEmail(normalizarEmail(fornecedor.email));
    setMensagem('');
    setErro('');

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  async function excluirFornecedor(fornecedor) {
    if (!window.confirm(`Deseja excluir o fornecedor "${fornecedor.nome}"?`)) return;

    try {
      const resposta = await apiFetch(`${API}/${fornecedor.id_fornecedor}`, {
        method: 'DELETE'
      });
      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível excluir o fornecedor.');
      }

      setFornecedores((atuais) => atuais.filter(
        (item) => item.id_fornecedor !== fornecedor.id_fornecedor
      ));
      setMensagem(dados.mensagem || 'Fornecedor excluído com sucesso!');
      if (editandoId === fornecedor.id_fornecedor) limparFormulario();
    } catch (error) {
      setErro(error.message);
    }
  }

  return (
    <main className="equipamentos-container fornecedores-container">
      <header className="equipamentos-cabecalho">
        <h1>Gerenciar fornecedores</h1>
        <p>Cadastre e gerencie os fornecedores da EVENTPRO.</p>
      </header>

      <section className="equipamentos-formulario fornecedores-formulario">
        <div className="secao-cabecalho">
          <h2>{editandoId !== null ? 'Editar fornecedor' : 'Cadastrar fornecedor'}</h2>
          <p>Informe os dados do fornecedor.</p>
        </div>

        <form onSubmit={salvarFornecedor}>
          <div className="campo">
            <label htmlFor="nomeFornecedor">Nome</label>
            <input
              id="nomeFornecedor"
              type="text"
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              required
            />
          </div>

          <div className="campo">
            <label htmlFor="cnpjFornecedor">CNPJ</label>
            <input
              id="cnpjFornecedor"
              type="text"
              inputMode="numeric"
              maxLength={18}
              value={cnpj}
              onChange={(event) => setCnpj(formatarCnpj(event.target.value))}
              required
            />
          </div>

          <div className="campo">
            <label htmlFor="telefoneFornecedor">Telefone</label>
            <input
              id="telefoneFornecedor"
              type="tel"
              inputMode="tel"
              maxLength={15}
              value={telefone}
              onChange={(event) => setTelefone(formatarTelefone(event.target.value))}
            />
          </div>

          <div className="campo">
            <label htmlFor="emailFornecedor">E-mail</label>
            <input
              id="emailFornecedor"
              type="email"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(normalizarEmail(event.target.value))}
            />
          </div>

          <div className="formulario-acoes">
            <button type="submit" disabled={carregando}>
              {carregando
                ? 'Salvando...'
                : editandoId !== null
                  ? 'Salvar alterações'
                  : 'Cadastrar fornecedor'}
            </button>
            {editandoId !== null && (
              <button
                type="button"
                className="botao-secundario"
                onClick={limparFormulario}
                disabled={carregando}
              >
                Cancelar edição
              </button>
            )}
          </div>
        </form>
        <Mensagem mensagem={mensagem} erro={erro} />
      </section>

      <section className="fornecedores-lista">

        <h2>Fornecedores cadastrados</h2>

        {fornecedores.length === 0 ? (
          <p>Nenhum fornecedor encontrado.</p>
        ) : (

          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>CNPJ</th>
                <th>Telefone</th>
                <th>E-mail</th>
                <th>Ações</th>
              </tr>
            </thead>

            <tbody>
              {fornecedores.map((fornecedor) => (
                <tr key={fornecedor.id_fornecedor}>
                  <td>{fornecedor.nome}</td>
                  <td>{fornecedor.cnpj}</td>
                  <td>{fornecedor.telefone || '-'}</td>
                  <td>{fornecedor.email || '-'}</td>
                  <td>
                    <div className="acoes-tabela">
                      <AcaoTabela tipo="visualizar" aoClicar={() => setFornecedorVisualizado(fornecedor)} />
                      <AcaoTabela tipo="editar" aoClicar={() => editarFornecedor(fornecedor)} />
                      <AcaoTabela tipo="excluir" aoClicar={() => excluirFornecedor(fornecedor)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

        )}

      </section>

      {fornecedorVisualizado && (
        <DetalhesRegistro
          titulo="Detalhes do fornecedor"
          aoFechar={() => setFornecedorVisualizado(null)}
          campos={[
            ['Nome', fornecedorVisualizado.nome],
            ['CNPJ', fornecedorVisualizado.cnpj],
            ['Telefone', fornecedorVisualizado.telefone],
            ['E-mail', fornecedorVisualizado.email]
          ]}
        />
      )}

    </main>
  );
}

export default Fornecedores;
