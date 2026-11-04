
import { useState } from 'react';
import Usuarios from './pages/Usuarios';
import Funcionarios from './pages/Funcionarios';
import Clientes from './pages/Clientes';
import Fornecedores from './pages/Fornecedores';

function App() {
  const [pagina, setPagina] = useState('usuarios');

  return (
    <div>
      <nav className="navegacao">
        <button onClick={() => setPagina('usuarios')}>
          Usuários
        </button>

        <button onClick={() => setPagina('funcionarios')}>
          Funcionários
        </button>

        <button onClick={() => setPagina('clientes')}>
          Clientes
        </button>
        <button onClick={() => setPagina('fornecedores')}>
          Fornecedores
        </button>
        <button onClick={() => setPagina('categorias')}>
          Categorias
        </button>
      </nav>

      {pagina === 'usuarios' ? (
        <Usuarios />
      ) : pagina === 'funcionarios' ? (
        <Funcionarios />
      ) : pagina === 'clientes' ? (
        <Clientes />
      ) : pagina === 'fornecedores' ? (
        <Fornecedores />
      ) : (
        <Categorias />
      )}
    </div>
  );
}

export default App;
