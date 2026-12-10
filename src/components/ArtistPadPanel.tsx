import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Blend,
  Bookmark,
  Brush,
  ChevronDown,
  ChevronUp,
  Circle,
  CloudUpload,
  Droplets,
  Eraser,
  Feather,
  Highlighter,
  ImagePlus,
  Lasso,
  Loader2,
  Minus,
  PaintBucket,
  Palette,
  PenTool,
  Pencil,
  Pipette,
  Plus,
  Redo2,
  Sparkles,
  Square,
  SquareDashed,
  Star,
  Trash2,
  Type,
  Undo2,
  Upload,
  Wand2,
  Wind,
  X,
} from 'lucide-react';
import type { AspectRatioMode } from '../types/evite';
import type {
  ArtistBlendMode,
  ArtistCanvasBg,
  ArtistColorAdjustment,
  ArtistLayerMeta,
  ArtistPadState,
  ArtistPadSubTab,
  ArtistTextItem,
  ArtistTextStyleId,
  ArtistToolId,
  SavedArtistDraft,
} from '../types/artistPad';
import { runAiArtistAssistant, runAiStylizeText } from '../services/aiArtistService';
import { ARTIST_TEXT_STYLE_OPTIONS } from '../utils/artistTextStyles';
import {
  createNewLayerMeta,
  MAX_ARTIST_LAYERS,
} from '../utils/artistLayerEngine';
import { hasActiveLayerFx } from '../utils/artistEffects';
import { SpectrumColorPicker } from './SpectrumColorPicker';
import { TouchSlider } from './TouchSlider';
import { ArtistPadSubTabs } from './artist-pad/ArtistPadSubTabs';
import { LayerManagerPanel } from './artist-pad/LayerManagerPanel';
import { ArtistGuidesPanel } from './artist-pad/ArtistGuidesPanel';
import { ArtistFxPanel } from './artist-pad/ArtistFxPanel';

interface ArtistPadPanelProps {
  isOpen: boolean;
  standalone?: boolean;
  onToggleOpen: () => void;
  aspectRatio: AspectRatioMode;
  padState: ArtistPadState;
  onUpdatePadState: (patch: Partial<ArtistPadState>) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClearCanvas: () => void;
  layerThumbnails: Record<string, string>;
  onClearLayerPixels: (layerId: string) => void;
  onDuplicateLayerPixels: (sourceId: string, newId: string) => void;
  onDeleteLayerPixels: (layerId: string) => void;
  onMergeLayerDownPixels: (
    topLayerId: string,
    bottomLayerId: string,
    topOpacity: number,
    topBlendMode: ArtistBlendMode
  ) => void;
  onCommitLayerSnapshot: (nextLayers: ArtistLayerMeta[], nextActiveId: string) => void;
  onApplyColorAdjustment: (layerId: string, adj: ArtistColorAdjustment) => void;
  onGetDrawingLayerDataUrl: () => string;
  onDrawImageOntoLayer: (dataUrl: string, clearFirst?: boolean) => Promise<void>;
  onUseAsCardBackground: () => Promise<void>;
  onSaveAsTransparentElement: () => Promise<void>;
  onSaveDraftLocally: () => Promise<void>;
  savedDrafts: SavedArtistDraft[];
  onLoadDraft: (draft: SavedArtistDraft) => void;
  onDeleteDraft: (id: string) => void;
  isAdminSignedIn: boolean;
  onAdminPublishArtwork?: (target: 'template' | 'element') => Promise<void>;
  recentColors: string[];
  onRecordRecentColor: (hex: string) => void;
  onRemoveRecentColor: (hex: string) => void;
  onClearRecentColors: () => void;
}

const BRUSH_TOOLS: { id: ArtistToolId; label: string; icon: typeof Pencil }[] = [
  { id: 'pencil', label: 'Pencil', icon: Pencil },
  { id: 'ink', label: 'Ink Pen', icon: PenTool },
  { id: 'calligraphy', label: 'Calligraphy', icon: Feather },
  { id: 'watercolor', label: 'Watercolor', icon: Droplets },
  { id: 'marker', label: 'Marker', icon: Highlighter },
  { id: 'airbrush', label: 'Airbrush', icon: Wind },
  { id: 'glitter', label: 'Glitter', icon: Sparkles },
  { id: 'smudge', label: 'Smudge', icon: Blend },
];

const UTILITY_TOOLS: { id: ArtistToolId; label: string; icon: typeof Eraser }[] = [
  { id: 'select-box', label: 'Box Sel', icon: SquareDashed },
  { id: 'select-lasso', label: 'Lasso', icon: Lasso },
  { id: 'eraser', label: 'Eraser', icon: Eraser },
  { id: 'bucket', label: 'Fill', icon: PaintBucket },
  { id: 'eyedropper', label: 'Pick', icon: Pipette },
  { id: 'line', label: 'Line', icon: Minus },
  { id: 'circle', label: 'Circle', icon: Circle },
  { id: 'rectangle', label: 'Rect', icon: Square },
  { id: 'star', label: 'Star', icon: Star },
];

const PAPER_BG_OPTIONS: { id: ArtistCanvasBg; label: string; swatch: string }[] = [
  { id: '#FFFDF8', label: 'Cream', swatch: '#FFFDF8' },
  { id: '#FFFFFF', label: 'White', swatch: '#FFFFFF' },
  { id: '#0F1C2E', label: 'Navy', swatch: '#0F1C2E' },
  { id: 'transparent', label: 'Clear', swatch: 'transparent' },
];

const TEXT_FONT_OPTIONS = [
  { label: 'Playfair Serif', value: '"Playfair Display", Georgia, serif' },
  { label: 'Great Vibes Script', value: '"Great Vibes", cursive' },
  { label: 'Montserrat Sans', value: '"Montserrat", sans-serif' },
  { label: 'Cinzel Display', value: '"Cinzel", serif' },
];

const ARTISTIC_STYLE_OPTIONS: { value: string; label: string }[] = [
  { value: 'none', label: 'None / Prompt Only' },
  { value: 'Watercolor Illustration', label: 'Watercolor Illustration' },
  { value: 'Metallic Gold Line Art', label: 'Metallic Gold Line Art' },
  { value: 'Botanical Ink & Wash', label: 'Botanical Ink & Wash' },
  { value: 'Gouache & Pastel Painting', label: 'Gouache & Pastel Painting' },
  { value: 'Vintage Engraving / Etching', label: 'Vintage Engraving / Etching' },
  { value: 'Clean Vector / Flat Illustration', label: 'Clean Vector / Flat Illustration' },
  { value: '3D Clay / Soft Sculpted', label: '3D Clay / Soft Sculpted' },
  { value: 'Comic Book / Pop Art Ink', label: 'Comic Book / Pop Art Ink' },
  { value: 'Stained Glass / Art Nouveau', label: 'Stained Glass / Art Nouveau' },
  { value: 'Colored Pencil & Charcoal Sketch', label: 'Colored Pencil & Charcoal Sketch' },
  { value: 'Kawaii / Cute Storybook', label: 'Kawaii / Cute Storybook' },
  { value: 'Art Deco Gold Geometric', label: 'Art Deco Gold Geometric' },
  { value: 'custom', label: 'Custom Style...' },
];

export function ArtistPadPanel({
  isOpen,
  standalone = false,
  onToggleOpen,
  aspectRatio,
  padState,
  onUpdatePadState,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClearCanvas,
  layerThumbnails,
  onClearLayerPixels,
  onDuplicateLayerPixels,
  onDeleteLayerPixels,
  onMergeLayerDownPixels,
  onCommitLayerSnapshot,
  onApplyColorAdjustment,
  onGetDrawingLayerDataUrl,
  onDrawImageOntoLayer,
  onUseAsCardBackground,
  onSaveAsTransparentElement,
  onSaveDraftLocally,
  savedDrafts,
  onLoadDraft,
  onDeleteDraft,
  isAdminSignedIn,
  onAdminPublishArtwork,
  recentColors,
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
}: ArtistPadPanelProps) {
  const [activeSubTab, setActiveSubTab] = useState<ArtistPadSubTab>('draw');
  const [aiStyle, setAiStyle] = useState<string>('none');
  const [aiCustomStyle, setAiCustomStyle] = useState<string>('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBusyMode, setAiBusyMode] = useState<'enhance' | 'sketch' | null>(null);
  const [stylizingText, setStylizingText] = useState(false);
  const [stylizeTextError, setStylizeTextError] = useState<string | null>(null);
  const [includeCustomTextTint, setIncludeCustomTextTint] = useState(true);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [actionStatus, setActionStatus] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const tracingInputRef = useRef<HTMLInputElement>(null);

  const selectedText =
    padState.textItems.find((t) => t.id === padState.selectedTextId) ?? null;

  const activeLayer =
    padState.layers.find((l) => l.id === padState.activeLayerId) ??
    padState.layers[0] ??
    null;

  // --- Multi-Layer Manager Handlers ---
  const handleAddLayer = () => {
    if (padState.layers.length >= MAX_ARTIST_LAYERS) return;
    const newLayer = createNewLayerMeta(padState.layers);
    const activeIdx = padState.layers.findIndex((l) => l.id === padState.activeLayerId);
    const insertAt = activeIdx >= 0 ? activeIdx + 1 : padState.layers.length;
    const nextLayers = [
      ...padState.layers.slice(0, insertAt),
      newLayer,
      ...padState.layers.slice(insertAt),
    ];
    onUpdatePadState({ layers: nextLayers, activeLayerId: newLayer.id });
    onCommitLayerSnapshot(nextLayers, newLayer.id);
  };

  const handleDuplicateLayer = (sourceId: string) => {
    if (padState.layers.length >= MAX_ARTIST_LAYERS) return;
    const srcIdx = padState.layers.findIndex((l) => l.id === sourceId);
    if (srcIdx < 0) return;
    const src = padState.layers[srcIdx];
    const dup: ArtistLayerMeta = {
      ...createNewLayerMeta(padState.layers, `${src.name} Copy`.slice(0, 32)),
      visible: src.visible,
      opacity: src.opacity,
      blendMode: src.blendMode,
      alphaLock: src.alphaLock,
    };
    onDuplicateLayerPixels(sourceId, dup.id);
    const nextLayers = [
      ...padState.layers.slice(0, srcIdx + 1),
      dup,
      ...padState.layers.slice(srcIdx + 1),
    ];
    onUpdatePadState({ layers: nextLayers, activeLayerId: dup.id });
    onCommitLayerSnapshot(nextLayers, dup.id);
  };

  const handleDeleteLayer = (layerId: string) => {
    if (padState.layers.length <= 1) return;
    const idx = padState.layers.findIndex((l) => l.id === layerId);
    if (idx < 0) return;
    onDeleteLayerPixels(layerId);
    const nextLayers = padState.layers.filter((l) => l.id !== layerId);
    const nextActive =
      nextLayers[Math.max(0, idx - 1)]?.id ?? nextLayers[0]?.id ?? '';
    onUpdatePadState({ layers: nextLayers, activeLayerId: nextActive });
    onCommitLayerSnapshot(nextLayers, nextActive);
  };

  const handleMergeDown = (topId: string) => {
    const idx = padState.layers.findIndex((l) => l.id === topId);
    if (idx <= 0) return;
    const topLayer = padState.layers[idx];
    const bottomLayer = padState.layers[idx - 1];
    onMergeLayerDownPixels(
      topLayer.id,
      bottomLayer.id,
      topLayer.opacity,
      topLayer.blendMode
    );
    const nextLayers = padState.layers.filter((l) => l.id !== topId);
    onUpdatePadState({ layers: nextLayers, activeLayerId: bottomLayer.id });
    onCommitLayerSnapshot(nextLayers, bottomLayer.id);
  };

  const handleMoveLayer = (layerId: string, direction: 'up' | 'down') => {
    const idx = padState.layers.findIndex((l) => l.id === layerId);
    if (idx < 0) return;
    const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= padState.layers.length) return;
    const nextLayers = [...padState.layers];
    const [moved] = nextLayers.splice(idx, 1);
    nextLayers.splice(targetIdx, 0, moved);
    onUpdatePadState({ layers: nextLayers });
    onCommitLayerSnapshot(nextLayers, padState.activeLayerId);
  };

  const handleReorderLayers = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const fromIdx = padState.layers.findIndex((l) => l.id === fromId);
    const toIdx = padState.layers.findIndex((l) => l.id === toId);
    if (fromIdx < 0 || toIdx < 0) return;
    const nextLayers = [...padState.layers];
    const [moved] = nextLayers.splice(fromIdx, 1);
    nextLayers.splice(toIdx, 0, moved);
    onUpdatePadState({ layers: nextLayers });
    onCommitLayerSnapshot(nextLayers, padState.activeLayerId);
  };

  const handleUpdateLayer = (
    layerId: string,
    patch: Partial<ArtistLayerMeta>,
    commitHistory = false
  ) => {
    const nextLayers = padState.layers.map((l) =>
      l.id === layerId ? { ...l, ...patch } : l
    );
    onUpdatePadState({ layers: nextLayers });
    if (commitHistory) {
      onCommitLayerSnapshot(nextLayers, padState.activeLayerId);
    }
  };

  const handleAddText = () => {
    const id = `txt-${Date.now().toString(36)}`;
    const nextItem: ArtistTextItem = {
      id,
      text: 'Your Event Title',
      x: 50,
      y: 26,
      fontSize: 28,
      color: padState.canvasBg === '#0F1C2E' ? '#FBF4E8' : padState.color,
      fontFamily: '"Playfair Display", Georgia, serif',
      fontWeight: 600,
      textStyle: 'solid',
    };
    onUpdatePadState({
      textItems: [...padState.textItems, nextItem],
      selectedTextId: id,
    });
  };

  const handleStylizeSelectedText = async () => {
    if (!selectedText || !selectedText.text.trim()) return;
    setStylizingText(true);
    setStylizeTextError(null);
    try {
      let resolvedStyle = '';
      if (selectedText.textStyle === 'custom') {
        const customDesc = (selectedText.customStylePrompt ?? '').trim();
        if (!customDesc) {
          setStylizeTextError(
            "Describe your custom text style above (e.g., 'frosted winter ice letters' or 'ruby gemstone')."
          );
          setStylizingText(false);
          return;
        }
        resolvedStyle = includeCustomTextTint
          ? `${customDesc} with ${selectedText.color.toUpperCase()} color tint accents`
          : customDesc;
      } else {
        resolvedStyle =
          aiStyle === 'custom'
            ? aiCustomStyle.trim()
            : aiStyle === 'none'
              ? ARTIST_TEXT_STYLE_OPTIONS.find(
                  (o) => o.id === (selectedText.textStyle ?? 'solid')
                )?.label || 'Liquid Gold Foil & Fine Stationery Calligraphy'
              : aiStyle;
      }
      const stylizedUrl = await runAiStylizeText({
        text: selectedText.text,
        style: resolvedStyle,
        aspectRatio,
      });
      handleUpdateSelectedText({
        stylizedImageUrl: stylizedUrl,
        useStylizedGraphic: true,
      });
    } catch (err) {
      setStylizeTextError(
        err instanceof Error ? err.message : 'Could not stylize text. Please try again.'
      );
    } finally {
      setStylizingText(false);
    }
  };

  const handleUpdateSelectedText = (patch: Partial<ArtistTextItem>) => {
    if (!selectedText) return;
    onUpdatePadState({
      textItems: padState.textItems.map((t) =>
        t.id === selectedText.id ? { ...t, ...patch } : t
      ),
    });
  };

  const handleDeleteSelectedText = () => {
    if (!selectedText) return;
    onUpdatePadState({
      textItems: padState.textItems.filter((t) => t.id !== selectedText.id),
      selectedTextId: null,
    });
  };

  const handleTracingFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdatePadState({ tracingImageUrl: reader.result, tracingOpacity: 35 });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAiArtist = async (mode: 'enhance' | 'sketch') => {
    setAiError(null);
    setAiMessage(null);

    const activeStyle =
      aiStyle === 'custom'
        ? aiCustomStyle.trim()
        : aiStyle === 'none'
          ? ''
          : aiStyle;
    const subject = aiPrompt.trim();

    if (aiStyle === 'custom' && !activeStyle && !subject) {
      setAiError('Please describe your custom art style or enter a prompt.');
      return;
    }

    const combinedPrompt =
      activeStyle && subject
        ? `${activeStyle} — ${subject}`
        : activeStyle || subject;

    if (!combinedPrompt) {
      setAiError(
        mode === 'enhance'
          ? 'Pick an Artistic Style above or enter a style/subject prompt to enhance your drawing.'
          : 'Enter a subject (and optional Artistic Style) to generate line art to color.'
      );
      return;
    }

    setAiBusyMode(mode);
    try {
      const drawingDataUrl =
        mode === 'enhance' ? onGetDrawingLayerDataUrl() : undefined;
      const resultUrl = await runAiArtistAssistant({
        mode,
        prompt: combinedPrompt,
        aspectRatio,
        drawingDataUrl,
        knockoutWhiteBg: mode === 'enhance',
      });
      await onDrawImageOntoLayer(resultUrl, true);
      setAiMessage(
        mode === 'enhance'
          ? `Enhanced your drawing layer${activeStyle ? ` in ${activeStyle}` : ''} while keeping typed text crisp on top!`
          : `Generated clean line art${activeStyle ? ` (${activeStyle})` : ''} onto the drawing layer—ready to paint & color!`
      );
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'AI Artist Assistant failed. Please try again.'
      );
    } finally {
      setAiBusyMode(null);
    }
  };

  const runAction = async (label: string, fn: () => Promise<void>) => {
    setActionBusy(true);
    setActionStatus(null);
    try {
      await fn();
      setActionStatus(label);
    } catch (err) {
      setActionStatus(
        err instanceof Error ? err.message : 'Action failed. Please try again.'
      );
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <section
      aria-label="AI Artist Pad"
      className={`${standalone ? '' : 'mt-4 '}overflow-hidden rounded-[24px] border border-[var(--iqc-gold-border)]/70 bg-[var(--iqc-surface)] shadow-[var(--iqc-shadow-panel)]`}
    >
      {/* Header: Standalone Workspace Bar OR Accordion Toggle */}
      {standalone ? (
        <div className="flex min-h-[64px] flex-wrap items-center justify-between gap-3 border-b border-[var(--iqc-divider)] bg-[var(--iqc-gold-bg)]/40 px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-xs">
              <Palette className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-iqc-display text-[20px] font-semibold leading-tight text-[var(--iqc-text)]">
                  AI Artist Pad
                </h1>
                <span className="rounded-full border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--iqc-accent-text)]">
                  Standalone Studio
                </span>
              </div>
              <p className="truncate text-[12px] text-[var(--iqc-text-muted)]">
                Draw with mouse, touch, or Apple Pencil — protect text &amp; export directly
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleOpen}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 text-[12.5px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)]"
          >
            <ArrowLeft className="h-4 w-4 text-[var(--iqc-accent-text)]" />
            Back to Studio
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={isOpen}
          className={`flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors sm:px-5 ${
            isOpen
              ? 'border-b border-[var(--iqc-divider)] bg-[var(--iqc-gold-bg)]/40'
              : 'hover:bg-[var(--iqc-surface-elevated)]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-xs">
              <Palette className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-iqc-display text-[18px] font-semibold text-[var(--iqc-text)]">
                  AI Artist Pad
                </span>
                <span className="rounded-full border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--iqc-accent-text)]">
                  {isOpen ? 'Active' : 'Draw & Letter'}
                </span>
              </div>
              <p className="truncate text-[12px] text-[var(--iqc-text-muted)]">
                {isOpen
                  ? 'Live preview is in Artist Pad mode — draw with mouse, touch, or Apple Pencil'
                  : 'Open interactive drawing, calligraphy, AI sketch & lettering studio'}
              </p>
            </div>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--iqc-border)] text-[var(--iqc-accent-text)]">
            {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </span>
        </button>
      )}

      {(standalone || isOpen) && (
        <div>
          {/* Clean 6-Tab Studio Sub-Navigation (Draw | Layers | Guides | FX | Text | AI & Trace) */}
          <ArtistPadSubTabs
            activeTab={activeSubTab}
            onChangeTab={setActiveSubTab}
            layerCount={padState.layers.length}
            textCount={padState.textItems.length}
            hasActiveGuides={
              padState.symmetryMode !== 'off' ||
              padState.showGrid ||
              padState.showSafeMargin
            }
            hasActiveFx={Boolean(
              hasActiveLayerFx(activeLayer?.fx) || padState.liveColorPreview
            )}
          />

          <div className="space-y-4 p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-5">
            {/* SUB-TAB 1: DRAW */}
            {activeSubTab === 'draw' && (
              <div
                role="tabpanel"
                id="artist-subpanel-draw"
                aria-labelledby="artist-subtab-draw"
                className="space-y-4"
              >
                {/* Active Layer & Symmetry Quick Indicator Row */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeLayer && (
                    <button
                      type="button"
                      onClick={() => setActiveSubTab('layers')}
                      className="flex min-h-[40px] flex-1 items-center justify-between gap-2 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/65 px-3 py-1.5 text-[12px] transition-colors hover:border-[var(--iqc-accent)]"
                    >
                      <span className="truncate font-medium text-[var(--iqc-text-muted)]">
                        Layer:{' '}
                        <strong className="font-semibold text-[var(--iqc-text)]">
                          {activeLayer.name}
                        </strong>
                        {!activeLayer.visible && (
                          <span className="ml-1.5 text-[var(--iqc-oxblood-text)]">(Hidden)</span>
                        )}
                      </span>
                      <span className="shrink-0 text-[11px] font-semibold text-[var(--iqc-accent-text)]">
                        {activeLayer.alphaLock ? '🔒 Alpha • ' : ''}
                        {padState.layers.length}L →
                      </span>
                    </button>
                  )}

                  {padState.symmetryMode !== 'off' && (
                    <button
                      type="button"
                      onClick={() => setActiveSubTab('guides')}
                      className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2.5 text-[11.5px] font-semibold text-[var(--iqc-accent-text)] transition-colors hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]"
                    >
                      Symmetry:{' '}
                      {padState.symmetryMode === 'radial'
                        ? `Radial ${padState.radialSpokes}`
                        : padState.symmetryMode}
                    </button>
                  )}
                </div>

                {/* Quick Canvas Actions: Undo, Redo, Clear + Paper Background */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                aria-label="Undo drawing stroke"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] disabled:opacity-40"
              >
                <Undo2 className="h-4 w-4" />
                Undo
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                aria-label="Redo drawing stroke"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] disabled:opacity-40"
              >
                <Redo2 className="h-4 w-4" />
                Redo
              </button>
              <button
                type="button"
                onClick={onClearCanvas}
                aria-label="Clear artist pad canvas"
                className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-oxblood-text)] transition-opacity hover:opacity-90"
              >
                <Trash2 className="h-4 w-4" />
                Clear
              </button>
            </div>

            <div className="flex items-center gap-1">
              {PAPER_BG_OPTIONS.map((bg) => {
                const active = padState.canvasBg === bg.id;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => onUpdatePadState({ canvasBg: bg.id })}
                    className={`min-h-[44px] rounded-[10px] border px-2.5 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                        : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                    }`}
                  >
                    {bg.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Brushes & Pens (44px touch targets) */}
          <div className="space-y-2">
            <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--iqc-accent-text)]">
              Brushes &amp; Pens
            </span>
            <div
              role="radiogroup"
              aria-label="Artist Pad brushes"
              className="grid grid-cols-4 gap-1.5"
            >
              {BRUSH_TOOLS.map((t) => {
                const Icon = t.icon;
                const active = padState.tool === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onUpdatePadState({ tool: t.id })}
                    className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-[10px] border px-1.5 py-1.5 text-[11px] font-semibold transition-all active:scale-95 ${
                      active
                        ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                        : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Utilities, Selection & Basic Shapes (44px touch targets) */}
          <div className="space-y-2">
            <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--iqc-text-muted)]">
              Select, Utilities &amp; Shapes
            </span>
            <div
              role="radiogroup"
              aria-label="Artist Pad utilities and shapes"
              className="grid grid-cols-3 gap-1.5 sm:grid-cols-5"
            >
              {UTILITY_TOOLS.map((t) => {
                const Icon = t.icon;
                const active = padState.tool === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onUpdatePadState({ tool: t.id })}
                    className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-[10px] border px-1 py-1.5 text-[10.5px] font-semibold transition-all active:scale-95 ${
                      active
                        ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                        : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Brush Size & Opacity TouchSliders */}
          <div className="space-y-2.5">
            <TouchSlider
              id="artist-brush-size"
              label="Brush Size"
              value={padState.brushSize}
              min={1}
              max={60}
              step={1}
              buttonStep={3}
              valueLabel={`${padState.brushSize}px`}
              onChange={(v) => onUpdatePadState({ brushSize: v })}
            />
            <TouchSlider
              id="artist-brush-opacity"
              label="Opacity"
              value={padState.opacity}
              min={10}
              max={100}
              step={2}
              buttonStep={10}
              valueLabel={`${padState.opacity}%`}
              onChange={(v) => onUpdatePadState({ opacity: v })}
            />
            <TouchSlider
              id="artist-stroke-stabilizer"
              label="Stabilizer (StreamLine)"
              value={padState.stabilizer}
              min={0}
              max={100}
              step={5}
              buttonStep={10}
              valueLabel={`${padState.stabilizer}%`}
              onChange={(v) => onUpdatePadState({ stabilizer: v })}
            />

            {/* Pressure / Speed Taper Toggle */}
            <button
              type="button"
              role="switch"
              aria-checked={padState.pressureTaper}
              aria-label="Toggle Pressure and Speed Taper"
              onClick={() =>
                onUpdatePadState({ pressureTaper: !padState.pressureTaper })
              }
              className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[10px] border px-3 text-[12px] font-semibold transition-colors ${
                padState.pressureTaper
                  ? 'border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)]/55 text-[var(--iqc-text)]'
                  : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Brush className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                Pressure / Speed Taper
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                  padState.pressureTaper
                    ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)]'
                }`}
              >
                {padState.pressureTaper ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {/* Synced Studio Color Picker (shared Quick swatches & Recent colors) */}
          <SpectrumColorPicker
            compact
            value={padState.color}
            onChange={(hex) => onUpdatePadState({ color: hex })}
            recentColors={recentColors}
            onRecordRecent={onRecordRecentColor}
            onRemoveRecent={onRemoveRecentColor}
            onClearRecent={onClearRecentColors}
            label="Brush & Shape Color"
          />
              </div>
            )}

            {/* SUB-TAB 2: LAYERS */}
            {activeSubTab === 'layers' && (
              <div
                role="tabpanel"
                id="artist-subpanel-layers"
                aria-labelledby="artist-subtab-layers"
              >
                <LayerManagerPanel
                  layers={padState.layers}
                  activeLayerId={padState.activeLayerId}
                  thumbnails={layerThumbnails}
                  onSelectLayer={(id) => onUpdatePadState({ activeLayerId: id })}
                  onAddLayer={handleAddLayer}
                  onDuplicateLayer={handleDuplicateLayer}
                  onDeleteLayer={handleDeleteLayer}
                  onClearLayer={onClearLayerPixels}
                  onMergeDown={handleMergeDown}
                  onMoveLayer={handleMoveLayer}
                  onReorderLayers={handleReorderLayers}
                  onUpdateLayer={handleUpdateLayer}
                />
              </div>
            )}

            {/* SUB-TAB 3: GUIDES & SYMMETRY */}
            {activeSubTab === 'guides' && (
              <div
                role="tabpanel"
                id="artist-subpanel-guides"
                aria-labelledby="artist-subtab-guides"
              >
                <ArtistGuidesPanel
                  symmetryMode={padState.symmetryMode}
                  radialSpokes={padState.radialSpokes}
                  showSymmetryLines={padState.showSymmetryLines}
                  showGrid={padState.showGrid}
                  gridSize={padState.gridSize}
                  showSafeMargin={padState.showSafeMargin}
                  onChangeSymmetryMode={(mode) =>
                    onUpdatePadState({ symmetryMode: mode })
                  }
                  onChangeRadialSpokes={(spokes) =>
                    onUpdatePadState({ radialSpokes: spokes })
                  }
                  onToggleSymmetryLines={() =>
                    onUpdatePadState({
                      showSymmetryLines: !padState.showSymmetryLines,
                    })
                  }
                  onToggleGrid={() =>
                    onUpdatePadState({ showGrid: !padState.showGrid })
                  }
                  onChangeGridSize={(size) =>
                    onUpdatePadState({ gridSize: size })
                  }
                  onToggleSafeMargin={() =>
                    onUpdatePadState({
                      showSafeMargin: !padState.showSafeMargin,
                    })
                  }
                />
              </div>
            )}

            {/* SUB-TAB 4: FX & COLOR ADJUSTMENTS */}
            {activeSubTab === 'fx' && (
              <div
                role="tabpanel"
                id="artist-subpanel-fx"
                aria-labelledby="artist-subtab-fx"
              >
                <ArtistFxPanel
                  activeLayer={activeLayer}
                  liveColorPreview={padState.liveColorPreview ?? null}
                  activePickerColor={padState.color}
                  onChangeColorPreview={(adj) =>
                    onUpdatePadState({
                      liveColorPreview:
                        adj && activeLayer
                          ? { layerId: activeLayer.id, adjustment: adj }
                          : null,
                    })
                  }
                  onApplyColorAdjustment={onApplyColorAdjustment}
                  onUpdateLayerFx={(layerId, nextFx, commitHistory) =>
                    handleUpdateLayer(layerId, { fx: nextFx }, commitHistory)
                  }
                />
              </div>
            )}

            {/* SUB-TAB 3: TEXT */}
            {activeSubTab === 'text' && (
              <div
                role="tabpanel"
                id="artist-subpanel-text"
                aria-labelledby="artist-subtab-text"
                className="space-y-3"
              >
          {/* Separate Crisp Text Layer (Protected from AI Drawing Enhancement) */}
          <div className="space-y-2.5 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--iqc-text)]">
                <Type className="h-4 w-4 text-[var(--iqc-accent-text)]" />
                Separate Text Layer ({padState.textItems.length})
              </span>
              <button
                type="button"
                onClick={handleAddText}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-accent-text)] transition-colors hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]"
              >
                + Add Typed Text
              </button>
            </div>
            <p className="text-[11px] text-[var(--iqc-text-muted)]">
              Typed text lives on its own layer above drawings so AI Enhance never warps your letters. Drag text directly on the pad.
            </p>

            {selectedText && (
              <div className="space-y-2.5 border-t border-[var(--iqc-divider)] pt-2.5">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={selectedText.text}
                    onChange={(e) => handleUpdateSelectedText({ text: e.target.value })}
                    aria-label="Selected Artist Pad text"
                    className="min-h-[44px] min-w-0 flex-1 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 text-[13px] text-[var(--iqc-text)]"
                  />
                  <button
                    type="button"
                    onClick={handleDeleteSelectedText}
                    aria-label="Delete selected Artist Pad text"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] text-[var(--iqc-oxblood-text)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Artistic Text Style Selector + Swatch Preview Bar */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="artist-text-artistic-style"
                    className="block text-[12px] font-medium text-[var(--iqc-text-muted)]"
                  >
                    Artistic Text Style
                  </label>
                  <select
                    id="artist-text-artistic-style"
                    value={selectedText.textStyle ?? 'solid'}
                    onChange={(e) => {
                      setStylizeTextError(null);
                      handleUpdateSelectedText({
                        textStyle: e.target.value as ArtistTextStyleId,
                        useStylizedGraphic: false,
                      });
                    }}
                    className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[12.5px] font-medium text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
                  >
                    {ARTIST_TEXT_STYLE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                    <option value="custom">Custom Style...</option>
                  </select>

                  {selectedText.textStyle === 'custom' && (
                    <div className="space-y-2 pt-1">
                      <input
                        type="text"
                        value={selectedText.customStylePrompt ?? ''}
                        onChange={(e) => {
                          if (stylizeTextError) setStylizeTextError(null);
                          handleUpdateSelectedText({
                            customStylePrompt: e.target.value,
                          });
                        }}
                        placeholder="Describe your custom text style (e.g., 'frosted winter ice letters', 'ruby gemstone', 'retro chrome 80s')..."
                        aria-label="Custom artistic text style"
                        className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)] px-3 py-2 text-[12.5px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)]"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex cursor-pointer items-center gap-2 text-[11.5px] text-[var(--iqc-text-muted)]">
                          <input
                            type="checkbox"
                            checked={includeCustomTextTint}
                            onChange={(e) => setIncludeCustomTextTint(e.target.checked)}
                            className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                          />
                          <span>Pair Gradient / Texture Tint ({selectedText.color.toUpperCase()})</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => handleUpdateSelectedText({ color: padState.color })}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[11px] font-semibold text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
                        >
                          <span
                            className="h-3 w-3 rounded-full border border-white/40"
                            style={{ backgroundColor: padState.color }}
                          />
                          Sync Tint
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-5 gap-1 pt-0.5 sm:grid-cols-10">
                    {ARTIST_TEXT_STYLE_OPTIONS.map((opt) => {
                      const active =
                        (selectedText.textStyle ?? 'solid') === opt.id &&
                        !selectedText.useStylizedGraphic;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          title={opt.label}
                          aria-label={`Apply ${opt.label} text style`}
                          onClick={() => {
                            setStylizeTextError(null);
                            handleUpdateSelectedText({
                              textStyle: opt.id,
                              useStylizedGraphic: false,
                            });
                          }}
                          className={`flex h-11 w-full items-center justify-center rounded-full transition-transform hover:scale-110 active:scale-95 ${
                            active
                              ? 'ring-2 ring-[var(--iqc-accent)] ring-offset-1 ring-offset-[var(--iqc-surface)]'
                              : ''
                          }`}
                        >
                          <span
                            className="h-6.5 w-6.5 rounded-full border border-white/30 shadow-xs"
                            style={{ background: opt.swatchBg }}
                          />
                        </button>
                      );
                    })}

                    {/* + Custom Style Circular Swatch Button (44px mobile touch target) */}
                    <button
                      type="button"
                      title="Custom Style..."
                      aria-label="Custom artistic text style"
                      onClick={() => {
                        setStylizeTextError(null);
                        handleUpdateSelectedText({
                          textStyle: 'custom',
                          useStylizedGraphic: false,
                        });
                      }}
                      className={`flex h-11 w-full items-center justify-center rounded-full transition-transform hover:scale-110 active:scale-95 ${
                        selectedText.textStyle === 'custom' &&
                        !selectedText.useStylizedGraphic
                          ? 'ring-2 ring-[var(--iqc-accent)] ring-offset-1 ring-offset-[var(--iqc-surface)]'
                          : ''
                      }`}
                    >
                      <span className="flex h-6.5 w-6.5 items-center justify-center rounded-full border border-dashed border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)] shadow-xs">
                        <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                      </span>
                    </button>
                  </div>
                </div>

                {/* Optional AI Stylize Text Button + Toggleable Typed Text / AI Art */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={stylizingText || !selectedText.text.trim()}
                    onClick={() => void handleStylizeSelectedText()}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-accent-text)] transition-colors hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)] disabled:opacity-55"
                  >
                    {stylizingText ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {stylizingText ? 'Stylizing Lettering...' : '✨ AI Stylize Text'}
                  </button>

                  {selectedText.stylizedImageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSelectedText({
                          useStylizedGraphic: !selectedText.useStylizedGraphic,
                        })
                      }
                      className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 text-[11.5px] font-semibold text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
                    >
                      {selectedText.useStylizedGraphic
                        ? 'Switch to Typed Text'
                        : 'Show AI Art'}
                    </button>
                  )}
                </div>

                {stylizeTextError && (
                  <p role="alert" className="text-[11.5px] font-medium text-[var(--iqc-oxblood-text)]">
                    {stylizeTextError}
                  </p>
                )}

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <select
                    value={selectedText.fontFamily}
                    onChange={(e) =>
                      handleUpdateSelectedText({ fontFamily: e.target.value })
                    }
                    aria-label="Text layer font family"
                    className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[12px] text-[var(--iqc-text)]"
                  >
                    {TEXT_FONT_OPTIONS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => handleUpdateSelectedText({ color: padState.color })}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 text-[12px] font-semibold text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-white/30"
                      style={{ backgroundColor: padState.color }}
                    />
                    Apply Active Color
                  </button>
                </div>

                <TouchSlider
                  id="artist-text-size"
                  label="Text Size"
                  value={selectedText.fontSize}
                  min={14}
                  max={64}
                  step={2}
                  valueLabel={`${selectedText.fontSize}px`}
                  onChange={(v) => handleUpdateSelectedText({ fontSize: v })}
                />

                <TouchSlider
                  id="artist-text-boldness"
                  label="Text Boldness"
                  value={selectedText.fontWeight}
                  min={300}
                  max={900}
                  step={100}
                  valueLabel={`${selectedText.fontWeight}`}
                  onChange={(v) => handleUpdateSelectedText({ fontWeight: v })}
                />
              </div>
            )}
          </div>
              </div>
            )}

            {/* SUB-TAB 4: AI & TRACE */}
            {activeSubTab === 'ai' && (
              <div
                role="tabpanel"
                id="artist-subpanel-ai"
                aria-labelledby="artist-subtab-ai"
                className="space-y-4"
              >
          {/* AI Artist Assistant Bar (2 Smart Modes) */}
          <div className="space-y-2.5 rounded-[14px] border border-[var(--iqc-gold-border)]/65 bg-[var(--iqc-gold-bg)]/25 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--iqc-accent-text)]">
                <Wand2 className="h-4 w-4" />
                AI Artist Assistant
              </span>
              <span className="text-[10.5px] text-[var(--iqc-text-muted)]">
                Protects typed text layer
              </span>
            </div>

            {/* Artistic Style Dropdown Menu (44px mobile-friendly touch target) */}
            <div className="space-y-2">
              <div>
                <label
                  htmlFor="artist-ai-style-select"
                  className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
                >
                  Artistic Style
                </label>
                <select
                  id="artist-ai-style-select"
                  value={aiStyle}
                  onChange={(e) => {
                    setAiStyle(e.target.value);
                    if (aiError) setAiError(null);
                  }}
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] font-medium text-[var(--iqc-text)] transition-[border-color] duration-150 hover:border-[var(--iqc-accent)]"
                >
                  {ARTISTIC_STYLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {aiStyle === 'custom' && (
                <input
                  type="text"
                  value={aiCustomStyle}
                  onChange={(e) => {
                    setAiCustomStyle(e.target.value);
                    if (aiError) setAiError(null);
                  }}
                  placeholder="Describe your custom art style (e.g., 'neon cyberpunk ink' or 'impasto oil painting')..."
                  aria-label="Custom artistic style"
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] transition-all duration-150"
                />
              )}
            </div>

            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => {
                setAiPrompt(e.target.value);
                if (aiError) setAiError(null);
              }}
              placeholder='e.g. "watercolor floral illustration" or "metallic gold line art"'
              aria-label="AI Artist Assistant style or sketch prompt"
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)]"
            />

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={aiBusyMode !== null}
                onClick={() => void handleAiArtist('enhance')}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] bg-[var(--iqc-accent)] px-3 py-2 text-[12px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-60"
              >
                {aiBusyMode === 'enhance' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                AI Enhance Drawing (Protect Text)
              </button>

              <button
                type="button"
                disabled={aiBusyMode !== null}
                onClick={() => void handleAiArtist('sketch')}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)] px-3 py-2 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)] disabled:opacity-60"
              >
                {aiBusyMode === 'sketch' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <PenTool className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                )}
                AI Generate Sketch / Line Art
              </button>
            </div>

            {aiError && (
              <p role="alert" className="text-[12px] font-medium text-[var(--iqc-oxblood-text)]">
                {aiError}
              </p>
            )}
            {aiMessage && (
              <p className="text-[12px] font-medium text-[var(--iqc-teal-text)]">
                {aiMessage}
              </p>
            )}
          </div>

          {/* Upload Tracing / Reference Image Guide */}
          <div className="space-y-2.5 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--iqc-text)]">
                <ImagePlus className="h-4 w-4 text-[var(--iqc-accent-text)]" />
                Tracing / Reference Guide
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => tracingInputRef.current?.click()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 text-[12px] font-semibold text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
                >
                  <Upload className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                  {padState.tracingImageUrl ? 'Replace Guide' : 'Upload Tracing Image'}
                </button>
                {padState.tracingImageUrl && (
                  <button
                    type="button"
                    onClick={() => onUpdatePadState({ tracingImageUrl: null })}
                    aria-label="Remove tracing guide"
                    className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] text-[var(--iqc-oxblood-text)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <input
                ref={tracingInputRef}
                type="file"
                accept="image/*"
                onChange={handleTracingFileChange}
                className="sr-only"
                aria-label="Upload tracing or reference image"
              />
            </div>

            {padState.tracingImageUrl && (
              <TouchSlider
                id="artist-tracing-opacity"
                label="Tracing Guide Opacity"
                value={padState.tracingOpacity}
                min={5}
                max={85}
                step={5}
                valueLabel={`${padState.tracingOpacity}%`}
                onChange={(v) => onUpdatePadState({ tracingOpacity: v })}
              />
            )}
          </div>
              </div>
            )}

          {/* Apply to Studio, Save Draft Locally & Admin Publish */}
          <div className="space-y-2.5 border-t border-[var(--iqc-divider)] pt-3.5">
            <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--iqc-accent-text)]">
              Apply, Save &amp; Publish
            </span>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={actionBusy}
                onClick={() =>
                  void runAction('Applied artwork as your E-Vite Card Background!', onUseAsCardBackground)
                }
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] bg-[var(--iqc-accent)] px-3 text-[12.5px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                Use as Card Background
              </button>

              <button
                type="button"
                disabled={actionBusy}
                onClick={() =>
                  void runAction(
                    'Saved as Transparent Element & placed on your invite!',
                    onSaveAsTransparentElement
                  )
                }
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3 text-[12.5px] font-semibold text-[var(--iqc-text)] transition-colors hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)] disabled:opacity-60"
              >
                <Wand2 className="h-4 w-4 text-[var(--iqc-accent-text)]" />
                Save as Transparent Sticker/Element
              </button>

              <button
                type="button"
                disabled={actionBusy}
                onClick={() =>
                  void runAction('Saved Artist Pad draft locally!', onSaveDraftLocally)
                }
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12.5px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] disabled:opacity-60"
              >
                <Bookmark className="h-4 w-4 text-[var(--iqc-accent-text)]" />
                Save Draft Locally
              </button>

              {isAdminSignedIn && onAdminPublishArtwork && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() =>
                      void runAction('Published artwork to Supabase Templates!', () =>
                        onAdminPublishArtwork('template')
                      )
                    }
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-[10px] border border-[var(--iqc-teal-border)] bg-[var(--iqc-teal-bg)] px-2 text-[11.5px] font-semibold text-[var(--iqc-teal-text)]"
                  >
                    <CloudUpload className="h-3.5 w-3.5" />
                    Publish Template
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() =>
                      void runAction('Published artwork to Supabase Elements!', () =>
                        onAdminPublishArtwork('element')
                      )
                    }
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-[10px] border border-[var(--iqc-teal-border)] bg-[var(--iqc-teal-bg)] px-2 text-[11.5px] font-semibold text-[var(--iqc-teal-text)]"
                  >
                    <CloudUpload className="h-3.5 w-3.5" />
                    Publish Element
                  </button>
                </div>
              )}
            </div>

            {actionStatus && (
              <p className="text-[12px] font-medium text-[var(--iqc-teal-text)]">
                {actionStatus}
              </p>
            )}

            {/* Saved Local Artist Drafts */}
            {savedDrafts.length > 0 && (
              <div className="pt-1">
                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--iqc-text-muted)]">
                  Saved Artist Drafts ({savedDrafts.length})
                </span>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {savedDrafts.map((d) => (
                    <div
                      key={d.id}
                      className="group relative overflow-hidden rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-1"
                    >
                      <button
                        type="button"
                        onClick={() => onLoadDraft(d)}
                        title={`Load ${d.name}`}
                        className="flex w-full flex-col items-center gap-1"
                      >
                        <img
                          src={d.dataUrl}
                          alt={d.name}
                          className="h-14 w-full rounded-[6px] object-contain"
                        />
                        <span className="w-full truncate text-[10px] font-medium text-[var(--iqc-text-muted)]">
                          {d.name}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete draft ${d.name}`}
                        onClick={() => onDeleteDraft(d.id)}
                        className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--iqc-navy)]/85 text-[var(--iqc-cream)] hover:bg-[var(--iqc-oxblood)]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          </div>
        </div>
      )}
    </section>
  );
}
