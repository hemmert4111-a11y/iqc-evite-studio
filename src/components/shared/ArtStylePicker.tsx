import { Palette } from 'lucide-react';
import {
  ART_STYLE_GROUPS,
  ASSET_ART_STYLES,
  QUICK_PICK_ART_STYLES,
  type AssetArtStyleId,
} from '../../utils/assetArtStyles';

interface ArtStylePickerProps {
  value: AssetArtStyleId | 'none';
  customStyleText: string;
  onChangeStyle: (next: AssetArtStyleId | 'none') => void;
  onChangeCustomStyle: (text: string) => void;
  allowNone?: boolean;
  compact?: boolean;
  label?: string;
  selectId?: string;
}

export function ArtStylePicker({
  value,
  customStyleText,
  onChangeStyle,
  onChangeCustomStyle,
  allowNone = false,
  compact = false,
  label = 'Artistic Style',
  selectId = 'art-style-picker-select',
}: ArtStylePickerProps) {
  return (
    <div
      data-art-style-picker="true"
      className={compact ? 'space-y-2' : 'space-y-2.5'}
    >
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={selectId}
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--iqc-text)]"
        >
          <Palette className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
          {label}
        </label>
        <span className="text-[10.5px] text-[var(--iqc-text-muted)]">
          16 styles + Custom
        </span>
      </div>

      {/* Top 6 Quick-Tap Style Pills */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_PICK_ART_STYLES.map((style) => {
          const active = value === style.id;
          return (
            <button
              key={style.id}
              type="button"
              data-art-style-pill={style.id}
              aria-pressed={active}
              onClick={() => onChangeStyle(style.id)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                active
                  ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-xs'
                  : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)]'
              }`}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/25"
                style={{ backgroundColor: style.swatchColor }}
              />
              <span>{style.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Compact Grouped Dropdown for All 16 Styles */}
      <select
        id={selectId}
        data-art-style-select="true"
        value={value}
        onChange={(e) =>
          onChangeStyle(e.target.value as AssetArtStyleId | 'none')
        }
        className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--iqc-text)] transition-[border-color] duration-150 hover:border-[var(--iqc-accent)] focus:border-[var(--iqc-accent)] focus:outline-none"
      >
        {allowNone && <option value="none">None / Prompt Only</option>}
        {ART_STYLE_GROUPS.map((group) => (
          <optgroup key={group} label={group}>
            {ASSET_ART_STYLES.filter((s) => s.group === group).map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      {/* Inline Custom Style Input when "Custom Style..." is selected */}
      {value === 'custom' && (
        <input
          type="text"
          data-art-style-custom-input="true"
          value={customStyleText}
          onChange={(e) => onChangeCustomStyle(e.target.value)}
          placeholder="e.g., chalkboard sketch, pixel art, origami..."
          aria-label="Custom artistic style description"
          className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)] px-3 py-1.5 text-[12.5px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] focus:border-[var(--iqc-accent)] focus:outline-none"
        />
      )}
    </div>
  );
}
