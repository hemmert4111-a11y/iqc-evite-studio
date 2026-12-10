import { useEffect, useState } from 'react';
import { Layers, Palette, Shuffle, Stamp } from 'lucide-react';
import type { ArtistStampConfig } from '../../types/artistPad';
import {
  BUILTIN_STATIONERY_STAMPS,
  getBuiltInStampPreviewUrl,
  getOrLoadStampImage,
  loadSavedUserStampsFromStorage,
  type SavedUserStampItem,
} from '../../utils/artistStamps';
import { TouchSlider } from '../TouchSlider';

interface ArtistStampsPanelProps {
  stampConfig: ArtistStampConfig;
  onUpdateStampConfig: (patch: Partial<ArtistStampConfig>) => void;
  onTurnCurrentLayerIntoStamp: () => string | null;
}

export function ArtistStampsPanel({
  stampConfig,
  onUpdateStampConfig,
  onTurnCurrentLayerIntoStamp,
}: ArtistStampsPanelProps) {
  const [savedStamps, setSavedStamps] = useState<SavedUserStampItem[]>(() =>
    loadSavedUserStampsFromStorage()
  );
  const [layerStampMsg, setLayerStampMsg] = useState<string | null>(null);

  useEffect(() => {
    setSavedStamps(loadSavedUserStampsFromStorage());
  }, []);

  const handleTurnLayerIntoStamp = () => {
    setLayerStampMsg(null);
    const dataUrl = onTurnCurrentLayerIntoStamp();
    if (!dataUrl) {
      setLayerStampMsg('Draw something on the active layer first to turn it into a stamp.');
      return;
    }
    getOrLoadStampImage(dataUrl);
    const label = `Layer Stamp ${new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    const newItem: SavedUserStampItem = {
      id: `layer-${Date.now().toString(36)}`,
      name: label,
      imageUrl: dataUrl,
      source: 'layer',
    };
    setSavedStamps((prev) => [newItem, ...prev]);
    onUpdateStampConfig({
      activeStampId: 'custom',
      customImageUrl: dataUrl,
      customLabel: label,
      tintWithColor: false,
    });
    setLayerStampMsg('Active layer captured as a live stamp! Tap or drag on the canvas.');
  };

  return (
    <div className="space-y-3 rounded-[14px] border border-[var(--iqc-gold-border)]/70 bg-[var(--iqc-input-bg)]/65 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--iqc-accent-text)]">
          <Stamp className="h-4 w-4" />
          Custom Stamp Brush
        </span>
        <button
          type="button"
          onClick={handleTurnLayerIntoStamp}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2.5 text-[11px] font-semibold text-[var(--iqc-accent-text)] transition-colors hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]"
        >
          <Layers className="h-3.5 w-3.5" />
          Turn Current Layer into Stamp
        </button>
      </div>

      {layerStampMsg && (
        <p className="text-[11px] font-medium text-[var(--iqc-teal-text)]">
          {layerStampMsg}
        </p>
      )}

      {/* Built-In Stationery Stamps */}
      <div className="space-y-1.5">
        <span className="block text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--iqc-text-muted)]">
          Built-In Stationery Stamps
        </span>
        <div
          role="radiogroup"
          aria-label="Built-in stationery stamps"
          className="grid grid-cols-4 gap-1.5 sm:grid-cols-7"
        >
          {BUILTIN_STATIONERY_STAMPS.map((st) => {
            const active = stampConfig.activeStampId === st.id;
            const previewUrl = getBuiltInStampPreviewUrl(st.id);
            return (
              <button
                key={st.id}
                type="button"
                role="radio"
                aria-checked={active}
                title={st.label}
                onClick={() =>
                  onUpdateStampConfig({
                    activeStampId: st.id,
                    customImageUrl: null,
                    customLabel: null,
                    tintWithColor: true,
                  })
                }
                className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[10px] border p-1 transition-colors ${
                  active
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)] ring-1 ring-[var(--iqc-accent)]'
                    : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)]'
                }`}
              >
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt={st.label}
                    draggable={false}
                    className="h-6 w-6 object-contain"
                  />
                )}
                <span className="w-full truncate text-center text-[9.5px] font-medium">
                  {st.label.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Saved Stickers & Elements Stamps */}
      <div className="space-y-1.5">
        <span className="block text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--iqc-text-muted)]">
          Your Saved Stickers &amp; Elements ({savedStamps.length})
        </span>
        {savedStamps.length === 0 ? (
          <p className="text-[11px] text-[var(--iqc-text-muted)]">
            Save any sticker or element in the Studio (or tap &ldquo;Turn Current Layer into Stamp&rdquo; above) to stamp it across your artwork.
          </p>
        ) : (
          <div className="grid max-h-[120px] grid-cols-4 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-6">
            {savedStamps.map((item) => {
              const active =
                stampConfig.activeStampId === 'custom' &&
                stampConfig.customImageUrl === item.imageUrl;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.name}
                  onClick={() => {
                    getOrLoadStampImage(item.imageUrl);
                    onUpdateStampConfig({
                      activeStampId: 'custom',
                      customImageUrl: item.imageUrl,
                      customLabel: item.name,
                      tintWithColor: false,
                    });
                  }}
                  className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-[10px] border p-1 transition-colors ${
                    active
                      ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] ring-1 ring-[var(--iqc-accent)]'
                      : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] hover:border-[var(--iqc-accent)]'
                  }`}
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    draggable={false}
                    className="h-7 w-7 object-contain"
                  />
                  <span className="w-full truncate text-center text-[9px] text-[var(--iqc-text-muted)]">
                    {item.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Stamp Sliders: Size & Spacing */}
      <div className="space-y-2 border-t border-[var(--iqc-divider)] pt-2.5">
        <TouchSlider
          id="artist-stamp-size"
          label="Stamp Size"
          value={stampConfig.size}
          min={18}
          max={160}
          step={2}
          buttonStep={8}
          valueLabel={`${stampConfig.size}px`}
          onChange={(v) => onUpdateStampConfig({ size: v })}
        />
        <TouchSlider
          id="artist-stamp-spacing"
          label="Stamp Spacing"
          value={stampConfig.spacing}
          min={25}
          max={200}
          step={5}
          buttonStep={15}
          valueLabel={`${stampConfig.spacing}%`}
          onChange={(v) => onUpdateStampConfig({ spacing: v })}
        />

        {/* Jitter & Tint Toggles */}
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
          <button
            type="button"
            role="switch"
            aria-checked={stampConfig.randomRotation}
            onClick={() =>
              onUpdateStampConfig({ randomRotation: !stampConfig.randomRotation })
            }
            className={`flex min-h-[44px] items-center justify-between gap-1.5 rounded-[10px] border px-2.5 text-[11px] font-semibold transition-colors ${
              stampConfig.randomRotation
                ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
                : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)]'
            }`}
          >
            <span className="inline-flex items-center gap-1 truncate">
              <Shuffle className="h-3.5 w-3.5 shrink-0" />
              Rot Jitter
            </span>
            <span>{stampConfig.randomRotation ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={stampConfig.sizeJitter}
            onClick={() =>
              onUpdateStampConfig({ sizeJitter: !stampConfig.sizeJitter })
            }
            className={`flex min-h-[44px] items-center justify-between gap-1.5 rounded-[10px] border px-2.5 text-[11px] font-semibold transition-colors ${
              stampConfig.sizeJitter
                ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
                : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)]'
            }`}
          >
            <span className="truncate">Size Jitter</span>
            <span>{stampConfig.sizeJitter ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={stampConfig.tintWithColor}
            onClick={() =>
              onUpdateStampConfig({ tintWithColor: !stampConfig.tintWithColor })
            }
            className={`flex min-h-[44px] items-center justify-between gap-1.5 rounded-[10px] border px-2.5 text-[11px] font-semibold transition-colors ${
              stampConfig.tintWithColor
                ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
                : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)]'
            }`}
          >
            <span className="inline-flex items-center gap-1 truncate">
              <Palette className="h-3.5 w-3.5 shrink-0" />
              Tint
            </span>
            <span>{stampConfig.tintWithColor ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
