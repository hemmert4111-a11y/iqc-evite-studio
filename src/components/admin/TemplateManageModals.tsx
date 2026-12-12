import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Film,
  FolderInput,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import type {
  EviteTemplate,
  HolidaySubcategory,
  StudioMainCategory,
} from '../../types/evite';
import {
  MAJOR_HOLIDAY_SUBCATEGORIES,
  MINOR_HOLIDAY_SUBCATEGORIES,
  normalizeHolidaySubcategory,
  normalizeStudioCategory,
  STUDIO_MAIN_CATEGORIES,
} from '../../data/categories';
import { detectMediaTypeFromUrl } from '../../utils/mediaUtils';

interface TemplateCategoryMoveModalProps {
  template: EviteTemplate | null;
  onClose: () => void;
  onConfirmMove: (
    template: EviteTemplate,
    nextCategory: StudioMainCategory,
    nextSubcategory: HolidaySubcategory | null
  ) => Promise<void>;
}

export function TemplateCategoryMoveModal({
  template,
  onClose,
  onConfirmMove,
}: TemplateCategoryMoveModalProps) {
  const [category, setCategory] = useState<StudioMainCategory>('Holidays');
  const [subcategory, setSubcategory] = useState<HolidaySubcategory>('Christmas');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!template) return;
    const normCat = normalizeStudioCategory(template.category);
    setCategory(normCat);
    setSubcategory(normalizeHolidaySubcategory(template.subcategory) ?? 'Christmas');
    setError(null);
    setIsSaving(false);
  }, [template]);

  useEffect(() => {
    if (!template) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [template, isSaving, onClose]);

  if (!template) return null;

  const mediaType = detectMediaTypeFromUrl(template.imageUrl, template.mediaType);
  const currentCat = normalizeStudioCategory(template.category);
  const currentSub =
    currentCat === 'Holidays'
      ? normalizeHolidaySubcategory(template.subcategory)
      : null;
  const targetSub = category === 'Holidays' ? subcategory : null;
  const isUnchanged = category === currentCat && targetSub === currentSub;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      await onConfirmMove(template, category, targetSub);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to move template category.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="move-template-modal-title"
      onClick={() => {
        if (!isSaving) onClose();
      }}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] rounded-[20px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]">
              <FolderInput className="h-5 w-5" />
            </span>
            <div>
              <h3
                id="move-template-modal-title"
                className="font-iqc-display text-[17px] font-semibold text-[var(--iqc-text)]"
              >
                Move Template Category
              </h3>
              <p className="text-[12px] text-[var(--iqc-text-muted)]">
                Reassign where this template appears in the studio
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Close move category dialog"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Template Preview Strip */}
        <div className="mb-4 flex items-center gap-3 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-2.5">
          <div className="relative aspect-[5/7] w-12 shrink-0 overflow-hidden rounded-[8px] bg-[var(--iqc-surface-stage)]">
            {mediaType === 'video' ? (
              <video
                src={template.imageUrl}
                muted
                playsInline
                preload="metadata"
                className="h-full w-full object-cover"
              />
            ) : (
              <img
                src={template.imageUrl}
                alt={template.name}
                crossOrigin="anonymous"
                className="h-full w-full object-cover"
              />
            )}
            {mediaType !== 'image' && (
              <span className="absolute bottom-0.5 left-0.5 rounded bg-black/75 p-0.5 text-white">
                <Film className="h-2.5 w-2.5 text-[#F3D89B]" />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-semibold text-[var(--iqc-text)]">
              {template.name}
            </div>
            <div className="truncate text-[12px] text-[var(--iqc-text-muted)]">
              Current:{' '}
              <span className="font-medium text-[var(--iqc-accent-text)]">
                {currentSub ? `${currentCat} › ${currentSub}` : currentCat}
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="move-template-category"
              className="mb-1.5 block text-[13px] font-semibold text-[var(--iqc-text)]"
            >
              Destination Category
            </label>
            <select
              id="move-template-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as StudioMainCategory)}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[13.5px] font-medium text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none"
            >
              {STUDIO_MAIN_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {category === 'Holidays' ? (
            <div>
              <label
                htmlFor="move-template-subcategory"
                className="mb-1.5 block text-[13px] font-semibold text-[var(--iqc-text)]"
              >
                Holiday Sub-Category
              </label>
              <select
                id="move-template-subcategory"
                value={subcategory}
                onChange={(e) =>
                  setSubcategory(e.target.value as HolidaySubcategory)
                }
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[13.5px] font-medium text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none"
              >
                <optgroup label="Major Holidays">
                  {MAJOR_HOLIDAY_SUBCATEGORIES.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Minor & Seasonal">
                  {MINOR_HOLIDAY_SUBCATEGORIES.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          ) : (
            currentCat === 'Holidays' && (
              <p className="rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3 py-2 text-[12px] text-[var(--iqc-text-muted)]">
                Moving out of Holidays will automatically clear the{' '}
                <strong className="text-[var(--iqc-text)]">
                  {currentSub ?? 'holiday'}
                </strong>{' '}
                sub-category so it no longer appears under Holidays.
              </p>
            )
          )}

          {error && (
            <div
              role="alert"
              className="rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 py-2 text-[12.5px] text-[var(--iqc-oxblood-text)]"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-4 text-[13px] font-semibold text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || isUnchanged}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] bg-[var(--iqc-accent)] px-4 text-[13px] font-semibold text-[var(--iqc-on-accent)] transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Moving...
                </>
              ) : (
                <>
                  <FolderInput className="h-4 w-4" />
                  Save &amp; Move
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface TemplateDeleteConfirmModalProps {
  template: EviteTemplate | null;
  onClose: () => void;
  onConfirmDelete: (template: EviteTemplate) => Promise<void>;
}

export function TemplateDeleteConfirmModal({
  template,
  onClose,
  onConfirmDelete,
}: TemplateDeleteConfirmModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!template) return;
    setIsDeleting(false);
    setError(null);
  }, [template]);

  useEffect(() => {
    if (!template) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [template, isDeleting, onClose]);

  if (!template) return null;

  const mediaType = detectMediaTypeFromUrl(template.imageUrl, template.mediaType);

  const handleConfirm = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    setError(null);
    try {
      await onConfirmDelete(template);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete template.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-template-modal-title"
      onClick={() => {
        if (!isDeleting) onClose();
      }}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] rounded-[20px] border border-red-500/40 bg-[var(--iqc-surface)] p-5 shadow-2xl"
      >
        <div className="mb-3.5 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-red-500/40 bg-red-500/15 text-red-400">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <h3
                id="delete-template-modal-title"
                className="font-iqc-display text-[17px] font-semibold text-[var(--iqc-text)]"
              >
                Delete Template?
              </h3>
              <p className="text-[12px] text-[var(--iqc-text-muted)]">
                Delete this template permanently? This cannot be undone.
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

        {/* Template Preview Strip */}
        <div className="mb-4 flex items-center gap-3 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-2.5">
          <div className="relative aspect-[5/7] w-12 shrink-0 overflow-hidden rounded-[8px] bg-[var(--iqc-surface-stage)]">
            {mediaType === 'video' ? (
              <video
                src={template.imageUrl}
                muted
                playsInline
                preload="metadata"
                className="h-full w-full object-cover"
              />
            ) : (
              <img
                src={template.imageUrl}
                alt={template.name}
                crossOrigin="anonymous"
                className="h-full w-full object-cover"
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-semibold text-[var(--iqc-text)]">
              {template.name}
            </div>
            <div className="truncate text-[12px] text-[var(--iqc-accent-text)]">
              {template.subcategory
                ? `${template.category} › ${template.subcategory}`
                : template.category}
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
