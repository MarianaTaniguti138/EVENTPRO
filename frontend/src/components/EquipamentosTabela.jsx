
function EquipamentosTabela({ equipamentos }) {
  return (
    <section className="equipamentos-lista">
      <div className="secao-cabecalho">
        <h2>Equipamentos cadastrados</h2>
        <p>Consulte os equipamentos registrados no sistema.</p>
      </div>

      {equipamentos.length === 0 ? (
        <div className="lista-vazia">
          <p>Nenhum equipamento cadastrado.</p>
        </div>
      ) : (
        <div className="tabela-responsiva">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Descrição</th>
                <th>Categoria</th>
                <th>Estado</th>
              </tr>
            </thead>

            <tbody>
              {equipamentos.map((equipamento) => (
                <tr key={equipamento.id_equipamento}>
                  <td>{equipamento.id_equipamento}</td>
                  <td>{equipamento.nome}</td>
                  <td>{equipamento.categoria}</td>
                  <td>
                    <span className="situacao-etiqueta">
                      {equipamento.situacao}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default EquipamentosTabela;
