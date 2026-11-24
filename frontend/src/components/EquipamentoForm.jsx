
function EquipamentoForm({
  categorias,
  nome,
  setNome,
  idCategoria,
  setIdCategoria,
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
          <label htmlFor="nome">Descrição</label>
          <input
            id="nome"
            type="text"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            placeholder="Ex.: Microfone sem fio"
            maxLength={100}
            required
          />
        </div>

        <div className="campo">
          <label htmlFor="categoria">Categoria</label>
          <select
            id="categoria"
            value={idCategoria}
            onChange={(event) => setIdCategoria(event.target.value)}
            required
          >
            <option value="">Selecione uma categoria</option>

            {categorias.map((categoria) => (
              <option
                key={categoria.id_categoria}
                value={categoria.id_categoria}
              >
                {categoria.nome}
              </option>
            ))}
          </select>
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
