import { useState } from 'react';
import Usuarios from './pages/Usuarios';
import Funcionarios from './pages/Funcionarios';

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
      </nav>

      {pagina === 'usuarios' ? (
        <Usuarios />
      ) : (
        <Funcionarios />
      )}
    </div>
  );
}

export default App;

