
import AcaoTabela from './AcaoTabela';

function EquipamentosTabela({
  equipamentos,
  aoVisualizar,
  aoEditar,
  aoExcluir,
  podeEditar = false
}) {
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
                <th>Em estoque</th>
                <th>Disponíveis</th>
                <th>Estado</th>
                <th>Ações</th>
              </tr>
            </thead>

            <tbody>
              {equipamentos.map((equipamento) => (
                <tr key={equipamento.id_equipamento}>
                  <td>{equipamento.id_equipamento}</td>
                  <td>{equipamento.nome}</td>
                  <td>{equipamento.categoria}</td>
                  <td>{equipamento.quantidade_total}</td>
                  <td>{equipamento.quantidade_disponivel}</td>
                  <td>
                    <span className="situacao-etiqueta">
                      {equipamento.situacao}
                    </span>
                  </td>
                  <td>
                    <div className="acoes-tabela">
                      <AcaoTabela
                        tipo="visualizar"
                        aoClicar={() => aoVisualizar(equipamento)}
                      />
                      {podeEditar && (
                        <>
                          <AcaoTabela
                            tipo="editar"
                            aoClicar={() => aoEditar(equipamento)}
                          />
                          <AcaoTabela
                            tipo="excluir"
                            aoClicar={() => aoExcluir(equipamento)}
                          />
                        </>
                      )}
                    </div>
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
