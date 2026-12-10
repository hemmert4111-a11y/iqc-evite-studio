import { useMemo, useState } from 'react';
import { Check, ChevronDown, Palette, Plus } from 'lucide-react';
import {
  CURATED_EVENT_PALETTES,
  getColorHarmonies,
  saveColorsToStudioQuickSwatches,
} from '../../utils/colorHarmony';

interface ArtistPalettePanelProps {
  activeColor: string;
  onSelectColor: (hex: string) => void;
}

export function ArtistPalettePanel({
  activeColor,
  onSelectColor,
}: ArtistPalettePanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<'harmonies' | 'palettes'>('harmonies');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const harmonies = useMemo(() => getColorHarmonies(activeColor), [activeColor]);

  const handleSaveToQuickSwatches = (colors: string[], label: string) => {
    saveColorsToStudioQuickSwatches(colors);
    setSavedNotice(`Saved ${label} to Quick Swatches!`);
    window.setTimeout(() => setSavedNotice(null), 2600);
  };

  return (
    <div className="rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-[12.5px] font-semibold text-[var(--iqc-text)] hover:text-[var(--iqc-accent-text)]"
      >
        <span className="inline-flex items-center gap-1.5">
          <Palette className="h-4 w-4 text-[var(--iqc-accent-text)]" />
          Harmonies &amp; Curated Palettes
        </span>
        <ChevronDown
          className={`h-4 w-4 text-[var(--iqc-accent-text)] transition-transform duration-150 ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-[var(--iqc-divider)] p-3">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setMode('harmonies')}
              className={`min-h-[40px] rounded-[9px] border text-[12px] font-semibold transition-colors ${
                mode === 'harmonies'
                  ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)]'
              }`}
            >
              Live Harmonies
            </button>
            <button
              type="button"
              onClick={() => setMode('palettes')}
              className={`min-h-[40px] rounded-[9px] border text-[12px] font-semibold transition-colors ${
                mode === 'palettes'
                  ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)]'
              }`}
            >
              Event Palettes
            </button>
          </div>

          {savedNotice && (
            <p className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--iqc-teal-text)]">
              <Check className="h-3.5 w-3.5" />
              {savedNotice}
            </p>
          )}

          {mode === 'harmonies' ? (
            <div className="space-y-2.5">
              {harmonies.map((group) => (
                <div
                  key={group.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)]/75 px-2.5 py-2"
                >
                  <div className="space-y-1">
                    <span className="block text-[11px] font-semibold text-[var(--iqc-text-muted)]">
                      {group.label}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {group.colors.map((hex, i) => (
                        <button
                          key={`${group.id}-${hex}-${i}`}
                          type="button"
                          title={`Use ${hex}`}
                          aria-label={`Select ${group.label} color ${hex}`}
                          onClick={() => onSelectColor(hex)}
                          className="h-7 w-7 rounded-full border border-white/35 shadow-xs transition-transform hover:scale-110 active:scale-95"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSaveToQuickSwatches(group.colors, group.label)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2 text-[10.5px] font-semibold text-[var(--iqc-accent-text)] hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]"
                  >
                    <Plus className="h-3 w-3" />
                    Quick Swatches
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {CURATED_EVENT_PALETTES.map((pal) => (
                <div
                  key={pal.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)]/75 px-2.5 py-2"
                >
                  <div className="space-y-1">
                    <span className="block text-[11.5px] font-semibold text-[var(--iqc-text)]">
                      {pal.name}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {pal.colors.map((hex) => (
                        <button
                          key={`${pal.id}-${hex}`}
                          type="button"
                          title={`Use ${hex}`}
                          aria-label={`Select ${pal.name} color ${hex}`}
                          onClick={() => onSelectColor(hex)}
                          className="h-7 w-7 rounded-full border border-white/35 shadow-xs transition-transform hover:scale-110 active:scale-95"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSaveToQuickSwatches(pal.colors, pal.name)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2 text-[10.5px] font-semibold text-[var(--iqc-accent-text)] hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]"
                  >
                    <Plus className="h-3 w-3" />
                    Save to Quick Swatches
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
