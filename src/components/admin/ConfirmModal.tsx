interface ConfirmModalProps {
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}

export function ConfirmModal({
  title,
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
  busy = false,
}: ConfirmModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[var(--color-ink)]/70 p-4"
      onClick={onCancel}
    >
      <div
        className="max-w-md w-full paper-sheet p-6 sm:p-8 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="font-label text-xs uppercase tracking-[0.16em] text-[var(--color-rust)]">
          Confirm Action
        </p>
        <h3 className="font-headline text-2xl font-bold leading-snug">{title}</h3>
        <p className="font-body text-sm leading-relaxed text-[var(--color-ink-muted)]">{message}</p>
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--color-rule)]">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="font-label text-xs uppercase tracking-[0.12em] px-4 py-2.5 border border-[var(--color-ink)] hover:bg-[var(--color-surface)] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="font-label text-xs uppercase tracking-[0.12em] px-4 py-2.5 bg-[var(--color-rust)] text-[var(--color-cream)] border border-[var(--color-rust)] hover:bg-[var(--color-ink)] hover:border-[var(--color-ink)] transition-colors disabled:opacity-50"
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
