export type ArtistToolId =
  | 'pencil'
  | 'ink'
  | 'calligraphy'
  | 'airbrush'
  | 'marker'
  | 'eraser'
  | 'bucket'
  | 'eyedropper'
  | 'line'
  | 'circle'
  | 'rectangle'
  | 'star';

export type ArtistCanvasBg = '#FFFDF8' | '#FFFFFF' | '#0F1C2E' | 'transparent';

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
}

export interface SavedArtistDraft {
  id: string;
  name: string;
  dataUrl: string;
  savedAt: string;
}

export interface ArtistPadCanvasHandle {
  undo: () => void;
  redo: () => void;
  clearCanvas: () => void;
  /** Returns ONLY the freehand drawing layer PNG (excluding text & watermark) for AI Enhance */
  getDrawingLayerDataUrl: () => string;
  /** Paints an image/dataURL onto the drawing layer and records an undo snapshot */
  drawImageOntoDrawingLayer: (dataUrl: string, clearFirst?: boolean) => Promise<void>;
  /** Exports high-res composite PNG (optional bg + drawing layer + crisp text layer, NO watermark/tracing) */
  exportCompositePng: (includeBackground: boolean) => Promise<string>;
}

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
};
