import { Loader2 } from 'lucide-react';

export type LazyFallbackVariant = 'modal' | 'panel' | 'canvas';

interface LazyLoadingFallbackProps {
  variant: LazyFallbackVariant;
  label?: string;
}

const DEFAULT_LABELS: Record<LazyFallbackVariant, string> = {
  modal: 'Opening Admin Studio...',
  panel: 'Loading AI Artist Tools...',
  canvas: 'Preparing Artist Canvas...',
};

export function LazyLoadingFallback({
  variant,
  label,
}: LazyLoadingFallbackProps) {
  const displayLabel = label ?? DEFAULT_LABELS[variant];

  if (variant === 'modal') {
    return (
      <div
        role="status"
        aria-live="polite"
        data-lazy-fallback="modal"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      >
        <div className="flex w-full max-w-[340px] flex-col items-center gap-3 rounded-[20px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)] px-6 py-8 text-center shadow-[var(--iqc-shadow-panel)]">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)]">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--iqc-accent-text)]" />
          </div>
          <p className="text-[14px] font-semibold text-[var(--iqc-text)]">
            {displayLabel}
          </p>
          <p className="text-[12px] text-[var(--iqc-text-muted)]">
            Loading studio tools &amp; library...
          </p>
        </div>
      </div>
    );
  }

  if (variant === 'panel') {
    return (
      <div
        role="status"
        aria-live="polite"
        data-lazy-fallback="panel"
        className="flex min-h-[540px] flex-col gap-4 rounded-[24px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-5 shadow-[var(--iqc-shadow-panel)]"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)]">
            <Loader2 className="h-4.5 w-4.5 animate-spin text-[var(--iqc-accent-text)]" />
          </div>
          <div>
            <p className="text-[14px] font-semibold text-[var(--iqc-text)]">
              {displayLabel}
            </p>
            <p className="text-[11.5px] text-[var(--iqc-text-muted)]">
              Loading brushes, layers &amp; studio palette...
            </p>
          </div>
        </div>

        {/* Subtle themed skeleton rows matching left sidebar dimensions */}
        <div className="grid grid-cols-5 gap-1.5 pt-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-10 animate-pulse rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/70"
            />
          ))}
        </div>
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-12 animate-pulse rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/55"
            />
          ))}
        </div>
        <div className="h-28 animate-pulse rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/45" />
        <div className="h-16 animate-pulse rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/45" />
      </div>
    );
  }

  // variant === 'canvas'
  return (
    <div
      role="status"
      aria-live="polite"
      data-lazy-fallback="canvas"
      className="flex aspect-[5/7] w-full max-w-[420px] flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)] px-6 text-center shadow-[0_24px_60px_-15px_rgba(0,0,0,0.35)]"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)]">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--iqc-accent-text)]" />
      </div>
      <p className="text-[14px] font-semibold text-[var(--iqc-text)]">
        {displayLabel}
      </p>
      <p className="text-[12px] text-[var(--iqc-text-muted)]">
        Initializing multi-layer canvas...
      </p>
    </div>
  );
}
