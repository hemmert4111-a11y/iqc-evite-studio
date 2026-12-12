import { useEffect, useState } from 'react';
import { Loader2, Sparkles, Wand2, X } from 'lucide-react';
import type { CustomItemKind } from '../../types/evite';
import type { AssetArtStyleId } from '../../utils/assetArtStyles';
import { ArtStylePicker } from '../shared/ArtStylePicker';

export interface RestyleTargetItem {
  name: string;
  previewSvgMarkup?: string;
  previewViewBox?: string;
  previewImageUrl?: string;
}

interface ElementRestylePopoverProps {
  item: RestyleTargetItem | null;
  itemKind: CustomItemKind;
  initialStyleId?: AssetArtStyleId;
  onClose: () => void;
  onRestyle: (
    item: RestyleTargetItem,
    styleId: AssetArtStyleId,
    customStyleText: string
  ) => Promise<void>;
}

export function ElementRestylePopover({
  item,
  itemKind,
  initialStyleId = 'watercolor',
  onClose,
  onRestyle,
}: ElementRestylePopoverProps) {
  const [styleId, setStyleId] = useState<AssetArtStyleId>(initialStyleId);
  const [customStyleText, setCustomStyleText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;
    setStyleId(initialStyleId === 'line-art' ? 'watercolor' : initialStyleId);
    setCustomStyleText('');
    setBusy(false);
    setError(null);
  }, [item, initialStyleId]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, busy, onClose]);

  if (!item) return null;

  const singular = itemKind === 'sticker' ? 'Sticker' : 'Element';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (styleId === 'custom' && !customStyleText.trim()) {
      setError('Please describe your custom style (e.g., "chalkboard art" or "origami").');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onRestyle(item, styleId, customStyleText);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Could not restyle ${singular.toLowerCase()}. Please try again.`
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="restyle-element-modal-title"
      onClick={() => {
        if (!busy) onClose();
      }}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-sm"
    >
      <div
        data-restyle-popover="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] rounded-[20px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)] p-5 shadow-2xl"
      >
        <div className="mb-3.5 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]">
              <Wand2 className="h-5 w-5" />
            </span>
            <div>
              <h3
                id="restyle-element-modal-title"
                className="font-iqc-display text-[17px] font-semibold text-[var(--iqc-text)]"
              >
                One-Click Restyle {singular}
              </h3>
              <p className="text-[12px] text-[var(--iqc-text-muted)]">
                Transform this line-art asset into any artistic style
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close restyle dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Source Asset Preview */}
        <div className="mb-4 flex items-center gap-3 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-2.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[var(--iqc-surface-stage)] p-1.5 text-[var(--iqc-accent-text)]">
            {item.previewSvgMarkup && item.previewViewBox ? (
              <svg
                viewBox={item.previewViewBox}
                className="h-11 w-11"
                dangerouslySetInnerHTML={{ __html: item.previewSvgMarkup }}
              />
            ) : item.previewImageUrl ? (
              <img
                src={item.previewImageUrl}
                alt={item.name}
                crossOrigin="anonymous"
                draggable={false}
                className="max-h-full max-w-full object-contain"
              />
            ) : null}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-semibold text-[var(--iqc-text)]">
              {item.name}
            </div>
            <div className="text-[11.5px] text-[var(--iqc-text-muted)]">
              Generates a new transparent restyled version (original stays intact)
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <ArtStylePicker
            compact
            value={styleId}
            customStyleText={customStyleText}
            onChangeStyle={(next) => {
              if (next !== 'none') setStyleId(next);
            }}
            onChangeCustomStyle={setCustomStyleText}
            label="Choose New Style"
            selectId="restyle-art-style-select"
          />

          {error && (
            <div
              role="alert"
              className="rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 py-2 text-[12px] text-[var(--iqc-oxblood-text)]"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="inline-flex min-h-[42px] items-center justify-center rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-4 text-[12.5px] font-semibold text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              data-confirm-restyle-btn="true"
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[10px] bg-[var(--iqc-accent)] px-4 text-[12.5px] font-bold text-[var(--iqc-on-accent)] shadow-sm transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-60"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Restyling...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Restyle with AI
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
