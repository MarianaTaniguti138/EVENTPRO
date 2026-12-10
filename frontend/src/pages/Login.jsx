
import { useState } from 'react';
import { normalizarEmail } from '../utils/mascaras';
import './Login.css';

const API = 'http://localhost:3000/api/auth/login';

function Login({ aoEntrar }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function realizarLogin(event) {
    event.preventDefault();

    setErro('');
    setCarregando(true);

    try {
      const resposta = await fetch(API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, senha })
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível realizar o login.'
        );
      }

      localStorage.setItem('token', dados.token);
      localStorage.setItem('usuario', JSON.stringify(dados.usuario));

      aoEntrar(dados.usuario);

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
        <h2>Entrar no sistema</h2>

        <form onSubmit={realizarLogin}>
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(normalizarEmail(event.target.value))}
            required
          />

          <label htmlFor="senha">Senha</label>
          <input
            id="senha"
            type="password"
            value={senha}
            onChange={(event) => setSenha(event.target.value)}
            required
          />

          <button type="submit" disabled={carregando}>
            {carregando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <p className="login-ajuda">
          Esqueceu sua senha? Peça a um administrador para gerar um link de redefinição.
        </p>

        {erro && <p className="erro">{erro}</p>}
      </section>
    </main>
  );
}

export default Login;
