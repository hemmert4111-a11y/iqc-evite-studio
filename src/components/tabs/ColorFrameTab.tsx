import { useRef, useState } from 'react';
import {
  Frame,
  ImagePlus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  BorderFrameStyle,
  ColorThemePreset,
  CustomFramePhotoShape,
  EviteDesign,
  PictureFramePresetId,
  PlacedPhotoFrame,
  SavedCustomFrame,
  StudioStyleConfig,
} from '../../types/evite';
import {
  STUDIO_COLOR_PALETTES,
  STUDIO_GRADIENT_PALETTES,
} from '../../utils/colorPalettes';
import { getSwatchBackgroundStyle } from '../../utils/colorGradients';
import {
  CLASSIC_PICTURE_FRAMES,
  CUSTOM_FRAME_SHAPES,
  EVENT_PICTURE_FRAMES,
  getPictureFrameDef,
} from '../../data/pictureFrames';
import {
  isSvgFrameFile,
  processCustomFrameImage,
} from '../../utils/frameTransparency';
import { SpectrumColorPicker } from '../SpectrumColorPicker';
import { TouchSlider } from '../TouchSlider';
import { InfoTooltip } from '../shared/InfoTooltip';

interface ColorFrameTabProps {
  design: EviteDesign;
  recentColors: string[];
  selectedFrameUid: string | null;
  savedCustomFrames: SavedCustomFrame[];
  onRecordRecentColor: (hex: string) => void;
  onRemoveRecentColor: (hex: string) => void;
  onClearRecentColors: () => void;
  onUpdateStyle: <K extends keyof StudioStyleConfig>(
    key: K,
    value: StudioStyleConfig[K],
    options?: { coalesce?: boolean }
  ) => void;
  onSyncAllTextColors: (hex: string) => void;
  onApplyColorPreset: (preset: ColorThemePreset) => void;
  onAddPhotoFrame: (
    presetId: PictureFramePresetId,
    customFrameUrl?: string,
    customShape?: CustomFramePhotoShape,
    silhouetteMaskUrl?: string,
    photoMaskScale?: number
  ) => void;
  onSaveCustomFrame: (frame: Omit<SavedCustomFrame, 'id'>) => void;
  onRemoveSavedCustomFrame: (id: string) => void;
  onSelectPhotoFrame: (uid: string | null) => void;
  onUpdatePhotoFrame: (
    uid: string,
    patch: Partial<PlacedPhotoFrame>,
    options?: { coalesce?: boolean }
  ) => void;
  onDeletePhotoFrame: (uid: string) => void;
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
  selectedFrameUid,
  savedCustomFrames,
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
  onUpdateStyle,
  onSyncAllTextColors,
  onApplyColorPreset,
  onAddPhotoFrame,
  onSaveCustomFrame,
  onRemoveSavedCustomFrame,
  onSelectPhotoFrame,
  onUpdatePhotoFrame,
  onDeletePhotoFrame,
}: ColorFrameTabProps) {
  const [activeTarget, setActiveTarget] = useState<ColorTarget>('headlineColor');
  const [paletteTab, setPaletteTab] = useState<'solid' | 'gradient'>('solid');
  const [customShape, setCustomShape] = useState<CustomFramePhotoShape>('circle');
  const [customMaskScale, setCustomMaskScale] = useState<number>(82);
  const [autoRemoveWhiteBg, setAutoRemoveWhiteBg] = useState<boolean>(true);
  const customFrameInputRef = useRef<HTMLInputElement>(null);
  const framePhotoInputRef = useRef<HTMLInputElement>(null);

  const photoFrames = design.styleConfig.photoFrames ?? [];
  const activeFrame =
    photoFrames.find((f) => f.uid === selectedFrameUid) ??
    photoFrames[photoFrames.length - 1] ??
    null;

  const handleUploadCustomFrame = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const cleanName =
      file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
      'Custom Frame';
    try {
      const shouldRemoveWhite = !isSvgFrameFile(file) && autoRemoveWhiteBg;
      const processed = await processCustomFrameImage(file, shouldRemoveWhite);
      // Auto-default to Circle for circular/wreath frames, or use detected/chosen shape
      const appliedShape: CustomFramePhotoShape =
        processed.detectedShape === 'circle'
          ? 'circle'
          : customShape === 'none'
            ? processed.detectedShape
            : customShape;
      setCustomShape(appliedShape);
      onSaveCustomFrame({
        name: cleanName,
        imageUrl: processed.dataUrl,
        silhouetteMaskUrl: processed.silhouetteMaskDataUrl,
        defaultShape: appliedShape,
        photoMaskScale: customMaskScale,
      });
      onAddPhotoFrame(
        'custom',
        processed.dataUrl,
        appliedShape,
        processed.silhouetteMaskDataUrl,
        customMaskScale
      );
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const fallbackShape: CustomFramePhotoShape =
            customShape === 'none' ? 'circle' : customShape;
          onSaveCustomFrame({
            name: cleanName,
            imageUrl: reader.result,
            defaultShape: fallbackShape,
            photoMaskScale: customMaskScale,
          });
          onAddPhotoFrame(
            'custom',
            reader.result,
            fallbackShape,
            undefined,
            customMaskScale
          );
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadPhotoIntoFrame = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeFrame) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdatePhotoFrame(activeFrame.uid, {
          photoUrl: reader.result,
          photoZoom: 1,
          photoPanX: 0,
          photoPanY: 0,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };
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
                  style={getSwatchBackgroundStyle(swatchColor)}
                />
                <span className="truncate">{target.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reusable Full-Spectrum Color Picker (Solid | Gradient) */}
      <SpectrumColorPicker
        allowGradient
        value={activeHex}
        onChange={(hex, opts) => onUpdateStyle(activeTarget, hex, opts)}
        recentColors={recentColors}
        onRecordRecent={onRecordRecentColor}
        onRemoveRecent={onRemoveRecentColor}
        onClearRecent={onClearRecentColors}
        label={`${activeTargetLabel} Color`}
      />

      {/* One-Click 4-Color Complementary Palettes (Solid & Gradient) */}
      <div className="border-t border-[var(--iqc-divider)] pt-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="block text-[14px] font-semibold text-[var(--iqc-text)]">
              One-click color palettes
            </span>
            <span className="text-[11px] text-[var(--iqc-text-muted)]">
              Headline • Accent • Body • Frame
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Palette style filter"
            className="inline-flex rounded-[9px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-0.5"
          >
            <button
              type="button"
              role="radio"
              aria-checked={paletteTab === 'solid'}
              onClick={() => setPaletteTab('solid')}
              className={`min-h-[36px] rounded-[7px] px-2.5 text-[11.5px] font-semibold transition-colors ${
                paletteTab === 'solid'
                  ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
              }`}
            >
              Solid ({STUDIO_COLOR_PALETTES.length})
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={paletteTab === 'gradient'}
              onClick={() => setPaletteTab('gradient')}
              className={`min-h-[36px] rounded-[7px] px-2.5 text-[11.5px] font-semibold transition-colors ${
                paletteTab === 'gradient'
                  ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
              }`}
            >
              Gradient ({STUDIO_GRADIENT_PALETTES.length})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {(paletteTab === 'gradient'
            ? STUDIO_GRADIENT_PALETTES
            : STUDIO_COLOR_PALETTES
          ).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyColorPreset(preset)}
              title={`${preset.label} — Headline, Accent, Body, Frame`}
              className="flex min-h-[54px] flex-col justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 py-2 text-left transition-[border-color,background-color] duration-150 hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-surface-elevated)]"
            >
              <span className="flex items-center gap-1">
                <span
                  title={`Headline: ${preset.headlineColor}`}
                  aria-label={`Headline ${preset.headlineColor}`}
                  className="h-4 w-4 rounded-full border border-black/25 shadow-2xs"
                  style={getSwatchBackgroundStyle(preset.headlineColor)}
                />
                <span
                  title={`Accent: ${preset.accentColor}`}
                  aria-label={`Accent ${preset.accentColor}`}
                  className="h-4 w-4 rounded-full border border-black/25 shadow-2xs"
                  style={getSwatchBackgroundStyle(preset.accentColor)}
                />
                <span
                  title={`Body: ${preset.bodyColor}`}
                  aria-label={`Body ${preset.bodyColor}`}
                  className="h-4 w-4 rounded-full border border-black/25 shadow-2xs"
                  style={getSwatchBackgroundStyle(preset.bodyColor)}
                />
                <span
                  title={`Frame: ${preset.frameColor}`}
                  aria-label={`Frame ${preset.frameColor}`}
                  className="h-4 w-4 rounded-full border border-black/25 shadow-2xs"
                  style={getSwatchBackgroundStyle(preset.frameColor)}
                />
              </span>
              <span className="w-full truncate text-[12px] font-medium text-[var(--iqc-text)]">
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

      {/* Picture Frames (8 Default Frames + Custom Frame Upload + Photo-in-Frame Editor) */}
      <div className="space-y-3.5 border-t border-[var(--iqc-divider)] pt-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--iqc-text)]">
            <Frame className="h-4 w-4 text-[var(--iqc-accent-text)]" />
            Picture Frames
          </span>
          <span className="text-[12px] text-[var(--iqc-text-muted)]">
            Click to add photo frame
          </span>
        </div>

        {/* 14 Built-In SVG/CSS Default Frames (8 Classic + 6 Event & Holiday) */}
        <div className="space-y-3">
          <div>
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--iqc-text-muted)]">
              Classic Frames ({CLASSIC_PICTURE_FRAMES.length})
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CLASSIC_PICTURE_FRAMES.map((frame) => (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => onAddPhotoFrame(frame.id)}
                  title={frame.description}
                  className="group flex min-h-[86px] flex-col items-center justify-center gap-1.5 rounded-[12px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-2 text-center transition-[border-color,background-color] duration-150 hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-surface-elevated)]"
                >
                  <div className="flex h-11 w-10 items-center justify-center">
                    <svg
                      viewBox={frame.viewBox}
                      className="h-full w-full overflow-visible"
                      dangerouslySetInnerHTML={{ __html: frame.svgOverlay }}
                    />
                  </div>
                  <span className="line-clamp-2 text-[11px] font-semibold leading-tight text-[var(--iqc-text)]">
                    {frame.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--iqc-text-muted)]">
              Event &amp; Holiday Frames ({EVENT_PICTURE_FRAMES.length})
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {EVENT_PICTURE_FRAMES.map((frame) => (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => onAddPhotoFrame(frame.id)}
                  title={frame.description}
                  className="group flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-[12px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-2 text-center transition-[border-color,background-color] duration-150 hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-surface-elevated)]"
                >
                  <div className="flex h-11 w-10 items-center justify-center">
                    <svg
                      viewBox={frame.viewBox}
                      className="h-full w-full overflow-visible"
                      dangerouslySetInnerHTML={{ __html: frame.svgOverlay }}
                    />
                  </div>
                  <span className="line-clamp-2 text-[11px] font-semibold leading-tight text-[var(--iqc-text)]">
                    {frame.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Upload Custom Frame (PNG/SVG) + Inner Photo Shape Selector */}
        <div className="space-y-2.5 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 p-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex items-center gap-1.5">
              <span className="text-[12px] font-semibold text-[var(--iqc-text)]">
                Custom transparent frame overlay
              </span>
              <InfoTooltip
                ariaLabel="How Custom Frame Overlays Work"
                dataTestId="custom-frame-overlay-info"
                title="How Custom Frame Overlays Work"
                description="Layer a decorative frame on top of your photo so it fits neatly inside the opening."
                bullets={[
                  {
                    label: 'Upload / Pick a Frame',
                    text: 'Choose a saved frame below or upload your own decorative border.',
                  },
                  {
                    label: 'Auto-remove white background',
                    text: 'Check this before uploading if your frame has a solid white center or edges.',
                  },
                  {
                    label: 'Photo Cutout Shape',
                    text: "Pick the shape (Arch, Circle, Heart, etc.) that matches your frame's inner window.",
                  },
                  {
                    label: 'Inner Photo Mask Scale',
                    text: 'Slide down if photo edges poke past the frame, or up to close gaps around the rim.',
                  },
                ]}
              />
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const customFrames = photoFrames.filter((f) => f.presetId === 'custom');
                  for (const cf of customFrames) {
                    onDeletePhotoFrame(cf.uid);
                  }
                  setCustomShape('none');
                }}
                aria-pressed={!photoFrames.some((f) => f.presetId === 'custom')}
                className={`inline-flex min-h-[44px] items-center justify-center rounded-[10px] border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                  !photoFrames.some((f) => f.presetId === 'custom')
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                }`}
              >
                None
              </button>
              <button
                type="button"
                onClick={() => customFrameInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-1.5 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)]"
              >
                <Upload className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                Upload Custom Frame
              </button>
            </div>
            <input
              ref={customFrameInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={(e) => void handleUploadCustomFrame(e)}
              className="sr-only"
              aria-label="Upload custom PNG, JPG, WebP, or SVG picture frame"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--iqc-text-muted)]">
            <input
              type="checkbox"
              checked={autoRemoveWhiteBg}
              onChange={(e) => setAutoRemoveWhiteBg(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
            />
            <span>Auto-remove white background (make white transparent)</span>
          </label>

          <div>
            <span className="mb-1 block text-[11px] font-medium text-[var(--iqc-text-muted)]">
              Photo Cutout Shape
            </span>
            <div
              role="radiogroup"
              aria-label="Custom frame photo cutout shape"
              className="grid grid-cols-3 gap-1.5"
            >
              {CUSTOM_FRAME_SHAPES.map((shape) => {
                const currentShape =
                  activeFrame?.presetId === 'custom'
                    ? activeFrame.customShape ?? customShape
                    : customShape;
                const active = currentShape === shape.id;
                return (
                  <button
                    key={shape.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setCustomShape(shape.id);
                      if (activeFrame?.presetId === 'custom') {
                        onUpdatePhotoFrame(activeFrame.uid, { customShape: shape.id });
                      }
                    }}
                    className={`min-h-[36px] rounded-[8px] border px-2 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                        : 'border-[var(--iqc-border)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                    }`}
                  >
                    {shape.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inner Photo Mask Scale Slider (50% - 100%, default 82%) */}
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[11.5px] font-medium text-[var(--iqc-text-muted)]">
                Inner Photo Mask Scale
              </span>
              <InfoTooltip
                ariaLabel="How Inner Photo Mask Scale works"
                dataTestId="inner-mask-scale-info"
                description="Adjusts the size of your photo cutout behind the frame—slide down to hide poking corners or up to fill inner gaps."
              />
            </div>
            <TouchSlider
              id="custom-frame-mask-scale"
              label="Mask scale"
              value={
                activeFrame?.presetId === 'custom'
                  ? activeFrame.photoMaskScale ?? customMaskScale
                  : customMaskScale
              }
              min={50}
              max={100}
              step={1}
              buttonStep={2}
              valueLabel={`${
                activeFrame?.presetId === 'custom'
                  ? activeFrame.photoMaskScale ?? customMaskScale
                  : customMaskScale
              }%`}
              onChange={(nextScale, opts) => {
                setCustomMaskScale(nextScale);
                if (activeFrame?.presetId === 'custom') {
                  onUpdatePhotoFrame(
                    activeFrame.uid,
                    { photoMaskScale: nextScale },
                    opts
                  );
                }
              }}
            />
          </div>

          {/* My Custom Frames Saved Library Row */}
          {savedCustomFrames.length > 0 && (
            <div className="border-t border-[var(--iqc-divider)] pt-2.5">
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--iqc-accent-text)]">
                My Custom Frames ({savedCustomFrames.length})
              </span>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {savedCustomFrames.map((cf) => (
                  <div
                    key={cf.id}
                    className="group relative flex flex-col items-center rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] p-1.5 transition-colors hover:border-[var(--iqc-accent)]"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onAddPhotoFrame(
                          'custom',
                          cf.imageUrl,
                          cf.defaultShape,
                          cf.silhouetteMaskUrl,
                          cf.photoMaskScale ?? customMaskScale
                        )
                      }
                      title={`Add ${cf.name} to canvas`}
                      className="flex min-h-[68px] w-full flex-col items-center justify-center gap-1 text-center"
                    >
                      <div className="flex h-10 w-10 items-center justify-center">
                        <img
                          src={cf.imageUrl}
                          alt={cf.name}
                          crossOrigin="anonymous"
                          className="max-h-full max-w-full object-contain"
                          draggable={false}
                        />
                      </div>
                      <span className="w-full truncate text-[10px] font-semibold text-[var(--iqc-text)]">
                        {cf.name}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove saved custom frame ${cf.name}`}
                      title="Remove saved custom frame"
                      onClick={() => onRemoveSavedCustomFrame(cf.id)}
                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--iqc-navy)]/85 text-[var(--iqc-cream)] transition-colors hover:bg-[var(--iqc-oxblood)]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Active Framed Photo Inspector */}
        {photoFrames.length > 0 && activeFrame && (
          <div className="space-y-3 rounded-[14px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {photoFrames.map((pf, idx) => {
                  const def = getPictureFrameDef(pf.presetId);
                  const isSel = pf.uid === activeFrame.uid;
                  return (
                    <button
                      key={pf.uid}
                      type="button"
                      onClick={() => onSelectPhotoFrame(pf.uid)}
                      className={`min-h-[34px] rounded-[8px] border px-2.5 text-[12px] font-semibold transition-colors ${
                        isSel
                          ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                          : 'border-[var(--iqc-border)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                      }`}
                    >
                      {def ? def.label : `Custom Frame ${idx + 1}`}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onDeletePhotoFrame(activeFrame.uid)}
                aria-label="Remove selected picture frame"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-2.5 text-[12px] font-semibold text-[var(--iqc-oxblood-text)] transition-opacity hover:opacity-90"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>

            {/* Swap Frame Style (keeps uploaded photo, zoom & pan intact) */}
            <div>
              <label
                htmlFor="swap-frame-style"
                className="mb-1 block text-[12px] font-medium text-[var(--iqc-text)]"
              >
                Swap Frame Style
              </label>
              <select
                id="swap-frame-style"
                value={
                  activeFrame.presetId === 'holiday-wreath'
                    ? 'christmas-pine'
                    : activeFrame.presetId
                }
                onChange={(e) => {
                  const nextId = e.target.value as PictureFramePresetId;
                  onUpdatePhotoFrame(activeFrame.uid, { presetId: nextId });
                }}
                className="min-h-[40px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--iqc-text)]"
              >
                <optgroup label="Classic Frames">
                  {CLASSIC_PICTURE_FRAMES.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Event & Holiday Frames">
                  {EVENT_PICTURE_FRAMES.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </optgroup>
                {activeFrame.customFrameUrl && (
                  <option value="custom">Custom Uploaded Frame</option>
                )}
              </select>
            </div>

            {/* Upload Photo into Frame CTA */}
            <div>
              <button
                type="button"
                onClick={() => framePhotoInputRef.current?.click()}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-3.5 py-2 text-[13px] font-semibold text-[var(--iqc-on-accent)] shadow-xs transition-[background-color] hover:bg-[var(--iqc-accent-hover)]"
              >
                <ImagePlus className="h-4 w-4" />
                {activeFrame.photoUrl ? 'Change Photo in Frame' : 'Upload Photo into Frame'}
              </button>
              <input
                ref={framePhotoInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadPhotoIntoFrame}
                className="sr-only"
                aria-label="Upload photo into selected frame"
              />
            </div>

            {/* Photo Zoom (-/+ & slider) + Center / Reset Crop + Pan X/Y */}
            <div className="space-y-3">
              <TouchSlider
                id="frame-photo-zoom"
                label="Photo Zoom"
                value={activeFrame.photoZoom}
                min={0.25}
                max={3}
                step={0.05}
                buttonStep={0.15}
                valueLabel={`${activeFrame.photoZoom.toFixed(2)}x`}
                onChange={(nextZoom, opts) =>
                  onUpdatePhotoFrame(activeFrame.uid, { photoZoom: nextZoom }, opts)
                }
                headerRight={
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePhotoFrame(activeFrame.uid, {
                        photoZoom: 1,
                        photoPanX: 0,
                        photoPanY: 0,
                      })
                    }
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] px-2.5 text-[11px] font-semibold text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)] active:scale-95"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Center / Reset Crop
                  </button>
                }
              />

              <TouchSlider
                id="frame-photo-pan-x"
                label="Photo Pan X"
                value={activeFrame.photoPanX}
                min={-50}
                max={50}
                step={1}
                buttonStep={5}
                valueLabel={`${activeFrame.photoPanX}%`}
                onChange={(val, opts) =>
                  onUpdatePhotoFrame(activeFrame.uid, { photoPanX: val }, opts)
                }
              />

              <TouchSlider
                id="frame-photo-pan-y"
                label="Photo Pan Y"
                value={activeFrame.photoPanY}
                min={-50}
                max={50}
                step={1}
                buttonStep={5}
                valueLabel={`${activeFrame.photoPanY}%`}
                onChange={(val, opts) =>
                  onUpdatePhotoFrame(activeFrame.uid, { photoPanY: val }, opts)
                }
              />
            </div>

            {/* Frame Scale & Canvas Position */}
            <div className="space-y-3 border-t border-[var(--iqc-divider)] pt-3">
              <TouchSlider
                id="frame-scale-slider"
                label="Frame Scale"
                value={activeFrame.scale}
                min={0.4}
                max={2.2}
                step={0.05}
                buttonStep={0.1}
                valueLabel={`${Math.round(activeFrame.scale * 100)}%`}
                onChange={(val, opts) =>
                  onUpdatePhotoFrame(activeFrame.uid, { scale: val }, opts)
                }
              />

              <TouchSlider
                id="frame-pos-x"
                label="Position X"
                value={activeFrame.x}
                min={10}
                max={90}
                step={1}
                buttonStep={2}
                valueLabel={`${Math.round(activeFrame.x)}%`}
                onChange={(val, opts) =>
                  onUpdatePhotoFrame(activeFrame.uid, { x: val }, opts)
                }
              />

              <TouchSlider
                id="frame-pos-y"
                label="Position Y"
                value={activeFrame.y}
                min={10}
                max={90}
                step={1}
                buttonStep={2}
                valueLabel={`${Math.round(activeFrame.y)}%`}
                onChange={(val, opts) =>
                  onUpdatePhotoFrame(activeFrame.uid, { y: val }, opts)
                }
              />
              <p className="text-[11px] text-[var(--iqc-text-muted)]">
                Tip: Drag any frame directly on the canvas to position it, or pinch with two fingers inside a photo frame to zoom.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
