import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import type {
  BackdropCornerRadius,
  EviteDesign,
  FontStyle,
  StudioStyleConfig,
  TextBackdropStyle,
  TextEffectMode,
} from '../../types/evite';
import { MOTION_EFFECT_OPTIONS } from '../../utils/motionEngine';
import { FontStyleDropdown } from '../FontStyleDropdown';
import { SpectrumColorPicker } from '../SpectrumColorPicker';

interface TypographyTabProps {
  design: EviteDesign;
  recentColors: string[];
  onRecordRecentColor: (hex: string) => void;
  onRemoveRecentColor: (hex: string) => void;
  onClearRecentColors: () => void;
  onUpdateField: <K extends keyof EviteDesign>(field: K, value: EviteDesign[K]) => void;
  onUpdateStyle: <K extends keyof StudioStyleConfig>(
    key: K,
    value: StudioStyleConfig[K],
    options?: { coalesce?: boolean }
  ) => void;
}

const TEXT_EFFECT_OPTIONS: { id: TextEffectMode; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'gold', label: 'Liquid Gold Foil' },
  { id: 'rose-gold', label: 'Rose Gold Foil' },
  { id: 'silver', label: 'Silver Foil' },
  { id: 'shadow', label: 'Soft Drop Shadow' },
  { id: 'letterpress', label: 'Letterpress Stamp' },
  { id: 'glow', label: 'Soft Glow' },
  { id: 'outline', label: 'Editorial Outline' },
];

const TEXT_BACKDROP_OPTIONS: { id: TextBackdropStyle; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'frosted-glass', label: 'Frosted Glass' },
  { id: 'radial-vignette', label: 'Soft Radial Vignette' },
  { id: 'solid-cardstock', label: 'Solid Cardstock Panel' },
  { id: 'double-border', label: 'Double-Border Frame' },
];

const CORNER_RADIUS_OPTIONS: { id: BackdropCornerRadius; label: string }[] = [
  { id: 'sharp', label: 'Sharp' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'arch', label: 'Arch Top' },
];

function getWeightLabel(weight: number): string {
  if (weight <= 150) return 'Thin';
  if (weight <= 250) return 'Extra-Light';
  if (weight <= 350) return 'Light';
  if (weight <= 450) return 'Regular';
  if (weight <= 550) return 'Medium';
  if (weight <= 650) return 'Semi-Bold';
  if (weight <= 750) return 'Bold';
  if (weight <= 850) return 'Extra-Bold';
  return 'Black';
}

export function TypographyTab({
  design,
  recentColors,
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
  onUpdateField,
  onUpdateStyle,
}: TypographyTabProps) {
  const { styleConfig } = design;
  const [colorTarget, setColorTarget] = useState<'headlineColor' | 'bodyColor'>(
    'headlineColor'
  );
  const headlineWeight = styleConfig.headlineWeight ?? 500;
  const bodyWeight = styleConfig.bodyWeight ?? 500;

  return (
    <div className="space-y-5">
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
            <span className="text-[12px] text-[var(--iqc-text-muted)]">18 curated fonts</span>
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
          onRemoveRecent={onRemoveRecentColor}
          onClearRecent={onClearRecentColors}
          label={colorTarget === 'headlineColor' ? 'Headline Color' : 'Body Text Color'}
        />
      </div>

      {/* Precision Typography Sliders */}
      <div className="space-y-3 border-t border-[var(--iqc-divider)] pt-4">
        {/* Dedicated Headline & Body Font Boldness Sliders (100 - 900, step 50) */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="slider-headline-boldness"
                className="text-[13px] font-medium text-[var(--iqc-text)]"
              >
                Headline boldness
              </label>
              <span className="tabular-nums text-[12px] font-semibold text-[var(--iqc-accent-text)]">
                {headlineWeight} {getWeightLabel(headlineWeight)}
              </span>
            </div>
            <input
              id="slider-headline-boldness"
              type="range"
              min={100}
              max={900}
              step={50}
              value={headlineWeight}
              onChange={(e) =>
                onUpdateStyle('headlineWeight', Number(e.target.value), {
                  coalesce: true,
                })
              }
              className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="slider-body-boldness"
                className="text-[13px] font-medium text-[var(--iqc-text)]"
              >
                Body font boldness
              </label>
              <span className="tabular-nums text-[12px] font-semibold text-[var(--iqc-accent-text)]">
                {bodyWeight} {getWeightLabel(bodyWeight)}
              </span>
            </div>
            <input
              id="slider-body-boldness"
              type="range"
              min={100}
              max={900}
              step={50}
              value={bodyWeight}
              onChange={(e) =>
                onUpdateStyle('bodyWeight', Number(e.target.value), {
                  coalesce: true,
                })
              }
              className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
            />
          </div>
        </div>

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

      {/* Text Effects Selector (Headline & Accent) */}
      <div className="space-y-3 border-t border-[var(--iqc-divider)] pt-4">
        <div>
          <span className="mb-2 block text-[14px] font-semibold text-[var(--iqc-text)]">
            Text effects (headline &amp; accent)
          </span>
          <div
            role="radiogroup"
            aria-label="Text effect"
            className="grid grid-cols-2 gap-1.5"
          >
            {TEXT_EFFECT_OPTIONS.map((opt) => {
              const active = styleConfig.textEffect === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onUpdateStyle('textEffect', opt.id)}
                  className={`min-h-[44px] rounded-[10px] border px-2.5 py-2 text-[12px] font-semibold transition-[background-color,border-color,color] duration-150 ${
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

        {/* Effect Intensity Slider (0% - 100%) */}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="slider-effect-intensity"
              className="text-[13px] font-medium text-[var(--iqc-text)]"
            >
              Effect intensity
            </label>
            <span className="tabular-nums text-[12px] text-[var(--iqc-accent-text)]">
              {styleConfig.effectIntensity}%
            </span>
          </div>
          <input
            id="slider-effect-intensity"
            type="range"
            min={0}
            max={100}
            step={2}
            value={styleConfig.effectIntensity}
            onChange={(e) =>
              onUpdateStyle('effectIntensity', Number(e.target.value), { coalesce: true })
            }
            className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
          />
        </div>
      </div>

      {/* Motion Overlay & Animation (Optional 4-Second Loop) */}
      <div className="space-y-2.5 border-t border-[var(--iqc-divider)] pt-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--iqc-text)]">
            <Sparkles className="h-4 w-4 text-[var(--iqc-accent-text)]" />
            Motion Overlay &amp; Animation
          </span>
          <span className="rounded-full border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--iqc-accent-text)]">
            4s loop
          </span>
        </div>
        <p className="text-[12px] leading-relaxed text-[var(--iqc-text-muted)]">
          Optional subtle motion graphics that export as a share-ready video alongside your High-Res PNG.
        </p>
        <div
          role="radiogroup"
          aria-label="Motion overlay preset"
          className="grid grid-cols-1 gap-1.5 sm:grid-cols-2"
        >
          {MOTION_EFFECT_OPTIONS.map((opt) => {
            const active = styleConfig.motionEffect === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onUpdateStyle('motionEffect', opt.id)}
                className={`flex min-h-[44px] flex-col items-start justify-center rounded-[10px] border px-3 py-2 text-left transition-[background-color,border-color,color] duration-150 ${
                  active
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                }`}
              >
                <span className="text-[12px] font-semibold leading-tight">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Text Backdrop Selector (Behind Event Text Container) */}
      <div className="space-y-3 border-t border-[var(--iqc-divider)] pt-4">
        <div>
          <span className="mb-2 block text-[14px] font-semibold text-[var(--iqc-text)]">
            Text backdrop
          </span>
          <div
            role="radiogroup"
            aria-label="Text backdrop style"
            className="grid grid-cols-2 gap-1.5"
          >
            {TEXT_BACKDROP_OPTIONS.map((opt) => {
              const active = styleConfig.backdropStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onUpdateStyle('backdropStyle', opt.id)}
                  className={`min-h-[44px] rounded-[10px] border px-2.5 py-2 text-[12px] font-semibold transition-[background-color,border-color,color] duration-150 ${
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

        {/* Backdrop Customization Controls */}
        {styleConfig.backdropStyle !== 'none' && (
          <div className="space-y-3 pt-1">
            <SpectrumColorPicker
              compact
              value={styleConfig.backdropColor}
              onChange={(hex, opts) => onUpdateStyle('backdropColor', hex, opts)}
              recentColors={recentColors}
              onRecordRecent={onRecordRecentColor}
              onRemoveRecent={onRemoveRecentColor}
              onClearRecent={onClearRecentColors}
              label="Backdrop Color"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="slider-backdrop-opacity"
                    className="text-[13px] font-medium text-[var(--iqc-text)]"
                  >
                    Backdrop opacity
                  </label>
                  <span className="tabular-nums text-[12px] text-[var(--iqc-accent-text)]">
                    {styleConfig.backdropOpacity}%
                  </span>
                </div>
                <input
                  id="slider-backdrop-opacity"
                  type="range"
                  min={0}
                  max={100}
                  step={2}
                  value={styleConfig.backdropOpacity}
                  onChange={(e) =>
                    onUpdateStyle('backdropOpacity', Number(e.target.value), {
                      coalesce: true,
                    })
                  }
                  className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="slider-backdrop-padding"
                    className="text-[13px] font-medium text-[var(--iqc-text)]"
                  >
                    Inner padding
                  </label>
                  <span className="tabular-nums text-[12px] text-[var(--iqc-accent-text)]">
                    {styleConfig.backdropPadding}px
                  </span>
                </div>
                <input
                  id="slider-backdrop-padding"
                  type="range"
                  min={12}
                  max={48}
                  step={2}
                  value={styleConfig.backdropPadding}
                  onChange={(e) =>
                    onUpdateStyle('backdropPadding', Number(e.target.value), {
                      coalesce: true,
                    })
                  }
                  className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
                />
              </div>
            </div>

            {styleConfig.backdropStyle !== 'radial-vignette' && (
              <div>
                <span className="mb-1.5 block text-[13px] font-medium text-[var(--iqc-text)]">
                  Corner radius
                </span>
                <div
                  role="radiogroup"
                  aria-label="Backdrop corner radius"
                  className="grid grid-cols-3 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1"
                >
                  {CORNER_RADIUS_OPTIONS.map((opt) => {
                    const active = styleConfig.backdropRadius === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onUpdateStyle('backdropRadius', opt.id)}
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
            )}
          </div>
        )}
      </div>
    </div>
  );
}
