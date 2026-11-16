
import { useCallback, useState } from 'react';
import './App.css';

import Login from './pages/Login';
import Usuarios from './pages/Usuarios';
import Funcionarios from './pages/Funcionarios';
import Clientes from './pages/Clientes';
import Fornecedores from './pages/Fornecedores';
import Categorias from './pages/Categorias';
import Equipamentos from './pages/Equipamentos';

function App() {
  const [usuario, setUsuario] = useState(() => {
    const usuarioSalvo = localStorage.getItem('usuario');

    return usuarioSalvo ? JSON.parse(usuarioSalvo) : null;
  });

  const [pagina, setPagina] = useState(() => {
    const usuarioSalvo = localStorage.getItem('usuario');

    if (!usuarioSalvo) return 'usuarios';

    const usuarioAtual = JSON.parse(usuarioSalvo);

    return usuarioAtual.nivel_acesso === 'Administrador'
      ? 'usuarios'
      : 'equipamentos';
  });

  function entrar(usuarioLogado) {
    setUsuario(usuarioLogado);

    setPagina(
      usuarioLogado.nivel_acesso === 'Administrador'
        ? 'usuarios'
        : 'equipamentos'
    );
  }

  // Encerrar a sessão
  const sair = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');

    setUsuario(null);
    setPagina('usuarios');
  }, []);

  if (!usuario) {
    return <Login aoEntrar={entrar} />;
  }

  const paginasPermitidas = {
    Administrador: [
      'usuarios',
      'funcionarios',
      'clientes',
      'fornecedores',
      'categorias',
      'equipamentos'
    ],
    Atendimento: ['equipamentos'],
    Logística: ['equipamentos']
  };

  const opcoes = [
    { id: 'usuarios', nome: 'Usuários' },
    { id: 'funcionarios', nome: 'Funcionários' },
    { id: 'clientes', nome: 'Clientes' },
    { id: 'fornecedores', nome: 'Fornecedores' },
    { id: 'categorias', nome: 'Categorias' },
    { id: 'equipamentos', nome: 'Equipamentos' }
  ];

  const permitidas = paginasPermitidas[usuario.nivel_acesso] || [];

  const paginas = {
    usuarios: <Usuarios />,
    funcionarios: <Funcionarios />,
    clientes: <Clientes />,
    fornecedores: <Fornecedores />,
    categorias: <Categorias />,
    equipamentos: (
      <Equipamentos aoExpirarSessao={sair} />
    )
  };

  if (!permitidas.includes(pagina)) {
    return (
      <main className="app-container">
        <header className="app-cabecalho">
          <div>
            <h1>EVENTPRO</h1>
            <p>
              Usuário: {usuario.nome} | Perfil: {usuario.nivel_acesso}
            </p>
          </div>

          <button onClick={sair}>Sair</button>
        </header>

        <section className="app-conteudo">
          <h2>Acesso não permitido</h2>
          <p>
            Seu perfil não tem permissão para acessar esta página.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="app-container">
      <header className="app-cabecalho">
        <div>
          <h1>EVENTPRO</h1>
          <p>
            Usuário: {usuario.nome} | Perfil: {usuario.nivel_acesso}
          </p>
        </div>

        <button onClick={sair}>Sair</button>
      </header>

      <nav className="app-menu">
        {opcoes
          .filter((opcao) => permitidas.includes(opcao.id))
          .map((opcao) => (
            <button
              key={opcao.id}
              className={pagina === opcao.id ? 'ativo' : ''}
              onClick={() => setPagina(opcao.id)}
            >
              {opcao.nome}
            </button>
          ))}
      </nav>

      <section className="app-conteudo">
        {paginas[pagina]}
      </section>

      <footer className="app-rodape">
        <p>EVENTPRO - Sistema de Gerenciamento de Eventos</p>
      </footer>
    </main>
  );
}

export default App;
