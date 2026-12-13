import { Sparkles } from 'lucide-react';
import type { FontStyle } from '../../types/evite';
import { getFontStyleOption } from '../../data/templates';
import {
  DESIGNER_FONT_PAIRINGS,
  type DesignerFontPairing,
} from '../../utils/textSuitePresets';

interface FontPairingsBarProps {
  headlineFont: FontStyle;
  bodyFont: FontStyle;
  onApplyPairing: (pairing: DesignerFontPairing) => void;
}

export function FontPairingsBar({
  headlineFont,
  bodyFont,
  onApplyPairing,
}: FontPairingsBarProps) {
  return (
    <div
      data-font-pairings-bar="true"
      className="space-y-2 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/50 p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--iqc-text)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
          Designer Font Pairings
        </span>
        <span className="text-[11px] text-[var(--iqc-text-muted)]">
          1-click pairs
        </span>
      </div>

      <div className="grid max-h-[210px] grid-cols-2 gap-1.5 overflow-y-auto pr-0.5">
        {DESIGNER_FONT_PAIRINGS.map((pairing) => {
          const isActive =
            headlineFont === pairing.headlineFont &&
            bodyFont === pairing.bodyFont;
          const hFont = getFontStyleOption(pairing.headlineFont);
          const bFont = getFontStyleOption(pairing.bodyFont);

          return (
            <button
              key={pairing.id}
              type="button"
              data-font-pairing-card={pairing.id}
              aria-pressed={isActive}
              onClick={() => onApplyPairing(pairing)}
              className={`flex min-h-[54px] flex-col items-start justify-center rounded-[10px] border px-2.5 py-2 text-left transition-all duration-150 ${
                isActive
                  ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] ring-1 ring-[var(--iqc-accent)]'
                  : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] hover:border-[var(--iqc-accent)]'
              }`}
            >
              <span
                className="w-full truncate text-[14px] font-semibold leading-tight text-[var(--iqc-text)]"
                style={{ fontFamily: hFont.titleFontFamily }}
              >
                {pairing.name}
              </span>
              <span
                className="mt-0.5 w-full truncate text-[10.5px] text-[var(--iqc-text-muted)]"
                style={{ fontFamily: bFont.bodyFontFamily }}
              >
                {pairing.occasionTag} · {bFont.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
