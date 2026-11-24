import './AcoesTabela.css';

const caminhos = {
  visualizar: (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  editar: (
    <>
      <path d="m15 5 4 4M4 20l4.2-.8L19 8.4 15.6 5 4.8 15.8 4 20Z" />
      <path d="M13.5 6.5 17.5 10.5" />
    </>
  ),
  excluir: (
    <>
      <path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3" />
    </>
  )
};

function AcaoTabela({ tipo, aoClicar, desabilitado = false, rotulo }) {
  const rotulos = {
    visualizar: 'Visualizar',
    editar: 'Editar',
    excluir: 'Excluir'
  };
  const titulo = rotulo || rotulos[tipo];

  return (
    <button
      className={`acao-tabela acao-tabela-${tipo}`}
      type="button"
      onClick={aoClicar}
      disabled={desabilitado}
      aria-label={`${titulo} registro`}
      title={titulo}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {caminhos[tipo]}
      </svg>
    </button>
  );
}

export default AcaoTabela;
