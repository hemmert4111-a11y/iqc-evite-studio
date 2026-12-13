import { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ChevronDown,
  RotateCcw,
  Sparkles,
  Type,
} from 'lucide-react';
import type {
  CustomTextBox,
  StudioStyleConfig,
  TextSuiteAlign,
  TextSuiteTarget,
  TextSuiteTransform,
  TextTargetStyle,
} from '../../types/evite';
import { resolveTextTargetStyle } from '../../utils/textSuitePresets';
import { TouchSlider } from '../TouchSlider';
import { SpectrumColorPicker } from '../SpectrumColorPicker';

interface TextSpacingFxPanelProps {
  styleConfig: StudioStyleConfig;
  selectedCustomBox: CustomTextBox | null;
  onUpdateTargetStyle: (
    target: TextSuiteTarget,
    patch: Partial<TextTargetStyle>,
    options?: { coalesce?: boolean }
  ) => void;
  onResetTargetStyle: (target: TextSuiteTarget) => void;
  onUpdateCustomBox?: (
    id: string,
    patch: Partial<CustomTextBox>,
    options?: { coalesce?: boolean }
  ) => void;
  recentColors: string[];
  onRecordRecentColor: (hex: string) => void;
  onRemoveRecentColor: (hex: string) => void;
  onClearRecentColors: () => void;
}

const TARGET_TABS: { id: TextSuiteTarget; label: string }[] = [
  { id: 'headline', label: 'Headline' },
  { id: 'body', label: 'Body' },
  { id: 'accent', label: 'Accent' },
];

const ALIGN_OPTIONS: {
  id: TextSuiteAlign;
  label: string;
  Icon?: typeof AlignLeft;
}[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'left', label: 'Left', Icon: AlignLeft },
  { id: 'center', label: 'Center', Icon: AlignCenter },
  { id: 'right', label: 'Right', Icon: AlignRight },
];

const CASE_OPTIONS: { id: TextSuiteTransform; label: string }[] = [
  { id: 'none', label: 'Normal' },
  { id: 'uppercase', label: 'UPPER' },
  { id: 'capitalize', label: 'Title' },
];

export function TextSpacingFxPanel({
  styleConfig,
  selectedCustomBox,
  onUpdateTargetStyle,
  onResetTargetStyle,
  onUpdateCustomBox,
  recentColors,
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
}: TextSpacingFxPanelProps) {
  const [target, setTarget] = useState<TextSuiteTarget | 'custom'>('headline');
  const [spacingOpen, setSpacingOpen] = useState(true);
  const [fxOpen, setFxOpen] = useState(true);

  const effectiveTarget: TextSuiteTarget | 'custom' =
    target === 'custom' && selectedCustomBox ? 'custom' : target === 'custom' ? 'headline' : target;

  const activeStyle: TextTargetStyle =
    effectiveTarget === 'custom' && selectedCustomBox
      ? {
          letterSpacing: selectedCustomBox.letterSpacing,
          lineHeight: selectedCustomBox.lineHeight,
          textAlign: selectedCustomBox.textAlign,
          textTransform: selectedCustomBox.textTransform,
          outlineEnabled: selectedCustomBox.outlineEnabled,
          outlineWidth: selectedCustomBox.outlineWidth,
          outlineColor: selectedCustomBox.outlineColor,
          shadowEnabled: selectedCustomBox.shadowEnabled,
          shadowBlur: selectedCustomBox.shadowBlur,
          shadowOffsetX: selectedCustomBox.shadowOffsetX,
          shadowOffsetY: selectedCustomBox.shadowOffsetY,
          shadowOpacity: selectedCustomBox.shadowOpacity,
          shadowColor: selectedCustomBox.shadowColor,
        }
      : resolveTextTargetStyle(
          styleConfig,
          effectiveTarget === 'custom' ? 'headline' : effectiveTarget
        );

  const applyPatch = (
    patch: Partial<TextTargetStyle>,
    options?: { coalesce?: boolean }
  ) => {
    if (effectiveTarget === 'custom' && selectedCustomBox && onUpdateCustomBox) {
      const boxPatch: Partial<CustomTextBox> = { ...patch } as Partial<CustomTextBox>;
      if (patch.textAlign === 'auto') {
        boxPatch.textAlign = 'center';
      }
      onUpdateCustomBox(selectedCustomBox.id, boxPatch, options);
      return;
    }
    onUpdateTargetStyle(
      effectiveTarget === 'custom' ? 'headline' : effectiveTarget,
      patch,
      options
    );
  };

  return (
    <div
      data-text-spacing-fx-panel="true"
      className="space-y-3 border-t border-[var(--iqc-divider)] pt-4"
    >
      {/* Target Selector + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Text suite styling target"
          className="flex flex-wrap gap-1 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1"
        >
          {TARGET_TABS.map((t) => {
            const active = effectiveTarget === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-text-suite-target={t.id}
                onClick={() => setTarget(t.id)}
                className={`min-h-[34px] rounded-[7px] px-2.5 text-[11.5px] font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
          {selectedCustomBox && (
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTarget === 'custom'}
              data-text-suite-target="custom"
              onClick={() => setTarget('custom')}
              className={`min-h-[34px] rounded-[7px] px-2.5 text-[11.5px] font-semibold transition-colors ${
                effectiveTarget === 'custom'
                  ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'text-[var(--iqc-accent-text)] hover:text-[var(--iqc-text)]'
              }`}
            >
              Custom Box
            </button>
          )}
        </div>

        <button
          type="button"
          data-reset-text-suite="true"
          onClick={() => {
            if (effectiveTarget === 'custom' && selectedCustomBox && onUpdateCustomBox) {
              onUpdateCustomBox(selectedCustomBox.id, {
                letterSpacing: 0.04,
                lineHeight: 1.35,
                textAlign: 'center',
                textTransform: 'none',
                outlineEnabled: false,
                outlineWidth: 1.5,
                outlineColor: '#0F1C2E',
                shadowEnabled: false,
                shadowBlur: 6,
                shadowOffsetX: 0,
                shadowOffsetY: 2,
                shadowOpacity: 0.45,
                shadowColor: '#000000',
                curveAmount: 0,
              });
            } else {
              onResetTargetStyle(
                effectiveTarget === 'custom' ? 'headline' : effectiveTarget
              );
            }
          }}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[11px] font-semibold text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)]"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* Collapsible Section 1: Spacing, Alignment & Case */}
      <div className="rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/45">
        <button
          type="button"
          aria-expanded={spacingOpen}
          onClick={() => setSpacingOpen((p) => !p)}
          className="flex min-h-[42px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-[13px] font-semibold text-[var(--iqc-text)]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Type className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
            Spacing, Alignment &amp; Case
          </span>
          <ChevronDown
            className={`h-4 w-4 text-[var(--iqc-text-muted)] transition-transform ${
              spacingOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {spacingOpen && (
          <div className="space-y-3 border-t border-[var(--iqc-divider)] p-3">
            <TouchSlider
              id="slider-suite-letter-spacing"
              label="Letter spacing"
              value={activeStyle.letterSpacing}
              min={-0.05}
              max={0.35}
              step={0.01}
              buttonStep={0.02}
              valueLabel={`${activeStyle.letterSpacing.toFixed(2)}em`}
              onChange={(letterSpacing, opts) =>
                applyPatch({ letterSpacing }, opts)
              }
            />

            <TouchSlider
              id="slider-suite-line-height"
              label="Line height"
              value={activeStyle.lineHeight}
              min={0.9}
              max={2.0}
              step={0.05}
              valueLabel={activeStyle.lineHeight.toFixed(2)}
              onChange={(lineHeight, opts) => applyPatch({ lineHeight }, opts)}
            />

            {/* Curve / Arch Slider (Headline, Accent, or Selected Custom Box) */}
            {(effectiveTarget === 'headline' ||
              effectiveTarget === 'accent' ||
              effectiveTarget === 'custom') && (
              <div className="space-y-2 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)]/55 p-2.5">
                <TouchSlider
                  id="slider-suite-curve-amount"
                  label="Curve / Arch"
                  value={activeStyle.curveAmount ?? 0}
                  min={-100}
                  max={100}
                  step={5}
                  valueLabel={
                    (activeStyle.curveAmount ?? 0) === 0
                      ? 'Flat (0)'
                      : `${(activeStyle.curveAmount ?? 0) > 0 ? '+' : ''}${
                          activeStyle.curveAmount ?? 0
                        }`
                  }
                  onChange={(curveAmount, opts) =>
                    applyPatch({ curveAmount }, opts)
                  }
                />
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { value: -40, label: 'Smile (-40)' },
                    { value: 0, label: 'Flat (0)' },
                    { value: 40, label: 'Arch (+40)' },
                  ].map((chip) => {
                    const isChipActive = (activeStyle.curveAmount ?? 0) === chip.value;
                    return (
                      <button
                        key={chip.value}
                        type="button"
                        data-curve-chip={chip.value}
                        onClick={() => applyPatch({ curveAmount: chip.value })}
                        className={`min-h-[32px] rounded-[7px] border px-2 text-[11px] font-semibold transition-colors ${
                          isChipActive
                            ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
                            : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Alignment Segmented Control */}
            <div>
              <span className="mb-1.5 block text-[12px] font-medium text-[var(--iqc-text-muted)]">
                Alignment
              </span>
              <div
                role="radiogroup"
                aria-label="Text alignment"
                className="grid grid-cols-4 gap-1 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] p-1"
              >
                {ALIGN_OPTIONS.map(({ id, label, Icon }) => {
                  const active = activeStyle.textAlign === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      data-text-align-btn={id}
                      onClick={() => applyPatch({ textAlign: id })}
                      className={`flex min-h-[36px] items-center justify-center gap-1 rounded-[7px] px-1.5 text-[11.5px] font-semibold transition-colors ${
                        active
                          ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                          : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                      }`}
                    >
                      {Icon && <Icon className="h-3.5 w-3.5" />}
                      <span className={Icon ? 'hidden sm:inline' : ''}>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Case Transform Segmented Control */}
            <div>
              <span className="mb-1.5 block text-[12px] font-medium text-[var(--iqc-text-muted)]">
                Case transform
              </span>
              <div
                role="radiogroup"
                aria-label="Text case transform"
                className="grid grid-cols-3 gap-1 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] p-1"
              >
                {CASE_OPTIONS.map((opt) => {
                  const active = activeStyle.textTransform === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      data-text-case-btn={opt.id}
                      onClick={() => applyPatch({ textTransform: opt.id })}
                      className={`min-h-[36px] rounded-[7px] px-2 text-[11.5px] font-semibold transition-colors ${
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
          </div>
        )}
      </div>

      {/* Collapsible Section 2: Text Outline & Drop Shadow (Readability FX) */}
      <div className="rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/45">
        <button
          type="button"
          aria-expanded={fxOpen}
          onClick={() => setFxOpen((p) => !p)}
          className="flex min-h-[42px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-[13px] font-semibold text-[var(--iqc-text)]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
            Text Outline &amp; Drop Shadow
          </span>
          <ChevronDown
            className={`h-4 w-4 text-[var(--iqc-text-muted)] transition-transform ${
              fxOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {fxOpen && (
          <div className="space-y-3.5 border-t border-[var(--iqc-divider)] p-3">
            {/* Text Outline (Stroke) */}
            <div className="space-y-2.5">
              <label className="flex min-h-[38px] cursor-pointer items-center justify-between gap-2 text-[12.5px] font-semibold text-[var(--iqc-text)]">
                <span>Text Outline (Stroke)</span>
                <input
                  type="checkbox"
                  data-text-outline-toggle="true"
                  checked={activeStyle.outlineEnabled}
                  onChange={(e) =>
                    applyPatch({ outlineEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--iqc-accent)]"
                />
              </label>

              {activeStyle.outlineEnabled && (
                <div className="space-y-2.5 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-2.5">
                  <TouchSlider
                    id="slider-suite-outline-width"
                    label="Outline thickness"
                    value={activeStyle.outlineWidth}
                    min={0.5}
                    max={4}
                    step={0.25}
                    valueLabel={`${activeStyle.outlineWidth.toFixed(1)}px`}
                    onChange={(outlineWidth, opts) =>
                      applyPatch({ outlineWidth }, opts)
                    }
                  />
                  <SpectrumColorPicker
                    compact
                    allowGradient={false}
                    value={activeStyle.outlineColor}
                    onChange={(outlineColor, opts) =>
                      applyPatch({ outlineColor }, opts)
                    }
                    recentColors={recentColors}
                    onRecordRecent={onRecordRecentColor}
                    onRemoveRecent={onRemoveRecentColor}
                    onClearRecent={onClearRecentColors}
                    label="Outline Color"
                  />
                </div>
              )}
            </div>

            {/* Drop Shadow */}
            <div className="space-y-2.5 border-t border-[var(--iqc-divider)] pt-3">
              <label className="flex min-h-[38px] cursor-pointer items-center justify-between gap-2 text-[12.5px] font-semibold text-[var(--iqc-text)]">
                <span>Drop Shadow</span>
                <input
                  type="checkbox"
                  data-text-shadow-toggle="true"
                  checked={activeStyle.shadowEnabled}
                  onChange={(e) =>
                    applyPatch({ shadowEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[var(--iqc-accent)]"
                />
              </label>

              {activeStyle.shadowEnabled && (
                <div className="space-y-2.5 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-2.5">
                  <TouchSlider
                    id="slider-suite-shadow-blur"
                    label="Shadow blur"
                    value={activeStyle.shadowBlur}
                    min={0}
                    max={24}
                    step={1}
                    valueLabel={`${activeStyle.shadowBlur}px`}
                    onChange={(shadowBlur, opts) =>
                      applyPatch({ shadowBlur }, opts)
                    }
                  />
                  <TouchSlider
                    id="slider-suite-shadow-offset-y"
                    label="Vertical offset"
                    value={activeStyle.shadowOffsetY}
                    min={-12}
                    max={16}
                    step={1}
                    valueLabel={`${activeStyle.shadowOffsetY}px`}
                    onChange={(shadowOffsetY, opts) =>
                      applyPatch({ shadowOffsetY }, opts)
                    }
                  />
                  <TouchSlider
                    id="slider-suite-shadow-opacity"
                    label="Shadow opacity"
                    value={Math.round(activeStyle.shadowOpacity * 100)}
                    min={10}
                    max={100}
                    step={5}
                    valueLabel={`${Math.round(activeStyle.shadowOpacity * 100)}%`}
                    onChange={(pct, opts) =>
                      applyPatch({ shadowOpacity: pct / 100 }, opts)
                    }
                  />
                  <SpectrumColorPicker
                    compact
                    allowGradient={false}
                    value={activeStyle.shadowColor}
                    onChange={(shadowColor, opts) =>
                      applyPatch({ shadowColor }, opts)
                    }
                    recentColors={recentColors}
                    onRecordRecent={onRecordRecentColor}
                    onRemoveRecent={onRemoveRecentColor}
                    onClearRecent={onClearRecentColors}
                    label="Shadow Color"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
