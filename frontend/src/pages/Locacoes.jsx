import { useCallback, useEffect, useState } from 'react';
import './Equipamentos.css';

import RetiradaEquipamentoForm from '../components/RetiradaEquipamentoForm';
import RetiradasTabela from '../components/RetiradasTabela';
import Mensagem from '../components/Mensagem';
import Modal from '../components/Modal';
import { formatarDataBrasileira } from '../utils/datas';

const API = 'http://localhost:3000/api/equipamentos';
const API_MODELOS = 'http://localhost:3000/api/modelos';
const API_CLIENTES = 'http://localhost:3000/api/clientes';
const formatadorMoeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

function normalizarItensRetirada(itens) {
  if (Array.isArray(itens)) return itens;
  if (typeof itens === 'string') return JSON.parse(itens);
  return [];
}

function Locacoes({ aoExpirarSessao }) {
  const [equipamentos, setEquipamentos] = useState([]);
  const [modelos, setModelos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [retiradas, setRetiradas] = useState([]);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregandoRetirada, setCarregandoRetirada] = useState(false);
  const [modalAtivo, setModalAtivo] = useState('');
  const [retiradaSelecionada, setRetiradaSelecionada] = useState(null);
  const [equipamentoDevolucaoId, setEquipamentoDevolucaoId] = useState(null);
  const [observacaoDevolucao, setObservacaoDevolucao] = useState('');
  const [encaminharParaManutencao, setEncaminharParaManutencao] = useState(false);
  const [devolucaoTodosAberta, setDevolucaoTodosAberta] = useState(false);
  const [opcoesDevolucao, setOpcoesDevolucao] = useState({});
  const [carregandoDevolucao, setCarregandoDevolucao] = useState(false);

  const token = localStorage.getItem('token');

  const verificarSessao = useCallback((resposta) => {
    if (resposta.status === 401) {
      aoExpirarSessao();
      return true;
    }

    return false;
  }, [aoExpirarSessao]);

  const carregarEquipamentos = useCallback(async () => {
    const resposta = await fetch(API, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (verificarSessao(resposta)) return;

    const dados = await resposta.json();
    if (!resposta.ok) {
      throw new Error(dados.mensagem || 'Não foi possível atualizar os equipamentos.');
    }
    setEquipamentos(Array.isArray(dados) ? dados : []);
  }, [token, verificarSessao]);

  const carregarRetiradas = useCallback(async () => {
    const resposta = await fetch(`${API}/retiradas`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (verificarSessao(resposta)) return;

    const dados = await resposta.json();
    if (!resposta.ok) {
      throw new Error(dados.mensagem || 'Não foi possível atualizar as locações.');
    }
    const locacoesAtualizadas = Array.isArray(dados) ? dados : [];
    setRetiradas(locacoesAtualizadas);
    return locacoesAtualizadas;
  }, [token, verificarSessao]);

  async function atualizarLocacaoSelecionada(idLocacao) {
    const [locacoesAtualizadas] = await Promise.all([
      carregarRetiradas(),
      carregarEquipamentos()
    ]);
    if (!Array.isArray(locacoesAtualizadas)) return;

    const locacaoAtualizada = locacoesAtualizadas.find(
      (locacao) => Number(locacao.id_locacao) === Number(idLocacao)
    );
    if (locacaoAtualizada) setRetiradaSelecionada(locacaoAtualizada);
  }

  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      try {
        if (!token) {
          aoExpirarSessao();
          return;
        }

        const [respostaEquipamentos, respostaModelos, respostaClientes, respostaLocacoes] =
          await Promise.all([
            fetch(API, { headers: { Authorization: `Bearer ${token}` } }),
            fetch(API_MODELOS, { headers: { Authorization: `Bearer ${token}` } }),
            fetch(API_CLIENTES, { headers: { Authorization: `Bearer ${token}` } }),
            fetch(`${API}/retiradas`, { headers: { Authorization: `Bearer ${token}` } })
          ]);

        if (
          verificarSessao(respostaEquipamentos) ||
          verificarSessao(respostaModelos) ||
          verificarSessao(respostaClientes) ||
          verificarSessao(respostaLocacoes)
        ) {
          return;
        }

        const [dadosEquipamentos, dadosModelos, dadosClientes, dadosLocacoes] =
          await Promise.all([
            respostaEquipamentos.json(),
            respostaModelos.json(),
            respostaClientes.json(),
            respostaLocacoes.json()
          ]);

        const respostas = [
          [respostaEquipamentos, dadosEquipamentos, 'Não foi possível carregar os equipamentos.'],
          [respostaModelos, dadosModelos, 'Não foi possível carregar os modelos.'],
          [respostaClientes, dadosClientes, 'Não foi possível carregar os clientes.'],
          [respostaLocacoes, dadosLocacoes, 'Não foi possível carregar as locações.']
        ];
        const respostaComErro = respostas.find(([resposta]) => !resposta.ok);
        if (respostaComErro) {
          const [, dados, mensagemPadrao] = respostaComErro;
          throw new Error(dados.mensagem || mensagemPadrao);
        }

        if (ativo) {
          setEquipamentos(Array.isArray(dadosEquipamentos) ? dadosEquipamentos : []);
          setModelos(Array.isArray(dadosModelos) ? dadosModelos : []);
          setClientes(Array.isArray(dadosClientes) ? dadosClientes : []);
          setRetiradas(Array.isArray(dadosLocacoes) ? dadosLocacoes : []);
          setErro('');
        }
      } catch (error) {
        if (ativo) setErro(error.message);
      }
    }

    carregarDados();
    return () => {
      ativo = false;
    };
  }, [token, aoExpirarSessao, verificarSessao]);

  async function registrarRetirada(payload, idLocacao = null) {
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
        throw new Error(dados.mensagem || 'Não foi possível salvar a locação.');
      }

      setMensagem(dados.mensagem || (
        idLocacao
          ? 'Locação atualizada com sucesso!'
          : 'Locação registrada com sucesso!'
      ));
      try {
        await Promise.all([carregarEquipamentos(), carregarRetiradas()]);
      } catch (error) {
        setErro(error.message);
      }
      setRetiradaSelecionada(null);
      setModalAtivo('');
      return true;
    } catch (error) {
      setErro(error.message);
      return false;
    } finally {
      setCarregandoRetirada(false);
    }
  }

  async function cancelarLocacao(locacao) {
    if (!window.confirm(
      `Deseja cancelar a locação #${locacao.id_locacao}? O estoque será estornado.`
    )) return;

    setMensagem('');
    setErro('');
    try {
      const resposta = await fetch(`${API}/retiradas/${locacao.id_locacao}/cancelar`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (verificarSessao(resposta)) return;

      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível cancelar a locação.');
      }
      setMensagem(dados.mensagem || 'Locação cancelada com sucesso!');
      await Promise.all([carregarEquipamentos(), carregarRetiradas()]);
    } catch (error) {
      setErro(error.message);
    }
  }

  function alternarFormularioDevolucao(idEquipamento) {
    const id = String(idEquipamento);
    if (equipamentoDevolucaoId === id) {
      setEquipamentoDevolucaoId(null);
      setObservacaoDevolucao('');
      setEncaminharParaManutencao(false);
      return;
    }

    setDevolucaoTodosAberta(false);
    setEquipamentoDevolucaoId(id);
    setObservacaoDevolucao('');
    setEncaminharParaManutencao(false);
    setErro('');
  }

  async function registrarDevolucao(event, item) {
    event.preventDefault();
    if (!retiradaSelecionada) return;

    setMensagem('');
    setErro('');
    setCarregandoDevolucao(true);
    try {
      const resposta = await fetch(
        `${API}/retiradas/${retiradaSelecionada.id_locacao}/equipamentos/${item.id_equipamento}/devolver`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            observacao: observacaoDevolucao,
            encaminhar_para_manutencao: encaminharParaManutencao
          })
        }
      );
      if (verificarSessao(resposta)) return;

      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível registrar a devolução.');
      }

      setMensagem(dados.mensagem || 'Devolução registrada com sucesso.');
      setEquipamentoDevolucaoId(null);
      setObservacaoDevolucao('');
      setEncaminharParaManutencao(false);
      try {
        await atualizarLocacaoSelecionada(retiradaSelecionada.id_locacao);
      } catch (error) {
        setErro(error.message);
      }
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregandoDevolucao(false);
    }
  }

  function alternarDevolucaoTodos(itensPendentes) {
    if (devolucaoTodosAberta) {
      setDevolucaoTodosAberta(false);
      setOpcoesDevolucao({});
      return;
    }

    setEquipamentoDevolucaoId(null);
    setObservacaoDevolucao('');
    setEncaminharParaManutencao(false);
    setOpcoesDevolucao(Object.fromEntries(
      itensPendentes.map((item) => [
        String(item.id_equipamento),
        { observacao: '', encaminhar_para_manutencao: false }
      ])
    ));
    setErro('');
    setDevolucaoTodosAberta(true);
  }

  function atualizarOpcaoDevolucao(idEquipamento, campo, valor) {
    const id = String(idEquipamento);
    setOpcoesDevolucao((opcoesAtuais) => ({
      ...opcoesAtuais,
      [id]: {
        ...opcoesAtuais[id],
        [campo]: valor
      }
    }));
  }

  async function registrarDevolucaoTodos(event, itensPendentes) {
    event.preventDefault();
    if (!retiradaSelecionada || itensPendentes.length === 0) return;

    setMensagem('');
    setErro('');
    setCarregandoDevolucao(true);
    try {
      const itens = itensPendentes.map((item) => {
        const opcoes = opcoesDevolucao[String(item.id_equipamento)] || {};
        return {
          id_equipamento: item.id_equipamento,
          observacao: opcoes.observacao || '',
          encaminhar_para_manutencao: Boolean(opcoes.encaminhar_para_manutencao)
        };
      });
      const resposta = await fetch(
        `${API}/retiradas/${retiradaSelecionada.id_locacao}/devolver-todos`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ itens })
        }
      );
      if (verificarSessao(resposta)) return;

      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível registrar as devoluções.');
      }

      setMensagem(dados.mensagem || 'Devoluções registradas com sucesso.');
      setDevolucaoTodosAberta(false);
      setOpcoesDevolucao({});
      try {
        await atualizarLocacaoSelecionada(retiradaSelecionada.id_locacao);
      } catch (error) {
        setErro(error.message);
      }
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregandoDevolucao(false);
    }
  }

  const precoPorModelo = new Map(
    modelos.map((modelo) => [Number(modelo.id_modelo), modelo.preco])
  );
  const equipamentosComPreco = equipamentos.map((equipamento) => ({
    ...equipamento,
    preco_modelo: equipamento.preco_modelo ??
      precoPorModelo.get(Number(equipamento.id_modelo))
  }));
  const itensRetiradaSelecionada = retiradaSelecionada
    ? normalizarItensRetirada(retiradaSelecionada.itens)
    : [];
  const itensPendentes = itensRetiradaSelecionada.filter((item) => !item.data_devolucao);

  return (
    <main className="equipamentos-container">
      <header className="equipamentos-cabecalho">
        <h1>Gerenciar locações</h1>
        <p>Registre retiradas, consulte os detalhes e acompanhe as devoluções previstas.</p>
      </header>

      {!modalAtivo && <Mensagem mensagem={mensagem} erro={erro} />}

      <div className="equipamentos-acoes">
        <button type="button" onClick={() => setModalAtivo('nova-locacao')}>
          Registrar locação
        </button>
      </div>

      <RetiradasTabela
        retiradas={retiradas}
        aoVisualizar={(locacao) => {
          setRetiradaSelecionada(locacao);
          setEquipamentoDevolucaoId(null);
          setDevolucaoTodosAberta(false);
          setOpcoesDevolucao({});
          setModalAtivo('detalhes');
        }}
        aoEditar={(locacao) => {
          setRetiradaSelecionada(locacao);
          setModalAtivo('editar-locacao');
        }}
        aoCancelar={cancelarLocacao}
      />

      {modalAtivo && (
        <Modal
          titulo={modalAtivo === 'detalhes'
            ? `Detalhes da locação #${retiradaSelecionada?.id_locacao}`
            : modalAtivo === 'editar-locacao'
              ? 'Editar locação'
              : 'Registrar locação'}
          aoFechar={() => {
            setModalAtivo('');
            setRetiradaSelecionada(null);
            setEquipamentoDevolucaoId(null);
            setObservacaoDevolucao('');
            setEncaminharParaManutencao(false);
            setDevolucaoTodosAberta(false);
            setOpcoesDevolucao({});
          }}
        >
          <Mensagem mensagem={mensagem} erro={erro} />
          {(modalAtivo === 'nova-locacao' || modalAtivo === 'editar-locacao') && (
            <RetiradaEquipamentoForm
              clientes={clientes}
              equipamentos={equipamentosComPreco}
              modelos={modelos}
              registrarRetirada={registrarRetirada}
              carregando={carregandoRetirada}
              retirada={modalAtivo === 'editar-locacao' ? retiradaSelecionada : null}
            />
          )}
          {modalAtivo === 'detalhes' && retiradaSelecionada && (
            <section className="detalhes-registro">
              <h2>Detalhes da locação #{retiradaSelecionada.id_locacao}</h2>
              <dl>
                <div className="detalhe-registro-campo">
                  <dt>Cliente</dt>
                  <dd>{retiradaSelecionada.cliente}</dd>
                </div>
                <div className="detalhe-registro-campo">
                  <dt>Responsável</dt>
                  <dd>{retiradaSelecionada.responsavel}</dd>
                </div>
                <div className="detalhe-registro-campo">
                  <dt>Data da retirada</dt>
                  <dd>{formatarDataBrasileira(retiradaSelecionada.data_retirada)}</dd>
                </div>
                <div className="detalhe-registro-campo">
                  <dt>Devolução prevista</dt>
                  <dd>{formatarDataBrasileira(retiradaSelecionada.data_prevista_devolucao)}</dd>
                </div>
                <div className="detalhe-registro-campo">
                  <dt>Situação</dt>
                  <dd>{retiradaSelecionada.situacao}</dd>
                </div>
              </dl>
              <div className="detalhes-itens-locacao">
                <h3>Equipamentos da locação</h3>
                {retiradaSelecionada.situacao === 'Ativa' && itensPendentes.length > 0 && (
                  <>
                    <button
                      className="botao-devolucao"
                      type="button"
                      onClick={() => alternarDevolucaoTodos(itensPendentes)}
                      disabled={carregandoDevolucao}
                    >
                      {devolucaoTodosAberta
                        ? 'Cancelar devolução em lote'
                        : 'Devolver todos os itens pendentes'}
                    </button>
                    {devolucaoTodosAberta && (
                      <form
                        className="devolucao-lote-formulario"
                        onSubmit={(event) => registrarDevolucaoTodos(event, itensPendentes)}
                      >
                        <p>
                          Configure a observação e o encaminhamento à manutenção para cada item.
                        </p>
                        {itensPendentes.map((item) => {
                          const opcoes = opcoesDevolucao[String(item.id_equipamento)] || {};
                          const idObservacao = `observacao-lote-${item.id_equipamento}`;
                          return (
                            <fieldset
                              className="devolucao-lote-item"
                              key={item.id_equipamento}
                            >
                              <legend>{item.nome} — Série: {item.numero_serie}</legend>
                              <label className="devolucao-manutencao">
                                <input
                                  type="checkbox"
                                  checked={Boolean(opcoes.encaminhar_para_manutencao)}
                                  onChange={(event) => atualizarOpcaoDevolucao(
                                    item.id_equipamento,
                                    'encaminhar_para_manutencao',
                                    event.target.checked
                                  )}
                                />
                                Encaminhar para manutenção — conta separada de{' '}
                                {formatadorMoeda.format(Number(item.taxa_manutencao || 0))}
                              </label>
                              <label htmlFor={idObservacao}>Observação (opcional)</label>
                              <textarea
                                id={idObservacao}
                                value={opcoes.observacao || ''}
                                onChange={(event) => atualizarOpcaoDevolucao(
                                  item.id_equipamento,
                                  'observacao',
                                  event.target.value
                                )}
                                maxLength={2000}
                                rows="3"
                              />
                            </fieldset>
                          );
                        })}
                        <p>
                          As manutenções selecionadas serão cobradas separadamente da locação.
                        </p>
                        <div className="devolucao-lote-acoes">
                          <button type="submit" disabled={carregandoDevolucao}>
                            {carregandoDevolucao ? 'Registrando...' : 'Confirmar todas as devoluções'}
                          </button>
                          <button
                            className="botao-secundario"
                            type="button"
                            onClick={() => alternarDevolucaoTodos(itensPendentes)}
                            disabled={carregandoDevolucao}
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    )}
                  </>
                )}
                {itensRetiradaSelecionada.length > 0 ? (
                  <ul>
                    {itensRetiradaSelecionada.map((item) => (
                      <li key={item.id_equipamento}>
                        <div className="detalhes-item-locacao">
                          <strong>{item.nome}</strong>
                          <span>Série: {item.numero_serie}</span>
                          {item.data_devolucao ? (
                            <>
                              <span>
                                Devolvido em {formatarDataBrasileira(item.data_devolucao)}
                              </span>
                              <span>
                                Situação na devolução: {item.situacao_devolucao}
                              </span>
                              {item.observacao_devolucao && (
                                <span>
                                  Observação: {item.observacao_devolucao}
                                </span>
                              )}
                            </>
                          ) : retiradaSelecionada.situacao === 'Cancelada' ? (
                            <span>Retirada estornada</span>
                          ) : (
                            <span>Aguardando devolução</span>
                          )}
                        </div>
                        {retiradaSelecionada.situacao === 'Ativa' &&
                          !item.data_devolucao && (
                            <div className="devolucao-item-acoes">
                              <button
                                className="botao-devolucao"
                                type="button"
                                onClick={() => alternarFormularioDevolucao(item.id_equipamento)}
                              >
                                {equipamentoDevolucaoId === String(item.id_equipamento)
                                  ? 'Fechar devolução'
                                  : 'Registrar devolução'}
                              </button>
                              {equipamentoDevolucaoId === String(item.id_equipamento) && (
                                <form
                                  className="devolucao-formulario"
                                  onSubmit={(event) => registrarDevolucao(event, item)}
                                >
                                  <label className="devolucao-manutencao">
                                    <input
                                      type="checkbox"
                                      checked={encaminharParaManutencao}
                                      onChange={(event) => setEncaminharParaManutencao(
                                        event.target.checked
                                      )}
                                    />
                                    Encaminhar para manutenção — conta separada de{' '}
                                    {formatadorMoeda.format(Number(item.taxa_manutencao || 0))}
                                  </label>
                                  <label htmlFor={`observacao-devolucao-${item.id_equipamento}`}>
                                    Observação (opcional)
                                  </label>
                                  <textarea
                                    id={`observacao-devolucao-${item.id_equipamento}`}
                                    value={observacaoDevolucao}
                                    onChange={(event) => setObservacaoDevolucao(event.target.value)}
                                    maxLength={2000}
                                    rows="3"
                                  />
                                  <button type="submit" disabled={carregandoDevolucao}>
                                    {carregandoDevolucao
                                      ? 'Registrando...'
                                      : 'Confirmar devolução'}
                                  </button>
                                </form>
                              )}
                            </div>
                          )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Nenhum equipamento registrado nesta locação.</p>
                )}
              </div>
            </section>
          )}
        </Modal>
      )}
    </main>
  );
}

export default Locacoes;
