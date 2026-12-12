import { useState } from 'react';
import {
  CheckCircle2,
  Film,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';

interface AdminDropzoneProps {
  label: string;
  helperText: string;
  accept: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  previewUrl: string | null;
  previewKind?: 'image' | 'video' | 'gif';
  fileName?: string | null;
  fileSizeBytes?: number | null;
  isTransparentPreview?: boolean;
  onSelectFile: (file: File) => void;
  onClearFile: () => void;
}

const CHECKERED_PREVIEW: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, rgba(148,163,184,0.16) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.16) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.16) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.16) 75%)',
  backgroundSize: '12px 12px',
  backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
};

function formatFileSize(bytes?: number | null): string {
  if (!bytes || !Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminAssetDropzone({
  label,
  helperText,
  accept,
  inputRef,
  previewUrl,
  previewKind = 'image',
  fileName,
  fileSizeBytes,
  isTransparentPreview = false,
  onSelectFile,
  onClearFile,
}: AdminDropzoneProps) {
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-bold uppercase tracking-[0.07em] text-[var(--iqc-accent-text)]">
          Step 1 · {label}
        </span>
        {previewUrl && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--iqc-teal-border)] bg-[var(--iqc-teal-bg)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--iqc-teal-text)]">
            <CheckCircle2 className="h-3 w-3" />
            Ready
          </span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) onSelectFile(picked);
        }}
        className="sr-only"
        aria-label={label}
      />

      {previewUrl ? (
        <div className="flex items-center gap-3 rounded-[14px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-input-bg)] p-2.5">
          <div
            className="relative flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[9px] bg-[var(--iqc-surface-stage)]"
            style={isTransparentPreview ? CHECKERED_PREVIEW : undefined}
          >
            {previewKind === 'video' ? (
              <video
                src={previewUrl}
                muted
                loop
                autoPlay
                playsInline
                className="h-full w-full object-cover"
              />
            ) : (
              <img
                src={previewUrl}
                alt={fileName || 'Selected asset preview'}
                className={`h-full w-full ${
                  isTransparentPreview ? 'object-contain p-1' : 'object-cover'
                }`}
              />
            )}
            {previewKind !== 'image' && (
              <span className="absolute bottom-1 left-1 rounded bg-black/75 p-0.5 text-white">
                <Film className="h-2.5 w-2.5 text-[#F3D89B]" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="truncate text-[13px] font-semibold text-[var(--iqc-text)]">
              {fileName || 'Selected artwork'}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--iqc-text-muted)]">
              {fileSizeBytes ? <span>{formatFileSize(fileSizeBytes)}</span> : null}
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="font-semibold text-[var(--iqc-accent-text)] underline-offset-2 hover:underline"
              >
                Replace file
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClearFile}
            aria-label="Remove selected file"
            title="Remove file"
            className="inline-flex min-h-[38px] items-center gap-1 rounded-[9px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-2.5 text-[11.5px] font-semibold text-[var(--iqc-oxblood-text)] transition-colors hover:bg-red-600 hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            if (!isDraggingOver) setIsDraggingOver(true);
          }}
          onDragEnter={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingOver(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) onSelectFile(dropped);
          }}
          className={`flex min-h-[112px] w-full flex-col items-center justify-center gap-2 rounded-[14px] border-2 border-dashed p-4 text-center transition-all duration-150 ${
            isDraggingOver
              ? 'scale-[1.01] border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)]/55'
              : 'border-[var(--iqc-gold-border)] bg-[var(--iqc-input-bg)]/70 hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-gold-bg)]/25'
          }`}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]">
            <Upload className="h-4.5 w-4.5" />
          </span>
          <div className="space-y-0.5">
            <div className="text-[13px] font-semibold text-[var(--iqc-text)]">
              Click or drag &amp; drop file here
            </div>
            <div className="text-[11.5px] text-[var(--iqc-text-muted)]">
              {helperText}
            </div>
          </div>
        </button>
      )}
    </div>
  );
}

interface AdminPublishButtonProps {
  label?: string;
  loadingLabel?: string;
  loading: boolean;
  disabled?: boolean;
}

export function AdminPublishButton({
  label = 'Publish to Studio',
  loadingLabel = 'Publishing to Studio...',
  loading,
  disabled = false,
}: AdminPublishButtonProps) {
  return (
    <div className="space-y-1.5 pt-1">
      <span className="block text-[11px] font-bold uppercase tracking-[0.07em] text-[var(--iqc-text-muted)]">
        Step 3 · Publish
      </span>
      <button
        type="submit"
        disabled={loading || disabled}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--iqc-accent)] px-4 py-3 text-[14px] font-bold text-[var(--iqc-on-accent)] shadow-[var(--iqc-shadow-cta)] transition-[background-color,transform] duration-150 hover:bg-[var(--iqc-accent-hover)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 className="h-4.5 w-4.5 animate-spin" />
            {loadingLabel}
          </>
        ) : (
          <>
            <Upload className="h-4.5 w-4.5" />
            {label}
          </>
        )}
      </button>
    </div>
  );
}
