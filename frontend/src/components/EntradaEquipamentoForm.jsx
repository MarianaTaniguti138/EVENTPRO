function EntradaEquipamentoForm({
  categorias,
  nome,
  setNome,
  idCategoria,
  setIdCategoria,
  quantidade,
  setQuantidade,
  registrarEntrada,
  carregando
}) {
  return (
    <section className="equipamentos-formulario">
      <div className="secao-cabecalho">
        <h2>Registrar entrada de equipamentos</h2>
        <p>
          Informe o equipamento recebido. Se a descrição já estiver cadastrada,
          a quantidade será somada ao estoque.
        </p>
      </div>

      <form onSubmit={registrarEntrada}>
        <div className="campo">
          <label htmlFor="entrada-nome">Descrição</label>
          <input
            id="entrada-nome"
            type="text"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            placeholder="Ex.: Microfone sem fio"
            maxLength={100}
            required
          />
        </div>

        <div className="campo">
          <label htmlFor="entrada-categoria">Categoria</label>
          <select
            id="entrada-categoria"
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

        <div className="campo">
          <label htmlFor="entrada-quantidade">Quantidade recebida</label>
          <input
            id="entrada-quantidade"
            type="number"
            min="1"
            step="1"
            value={quantidade}
            onChange={(event) => setQuantidade(event.target.value)}
            required
          />
        </div>

        <div className="formulario-acoes">
          <button type="submit" disabled={carregando}>
            {carregando ? 'Registrando...' : 'Registrar entrada'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default EntradaEquipamentoForm;
