import { useCallback, useState } from 'react';
import {
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate
} from 'react-router-dom';
import './App.css';

import Login from './pages/Login';
import RedefinirSenha from './pages/RedefinirSenha';
import Usuarios from './pages/Usuarios';
import Funcionarios from './pages/Funcionarios';
import Clientes from './pages/Clientes';
import Fornecedores from './pages/Fornecedores';
import Categorias from './pages/Categorias';
import Modelos from './pages/Modelos';
import Equipamentos from './pages/Equipamentos';
import Locacoes from './pages/Locacoes';
import Manutencoes from './pages/Manutencoes';
import ContasPagar from './pages/ContasPagar';

const paginasPermitidas = {
  Administrador: [
    'usuarios',
    'funcionarios',
    'clientes',
    'contas-pagar',
    'fornecedores',
    'categorias',
    'modelos',
    'equipamentos',
    'manutencoes',
    'locacoes'
  ],
  Atendimento: ['equipamentos', 'locacoes'],
  Logística: ['equipamentos', 'manutencoes']
};

const opcoes = [
  { id: 'usuarios', nome: 'Usuários' },
  { id: 'funcionarios', nome: 'Funcionários' },
  { id: 'clientes', nome: 'Clientes' },
  { id: 'fornecedores', nome: 'Fornecedores' },
  { id: 'equipamentos', nome: 'Equipamentos' },
  { id: 'locacoes', nome: 'Locações' }
];

function paginaInicial(usuario) {
  if (!usuario) return '/login';

  if (usuario.nivel_acesso === 'Administrador') return '/usuarios';
  if (usuario.nivel_acesso === 'Atendimento') return '/locacoes';
  return '/equipamentos';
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
  const location = useLocation();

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

      {location.pathname.startsWith('/equipamentos') && (
        <nav className="app-submenu" aria-label="Seções de equipamentos">
          <NavLink to="/equipamentos" end>Equipamentos</NavLink>
          {permitidas.includes('categorias') && (
            <NavLink to="/equipamentos/categorias">Categorias</NavLink>
          )}
          {permitidas.includes('modelos') && (
            <NavLink to="/equipamentos/modelos">Modelos</NavLink>
          )}
          {permitidas.includes('manutencoes') && (
            <NavLink to="/equipamentos/manutencoes">Manutenções</NavLink>
          )}
        </nav>
      )}
      {location.pathname.startsWith('/clientes') && (
        <nav className="app-submenu" aria-label="Seções de clientes">
          <NavLink to="/clientes" end>Clientes</NavLink>
          {permitidas.includes('contas-pagar') && (
            <NavLink to="/clientes/contas-a-pagar">Contas a pagar</NavLink>
          )}
        </nav>
      )}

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
      <Route path="/redefinir-senha" element={<RedefinirSenha />} />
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
          path="clientes/contas-a-pagar"
          element={
            <PaginaProtegida usuario={usuario} pagina="contas-pagar">
              <ContasPagar aoExpirarSessao={sair} />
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
          path="equipamentos/categorias"
          element={
            <PaginaProtegida usuario={usuario} pagina="categorias">
              <Categorias aoExpirarSessao={sair} />
            </PaginaProtegida>
          }
        />
        <Route
          path="equipamentos/manutencoes"
          element={
            <PaginaProtegida usuario={usuario} pagina="manutencoes">
              <Manutencoes aoExpirarSessao={sair} />
            </PaginaProtegida>
          }
        />
        <Route
          path="equipamentos/modelos"
          element={
            <PaginaProtegida usuario={usuario} pagina="modelos">
              <Modelos aoExpirarSessao={sair} />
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
        <Route
          path="locacoes"
          element={
            <PaginaProtegida usuario={usuario} pagina="locacoes">
              <Locacoes aoExpirarSessao={sair} />
            </PaginaProtegida>
          }
        />
        <Route path="modelos" element={<Navigate to="/equipamentos/modelos" replace />} />
        <Route path="categorias" element={<Navigate to="/equipamentos/categorias" replace />} />
        <Route path="*" element={<Navigate to={paginaInicial(usuario)} replace />} />
      </Route>
    </Routes>
  );
}

export default App;
