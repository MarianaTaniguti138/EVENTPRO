import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import './Login.css';

const API = 'http://localhost:3000/api/auth/redefinir-senha';

function RedefinirSenha() {
  const [parametros] = useSearchParams();
  const token = parametros.get('token') || '';
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  const [concluido, setConcluido] = useState(false);
  const [carregando, setCarregando] = useState(false);

  async function salvarSenha(event) {
    event.preventDefault();
    setErro('');

    if (!token) {
      setErro('O link de redefinição é inválido ou está incompleto.');
      return;
    }
    if (senha !== confirmacao) {
      setErro('As senhas não coincidem.');
      return;
    }

    setCarregando(true);
    try {
      const resposta = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, senha })
      });
      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível alterar a senha.');
      }

      setConcluido(true);
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="login-container">
      <section className="login-formulario">
        <h1>EVENTPRO</h1>
        <h2>Redefinir senha</h2>

        {concluido ? (
          <>
            <p className="sucesso" role="status">Senha alterada com sucesso.</p>
            <Link className="login-link" to="/login">Voltar para o login</Link>
          </>
        ) : (
          <form onSubmit={salvarSenha}>
            <label htmlFor="senha">Nova senha</label>
            <input
              id="senha"
              type="password"
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
              required
            />

            <label htmlFor="confirmacao">Confirme a nova senha</label>
            <input
              id="confirmacao"
              type="password"
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              value={confirmacao}
              onChange={(event) => setConfirmacao(event.target.value)}
              required
            />

            <button type="submit" disabled={carregando}>
              {carregando ? 'Salvando...' : 'Salvar nova senha'}
            </button>
            {erro && <p className="erro" role="alert">{erro}</p>}
          </form>
        )}
      </section>
    </main>
  );
}

export default RedefinirSenha;
