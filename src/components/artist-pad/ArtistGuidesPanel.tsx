import {
  Compass,
  FlipHorizontal2,
  FlipVertical2,
  Frame,
  Grid3X3,
  LayoutGrid,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  ArtistGridSize,
  ArtistRadialSpokes,
  ArtistSymmetryMode,
} from '../../types/artistPad';
import { SYMMETRY_MODE_OPTIONS } from '../../utils/artistSymmetry';

interface ArtistGuidesPanelProps {
  symmetryMode: ArtistSymmetryMode;
  radialSpokes: ArtistRadialSpokes;
  showSymmetryLines: boolean;
  showGrid: boolean;
  gridSize: ArtistGridSize;
  showSafeMargin: boolean;
  onChangeSymmetryMode: (mode: ArtistSymmetryMode) => void;
  onChangeRadialSpokes: (spokes: ArtistRadialSpokes) => void;
  onToggleSymmetryLines: () => void;
  onToggleGrid: () => void;
  onChangeGridSize: (size: ArtistGridSize) => void;
  onToggleSafeMargin: () => void;
}

const SYMMETRY_ICONS: Record<ArtistSymmetryMode, typeof Compass> = {
  off: XCircle,
  vertical: FlipHorizontal2,
  horizontal: FlipVertical2,
  quadrant: LayoutGrid,
  radial: Sparkles,
};

const SPOKE_OPTIONS: ArtistRadialSpokes[] = [6, 8, 12];
const GRID_SIZE_OPTIONS: { id: ArtistGridSize; label: string }[] = [
  { id: 'small', label: 'Small' },
  { id: 'medium', label: 'Medium' },
  { id: 'large', label: 'Large' },
];

export function ArtistGuidesPanel({
  symmetryMode,
  radialSpokes,
  showSymmetryLines,
  showGrid,
  gridSize,
  showSafeMargin,
  onChangeSymmetryMode,
  onChangeRadialSpokes,
  onToggleSymmetryLines,
  onToggleGrid,
  onChangeGridSize,
  onToggleSafeMargin,
}: ArtistGuidesPanelProps) {
  const activeModeMeta =
    SYMMETRY_MODE_OPTIONS.find((m) => m.id === symmetryMode) ?? SYMMETRY_MODE_OPTIONS[0];

  return (
    <div className="space-y-4">
      {/* Symmetry Drawing Engine */}
      <div className="space-y-2.5 rounded-[14px] border border-[var(--iqc-gold-border)]/65 bg-[var(--iqc-input-bg)]/65 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--iqc-text)]">
            <Compass className="h-4 w-4 text-[var(--iqc-accent-text)]" />
            Symmetry Drawing
          </span>
          <span className="rounded-full border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--iqc-accent-text)]">
            {symmetryMode === 'radial'
              ? `Radial (${radialSpokes})`
              : activeModeMeta.label}
          </span>
        </div>

        <div
          role="radiogroup"
          aria-label="Symmetry drawing mode"
          className="grid grid-cols-1 gap-1.5 sm:grid-cols-2"
        >
          {SYMMETRY_MODE_OPTIONS.map((opt) => {
            const Icon = SYMMETRY_ICONS[opt.id];
            const active = symmetryMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChangeSymmetryMode(opt.id)}
                className={`flex min-h-[48px] items-center gap-2.5 rounded-[10px] border px-3 py-2 text-left transition-colors ${
                  active
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-xs'
                    : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[var(--iqc-on-accent)]' : 'text-[var(--iqc-accent-text)]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="truncate text-[12.5px] font-semibold">{opt.label}</div>
                  <div
                    className={`truncate text-[10.5px] ${
                      active ? 'text-[var(--iqc-on-accent)]/80' : 'text-[var(--iqc-text-muted)]'
                    }`}
                  >
                    {opt.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Radial Mandala Spokes Picker */}
        {symmetryMode === 'radial' && (
          <div className="space-y-1.5 border-t border-[var(--iqc-divider)] pt-2.5">
            <span className="block text-[11.5px] font-medium text-[var(--iqc-text-muted)]">
              Radial Mandala Spokes
            </span>
            <div
              role="radiogroup"
              aria-label="Radial mandala spokes count"
              className="grid grid-cols-3 gap-1.5"
            >
              {SPOKE_OPTIONS.map((spokes) => {
                const active = radialSpokes === spokes;
                return (
                  <button
                    key={spokes}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChangeRadialSpokes(spokes)}
                    className={`min-h-[44px] rounded-[10px] border text-[12.5px] font-semibold transition-colors ${
                      active
                        ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
                        : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                    }`}
                  >
                    {spokes} Spokes
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Show Symmetry Lines Toggle */}
        <button
          type="button"
          role="switch"
          aria-checked={showSymmetryLines}
          aria-label="Show Symmetry Lines"
          onClick={onToggleSymmetryLines}
          className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[10px] border px-3 text-[12.5px] font-semibold transition-colors ${
            showSymmetryLines
              ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)]/55 text-[var(--iqc-text)]'
              : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)]'
          }`}
        >
          <span>Show Symmetry Lines</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
              showSymmetryLines
                ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                : 'bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)]'
            }`}
          >
            {showSymmetryLines ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      {/* Non-Exporting Canvas Guides (Grid + Invite Safe-Margin) */}
      <div className="space-y-2.5 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 p-3">
        <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--iqc-accent-text)]">
          Canvas Guides (Visual Only)
        </span>

        {/* Grid Overlay Toggle */}
        <button
          type="button"
          role="switch"
          aria-checked={showGrid}
          aria-label="Toggle Grid Overlay"
          onClick={onToggleGrid}
          className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[10px] border px-3 text-[12.5px] font-semibold transition-colors ${
            showGrid
              ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)]/55 text-[var(--iqc-text)]'
              : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)]'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Grid3X3 className="h-4 w-4 text-[var(--iqc-accent-text)]" />
            Grid Overlay
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
              showGrid
                ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                : 'bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)]'
            }`}
          >
            {showGrid ? 'ON' : 'OFF'}
          </span>
        </button>

        {showGrid && (
          <div
            role="radiogroup"
            aria-label="Grid overlay size"
            className="grid grid-cols-3 gap-1.5"
          >
            {GRID_SIZE_OPTIONS.map((opt) => {
              const active = gridSize === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChangeGridSize(opt.id)}
                  className={`min-h-[44px] rounded-[10px] border text-[12px] font-semibold transition-colors ${
                    active
                      ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                      : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Invite Safe-Margin Guide Toggle */}
        <button
          type="button"
          role="switch"
          aria-checked={showSafeMargin}
          aria-label="Toggle Invite Safe-Margin Guide"
          onClick={onToggleSafeMargin}
          className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[10px] border px-3 text-[12.5px] font-semibold transition-colors ${
            showSafeMargin
              ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)]/55 text-[var(--iqc-text)]'
              : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)]'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Frame className="h-4 w-4 text-[var(--iqc-accent-text)]" />
            Invite Safe-Margin Guide
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
              showSafeMargin
                ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                : 'bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)]'
            }`}
          >
            {showSafeMargin ? 'ON' : 'OFF'}
          </span>
        </button>

        <p className="text-[11px] leading-relaxed text-[var(--iqc-text-muted)]">
          Guides are rendered on a separate visual overlay and are never included in PNG exports, transparent stickers, card backgrounds, drafts, or AI Enhance.
        </p>
      </div>
    </div>
  );
}
