import { Square } from 'lucide-react';
import type {
  BorderFrameStyle,
  StudioStyleConfig,
} from '../../types/evite';
import { SpectrumColorPicker } from '../SpectrumColorPicker';
import { TouchSlider } from '../TouchSlider';

const CARD_BORDER_OPTIONS: { id: BorderFrameStyle; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'solid', label: 'Single Line' },
  { id: 'double', label: 'Double Classic' },
  { id: 'dashed', label: 'Dashed' },
  { id: 'dotted', label: 'Dotted' },
  { id: 'corners', label: 'Ornate Corners' },
  { id: 'inset-mat', label: 'Inset Mat' },
];

interface CardBorderPanelProps {
  styleConfig: StudioStyleConfig;
  recentColors: string[];
  onRecordRecentColor: (hex: string) => void;
  onRemoveRecentColor: (hex: string) => void;
  onClearRecentColors: () => void;
  onUpdateStyle: <K extends keyof StudioStyleConfig>(
    key: K,
    value: StudioStyleConfig[K],
    options?: { coalesce?: boolean }
  ) => void;
}

export function CardBorderPanel({
  styleConfig,
  recentColors,
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
  onUpdateStyle,
}: CardBorderPanelProps) {
  const activeBorder = styleConfig.borderFrame;
  const borderWidth = styleConfig.borderWidth ?? 2;
  const borderInset = styleConfig.borderInset ?? 14;
  const borderRadius = styleConfig.borderRadius ?? 12;
  const borderColor = styleConfig.frameColor || styleConfig.accentColor;

  return (
    <div className="space-y-3.5 border-t border-[var(--iqc-divider)] pt-4">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--iqc-text)]">
          <Square className="h-4 w-4 text-[var(--iqc-accent-text)]" />
          Full-Card Outer Border
        </span>
      </div>

      {/* 7 Border Style Presets */}
      <div
        role="radiogroup"
        aria-label="Full-card outer border style"
        className="grid grid-cols-2 gap-1.5 sm:grid-cols-3"
      >
        {CARD_BORDER_OPTIONS.map((opt) => {
          const active = activeBorder === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              data-card-border-style={opt.id}
              aria-checked={active}
              onClick={() => onUpdateStyle('borderFrame', opt.id)}
              className={`min-h-[40px] rounded-[10px] border px-2.5 py-1.5 text-[12px] font-semibold transition-[background-color,border-color,color] duration-150 ${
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

      {/* Sliders & Solid/Gradient Border Color (shown when a border is active) */}
      {activeBorder !== 'none' && (
        <div className="space-y-3 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/55 p-3">
          <TouchSlider
            id="card-border-width"
            label="Border Thickness"
            value={borderWidth}
            min={1}
            max={12}
            step={1}
            buttonStep={1}
            valueLabel={`${borderWidth}px`}
            onChange={(val, opts) => onUpdateStyle('borderWidth', val, opts)}
          />
          <TouchSlider
            id="card-border-inset"
            label="Inset Margin"
            value={borderInset}
            min={4}
            max={36}
            step={1}
            buttonStep={2}
            valueLabel={`${borderInset}px`}
            onChange={(val, opts) => onUpdateStyle('borderInset', val, opts)}
          />
          <TouchSlider
            id="card-border-radius"
            label="Corner Radius"
            value={borderRadius}
            min={0}
            max={40}
            step={1}
            buttonStep={4}
            valueLabel={`${borderRadius}px`}
            onChange={(val, opts) => onUpdateStyle('borderRadius', val, opts)}
          />

          <div className="border-t border-[var(--iqc-divider)] pt-2.5">
            <SpectrumColorPicker
              allowGradient
              value={borderColor}
              onChange={(val, opts) => onUpdateStyle('frameColor', val, opts)}
              recentColors={recentColors}
              onRecordRecent={onRecordRecentColor}
              onRemoveRecent={onRemoveRecentColor}
              onClearRecent={onClearRecentColors}
              label="Border Color (Solid / Gradient)"
            />
          </div>
        </div>
      )}
    </div>
  );
}
