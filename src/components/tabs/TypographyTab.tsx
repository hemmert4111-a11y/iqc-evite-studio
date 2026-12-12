import { useState } from 'react';
import { Link2, Move, RotateCcw, Sparkles, Unlink2 } from 'lucide-react';
import type {
  BackdropCornerRadius,
  CustomTextBox,
  EviteDesign,
  FontStyle,
  StudioStyleConfig,
  TextBackdropStyle,
  TextEffectMode,
  TextSuiteTarget,
  TextTargetStyle,
} from '../../types/evite';
import { MOTION_EFFECT_OPTIONS } from '../../utils/motionEngine';
import { getSwatchBackgroundStyle } from '../../utils/colorGradients';
import {
  formatTextOffsetPercent,
  resolveTextOffsets,
  TEXT_OFFSET_MAX,
  TEXT_OFFSET_MIN,
} from '../../utils/textPositioning';
import type { TextElementRole, TextElementStyle } from '../../utils/textElements';
import type { DesignerFontPairing } from '../../utils/textSuitePresets';
import { FontStyleDropdown } from '../FontStyleDropdown';
import { SpectrumColorPicker } from '../SpectrumColorPicker';
import { TouchSlider } from '../TouchSlider';
import { FontPairingsBar } from '../text-suite/FontPairingsBar';
import { TextSpacingFxPanel } from '../text-suite/TextSpacingFxPanel';
import { UnlinkedTextControls } from './UnlinkedTextControls';

interface TypographyTabProps {
  design: EviteDesign;
  recentColors: string[];
  activeUnlinkedRole: TextElementRole;
  selectedCustomBox: CustomTextBox | null;
  onSelectUnlinkedRole: (role: TextElementRole) => void;
  onToggleTextUnlinked: (unlinked: boolean) => void;
  onUpdateUnlinkedTextElement: (
    role: TextElementRole,
    patch: Partial<TextElementStyle>,
    options?: { coalesce?: boolean; record?: boolean }
  ) => void;
  onApplyFontPairing: (pairing: DesignerFontPairing) => void;
  onUpdateTextSuiteTarget: (
    target: TextSuiteTarget,
    patch: Partial<TextTargetStyle>,
    options?: { coalesce?: boolean }
  ) => void;
  onResetTextSuiteTarget: (target: TextSuiteTarget) => void;
  onUpdateCustomTextBox: (
    id: string,
    patch: Partial<CustomTextBox>,
    options?: { coalesce?: boolean; record?: boolean }
  ) => void;
  onRecordRecentColor: (hex: string) => void;
  onRemoveRecentColor: (hex: string) => void;
  onClearRecentColors: () => void;
  onUpdateField: <K extends keyof EviteDesign>(field: K, value: EviteDesign[K]) => void;
  onUpdateStyle: <K extends keyof StudioStyleConfig>(
    key: K,
    value: StudioStyleConfig[K],
    options?: { coalesce?: boolean }
  ) => void;
  onUpdateTextOffset: (
    offsetX: number,
    offsetY: number,
    options?: { coalesce?: boolean; record?: boolean }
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
  activeUnlinkedRole,
  selectedCustomBox,
  onSelectUnlinkedRole,
  onToggleTextUnlinked,
  onUpdateUnlinkedTextElement,
  onApplyFontPairing,
  onUpdateTextSuiteTarget,
  onResetTextSuiteTarget,
  onUpdateCustomTextBox,
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
  onUpdateField,
  onUpdateStyle,
  onUpdateTextOffset,
}: TypographyTabProps) {
  const { styleConfig } = design;
  const isTextUnlinked = styleConfig.isTextUnlinked === true;
  const resolvedOffsets = resolveTextOffsets(styleConfig);
  const isOffsetMoved = resolvedOffsets.x !== 0 || resolvedOffsets.y !== 0;
  const [colorTarget, setColorTarget] = useState<
    'headlineColor' | 'accentColor' | 'bodyColor'
  >('headlineColor');
  const headlineWeight = styleConfig.headlineWeight ?? 500;
  const bodyWeight = styleConfig.bodyWeight ?? 500;

  return (
    <div className="space-y-5">
      {/* Text Layers Mode Toggle: Linked | Unlinked */}
      <div className="rounded-[14px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)]/75 p-2.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-semibold text-[var(--iqc-text)]">
            Text Layers
          </span>
          <span className="text-[11px] text-[var(--iqc-text-muted)]">
            {isTextUnlinked ? 'Independent layers' : 'Unified layout'}
          </span>
        </div>
        <div
          role="radiogroup"
          aria-label="Text layers mode"
          className="grid grid-cols-2 gap-1 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-1"
        >
          <button
            type="button"
            role="radio"
            aria-checked={!isTextUnlinked}
            data-text-layers-mode="linked"
            onClick={() => onToggleTextUnlinked(false)}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-[8px] px-2.5 text-[12.5px] font-semibold transition-[background-color,color] duration-150 ${
              !isTextUnlinked
                ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            Linked
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={isTextUnlinked}
            data-text-layers-mode="unlinked"
            onClick={() => onToggleTextUnlinked(true)}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-[8px] px-2.5 text-[12.5px] font-semibold transition-[background-color,color] duration-150 ${
              isTextUnlinked
                ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
            }`}
          >
            <Unlink2 className="h-3.5 w-3.5" />
            Unlinked
          </button>
        </div>
      </div>

      {isTextUnlinked ? (
        <UnlinkedTextControls
          design={design}
          activeRole={activeUnlinkedRole}
          onSelectRole={onSelectUnlinkedRole}
          onUpdateElementStyle={onUpdateUnlinkedTextElement}
          recentColors={recentColors}
          onRecordRecentColor={onRecordRecentColor}
          onRemoveRecentColor={onRemoveRecentColor}
          onClearRecentColors={onClearRecentColors}
        />
      ) : (
        <>
      {/* 1-Click Designer Font Pairings */}
      <FontPairingsBar
        headlineFont={design.fontStyle}
        bodyFont={styleConfig.bodyFontStyle}
        onApplyPairing={onApplyFontPairing}
      />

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

      {/* Live Headline, Accent & Body Color Spectrum Picker */}
      <div className="space-y-2.5 border-t border-[var(--iqc-divider)] pt-4">
        <div
          role="radiogroup"
          aria-label="Typography color target"
          className="grid grid-cols-3 gap-1 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1"
        >
          {(
            [
              { id: 'headlineColor', label: 'Headline' },
              { id: 'accentColor', label: 'Accent' },
              { id: 'bodyColor', label: 'Body' },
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
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] px-2 text-[12.5px] font-medium transition-[background-color,color] duration-150 ${
                  active
                    ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/25"
                  style={getSwatchBackgroundStyle(styleConfig[target.id])}
                />
                <span className="truncate">{target.label}</span>
              </button>
            );
          })}
        </div>

        <SpectrumColorPicker
          compact
          allowGradient
          value={styleConfig[colorTarget]}
          onChange={(hex, opts) => onUpdateStyle(colorTarget, hex, opts)}
          recentColors={recentColors}
          onRecordRecent={onRecordRecentColor}
          onRemoveRecent={onRemoveRecentColor}
          onClearRecent={onClearRecentColors}
          label={
            colorTarget === 'headlineColor'
              ? 'Headline Color'
              : colorTarget === 'accentColor'
                ? 'Accent / Divider Color'
                : 'Body Text Color'
          }
        />
      </div>

      {/* Precision Typography Sliders */}
      <div className="space-y-3 border-t border-[var(--iqc-divider)] pt-4">
        {/* Dedicated Headline & Body Font Boldness Sliders (100 - 900, step 50) */}
        <TouchSlider
          id="slider-headline-boldness"
          label="Headline boldness"
          value={headlineWeight}
          min={100}
          max={900}
          step={50}
          valueLabel={`${headlineWeight} ${getWeightLabel(headlineWeight)}`}
          onChange={(v, opts) => onUpdateStyle('headlineWeight', v, opts)}
        />

        <TouchSlider
          id="slider-body-boldness"
          label="Body font boldness"
          value={bodyWeight}
          min={100}
          max={900}
          step={50}
          valueLabel={`${bodyWeight} ${getWeightLabel(bodyWeight)}`}
          onChange={(v, opts) => onUpdateStyle('bodyWeight', v, opts)}
        />

        <TouchSlider
          id="slider-title-size"
          label="Title size"
          value={styleConfig.titleSize}
          min={70}
          max={150}
          step={2}
          valueLabel={`${styleConfig.titleSize}%`}
          onChange={(v, opts) => onUpdateStyle('titleSize', v, opts)}
        />

        <TouchSlider
          id="slider-body-size"
          label="Body size"
          value={styleConfig.bodySize}
          min={80}
          max={130}
          step={2}
          valueLabel={`${styleConfig.bodySize}%`}
          onChange={(v, opts) => onUpdateStyle('bodySize', v, opts)}
        />

        <TouchSlider
          id="slider-letter-spacing"
          label="Letter spacing"
          value={styleConfig.letterSpacing}
          min={-0.04}
          max={0.2}
          step={0.01}
          valueLabel={`${styleConfig.letterSpacing.toFixed(2)}em`}
          onChange={(v, opts) => onUpdateStyle('letterSpacing', v, opts)}
        />

        <TouchSlider
          id="slider-line-height"
          label="Line height"
          value={styleConfig.lineHeight}
          min={1.1}
          max={2.0}
          step={0.05}
          valueLabel={styleConfig.lineHeight.toFixed(2)}
          onChange={(v, opts) => onUpdateStyle('lineHeight', v, opts)}
        />

        <div className="space-y-3 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--iqc-text)]">
                <Move className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                Text position (2D)
              </span>
              <p className="text-[11px] text-[var(--iqc-text-muted)]">
                Drag text directly on the card or fine-tune below
              </p>
            </div>
            <button
              type="button"
              disabled={!isOffsetMoved}
              onClick={() => onUpdateTextOffset(0, 0)}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[11px] font-semibold text-[var(--iqc-text)] transition-[border-color,color,opacity] duration-150 hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <RotateCcw className="h-3 w-3" />
              Center / Reset
            </button>
          </div>

          <TouchSlider
            id="slider-vertical-offset"
            label="Vertical offset (Top ↔ Bottom)"
            value={resolvedOffsets.y}
            min={TEXT_OFFSET_MIN}
            max={TEXT_OFFSET_MAX}
            step={1}
            valueLabel={formatTextOffsetPercent(resolvedOffsets.y)}
            onChange={(v, opts) =>
              onUpdateTextOffset(resolvedOffsets.x, v, opts)
            }
          />

          <TouchSlider
            id="slider-horizontal-offset"
            label="Horizontal offset (Left ↔ Right)"
            value={resolvedOffsets.x}
            min={TEXT_OFFSET_MIN}
            max={TEXT_OFFSET_MAX}
            step={1}
            valueLabel={formatTextOffsetPercent(resolvedOffsets.x)}
            onChange={(v, opts) =>
              onUpdateTextOffset(v, resolvedOffsets.y, opts)
            }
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
        <TouchSlider
          id="slider-effect-intensity"
          label="Effect intensity"
          value={styleConfig.effectIntensity}
          min={0}
          max={100}
          step={2}
          valueLabel={`${styleConfig.effectIntensity}%`}
          onChange={(v, opts) => onUpdateStyle('effectIntensity', v, opts)}
        />
      </div>
        </>
      )}

      {/* Full Text Suite: Spacing, Alignment, Case, Outline & Drop Shadow */}
      <TextSpacingFxPanel
        styleConfig={styleConfig}
        selectedCustomBox={selectedCustomBox}
        onUpdateTargetStyle={onUpdateTextSuiteTarget}
        onResetTargetStyle={onResetTextSuiteTarget}
        onUpdateCustomBox={onUpdateCustomTextBox}
        recentColors={recentColors}
        onRecordRecentColor={onRecordRecentColor}
        onRemoveRecentColor={onRemoveRecentColor}
        onClearRecentColors={onClearRecentColors}
      />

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

      {/* Text Backdrop Selector (Behind Event Text Container - Linked Mode Only) */}
      {!isTextUnlinked && (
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
              allowGradient
              value={styleConfig.backdropColor}
              onChange={(hex, opts) => onUpdateStyle('backdropColor', hex, opts)}
              recentColors={recentColors}
              onRecordRecent={onRecordRecentColor}
              onRemoveRecent={onRemoveRecentColor}
              onClearRecent={onClearRecentColors}
              label="Backdrop Color"
            />

            <div className="space-y-3">
              <TouchSlider
                id="slider-backdrop-opacity"
                label="Backdrop opacity"
                value={styleConfig.backdropOpacity}
                min={0}
                max={100}
                step={2}
                valueLabel={`${styleConfig.backdropOpacity}%`}
                onChange={(v, opts) => onUpdateStyle('backdropOpacity', v, opts)}
              />

              <TouchSlider
                id="slider-backdrop-padding"
                label="Inner padding"
                value={styleConfig.backdropPadding}
                min={12}
                max={48}
                step={2}
                valueLabel={`${styleConfig.backdropPadding}px`}
                onChange={(v, opts) => onUpdateStyle('backdropPadding', v, opts)}
              />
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
      )}
    </div>
  );
}
