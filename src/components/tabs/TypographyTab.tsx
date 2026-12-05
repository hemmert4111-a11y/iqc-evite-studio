import { useState } from 'react';
import type {
  EviteDesign,
  FontStyle,
  StudioStyleConfig,
  TextBackdropMode,
  TextEffectMode,
} from '../../types/evite';
import { FontStyleDropdown } from '../FontStyleDropdown';
import { SpectrumColorPicker } from '../SpectrumColorPicker';

interface TypographyTabProps {
  design: EviteDesign;
  backdropMode: TextBackdropMode;
  recentColors: string[];
  onRecordRecentColor: (hex: string) => void;
  onUpdateField: <K extends keyof EviteDesign>(field: K, value: EviteDesign[K]) => void;
  onUpdateStyle: <K extends keyof StudioStyleConfig>(
    key: K,
    value: StudioStyleConfig[K],
    options?: { coalesce?: boolean }
  ) => void;
  onChangeBackdropMode: (mode: TextBackdropMode) => void;
}

export function TypographyTab({
  design,
  backdropMode,
  recentColors,
  onRecordRecentColor,
  onUpdateField,
  onUpdateStyle,
  onChangeBackdropMode,
}: TypographyTabProps) {
  const { styleConfig } = design;
  const [colorTarget, setColorTarget] = useState<'headlineColor' | 'bodyColor'>(
    'headlineColor'
  );

  return (
    <div className="space-y-4">
      {/* Headline & Body Fonts */}
      <div className="space-y-3">
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="evite-headline-font"
              className="text-[14px] font-medium text-[var(--iqc-text)]"
            >
              Headline font
            </label>
            <span className="text-[12px] text-[var(--iqc-text-muted)]">16 curated fonts</span>
          </div>
          <FontStyleDropdown
            id="evite-headline-font"
            value={design.fontStyle}
            onChange={(fontStyle: FontStyle) => onUpdateField('fontStyle', fontStyle)}
            openDirection="down"
          />
        </div>

        <div>
          <label
            htmlFor="evite-body-font"
            className="mb-1 block text-[14px] font-medium text-[var(--iqc-text)]"
          >
            Body font
          </label>
          <FontStyleDropdown
            id="evite-body-font"
            value={styleConfig.bodyFontStyle}
            onChange={(fontStyle: FontStyle) => onUpdateStyle('bodyFontStyle', fontStyle)}
            openDirection="down"
          />
        </div>
      </div>

      {/* Live Headline & Body Color Spectrum Picker */}
      <div className="space-y-2.5 border-t border-[var(--iqc-divider)] pt-4">
        <div
          role="radiogroup"
          aria-label="Typography color target"
          className="grid grid-cols-2 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1"
        >
          {(
            [
              { id: 'headlineColor', label: 'Headline Color' },
              { id: 'bodyColor', label: 'Body Text Color' },
            ] as const
          ).map((target) => {
            const active = colorTarget === target.id;
            return (
              <button
                key={target.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setColorTarget(target.id)}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] px-2 text-[13px] font-medium transition-[background-color,color] duration-150 ${
                  active
                    ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/25"
                  style={{ backgroundColor: styleConfig[target.id] }}
                />
                <span className="truncate">{target.label}</span>
              </button>
            );
          })}
        </div>

        <SpectrumColorPicker
          compact
          value={styleConfig[colorTarget]}
          onChange={(hex, opts) => onUpdateStyle(colorTarget, hex, opts)}
          recentColors={recentColors}
          onRecordRecent={onRecordRecentColor}
          label={colorTarget === 'headlineColor' ? 'Headline Color' : 'Body Text Color'}
        />
      </div>

      {/* Precision Typography Sliders */}
      <div className="space-y-3 border-t border-[var(--iqc-divider)] pt-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="slider-title-size"
                className="text-[13px] font-medium text-[var(--iqc-text)]"
              >
                Title size
              </label>
              <span className="tabular-nums text-[12px] text-[var(--iqc-accent-text)]">
                {styleConfig.titleSize}%
              </span>
            </div>
            <input
              id="slider-title-size"
              type="range"
              min={70}
              max={150}
              step={2}
              value={styleConfig.titleSize}
              onChange={(e) =>
                onUpdateStyle('titleSize', Number(e.target.value), { coalesce: true })
              }
              className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="slider-body-size"
                className="text-[13px] font-medium text-[var(--iqc-text)]"
              >
                Body size
              </label>
              <span className="tabular-nums text-[12px] text-[var(--iqc-accent-text)]">
                {styleConfig.bodySize}%
              </span>
            </div>
            <input
              id="slider-body-size"
              type="range"
              min={80}
              max={130}
              step={2}
              value={styleConfig.bodySize}
              onChange={(e) =>
                onUpdateStyle('bodySize', Number(e.target.value), { coalesce: true })
              }
              className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="slider-letter-spacing"
                className="text-[13px] font-medium text-[var(--iqc-text)]"
              >
                Letter spacing
              </label>
              <span className="tabular-nums text-[12px] text-[var(--iqc-accent-text)]">
                {styleConfig.letterSpacing.toFixed(2)}em
              </span>
            </div>
            <input
              id="slider-letter-spacing"
              type="range"
              min={-0.04}
              max={0.2}
              step={0.01}
              value={styleConfig.letterSpacing}
              onChange={(e) =>
                onUpdateStyle('letterSpacing', Number(e.target.value), { coalesce: true })
              }
              className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="slider-line-height"
                className="text-[13px] font-medium text-[var(--iqc-text)]"
              >
                Line height
              </label>
              <span className="tabular-nums text-[12px] text-[var(--iqc-accent-text)]">
                {styleConfig.lineHeight.toFixed(2)}
              </span>
            </div>
            <input
              id="slider-line-height"
              type="range"
              min={1.1}
              max={2.0}
              step={0.05}
              value={styleConfig.lineHeight}
              onChange={(e) =>
                onUpdateStyle('lineHeight', Number(e.target.value), { coalesce: true })
              }
              className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="slider-vertical-offset"
              className="text-[13px] font-medium text-[var(--iqc-text)]"
            >
              Vertical text offset
            </label>
            <span className="tabular-nums text-[12px] text-[var(--iqc-accent-text)]">
              {styleConfig.verticalOffset > 0
                ? `+${styleConfig.verticalOffset}px`
                : `${styleConfig.verticalOffset}px`}
            </span>
          </div>
          <input
            id="slider-vertical-offset"
            type="range"
            min={-80}
            max={80}
            step={2}
            value={styleConfig.verticalOffset}
            onChange={(e) =>
              onUpdateStyle('verticalOffset', Number(e.target.value), { coalesce: true })
            }
            className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
          />
        </div>
      </div>

      {/* Text Effect & Legibility Backdrop */}
      <div className="grid grid-cols-1 gap-3 border-t border-[var(--iqc-divider)] pt-4 sm:grid-cols-2">
        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-[var(--iqc-text)]">
            Text effect
          </span>
          <div
            role="radiogroup"
            aria-label="Text effect"
            className="grid grid-cols-3 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1"
          >
            {(
              [
                { id: 'none', label: 'None' },
                { id: 'gold', label: 'Gold' },
                { id: 'shadow', label: 'Shadow' },
              ] as const
            ).map((opt) => {
              const active = styleConfig.textEffect === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onUpdateStyle('textEffect', opt.id as TextEffectMode)}
                  className={`min-h-[44px] rounded-[8px] text-[13px] font-medium transition-[background-color,color] duration-150 ${
                    active
                      ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                      : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-[var(--iqc-text)]">
            Text backdrop
          </span>
          <div
            role="radiogroup"
            aria-label="Text legibility backdrop"
            className="grid grid-cols-3 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1"
          >
            {(
              [
                { id: 'auto', label: 'Auto' },
                { id: 'soft', label: 'Panel' },
                { id: 'none', label: 'None' },
              ] as const
            ).map((mode) => {
              const active = backdropMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChangeBackdropMode(mode.id)}
                  className={`min-h-[44px] rounded-[8px] text-[13px] font-medium transition-[background-color,color] duration-150 ${
                    active
                      ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                      : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
