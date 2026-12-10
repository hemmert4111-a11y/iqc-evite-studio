export type ArtistToolId =
  | 'pencil'
  | 'ink'
  | 'calligraphy'
  | 'watercolor'
  | 'marker'
  | 'airbrush'
  | 'glitter'
  | 'smudge'
  | 'stamp'
  | 'eraser'
  | 'bucket'
  | 'eyedropper'
  | 'select-box'
  | 'select-lasso'
  | 'line'
  | 'circle'
  | 'rectangle'
  | 'star';

export interface ArtistStampConfig {
  /** Built-in stamp ID (e.g. 'leaf', 'rosebud') OR 'custom' when using an image/sticker stamp */
  activeStampId: string;
  size: number; // 18 - 180
  spacing: number; // 20 - 200 (% of stamp size)
  randomRotation: boolean;
  sizeJitter: boolean;
  tintWithColor: boolean;
  customImageUrl?: string | null;
  customLabel?: string | null;
}

export type ArtistSymmetryMode =
  | 'off'
  | 'vertical'
  | 'horizontal'
  | 'quadrant'
  | 'radial';

export type ArtistRadialSpokes = 6 | 8 | 12;

export type ArtistGridSize = 'small' | 'medium' | 'large';

export type ArtistCanvasBg = '#FFFDF8' | '#FFFFFF' | '#0F1C2E' | 'transparent';

export type ArtistBlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'soft-light';

export type ArtistPadSubTab = 'draw' | 'layers' | 'guides' | 'fx' | 'text' | 'ai';

export interface ArtistLayerFx {
  stickerOutline: {
    enabled: boolean;
    thickness: number; // 2 - 44
    color: string;
  };
  dropShadow: {
    enabled: boolean;
    blur: number; // 0 - 40
    opacity: number; // 0 - 100
    distance: number; // 0 - 40
    color: string;
  };
  outerGlow: {
    enabled: boolean;
    size: number; // 2 - 48
    intensity: number; // 10 - 100
    color: string;
  };
}

export interface ArtistColorAdjustment {
  hue: number; // -180 to 180
  saturation: number; // -100 to 100
  brightness: number; // -100 to 100
}

export interface ArtistLayerMeta {
  id: string;
  name: string;
  visible: boolean;
  opacity: number; // 0 - 100
  blendMode: ArtistBlendMode;
  alphaLock: boolean;
  fx?: ArtistLayerFx;
}

export type ArtistTextStyleId =
  | 'solid'
  | 'gold-foil'
  | 'rose-gold'
  | 'chrome-silver'
  | 'watercolor-wash'
  | 'neon-glow'
  | 'embossed-3d'
  | 'comic-pop'
  | 'glitter-stardust'
  | 'custom';

export interface ArtistTextItem {
  id: string;
  text: string;
  /** Percentage from left edge (0 - 100) */
  x: number;
  /** Percentage from top edge (0 - 100) */
  y: number;
  fontSize: number;
  color: string;
  fontFamily: string;
  fontWeight: number;
  /** Rich artistic text finish */
  textStyle?: ArtistTextStyleId;
  /** User-described custom artistic text style (when textStyle === 'custom') */
  customStylePrompt?: string;
  /** Optional AI-rendered transparent PNG lettering graphic */
  stylizedImageUrl?: string | null;
  /** Toggle between AI-stylized graphic and editable typed text */
  useStylizedGraphic?: boolean;
}

export interface ArtistPadState {
  tool: ArtistToolId;
  color: string;
  brushSize: number;
  opacity: number;
  canvasBg: ArtistCanvasBg;
  tracingImageUrl: string | null;
  tracingOpacity: number;
  textItems: ArtistTextItem[];
  selectedTextId: string | null;
  /** Ordered bottom-to-top: layers[0] is the bottom layer, layers[layers.length - 1] is the top layer */
  layers: ArtistLayerMeta[];
  activeLayerId: string;
  /** Stroke stabilizer / StreamLine smoothing (0 - 100) */
  stabilizer: number;
  /** Enable stylus pressure or mouse/touch speed-based stroke taper */
  pressureTaper: boolean;
  /** Live symmetry drawing mode */
  symmetryMode: ArtistSymmetryMode;
  /** Number of rotational spokes when symmetryMode === 'radial' */
  radialSpokes: ArtistRadialSpokes;
  /** Non-exporting visual guide overlays */
  showSymmetryLines: boolean;
  showGrid: boolean;
  gridSize: ArtistGridSize;
  showSafeMargin: boolean;
  /** Transient live color adjustment preview on the active layer (before Apply/Reset) */
  liveColorPreview?: {
    layerId: string;
    adjustment: ArtistColorAdjustment;
  } | null;
  /** Phase 4: Custom Stamp Brush settings */
  stampConfig: ArtistStampConfig;
}

export interface SavedDraftLayerRecord extends ArtistLayerMeta {
  pixelDataUrl: string;
}

export interface SavedArtistDraft {
  id: string;
  name: string;
  /** Flattened preview thumbnail / legacy single-layer image */
  dataUrl: string;
  savedAt: string;
  /** Phase 4 multi-layer project fields (optional for backward compatibility with older drafts) */
  version?: 2;
  canvasBg?: ArtistCanvasBg;
  layers?: SavedDraftLayerRecord[];
  activeLayerId?: string;
  textItems?: ArtistTextItem[];
}

export interface ArtistPadCanvasHandle {
  undo: () => void;
  redo: () => void;
  clearCanvas: () => void;
  /** Clears only the specified layer (or active layer if omitted) */
  clearLayer: (layerId?: string) => void;
  /** Copies pixel data from sourceId into newId */
  duplicateLayer: (sourceId: string, newId: string) => void;
  /** Removes pixel buffer for a deleted layer */
  deleteLayer: (layerId: string) => void;
  /** Composites topLayerId down into bottomLayerId and removes topLayerId */
  mergeLayerDown: (
    topLayerId: string,
    bottomLayerId: string,
    topOpacity: number,
    topBlendMode: ArtistBlendMode
  ) => void;
  /** Records a history snapshot after metadata changes (reorder/opacity/blend/visibility) */
  commitLayerStateSnapshot: (nextLayers: ArtistLayerMeta[], nextActiveId: string) => void;
  /** Permanently applies Hue/Saturation/Brightness to a layer and records 1 Undo step */
  applyColorAdjustment: (layerId: string, adjustment: ArtistColorAdjustment) => void;
  /** Returns trimmed transparent PNG of the active layer (for "Turn Current Layer into Stamp") */
  getActiveLayerStampDataUrl: () => string | null;
  /** Exports full multi-layer project snapshot (compressed layer PNGs + metadata) for Saved Drafts */
  exportMultiLayerDraftPayload: () => Promise<{
    previewDataUrl: string;
    layers: SavedDraftLayerRecord[];
    activeLayerId: string;
    canvasBg: ArtistCanvasBg;
    textItems: ArtistTextItem[];
  }>;
  /** Restores a v2 multi-layer draft OR legacy single-layer draft cleanly */
  restoreMultiLayerDraft: (draft: SavedArtistDraft) => Promise<void>;
  /** Returns ONLY the composited freehand drawing layers PNG (excluding text & watermark) for AI Enhance */
  getDrawingLayerDataUrl: () => string;
  /** Paints an image/dataURL onto the active drawing layer (or targetLayerId) and records an undo snapshot */
  drawImageOntoDrawingLayer: (
    dataUrl: string,
    clearFirst?: boolean,
    targetLayerId?: string
  ) => Promise<void>;
  /** Exports high-res composite PNG (optional bg + visible drawing layers + crisp text layer, NO watermark/tracing) */
  exportCompositePng: (includeBackground: boolean) => Promise<string>;
}

export const DEFAULT_LAYER_ID = 'layer-1';

export const DEFAULT_ARTIST_LAYERS: ArtistLayerMeta[] = [
  {
    id: DEFAULT_LAYER_ID,
    name: 'Layer 1',
    visible: true,
    opacity: 100,
    blendMode: 'source-over',
    alphaLock: false,
  },
];

export const DEFAULT_ARTIST_PAD_STATE: ArtistPadState = {
  tool: 'ink',
  color: '#0F1C2E',
  brushSize: 8,
  opacity: 100,
  canvasBg: '#FFFDF8',
  tracingImageUrl: null,
  tracingOpacity: 35,
  textItems: [],
  selectedTextId: null,
  layers: DEFAULT_ARTIST_LAYERS,
  activeLayerId: DEFAULT_LAYER_ID,
  stabilizer: 25,
  pressureTaper: true,
  symmetryMode: 'off',
  radialSpokes: 8,
  showSymmetryLines: true,
  showGrid: false,
  gridSize: 'medium',
  showSafeMargin: false,
  stampConfig: {
    activeStampId: 'leaf',
    size: 56,
    spacing: 85,
    randomRotation: true,
    sizeJitter: false,
    tintWithColor: true,
    customImageUrl: null,
    customLabel: null,
  },
};
