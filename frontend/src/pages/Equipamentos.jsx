import { useCallback, useEffect, useState } from 'react';
import './Equipamentos.css';

import EquipamentoForm from '../components/EquipamentoForm';
import EquipamentosTabela from '../components/EquipamentosTabela';
import AcaoTabela from '../components/AcaoTabela';
import Mensagem from '../components/Mensagem';
import Modal from '../components/Modal';

const API = 'http://localhost:3000/api/equipamentos';
const API_MODELOS = 'http://localhost:3000/api/modelos';

function Equipamentos({ aoExpirarSessao }) {
  const [equipamentos, setEquipamentos] = useState([]);
  const [modelos, setModelos] = useState([]);
  const [idModelo, setIdModelo] = useState('');
  const [numeroSerie, setNumeroSerie] = useState('');
  const [observacao, setObservacao] = useState('');
  const [situacao, setSituacao] = useState('Disponível');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [modalAtivo, setModalAtivo] = useState('');
  const [editandoEquipamentoId, setEditandoEquipamentoId] = useState(null);
  const [modeloVisualizado, setModeloVisualizado] = useState(null);

  const token = localStorage.getItem('token');
  const usuario = JSON.parse(localStorage.getItem('usuario') || 'null');
  const podeCadastrar = usuario?.nivel_acesso === 'Administrador';

  const verificarSessao = useCallback((resposta) => {
    if (resposta.status === 401) {
      aoExpirarSessao();
      return true;
    }

    return false;
  }, [aoExpirarSessao]);

  const carregarEquipamentos = useCallback(async () => {
    const resposta = await fetch(API, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (verificarSessao(resposta)) return;

    const dados = await resposta.json();
    if (!resposta.ok) {
      throw new Error(dados.mensagem || 'Não foi possível carregar os equipamentos.');
    }
    setEquipamentos(Array.isArray(dados) ? dados : []);
  }, [token, verificarSessao]);

  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      try {
        if (!token) {
          aoExpirarSessao();
          return;
        }

        const [respostaEquipamentos, respostaModelos] = await Promise.all([
          fetch(API, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(API_MODELOS, { headers: { Authorization: `Bearer ${token}` } })
        ]);

        if (verificarSessao(respostaEquipamentos) || verificarSessao(respostaModelos)) {
          return;
        }

        const [dadosEquipamentos, dadosModelos] = await Promise.all([
          respostaEquipamentos.json(),
          respostaModelos.json()
        ]);
        if (!respostaEquipamentos.ok) {
          throw new Error(
            dadosEquipamentos.mensagem || 'Não foi possível carregar os equipamentos.'
          );
        }
        if (!respostaModelos.ok) {
          throw new Error(dadosModelos.mensagem || 'Não foi possível carregar os modelos.');
        }

        if (ativo) {
          setEquipamentos(Array.isArray(dadosEquipamentos) ? dadosEquipamentos : []);
          setModelos(Array.isArray(dadosModelos) ? dadosModelos : []);
          setErro('');
        }
      } catch (error) {
        if (ativo) setErro(error.message);
      }
    }

    carregarDados();
    return () => {
      ativo = false;
    };
  }, [token, aoExpirarSessao, verificarSessao]);

  function limparFormulario() {
    setIdModelo('');
    setNumeroSerie('');
    setObservacao('');
    setSituacao('Disponível');
    setEditandoEquipamentoId(null);
  }

  function fecharModal() {
    if (modalAtivo === 'cadastro' || modalAtivo === 'editar-equipamento') {
      limparFormulario();
    }

    setModeloVisualizado(null);
    setModalAtivo('');
  }

  async function salvarEquipamento(event) {
    event.preventDefault();
    if (!podeCadastrar) {
      setErro('Seu perfil não tem permissão para cadastrar equipamentos.');
      return;
    }

    setMensagem('');
    setErro('');
    setCarregando(true);

    try {
      const editando = editandoEquipamentoId !== null;
      const resposta = await fetch(
        editando ? `${API}/${editandoEquipamentoId}` : API,
        {
          method: editando ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            id_modelo: Number(idModelo),
            numero_serie: numeroSerie.trim(),
            observacao: observacao.trim(),
            situacao
          })
        }
      );

      if (verificarSessao(resposta)) return;

      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível salvar o equipamento.');
      }

      setMensagem(editando
        ? 'Equipamento atualizado com sucesso!'
        : 'Equipamento cadastrado com sucesso!');
      limparFormulario();
      setModalAtivo('');
      await carregarEquipamentos();
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

  function editarEquipamento(equipamento) {
    setEditandoEquipamentoId(equipamento.id_equipamento);
    setIdModelo(String(equipamento.id_modelo));
    setNumeroSerie(equipamento.numero_serie);
    setObservacao(equipamento.observacao || '');
    setSituacao(equipamento.situacao);
    setErro('');
    setModalAtivo('editar-equipamento');
  }

  async function excluirEquipamento(equipamento) {
    if (!window.confirm(
      `Deseja excluir o equipamento "${equipamento.modelo}" (série ${equipamento.numero_serie})?`
    )) return;

    setMensagem('');
    setErro('');
    try {
      const resposta = await fetch(`${API}/${equipamento.id_equipamento}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (verificarSessao(resposta)) return;

      const dados = await resposta.json();
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível excluir o equipamento.');
      }
      setMensagem(dados.mensagem || 'Equipamento excluído com sucesso!');
      await carregarEquipamentos();
    } catch (error) {
      setErro(error.message);
    }
  }

  const equipamentosDoModelo = modeloVisualizado
    ? equipamentos.filter(
        (equipamento) => Number(equipamento.id_modelo) === Number(modeloVisualizado.id_modelo)
      )
    : [];

  return (
    <main className="equipamentos-container">
      <header className="equipamentos-cabecalho">
        <h1>Gerenciar equipamentos</h1>
        <p>
          {podeCadastrar
            ? 'Cadastre e consulte os equipamentos do EVENTPRO.'
            : 'Consulte os equipamentos cadastrados no EVENTPRO.'}
        </p>
      </header>

      {!modalAtivo && <Mensagem mensagem={mensagem} erro={erro} />}

      <div className="equipamentos-acoes">
        {podeCadastrar && (
          <button type="button" onClick={() => setModalAtivo('cadastro')}>
            Cadastrar equipamento
          </button>
        )}
      </div>

      <EquipamentosTabela
        equipamentos={equipamentos}
        aoAbrirModelo={(modelo) => {
          setModeloVisualizado(modelo);
          setModalAtivo('equipamentos-modelo');
        }}
      />

      {modalAtivo && (
        <Modal
          titulo={{
            cadastro: 'Cadastrar equipamento',
            'equipamentos-modelo': `Equipamentos do modelo ${modeloVisualizado?.nome || ''}`,
            'editar-equipamento': 'Editar equipamento'
          }[modalAtivo]}
          aoFechar={fecharModal}
        >
          <Mensagem mensagem={mensagem} erro={erro} />
          {modalAtivo === 'equipamentos-modelo' && modeloVisualizado && (
            <section className="equipamentos-lista modelo-equipamentos-modal">
              <div className="secao-cabecalho">
                <h2>{modeloVisualizado.nome}</h2>
                <p>Unidades cadastradas neste modelo.</p>
              </div>
              {equipamentosDoModelo.length === 0 ? (
                <div className="lista-vazia">
                  <p>Não há unidades ativas cadastradas para este modelo.</p>
                </div>
              ) : (
                <div className="tabela-responsiva">
                  <table>
                    <thead>
                      <tr>
                        <th>Número de série</th>
                        <th>Observação</th>
                        <th>Situação</th>
                        {podeCadastrar && <th>Ações</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {equipamentosDoModelo.map((equipamento) => (
                        <tr key={equipamento.id_equipamento}>
                          <td>{equipamento.numero_serie}</td>
                          <td>{equipamento.observacao || '-'}</td>
                          <td>
                            <span className="situacao-etiqueta">
                              {equipamento.situacao}
                            </span>
                          </td>
                          {podeCadastrar && (
                            <td>
                              <div className="acoes-tabela">
                                <AcaoTabela
                                  tipo="editar"
                                  aoClicar={() => editarEquipamento(equipamento)}
                                />
                                <AcaoTabela
                                  tipo="excluir"
                                  aoClicar={() => excluirEquipamento(equipamento)}
                                />
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
          {(modalAtivo === 'cadastro' || modalAtivo === 'editar-equipamento') && (
            <EquipamentoForm
              modelos={modelos}
              idModelo={idModelo}
              setIdModelo={setIdModelo}
              numeroSerie={numeroSerie}
              setNumeroSerie={setNumeroSerie}
              observacao={observacao}
              setObservacao={setObservacao}
              situacao={situacao}
              setSituacao={setSituacao}
              salvarEquipamento={salvarEquipamento}
              limparFormulario={limparFormulario}
              carregando={carregando}
              editando={modalAtivo === 'editar-equipamento'}
            />
          )}
        </Modal>
      )}
    </main>
  );
}

export default Equipamentos;
