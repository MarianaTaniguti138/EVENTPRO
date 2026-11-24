import { useCallback, useState } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import './App.css';

import Login from './pages/Login';
import Usuarios from './pages/Usuarios';
import Funcionarios from './pages/Funcionarios';
import Clientes from './pages/Clientes';
import Fornecedores from './pages/Fornecedores';
import Categorias from './pages/Categorias';
import Equipamentos from './pages/Equipamentos';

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

function paginaInicial(usuario) {
  if (!usuario) return '/login';

  return usuario.nivel_acesso === 'Administrador' ? '/usuarios' : '/equipamentos';
}

function AcessoNegado() {
  return (
    <>
      <h2>Acesso não permitido</h2>
      <p>Seu perfil não tem permissão para acessar esta página.</p>
    </>
  );
}

function PaginaProtegida({ usuario, pagina, children }) {
  const permitidas = paginasPermitidas[usuario.nivel_acesso] || [];

  return permitidas.includes(pagina) ? children : <AcessoNegado />;
}

function Layout({ usuario, sair }) {
  const permitidas = paginasPermitidas[usuario.nivel_acesso] || [];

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
            <NavLink
              key={opcao.id}
              to={`/${opcao.id}`}
              className={({ isActive }) => (isActive ? 'ativo' : '')}
            >
              {opcao.nome}
            </NavLink>
          ))}
      </nav>

      <section className="app-conteudo">
        <Outlet />
      </section>

      <footer className="app-rodape">
        <p>EVENTPRO - Sistema de Gerenciamento de Eventos</p>
      </footer>
    </main>
  );
}

function App() {
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState(() => {
    const usuarioSalvo = localStorage.getItem('usuario');

    return usuarioSalvo ? JSON.parse(usuarioSalvo) : null;
  });

  function entrar(usuarioLogado) {
    setUsuario(usuarioLogado);
    navigate(paginaInicial(usuarioLogado), { replace: true });
  }

  const sair = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');

    setUsuario(null);
    navigate('/login', { replace: true });
  }, [navigate]);

  return (
    <Routes>
      <Route
        path="/login"
        element={
          usuario ? (
            <Navigate to={paginaInicial(usuario)} replace />
          ) : (
            <Login aoEntrar={entrar} />
          )
        }
      />
      <Route
        element={
          usuario ? (
            <Layout usuario={usuario} sair={sair} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      >
        <Route index element={<Navigate to={usuario ? paginaInicial(usuario) : '/login'} replace />} />
        <Route
          path="usuarios"
          element={
            <PaginaProtegida usuario={usuario} pagina="usuarios">
              <Usuarios />
            </PaginaProtegida>
          }
        />
        <Route
          path="funcionarios"
          element={
            <PaginaProtegida usuario={usuario} pagina="funcionarios">
              <Funcionarios />
            </PaginaProtegida>
          }
        />
        <Route
          path="clientes"
          element={
            <PaginaProtegida usuario={usuario} pagina="clientes">
              <Clientes />
            </PaginaProtegida>
          }
        />
        <Route
          path="fornecedores"
          element={
            <PaginaProtegida usuario={usuario} pagina="fornecedores">
              <Fornecedores />
            </PaginaProtegida>
          }
        />
        <Route
          path="categorias"
          element={
            <PaginaProtegida usuario={usuario} pagina="categorias">
              <Categorias aoExpirarSessao={sair} />
            </PaginaProtegida>
          }
        />
        <Route
          path="equipamentos"
          element={
            <PaginaProtegida usuario={usuario} pagina="equipamentos">
              <Equipamentos aoExpirarSessao={sair} />
            </PaginaProtegida>
          }
        />
        <Route path="*" element={<Navigate to={paginaInicial(usuario)} replace />} />
      </Route>
    </Routes>
  );
}

export default App;
