import { useRef, useState } from 'react';
import {
  Frame,
  ImagePlus,
  Minus,
  Plus,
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
import { COLOR_THEME_PRESETS } from '../../data/templates';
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

interface ColorFrameTabProps {
  design: EviteDesign;
  recentColors: string[];
  selectedFrameUid: string | null;
  savedCustomFrames: SavedCustomFrame[];
  onRecordRecentColor: (hex: string) => void;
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
                  style={{ backgroundColor: swatchColor }}
                />
                <span className="truncate">{target.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reusable Full-Spectrum Color Picker */}
      <SpectrumColorPicker
        value={activeHex}
        onChange={(hex, opts) => onUpdateStyle(activeTarget, hex, opts)}
        recentColors={recentColors}
        onRecordRecent={onRecordRecentColor}
        label={`${activeTargetLabel} Color`}
      />

      {/* One-Click Theme Palettes */}
      <div className="border-t border-[var(--iqc-divider)] pt-4">
        <span className="mb-2 block text-[14px] font-semibold text-[var(--iqc-text)]">
          One-click color palettes
        </span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {COLOR_THEME_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyColorPreset(preset)}
              className="flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 py-2 text-left transition-[border-color,background-color] duration-150 hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-surface-elevated)]"
            >
              <span className="flex shrink-0 -space-x-1">
                <span
                  className="h-4 w-4 rounded-full border border-black/20"
                  style={{ backgroundColor: preset.headlineColor }}
                />
                <span
                  className="h-4 w-4 rounded-full border border-black/20"
                  style={{ backgroundColor: preset.accentColor }}
                />
              </span>
              <span className="truncate text-[12px] font-medium text-[var(--iqc-text)]">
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
            <span className="text-[12px] font-semibold text-[var(--iqc-text)]">
              Custom transparent frame overlay
            </span>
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
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="custom-frame-mask-scale"
                className="text-[11px] font-medium text-[var(--iqc-text-muted)]"
              >
                Inner Photo Mask Scale
              </label>
              <span className="tabular-nums text-[11px] font-semibold text-[var(--iqc-accent-text)]">
                {activeFrame?.presetId === 'custom'
                  ? activeFrame.photoMaskScale ?? customMaskScale
                  : customMaskScale}
                %
              </span>
            </div>
            <input
              id="custom-frame-mask-scale"
              type="range"
              min={50}
              max={100}
              step={1}
              value={
                activeFrame?.presetId === 'custom'
                  ? activeFrame.photoMaskScale ?? customMaskScale
                  : customMaskScale
              }
              onChange={(e) => {
                const nextScale = Number(e.target.value);
                setCustomMaskScale(nextScale);
                if (activeFrame?.presetId === 'custom') {
                  onUpdatePhotoFrame(
                    activeFrame.uid,
                    { photoMaskScale: nextScale },
                    { coalesce: true }
                  );
                }
              }}
              className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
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
            <div className="space-y-2.5">
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="frame-photo-zoom"
                    className="text-[12px] font-medium text-[var(--iqc-text)]"
                  >
                    Photo Zoom{' '}
                    <span className="ml-1 tabular-nums font-semibold text-[var(--iqc-accent-text)]">
                      {activeFrame.photoZoom.toFixed(2)}x
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePhotoFrame(activeFrame.uid, {
                        photoZoom: 1,
                        photoPanX: 0,
                        photoPanY: 0,
                      })
                    }
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] px-2 text-[11px] font-semibold text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Center / Reset Crop
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Zoom photo out"
                    disabled={activeFrame.photoZoom <= 1}
                    onClick={() => {
                      const nextZoom = Math.max(
                        1,
                        Math.round((activeFrame.photoZoom - 0.15) * 20) / 20
                      );
                      const maxPan = Math.min(
                        50,
                        Math.max(0, ((nextZoom - 1) / (2 * nextZoom)) * 100)
                      );
                      onUpdatePhotoFrame(activeFrame.uid, {
                        photoZoom: nextZoom,
                        photoPanX: Math.max(-maxPan, Math.min(maxPan, activeFrame.photoPanX)),
                        photoPanY: Math.max(-maxPan, Math.min(maxPan, activeFrame.photoPanY)),
                      });
                    }}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)] disabled:opacity-45"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    id="frame-photo-zoom"
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={activeFrame.photoZoom}
                    onChange={(e) => {
                      const nextZoom = Number(e.target.value);
                      const maxPan = Math.min(
                        50,
                        Math.max(0, ((nextZoom - 1) / (2 * nextZoom)) * 100)
                      );
                      onUpdatePhotoFrame(
                        activeFrame.uid,
                        {
                          photoZoom: nextZoom,
                          photoPanX: Math.max(-maxPan, Math.min(maxPan, activeFrame.photoPanX)),
                          photoPanY: Math.max(-maxPan, Math.min(maxPan, activeFrame.photoPanY)),
                        },
                        { coalesce: true }
                      );
                    }}
                    className="h-2 min-w-0 flex-1 cursor-pointer accent-[var(--iqc-accent)]"
                  />
                  <button
                    type="button"
                    aria-label="Zoom photo in"
                    disabled={activeFrame.photoZoom >= 3}
                    onClick={() => {
                      const nextZoom = Math.min(
                        3,
                        Math.round((activeFrame.photoZoom + 0.15) * 20) / 20
                      );
                      onUpdatePhotoFrame(activeFrame.uid, { photoZoom: nextZoom });
                    }}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)] disabled:opacity-45"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="frame-photo-pan-x"
                      className="text-[12px] font-medium text-[var(--iqc-text)]"
                    >
                      Photo Pan X
                    </label>
                    <span className="tabular-nums text-[11px] text-[var(--iqc-accent-text)]">
                      {activeFrame.photoPanX}%
                    </span>
                  </div>
                  <input
                    id="frame-photo-pan-x"
                    type="range"
                    min={-50}
                    max={50}
                    step={1}
                    value={activeFrame.photoPanX}
                    onChange={(e) =>
                      onUpdatePhotoFrame(
                        activeFrame.uid,
                        { photoPanX: Number(e.target.value) },
                        { coalesce: true }
                      )
                    }
                    className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="frame-photo-pan-y"
                      className="text-[12px] font-medium text-[var(--iqc-text)]"
                    >
                      Photo Pan Y
                    </label>
                    <span className="tabular-nums text-[11px] text-[var(--iqc-accent-text)]">
                      {activeFrame.photoPanY}%
                    </span>
                  </div>
                  <input
                    id="frame-photo-pan-y"
                    type="range"
                    min={-50}
                    max={50}
                    step={1}
                    value={activeFrame.photoPanY}
                    onChange={(e) =>
                      onUpdatePhotoFrame(
                        activeFrame.uid,
                        { photoPanY: Number(e.target.value) },
                        { coalesce: true }
                      )
                    }
                    className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
                  />
                </div>
              </div>
            </div>

            {/* Frame Scale & Canvas Position */}
            <div className="space-y-2 border-t border-[var(--iqc-divider)] pt-2.5">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="frame-scale-slider"
                    className="text-[12px] font-medium text-[var(--iqc-text)]"
                  >
                    Frame Scale
                  </label>
                  <span className="tabular-nums text-[12px] font-semibold text-[var(--iqc-accent-text)]">
                    {Math.round(activeFrame.scale * 100)}%
                  </span>
                </div>
                <input
                  id="frame-scale-slider"
                  type="range"
                  min={0.4}
                  max={2.2}
                  step={0.05}
                  value={activeFrame.scale}
                  onChange={(e) =>
                    onUpdatePhotoFrame(
                      activeFrame.uid,
                      { scale: Number(e.target.value) },
                      { coalesce: true }
                    )
                  }
                  className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="frame-pos-x"
                      className="text-[12px] font-medium text-[var(--iqc-text)]"
                    >
                      Position X
                    </label>
                    <span className="tabular-nums text-[11px] text-[var(--iqc-accent-text)]">
                      {Math.round(activeFrame.x)}%
                    </span>
                  </div>
                  <input
                    id="frame-pos-x"
                    type="range"
                    min={10}
                    max={90}
                    step={1}
                    value={activeFrame.x}
                    onChange={(e) =>
                      onUpdatePhotoFrame(
                        activeFrame.uid,
                        { x: Number(e.target.value) },
                        { coalesce: true }
                      )
                    }
                    className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="frame-pos-y"
                      className="text-[12px] font-medium text-[var(--iqc-text)]"
                    >
                      Position Y
                    </label>
                    <span className="tabular-nums text-[11px] text-[var(--iqc-accent-text)]">
                      {Math.round(activeFrame.y)}%
                    </span>
                  </div>
                  <input
                    id="frame-pos-y"
                    type="range"
                    min={10}
                    max={90}
                    step={1}
                    value={activeFrame.y}
                    onChange={(e) =>
                      onUpdatePhotoFrame(
                        activeFrame.uid,
                        { y: Number(e.target.value) },
                        { coalesce: true }
                      )
                    }
                    className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
                  />
                </div>
              </div>
              <p className="text-[11px] text-[var(--iqc-text-muted)]">
                Tip: Drag any frame directly on the canvas to position it, or click an empty frame to upload a photo.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
