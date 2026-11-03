
import { useState } from 'react';
import Usuarios from './pages/Usuarios';
import Funcionarios from './pages/Funcionarios';
import Clientes from './pages/Clientes';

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
      </nav>

      {pagina === 'usuarios' ? (
        <Usuarios />
      ) : pagina === 'funcionarios' ? (
        <Funcionarios />
      ) : (
        <Clientes />
      )}
    </div>
  );
}

export default App;
