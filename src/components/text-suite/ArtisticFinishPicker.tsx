import { Plus, Sparkles } from 'lucide-react';
import type { TextEffectMode } from '../../types/evite';
import {
  getEviteTextFinishStyle,
  UNIFIED_TEXT_FINISH_OPTIONS,
  type UnifiedTextFinishOption,
} from '../../utils/artistTextStyles';

import { getFallbackSolidColor } from '../../utils/colorGradients';

function isHexDark(hex: string): boolean {
  const solid = getFallbackSolidColor(hex, '#D4AF37').replace('#', '');
  if (solid.length !== 6) return false;
  const r = parseInt(solid.slice(0, 2), 16);
  const g = parseInt(solid.slice(2, 4), 16);
  const b = parseInt(solid.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 115;
}

interface ArtisticFinishPickerProps {
  value: TextEffectMode | 'custom';
  previewColor: string;
  onChange: (next: TextEffectMode) => void;
  /** Optional Artist Pad mode: only show the 9 core artistic styles + optional Custom chip */
  artistPadMode?: boolean;
  onSelectCustom?: () => void;
  label?: string;
}

export function ArtisticFinishPicker({
  value,
  previewColor,
  onChange,
  artistPadMode = false,
  onSelectCustom,
  label = 'Artistic text finish',
}: ArtisticFinishPickerProps) {
  const options: UnifiedTextFinishOption[] = artistPadMode
    ? UNIFIED_TEXT_FINISH_OPTIONS.filter((opt) => Boolean(opt.artistStyleId))
    : UNIFIED_TEXT_FINISH_OPTIONS;

  return (
    <div data-artistic-finish-picker="true" className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--iqc-text)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
          {label}
        </span>
        <span className="text-[11px] text-[var(--iqc-text-muted)]">
          {options.find((o) => o.id === value)?.shortLabel ??
            (value === 'custom' ? 'Custom' : 'Solid')}
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label={label}
        className="grid grid-cols-3 gap-1.5"
      >
        {options.map((opt) => {
          const isActive = value === opt.id;
          const needsDarkChip =
            opt.id === 'neon-glow' ||
            opt.id === 'glow' ||
            opt.id === 'silver' ||
            opt.id === 'gold' ||
            opt.id === 'rose-gold' ||
            opt.id === 'glitter-stardust' ||
            opt.id === 'none' ||
            !isHexDark(previewColor);
          const aaStyle = getEviteTextFinishStyle(
            opt.id,
            opt.id === 'none' ? '#E5E7EB' : previewColor || '#D4AF37',
            85,
            { hasBackdrop: true }
          );

          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isActive}
              data-finish-option={opt.id}
              onClick={() => onChange(opt.id)}
              className={`group flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-[10px] border px-1.5 py-1.5 text-center transition-all duration-150 ${
                isActive
                  ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] ring-1 ring-[var(--iqc-accent)]'
                  : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] hover:border-[var(--iqc-accent)]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-7 w-full items-center justify-center rounded-[6px] text-[15px] font-bold leading-none ${
                  needsDarkChip ? 'bg-[#0F172A]' : 'bg-[#F7F3EA]'
                }`}
              >
                <span style={aaStyle}>Aa</span>
              </span>
              <span
                className={`w-full truncate text-[10.5px] font-semibold leading-tight ${
                  isActive
                    ? 'text-[var(--iqc-text)]'
                    : 'text-[var(--iqc-text-muted)] group-hover:text-[var(--iqc-text)]'
                }`}
              >
                {opt.shortLabel}
              </span>
            </button>
          );
        })}

        {onSelectCustom && (
          <button
            type="button"
            role="radio"
            aria-checked={value === 'custom'}
            data-finish-option="custom"
            onClick={onSelectCustom}
            className={`group flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed px-1.5 py-1.5 text-center transition-all duration-150 ${
              value === 'custom'
                ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] ring-1 ring-[var(--iqc-accent)]'
                : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] hover:border-[var(--iqc-accent)]'
            }`}
          >
            <span className="flex h-7 w-full items-center justify-center rounded-[6px] bg-[var(--iqc-surface)] text-[var(--iqc-accent-text)]">
              <Plus className="h-4 w-4" />
            </span>
            <span className="w-full truncate text-[10.5px] font-semibold leading-tight text-[var(--iqc-text-muted)] group-hover:text-[var(--iqc-text)]">
              Custom AI
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
