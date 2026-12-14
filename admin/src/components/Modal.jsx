import { useEffect, useRef } from 'react';

export default function Modal({ labelledBy, label, describedBy, className = '', onClose, children }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  const pointerOnBackdrop = useRef(false);

  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label || (!labelledBy ? 'Details' : undefined)}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy || undefined}
      className={`admin-dialog ${className}`}
      onCancel={(event) => { event.preventDefault(); closeRef.current?.(); }}
      onPointerDown={(event) => { pointerOnBackdrop.current = event.target === event.currentTarget; }}
      onClick={(event) => {
        if (pointerOnBackdrop.current && event.target === event.currentTarget) closeRef.current?.();
        pointerOnBackdrop.current = false;
      }}
    >
      {children}
    </dialog>
  );
}
