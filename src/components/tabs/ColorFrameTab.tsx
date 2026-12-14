import { useState } from 'react';
import { Frame, Palette, RefreshCw, SlidersHorizontal } from 'lucide-react';
import type {
  ColorThemePreset,
  CustomFramePhotoShape,
  EviteDesign,
  HolidaySubcategory,
  PictureFramePresetId,
  PlacedPhotoFrame,
  SavedCustomFrame,
  StudioMainCategory,
  StudioStyleConfig,
} from '../../types/evite';
import {
  STUDIO_COLOR_PALETTES,
  STUDIO_GRADIENT_PALETTES,
} from '../../utils/colorPalettes';
import { getSwatchBackgroundStyle } from '../../utils/colorGradients';
import type { DownloadAccessState } from '../../utils/downloadGate';
import type { SaveLocalFrameInput } from '../../utils/savedFramesStorage';
import { SpectrumColorPicker } from '../SpectrumColorPicker';
import { FrameLibraryPanel } from '../frames/FrameLibraryPanel';
import { FrameStudioControls } from '../frames/FrameStudioControls';
import { CardBorderPanel } from '../frames/CardBorderPanel';

type FramesSubTab = 'library' | 'fx' | 'colors';
type ColorTarget = 'headlineColor' | 'bodyColor' | 'accentColor' | 'frameColor';

const COLOR_TARGETS: { id: ColorTarget; label: string }[] = [
  { id: 'headlineColor', label: 'Headline' },
  { id: 'bodyColor', label: 'Body Text' },
  { id: 'accentColor', label: 'Accent / Divider' },
  { id: 'frameColor', label: 'Border Frame' },
];

interface ColorFrameTabProps {
  design: EviteDesign;
  recentColors: string[];
  selectedFrameUid: string | null;
  savedCustomFrames: SavedCustomFrame[];
  isAdminSignedIn: boolean;
  isAdminSandboxActive: boolean;
  downloadAccess: DownloadAccessState;
  onRequestUnlockCheckout: () => void;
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
  onSelectGalleryFrame: (
    selection:
      | { kind: 'none' }
      | {
          kind: 'frame';
          presetId: PictureFramePresetId;
          customFrameUrl?: string;
          customShape?: CustomFramePhotoShape;
          silhouetteMaskUrl?: string;
          photoMaskScale?: number;
        }
  ) => void;
  onSaveLocalFrameToCategory: (
    input: SaveLocalFrameInput,
    category: StudioMainCategory,
    subcategory?: HolidaySubcategory | null
  ) => Promise<{ ok: boolean; error?: string }>;
  onMoveLocalFrameCategory: (
    id: string,
    newCategory: StudioMainCategory,
    newSubcategory?: HolidaySubcategory | null
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteLocalFrame: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onAdminPublishFrame?: (input: {
    name: string;
    imageUrl: string;
    defaultShape: CustomFramePhotoShape;
    photoMaskScale: number;
    category: StudioMainCategory;
    subcategory: HolidaySubcategory | null;
  }) => Promise<void>;
  onAdminMoveFrameCategory?: (
    frame: SavedCustomFrame,
    nextCategory: StudioMainCategory,
    nextSubcategory: HolidaySubcategory | null
  ) => Promise<void>;
  onAdminDeletePublishedFrame?: (frame: SavedCustomFrame) => Promise<void>;
  onSelectPhotoFrame: (uid: string | null) => void;
  onUpdatePhotoFrame: (
    uid: string,
    patch: Partial<PlacedPhotoFrame>,
    options?: { coalesce?: boolean }
  ) => void;
  onDeletePhotoFrame: (uid: string) => void;
}

export function ColorFrameTab({
  design,
  recentColors,
  selectedFrameUid,
  savedCustomFrames,
  isAdminSignedIn,
  isAdminSandboxActive,
  downloadAccess,
  onRequestUnlockCheckout,
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
  onUpdateStyle,
  onSyncAllTextColors,
  onApplyColorPreset,
  onSelectGalleryFrame,
  onSaveLocalFrameToCategory,
  onMoveLocalFrameCategory,
  onDeleteLocalFrame,
  onAdminPublishFrame,
  onAdminMoveFrameCategory,
  onAdminDeletePublishedFrame,
  onSelectPhotoFrame,
  onUpdatePhotoFrame,
  onDeletePhotoFrame,
}: ColorFrameTabProps) {
  const [subTab, setSubTab] = useState<FramesSubTab>('library');
  const [activeTarget, setActiveTarget] = useState<ColorTarget>('headlineColor');
  const [paletteTab, setPaletteTab] = useState<'solid' | 'gradient'>('solid');

  const photoFrames = design.styleConfig.photoFrames ?? [];
  const activeFrame =
    photoFrames.find((f) => f.uid === selectedFrameUid) ??
    photoFrames[photoFrames.length - 1] ??
    null;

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
      {/* 3-Segment Frames Suite Sub-Tab Bar */}
      <div
        role="tablist"
        aria-label="Frames Suite sections"
        className="grid grid-cols-3 gap-1 rounded-[12px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1"
      >
        <button
          type="button"
          role="tab"
          data-frames-subtab="library"
          aria-selected={subTab === 'library'}
          onClick={() => setSubTab('library')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-[9px] px-1.5 py-1 text-[11.5px] font-semibold transition-colors sm:flex-row sm:gap-1.5 ${
            subTab === 'library'
              ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
              : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
          }`}
        >
          <Frame className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Picture Frames</span>
        </button>

        <button
          type="button"
          role="tab"
          data-frames-subtab="fx"
          aria-selected={subTab === 'fx'}
          onClick={() => setSubTab('fx')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-[9px] px-1.5 py-1 text-[11.5px] font-semibold transition-colors sm:flex-row sm:gap-1.5 ${
            subTab === 'fx'
              ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
              : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            Photo &amp; FX{photoFrames.length > 0 ? ` (${photoFrames.length})` : ''}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          data-frames-subtab="colors"
          aria-selected={subTab === 'colors'}
          onClick={() => setSubTab('colors')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-[9px] px-1.5 py-1 text-[11.5px] font-semibold transition-colors sm:flex-row sm:gap-1.5 ${
            subTab === 'colors'
              ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
              : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
          }`}
        >
          <Palette className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Colors &amp; Borders</span>
        </button>
      </div>

      {/* Sub-Tab 1: Picture Frames Library + Upload + AI Frame Designer Agent */}
      {subTab === 'library' && (
        <FrameLibraryPanel
          activeFrame={activeFrame}
          savedCustomFrames={savedCustomFrames}
          isAdminSignedIn={isAdminSignedIn}
          isAdminSandboxActive={isAdminSandboxActive}
          downloadAccess={downloadAccess}
          onRequestUnlockCheckout={onRequestUnlockCheckout}
          onSelectGalleryFrame={onSelectGalleryFrame}
          onSaveLocalFrameToCategory={onSaveLocalFrameToCategory}
          onMoveLocalFrameCategory={onMoveLocalFrameCategory}
          onDeleteLocalFrame={onDeleteLocalFrame}
          onAdminPublishFrame={onAdminPublishFrame}
          onAdminMoveFrameCategory={onAdminMoveFrameCategory}
          onAdminDeletePublishedFrame={onAdminDeletePublishedFrame}
        />
      )}

      {/* Sub-Tab 2: Complete Photo & Frame FX Studio Controls */}
      {subTab === 'fx' && (
        <FrameStudioControls
          photoFrames={photoFrames}
          selectedFrameUid={selectedFrameUid}
          recentColors={recentColors}
          onRecordRecentColor={onRecordRecentColor}
          onRemoveRecentColor={onRemoveRecentColor}
          onClearRecentColors={onClearRecentColors}
          onSelectPhotoFrame={onSelectPhotoFrame}
          onUpdatePhotoFrame={onUpdatePhotoFrame}
          onDeletePhotoFrame={onDeletePhotoFrame}
          onSwitchToLibrary={() => setSubTab('library')}
        />
      )}

      {/* Sub-Tab 3: 4-Swatch Solid/Gradient Palettes + Color Targets + Upgraded Card Borders */}
      {subTab === 'colors' && (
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
                    ? design.styleConfig.frameColor ||
                      design.styleConfig.accentColor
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

          {/* Full-Spectrum Color Picker (Solid | Gradient) */}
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

          {/* Upgraded Full-Card Outer Border Controls */}
          <CardBorderPanel
            styleConfig={design.styleConfig}
            recentColors={recentColors}
            onRecordRecentColor={onRecordRecentColor}
            onRemoveRecentColor={onRemoveRecentColor}
            onClearRecentColors={onClearRecentColors}
            onUpdateStyle={onUpdateStyle}
          />
        </div>
      )}
    </div>
  );
}
