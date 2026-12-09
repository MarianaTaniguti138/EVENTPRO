import { useCallback, useEffect, useState } from 'react';
import Mensagem from '../components/Mensagem';
import Modal from '../components/Modal';
import { apiFetch } from '../utils/api';
import { formatarDataBrasileira } from '../utils/datas';
import './Equipamentos.css';
import './ContasPagar.css';

const API = 'http://localhost:3000/api/contas-pagar';
const formatadorMoeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});
const formasPagamento = ['Dinheiro', 'Pix', 'Cartão', 'Transferência', 'Boleto'];

function dataAtualLocal() {
  const hoje = new Date();
  return [
    hoje.getFullYear(),
    String(hoje.getMonth() + 1).padStart(2, '0'),
    String(hoje.getDate()).padStart(2, '0')
  ].join('-');
}

function centavos(valor) {
  const numero = Number(valor);
  return Number.isFinite(numero) ? Math.round(numero * 100) : 0;
}

function valorPago(parcela) {
  return parcela.pagamentos.reduce(
    (total, pagamento) => total + centavos(pagamento.valor_pago),
    0
  );
}

function referenciaConta(conta) {
  if (conta.origem === 'Locação') {
    return `Locação #${conta.id_locacao}`;
  }
  const equipamento = [
    conta.manutencao_modelo,
    conta.manutencao_numero_serie
  ].filter(Boolean).join(' ');
  const locacao = conta.manutencao_id_locacao
    ? ` (Locação #${conta.manutencao_id_locacao})`
    : '';
  return `Manutenção #${conta.id_manutencao}${equipamento ? ` — ${equipamento}` : ''}${locacao}`;
}

function normalizarBusca(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim();
}

function ContasPagar({ aoExpirarSessao }) {
  const [contas, setContas] = useState([]);
  const [busca, setBusca] = useState('');
  const [parcelamentoSelecionado, setParcelamentoSelecionado] = useState(null);
  const [quantidadeParcelas, setQuantidadeParcelas] = useState('1');
  const [primeiroVencimento, setPrimeiroVencimento] = useState(dataAtualLocal());
  const [pagamentoSelecionado, setPagamentoSelecionado] = useState(null);
  const [valorPagamento, setValorPagamento] = useState('');
  const [dataPagamento, setDataPagamento] = useState(dataAtualLocal());
  const [formaPagamento, setFormaPagamento] = useState('Pix');
  const [contaExpandida, setContaExpandida] = useState(null);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [carregandoDados, setCarregandoDados] = useState(true);

  const termoBusca = normalizarBusca(busca);
  const contasFiltradas = termoBusca
    ? contas.filter((conta) => (
      normalizarBusca(conta.cliente).includes(termoBusca) ||
      normalizarBusca(referenciaConta(conta)).includes(termoBusca)
    ))
    : contas;

  const carregarContas = useCallback(async () => {
    setCarregandoDados(true);
    try {
      const resposta = await apiFetch(API);
      if (resposta.status === 401) {
        aoExpirarSessao();
        return;
      }
      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível carregar as contas.');
      }
      if (!Array.isArray(dados)) {
        throw new Error('O servidor retornou uma lista inválida de contas.');
      }
      setContas(dados);
      setErro('');
    } finally {
      setCarregandoDados(false);
    }
  }, [aoExpirarSessao]);

  useEffect(() => {
    let ativo = true;
    async function inicializar() {
      try {
        await carregarContas();
      } catch (error) {
        if (ativo) setErro(error.message);
      }
    }
    inicializar();
    return () => {
      ativo = false;
    };
  }, [carregarContas]);

  function abrirParcelamento(conta) {
    setParcelamentoSelecionado(conta);
    setQuantidadeParcelas(String(Math.max(conta.parcelas.length, 1)));
    setPrimeiroVencimento(
      conta.parcelas[0]?.data_vencimento || dataAtualLocal()
    );
    setErro('');
  }

  async function programarParcelas(event) {
    event.preventDefault();
    if (!parcelamentoSelecionado) return;
    setMensagem('');
    setErro('');
    setCarregando(true);
    try {
      const resposta = await apiFetch(`${API}/${parcelamentoSelecionado.id_conta}/parcelas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quantidade_parcelas: Number(quantidadeParcelas),
          primeiro_vencimento: primeiroVencimento
        })
      });
      if (resposta.status === 401) {
        aoExpirarSessao();
        return;
      }
      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível configurar o parcelamento.');
      }
      setMensagem(dados.mensagem);
      setParcelamentoSelecionado(null);
      await carregarContas();
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

  function abrirPagamento(conta, parcela) {
    setPagamentoSelecionado({ conta, parcela });
    setValorPagamento(((centavos(parcela.valor) - valorPago(parcela)) / 100).toFixed(2));
    setDataPagamento(dataAtualLocal());
    setFormaPagamento('Pix');
    setErro('');
  }

  async function registrarPagamento(event) {
    event.preventDefault();
    if (!pagamentoSelecionado) return;
    setMensagem('');
    setErro('');
    setCarregando(true);
    try {
      const { conta, parcela } = pagamentoSelecionado;
      const resposta = await apiFetch(
        `${API}/${conta.id_conta}/parcelas/${parcela.id_parcela}/pagamentos`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            valor_pago: valorPagamento,
            data_pagamento: dataPagamento,
            forma_pagamento: formaPagamento
          })
        }
      );
      if (resposta.status === 401) {
        aoExpirarSessao();
        return;
      }
      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível registrar o pagamento.');
      }
      setMensagem(dados.mensagem);
      setPagamentoSelecionado(null);
      await carregarContas();
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="equipamentos-container contas-pagar-container">
      <header className="equipamentos-cabecalho">
        <h1>Contas a pagar</h1>
        <p>
          As contas são geradas pelas locações e manutenções. Aqui você pode
          configurar parcelas e registrar pagamentos.
        </p>
      </header>

      {!parcelamentoSelecionado && !pagamentoSelecionado && (
        <Mensagem mensagem={mensagem} erro={erro} />
      )}

      <section className="equipamentos-lista">
        <div className="secao-cabecalho">
          <h2>Pagamentos</h2>
          <p>Locações e manutenções possuem contas e pagamentos separados.</p>
        </div>
        {contas.length > 0 && (
          <div className="conta-pesquisa">
            <label htmlFor="pesquisa-contas">Pesquisar por cliente ou referência</label>
            <input
              id="pesquisa-contas"
              type="search"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              placeholder="Digite o nome do cliente ou a referência"
            />
          </div>
        )}
        {carregandoDados ? (
          <p>Carregando contas...</p>
        ) : erro && contas.length === 0 ? null : contas.length === 0 ? (
          <div className="lista-vazia">
            <p>Não há contas pendentes. Elas serão geradas ao registrar uma locação ou manutenção.</p>
          </div>
        ) : (
          <div className="tabela-responsiva">
            <table>
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Cliente</th>
                  <th>Referência</th>
                  <th>Valor</th>
                  <th>Situação</th>
                  <th>Parcelas pagas</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {contasFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="conta-sem-resultados">
                      Nenhuma conta corresponde à pesquisa.
                    </td>
                  </tr>
                ) : (
                  contasFiltradas.map((conta) => (
                    <LinhaConta
                      key={conta.id_conta}
                      conta={conta}
                      expandida={contaExpandida === conta.id_conta}
                      alternar={() => setContaExpandida(
                        contaExpandida === conta.id_conta ? null : conta.id_conta
                      )}
                      abrirParcelamento={abrirParcelamento}
                      abrirPagamento={abrirPagamento}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {parcelamentoSelecionado && (
        <Modal titulo="Parcelar pagamento" aoFechar={() => {
          setParcelamentoSelecionado(null);
          setErro('');
        }}>
          <section className="equipamentos-formulario">
            <div className="secao-cabecalho">
              <h2>Parcelar pagamento</h2>
              <p>
                {parcelamentoSelecionado.origem} —{' '}
                {formatadorMoeda.format(Number(parcelamentoSelecionado.valor_total))}
              </p>
            </div>
            <form onSubmit={programarParcelas}>
              <div className="campo">
                <label htmlFor="quantidade-parcelas">Quantidade de parcelas</label>
                <input
                  id="quantidade-parcelas"
                  type="number"
                  min="1"
                  max="60"
                  step="1"
                  value={quantidadeParcelas}
                  onChange={(event) => setQuantidadeParcelas(event.target.value)}
                  required
                />
              </div>
              <div className="campo">
                <label htmlFor="primeiro-vencimento">Primeiro vencimento</label>
                <input
                  id="primeiro-vencimento"
                  type="date"
                  value={primeiroVencimento}
                  onChange={(event) => setPrimeiroVencimento(event.target.value)}
                  required
                />
              </div>
              <div className="formulario-acoes">
                <button type="submit" disabled={carregando}>
                  {carregando ? 'Salvando...' : 'Confirmar parcelas'}
                </button>
                <button
                  type="button"
                  className="botao-secundario"
                  onClick={() => setParcelamentoSelecionado(null)}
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

      {pagamentoSelecionado && (
        <Modal titulo="Registrar pagamento" aoFechar={() => {
          setPagamentoSelecionado(null);
          setErro('');
        }}>
          <section className="equipamentos-formulario">
            <div className="secao-cabecalho">
              <h2>Registrar pagamento</h2>
              <p>
                {pagamentoSelecionado.conta.origem} — parcela{' '}
                {pagamentoSelecionado.parcela.numero_parcela} da conta #
                {pagamentoSelecionado.conta.id_conta}.
              </p>
            </div>
            <form onSubmit={registrarPagamento}>
              <div className="campo">
                <label htmlFor="pagamento-valor">Valor pago (R$)</label>
                <input
                  id="pagamento-valor"
                  type="number"
                  min="0.01"
                  max={(
                    centavos(pagamentoSelecionado.parcela.valor) -
                    valorPago(pagamentoSelecionado.parcela)
                  ) / 100}
                  step="0.01"
                  value={valorPagamento}
                  onChange={(event) => setValorPagamento(event.target.value)}
                  required
                />
              </div>
              <div className="campo">
                <label htmlFor="pagamento-data">Data do pagamento</label>
                <input
                  id="pagamento-data"
                  type="date"
                  value={dataPagamento}
                  onChange={(event) => setDataPagamento(event.target.value)}
                  required
                />
              </div>
              <div className="campo">
                <label htmlFor="pagamento-forma">Forma de pagamento</label>
                <select
                  id="pagamento-forma"
                  value={formaPagamento}
                  onChange={(event) => setFormaPagamento(event.target.value)}
                  required
                >
                  {formasPagamento.map((forma) => (
                    <option key={forma} value={forma}>{forma}</option>
                  ))}
                </select>
              </div>
              <div className="formulario-acoes">
                <button type="submit" disabled={carregando}>
                  {carregando ? 'Registrando...' : 'Registrar pagamento'}
                </button>
                <button
                  type="button"
                  className="botao-secundario"
                  onClick={() => setPagamentoSelecionado(null)}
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
    </main>
  );
}

function LinhaConta({ conta, expandida, alternar, abrirParcelamento, abrirPagamento }) {
  const parcelasPagas = conta.parcelas.filter(
    (parcela) => parcela.situacao === 'Paga'
  ).length;
  const totalPagamentos = conta.parcelas.reduce(
    (total, parcela) => total + parcela.pagamentos.length,
    0
  );
  const referencia = referenciaConta(conta);
  const podePagar = !['Paga', 'Cancelada'].includes(conta.situacao);

  return (
    <>
      <tr>
        <td>{conta.origem}</td>
        <td>{conta.cliente || '—'}</td>
        <td>{referencia}</td>
        <td>{formatadorMoeda.format(Number(conta.valor_total))}</td>
        <td>
          <span className={`conta-situacao conta-situacao-${conta.situacao.toLowerCase()}`}>
            {conta.situacao}
          </span>
        </td>
        <td>{parcelasPagas}/{conta.parcelas.length}</td>
        <td className="conta-acoes">
          {podePagar && totalPagamentos === 0 && (
            <button
              type="button"
              className="botao-adicionar-item"
              onClick={() => abrirParcelamento(conta)}
            >
              Parcelar
            </button>
          )}
          {conta.parcelas.length > 0 && (
            <button type="button" className="botao-adicionar-item" onClick={alternar}>
              {expandida ? 'Ocultar' : 'Ver parcelas'}
            </button>
          )}
        </td>
      </tr>
      {expandida && (
        <tr className="conta-detalhes-linha">
          <td colSpan="7">
            <div className="conta-parcelas">
              {conta.parcelas.map((parcela) => {
                const pago = valorPago(parcela);
                return (
                  <article className="conta-parcela" key={parcela.id_parcela}>
                    <div>
                      <strong>Parcela {parcela.numero_parcela}</strong>
                      <span>Vencimento: {formatarDataBrasileira(parcela.data_vencimento)}</span>
                      <span>Valor: {formatadorMoeda.format(Number(parcela.valor))}</span>
                      <span>Pago: {formatadorMoeda.format(pago / 100)}</span>
                      <span>Situação: {parcela.situacao}</span>
                    </div>
                    {podePagar && parcela.situacao !== 'Paga' && (
                      <button
                        type="button"
                        className="botao-adicionar-item"
                        onClick={() => abrirPagamento(conta, parcela)}
                      >
                        Registrar pagamento
                      </button>
                    )}
                    {parcela.pagamentos.length > 0 && (
                      <ul className="conta-historico-pagamentos">
                        {parcela.pagamentos.map((pagamento) => (
                          <li key={pagamento.id_pagamento}>
                            {formatarDataBrasileira(pagamento.data_pagamento)} —{' '}
                            {formatadorMoeda.format(Number(pagamento.valor_pago))} —{' '}
                            {pagamento.forma_pagamento}
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                );
              })}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export default ContasPagar;
