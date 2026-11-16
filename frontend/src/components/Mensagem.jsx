
function Mensagem({ mensagem, erro }) {
  return (
    <>
      {mensagem && (
        <div className="mensagem-sucesso" role="status">
          {mensagem}
        </div>
      )}

      {erro && (
        <div className="mensagem-erro" role="alert">
          {erro}
        </div>
      )}
    </>
  );
}

export default Mensagem;
