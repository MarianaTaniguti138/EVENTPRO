import { useState } from 'react';
import {
  aplicarMascaraDataBrasileira,
  converterDataBrasileiraParaISO,
  formatarDataBrasileira
} from '../utils/datas';

const formatadorMoeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

const formatarMoedaEmCentavos = (centavos) =>
  formatadorMoeda.format(centavos / 100);

const formatarQuantidadeDisponivel = (quantidade) =>
  `${quantidade} ${quantidade === 1 ? 'disponível' : 'disponíveis'}`;

function dataAtualLocal() {
  const data = new Date();
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function RetiradaEquipamentoForm({
  clientes,
  equipamentos,
  modelos = [],
  registrarRetirada,
  carregando,
  retirada = null
}) {
  const [idCliente, setIdCliente] = useState(() => (
    retirada ? String(retirada.id_cliente) : ''
  ));
  const [dataRetirada, setDataRetirada] = useState(() => (
    retirada
      ? formatarDataBrasileira(retirada.data_retirada)
      : formatarDataBrasileira(dataAtualLocal())
  ));
  const [dataDevolucao, setDataDevolucao] = useState(() => (
    retirada ? formatarDataBrasileira(retirada.data_prevista_devolucao) : ''
  ));
  const [idModeloSelecionado, setIdModeloSelecionado] = useState('');
  const [itens, setItens] = useState(() => (
    retirada
      ? (retirada.itens || []).map((item) => ({
          id_equipamento: String(item.id_equipamento)
        }))
      : []
  ));
  const [erroLocal, setErroLocal] = useState('');
  const equipamentoPorId = new Map(
    equipamentos.map((equipamento) => [
      String(equipamento.id_equipamento),
      equipamento
    ])
  );
  const modelosPorId = new Map(
    modelos.map((modelo) => [String(modelo.id_modelo), modelo])
  );

  for (const equipamento of equipamentos) {
    const idModelo = String(equipamento.id_modelo);
    if (!modelosPorId.has(idModelo)) {
      modelosPorId.set(idModelo, {
        id_modelo: equipamento.id_modelo,
        nome: equipamento.modelo,
        preco: equipamento.preco_modelo
      });
    }
  }

  const idsSelecionados = new Set(itens.map((item) => item.id_equipamento));
  const modelosDisponiveis = [...modelosPorId.values()]
    .map((modelo) => {
      const disponiveis = equipamentos.filter((equipamento) =>
        String(equipamento.id_modelo) === String(modelo.id_modelo) &&
        equipamento.ativo !== 0 &&
        equipamento.situacao === 'Disponível' &&
        !idsSelecionados.has(String(equipamento.id_equipamento))
      ).length;

      return { ...modelo, disponiveis };
    })
    .sort((a, b) => a.nome.localeCompare(b.nome));

  const modeloSelecionado = modelosDisponiveis.find(
    (modelo) => String(modelo.id_modelo) === idModeloSelecionado
  );
  const itensPorModelo = new Map();

  for (const item of itens) {
    const equipamento = equipamentoPorId.get(item.id_equipamento);
    if (!equipamento) continue;

    const modelo = modelosPorId.get(String(equipamento.id_modelo));
    const precoUnitarioCentavos = Math.round(
      Number(modelo?.preco ?? equipamento.preco_modelo) * 100
    );
    const resumo = itensPorModelo.get(String(equipamento.id_modelo)) || {
      id_modelo: equipamento.id_modelo,
      modelo: modelo?.nome || equipamento.modelo,
      itens: [],
      disponiveis: modelosDisponiveis.find(
        (atual) => String(atual.id_modelo) === String(equipamento.id_modelo)
      )?.disponiveis || 0,
      precoUnitarioCentavos,
      subtotalCentavos: 0
    };
    resumo.itens.push(item);
    resumo.subtotalCentavos += precoUnitarioCentavos;
    itensPorModelo.set(String(equipamento.id_modelo), resumo);
  }

  const itensAgrupados = [...itensPorModelo.values()].sort(
    (a, b) => a.modelo.localeCompare(b.modelo)
  );
  const totalCentavos = itensAgrupados.reduce(
    (total, resumo) => total + resumo.subtotalCentavos,
    0
  );

  function adicionarModelo(idModelo) {
    const modelo = modelosDisponiveis.find(
      (atual) => String(atual.id_modelo) === String(idModelo)
    );
    const unidade = equipamentos.find((equipamento) =>
      String(equipamento.id_modelo) === String(idModelo) &&
      equipamento.ativo !== 0 &&
      equipamento.situacao === 'Disponível' &&
      !idsSelecionados.has(String(equipamento.id_equipamento))
    );

    if (!modelo || !unidade) {
      setErroLocal('Não há unidades disponíveis desse modelo para adicionar.');
      return;
    }

    setItens((atuais) => [
      ...atuais,
      { id_equipamento: String(unidade.id_equipamento) }
    ]);
    setIdModeloSelecionado('');
    setErroLocal('');
  }

  function alterarQuantidadeModelo(idModelo, diferenca) {
    if (diferenca > 0) {
      adicionarModelo(idModelo);
      return;
    }

    const indiceRemover = itens.findLastIndex((item) => {
      const equipamento = equipamentoPorId.get(item.id_equipamento);
      return String(equipamento?.id_modelo) === String(idModelo);
    });

    if (indiceRemover !== -1) {
      setItens((atuais) => atuais.filter((_, indice) => indice !== indiceRemover));
      setErroLocal('');
    }
  }

  async function enviarFormulario(event) {
    event.preventDefault();
    setErroLocal('');

    const dataRetiradaISO = converterDataBrasileiraParaISO(dataRetirada);
    const dataDevolucaoISO = converterDataBrasileiraParaISO(dataDevolucao);
    if (!dataRetiradaISO || !dataDevolucaoISO) {
      setErroLocal('Informe as datas no formato DD/MM/AAAA.');
      return;
    }
    if (dataDevolucaoISO < dataRetiradaISO) {
      setErroLocal('A devolução prevista não pode ser anterior à retirada.');
      return;
    }
    if (itens.length === 0 || itens.some((item) => !item.id_equipamento)) {
      setErroLocal('Adicione ao menos um equipamento disponível à locação.');
      return;
    }

    const payload = {
      id_cliente: Number(idCliente),
      data_retirada: dataRetiradaISO,
      data_prevista_devolucao: dataDevolucaoISO,
      itens: itens.map((item) => ({
        id_equipamento: Number(item.id_equipamento),
        quantidade: 1
      }))
    };

    const ids = payload.itens.map((item) => item.id_equipamento);
    if (new Set(ids).size !== ids.length) {
      setErroLocal('Selecione cada equipamento apenas uma vez.');
      return;
    }

    const sucesso = await registrarRetirada(payload, retirada?.id_locacao);
    if (sucesso) {
      setIdCliente('');
      setDataRetirada(formatarDataBrasileira(dataAtualLocal()));
      setDataDevolucao('');
      setIdModeloSelecionado('');
      setItens([]);
    }
  }

  return (
    <section className="equipamentos-formulario">
      <div className="secao-cabecalho">
        <h2>{retirada ? 'Editar retirada' : 'Registrar retirada para locação'}</h2>
        <p>
          Selecione o cliente, os modelos e as datas. A disponibilidade é
          conferida a cada inclusão e novamente ao confirmar a locação.
        </p>
      </div>

      <form onSubmit={enviarFormulario}>
        <div className="campo">
          <label htmlFor="retirada-cliente">Cliente</label>
          <select
            id="retirada-cliente"
            value={idCliente}
            onChange={(event) => setIdCliente(event.target.value)}
            required
          >
            <option value="">Selecione um cliente</option>
            {clientes.map((cliente) => (
              <option key={cliente.id_cliente} value={cliente.id_cliente}>
                {cliente.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="campo">
          <label htmlFor="data-retirada">Data de retirada</label>
          <input
            id="data-retirada"
            type="text"
            inputMode="numeric"
            placeholder="DD/MM/AAAA"
            maxLength={10}
            value={dataRetirada}
            onChange={(event) => setDataRetirada(
              aplicarMascaraDataBrasileira(event.target.value)
            )}
            required
          />
        </div>

        <div className="campo">
          <label htmlFor="data-devolucao">Devolução prevista</label>
          <input
            id="data-devolucao"
            type="text"
            inputMode="numeric"
            placeholder="DD/MM/AAAA"
            maxLength={10}
            value={dataDevolucao}
            onChange={(event) => setDataDevolucao(
              aplicarMascaraDataBrasileira(event.target.value)
            )}
            required
          />
        </div>

        <div className="retirada-itens">
          <h3>Equipamentos no carrinho</h3>
          <div className="retirada-adicionar-modelo">
            <div className="campo">
              <label htmlFor="modelo-retirada">Adicionar modelo</label>
              <select
                id="modelo-retirada"
                value={idModeloSelecionado}
                onChange={(event) => setIdModeloSelecionado(event.target.value)}
              >
                <option value="">Selecione um modelo</option>
                {modelosDisponiveis.map((modelo) => (
                  <option
                    key={modelo.id_modelo}
                    value={modelo.id_modelo}
                    disabled={modelo.disponiveis === 0}
                  >
                    {modelo.nome} — {formatarQuantidadeDisponivel(modelo.disponiveis)} — {formatadorMoeda.format(Number(modelo.preco))}/un.
                  </option>
                ))}
              </select>
            </div>
            <button
              className="botao-adicionar-item"
              type="button"
              onClick={() => adicionarModelo(idModeloSelecionado)}
              disabled={!modeloSelecionado || modeloSelecionado.disponiveis === 0}
            >
              Adicionar modelo
            </button>
          </div>

          {itensAgrupados.length === 0 ? (
            <p className="retirada-carrinho-vazio">
              Nenhum modelo adicionado. Escolha um modelo disponível acima.
            </p>
          ) : (
            itensAgrupados.map((resumo) => (
              <article className="retirada-item" key={resumo.id_modelo}>
                <div className="retirada-item-detalhes">
                  <h4>{resumo.modelo}</h4>
                  <p>{formatarMoedaEmCentavos(resumo.precoUnitarioCentavos)} por unidade</p>
                  <p>
                    {resumo.disponiveis > 0
                      ? `${formatarQuantidadeDisponivel(resumo.disponiveis)} para adicionar`
                      : 'Sem unidades disponíveis para adicionar'}
                  </p>
                </div>
                <div className="retirada-controle-quantidade">
                  <button
                    type="button"
                    onClick={() => alterarQuantidadeModelo(resumo.id_modelo, -1)}
                    aria-label={`Diminuir quantidade de ${resumo.modelo}`}
                  >
                    −
                  </button>
                  <span aria-live="polite">{resumo.itens.length}</span>
                  <button
                    type="button"
                    onClick={() => alterarQuantidadeModelo(resumo.id_modelo, 1)}
                    disabled={resumo.disponiveis === 0}
                    aria-label={`Aumentar quantidade de ${resumo.modelo}`}
                  >
                    +
                  </button>
                </div>
              </article>
            ))
          )}
        </div>

        <section className="retirada-resumo-valores" aria-live="polite">
          <h3>Resumo de valores</h3>
          {itensAgrupados.length > 0 && (
            <ul>
              {itensAgrupados.map((resumo) => (
                <li key={resumo.id_modelo}>
                  <span>
                    {resumo.modelo} ({resumo.itens.length} × {formatarMoedaEmCentavos(resumo.precoUnitarioCentavos)})
                  </span>
                  <strong>{formatarMoedaEmCentavos(resumo.subtotalCentavos)}</strong>
                </li>
              ))}
            </ul>
          )}
          <p className="retirada-valor-total">
            <span>Valor total da locação</span>
            <strong>{formatarMoedaEmCentavos(totalCentavos)}</strong>
          </p>
        </section>

        {erroLocal && <p className="mensagem-erro">{erroLocal}</p>}
        <div className="retirada-acoes">
          <div className="formulario-acoes">
            <button
              type="submit"
              disabled={carregando || clientes.length === 0 || equipamentos.length === 0}
            >
              {carregando
                ? retirada ? 'Salvando...' : 'Registrando...'
                : retirada ? 'Salvar alterações' : 'Confirmar retirada'}
            </button>
          </div>

        </div>
      </form>
    </section>
  );
}

export default RetiradaEquipamentoForm;
