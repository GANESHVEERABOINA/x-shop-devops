import { useModalFocus } from '../hooks/useModalFocus';
import { useRef } from 'react';

const ConfirmDialog = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  const cancelRef = useRef(null);

  const panelRef = useRef(null);
  useModalFocus(isOpen, panelRef, cancelRef, onCancel);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      onClick={onCancel}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#111827] border border-[#F59E0B]/50 p-6 sm:p-8 shadow-xl space-y-5"
      >
        <div className="space-y-2">
          <h2
            id="confirm-dialog-title"
            className="font-serif text-2xl font-medium text-[#FDE68A]"
          >
            {title}
          </h2>
          <p className="text-sm text-[#CBD5E1] leading-relaxed">{message}</p>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-5 py-2.5 border border-[#F59E0B]/40 text-xs font-medium tracking-[0.1em] uppercase text-[#F8FAFC] hover:border-[#FBBF24] transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] px-5 py-2.5 text-xs font-bold tracking-[0.1em] uppercase transition-colors cursor-pointer ${
              destructive
                ? 'bg-[#991B1B] hover:bg-[#7F1D1D] text-white'
                : 'bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
