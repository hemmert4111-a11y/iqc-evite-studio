import {
  Bookmark,
  CloudUpload,
  Copy,
  Download,
  Frame,
  Layers,
  Lock,
  Sparkles,
  Sticker,
  Trash2,
  Wand2,
} from 'lucide-react';
import type { SavedArtistDraft } from '../../types/artistPad';
import {
  canDownloadFiles,
  LOCKED_DOWNLOAD_LABEL,
  type DownloadAccessState,
} from '../../utils/downloadGate';

interface ArtistExportBarProps {
  actionBusy: boolean;
  actionStatus: string | null;
  draftWarning?: string | null;
  downloadAccess: DownloadAccessState;
  onRequestUnlockCheckout: () => void;
  isAdminSignedIn: boolean;
  savedDrafts: SavedArtistDraft[];
  onRunAction: (label: string, fn: () => Promise<void>) => Promise<void>;
  onUseAsCardBackground: () => Promise<void>;
  onSendAsPictureFrame: () => Promise<void>;
  onSaveAsTransparentElement: (kind: 'element' | 'sticker') => Promise<void>;
  onDownloadHighResPng: () => Promise<void>;
  onDownloadTransparentPng: () => Promise<void>;
  onSaveDraftLocally: () => Promise<void>;
  onLoadDraft: (draft: SavedArtistDraft) => void;
  onDuplicateDraft: (draft: SavedArtistDraft) => void;
  onDeleteDraft: (id: string) => void;
  onAdminPublishArtwork?: (
    target: 'template' | 'frame' | 'element' | 'sticker'
  ) => Promise<void>;
}

export function ArtistExportBar({
  actionBusy,
  actionStatus,
  draftWarning,
  downloadAccess,
  onRequestUnlockCheckout,
  isAdminSignedIn,
  savedDrafts,
  onRunAction,
  onUseAsCardBackground,
  onSendAsPictureFrame,
  onSaveAsTransparentElement,
  onDownloadHighResPng,
  onDownloadTransparentPng,
  onSaveDraftLocally,
  onLoadDraft,
  onDuplicateDraft,
  onDeleteDraft,
  onAdminPublishArtwork,
}: ArtistExportBarProps) {
  const canDownload = canDownloadFiles(downloadAccess);

  return (
    <div className="space-y-3 border-t border-[var(--iqc-divider)] pt-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--iqc-accent-text)]">
          Send to E-Vite Studio &amp; Pro Exports
        </span>
        {!canDownload && (
          <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--iqc-text-muted)]">
            <Lock className="h-3 w-3 text-[var(--iqc-accent-text)]" />
            Downloads require unlock
          </span>
        )}
      </div>

      {/* Primary Send-to-Studio Actions */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={actionBusy}
          onClick={() =>
            void onRunAction(
              'Applied artwork as your E-Vite Card Background!',
              onUseAsCardBackground
            )
          }
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] bg-[var(--iqc-accent)] px-3 text-[12.5px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          Use as Card Background
        </button>

        <button
          type="button"
          disabled={actionBusy}
          onClick={() =>
            void onRunAction(
              'Sent artwork to your E-Vite as a resizable Picture Frame!',
              onSendAsPictureFrame
            )
          }
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3 text-[12.5px] font-semibold text-[var(--iqc-text)] transition-colors hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)] disabled:opacity-60"
        >
          <Frame className="h-4 w-4 shrink-0 text-[var(--iqc-accent-text)]" />
          Send as Picture Frame
        </button>

        <button
          type="button"
          disabled={actionBusy}
          onClick={() =>
            void onRunAction(
              'Saved & added to your E-Vite as a Transparent Element!',
              () => onSaveAsTransparentElement('element')
            )
          }
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] disabled:opacity-60"
        >
          <Wand2 className="h-4 w-4 shrink-0 text-[var(--iqc-accent-text)]" />
          Save &amp; Add as Element
        </button>

        <button
          type="button"
          disabled={actionBusy}
          onClick={() =>
            void onRunAction(
              'Saved & added to your E-Vite as a Transparent Sticker!',
              () => onSaveAsTransparentElement('sticker')
            )
          }
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] disabled:opacity-60"
        >
          <Sticker className="h-4 w-4 shrink-0 text-[var(--iqc-accent-text)]" />
          Save &amp; Add as Sticker
        </button>
      </div>

      {/* Save Multi-Layer Draft + Direct PNG Downloads (gated by centralized downloadAccess) */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <button
          type="button"
          disabled={actionBusy}
          onClick={() =>
            void onRunAction(
              'Saved full multi-layer Artist Pad draft locally!',
              onSaveDraftLocally
            )
          }
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] disabled:opacity-60"
        >
          <Bookmark className="h-4 w-4 shrink-0 text-[var(--iqc-accent-text)]" />
          Save Draft
        </button>

        {canDownload ? (
          <>
            <button
              type="button"
              disabled={actionBusy}
              title="Download flattened high-res PNG to your device"
              onClick={() =>
                void onRunAction('Downloaded High-Res PNG!', onDownloadHighResPng)
              }
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[11.5px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5 shrink-0 text-[var(--iqc-accent-text)]" />
              High-Res PNG
            </button>

            <button
              type="button"
              disabled={actionBusy}
              title="Download transparent-background PNG to your device"
              onClick={() =>
                void onRunAction(
                  'Downloaded Transparent PNG!',
                  onDownloadTransparentPng
                )
              }
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[11.5px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5 shrink-0 text-[var(--iqc-accent-text)]" />
              Transparent PNG
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={actionBusy}
            onClick={onRequestUnlockCheckout}
            title={LOCKED_DOWNLOAD_LABEL}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-accent-text)] transition-colors hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)] sm:col-span-2"
          >
            <Lock className="h-3.5 w-3.5 shrink-0" />
            {LOCKED_DOWNLOAD_LABEL}
          </button>
        )}
      </div>

      {/* Admin Quick Publish to Supabase */}
      {isAdminSignedIn && onAdminPublishArtwork && (
        <div className="space-y-1.5 rounded-[12px] border border-[var(--iqc-teal-border)]/70 bg-[var(--iqc-teal-bg)]/45 p-2.5">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--iqc-teal-text)]">
            Admin Quick Publish to Supabase
          </span>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {(
              [
                { target: 'template', label: 'Template' },
                { target: 'frame', label: 'Frame' },
                { target: 'element', label: 'Element' },
                { target: 'sticker', label: 'Sticker' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.target}
                type="button"
                disabled={actionBusy}
                onClick={() =>
                  void onRunAction(
                    `Published artwork to Supabase ${btn.label}s!`,
                    () => onAdminPublishArtwork(btn.target)
                  )
                }
                className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-[8px] border border-[var(--iqc-teal-border)] bg-[var(--iqc-surface)] px-2 text-[11px] font-semibold text-[var(--iqc-teal-text)] hover:bg-[var(--iqc-teal-bg)] disabled:opacity-55"
              >
                <CloudUpload className="h-3.5 w-3.5 shrink-0" />
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {actionStatus && (
        <p className="text-[12px] font-medium text-[var(--iqc-teal-text)]">
          {actionStatus}
        </p>
      )}
      {draftWarning && (
        <p role="alert" className="text-[11.5px] font-medium text-[var(--iqc-accent-text)]">
          {draftWarning}
        </p>
      )}

      {/* Multi-Layer Saved Artist Drafts Project Manager */}
      {savedDrafts.length > 0 && (
        <div className="space-y-2 pt-1">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--iqc-text-muted)]">
            Saved Drafts ({savedDrafts.length})
          </span>
          <div className="max-h-[220px] space-y-1.5 overflow-y-auto pr-0.5">
            {savedDrafts.map((d) => {
              const layerCount = d.version === 2 && d.layers ? d.layers.length : 1;
              const dateLabel = (() => {
                try {
                  return new Date(d.savedAt).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                } catch {
                  return '';
                }
              })();
              return (
                <div
                  key={d.id}
                  className="flex items-center gap-2 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/75 p-1.5"
                >
                  <img
                    src={d.dataUrl}
                    alt={d.name}
                    draggable={false}
                    className="h-12 w-9 shrink-0 rounded-[6px] border border-[var(--iqc-border-strong)] bg-slate-900/40 object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12px] font-semibold text-[var(--iqc-text)]">
                      {d.name}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--iqc-text-muted)]">
                      {dateLabel && <span>{dateLabel}</span>}
                      <span className="inline-flex items-center gap-0.5 rounded bg-[var(--iqc-surface)] px-1.5 py-0.25 font-semibold text-[var(--iqc-accent-text)]">
                        <Layers className="h-2.5 w-2.5" />
                        {layerCount}L
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onLoadDraft(d)}
                      aria-label={`Load draft ${d.name}`}
                      className="min-h-[38px] rounded-[8px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2.5 text-[11px] font-semibold text-[var(--iqc-accent-text)] hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateDraft(d)}
                      aria-label={`Duplicate draft ${d.name}`}
                      title="Duplicate draft"
                      className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDraft(d.id)}
                      aria-label={`Delete draft ${d.name}`}
                      title="Delete draft"
                      className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] text-[var(--iqc-oxblood-text)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
