import { useState } from 'react';
import { Check } from 'lucide-react';
import type {
  BorderFrameStyle,
  ColorThemePreset,
  EviteDesign,
  StudioStyleConfig,
} from '../../types/evite';
import { COLOR_THEME_PRESETS, TEXT_COLOR_SWATCHES } from '../../data/templates';

interface ColorFrameTabProps {
  design: EviteDesign;
  onUpdateStyle: <K extends keyof StudioStyleConfig>(
    key: K,
    value: StudioStyleConfig[K],
    options?: { coalesce?: boolean }
  ) => void;
  onApplyColorPreset: (preset: ColorThemePreset) => void;
}

type ColorTarget = 'headlineColor' | 'bodyColor' | 'accentColor';

const COLOR_TARGETS: { id: ColorTarget; label: string }[] = [
  { id: 'headlineColor', label: 'Headline' },
  { id: 'bodyColor', label: 'Body Text' },
  { id: 'accentColor', label: 'Accent & Frame' },
];

const FRAME_OPTIONS: { id: BorderFrameStyle; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'solid', label: 'Solid' },
  { id: 'double', label: 'Double-Line' },
  { id: 'corners', label: 'Corner Brackets' },
];

export function ColorFrameTab({
  design,
  onUpdateStyle,
  onApplyColorPreset,
}: ColorFrameTabProps) {
  const [activeTarget, setActiveTarget] = useState<ColorTarget>('headlineColor');
  const activeHex = design.styleConfig[activeTarget];

  const handleHexInput = (raw: string) => {
    const cleaned = raw.startsWith('#') ? raw : `#${raw}`;
    if (/^#[0-9A-Fa-f]{0,6}$/.test(cleaned)) {
      if (cleaned.length === 7) {
        onUpdateStyle(activeTarget, cleaned);
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Independent Color Target Selector */}
      <div>
        <span className="mb-1.5 block text-[14px] font-semibold text-[var(--iqc-text)]">
          Choose element to color
        </span>
        <div
          role="radiogroup"
          aria-label="Color target"
          className="grid grid-cols-3 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1"
        >
          {COLOR_TARGETS.map((target) => {
            const active = activeTarget === target.id;
            return (
              <button
                key={target.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setActiveTarget(target.id)}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] px-2 text-[13px] font-medium transition-[background-color,color] duration-150 ${
                  active
                    ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/25"
                  style={{ backgroundColor: design.styleConfig[target.id] }}
                />
                <span className="truncate">{target.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Color Wheel + Hex Input + Swatches */}
      <div className="space-y-3 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 p-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="color-wheel-input"
            className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-1.5"
          >
            <input
              id="color-wheel-input"
              type="color"
              value={activeHex}
              onChange={(e) =>
                onUpdateStyle(activeTarget, e.target.value, { coalesce: true })
              }
              className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
            />
            <span className="text-[13px] font-medium text-[var(--iqc-text)]">
              Color wheel
            </span>
          </label>

          <div className="flex-1 min-w-[130px]">
            <label htmlFor="color-hex-input" className="sr-only">
              Hex color code
            </label>
            <input
              id="color-hex-input"
              type="text"
              key={`${activeTarget}-${activeHex}`}
              defaultValue={activeHex.toUpperCase()}
              onBlur={(e) => handleHexInput(e.target.value)}
              onChange={(e) => handleHexInput(e.target.value)}
              maxLength={7}
              placeholder="#1B3B2B"
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 font-mono text-[14px] uppercase text-[var(--iqc-text)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {TEXT_COLOR_SWATCHES.map((swatch) => {
            const selected = activeHex.toLowerCase() === swatch.value.toLowerCase();
            return (
              <button
                key={swatch.value}
                type="button"
                title={swatch.label}
                aria-label={`Set ${activeTarget} to ${swatch.label}`}
                onClick={() => onUpdateStyle(activeTarget, swatch.value)}
                className="flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-150 hover:scale-105"
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                    selected
                      ? 'border-[var(--iqc-accent)] ring-2 ring-[var(--iqc-accent)] ring-offset-2 ring-offset-[var(--iqc-surface)]'
                      : 'border-[var(--iqc-border-strong)]'
                  }`}
                  style={{ backgroundColor: swatch.value }}
                >
                  {selected && (
                    <Check
                      className="h-3.5 w-3.5 stroke-[2.5]"
                      style={{
                        color: isLightHex(swatch.value) ? '#0F1C2E' : '#FBF4E8',
                      }}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* One-Click Theme Swatches */}
      <div className="border-t border-[var(--iqc-divider)] pt-4">
        <span className="mb-2 block text-[14px] font-semibold text-[var(--iqc-text)]">
          One-click color palettes
        </span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {COLOR_THEME_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyColorPreset(preset)}
              className="flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 py-2 text-left transition-[border-color,background-color] duration-150 hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-surface-elevated)]"
            >
              <span className="flex shrink-0 -space-x-1">
                <span
                  className="h-4 w-4 rounded-full border border-black/20"
                  style={{ backgroundColor: preset.headlineColor }}
                />
                <span
                  className="h-4 w-4 rounded-full border border-black/20"
                  style={{ backgroundColor: preset.accentColor }}
                />
              </span>
              <span className="truncate text-[12px] font-medium text-[var(--iqc-text)]">
                {preset.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Decorative Border Frame */}
      <div className="border-t border-[var(--iqc-divider)] pt-4">
        <span className="mb-2 block text-[14px] font-semibold text-[var(--iqc-text)]">
          Decorative border frame
        </span>
        <div
          role="radiogroup"
          aria-label="Decorative border frame"
          className="grid grid-cols-2 gap-2"
        >
          {FRAME_OPTIONS.map((opt) => {
            const active = design.styleConfig.borderFrame === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onUpdateStyle('borderFrame', opt.id)}
                className={`min-h-[44px] rounded-[10px] border px-3 py-2 text-[13px] font-medium transition-[background-color,border-color,color] duration-150 ${
                  active
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.65;
}
