import { useState } from 'react';
import { Palette, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { ParticleTuningConfig } from '../../types/evite';
import {
  DEFAULT_PARTICLE_TUNING,
  normalizeParticleTuning,
} from '../../utils/particlePresets';
import { TouchSlider } from '../TouchSlider';
import { SpectrumColorPicker } from '../SpectrumColorPicker';

interface ParticleTuningControlsProps {
  tuning?: Partial<ParticleTuningConfig> | null;
  onChange: (
    next: ParticleTuningConfig,
    options?: { coalesce?: boolean }
  ) => void;
  recentColors?: string[];
  onRecordRecentColor?: (hex: string) => void;
  onRemoveRecentColor?: (hex: string) => void;
  onClearRecentColors?: () => void;
  compact?: boolean;
}

const STATIONERY_TINT_CHIPS: { label: string; hex: string | null }[] = [
  { label: 'Original', hex: null },
  { label: 'Gold', hex: '#D4AF37' },
  { label: 'Silver', hex: '#CBD5E1' },
  { label: 'Blush', hex: '#F4A8B8' },
  { label: 'Ivory', hex: '#FFFDF5' },
  { label: 'Crimson', hex: '#B91C1C' },
  { label: 'Emerald', hex: '#10B981' },
];

export function ParticleTuningControls({
  tuning,
  onChange,
  recentColors = [],
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
  compact = false,
}: ParticleTuningControlsProps) {
  const [showCustomTintPicker, setShowCustomTintPicker] = useState(false);
  const current = normalizeParticleTuning(tuning);

  const isModified =
    current.speed !== DEFAULT_PARTICLE_TUNING.speed ||
    current.density !== DEFAULT_PARTICLE_TUNING.density ||
    current.tintColor !== null;

  return (
    <div
      data-particle-tuning-controls="true"
      className={`space-y-3 rounded-[12px] border border-[var(--iqc-gold-border)]/60 bg-[var(--iqc-gold-bg)]/30 ${
        compact ? 'p-2.5' : 'p-3'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--iqc-text)]">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
          Overlay Tuning
        </span>
        <button
          type="button"
          data-reset-particle-tuning="true"
          disabled={!isModified}
          onClick={() => onChange({ ...DEFAULT_PARTICLE_TUNING })}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[11px] font-semibold text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <RotateCcw className="h-3 w-3" />
          Reset Defaults
        </button>
      </div>

      {/* Speed Slider (0.25x - 2.5x) */}
      <TouchSlider
        id="slider-particle-tuning-speed"
        label="Speed"
        value={current.speed}
        min={0.25}
        max={2.5}
        step={0.05}
        buttonStep={0.15}
        valueLabel={`${current.speed.toFixed(2)}x`}
        onChange={(speed, opts) => onChange({ ...current, speed }, opts)}
      />

      {/* Density Slider (20% - 200%) */}
      <TouchSlider
        id="slider-particle-tuning-density"
        label="Density"
        value={current.density}
        min={0.2}
        max={2.0}
        step={0.05}
        buttonStep={0.15}
        valueLabel={`${Math.round(current.density * 100)}%`}
        onChange={(density, opts) => onChange({ ...current, density }, opts)}
      />

      {/* Tint Swatches + Custom Color Picker */}
      <div className="space-y-2 pt-0.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--iqc-text)]">
            <Palette className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
            Tint Color
          </span>
          <button
            type="button"
            onClick={() => setShowCustomTintPicker((prev) => !prev)}
            className="text-[11px] font-semibold text-[var(--iqc-accent-text)] underline-offset-2 hover:underline"
          >
            {showCustomTintPicker ? 'Hide Picker' : 'Custom Tint'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATIONERY_TINT_CHIPS.map((chip) => {
            const active =
              (chip.hex === null && current.tintColor === null) ||
              (chip.hex !== null &&
                current.tintColor?.toUpperCase() === chip.hex.toUpperCase());
            return (
              <button
                key={chip.label}
                type="button"
                data-particle-tint-chip={chip.label.toLowerCase()}
                aria-pressed={active}
                onClick={() => onChange({ ...current, tintColor: chip.hex })}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                }`}
              >
                {chip.hex && (
                  <span
                    className="h-3 w-3 rounded-full border border-black/25"
                    style={{ backgroundColor: chip.hex }}
                  />
                )}
                <span>{chip.label}</span>
              </button>
            );
          })}
        </div>

        {showCustomTintPicker && (
          <div className="pt-1">
            <SpectrumColorPicker
              compact
              allowGradient={false}
              value={current.tintColor ?? '#D4AF37'}
              onChange={(hex, opts) =>
                onChange({ ...current, tintColor: hex }, opts)
              }
              recentColors={recentColors}
              onRecordRecent={onRecordRecentColor ?? (() => {})}
              onRemoveRecent={onRemoveRecentColor}
              onClearRecent={onClearRecentColors}
              label="Custom Particle Tint"
            />
          </div>
        )}
      </div>
    </div>
  );
}
