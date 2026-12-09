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
                <th>Cliente</th>
                <th>Retirada</th>
                <th>Devolução prevista</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {retiradas.map((retirada) => (
                <tr key={retirada.id_locacao}>
                  <td>{retirada.cliente}</td>
                  <td>{formatarDataBrasileira(retirada.data_retirada)}</td>
                  <td>{formatarDataBrasileira(retirada.data_prevista_devolucao)}</td>
                  <td>
                    {Number(retirada.possui_devolucao) === 1 &&
                    retirada.situacao === 'Ativa'
                      ? 'Ativa — devolução parcial'
                      : retirada.situacao}
                  </td>
                  <td>
                    <div className="acoes-tabela">
                      <AcaoTabela
                        tipo="visualizar"
                        aoClicar={() => aoVisualizar(retirada)}
                      />
                      {podeEditar &&
                        retirada.situacao === 'Ativa' &&
                        Number(retirada.possui_devolucao) !== 1 && (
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
