import { Film, FolderInput, Loader2, Star, Trash2 } from 'lucide-react';
import type { AspectRatioMode } from '../../types/evite';

export interface AdminLibraryCardItem {
  id: string;
  name: string;
  previewUrl: string;
  svgPreview?: string;
  mediaKind: 'image' | 'video' | 'gif';
  category: string;
  subcategory?: string | null;
  aspectRatio?: AspectRatioMode;
  badgeText?: string;
  isFeatured: boolean;
  isBuiltIn?: boolean;
  isTransparentAsset?: boolean;
}

interface AdminLibraryCardProps {
  item: AdminLibraryCardItem;
  isFeaturing: boolean;
  isDeleting: boolean;
  onToggleFeature: () => void;
  onMove?: () => void;
  onDelete: () => void;
}

const CHECKERED_BG: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, rgba(148,163,184,0.16) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.16) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.16) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.16) 75%)',
  backgroundSize: '12px 12px',
  backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
};

export function AdminLibraryCard({
  item,
  isFeaturing,
  isDeleting,
  onToggleFeature,
  onMove,
  onDelete,
}: AdminLibraryCardProps) {
  const aspectContainerClass = item.isTransparentAsset
    ? 'aspect-square'
    : item.aspectRatio === '7:5'
      ? 'aspect-[7/5]'
      : item.aspectRatio === '9:16'
        ? 'aspect-[9/16] max-h-[210px] mx-auto'
        : 'aspect-[5/7]';

  return (
    <article
      data-admin-library-card={item.id}
      className="group flex flex-col justify-between overflow-hidden rounded-[16px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-2.5 transition-[border-color,box-shadow] duration-150 hover:border-[var(--iqc-gold-border)] hover:shadow-md"
    >
      {/* Thumbnail Stage */}
      <div>
        <div
          className="relative flex min-h-[145px] w-full items-center justify-center overflow-hidden rounded-[11px] bg-[var(--iqc-surface-stage)] p-1.5"
          style={item.isTransparentAsset ? CHECKERED_BG : undefined}
        >
          <div
            className={`relative w-full overflow-hidden rounded-[8px] ${aspectContainerClass}`}
          >
            {item.svgPreview ? (
              <div className="flex h-full w-full items-center justify-center bg-[#0F1C2E]/90 p-3">
                <svg
                  viewBox="0 0 84 64"
                  className="h-20 w-24 overflow-visible"
                  dangerouslySetInnerHTML={{ __html: item.svgPreview }}
                />
              </div>
            ) : item.mediaKind === 'video' ? (
              <video
                crossOrigin="anonymous"
                src={item.previewUrl}
                preload="metadata"
                loop
                muted
                playsInline
                onMouseEnter={(e) => {
                  void e.currentTarget.play().catch(() => {});
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.pause();
                  e.currentTarget.currentTime = 0;
                }}
                className={`h-full w-full ${
                  item.isTransparentAsset ? 'object-contain' : 'object-cover'
                }`}
              />
            ) : (
              <img
                src={item.previewUrl}
                alt={item.name}
                crossOrigin="anonymous"
                draggable={false}
                className={`h-full w-full ${
                  item.isTransparentAsset ? 'object-contain p-1' : 'object-cover'
                }`}
              />
            )}
          </div>

          {/* Top-Left Category Pill */}
          <span className="pointer-events-none absolute left-2 top-2 max-w-[68%] truncate rounded-full bg-[#0F1C2E]/88 px-2 py-0.5 text-[10px] font-semibold text-[#FBF4E8] backdrop-blur-xs">
            {item.subcategory
              ? `${item.category} › ${item.subcategory}`
              : item.category}
          </span>

          {/* Top-Right Built-In Badge */}
          {item.isBuiltIn && (
            <span className="pointer-events-none absolute right-2 top-2 rounded-full border border-[#F3D89B]/45 bg-[#0F1C2E]/90 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#F3D89B] backdrop-blur-xs">
              Built-in
            </span>
          )}

          {/* Bottom-Left Badges (Video/GIF + Aspect Ratio + Custom Badge) */}
          <div className="pointer-events-none absolute bottom-2 left-2 flex flex-wrap items-center gap-1">
            {item.mediaKind !== 'image' && (
              <span className="inline-flex items-center gap-0.5 rounded bg-black/80 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-white">
                <Film className="h-2.5 w-2.5 text-[#F3D89B]" />
                {item.mediaKind === 'video' ? 'VIDEO' : 'GIF'}
              </span>
            )}
            {item.aspectRatio && !item.isTransparentAsset && (
              <span className="rounded bg-black/75 px-1.5 py-0.5 text-[9.5px] font-bold tracking-wide text-[#F3D89B]">
                {item.aspectRatio}
              </span>
            )}
            {item.badgeText && (
              <span className="rounded bg-black/75 px-1.5 py-0.5 text-[9.5px] font-semibold text-white">
                {item.badgeText}
              </span>
            )}
          </div>
        </div>

        {/* Asset Title */}
        <div className="mt-2.5 px-0.5">
          <h4
            className="truncate text-[13.5px] font-semibold text-[var(--iqc-text)]"
            title={item.name}
          >
            {item.name}
          </h4>
        </div>
      </div>

      {/* Bottom Action Bar: Protected Built-In Preset vs. Full Star / Move / Trash */}
      <div className="mt-2.5 flex items-center gap-1.5 border-t border-[var(--iqc-divider)] pt-2">
        {item.isBuiltIn ? (
          <div className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-[9px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] px-2.5 text-[11px] font-medium text-[var(--iqc-text-muted)]">
            <span>Studio Default</span>
            <span className="font-semibold uppercase tracking-wide text-[var(--iqc-accent-text)]">
              {item.badgeText || 'Active'}
            </span>
          </div>
        ) : (
          <>
            <button
              type="button"
              disabled={isFeaturing}
              onClick={onToggleFeature}
              aria-label={
                item.isFeatured
                  ? `Unfeature ${item.name}`
                  : `Feature ${item.name} in Spotlight`
              }
              title={item.isFeatured ? 'Featured in Spotlight' : 'Feature in Spotlight'}
              className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-[9px] border px-2 text-[11.5px] font-semibold transition-colors ${
                item.isFeatured
                  ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)]'
              } disabled:opacity-60`}
            >
              {isFeaturing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Star className={`h-3.5 w-3.5 ${item.isFeatured ? 'fill-current' : ''}`} />
              )}
              <span className="hidden sm:inline">
                {item.isFeatured ? 'Featured' : 'Star'}
              </span>
            </button>

            {onMove && (
              <button
                type="button"
                onClick={onMove}
                aria-label={`Move ${item.name} category`}
                title="Move Category"
                className="inline-flex min-h-[38px] w-10 shrink-0 items-center justify-center rounded-[9px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)]"
              >
                <FolderInput className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              disabled={isDeleting}
              onClick={onDelete}
              aria-label={`Delete ${item.name}`}
              title="Delete Permanently"
              className="inline-flex min-h-[38px] w-10 shrink-0 items-center justify-center rounded-[9px] border border-red-500/40 bg-red-500/10 text-red-400 transition-colors hover:bg-red-600 hover:text-white disabled:opacity-60"
            >
              {isDeleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
            </button>
          </>
        )}
      </div>
    </article>
  );
}
