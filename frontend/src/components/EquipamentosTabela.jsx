import AcaoTabela from './AcaoTabela';

function agruparPorModelo(equipamentos) {
  const porModelo = new Map();

  for (const equipamento of equipamentos) {
    let modelo = porModelo.get(equipamento.id_modelo);
    if (!modelo) {
      modelo = {
        id_modelo: equipamento.id_modelo,
        nome: equipamento.modelo,
        locados: 0,
        livres: 0,
        manutencao: 0
      };
      porModelo.set(equipamento.id_modelo, modelo);
    }

    if (equipamento.situacao === 'Locado') modelo.locados += 1;
    if (equipamento.situacao === 'Disponível') modelo.livres += 1;
    if (equipamento.situacao === 'Em Manutenção') modelo.manutencao += 1;
  }

  return [...porModelo.values()].sort((a, b) => a.nome.localeCompare(b.nome));
}

function EquipamentosTabela({ equipamentos, aoAbrirModelo }) {
  const modelos = agruparPorModelo(equipamentos);

  return (
    <section className="equipamentos-lista">
      <div className="secao-cabecalho">
        <h2>Equipamentos cadastrados</h2>
        <p>Consulte as quantidades por modelo e abra um modelo para ver suas unidades.</p>
      </div>

      {modelos.length === 0 ? (
        <div className="lista-vazia">
          <p>Nenhum equipamento cadastrado.</p>
        </div>
      ) : (
        <div className="tabela-responsiva">
          <table>
            <thead>
              <tr>
                <th>Modelo</th>
                <th>Locados</th>
                <th>Livres</th>
                <th>Em manutenção</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {modelos.map((modelo) => (
                <tr key={modelo.id_modelo}>
                  <td>
                    {modelo.nome}
                  </td>
                  <td>{modelo.locados}</td>
                  <td>{modelo.livres}</td>
                  <td>{modelo.manutencao}</td>
                  <td>
                    <div className="acoes-tabela">
                      <AcaoTabela
                        tipo="visualizar"
                        rotulo="Ver equipamentos"
                        aoClicar={() => aoAbrirModelo(modelo)}
                      />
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
