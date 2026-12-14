import { useEffect, useRef } from 'react';

const controls = 'a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])';

export function useModalFocus(open, dialogRef, initialRef, onClose) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    const panel = dialogRef.current;
    if (!open || !panel) return;
    const previous = document.activeElement;
    (initialRef.current || panel).focus();
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current?.();
        return;
      }
      if (event.key !== 'Tab') return;
      const available = [...panel.querySelectorAll(controls)].filter((node) =>
        !node.disabled && node.tabIndex >= 0 && node.getClientRects().length
      );
      const first = available[0];
      const last = available.at(-1);
      if (!first) {
        event.preventDefault();
        panel.focus();
      } else if (event.shiftKey && (!panel.contains(document.activeElement) || document.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!panel.contains(document.activeElement) || document.activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, [open, dialogRef, initialRef]);
}
