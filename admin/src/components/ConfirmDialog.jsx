import { useId } from 'react';
import Modal from './Modal';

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
  const titleId = useId();
  const descriptionId = useId();
  if (!isOpen) return null;

  return (
    <Modal labelledBy={titleId} describedBy={descriptionId} onClose={onCancel} className="w-full max-w-md">
      <div className="p-6 space-y-5">
        <div className="space-y-2">
          <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
          <p id={descriptionId} className="text-sm text-[var(--text-secondary)] leading-relaxed">{message}</p>
        </div>
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
          <button type="button" onClick={onCancel} className="min-h-[44px] px-4 admin-btn-secondary text-sm font-medium">
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} className={`min-h-[44px] px-4 text-sm font-semibold ${destructive ? 'admin-btn-danger' : 'admin-btn-primary'}`}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ConfirmDialog;
