
import { useCallback, useEffect, useState } from 'react';
import './Equipamentos.css';

import EquipamentoForm from '../components/EquipamentoForm';
import EquipamentosTabela from '../components/EquipamentosTabela';
import Mensagem from '../components/Mensagem';

const API = 'http://localhost:3000/api/equipamentos';
const API_CATEGORIAS = 'http://localhost:3000/api/categorias';

function Equipamentos({ aoExpirarSessao }) {
  const [equipamentos, setEquipamentos] = useState([]);
  const [categorias, setCategorias] = useState([]);

  const [nome, setNome] = useState('');
  const [idCategoria, setIdCategoria] = useState('');
  const [situacao, setSituacao] = useState('Disponível');

  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  const token = localStorage.getItem('token');
  const usuario = JSON.parse(localStorage.getItem('usuario') || 'null');

  const podeCadastrar = usuario?.nivel_acesso === 'Administrador';

  // Encerrar a sessão quando o token expirar ou for inválido
  const verificarSessao = useCallback((resposta) => {
    if (resposta.status === 401) {
      aoExpirarSessao();
      return true;
    }

    return false;
  }, [aoExpirarSessao]);

  // Carregar categorias e equipamentos
  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      try {
        if (!token) {
          aoExpirarSessao();
          return;
        }

        const respostaEquipamentos = await fetch(API, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (verificarSessao(respostaEquipamentos)) return;

        const dadosEquipamentos = await respostaEquipamentos.json();

        if (!respostaEquipamentos.ok) {
          throw new Error(
            dadosEquipamentos.mensagem ||
            'Não foi possível carregar os equipamentos.'
          );
        }

        if (ativo) {
          setEquipamentos(
            Array.isArray(dadosEquipamentos) ? dadosEquipamentos : []
          );
        }

        // Carregar categorias somente para o Administrador
        if (podeCadastrar) {
          const respostaCategorias = await fetch(API_CATEGORIAS, {
            headers: {
              Authorization: `Bearer ${token}`
            }
          });

          if (verificarSessao(respostaCategorias)) return;

          const dadosCategorias = await respostaCategorias.json();

          if (!respostaCategorias.ok) {
            throw new Error(
              dadosCategorias.mensagem ||
              'Não foi possível carregar as categorias.'
            );
          }

          if (ativo) {
            setCategorias(
              Array.isArray(dadosCategorias) ? dadosCategorias : []
            );
          }
        }

        if (ativo) {
          setErro('');
        }
      } catch (error) {
        if (ativo) {
          setErro(error.message);
        }
      }
    }

    carregarDados();

    return () => {
      ativo = false;
    };
  }, [
    token,
    podeCadastrar,
    aoExpirarSessao,
    verificarSessao
  ]);

  // Atualizar a lista de equipamentos
  async function carregarEquipamentos() {
    const resposta = await fetch(API, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (verificarSessao(resposta)) return;

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        dados.mensagem ||
        'Não foi possível atualizar os equipamentos.'
      );
    }

    setEquipamentos(Array.isArray(dados) ? dados : []);
  }

  // Limpar formulário
  function limparFormulario() {
    setNome('');
    setIdCategoria('');
    setSituacao('Disponível');
  }

  // Cadastrar equipamento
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
      const resposta = await fetch(API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          nome: nome.trim(),
          situacao,
          id_categoria: Number(idCategoria)
        })
      });

      if (verificarSessao(resposta)) return;

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem ||
          'Não foi possível cadastrar o equipamento.'
        );
      }

      setMensagem('Equipamento cadastrado com sucesso!');

      limparFormulario();
      await carregarEquipamentos();

    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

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

      <Mensagem mensagem={mensagem} erro={erro} />

      {podeCadastrar && (
        <EquipamentoForm
          categorias={categorias}
          nome={nome}
          setNome={setNome}
          idCategoria={idCategoria}
          setIdCategoria={setIdCategoria}
          situacao={situacao}
          setSituacao={setSituacao}
          salvarEquipamento={salvarEquipamento}
          limparFormulario={limparFormulario}
          carregando={carregando}
        />
      )}

      <EquipamentosTabela equipamentos={equipamentos} />
    </main>
  );
}

export default Equipamentos;
