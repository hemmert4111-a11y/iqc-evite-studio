import { Check, RotateCcw, Sliders, Sparkles, Sticker, Sun } from 'lucide-react';
import type {
  ArtistColorAdjustment,
  ArtistLayerFx,
  ArtistLayerMeta,
} from '../../types/artistPad';
import {
  DEFAULT_COLOR_ADJUSTMENT,
  getDefaultLayerFx,
  hasColorAdjustment,
} from '../../utils/artistEffects';
import { TouchSlider } from '../TouchSlider';

interface ArtistFxPanelProps {
  activeLayer: ArtistLayerMeta | null;
  liveColorPreview: { layerId: string; adjustment: ArtistColorAdjustment } | null;
  activePickerColor: string;
  onChangeColorPreview: (adj: ArtistColorAdjustment | null) => void;
  onApplyColorAdjustment: (layerId: string, adj: ArtistColorAdjustment) => void;
  onUpdateLayerFx: (layerId: string, nextFx: ArtistLayerFx, commitHistory: boolean) => void;
}

const OUTLINE_SWATCHES = ['#FFFFFF', '#FFFDF8', '#D4AF37', '#F4C2C2', '#0F1C2E', '#000000'];
const GLOW_SWATCHES = ['#E5C567', '#FFFFFF', '#FF6B9D', '#38BDF8', '#A855F7', '#34D399'];

export function ArtistFxPanel({
  activeLayer,
  liveColorPreview,
  activePickerColor,
  onChangeColorPreview,
  onApplyColorAdjustment,
  onUpdateLayerFx,
}: ArtistFxPanelProps) {
  if (!activeLayer) {
    return (
      <p className="text-[12.5px] text-[var(--iqc-text-muted)]">
        Select a drawing layer to apply Color Adjustments or Layer FX.
      </p>
    );
  }

  const adj: ArtistColorAdjustment =
    liveColorPreview && liveColorPreview.layerId === activeLayer.id
      ? liveColorPreview.adjustment
      : DEFAULT_COLOR_ADJUSTMENT;

  const isAdjDirty = hasColorAdjustment(adj);
  const fx: ArtistLayerFx = activeLayer.fx ?? getDefaultLayerFx();

  const patchAdj = (patch: Partial<ArtistColorAdjustment>) => {
    const next = { ...adj, ...patch };
    onChangeColorPreview(hasColorAdjustment(next) ? next : null);
  };

  const patchFx = (patch: Partial<ArtistLayerFx>, commitHistory = false) => {
    onUpdateLayerFx(activeLayer.id, { ...fx, ...patch }, commitHistory);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 px-3 py-2 text-[12px]">
        <span className="truncate font-medium text-[var(--iqc-text-muted)]">
          Applying FX to:{' '}
          <strong className="font-semibold text-[var(--iqc-text)]">
            {activeLayer.name}
          </strong>
        </span>
        <span className="shrink-0 text-[11px] font-semibold text-[var(--iqc-accent-text)]">
          Export-Ready
        </span>
      </div>

      {/* SECTION A: Color Adjustments (Live Preview + Apply / Reset) */}
      <div className="space-y-3 rounded-[14px] border border-[var(--iqc-gold-border)]/65 bg-[var(--iqc-input-bg)]/65 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--iqc-text)]">
            <Sliders className="h-4 w-4 text-[var(--iqc-accent-text)]" />
            Color Adjustments
          </span>
          {isAdjDirty && (
            <span className="rounded-full bg-[var(--iqc-gold-bg)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--iqc-accent-text)]">
              Live Preview
            </span>
          )}
        </div>

        <TouchSlider
          id="artist-fx-hue"
          label="Hue Shift"
          value={adj.hue}
          min={-180}
          max={180}
          step={2}
          buttonStep={10}
          valueLabel={`${adj.hue > 0 ? '+' : ''}${adj.hue}°`}
          onChange={(v) => patchAdj({ hue: v })}
        />

        <TouchSlider
          id="artist-fx-saturation"
          label="Saturation"
          value={adj.saturation}
          min={-100}
          max={100}
          step={2}
          buttonStep={10}
          valueLabel={`${adj.saturation > 0 ? '+' : ''}${adj.saturation}%`}
          onChange={(v) => patchAdj({ saturation: v })}
        />

        <TouchSlider
          id="artist-fx-brightness"
          label="Brightness / Lightness"
          value={adj.brightness}
          min={-100}
          max={100}
          step={2}
          buttonStep={10}
          valueLabel={`${adj.brightness > 0 ? '+' : ''}${adj.brightness}%`}
          onChange={(v) => patchAdj({ brightness: v })}
        />

        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <button
            type="button"
            disabled={!isAdjDirty}
            onClick={() => {
              onApplyColorAdjustment(activeLayer.id, adj);
              onChangeColorPreview(null);
            }}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] bg-[var(--iqc-accent)] px-3 text-[12.5px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-45"
          >
            <Check className="h-4 w-4" />
            Apply to Layer
          </button>

          <button
            type="button"
            disabled={!isAdjDirty}
            onClick={() => onChangeColorPreview(null)}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 text-[12.5px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] disabled:opacity-45"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
            Reset
          </button>
        </div>
      </div>

      {/* SECTION B: Non-Destructive Layer Effects & Die-Cut Sticker Outline */}
      <div className="space-y-3 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 p-3">
        <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--iqc-accent-text)]">
          Layer Effects &amp; Sticker FX
        </span>

        {/* 1. Die-Cut Sticker Outline */}
        <div className="space-y-2.5 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)]/75 p-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={fx.stickerOutline.enabled}
            aria-label="Toggle Die-Cut Sticker Outline"
            onClick={() =>
              patchFx(
                {
                  stickerOutline: {
                    ...fx.stickerOutline,
                    enabled: !fx.stickerOutline.enabled,
                  },
                },
                true
              )
            }
            className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left text-[12.5px] font-semibold text-[var(--iqc-text)]"
          >
            <span className="inline-flex items-center gap-2">
              <Sticker className="h-4 w-4 text-[var(--iqc-accent-text)]" />
              Die-Cut Sticker Outline
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                fx.stickerOutline.enabled
                  ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)]'
              }`}
            >
              {fx.stickerOutline.enabled ? 'ON' : 'OFF'}
            </span>
          </button>

          {fx.stickerOutline.enabled && (
            <div className="space-y-2.5 border-t border-[var(--iqc-divider)] pt-2.5">
              <TouchSlider
                id="artist-fx-outline-thickness"
                label="Outline Thickness"
                value={fx.stickerOutline.thickness}
                min={2}
                max={44}
                step={1}
                buttonStep={2}
                valueLabel={`${fx.stickerOutline.thickness}px`}
                onChange={(v) =>
                  patchFx({
                    stickerOutline: { ...fx.stickerOutline, thickness: v },
                  })
                }
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium text-[var(--iqc-text-muted)]">
                  Outline Color
                </span>
                <div className="flex items-center gap-1.5">
                  {OUTLINE_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Set outline color to ${hex}`}
                      onClick={() =>
                        patchFx(
                          {
                            stickerOutline: { ...fx.stickerOutline, color: hex },
                          },
                          true
                        )
                      }
                      className={`h-7 w-7 rounded-full border transition-transform hover:scale-110 ${
                        fx.stickerOutline.color.toUpperCase() === hex
                          ? 'border-[var(--iqc-accent)] ring-2 ring-[var(--iqc-accent)]'
                          : 'border-white/35'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Custom outline color"
                    value={fx.stickerOutline.color}
                    onChange={(e) =>
                      patchFx({
                        stickerOutline: {
                          ...fx.stickerOutline,
                          color: e.target.value,
                        },
                      })
                    }
                    className="h-7 w-7 cursor-pointer rounded border border-[var(--iqc-border-strong)] bg-transparent p-0"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patchFx(
                        {
                          stickerOutline: {
                            ...fx.stickerOutline,
                            color: activePickerColor,
                          },
                        },
                        true
                      )
                    }
                    className="rounded-md border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2 py-1 text-[10.5px] font-semibold text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
                  >
                    Use Brush
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 2. Drop Shadow */}
        <div className="space-y-2.5 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)]/75 p-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={fx.dropShadow.enabled}
            aria-label="Toggle Drop Shadow"
            onClick={() =>
              patchFx(
                {
                  dropShadow: {
                    ...fx.dropShadow,
                    enabled: !fx.dropShadow.enabled,
                  },
                },
                true
              )
            }
            className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left text-[12.5px] font-semibold text-[var(--iqc-text)]"
          >
            <span className="inline-flex items-center gap-2">
              <Sun className="h-4 w-4 text-[var(--iqc-accent-text)]" />
              Drop Shadow
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                fx.dropShadow.enabled
                  ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)]'
              }`}
            >
              {fx.dropShadow.enabled ? 'ON' : 'OFF'}
            </span>
          </button>

          {fx.dropShadow.enabled && (
            <div className="space-y-2.5 border-t border-[var(--iqc-divider)] pt-2.5">
              <TouchSlider
                id="artist-fx-shadow-blur"
                label="Shadow Blur"
                value={fx.dropShadow.blur}
                min={0}
                max={40}
                step={1}
                valueLabel={`${fx.dropShadow.blur}px`}
                onChange={(v) =>
                  patchFx({ dropShadow: { ...fx.dropShadow, blur: v } })
                }
              />
              <TouchSlider
                id="artist-fx-shadow-opacity"
                label="Shadow Opacity"
                value={fx.dropShadow.opacity}
                min={5}
                max={100}
                step={5}
                valueLabel={`${fx.dropShadow.opacity}%`}
                onChange={(v) =>
                  patchFx({ dropShadow: { ...fx.dropShadow, opacity: v } })
                }
              />
              <TouchSlider
                id="artist-fx-shadow-distance"
                label="Distance / Offset"
                value={fx.dropShadow.distance}
                min={0}
                max={40}
                step={1}
                valueLabel={`${fx.dropShadow.distance}px`}
                onChange={(v) =>
                  patchFx({ dropShadow: { ...fx.dropShadow, distance: v } })
                }
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium text-[var(--iqc-text-muted)]">
                  Shadow Color
                </span>
                <input
                  type="color"
                  aria-label="Drop shadow color"
                  value={fx.dropShadow.color}
                  onChange={(e) =>
                    patchFx({
                      dropShadow: { ...fx.dropShadow, color: e.target.value },
                    })
                  }
                  className="h-8 w-10 cursor-pointer rounded border border-[var(--iqc-border-strong)] bg-transparent p-0"
                />
              </div>
            </div>
          )}
        </div>

        {/* 3. Outer Glow */}
        <div className="space-y-2.5 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)]/75 p-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={fx.outerGlow.enabled}
            aria-label="Toggle Outer Glow"
            onClick={() =>
              patchFx(
                {
                  outerGlow: {
                    ...fx.outerGlow,
                    enabled: !fx.outerGlow.enabled,
                  },
                },
                true
              )
            }
            className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left text-[12.5px] font-semibold text-[var(--iqc-text)]"
          >
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--iqc-accent-text)]" />
              Outer Glow
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                fx.outerGlow.enabled
                  ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)]'
              }`}
            >
              {fx.outerGlow.enabled ? 'ON' : 'OFF'}
            </span>
          </button>

          {fx.outerGlow.enabled && (
            <div className="space-y-2.5 border-t border-[var(--iqc-divider)] pt-2.5">
              <TouchSlider
                id="artist-fx-glow-size"
                label="Glow Size"
                value={fx.outerGlow.size}
                min={2}
                max={48}
                step={1}
                valueLabel={`${fx.outerGlow.size}px`}
                onChange={(v) =>
                  patchFx({ outerGlow: { ...fx.outerGlow, size: v } })
                }
              />
              <TouchSlider
                id="artist-fx-glow-intensity"
                label="Glow Intensity"
                value={fx.outerGlow.intensity}
                min={10}
                max={100}
                step={5}
                valueLabel={`${fx.outerGlow.intensity}%`}
                onChange={(v) =>
                  patchFx({ outerGlow: { ...fx.outerGlow, intensity: v } })
                }
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium text-[var(--iqc-text-muted)]">
                  Glow Color
                </span>
                <div className="flex items-center gap-1.5">
                  {GLOW_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Set glow color to ${hex}`}
                      onClick={() =>
                        patchFx(
                          { outerGlow: { ...fx.outerGlow, color: hex } },
                          true
                        )
                      }
                      className={`h-7 w-7 rounded-full border transition-transform hover:scale-110 ${
                        fx.outerGlow.color.toUpperCase() === hex
                          ? 'border-[var(--iqc-accent)] ring-2 ring-[var(--iqc-accent)]'
                          : 'border-white/35'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Custom glow color"
                    value={fx.outerGlow.color}
                    onChange={(e) =>
                      patchFx({
                        outerGlow: { ...fx.outerGlow, color: e.target.value },
                      })
                    }
                    className="h-7 w-7 cursor-pointer rounded border border-[var(--iqc-border-strong)] bg-transparent p-0"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
