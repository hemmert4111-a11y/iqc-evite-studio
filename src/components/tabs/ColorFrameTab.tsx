import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type {
  BorderFrameStyle,
  ColorThemePreset,
  EviteDesign,
  StudioStyleConfig,
} from '../../types/evite';
import { COLOR_THEME_PRESETS } from '../../data/templates';
import { SpectrumColorPicker } from '../SpectrumColorPicker';

interface ColorFrameTabProps {
  design: EviteDesign;
  recentColors: string[];
  onRecordRecentColor: (hex: string) => void;
  onUpdateStyle: <K extends keyof StudioStyleConfig>(
    key: K,
    value: StudioStyleConfig[K],
    options?: { coalesce?: boolean }
  ) => void;
  onSyncAllTextColors: (hex: string) => void;
  onApplyColorPreset: (preset: ColorThemePreset) => void;
}

type ColorTarget = 'headlineColor' | 'bodyColor' | 'accentColor' | 'frameColor';

const COLOR_TARGETS: { id: ColorTarget; label: string }[] = [
  { id: 'headlineColor', label: 'Headline' },
  { id: 'bodyColor', label: 'Body Text' },
  { id: 'accentColor', label: 'Accent / Divider' },
  { id: 'frameColor', label: 'Border Frame' },
];

const FRAME_OPTIONS: { id: BorderFrameStyle; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'solid', label: 'Solid' },
  { id: 'double', label: 'Double-Line' },
  { id: 'corners', label: 'Corner Brackets' },
];

export function ColorFrameTab({
  design,
  recentColors,
  onRecordRecentColor,
  onUpdateStyle,
  onSyncAllTextColors,
  onApplyColorPreset,
}: ColorFrameTabProps) {
  const [activeTarget, setActiveTarget] = useState<ColorTarget>('headlineColor');
  const activeHex =
    activeTarget === 'frameColor'
      ? design.styleConfig.frameColor || design.styleConfig.accentColor
      : design.styleConfig[activeTarget];

  const activeTargetLabel =
    COLOR_TARGETS.find((t) => t.id === activeTarget)?.label ?? 'Headline';

  const handleSyncClick = () => {
    const sourceHex =
      activeTarget === 'headlineColor' || activeTarget === 'bodyColor'
        ? activeHex
        : design.styleConfig.headlineColor;
    onSyncAllTextColors(sourceHex);
    onRecordRecentColor(sourceHex);
  };

  return (
    <div className="space-y-4">
      {/* Independent 4-Target Selector */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-[14px] font-semibold text-[var(--iqc-text)]">
            Choose element to color
          </span>
          <button
            type="button"
            onClick={handleSyncClick}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--iqc-text)] transition-[border-color,background-color] duration-150 hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-surface-elevated)]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
            Sync All Text Colors
          </button>
        </div>

        <div
          role="radiogroup"
          aria-label="Color target"
          className="grid grid-cols-2 gap-1.5 rounded-[12px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1"
        >
          {COLOR_TARGETS.map((target) => {
            const active = activeTarget === target.id;
            const swatchColor =
              target.id === 'frameColor'
                ? design.styleConfig.frameColor || design.styleConfig.accentColor
                : design.styleConfig[target.id];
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
                  style={{ backgroundColor: swatchColor }}
                />
                <span className="truncate">{target.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reusable Full-Spectrum Color Picker */}
      <SpectrumColorPicker
        value={activeHex}
        onChange={(hex, opts) => onUpdateStyle(activeTarget, hex, opts)}
        recentColors={recentColors}
        onRecordRecent={onRecordRecentColor}
        label={`${activeTargetLabel} Color`}
      />

      {/* One-Click Theme Palettes */}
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
