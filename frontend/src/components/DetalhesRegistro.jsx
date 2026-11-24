import Modal from './Modal';

function DetalhesRegistro({ titulo, campos, aoFechar }) {
  return (
    <Modal titulo={titulo} aoFechar={aoFechar}>
      <section className="detalhes-registro">
        <h2>{titulo}</h2>
        <dl>
          {campos.map(([rotulo, valor]) => (
            <div className="detalhe-registro-campo" key={rotulo}>
              <dt>{rotulo}</dt>
              <dd>{valor || '-'}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Modal>
  );
}

export default DetalhesRegistro;
