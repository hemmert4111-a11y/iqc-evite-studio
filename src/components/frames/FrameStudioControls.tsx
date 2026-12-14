import { useRef } from 'react';
import {
  AlignCenter,
  FlipHorizontal2,
  FlipVertical2,
  ImagePlus,
  Layers,
  Lock,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import type {
  CustomFramePhotoShape,
  PhotoFilterPreset,
  PictureFramePresetId,
  PlacedPhotoFrame,
} from '../../types/evite';
import {
  CLASSIC_PICTURE_FRAMES,
  CUSTOM_FRAME_SHAPES,
  EVENT_PICTURE_FRAMES,
  getPictureFrameDef,
} from '../../data/pictureFrames';
import { SpectrumColorPicker } from '../SpectrumColorPicker';
import { TouchSlider } from '../TouchSlider';
import { InfoTooltip } from '../shared/InfoTooltip';

const PHOTO_FILTERS: { id: PhotoFilterPreset; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'bw', label: 'Classic B&W' },
  { id: 'vintage', label: 'Warm Vintage' },
  { id: 'sepia', label: 'Soft Sepia' },
  { id: 'airy', label: 'Bright & Airy' },
  { id: 'moody', label: 'Moody Contrast' },
];

export function buildPhotoCssFilter(frame: PlacedPhotoFrame): string | undefined {
  const parts: string[] = [];
  const preset = frame.photoFilter ?? 'none';

  switch (preset) {
    case 'bw':
      parts.push('grayscale(100%) contrast(1.08)');
      break;
    case 'vintage':
      parts.push('sepia(32%) contrast(1.06) brightness(1.03) saturate(0.92)');
      break;
    case 'sepia':
      parts.push('sepia(68%) brightness(1.02)');
      break;
    case 'airy':
      parts.push('brightness(1.12) contrast(0.94) saturate(1.06)');
      break;
    case 'moody':
      parts.push('contrast(1.22) brightness(0.92) saturate(0.88)');
      break;
    case 'none':
    default:
      break;
  }

  const brightness = frame.photoBrightness ?? 100;
  const contrast = frame.photoContrast ?? 100;
  const saturation = frame.photoSaturation ?? 100;

  if (brightness !== 100) parts.push(`brightness(${brightness}%)`);
  if (contrast !== 100) parts.push(`contrast(${contrast}%)`);
  if (saturation !== 100) parts.push(`saturate(${saturation}%)`);

  return parts.length > 0 ? parts.join(' ') : undefined;
}

interface FrameStudioControlsProps {
  photoFrames: PlacedPhotoFrame[];
  selectedFrameUid: string | null;
  recentColors: string[];
  onRecordRecentColor: (hex: string) => void;
  onRemoveRecentColor: (hex: string) => void;
  onClearRecentColors: () => void;
  onSelectPhotoFrame: (uid: string | null) => void;
  onUpdatePhotoFrame: (
    uid: string,
    patch: Partial<PlacedPhotoFrame>,
    options?: { coalesce?: boolean }
  ) => void;
  onDeletePhotoFrame: (uid: string) => void;
  onSwitchToLibrary: () => void;
}

export function FrameStudioControls({
  photoFrames,
  selectedFrameUid,
  recentColors,
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
  onSelectPhotoFrame,
  onUpdatePhotoFrame,
  onDeletePhotoFrame,
  onSwitchToLibrary,
}: FrameStudioControlsProps) {
  const framePhotoInputRef = useRef<HTMLInputElement>(null);

  const activeFrame =
    photoFrames.find((f) => f.uid === selectedFrameUid) ??
    photoFrames[photoFrames.length - 1] ??
    null;

  if (!activeFrame) {
    return (
      <div className="space-y-3 rounded-[14px] border border-dashed border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)]/50 p-5 text-center">
        <SlidersHorizontal className="mx-auto h-7 w-7 text-[var(--iqc-accent-text)]" />
        <div className="space-y-1">
          <p className="text-[14px] font-semibold text-[var(--iqc-text)]">
            No Picture Frame on Card Yet
          </p>
          <p className="text-[12.5px] text-[var(--iqc-text-muted)]">
            Pick a built-in, uploaded, or AI-designed picture frame first to unlock photo filters, cutout masks, shadow, glow, and layer controls.
          </p>
        </div>
        <button
          type="button"
          onClick={onSwitchToLibrary}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[10px] bg-[var(--iqc-accent)] px-4 text-[13px] font-semibold text-[var(--iqc-on-accent)] hover:bg-[var(--iqc-accent-hover)]"
        >
          Browse Picture Frames
        </button>
      </div>
    );
  }

  const handleUploadPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdatePhotoFrame(activeFrame.uid, {
          photoUrl: reader.result,
          photoZoom: 1,
          photoPanX: 0,
          photoPanY: 0,
          photoRotation: 0,
          photoFlipX: false,
          photoFlipY: false,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const maskScale = activeFrame.photoMaskScale ?? 82;
  const photoRotation = activeFrame.photoRotation ?? 0;
  const photoBrightness = activeFrame.photoBrightness ?? 100;
  const photoContrast = activeFrame.photoContrast ?? 100;
  const photoSaturation = activeFrame.photoSaturation ?? 100;
  const frameRotation = activeFrame.frameRotation ?? 0;
  const frameOpacity = activeFrame.frameOpacity ?? 100;
  const shadowBlur = activeFrame.frameShadowBlur ?? 14;
  const shadowOpacity = activeFrame.frameShadowOpacity ?? 45;
  const glowSize = activeFrame.frameGlowSize ?? 12;
  const glowColor = activeFrame.frameGlowColor ?? '#E5C567';
  const tintColor = activeFrame.frameTintColor ?? '#D4AF37';
  const layerOrder = activeFrame.layerOrder ?? 'behind-text';

  return (
    <div className="space-y-4">
      {/* Active Frame Selector & Remove */}
      <div className="space-y-3 rounded-[14px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)]/55 p-3.5">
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
            className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-2.5 text-[12px] font-semibold text-[var(--iqc-oxblood-text)] hover:opacity-90"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </button>
        </div>

        {/* Swap Frame Style (preserves uploaded photo) */}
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
              <option value="custom">Custom / AI Uploaded Frame</option>
            )}
          </select>
        </div>
      </div>

      {/* Section 1: Photo Controls */}
      <div className="space-y-3 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/55 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13.5px] font-semibold text-[var(--iqc-text)]">
            Photo Controls
          </span>
          <button
            type="button"
            onClick={() =>
              onUpdatePhotoFrame(activeFrame.uid, {
                photoZoom: 1,
                photoPanX: 0,
                photoPanY: 0,
                photoRotation: 0,
                photoFlipX: false,
                photoFlipY: false,
                photoFilter: 'none',
                photoBrightness: 100,
                photoContrast: 100,
                photoSaturation: 100,
              })
            }
            className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] px-2.5 text-[11px] font-semibold text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)]"
          >
            <RotateCcw className="h-3 w-3" />
            Reset Photo
          </button>
        </div>

        {/* Upload / Replace / Remove Photo */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-upload-photo-frame-btn="true"
            onClick={() => framePhotoInputRef.current?.click()}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-3.5 py-2 text-[13px] font-semibold text-[var(--iqc-on-accent)] shadow-xs hover:bg-[var(--iqc-accent-hover)]"
          >
            <ImagePlus className="h-4 w-4" />
            {activeFrame.photoUrl ? 'Replace Photo' : 'Upload Photo into Frame'}
          </button>
          {activeFrame.photoUrl && (
            <button
              type="button"
              onClick={() =>
                onUpdatePhotoFrame(activeFrame.uid, { photoUrl: undefined })
              }
              aria-label="Remove photo from frame"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-oxblood-text)] hover:opacity-90"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <input
            ref={framePhotoInputRef}
            type="file"
            accept="image/*"
            onChange={handleUploadPhoto}
            className="sr-only"
            aria-label="Upload photo into selected frame"
          />
        </div>

        {/* Photo Cutout Shape (works on custom frames and overrides) */}
        <div>
          <span className="mb-1.5 block text-[11.5px] font-medium text-[var(--iqc-text-muted)]">
            Photo Cutout Shape
          </span>
          <div
            role="radiogroup"
            aria-label="Photo cutout shape"
            className="grid grid-cols-3 gap-1.5"
          >
            {CUSTOM_FRAME_SHAPES.filter((s) => s.id !== 'none').map((shape) => {
              const active = (activeFrame.customShape ?? 'circle') === shape.id;
              return (
                <button
                  key={shape.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() =>
                    onUpdatePhotoFrame(activeFrame.uid, {
                      customShape: shape.id as CustomFramePhotoShape,
                    })
                  }
                  className={`min-h-[36px] rounded-[8px] border px-2 text-[11.5px] font-semibold transition-colors ${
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

        {/* Inner Photo Mask Scale (40% - 115%) with InfoTooltip */}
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
            id="fx-frame-mask-scale"
            label="Mask scale"
            value={maskScale}
            min={40}
            max={115}
            step={1}
            buttonStep={2}
            valueLabel={`${maskScale}%`}
            onChange={(val, opts) =>
              onUpdatePhotoFrame(activeFrame.uid, { photoMaskScale: val }, opts)
            }
          />
        </div>

        {/* Photo Zoom, Pan X/Y, Rotation, Flip */}
        <div className="space-y-2.5 border-t border-[var(--iqc-divider)] pt-3">
          <TouchSlider
            id="frame-photo-zoom"
            label="Photo Zoom"
            value={activeFrame.photoZoom}
            min={0.25}
            max={3}
            step={0.05}
            buttonStep={0.15}
            valueLabel={`${activeFrame.photoZoom.toFixed(2)}x`}
            onChange={(val, opts) =>
              onUpdatePhotoFrame(activeFrame.uid, { photoZoom: val }, opts)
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
          <TouchSlider
            id="frame-photo-rotation"
            label="Photo Rotation"
            value={photoRotation}
            min={-180}
            max={180}
            step={1}
            buttonStep={15}
            valueLabel={`${photoRotation}°`}
            onChange={(val, opts) =>
              onUpdatePhotoFrame(activeFrame.uid, { photoRotation: val }, opts)
            }
          />

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={Boolean(activeFrame.photoFlipX)}
              onClick={() =>
                onUpdatePhotoFrame(activeFrame.uid, {
                  photoFlipX: !activeFrame.photoFlipX,
                })
              }
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[9px] border px-2.5 text-[12px] font-semibold transition-colors ${
                activeFrame.photoFlipX
                  ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
              }`}
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
              Flip Horizontal
            </button>
            <button
              type="button"
              aria-pressed={Boolean(activeFrame.photoFlipY)}
              onClick={() =>
                onUpdatePhotoFrame(activeFrame.uid, {
                  photoFlipY: !activeFrame.photoFlipY,
                })
              }
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[9px] border px-2.5 text-[12px] font-semibold transition-colors ${
                activeFrame.photoFlipY
                  ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
              }`}
            >
              <FlipVertical2 className="h-3.5 w-3.5" />
              Flip Vertical
            </button>
          </div>
        </div>

        {/* Quick Photo Filters + Brightness / Contrast / Saturation */}
        <div className="space-y-2.5 border-t border-[var(--iqc-divider)] pt-3">
          <span className="block text-[12px] font-semibold text-[var(--iqc-text)]">
            Photo Filters & Tone
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {PHOTO_FILTERS.map((flt) => {
              const active = (activeFrame.photoFilter ?? 'none') === flt.id;
              return (
                <button
                  key={flt.id}
                  type="button"
                  data-photo-filter={flt.id}
                  aria-pressed={active}
                  onClick={() =>
                    onUpdatePhotoFrame(activeFrame.uid, { photoFilter: flt.id })
                  }
                  className={`min-h-[36px] rounded-[8px] border px-2 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                      : 'border-[var(--iqc-border)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                  }`}
                >
                  {flt.label}
                </button>
              );
            })}
          </div>

          <TouchSlider
            id="frame-photo-brightness"
            label="Brightness"
            value={photoBrightness}
            min={50}
            max={150}
            step={1}
            buttonStep={5}
            valueLabel={`${photoBrightness}%`}
            onChange={(val, opts) =>
              onUpdatePhotoFrame(activeFrame.uid, { photoBrightness: val }, opts)
            }
          />
          <TouchSlider
            id="frame-photo-contrast"
            label="Contrast"
            value={photoContrast}
            min={50}
            max={150}
            step={1}
            buttonStep={5}
            valueLabel={`${photoContrast}%`}
            onChange={(val, opts) =>
              onUpdatePhotoFrame(activeFrame.uid, { photoContrast: val }, opts)
            }
          />
          <TouchSlider
            id="frame-photo-saturation"
            label="Saturation"
            value={photoSaturation}
            min={0}
            max={200}
            step={1}
            buttonStep={10}
            valueLabel={`${photoSaturation}%`}
            onChange={(val, opts) =>
              onUpdatePhotoFrame(activeFrame.uid, { photoSaturation: val }, opts)
            }
          />
        </div>
      </div>

      {/* Section 2: Frame Controls & FX */}
      <div className="space-y-3 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/55 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--iqc-text)]">
            <Sparkles className="h-4 w-4 text-[var(--iqc-accent-text)]" />
            Frame Size, Position & FX
          </span>
          <button
            type="button"
            onClick={() =>
              onUpdatePhotoFrame(activeFrame.uid, { x: 50, y: 50 })
            }
            className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] px-2.5 text-[11px] font-semibold text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)]"
          >
            <AlignCenter className="h-3 w-3" />
            Center on Card
          </button>
        </div>

        {/* Quick Layout Actions: Lock Position & Behind/Above Text */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            data-frame-lock-toggle="true"
            aria-pressed={Boolean(activeFrame.locked)}
            onClick={() =>
              onUpdatePhotoFrame(activeFrame.uid, {
                locked: !activeFrame.locked,
              })
            }
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[10px] border px-2.5 text-[12px] font-semibold transition-colors ${
              activeFrame.locked
                ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
            }`}
          >
            {activeFrame.locked ? (
              <Lock className="h-3.5 w-3.5" />
            ) : (
              <Unlock className="h-3.5 w-3.5" />
            )}
            {activeFrame.locked ? 'Position Locked' : 'Lock Position'}
          </button>

          <button
            type="button"
            data-frame-layer-toggle="true"
            onClick={() =>
              onUpdatePhotoFrame(activeFrame.uid, {
                layerOrder:
                  layerOrder === 'behind-text' ? 'above-text' : 'behind-text',
              })
            }
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[10px] border px-2.5 text-[12px] font-semibold transition-colors ${
              layerOrder === 'above-text'
                ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
                : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            {layerOrder === 'above-text' ? 'Above Text' : 'Behind Text'}
          </button>
        </div>

        {/* Scale, Rotate, Opacity, Position X/Y */}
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
          id="frame-rotate-slider"
          label="Frame Rotation"
          value={frameRotation}
          min={-180}
          max={180}
          step={1}
          buttonStep={15}
          valueLabel={`${frameRotation}°`}
          onChange={(val, opts) =>
            onUpdatePhotoFrame(activeFrame.uid, { frameRotation: val }, opts)
          }
        />
        <TouchSlider
          id="frame-opacity-slider"
          label="Frame Opacity"
          value={frameOpacity}
          min={10}
          max={100}
          step={1}
          buttonStep={5}
          valueLabel={`${frameOpacity}%`}
          onChange={(val, opts) =>
            onUpdatePhotoFrame(activeFrame.uid, { frameOpacity: val }, opts)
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

        {/* Frame Drop Shadow */}
        <div className="space-y-2 border-t border-[var(--iqc-divider)] pt-3">
          <label className="flex cursor-pointer items-center justify-between gap-2 text-[12.5px] font-semibold text-[var(--iqc-text)]">
            <span>Frame Drop Shadow</span>
            <input
              type="checkbox"
              data-frame-shadow-toggle="true"
              checked={Boolean(activeFrame.frameShadowEnabled)}
              onChange={(e) =>
                onUpdatePhotoFrame(activeFrame.uid, {
                  frameShadowEnabled: e.target.checked,
                })
              }
              className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
            />
          </label>
          {activeFrame.frameShadowEnabled && (
            <div className="space-y-2 pl-1">
              <TouchSlider
                id="frame-shadow-blur"
                label="Shadow Blur"
                value={shadowBlur}
                min={0}
                max={36}
                step={1}
                buttonStep={2}
                valueLabel={`${shadowBlur}px`}
                onChange={(val, opts) =>
                  onUpdatePhotoFrame(
                    activeFrame.uid,
                    { frameShadowBlur: val },
                    opts
                  )
                }
              />
              <TouchSlider
                id="frame-shadow-opacity"
                label="Shadow Opacity"
                value={shadowOpacity}
                min={5}
                max={100}
                step={1}
                buttonStep={5}
                valueLabel={`${shadowOpacity}%`}
                onChange={(val, opts) =>
                  onUpdatePhotoFrame(
                    activeFrame.uid,
                    { frameShadowOpacity: val },
                    opts
                  )
                }
              />
            </div>
          )}
        </div>

        {/* Frame Outer Glow */}
        <div className="space-y-2 border-t border-[var(--iqc-divider)] pt-3">
          <label className="flex cursor-pointer items-center justify-between gap-2 text-[12.5px] font-semibold text-[var(--iqc-text)]">
            <span>Frame Outer Glow</span>
            <input
              type="checkbox"
              data-frame-glow-toggle="true"
              checked={Boolean(activeFrame.frameGlowEnabled)}
              onChange={(e) =>
                onUpdatePhotoFrame(activeFrame.uid, {
                  frameGlowEnabled: e.target.checked,
                })
              }
              className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
            />
          </label>
          {activeFrame.frameGlowEnabled && (
            <div className="space-y-2.5 pl-1">
              <TouchSlider
                id="frame-glow-size"
                label="Glow Size"
                value={glowSize}
                min={2}
                max={32}
                step={1}
                buttonStep={2}
                valueLabel={`${glowSize}px`}
                onChange={(val, opts) =>
                  onUpdatePhotoFrame(
                    activeFrame.uid,
                    { frameGlowSize: val },
                    opts
                  )
                }
              />
              <SpectrumColorPicker
                allowGradient={false}
                value={glowColor}
                onChange={(hex, opts) =>
                  onUpdatePhotoFrame(
                    activeFrame.uid,
                    { frameGlowColor: hex },
                    opts
                  )
                }
                recentColors={recentColors}
                onRecordRecent={onRecordRecentColor}
                onRemoveRecent={onRemoveRecentColor}
                onClearRecent={onClearRecentColors}
                label="Glow Color"
              />
            </div>
          )}
        </div>

        {/* Frame Tint */}
        <div className="space-y-2 border-t border-[var(--iqc-divider)] pt-3">
          <label className="flex cursor-pointer items-center justify-between gap-2 text-[12.5px] font-semibold text-[var(--iqc-text)]">
            <span>Frame Color Tint</span>
            <input
              type="checkbox"
              data-frame-tint-toggle="true"
              checked={Boolean(activeFrame.frameTintEnabled)}
              onChange={(e) =>
                onUpdatePhotoFrame(activeFrame.uid, {
                  frameTintEnabled: e.target.checked,
                })
              }
              className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
            />
          </label>
          {activeFrame.frameTintEnabled && (
            <div className="pl-1">
              <SpectrumColorPicker
                allowGradient={false}
                value={tintColor}
                onChange={(hex, opts) =>
                  onUpdatePhotoFrame(
                    activeFrame.uid,
                    { frameTintColor: hex },
                    opts
                  )
                }
                recentColors={recentColors}
                onRecordRecent={onRecordRecentColor}
                onRemoveRecent={onRemoveRecentColor}
                onClearRecent={onClearRecentColors}
                label="Tint Color"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
