import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Move,
  RotateCcw,
} from 'lucide-react';
import type {
  BackdropCornerRadius,
  EviteDesign,
  FontStyle,
  TextBackdropStyle,
  TextEffectMode,
} from '../../types/evite';
import { getSwatchBackgroundStyle } from '../../utils/colorGradients';
import {
  formatTextOffsetPercent,
  TEXT_OFFSET_MAX,
  TEXT_OFFSET_MIN,
} from '../../utils/textPositioning';
import {
  resolveTextElementStyle,
  TEXT_ELEMENT_ROLES,
  type TextElementAlign,
  type TextElementRole,
  type TextElementStyle,
} from '../../utils/textElements';
import { FontStyleDropdown } from '../FontStyleDropdown';
import {
  FONT_SCALE_MAX,
  FONT_SCALE_MIN_UNLINKED,
} from '../../utils/textSuitePresets';
import { SpectrumColorPicker } from '../SpectrumColorPicker';
import { TouchSlider } from '../TouchSlider';

interface UnlinkedTextControlsProps {
  design: EviteDesign;
  activeRole: TextElementRole;
  onSelectRole: (role: TextElementRole) => void;
  onUpdateElementStyle: (
    role: TextElementRole,
    patch: Partial<TextElementStyle>,
    options?: { coalesce?: boolean; record?: boolean }
  ) => void;
  recentColors: string[];
  onRecordRecentColor: (hex: string) => void;
  onRemoveRecentColor: (hex: string) => void;
  onClearRecentColors: () => void;
}

const FINISH_OPTIONS: { id: TextEffectMode; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'gold', label: 'Liquid Gold Foil' },
  { id: 'rose-gold', label: 'Rose Gold Foil' },
  { id: 'silver', label: 'Silver Foil' },
  { id: 'shadow', label: 'Soft Drop Shadow' },
  { id: 'letterpress', label: 'Letterpress Stamp' },
  { id: 'glow', label: 'Soft Glow' },
  { id: 'outline', label: 'Editorial Outline' },
];

const BACKDROP_OPTIONS: { id: TextBackdropStyle; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'frosted-glass', label: 'Frosted Glass' },
  { id: 'radial-vignette', label: 'Soft Radial Vignette' },
  { id: 'solid-cardstock', label: 'Solid Cardstock' },
  { id: 'double-border', label: 'Double-Border Frame' },
];

const CORNER_RADIUS_OPTIONS: { id: BackdropCornerRadius; label: string }[] = [
  { id: 'sharp', label: 'Sharp' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'arch', label: 'Arch Top' },
];

const ALIGN_OPTIONS: {
  id: TextElementAlign;
  label: string;
  Icon: typeof AlignLeft;
}[] = [
  { id: 'left', label: 'Left', Icon: AlignLeft },
  { id: 'center', label: 'Center', Icon: AlignCenter },
  { id: 'right', label: 'Right', Icon: AlignRight },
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

export function UnlinkedTextControls({
  design,
  activeRole,
  onSelectRole,
  onUpdateElementStyle,
  recentColors,
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
}: UnlinkedTextControlsProps) {
  const activeStyle = resolveTextElementStyle(design, activeRole);
  const roleMeta =
    TEXT_ELEMENT_ROLES.find((r) => r.id === activeRole) ?? TEXT_ELEMENT_ROLES[0];
  const isOffsetMoved = activeStyle.offsetX !== 0 || activeStyle.offsetY !== 0;

  return (
    <div className="space-y-4">
      {/* 3-Tab Element Selector (Headline | Accent | Body) */}
      <div className="space-y-1.5">
        <div
          role="tablist"
          aria-label="Select unlinked text layer"
          className="grid grid-cols-3 gap-1 rounded-[12px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1"
        >
          {TEXT_ELEMENT_ROLES.map((item) => {
            const isSelected = activeRole === item.id;
            const itemStyle = resolveTextElementStyle(design, item.id);
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-unlinked-role-tab={item.id}
                onClick={() => onSelectRole(item.id)}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[9px] px-2 text-[12.5px] font-semibold transition-[background-color,color,box-shadow] duration-150 ${
                  isSelected
                    ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-sm'
                    : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/25"
                  style={getSwatchBackgroundStyle(itemStyle.color)}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[11.5px] text-[var(--iqc-text-muted)]">
          Editing <strong className="text-[var(--iqc-text)]">{roleMeta.label}</strong> ({roleMeta.hint}). Tap any text layer on the card to select &amp; drag it independently.
        </p>
      </div>

      {/* Font Family */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <label
            htmlFor={`unlinked-font-${activeRole}`}
            className="text-[14px] font-medium text-[var(--iqc-text)]"
          >
            {roleMeta.label} font
          </label>
          <span className="text-[12px] text-[var(--iqc-text-muted)]">18 curated fonts</span>
        </div>
        <FontStyleDropdown
          id={`unlinked-font-${activeRole}`}
          value={activeStyle.fontFamily}
          onChange={(fontFamily: FontStyle) =>
            onUpdateElementStyle(activeRole, { fontFamily })
          }
          openDirection="down"
        />
      </div>

      {/* Color Picker (Solid | Gradient, automatically clears metallic foil) */}
      <div className="border-t border-[var(--iqc-divider)] pt-3.5">
        <SpectrumColorPicker
          compact
          allowGradient
          value={activeStyle.color}
          onChange={(color, opts) =>
            onUpdateElementStyle(activeRole, { color }, opts)
          }
          recentColors={recentColors}
          onRecordRecent={onRecordRecentColor}
          onRemoveRecent={onRemoveRecentColor}
          onClearRecent={onClearRecentColors}
          label={`${roleMeta.label} Color`}
        />
      </div>

      {/* Size, Boldness, Letter Spacing & Alignment */}
      <div className="space-y-3 border-t border-[var(--iqc-divider)] pt-3.5">
        <TouchSlider
          id={`slider-unlinked-size-${activeRole}`}
          label={`${roleMeta.label} size`}
          value={activeStyle.fontSize}
          min={FONT_SCALE_MIN_UNLINKED}
          max={FONT_SCALE_MAX}
          step={2}
          valueLabel={`${activeStyle.fontSize}%`}
          onChange={(fontSize, opts) =>
            onUpdateElementStyle(activeRole, { fontSize }, opts)
          }
        />

        <TouchSlider
          id={`slider-unlinked-weight-${activeRole}`}
          label={`${roleMeta.label} boldness`}
          value={activeStyle.fontWeight}
          min={100}
          max={900}
          step={50}
          valueLabel={`${activeStyle.fontWeight} ${getWeightLabel(activeStyle.fontWeight)}`}
          onChange={(fontWeight, opts) =>
            onUpdateElementStyle(activeRole, { fontWeight }, opts)
          }
        />

        <TouchSlider
          id={`slider-unlinked-tracking-${activeRole}`}
          label="Letter spacing"
          value={activeStyle.letterSpacing}
          min={-0.04}
          max={0.24}
          step={0.01}
          valueLabel={`${activeStyle.letterSpacing.toFixed(2)}em`}
          onChange={(letterSpacing, opts) =>
            onUpdateElementStyle(activeRole, { letterSpacing }, opts)
          }
        />

        {/* Alignment Selector */}
        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-[var(--iqc-text)]">
            Text alignment
          </span>
          <div
            role="radiogroup"
            aria-label={`${roleMeta.label} alignment`}
            className="grid grid-cols-3 gap-1.5"
          >
            {ALIGN_OPTIONS.map(({ id, label, Icon }) => {
              const active = activeStyle.textAlign === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onUpdateElementStyle(activeRole, { textAlign: id })}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border px-2 text-[12px] font-semibold transition-[background-color,border-color,color] duration-150 ${
                    active
                      ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                      : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2D Position Sliders + Reset */}
        <div className="space-y-3 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--iqc-text)]">
                <Move className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                {roleMeta.label} position (2D)
              </span>
              <p className="text-[11px] text-[var(--iqc-text-muted)]">
                Drag this layer on the card or use sliders
              </p>
            </div>
            <button
              type="button"
              disabled={!isOffsetMoved}
              onClick={() =>
                onUpdateElementStyle(activeRole, { offsetX: 0, offsetY: 0 })
              }
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[11px] font-semibold text-[var(--iqc-text)] transition-[border-color,color,opacity] duration-150 hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <RotateCcw className="h-3 w-3" />
              Center
            </button>
          </div>

          <TouchSlider
            id={`slider-unlinked-offset-y-${activeRole}`}
            label="Vertical offset (Top ↔ Bottom)"
            value={activeStyle.offsetY}
            min={TEXT_OFFSET_MIN}
            max={TEXT_OFFSET_MAX}
            step={1}
            valueLabel={formatTextOffsetPercent(activeStyle.offsetY)}
            onChange={(offsetY, opts) =>
              onUpdateElementStyle(activeRole, { offsetY }, opts)
            }
          />

          <TouchSlider
            id={`slider-unlinked-offset-x-${activeRole}`}
            label="Horizontal offset (Left ↔ Right)"
            value={activeStyle.offsetX}
            min={TEXT_OFFSET_MIN}
            max={TEXT_OFFSET_MAX}
            step={1}
            valueLabel={formatTextOffsetPercent(activeStyle.offsetX)}
            onChange={(offsetX, opts) =>
              onUpdateElementStyle(activeRole, { offsetX }, opts)
            }
          />
        </div>
      </div>

      {/* Text Finish (Per-Element) */}
      <div className="space-y-3 border-t border-[var(--iqc-divider)] pt-3.5">
        <div>
          <span className="mb-2 block text-[14px] font-semibold text-[var(--iqc-text)]">
            {roleMeta.label} finish
          </span>
          <div
            role="radiogroup"
            aria-label={`${roleMeta.label} finish`}
            className="grid grid-cols-2 gap-1.5"
          >
            {FINISH_OPTIONS.map((opt) => {
              const active = activeStyle.textFinish === opt.id;
              return (
                <button
                  key={`${activeRole}-finish-${opt.id}`}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() =>
                    onUpdateElementStyle(activeRole, { textFinish: opt.id })
                  }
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

        <TouchSlider
          id={`slider-unlinked-effect-intensity-${activeRole}`}
          label="Finish intensity"
          value={activeStyle.effectIntensity}
          min={0}
          max={100}
          step={2}
          valueLabel={`${activeStyle.effectIntensity}%`}
          onChange={(effectIntensity, opts) =>
            onUpdateElementStyle(activeRole, { effectIntensity }, opts)
          }
        />
      </div>

      {/* Text Backdrop (Per-Element) */}
      <div className="space-y-3 border-t border-[var(--iqc-divider)] pt-3.5">
        <div>
          <span className="mb-2 block text-[14px] font-semibold text-[var(--iqc-text)]">
            {roleMeta.label} backdrop
          </span>
          <div
            role="radiogroup"
            aria-label={`${roleMeta.label} backdrop style`}
            className="grid grid-cols-2 gap-1.5"
          >
            {BACKDROP_OPTIONS.map((opt) => {
              const active = activeStyle.textBackdrop.style === opt.id;
              return (
                <button
                  key={`${activeRole}-backdrop-${opt.id}`}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() =>
                    onUpdateElementStyle(activeRole, {
                      textBackdrop: { ...activeStyle.textBackdrop, style: opt.id },
                    })
                  }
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

        {activeStyle.textBackdrop.style !== 'none' && (
          <div className="space-y-3 pt-1">
            <SpectrumColorPicker
              compact
              allowGradient
              value={activeStyle.textBackdrop.color}
              onChange={(color, opts) =>
                onUpdateElementStyle(
                  activeRole,
                  { textBackdrop: { ...activeStyle.textBackdrop, color } },
                  opts
                )
              }
              recentColors={recentColors}
              onRecordRecent={onRecordRecentColor}
              onRemoveRecent={onRemoveRecentColor}
              onClearRecent={onClearRecentColors}
              label="Backdrop Color"
            />

            <TouchSlider
              id={`slider-unlinked-backdrop-opacity-${activeRole}`}
              label="Backdrop opacity"
              value={activeStyle.textBackdrop.opacity}
              min={0}
              max={100}
              step={2}
              valueLabel={`${activeStyle.textBackdrop.opacity}%`}
              onChange={(opacity, opts) =>
                onUpdateElementStyle(
                  activeRole,
                  { textBackdrop: { ...activeStyle.textBackdrop, opacity } },
                  opts
                )
              }
            />

            <TouchSlider
              id={`slider-unlinked-backdrop-padding-${activeRole}`}
              label="Inner padding"
              value={activeStyle.textBackdrop.padding}
              min={6}
              max={40}
              step={2}
              valueLabel={`${activeStyle.textBackdrop.padding}px`}
              onChange={(padding, opts) =>
                onUpdateElementStyle(
                  activeRole,
                  { textBackdrop: { ...activeStyle.textBackdrop, padding } },
                  opts
                )
              }
            />

            <div>
              <span className="mb-1.5 block text-[13px] font-medium text-[var(--iqc-text)]">
                Corner style
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {CORNER_RADIUS_OPTIONS.map((opt) => {
                  const active = activeStyle.textBackdrop.radius === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onUpdateElementStyle(activeRole, {
                          textBackdrop: {
                            ...activeStyle.textBackdrop,
                            radius: opt.id,
                          },
                        })
                      }
                      className={`min-h-[40px] rounded-[9px] border px-2 text-[12px] font-semibold transition-[background-color,border-color,color] duration-150 ${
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
        )}
      </div>
    </div>
  );
}
