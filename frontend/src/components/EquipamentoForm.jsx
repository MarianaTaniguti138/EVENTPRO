
function EquipamentoForm({
  modelos,
  idModelo,
  setIdModelo,
  numeroSerie,
  setNumeroSerie,
  observacao,
  setObservacao,
  situacao,
  setSituacao,
  salvarEquipamento,
  limparFormulario,
  carregando,
  editando = false
}) {
  return (
    <section className="equipamentos-formulario">
      <div className="secao-cabecalho">
        <h2>{editando ? 'Editar equipamento' : 'Cadastrar equipamento'}</h2>
        <p>Preencha os dados para adicionar um equipamento.</p>
      </div>

      <form onSubmit={salvarEquipamento}>
        <div className="campo">
          <label htmlFor="modelo">Modelo</label>
          <select
            id="modelo"
            value={idModelo}
            onChange={(event) => setIdModelo(event.target.value)}
            required
          >
            <option value="">Selecione um modelo</option>
            {modelos.map((modelo) => (
              <option key={modelo.id_modelo} value={modelo.id_modelo}>
                {modelo.nome} — {modelo.categoria}
              </option>
            ))}
          </select>
        </div>

        <div className="campo">
          <label htmlFor="numeroSerie">Número de série</label>
          <input
            id="numeroSerie"
            type="text"
            value={numeroSerie}
            onChange={(event) => setNumeroSerie(event.target.value)}
            maxLength={100}
            required
          />
        </div>

        {!editando && (
          <div className="campo">
            <label htmlFor="situacao">Estado</label>
            <select
              id="situacao"
              value={situacao}
              onChange={(event) => setSituacao(event.target.value)}
              required
            >
              <option value="Disponível">Disponível</option>
              <option value="Locado">Locado</option>
              <option value="Em Manutenção">Em Manutenção</option>
              <option value="Baixado">Baixado</option>
            </select>
          </div>
        )}

        <div className="campo campo-observacao">
          <label htmlFor="observacao">Observação</label>
          <textarea
            id="observacao"
            value={observacao}
            onChange={(event) => setObservacao(event.target.value)}
            rows="3"
          />
        </div>

        <div className="formulario-acoes">
          <button type="submit" disabled={carregando}>
            {carregando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Salvar equipamento'}
          </button>

          <button
            type="button"
            className="botao-secundario"
            onClick={limparFormulario}
            disabled={carregando}
          >
            Limpar
          </button>
        </div>
      </form>
    </section>
  );
}

export default EquipamentoForm;
