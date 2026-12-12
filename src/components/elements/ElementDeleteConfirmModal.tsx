import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Trash2, X } from 'lucide-react';
import type { SavedCustomElement } from '../../types/evite';

interface ElementDeleteConfirmModalProps {
  item: SavedCustomElement | null;
  singularLabel: string;
  onClose: () => void;
  onConfirmDelete: (item: SavedCustomElement) => Promise<void> | void;
}

export function ElementDeleteConfirmModal({
  item,
  singularLabel,
  onClose,
  onConfirmDelete,
}: ElementDeleteConfirmModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;
    setIsDeleting(false);
    setError(null);
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, isDeleting, onClose]);

  if (!item) return null;

  const isSupabaseItem = Boolean(item.fromSupabase);
  const categoryLabel = item.subcategory
    ? `${item.category} › ${item.subcategory}`
    : item.category;

  const handleConfirm = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    setError(null);
    try {
      await onConfirmDelete(item);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Failed to delete ${singularLabel.toLowerCase()}.`
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-element-modal-title"
      onClick={() => {
        if (!isDeleting) onClose();
      }}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[400px] rounded-[20px] border border-red-500/40 bg-[var(--iqc-surface)] p-5 shadow-2xl"
      >
        <div className="mb-3.5 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-red-500/40 bg-red-500/15 text-red-400">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <h3
                id="delete-element-modal-title"
                className="font-iqc-display text-[17px] font-semibold text-[var(--iqc-text)]"
              >
                Delete Saved {singularLabel}?
              </h3>
              <p className="text-[12px] text-[var(--iqc-text-muted)]">
                Delete this {isSupabaseItem ? 'published' : 'saved'}{' '}
                {singularLabel.toLowerCase()} from{' '}
                <strong className="text-[var(--iqc-text)]">{categoryLabel}</strong>?
                This cannot be undone.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            aria-label="Close delete confirmation"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Item Preview */}
        <div className="mb-4 flex items-center gap-3 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-2.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[var(--iqc-surface-stage)] p-1.5">
            {item.mediaType === 'video' ? (
              <video
                src={item.elementUrl}
                muted
                playsInline
                autoPlay
                loop
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <img
                src={item.elementUrl}
                alt={item.name}
                crossOrigin="anonymous"
                draggable={false}
                className="max-h-full max-w-full object-contain"
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-semibold text-[var(--iqc-text)]">
              {item.name}
            </div>
            <div className="truncate text-[12px] text-[var(--iqc-accent-text)]">
              {categoryLabel}
              {isSupabaseItem ? ' • Published Library' : ' • Saved Locally'}
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-3 rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 py-2 text-[12.5px] text-[var(--iqc-oxblood-text)]"
          >
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-4 text-[13px] font-semibold text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            data-confirm-delete-element="true"
            disabled={isDeleting}
            onClick={() => void handleConfirm()}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-red-500/70 bg-red-600 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
          >
            {isDeleting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4" />
                Delete Permanently
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
