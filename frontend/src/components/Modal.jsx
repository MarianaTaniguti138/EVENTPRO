import { useEffect, useRef } from 'react';
import './Modal.css';

function Modal({ titulo, aoFechar, children }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="modal-equipamento"
      aria-label={titulo}
      onCancel={(event) => {
        event.preventDefault();
        aoFechar();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          aoFechar();
        }
      }}
    >
      <button
        className="modal-fechar"
        type="button"
        onClick={aoFechar}
        aria-label="Fechar janela"
      >
        ×
      </button>
      <div className="modal-conteudo">{children}</div>
    </dialog>
  );
}

export default Modal;
