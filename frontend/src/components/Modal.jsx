import { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';
import { useDialogFocus } from '../lib/useDialogFocus';

/** Render only while open. Portalled so page spacing utilities cannot shift it. */
export default function Modal({ title, description, onClose, children }) {
  const panelRef = useRef(null);
  const id = useId();
  useDialogFocus(panelRef, true, onClose);

  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
      <div
        className="fixed inset-0 bg-brand-obsidian/60"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={description ? `${id}-description` : undefined}
        tabIndex={-1}
        className="relative w-full max-w-lg rounded-3xl border border-brand-line bg-white p-6 text-brand-obsidian shadow-xl outline-none"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={`${id}-title`} className="text-lg font-extrabold">
              {title}
            </h2>
            {description && (
              <p
                id={`${id}-description`}
                className="mt-1 text-sm text-slate-600"
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-brand-muted transition hover:bg-brand-sageLight hover:text-brand-obsidian"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
}) {
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    setBusy(true);
    await onConfirm();
    onClose();
  };

  return (
    <Modal title={title} description={description} onClose={onClose}>
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-brand-line px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-brand-paper"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-coralInk px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-coralDeep disabled:opacity-60"
        >
          {busy && <Loader2 size={15} className="animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
