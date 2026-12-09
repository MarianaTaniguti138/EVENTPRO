import { useCallback, useEffect, useState } from 'react';
import './Equipamentos.css';
import { formatarDataBrasileira } from '../utils/datas';

const API = 'http://localhost:3000/api/equipamentos';
const formatadorMoeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

function Manutencoes({ aoExpirarSessao }) {
  const [manutencoes, setManutencoes] = useState([]);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregandoId, setCarregandoId] = useState(null);
  const usuario = JSON.parse(localStorage.getItem('usuario') || 'null');
  const podeAlterar = ['Administrador', 'Logística'].includes(usuario?.nivel_acesso);

  const carregar = useCallback(async () => {
    const token = localStorage.getItem('token');
    const resposta = await fetch(`${API}/manutencoes`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (resposta.status === 401) {
      aoExpirarSessao();
      return;
    }
    const dados = await resposta.json();
    if (!resposta.ok) throw new Error(dados.mensagem || 'Não foi possível carregar as manutenções.');
    setManutencoes(Array.isArray(dados) ? dados : []);
  }, [aoExpirarSessao]);

  useEffect(() => {
    async function inicializar() {
      try {
        await carregar();
      } catch (error) {
        setErro(error.message);
      }
    }
    inicializar();
  }, [carregar]);

  async function finalizarManutencao(manutencao) {
    if (!podeAlterar) return;
    setMensagem('');
    setErro('');
    setCarregandoId(manutencao.id_manutencao);
    try {
      const token = localStorage.getItem('token');
      const resposta = await fetch(`${API}/${manutencao.id_equipamento}/situacao`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ situacao: 'Disponível' })
      });
      const dados = await resposta.json();
      if (resposta.status === 401) {
        aoExpirarSessao();
        return;
      }
      if (!resposta.ok) throw new Error(dados.mensagem || 'Não foi possível finalizar a manutenção.');
      setMensagem(dados.mensagem || 'Manutenção finalizada com sucesso!');
      await carregar();
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregandoId(null);
    }
  }

  const totalTaxas = manutencoes.reduce(
    (total, manutencao) => total + Number(manutencao.taxa_manutencao || 0),
    0
  );

  return (
    <main className="equipamentos-container">
      <header className="equipamentos-cabecalho">
        <h1>Manutenções</h1>
        <p>Consulte os equipamentos que estão fora de operação por manutenção.</p>
      </header>

      {mensagem && <p className="mensagem-sucesso">{mensagem}</p>}
      {erro && <p className="mensagem-erro">{erro}</p>}

      <section className="equipamentos-lista">
        <div className="secao-cabecalho">
          <h2>Histórico de manutenções</h2>
          <p>Taxa registrada por ocorrência, conforme o modelo do equipamento.</p>
        </div>
        <p className="manutencao-total">
          Total de taxas registradas: {formatadorMoeda.format(totalTaxas)}
        </p>
        {manutencoes.length === 0 ? (
          <div className="lista-vazia"><p>Nenhuma manutenção registrada.</p></div>
        ) : (
          <div className="tabela-responsiva">
            <table>
              <thead>
                <tr>
                  <th>Modelo</th>
                  <th>Categoria</th>
                  <th>Número de série</th>
                  <th>Observação</th>
                  <th>Taxa registrada</th>
                  <th>Início</th>
                  <th>Conclusão</th>
                  <th>Situação</th>
                  {podeAlterar && <th>Ações</th>}
                </tr>
              </thead>
              <tbody>
                {manutencoes.map((manutencao) => (
                  <tr key={manutencao.id_manutencao}>
                    <td>{manutencao.modelo}</td>
                    <td>{manutencao.categoria}</td>
                    <td>{manutencao.numero_serie}</td>
                    <td>{manutencao.observacao || '-'}</td>
                    <td>{formatadorMoeda.format(Number(manutencao.taxa_manutencao))}</td>
                    <td>{formatarDataBrasileira(manutencao.data_inicio)}</td>
                    <td>{formatarDataBrasileira(manutencao.data_conclusao)}</td>
                    <td>{manutencao.situacao}</td>
                    {podeAlterar && manutencao.situacao === 'Em Manutenção' && (
                      <td>
                        <button
                          type="button"
                          className="botao-adicionar-item"
                          disabled={carregandoId === manutencao.id_manutencao}
                          onClick={() => finalizarManutencao(manutencao)}
                        >
                          {carregandoId === manutencao.id_manutencao
                            ? 'Finalizando...'
                            : 'Finalizar manutenção'}
                        </button>
                      </td>
                    )}
                    {podeAlterar && manutencao.situacao !== 'Em Manutenção' && <td>-</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

export default Manutencoes;
