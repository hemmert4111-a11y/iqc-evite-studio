import { AlertTriangle, Trash2, X } from 'lucide-react';
import type { EviteTemplate } from '../../types/evite';

interface SavedTemplateDeleteModalProps {
  template: EviteTemplate | null;
  onClose: () => void;
  onConfirmDelete: (template: EviteTemplate) => void;
}

export function SavedTemplateDeleteModal({
  template,
  onClose,
  onConfirmDelete,
}: SavedTemplateDeleteModalProps) {
  if (!template) return null;

  const categoryLabel = template.subcategory
    ? `${template.category} › ${template.subcategory}`
    : template.category;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="saved-template-delete-title"
      data-saved-template-delete-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[380px] space-y-4 rounded-[20px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] p-5 shadow-[var(--iqc-shadow-panel)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-red-400/40 bg-red-500/15 text-red-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="saved-template-delete-title"
                className="text-[15px] font-semibold text-[var(--iqc-text)]"
              >
                Delete Saved Background?
              </h2>
              <p className="text-[12px] text-[var(--iqc-text-muted)]">
                This cannot be undone.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel delete"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--iqc-text-muted)] hover:bg-[var(--iqc-input-bg)] hover:text-[var(--iqc-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-3 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-2.5">
          <div className="h-16 w-12 shrink-0 overflow-hidden rounded-[8px] border border-[var(--iqc-border)] bg-black/20">
            {template.mediaType === 'video' ? (
              <video
                src={template.imageUrl}
                muted
                playsInline
                className="h-full w-full object-cover"
              />
            ) : (
              <img
                src={template.imageUrl}
                alt={template.name}
                className="h-full w-full object-cover"
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-[var(--iqc-text)]">
              {template.name}
            </p>
            <p className="mt-0.5 text-[11.5px] text-[var(--iqc-text-muted)]">
              Delete this saved background from{' '}
              <strong className="text-[var(--iqc-text)]">{categoryLabel}</strong>?
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-4 text-[13px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)]"
          >
            Cancel
          </button>
          <button
            type="button"
            data-confirm-delete-saved-template="true"
            onClick={() => onConfirmDelete(template)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[10px] bg-red-600 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-red-700"
          >
            <Trash2 className="h-4 w-4" />
            Delete Permanently
          </button>
        </div>
      </div>
    </div>
  );
}
