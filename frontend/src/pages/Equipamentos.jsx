
import { useCallback, useEffect, useState } from 'react';
import './Equipamentos.css';

import EquipamentoForm from '../components/EquipamentoForm';
import EquipamentosTabela from '../components/EquipamentosTabela';
import EntradaEquipamentoForm from '../components/EntradaEquipamentoForm';
import RetiradaEquipamentoForm from '../components/RetiradaEquipamentoForm';
import RetiradasTabela from '../components/RetiradasTabela';
import Mensagem from '../components/Mensagem';
import Modal from '../components/Modal';
import { formatarDataBrasileira } from '../utils/datas';

const API = 'http://localhost:3000/api/equipamentos';
const API_CATEGORIAS = 'http://localhost:3000/api/categorias';
const API_CLIENTES = 'http://localhost:3000/api/clientes';

function Equipamentos({ aoExpirarSessao }) {
  const [equipamentos, setEquipamentos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [retiradas, setRetiradas] = useState([]);

  const [nome, setNome] = useState('');
  const [idCategoria, setIdCategoria] = useState('');
  const [situacao, setSituacao] = useState('Disponível');
  const [nomeEntrada, setNomeEntrada] = useState('');
  const [idCategoriaEntrada, setIdCategoriaEntrada] = useState('');
  const [quantidadeEntrada, setQuantidadeEntrada] = useState('1');

  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [carregandoEntrada, setCarregandoEntrada] = useState(false);
  const [carregandoRetirada, setCarregandoRetirada] = useState(false);
  const [modalAtivo, setModalAtivo] = useState('');
  const [editandoEquipamentoId, setEditandoEquipamentoId] = useState(null);
  const [equipamentoVisualizado, setEquipamentoVisualizado] = useState(null);
  const [retiradaSelecionada, setRetiradaSelecionada] = useState(null);

  const token = localStorage.getItem('token');
  const usuario = JSON.parse(localStorage.getItem('usuario') || 'null');

  const podeCadastrar = usuario?.nivel_acesso === 'Administrador';
  const podeRegistrarEntrada = ['Administrador', 'Logística'].includes(
    usuario?.nivel_acesso
  );
  const podeRegistrarRetirada = ['Administrador', 'Atendimento'].includes(
    usuario?.nivel_acesso
  );

  // Encerrar a sessão quando o token expirar ou for inválido
  const verificarSessao = useCallback((resposta) => {
    if (resposta.status === 401) {
      aoExpirarSessao();
      return true;
    }

    return false;
  }, [aoExpirarSessao]);

  // Carregar categorias e equipamentos
  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      try {
        if (!token) {
          aoExpirarSessao();
          return;
        }

        const respostaEquipamentos = await fetch(API, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (verificarSessao(respostaEquipamentos)) return;

        const dadosEquipamentos = await respostaEquipamentos.json();

        if (!respostaEquipamentos.ok) {
          throw new Error(
            dadosEquipamentos.mensagem ||
            'Não foi possível carregar os equipamentos.'
          );
        }

        if (ativo) {
          setEquipamentos(
            Array.isArray(dadosEquipamentos) ? dadosEquipamentos : []
          );
        }

        if (podeCadastrar || podeRegistrarEntrada) {
          const respostaCategorias = await fetch(API_CATEGORIAS, {
            headers: {
              Authorization: `Bearer ${token}`
            }
          });

          if (verificarSessao(respostaCategorias)) return;

          const dadosCategorias = await respostaCategorias.json();

          if (!respostaCategorias.ok) {
            throw new Error(
              dadosCategorias.mensagem ||
              'Não foi possível carregar as categorias.'
            );
          }

          if (ativo) {
            setCategorias(
              Array.isArray(dadosCategorias) ? dadosCategorias : []
            );
          }
        }

        if (podeRegistrarRetirada) {
          const [respostaClientes, respostaRetiradas] = await Promise.all([
            fetch(API_CLIENTES, {
              headers: { Authorization: `Bearer ${token}` }
            }),
            fetch(`${API}/retiradas`, {
              headers: { Authorization: `Bearer ${token}` }
            })
          ]);

          if (verificarSessao(respostaClientes) || verificarSessao(respostaRetiradas)) {
            return;
          }

          const [dadosClientes, dadosRetiradas] = await Promise.all([
            respostaClientes.json(),
            respostaRetiradas.json()
          ]);

          if (!respostaClientes.ok) {
            throw new Error(
              dadosClientes.mensagem || 'Não foi possível carregar os clientes.'
            );
          }
          if (!respostaRetiradas.ok) {
            throw new Error(
              dadosRetiradas.mensagem || 'Não foi possível carregar as retiradas.'
            );
          }

          if (ativo) {
            setClientes(Array.isArray(dadosClientes) ? dadosClientes : []);
            setRetiradas(Array.isArray(dadosRetiradas) ? dadosRetiradas : []);
          }
        }

        if (ativo) {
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
  }, [
    token,
    podeCadastrar,
    podeRegistrarEntrada,
    podeRegistrarRetirada,
    aoExpirarSessao,
    verificarSessao
  ]);

  // Atualizar a lista de equipamentos
  async function carregarEquipamentos() {
    const resposta = await fetch(API, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (verificarSessao(resposta)) return;

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        dados.mensagem ||
        'Não foi possível atualizar os equipamentos.'
      );
    }

    setEquipamentos(Array.isArray(dados) ? dados : []);
  }

  // Limpar formulário
  function limparFormulario() {
    setNome('');
    setIdCategoria('');
    setSituacao('Disponível');
    setEditandoEquipamentoId(null);
  }

  function fecharModal() {
    if (modalAtivo === 'cadastro' || modalAtivo === 'editar-equipamento') {
      limparFormulario();
    } else if (modalAtivo === 'entrada') {
      setNomeEntrada('');
      setIdCategoriaEntrada('');
      setQuantidadeEntrada('1');
    }

    setEquipamentoVisualizado(null);
    setRetiradaSelecionada(null);
    setModalAtivo('');
  }

  async function carregarRetiradas() {
    const resposta = await fetch(`${API}/retiradas`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (verificarSessao(resposta)) return;

    const dados = await resposta.json();
    if (!resposta.ok) {
      throw new Error(
        dados.mensagem || 'Não foi possível atualizar as retiradas.'
      );
    }

    setRetiradas(Array.isArray(dados) ? dados : []);
  }

  // Cadastrar equipamento
  async function salvarEquipamento(event) {
    event.preventDefault();

    if (!podeCadastrar) {
      setErro('Seu perfil não tem permissão para cadastrar equipamentos.');
      return;
    }

    setMensagem('');
    setErro('');
    setCarregando(true);

    try {
      const editando = editandoEquipamentoId !== null;
      const resposta = await fetch(
        editando ? `${API}/${editandoEquipamentoId}` : API,
        {
        method: editando ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          nome: nome.trim(),
          situacao,
          id_categoria: Number(idCategoria)
        })
        }
      );

      if (verificarSessao(resposta)) return;

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem ||
          'Não foi possível cadastrar o equipamento.'
        );
      }

      setMensagem(editando
        ? 'Equipamento atualizado com sucesso!'
        : 'Equipamento cadastrado com sucesso!');

      limparFormulario();
      setModalAtivo('');
      await carregarEquipamentos();

    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

  function editarEquipamento(equipamento) {
    setEditandoEquipamentoId(equipamento.id_equipamento);
    setNome(equipamento.nome);
    setIdCategoria(String(equipamento.id_categoria));
    setSituacao(equipamento.situacao);
    setErro('');
    setModalAtivo('editar-equipamento');
  }

  async function excluirEquipamento(equipamento) {
    if (!window.confirm(`Deseja excluir o equipamento "${equipamento.nome}"?`)) return;
    setMensagem('');
    setErro('');
    try {
      const resposta = await fetch(`${API}/${equipamento.id_equipamento}`, {
        method: 'DELETE',
        headers: {         Authorization: `Bearer ${token}`
        }
      });
      if (verificarSessao(resposta)) return;
      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível excluir o equipamento.');
      }
      setMensagem(dados.mensagem || 'Equipamento excluído com sucesso!');
      await carregarEquipamentos();
    } catch (error) {
      setErro(error.message);
    }
  }

  async function registrarEntrada(event) {
    event.preventDefault();

    if (!podeRegistrarEntrada) {
      setErro('Seu perfil não tem permissão para registrar entradas.');
      return;
    }

    setMensagem('');
    setErro('');
    setCarregandoEntrada(true);

    try {
      const resposta = await fetch(`${API}/entradas`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          nome: nomeEntrada.trim(),
          id_categoria: Number(idCategoriaEntrada),
          quantidade: Number(quantidadeEntrada)
        })
      });

      if (verificarSessao(resposta)) return;

      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível registrar a entrada.'
        );
      }

      setMensagem(dados.mensagem || 'Entrada registrada com sucesso!');
      setNomeEntrada('');
      setIdCategoriaEntrada('');
      setQuantidadeEntrada('1');
      setModalAtivo('');
      await carregarEquipamentos();
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregandoEntrada(false);
    }
  }

  async function registrarRetirada(payload, idLocacao = null) {
    if (!podeRegistrarRetirada) {
      setErro('Seu perfil não tem permissão para registrar retiradas.');
      return false;
    }

    setMensagem('');
    setErro('');
    setCarregandoRetirada(true);

    try {
      const resposta = await fetch(
        idLocacao ? `${API}/retiradas/${idLocacao}` : `${API}/retiradas`,
        {
        method: idLocacao ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
        }
      );

      if (verificarSessao(resposta)) return false;

      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível registrar a retirada.'
        );
      }

      setMensagem(dados.mensagem || (
        idLocacao
          ? 'Retirada atualizada com sucesso!'
          : 'Retirada registrada com sucesso!'
      ));
      try {
        await Promise.all([carregarEquipamentos(), carregarRetiradas()]);
      } catch (error) {
        setErro(error.message);
      }
      setRetiradaSelecionada(null);
      setModalAtivo(idLocacao ? 'historico-retiradas' : '');
      return true;
    } catch (error) {
      setErro(error.message);
      return false;
    } finally {
      setCarregandoRetirada(false);
    }
  }

  async function cancelarRetirada(retirada) {
    if (!window.confirm(`Deseja cancelar a retirada #${retirada.id_locacao}? O estoque será estornado.`)) {
      return;
    }
    setMensagem('');
    setErro('');
    try {
      const resposta = await fetch(`${API}/retiradas/${retirada.id_locacao}/cancelar`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (verificarSessao(resposta)) return;
      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível cancelar a retirada.');
      }
      setMensagem(dados.mensagem || 'Retirada cancelada com sucesso!');
      await Promise.all([carregarEquipamentos(), carregarRetiradas()]);
    } catch (error) {
      setErro(error.message);
    }
  }

  return (
    <main className="equipamentos-container">
      <header className="equipamentos-cabecalho">
        <h1>Gerenciar equipamentos</h1>
        <p>
          {podeCadastrar
            ? 'Cadastre e consulte os equipamentos do EVENTPRO.'
            : 'Consulte os equipamentos cadastrados no EVENTPRO.'}
        </p>
      </header>

      {!modalAtivo && <Mensagem mensagem={mensagem} erro={erro} />}

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <div className="equipamentos-acoes">
          {podeCadastrar && (
            <button type="button" onClick={() => setModalAtivo('cadastro')}>
              Cadastrar equipamento
            </button>
          )}
          {podeRegistrarEntrada && (
            <button type="button" onClick={() => setModalAtivo('entrada')}>
              Registrar entrada
            </button>
          )}
          {podeRegistrarRetirada && (
            <button type="button" onClick={() => setModalAtivo('retirada')}>
              Registrar retirada
            </button>
          )}
        </div>
        <div className="equipamentos-acoes">
          {podeRegistrarRetirada && (
            <button
            type="button"
            onClick={() => setModalAtivo('historico-retiradas')}
            >
              Retiradas registradas
            </button>
          )}
        </div>
      </div>

      <EquipamentosTabela
        equipamentos={equipamentos}
        aoVisualizar={(equipamento) => {
          setEquipamentoVisualizado(equipamento);
          setModalAtivo('detalhe-equipamento');
        }}
        aoEditar={editarEquipamento}
        aoExcluir={excluirEquipamento}
        podeEditar={podeCadastrar}
      />

      {modalAtivo && (
        <Modal
          titulo={{
            cadastro: 'Cadastrar equipamento',
            entrada: 'Registrar entrada de equipamentos',
            retirada: 'Registrar retirada para locação',
            'historico-retiradas': 'Retiradas registradas',
            'editar-equipamento': 'Editar equipamento',
            'detalhe-equipamento': 'Detalhes do equipamento',
            'editar-retirada': 'Editar retirada',
            'detalhe-retirada': 'Detalhes da retirada'
          }[modalAtivo]}
          aoFechar={fecharModal}
        >
          <Mensagem mensagem={mensagem} erro={erro} />
          {modalAtivo === 'historico-retiradas' && (
            <RetiradasTabela
              retiradas={retiradas}
              aoVisualizar={(retirada) => {
                setRetiradaSelecionada(retirada);
                setModalAtivo('detalhe-retirada');
              }}
              aoEditar={(retirada) => {
                setRetiradaSelecionada(retirada);
                setModalAtivo('editar-retirada');
              }}
              aoCancelar={cancelarRetirada}
            />
          )}
          {(modalAtivo === 'cadastro' || modalAtivo === 'editar-equipamento') && (
            <EquipamentoForm
              categorias={categorias}
              nome={nome}
              setNome={setNome}
              idCategoria={idCategoria}
              setIdCategoria={setIdCategoria}
              situacao={situacao}
              setSituacao={setSituacao}
              salvarEquipamento={salvarEquipamento}
              limparFormulario={limparFormulario}
              carregando={carregando}
              editando={modalAtivo === 'editar-equipamento'}
            />
          )}
          {modalAtivo === 'entrada' && (
            <EntradaEquipamentoForm
              categorias={categorias}
              nome={nomeEntrada}
              setNome={setNomeEntrada}
              idCategoria={idCategoriaEntrada}
              setIdCategoria={setIdCategoriaEntrada}
              quantidade={quantidadeEntrada}
              setQuantidade={setQuantidadeEntrada}
              registrarEntrada={registrarEntrada}
              carregando={carregandoEntrada}
            />
          )}
          {modalAtivo === 'retirada' && (
            <RetiradaEquipamentoForm
              clientes={clientes}
              equipamentos={equipamentos}
              registrarRetirada={registrarRetirada}
              carregando={carregandoRetirada}
            />
          )}
          {modalAtivo === 'editar-retirada' && retiradaSelecionada && (
            <RetiradaEquipamentoForm
              clientes={clientes}
              equipamentos={equipamentos}
              registrarRetirada={registrarRetirada}
              carregando={carregandoRetirada}
              retirada={retiradaSelecionada}
            />
          )}
          {modalAtivo === 'detalhe-equipamento' && equipamentoVisualizado && (
            <section className="detalhes-registro">
              <h2>Detalhes do equipamento</h2>
              <dl>
                <div className="detalhe-registro-campo"><dt>Código</dt><dd>{equipamentoVisualizado.id_equipamento}</dd></div>
                <div className="detalhe-registro-campo"><dt>Descrição</dt><dd>{equipamentoVisualizado.nome}</dd></div>
                <div className="detalhe-registro-campo"><dt>Categoria</dt><dd>{equipamentoVisualizado.categoria}</dd></div>
                <div className="detalhe-registro-campo"><dt>Quantidade total</dt><dd>{equipamentoVisualizado.quantidade_total}</dd></div>
                <div className="detalhe-registro-campo"><dt>Disponíveis</dt><dd>{equipamentoVisualizado.quantidade_disponivel}</dd></div>
                <div className="detalhe-registro-campo"><dt>Situação</dt><dd>{equipamentoVisualizado.situacao}</dd></div>
              </dl>
            </section>
          )}
          {modalAtivo === 'detalhe-retirada' && retiradaSelecionada && (
            <section className="detalhes-registro">
              <h2>Detalhes da retirada #{retiradaSelecionada.id_locacao}</h2>
              <dl>
                <div className="detalhe-registro-campo"><dt>Cliente</dt><dd>{retiradaSelecionada.cliente}</dd></div>
                <div className="detalhe-registro-campo"><dt>Responsável</dt><dd>{retiradaSelecionada.responsavel}</dd></div>
                <div className="detalhe-registro-campo"><dt>Data da retirada</dt><dd>{formatarDataBrasileira(retiradaSelecionada.data_retirada)}</dd></div>
                <div className="detalhe-registro-campo"><dt>Devolução prevista</dt><dd>{formatarDataBrasileira(retiradaSelecionada.data_prevista_devolucao)}</dd></div>
                <div className="detalhe-registro-campo"><dt>Situação</dt><dd>{retiradaSelecionada.situacao}</dd></div>
                <div className="detalhe-registro-campo"><dt>Equipamentos</dt><dd>{retiradaSelecionada.equipamentos}</dd></div>
              </dl>
            </section>
          )}
        </Modal>
      )}
    </main>
  );
}

export default Equipamentos;
