import AcaoTabela from './AcaoTabela';
import { formatarDataBrasileira } from '../utils/datas';

function RetiradasTabela({
  retiradas,
  aoVisualizar,
  aoEditar,
  aoCancelar,
  podeEditar = true
}) {
  return (
    <section className="equipamentos-lista">
      <div className="secao-cabecalho">
        <h2>Retiradas registradas</h2>
        <p>Consulte as locações e os equipamentos movimentados.</p>
      </div>

      {retiradas.length === 0 ? (
        <div className="lista-vazia">
          <p>Nenhuma retirada registrada.</p>
        </div>
      ) : (
        <div className="tabela-responsiva">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Cliente</th>
                <th>Equipamentos (quantidade)</th>
                <th>Retirada</th>
                <th>Devolução prevista</th>
                <th>Responsável</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {retiradas.map((retirada) => (
                <tr key={retirada.id_locacao}>
                  <td>{retirada.id_locacao}</td>
                  <td>{retirada.cliente}</td>
                  <td>{retirada.equipamentos}</td>
                  <td>{formatarDataBrasileira(retirada.data_retirada)}</td>
                  <td>{formatarDataBrasileira(retirada.data_prevista_devolucao)}</td>
                  <td>{retirada.responsavel}</td>
                  <td>{retirada.situacao}</td>
                  <td>
                    <div className="acoes-tabela">
                      <AcaoTabela
                        tipo="visualizar"
                        aoClicar={() => aoVisualizar(retirada)}
                      />
                      {podeEditar && retirada.situacao === 'Ativa' && (
                        <>
                          <AcaoTabela
                            tipo="editar"
                            aoClicar={() => aoEditar(retirada)}
                          />
                          <AcaoTabela
                            tipo="excluir"
                            aoClicar={() => aoCancelar(retirada)}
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

export default RetiradasTabela;
