import { useState } from 'react';
import {
  aplicarMascaraDataBrasileira,
  converterDataBrasileiraParaISO,
  formatarDataBrasileira
} from '../utils/datas';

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
  const [itens, setItens] = useState(() => (
    retirada
      ? (retirada.itens || []).map((item) => ({
          id_equipamento: String(item.id_equipamento),
          quantidade: String(item.quantidade)
        }))
      : [{ id_equipamento: '', quantidade: '1' }]
  ));
  const [erroLocal, setErroLocal] = useState('');

  function atualizarItem(indice, campo, valor) {
    setItens((atuais) => atuais.map((item, index) => (
      index === indice ? { ...item, [campo]: valor } : item
    )));
  }

  function adicionarItem() {
    setItens((atuais) => [
      ...atuais,
      { id_equipamento: '', quantidade: '1' }
    ]);
  }

  function removerItem(indice) {
    setItens((atuais) => atuais.filter((_, index) => index !== indice));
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

    const payload = {
      id_cliente: Number(idCliente),
      data_retirada: dataRetiradaISO,
      data_prevista_devolucao: dataDevolucaoISO,
      itens: itens.map((item) => ({
        id_equipamento: Number(item.id_equipamento),
        quantidade: Number(item.quantidade)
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
      setItens([{ id_equipamento: '', quantidade: '1' }]);
    }
  }

  return (
    <section className="equipamentos-formulario">
      <div className="secao-cabecalho">
        <h2>{retirada ? 'Editar retirada' : 'Registrar retirada para locação'}</h2>
        <p>
          Selecione o cliente, os equipamentos e as datas. O estoque será
          atualizado após a validação da disponibilidade.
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
          <h3>Equipamentos e quantidades</h3>
          {itens.map((item, indice) => (
            <div className="retirada-item" key={indice}>
              <div className="campo">
                <label htmlFor={`equipamento-retirada-${indice}`}>
                  Equipamento
                </label>
                <select
                  id={`equipamento-retirada-${indice}`}
                  value={item.id_equipamento}
                  onChange={(event) => atualizarItem(
                    indice,
                    'id_equipamento',
                    event.target.value
                  )}
                  required
                >
                  <option value="">Selecione um equipamento</option>
                  {equipamentos
                    .filter((equipamento) => {
                      const quantidadeRetirada = retirada?.itens?.find(
                        (atual) => Number(atual.id_equipamento) === Number(equipamento.id_equipamento)
                      )?.quantidade || 0;
                      return equipamento.ativo !== 0 &&
                        !['Em Manutenção', 'Baixado'].includes(equipamento.situacao) &&
                        equipamento.quantidade_disponivel + quantidadeRetirada > 0;
                    })
                    .map((equipamento) => {
                      const quantidadeDisponivel = Number(equipamento.quantidade_disponivel) + Number(
                        retirada?.itens?.find(
                          (atual) => Number(atual.id_equipamento) === Number(equipamento.id_equipamento)
                        )?.quantidade || 0
                      );
                      return (
                      <option
                        key={equipamento.id_equipamento}
                        value={equipamento.id_equipamento}
                      >
                        {equipamento.nome} — {quantidadeDisponivel} {quantidadeDisponivel === 1 ? 'disponível' : 'disponíveis'}
                      </option>
                      );
                    })}
                </select>
              </div>

              <div className="campo">
                <label htmlFor={`quantidade-retirada-${indice}`}>
                  Quantidade
                </label>
                <input
                  id={`quantidade-retirada-${indice}`}
                  type="number"
                  min="1"
                  max={equipamentos.find(
                    (equipamento) =>
                      String(equipamento.id_equipamento) === item.id_equipamento
                  )?.quantidade_disponivel + (
                    retirada?.itens?.find(
                      (atual) => String(atual.id_equipamento) === item.id_equipamento
                    )?.quantidade || 0
                  ) || undefined}
                  step="1"
                  value={item.quantidade}
                  onChange={(event) => atualizarItem(
                    indice,
                    'quantidade',
                    event.target.value
                  )}
                  required
                />
              </div>

              {itens.length > 1 && (
                <button
                  className="botao-remover-item"
                  type="button"
                  onClick={() => removerItem(indice)}
                  aria-label={`Remover equipamento ${indice + 1}`}
                >
                  Remover
                </button>
              )}
            </div>
          ))}
        </div>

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

          <button
            className="botao-adicionar-item"
            type="button"
            onClick={adicionarItem}
          >
            Adicionar equipamento
          </button>
        </div>
      </form>
    </section>
  );
}

export default RetiradaEquipamentoForm;
