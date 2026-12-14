import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  Check,
  Copy,
  FlipHorizontal2,
  FlipVertical2,
  Hand,
  Maximize2,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { AspectRatioMode } from '../types/evite';
import type {
  ArtistBlendMode,
  ArtistCanvasBg,
  ArtistColorAdjustment,
  ArtistLayerMeta,
  ArtistPadCanvasHandle,
  ArtistPadState,
  ArtistTextItem,
  SavedArtistDraft,
  SavedDraftLayerRecord,
} from '../types/artistPad';
import {
  drawStyledArtistTextOnCanvas,
  getArtistTextCssStyle,
} from '../utils/artistTextStyles';
import {
  compositeLayersToContext,
  createOffscreenLayerCanvas,
  drawShapeOnContext,
  floodFillCanvas,
  mergeLayerCanvasDown,
  renderLayerThumbnail,
  rgbToHex,
} from '../utils/artistLayerEngine';
import {
  applyStrokeStabilizer,
  computeEffectiveBrushSize,
  renderBrushSegment,
} from '../utils/artistBrushEngine';
import {
  drawGuidesOverlay,
  getSymmetryPoints,
  getSymmetrySegments,
  type Point2D,
} from '../utils/artistSymmetry';
import { applyColorAdjustmentInPlace } from '../utils/artistEffects';
import { compressCanvasForDraft } from '../utils/artistDraftStorage';
import { getOrLoadStampImage, renderStampAtPoint } from '../utils/artistStamps';
import { getAspectRatioConfig } from '../utils/aspectRatios';
import {
  drawActiveSelectionOnContext,
  drawSelectionOverlay,
  extractBoxSelection,
  extractLassoSelection,
  hitTestSelectionHandle,
  type ActiveSelection,
  type SelectionHandleKind,
} from '../utils/artistSelection';

interface ArtistPadCanvasProps {
  aspectRatio: AspectRatioMode;
  padState: ArtistPadState;
  isPaid: boolean;
  onPickColor: (hex: string) => void;
  onSelectText: (id: string | null) => void;
  onMoveText: (id: string, x: number, y: number) => void;
  onHistoryChange: (canUndo: boolean, canRedo: boolean) => void;
  onRestoreLayerState: (
    layers: ArtistLayerMeta[],
    activeLayerId: string,
    extra?: { canvasBg?: ArtistCanvasBg; textItems?: ArtistTextItem[] }
  ) => void;
  onLayerThumbnailsChange: (thumbs: Record<string, string>) => void;
}

interface LayerHistorySnapshot {
  layers: ArtistLayerMeta[];
  activeLayerId: string;
  pixels: Record<string, ImageData>;
}

const WATERMARK_ROWS = Array.from({ length: 11 }, (_, i) => i);
const MAX_HISTORY = 20;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4.0;

function clampZoom(z: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(z * 100) / 100));
}

export const ArtistPadCanvas = forwardRef<ArtistPadCanvasHandle, ArtistPadCanvasProps>(
  function ArtistPadCanvas(
    {
      aspectRatio,
      padState,
      isPaid,
      onPickColor,
      onSelectText,
      onMoveText,
      onHistoryChange,
      onRestoreLayerState,
      onLayerThumbnailsChange,
    },
    ref
  ) {
    const ratioCfg = getAspectRatioConfig(aspectRatio);
    const canvasW = ratioCfg.artistCanvasDimensions.width;
    const canvasH = ratioCfg.artistCanvasDimensions.height;

    // Viewport Zoom & Pan state (purely visual — never baked into exports)
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
    const [isHandMode, setIsHandMode] = useState(false);
    const [isSpaceHeld, setIsSpaceHeld] = useState(false);
    const [hasActiveSelection, setHasActiveSelection] = useState(false);

    const viewportRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const drawCanvasRef = useRef<HTMLCanvasElement>(null);
    const shapePreviewRef = useRef<HTMLCanvasElement>(null);
    const guidesCanvasRef = useRef<HTMLCanvasElement>(null);
    const selectionCanvasRef = useRef<HTMLCanvasElement>(null);

    // Offscreen pixel buffers keyed by layer ID
    const layerCanvasesRef = useRef<Map<string, HTMLCanvasElement>>(new Map());

    const historyRef = useRef<LayerHistorySnapshot[]>([]);
    const historyIndexRef = useRef<number>(-1);

    const isDrawingRef = useRef(false);
    const lastPtRef = useRef<Point2D | null>(null);
    const lastStampPtRef = useRef<Point2D | null>(null);
    const midPtRef = useRef<Point2D | null>(null);
    const lastTimeRef = useRef<number>(0);
    const shapeStartRef = useRef<Point2D | null>(null);

    // Viewport pan / pinch tracking
    const isPanningRef = useRef(false);
    const panStartRef = useRef<{ clientX: number; clientY: number; panX: number; panY: number } | null>(null);
    const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
    const pinchStartRef = useRef<{
      dist: number;
      midX: number;
      midY: number;
      zoom: number;
      panX: number;
      panY: number;
    } | null>(null);

    // Selection & Transform refs
    const activeSelectionRef = useRef<ActiveSelection | null>(null);
    const draftBoxRef = useRef<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
    const draftLassoRef = useRef<Point2D[] | null>(null);
    const selectionDragRef = useRef<{
      kind: SelectionHandleKind;
      startPt: Point2D;
      origCx: number;
      origCy: number;
      origW: number;
      origH: number;
      origRotation: number;
      startAngle: number;
      startDist: number;
    } | null>(null);

    const textDragRef = useRef<{
      id: string;
      rect: DOMRect;
      offsetX: number;
      offsetY: number;
    } | null>(null);

    const padStateRef = useRef(padState);
    padStateRef.current = padState;

    const zoomRef = useRef(zoom);
    zoomRef.current = zoom;
    const panRef = useRef(pan);
    panRef.current = pan;

    const onHistoryChangeRef = useRef(onHistoryChange);
    onHistoryChangeRef.current = onHistoryChange;

    const onRestoreLayerStateRef = useRef(onRestoreLayerState);
    onRestoreLayerStateRef.current = onRestoreLayerState;

    const onLayerThumbnailsChangeRef = useRef(onLayerThumbnailsChange);
    onLayerThumbnailsChangeRef.current = onLayerThumbnailsChange;

    const ensureLayerCanvas = useCallback(
      (layerId: string): HTMLCanvasElement => {
        const existing = layerCanvasesRef.current.get(layerId);
        if (existing && existing.width === canvasW && existing.height === canvasH) {
          return existing;
        }
        const created = createOffscreenLayerCanvas(canvasW, canvasH);
        if (existing) {
          const ctx = created.getContext('2d');
          ctx?.drawImage(existing, 0, 0, canvasW, canvasH);
        }
        layerCanvasesRef.current.set(layerId, created);
        return created;
      },
      [canvasW, canvasH]
    );

    const notifyHistory = useCallback(() => {
      onHistoryChangeRef.current(
        historyIndexRef.current > 0,
        historyIndexRef.current < historyRef.current.length - 1
      );
    }, []);

    const emitThumbnails = useCallback((layersToRender?: ArtistLayerMeta[]) => {
      const list = layersToRender ?? padStateRef.current.layers;
      const thumbs: Record<string, string> = {};
      for (const layer of list) {
        const lc = layerCanvasesRef.current.get(layer.id);
        if (lc) {
          thumbs[layer.id] = renderLayerThumbnail(lc, 64);
        }
      }
      onLayerThumbnailsChangeRef.current(thumbs);
    }, []);

    const recompositeDisplay = useCallback(
      (overrideLayers?: ArtistLayerMeta[]) => {
        const displayCanvas = drawCanvasRef.current;
        const displayCtx = displayCanvas?.getContext('2d', { willReadFrequently: true });
        if (!displayCanvas || !displayCtx) return;
        const layers = overrideLayers ?? padStateRef.current.layers;
        for (const layer of layers) {
          ensureLayerCanvas(layer.id);
        }
        compositeLayersToContext(
          displayCtx,
          canvasW,
          canvasH,
          layers,
          layerCanvasesRef.current,
          {
            clearFirst: true,
            liveColorPreview: padStateRef.current.liveColorPreview ?? null,
            activeSelection: activeSelectionRef.current,
          }
        );
      },
      [canvasW, canvasH, ensureLayerCanvas]
    );

    const pushSnapshot = useCallback(
      (overrideLayers?: ArtistLayerMeta[], overrideActiveId?: string) => {
        const layers = overrideLayers ?? padStateRef.current.layers;
        const activeLayerId = overrideActiveId ?? padStateRef.current.activeLayerId;
        const pixels: Record<string, ImageData> = {};

        for (const layer of layers) {
          const lc = ensureLayerCanvas(layer.id);
          const lctx = lc.getContext('2d', { willReadFrequently: true });
          if (lctx) {
            pixels[layer.id] = lctx.getImageData(0, 0, canvasW, canvasH);
          }
        }

        const snap: LayerHistorySnapshot = {
          layers: layers.map((l) => ({
            ...l,
            fx: l.fx
              ? {
                  stickerOutline: { ...l.fx.stickerOutline },
                  dropShadow: { ...l.fx.dropShadow },
                  outerGlow: { ...l.fx.outerGlow },
                }
              : undefined,
          })),
          activeLayerId,
          pixels,
        };

        const next = historyRef.current.slice(0, historyIndexRef.current + 1);
        next.push(snap);
        if (next.length > MAX_HISTORY) {
          next.shift();
        }
        historyRef.current = next;
        historyIndexRef.current = next.length - 1;
        notifyHistory();
        emitThumbnails(layers);
      },
      [canvasW, canvasH, emitThumbnails, ensureLayerCanvas, notifyHistory]
    );

    const commitActiveSelection = useCallback(
      (recordUndo = true) => {
        const sel = activeSelectionRef.current;
        if (!sel) return;
        const lc = ensureLayerCanvas(sel.layerId);
        const lctx = lc.getContext('2d', { willReadFrequently: true });
        if (lctx) {
          drawActiveSelectionOnContext(lctx, sel);
        }
        activeSelectionRef.current = null;
        draftBoxRef.current = null;
        draftLassoRef.current = null;
        setHasActiveSelection(false);
        const sCanvas = selectionCanvasRef.current;
        sCanvas?.getContext('2d')?.clearRect(0, 0, canvasW, canvasH);
        recompositeDisplay();
        if (recordUndo) {
          pushSnapshot();
        }
      },
      [canvasW, canvasH, ensureLayerCanvas, pushSnapshot, recompositeDisplay]
    );

    const applySnapshot = useCallback(
      (snap: LayerHistorySnapshot) => {
        activeSelectionRef.current = null;
        draftBoxRef.current = null;
        draftLassoRef.current = null;
        setHasActiveSelection(false);
        selectionCanvasRef.current?.getContext('2d')?.clearRect(0, 0, canvasW, canvasH);

        const nextMap = new Map<string, HTMLCanvasElement>();
        for (const layer of snap.layers) {
          const lc = createOffscreenLayerCanvas(canvasW, canvasH);
          const lctx = lc.getContext('2d', { willReadFrequently: true });
          const imgData = snap.pixels[layer.id];
          if (lctx && imgData && imgData.width === canvasW && imgData.height === canvasH) {
            lctx.putImageData(imgData, 0, 0);
          }
          nextMap.set(layer.id, lc);
        }
        layerCanvasesRef.current = nextMap;
        onRestoreLayerStateRef.current(
          snap.layers.map((l) => ({ ...l })),
          snap.activeLayerId
        );
        recompositeDisplay(snap.layers);
        emitThumbnails(snap.layers);
        notifyHistory();
      },
      [canvasW, canvasH, emitThumbnails, notifyHistory, recompositeDisplay]
    );

    // Spacebar pan shortcut on desktop (ignores typing inside inputs)
    useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.code !== 'Space') return;
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        setIsSpaceHeld(true);
      };
      const onKeyUp = (e: KeyboardEvent) => {
        if (e.code === 'Space') setIsSpaceHeld(false);
      };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      };
    }, []);

    // Commit any active selection automatically if the user switches away from select tools
    useEffect(() => {
      if (
        padState.tool !== 'select-box' &&
        padState.tool !== 'select-lasso' &&
        activeSelectionRef.current
      ) {
        commitActiveSelection(true);
      }
    }, [padState.tool, commitActiveSelection]);

    // Animate marching-ants overlay whenever a selection or draft marquee is active
    useEffect(() => {
      if (!hasActiveSelection && !draftBoxRef.current && !draftLassoRef.current) {
        selectionCanvasRef.current?.getContext('2d')?.clearRect(0, 0, canvasW, canvasH);
        return;
      }
      let rafId = 0;
      let offset = 0;
      const tick = () => {
        const sCanvas = selectionCanvasRef.current;
        const sCtx = sCanvas?.getContext('2d');
        if (sCanvas && sCtx) {
          offset = (offset + 0.65) % 36;
          drawSelectionOverlay(sCtx, canvasW, canvasH, {
            activeSelection: activeSelectionRef.current,
            draftBox: draftBoxRef.current,
            draftLasso: draftLassoRef.current,
            dashOffset: offset,
          });
        }
        if (activeSelectionRef.current || draftBoxRef.current || draftLassoRef.current) {
          rafId = window.requestAnimationFrame(tick);
        }
      };
      rafId = window.requestAnimationFrame(tick);
      return () => window.cancelAnimationFrame(rafId);
    }, [hasActiveSelection, canvasW, canvasH]);

    // Initialize blank layer buffers & initial history snapshot on mount / aspect ratio change
    useEffect(() => {
      const nextMap = new Map<string, HTMLCanvasElement>();
      const currentLayers = padStateRef.current.layers;
      for (const layer of currentLayers) {
        nextMap.set(layer.id, createOffscreenLayerCanvas(canvasW, canvasH));
      }
      layerCanvasesRef.current = nextMap;
      recompositeDisplay(currentLayers);

      const pixels: Record<string, ImageData> = {};
      for (const layer of currentLayers) {
        const lc = nextMap.get(layer.id);
        const lctx = lc?.getContext('2d', { willReadFrequently: true });
        if (lctx) {
          pixels[layer.id] = lctx.getImageData(0, 0, canvasW, canvasH);
        }
      }
      historyRef.current = [
        {
          layers: currentLayers.map((l) => ({ ...l })),
          activeLayerId: padStateRef.current.activeLayerId,
          pixels,
        },
      ];
      historyIndexRef.current = 0;
      notifyHistory();
      emitThumbnails(currentLayers);
    }, [canvasW, canvasH, emitThumbnails, notifyHistory, recompositeDisplay]);

    // Recomposite display canvas whenever layer metadata, FX, or liveColorPreview changes
    useEffect(() => {
      for (const layer of padState.layers) {
        ensureLayerCanvas(layer.id);
      }
      recompositeDisplay(padState.layers);
      emitThumbnails(padState.layers);
    }, [
      padState.layers,
      padState.liveColorPreview,
      ensureLayerCanvas,
      recompositeDisplay,
      emitThumbnails,
    ]);

    // Render strictly non-exporting visual guides (Grid, Safe Margin, Symmetry Axes)
    useEffect(() => {
      const gCanvas = guidesCanvasRef.current;
      const gCtx = gCanvas?.getContext('2d');
      if (!gCanvas || !gCtx) return;
      drawGuidesOverlay(gCtx, canvasW, canvasH, {
        symmetryMode: padState.symmetryMode,
        radialSpokes: padState.radialSpokes,
        showSymmetryLines: padState.showSymmetryLines,
        showGrid: padState.showGrid,
        gridSize: padState.gridSize,
        showSafeMargin: padState.showSafeMargin,
        isDarkCanvas:
          padState.canvasBg === '#0F1C2E' || padState.canvasBg === 'transparent',
      });
    }, [
      canvasW,
      canvasH,
      padState.symmetryMode,
      padState.radialSpokes,
      padState.showSymmetryLines,
      padState.showGrid,
      padState.gridSize,
      padState.showSafeMargin,
      padState.canvasBg,
    ]);

    useImperativeHandle(
      ref,
      () => ({
        undo: () => {
          if (historyIndexRef.current <= 0) return;
          historyIndexRef.current -= 1;
          applySnapshot(historyRef.current[historyIndexRef.current]);
        },
        redo: () => {
          if (historyIndexRef.current >= historyRef.current.length - 1) return;
          historyIndexRef.current += 1;
          applySnapshot(historyRef.current[historyIndexRef.current]);
        },
        clearCanvas: () => {
          activeSelectionRef.current = null;
          setHasActiveSelection(false);
          for (const layer of padStateRef.current.layers) {
            const lc = ensureLayerCanvas(layer.id);
            lc.getContext('2d')?.clearRect(0, 0, canvasW, canvasH);
          }
          recompositeDisplay();
          pushSnapshot();
        },
        clearLayer: (layerId?: string) => {
          const targetId = layerId ?? padStateRef.current.activeLayerId;
          if (activeSelectionRef.current?.layerId === targetId) {
            activeSelectionRef.current = null;
            setHasActiveSelection(false);
          }
          const lc = ensureLayerCanvas(targetId);
          lc.getContext('2d')?.clearRect(0, 0, canvasW, canvasH);
          recompositeDisplay();
          pushSnapshot();
        },
        duplicateLayer: (sourceId: string, newId: string) => {
          commitActiveSelection(false);
          const src = ensureLayerCanvas(sourceId);
          const dup = createOffscreenLayerCanvas(canvasW, canvasH);
          dup.getContext('2d')?.drawImage(src, 0, 0, canvasW, canvasH);
          layerCanvasesRef.current.set(newId, dup);
        },
        deleteLayer: (layerId: string) => {
          if (activeSelectionRef.current?.layerId === layerId) {
            activeSelectionRef.current = null;
            setHasActiveSelection(false);
          }
          layerCanvasesRef.current.delete(layerId);
        },
        mergeLayerDown: (
          topLayerId: string,
          bottomLayerId: string,
          topOpacity: number,
          topBlendMode: ArtistBlendMode
        ) => {
          commitActiveSelection(false);
          const topCanvas = ensureLayerCanvas(topLayerId);
          const bottomCanvas = ensureLayerCanvas(bottomLayerId);
          mergeLayerCanvasDown(topCanvas, bottomCanvas, topOpacity, topBlendMode);
          layerCanvasesRef.current.delete(topLayerId);
        },
        commitLayerStateSnapshot: (
          nextLayers: ArtistLayerMeta[],
          nextActiveId: string
        ) => {
          recompositeDisplay(nextLayers);
          pushSnapshot(nextLayers, nextActiveId);
        },
        applyColorAdjustment: (
          layerId: string,
          adjustment: ArtistColorAdjustment
        ) => {
          commitActiveSelection(false);
          const lc = ensureLayerCanvas(layerId);
          applyColorAdjustmentInPlace(lc, adjustment);
          recompositeDisplay();
          pushSnapshot();
        },
        getActiveLayerStampDataUrl: () => {
          commitActiveSelection(false);
          const activeId = padStateRef.current.activeLayerId;
          const lc = ensureLayerCanvas(activeId);
          const ctx = lc.getContext('2d', { willReadFrequently: true });
          if (!ctx) return null;
          const { width, height } = lc;
          const data = ctx.getImageData(0, 0, width, height).data;
          let minX = width;
          let minY = height;
          let maxX = -1;
          let maxY = -1;
          for (let y = 0; y < height; y += 1) {
            for (let x = 0; x < width; x += 1) {
              if (data[(y * width + x) * 4 + 3] > 0) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
          if (maxX < minX || maxY < minY) return null;
          const tw = maxX - minX + 1;
          const th = maxY - minY + 1;
          const trimmed = document.createElement('canvas');
          trimmed.width = tw;
          trimmed.height = th;
          trimmed.getContext('2d')?.drawImage(lc, minX, minY, tw, th, 0, 0, tw, th);
          return compressCanvasForDraft(trimmed, 320);
        },
        exportMultiLayerDraftPayload: async () => {
          commitActiveSelection(false);
          const layers = padStateRef.current.layers;
          const savedLayers: SavedDraftLayerRecord[] = layers.map((l) => {
            const lc = ensureLayerCanvas(l.id);
            return {
              ...l,
              fx: l.fx
                ? {
                    stickerOutline: { ...l.fx.stickerOutline },
                    dropShadow: { ...l.fx.dropShadow },
                    outerGlow: { ...l.fx.outerGlow },
                  }
                : undefined,
              pixelDataUrl: compressCanvasForDraft(lc, 540),
            };
          });

          // Small flattened preview thumbnail for the drafts list
          const thumbCanvas = document.createElement('canvas');
          thumbCanvas.width = 240;
          thumbCanvas.height = Math.round(240 * (canvasH / canvasW));
          const tCtx = thumbCanvas.getContext('2d');
          if (tCtx) {
            compositeLayersToContext(
              tCtx,
              thumbCanvas.width,
              thumbCanvas.height,
              layers,
              layerCanvasesRef.current,
              {
                clearFirst: true,
                backgroundFill:
                  padStateRef.current.canvasBg !== 'transparent'
                    ? padStateRef.current.canvasBg
                    : null,
              }
            );
          }

          return {
            previewDataUrl: thumbCanvas.toDataURL('image/png'),
            layers: savedLayers,
            activeLayerId: padStateRef.current.activeLayerId,
            canvasBg: padStateRef.current.canvasBg,
            textItems: padStateRef.current.textItems.map((t) => ({ ...t })),
          };
        },
        restoreMultiLayerDraft: async (draft: SavedArtistDraft) => {
          commitActiveSelection(false);
          const loadImg = (src: string) =>
            new Promise<HTMLImageElement>((resolve, reject) => {
              const el = new Image();
              el.crossOrigin = 'anonymous';
              el.onload = () => resolve(el);
              el.onerror = () => reject(new Error('Failed to load draft layer'));
              el.src = src;
            });

          // v2 Multi-Layer Draft
          if (draft.version === 2 && Array.isArray(draft.layers) && draft.layers.length > 0) {
            const nextMap = new Map<string, HTMLCanvasElement>();
            const nextLayers: ArtistLayerMeta[] = [];

            for (const rec of draft.layers) {
              const lc = createOffscreenLayerCanvas(canvasW, canvasH);
              const lctx = lc.getContext('2d', { willReadFrequently: true });
              if (lctx && rec.pixelDataUrl) {
                try {
                  const img = await loadImg(rec.pixelDataUrl);
                  lctx.drawImage(img, 0, 0, canvasW, canvasH);
                } catch {
                  // Keep blank if individual layer fails
                }
              }
              nextMap.set(rec.id, lc);
              const { pixelDataUrl: _ignored, ...meta } = rec;
              void _ignored;
              nextLayers.push(meta);
            }

            layerCanvasesRef.current = nextMap;
            const nextActive =
              draft.activeLayerId && nextLayers.some((l) => l.id === draft.activeLayerId)
                ? draft.activeLayerId
                : nextLayers[0].id;

            onRestoreLayerStateRef.current(nextLayers, nextActive, {
              ...(draft.canvasBg ? { canvasBg: draft.canvasBg } : {}),
              ...(Array.isArray(draft.textItems) ? { textItems: draft.textItems } : {}),
            });
            recompositeDisplay(nextLayers);
            pushSnapshot(nextLayers, nextActive);
            return;
          }

          // Legacy single-layer draft fallback: gracefully load onto Layer 1
          const baseLayer = padStateRef.current.layers[0];
          if (!baseLayer) return;
          const lc = ensureLayerCanvas(baseLayer.id);
          const lctx = lc.getContext('2d', { willReadFrequently: true });
          if (lctx) {
            lctx.clearRect(0, 0, canvasW, canvasH);
            try {
              const img = await loadImg(draft.dataUrl);
              const scale = Math.min(
                canvasW / Math.max(1, img.naturalWidth),
                canvasH / Math.max(1, img.naturalHeight)
              );
              const dw = img.naturalWidth * scale;
              const dh = img.naturalHeight * scale;
              lctx.drawImage(img, (canvasW - dw) / 2, (canvasH - dh) / 2, dw, dh);
            } catch {
              // Ignore
            }
          }
          onRestoreLayerStateRef.current(padStateRef.current.layers, baseLayer.id);
          recompositeDisplay(padStateRef.current.layers);
          pushSnapshot(padStateRef.current.layers, baseLayer.id);
        },
        getDrawingLayerDataUrl: () => {
          // Composite visible drawing layers (including FX, excluding guides/selection/text/watermark/zoom)
          const temp = document.createElement('canvas');
          temp.width = canvasW;
          temp.height = canvasH;
          const tctx = temp.getContext('2d');
          if (!tctx) return '';
          compositeLayersToContext(
            tctx,
            canvasW,
            canvasH,
            padStateRef.current.layers,
            layerCanvasesRef.current,
            {
              clearFirst: true,
              backgroundFill: '#FFFFFF',
              liveColorPreview: padStateRef.current.liveColorPreview ?? null,
              activeSelection: activeSelectionRef.current,
            }
          );
          return temp.toDataURL('image/png');
        },
        drawImageOntoDrawingLayer: async (
          dataUrl: string,
          clearFirst = true,
          targetLayerId?: string
        ) => {
          commitActiveSelection(false);
          const layerId = targetLayerId ?? padStateRef.current.activeLayerId;
          const lc = ensureLayerCanvas(layerId);
          const lctx = lc.getContext('2d', { willReadFrequently: true });
          if (!lctx) return;

          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.crossOrigin = 'anonymous';
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('Could not load artwork onto pad.'));
            el.src = dataUrl;
          });

          if (clearFirst) {
            lctx.clearRect(0, 0, canvasW, canvasH);
          }
          const scale = Math.min(
            canvasW / Math.max(1, img.naturalWidth),
            canvasH / Math.max(1, img.naturalHeight)
          );
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          lctx.drawImage(img, (canvasW - dw) / 2, (canvasH - dh) / 2, dw, dh);
          recompositeDisplay();
          pushSnapshot();
        },
        exportCompositePng: async (includeBackground: boolean) => {
          const out = document.createElement('canvas');
          out.width = canvasW;
          out.height = canvasH;
          const ctx = out.getContext('2d');
          if (!ctx) return '';

          // 1. Optional Paper Background + all visible drawing layers (with FX & active selection, NO guides/zoom)
          compositeLayersToContext(
            ctx,
            canvasW,
            canvasH,
            padStateRef.current.layers,
            layerCanvasesRef.current,
            {
              clearFirst: true,
              backgroundFill:
                includeBackground && padStateRef.current.canvasBg !== 'transparent'
                  ? padStateRef.current.canvasBg
                  : null,
              liveColorPreview: padStateRef.current.liveColorPreview ?? null,
              activeSelection: activeSelectionRef.current,
            }
          );

          // 2. Separate crisp typed text layer on top
          const previewW =
            (containerRef.current?.getBoundingClientRect().width || 376) /
            Math.max(0.5, zoomRef.current);
          const textScale = out.width / Math.max(1, previewW);
          for (const item of padStateRef.current.textItems) {
            const tx = (item.x / 100) * out.width;
            const ty = (item.y / 100) * out.height;

            if (item.useStylizedGraphic && item.stylizedImageUrl) {
              try {
                const img = await new Promise<HTMLImageElement>((resolve, reject) => {
                  const el = new Image();
                  el.crossOrigin = 'anonymous';
                  el.onload = () => resolve(el);
                  el.onerror = () => reject(new Error('Stylized text image failed'));
                  el.src = item.stylizedImageUrl!;
                });
                const targetW = Math.min(
                  out.width * 0.85,
                  Math.max(180, item.fontSize * textScale * 6.5)
                );
                const aspect = (img.naturalWidth || 1) / Math.max(1, img.naturalHeight || 1);
                const drawW = targetW;
                const drawH = drawW / aspect;
                ctx.drawImage(img, tx - drawW / 2, ty - drawH / 2, drawW, drawH);
              } catch {
                if (item.text.trim()) {
                  drawStyledArtistTextOnCanvas(ctx, item, tx, ty, item.fontSize * textScale);
                }
              }
              continue;
            }

            if (!item.text.trim()) continue;
            drawStyledArtistTextOnCanvas(ctx, item, tx, ty, item.fontSize * textScale);
          }

          return out.toDataURL('image/png');
        },
      }),
      [
        applySnapshot,
        canvasW,
        canvasH,
        commitActiveSelection,
        ensureLayerCanvas,
        pushSnapshot,
        recompositeDisplay,
      ]
    );

    const getActiveLayerMeta = (): ArtistLayerMeta | null => {
      const { layers, activeLayerId } = padStateRef.current;
      return layers.find((l) => l.id === activeLayerId) ?? layers[0] ?? null;
    };

    /**
     * Maps any pointer event to exact 900×1260 / 900×1600 canvas pixel coordinates,
     * automatically accounting for CSS zoom (50%–400%) and pan offsets!
     */
    const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point2D => {
      const canvas = drawCanvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
      };
    };

    const paintMirroredStrokeSegment = (
      ctx: CanvasRenderingContext2D,
      p0: Point2D,
      p1: Point2D,
      mid: Point2D,
      pressure: number,
      speedPxPerMs: number,
      alphaLock: boolean
    ) => {
      const {
        tool,
        color,
        brushSize,
        opacity,
        pressureTaper,
        symmetryMode,
        radialSpokes,
      } = padStateRef.current;

      const effectiveSize = computeEffectiveBrushSize({
        tool,
        brushSize,
        canvasW,
        pressure,
        speedPxPerMs,
        pressureTaper,
      });

      const segments = getSymmetrySegments(
        p0,
        p1,
        mid,
        symmetryMode,
        canvasW,
        canvasH,
        radialSpokes
      );

      for (const seg of segments) {
        renderBrushSegment(ctx, {
          tool,
          color,
          effectiveSize,
          opacity,
          alphaLock,
          p0: seg.p0,
          p1: seg.p1,
          mid: seg.mid,
        });
      }
    };

    const paintMirroredStamp = (
      ctx: CanvasRenderingContext2D,
      pt: Point2D,
      alphaLock: boolean
    ) => {
      const { color, opacity, symmetryMode, radialSpokes, stampConfig } =
        padStateRef.current;

      if (stampConfig.activeStampId === 'custom' && stampConfig.customImageUrl) {
        getOrLoadStampImage(stampConfig.customImageUrl);
      }

      const baseRot = stampConfig.randomRotation
        ? (Math.random() - 0.5) * Math.PI * 2
        : 0;
      const sizeMul = stampConfig.sizeJitter
        ? 0.65 + Math.random() * 0.7
        : 1;

      const pts = getSymmetryPoints(pt, symmetryMode, canvasW, canvasH, radialSpokes);
      for (let i = 0; i < pts.length; i += 1) {
        const p = pts[i];
        const radialRot =
          symmetryMode === 'radial'
            ? baseRot + (i * Math.PI * 2) / radialSpokes
            : baseRot;
        renderStampAtPoint(ctx, {
          x: p.x,
          y: p.y,
          config: stampConfig,
          color,
          opacity,
          canvasW,
          alphaLock,
          rotationRad: radialRot,
          sizeMultiplier: sizeMul,
        });
      }
    };

    const drawMirroredShape = (
      ctx: CanvasRenderingContext2D,
      tool: 'line' | 'circle' | 'rectangle' | 'star',
      startPt: Point2D,
      endPt: Point2D,
      color: string,
      lineWidth: number,
      alpha: number,
      alphaLock: boolean
    ) => {
      const { symmetryMode, radialSpokes } = padStateRef.current;
      const starts = getSymmetryPoints(startPt, symmetryMode, canvasW, canvasH, radialSpokes);
      const ends = getSymmetryPoints(endPt, symmetryMode, canvasW, canvasH, radialSpokes);
      for (let i = 0; i < starts.length; i += 1) {
        const s = starts[i];
        const e = ends[i] ?? s;
        drawShapeOnContext(ctx, tool, s.x, s.y, e.x, e.y, color, lineWidth, alpha, alphaLock);
      }
    };

    const redrawSelectionOverlayNow = () => {
      const sCanvas = selectionCanvasRef.current;
      const sCtx = sCanvas?.getContext('2d');
      if (!sCanvas || !sCtx) return;
      drawSelectionOverlay(sCtx, canvasW, canvasH, {
        activeSelection: activeSelectionRef.current,
        draftBox: draftBoxRef.current,
        draftLasso: draftLassoRef.current,
        dashOffset: 0,
      });
    };

    // Selection Transform Quick Actions
    const handleFlipSelection = (axis: 'h' | 'v') => {
      const sel = activeSelectionRef.current;
      if (!sel) return;
      if (axis === 'h') sel.flipX = !sel.flipX;
      else sel.flipY = !sel.flipY;
      recompositeDisplay();
      redrawSelectionOverlayNow();
    };

    const handleDuplicateSelection = () => {
      const sel = activeSelectionRef.current;
      if (!sel) return;
      const lc = ensureLayerCanvas(sel.layerId);
      const lctx = lc.getContext('2d', { willReadFrequently: true });
      if (lctx) {
        drawActiveSelectionOnContext(lctx, sel);
      }
      // Offset the floating duplicate slightly so the user can immediately drag it
      sel.cx = Math.min(canvasW - 20, sel.cx + 34);
      sel.cy = Math.min(canvasH - 20, sel.cy + 34);
      recompositeDisplay();
      redrawSelectionOverlayNow();
    };

    const handleDeleteSelection = () => {
      if (!activeSelectionRef.current) return;
      activeSelectionRef.current = null;
      draftBoxRef.current = null;
      draftLassoRef.current = null;
      setHasActiveSelection(false);
      selectionCanvasRef.current?.getContext('2d')?.clearRect(0, 0, canvasW, canvasH);
      recompositeDisplay();
      pushSnapshot();
    };

    const handleResetViewport = () => {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    };

    const handleWheelZoom = (e: React.WheelEvent<HTMLDivElement>) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.2 : -0.2;
      setZoom((prev) => {
        const next = clampZoom(prev + delta);
        if (next === 1) setPan({ x: 0, y: 0 });
        return next;
      });
    };

    const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      // Track multi-touch pointers for two-finger pinch-to-zoom & pan
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointersRef.current.size === 2) {
        // Cancel any in-progress 1-finger stroke cleanly before pinching
        isDrawingRef.current = false;
        lastPtRef.current = null;
        midPtRef.current = null;
        const pts = Array.from(activePointersRef.current.values());
        pinchStartRef.current = {
          dist: Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
          midX: (pts[0].x + pts[1].x) / 2,
          midY: (pts[0].y + pts[1].y) / 2,
          zoom: zoomRef.current,
          panX: panRef.current.x,
          panY: panRef.current.y,
        };
        return;
      }

      // Hand tool OR Spacebar+drag viewport pan
      if (isHandMode || isSpaceHeld) {
        isPanningRef.current = true;
        panStartRef.current = {
          clientX: e.clientX,
          clientY: e.clientY,
          panX: panRef.current.x,
          panY: panRef.current.y,
        };
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        return;
      }

      const displayCanvas = drawCanvasRef.current;
      const displayCtx = displayCanvas?.getContext('2d', { willReadFrequently: true });
      if (!displayCanvas || !displayCtx) return;

      onSelectText(null);
      const pt = getCanvasPoint(e);

      // Eyedropper samples the live composited view across all visible layers
      if (padState.tool === 'eyedropper') {
        const pixel = displayCtx.getImageData(
          Math.max(0, Math.min(displayCanvas.width - 1, Math.floor(pt.x))),
          Math.max(0, Math.min(displayCanvas.height - 1, Math.floor(pt.y))),
          1,
          1
        ).data;
        if (pixel[3] > 20) {
          onPickColor(rgbToHex(pixel[0], pixel[1], pixel[2]));
        } else if (padState.canvasBg !== 'transparent') {
          onPickColor(padState.canvasBg);
        }
        return;
      }

      const activeLayer = getActiveLayerMeta();
      if (!activeLayer || !activeLayer.visible) return;
      const layerCanvas = ensureLayerCanvas(activeLayer.id);
      const layerCtx = layerCanvas.getContext('2d', { willReadFrequently: true });
      if (!layerCtx) return;

      // Selection & Transform tools (Box Select & Freehand Lasso)
      if (padState.tool === 'select-box' || padState.tool === 'select-lasso') {
        const existingSel = activeSelectionRef.current;
        if (existingSel) {
          const hit = hitTestSelectionHandle(pt, existingSel, 28 / Math.max(0.5, zoomRef.current));
          if (hit) {
            selectionDragRef.current = {
              kind: hit,
              startPt: pt,
              origCx: existingSel.cx,
              origCy: existingSel.cy,
              origW: existingSel.width,
              origH: existingSel.height,
              origRotation: existingSel.rotation,
              startAngle: Math.atan2(pt.y - existingSel.cy, pt.x - existingSel.cx),
              startDist: Math.max(10, Math.hypot(pt.x - existingSel.cx, pt.y - existingSel.cy)),
            };
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore
            }
            return;
          }
          // Clicked outside existing selection -> commit it first, then start a new selection
          commitActiveSelection(true);
        }

        if (padState.tool === 'select-box') {
          draftBoxRef.current = { x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y };
        } else {
          draftLassoRef.current = [pt];
        }
        isDrawingRef.current = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        redrawSelectionOverlayNow();
        return;
      }

      if (padState.tool === 'bucket') {
        floodFillCanvas(
          layerCtx,
          pt.x,
          pt.y,
          padState.color,
          Math.round((padState.opacity / 100) * 255),
          activeLayer.alphaLock
        );
        recompositeDisplay();
        pushSnapshot();
        return;
      }

      isDrawingRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic pointer errors
      }

      if (
        padState.tool === 'line' ||
        padState.tool === 'circle' ||
        padState.tool === 'rectangle' ||
        padState.tool === 'star'
      ) {
        shapeStartRef.current = pt;
        return;
      }

      if (padState.tool === 'stamp') {
        lastStampPtRef.current = pt;
        paintMirroredStamp(layerCtx, pt, activeLayer.alphaLock);
        recompositeDisplay();
        return;
      }

      lastPtRef.current = pt;
      midPtRef.current = pt;
      lastTimeRef.current = performance.now();
      paintMirroredStrokeSegment(
        layerCtx,
        pt,
        pt,
        { x: pt.x + 0.1, y: pt.y + 0.1 },
        e.pressure,
        0,
        activeLayer.alphaLock
      );
      recompositeDisplay();
    };

    const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      // Handle 2-finger pinch-to-zoom & pan
      if (activePointersRef.current.has(e.pointerId)) {
        activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activePointersRef.current.size === 2 && pinchStartRef.current) {
        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const nextZoom = clampZoom(
          pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist)
        );
        setZoom(nextZoom);
        setPan({
          x: pinchStartRef.current.panX + (midX - pinchStartRef.current.midX),
          y: pinchStartRef.current.panY + (midY - pinchStartRef.current.midY),
        });
        return;
      }

      // Handle Hand / Spacebar pan
      if (isPanningRef.current && panStartRef.current) {
        setPan({
          x: panStartRef.current.panX + (e.clientX - panStartRef.current.clientX),
          y: panStartRef.current.panY + (e.clientY - panStartRef.current.clientY),
        });
        return;
      }

      // Handle Selection transform drag (Move / Resize / Rotate)
      if (selectionDragRef.current && activeSelectionRef.current) {
        const drag = selectionDragRef.current;
        const sel = activeSelectionRef.current;
        const pt = getCanvasPoint(e);

        if (drag.kind === 'move') {
          sel.cx = drag.origCx + (pt.x - drag.startPt.x);
          sel.cy = drag.origCy + (pt.y - drag.startPt.y);
        } else if (drag.kind === 'rotate') {
          const curAngle = Math.atan2(pt.y - sel.cy, pt.x - sel.cx);
          sel.rotation = drag.origRotation + (curAngle - drag.startAngle);
        } else {
          // Aspect-ratio preserving corner resize
          const curDist = Math.max(12, Math.hypot(pt.x - sel.cx, pt.y - sel.cy));
          const ratio = Math.max(0.15, Math.min(6, curDist / drag.startDist));
          sel.width = Math.max(16, drag.origW * ratio);
          sel.height = Math.max(16, drag.origH * ratio);
        }
        recompositeDisplay();
        redrawSelectionOverlayNow();
        return;
      }

      if (!isDrawingRef.current) return;
      const rawPt = getCanvasPoint(e);

      // Draft Box or Freehand Lasso marquee
      if (draftBoxRef.current) {
        draftBoxRef.current = { ...draftBoxRef.current, x1: rawPt.x, y1: rawPt.y };
        redrawSelectionOverlayNow();
        return;
      }
      if (draftLassoRef.current) {
        const last = draftLassoRef.current[draftLassoRef.current.length - 1];
        if (!last || Math.hypot(rawPt.x - last.x, rawPt.y - last.y) >= 4) {
          draftLassoRef.current.push(rawPt);
          redrawSelectionOverlayNow();
        }
        return;
      }

      if (
        shapeStartRef.current &&
        (padState.tool === 'line' ||
          padState.tool === 'circle' ||
          padState.tool === 'rectangle' ||
          padState.tool === 'star')
      ) {
        const pCanvas = shapePreviewRef.current;
        const pCtx = pCanvas?.getContext('2d');
        if (pCanvas && pCtx) {
          pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
          drawMirroredShape(
            pCtx,
            padState.tool,
            shapeStartRef.current,
            rawPt,
            padState.color,
            Math.max(2, padState.brushSize * (canvasW / 376)),
            padState.opacity / 100,
            false
          );
        }
        return;
      }

      const activeLayer = getActiveLayerMeta();
      if (!activeLayer) return;
      const layerCanvas = ensureLayerCanvas(activeLayer.id);
      const layerCtx = layerCanvas.getContext('2d', { willReadFrequently: true });
      if (!layerCtx) return;

      // Custom Stamp Brush scattering along drag path according to Spacing
      if (padState.tool === 'stamp') {
        const lastStamp = lastStampPtRef.current;
        const { stampConfig } = padStateRef.current;
        const stepPx = Math.max(
          10,
          stampConfig.size * (canvasW / 376) * (stampConfig.spacing / 100)
        );
        if (!lastStamp || Math.hypot(rawPt.x - lastStamp.x, rawPt.y - lastStamp.y) >= stepPx) {
          paintMirroredStamp(layerCtx, rawPt, activeLayer.alphaLock);
          lastStampPtRef.current = rawPt;
          recompositeDisplay();
        }
        return;
      }

      if (!lastPtRef.current || !midPtRef.current) return;

      // Apply real-time StreamLine Stroke Stabilizer
      const pt = applyStrokeStabilizer(
        lastPtRef.current,
        rawPt,
        padStateRef.current.stabilizer
      );

      const now = performance.now();
      const dt = Math.max(1, now - lastTimeRef.current);
      const speedPxPerMs =
        Math.hypot(pt.x - lastPtRef.current.x, pt.y - lastPtRef.current.y) / dt;
      lastTimeRef.current = now;

      const newMid = {
        x: (lastPtRef.current.x + pt.x) / 2,
        y: (lastPtRef.current.y + pt.y) / 2,
      };
      paintMirroredStrokeSegment(
        layerCtx,
        midPtRef.current,
        lastPtRef.current,
        newMid,
        e.pressure,
        speedPxPerMs,
        activeLayer.alphaLock
      );
      lastPtRef.current = pt;
      midPtRef.current = newMid;
      recompositeDisplay();
    };

    const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
      activePointersRef.current.delete(e.pointerId);
      if (activePointersRef.current.size < 2) {
        pinchStartRef.current = null;
      }

      if (isPanningRef.current) {
        isPanningRef.current = false;
        panStartRef.current = null;
        return;
      }

      if (selectionDragRef.current) {
        selectionDragRef.current = null;
        return;
      }

      if (!isDrawingRef.current) return;
      isDrawingRef.current = false;

      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }

      const activeLayer = getActiveLayerMeta();

      // Finish Box Select extraction
      if (draftBoxRef.current) {
        const box = draftBoxRef.current;
        draftBoxRef.current = null;
        if (activeLayer) {
          const lc = ensureLayerCanvas(activeLayer.id);
          const extracted = extractBoxSelection(
            activeLayer.id,
            lc,
            box.x0,
            box.y0,
            box.x1,
            box.y1
          );
          if (extracted) {
            activeSelectionRef.current = extracted;
            setHasActiveSelection(true);
          }
        }
        recompositeDisplay();
        redrawSelectionOverlayNow();
        return;
      }

      // Finish Freehand Lasso extraction
      if (draftLassoRef.current) {
        const poly = draftLassoRef.current;
        draftLassoRef.current = null;
        if (activeLayer && poly.length >= 3) {
          const lc = ensureLayerCanvas(activeLayer.id);
          const extracted = extractLassoSelection(activeLayer.id, lc, poly);
          if (extracted) {
            activeSelectionRef.current = extracted;
            setHasActiveSelection(true);
          }
        }
        recompositeDisplay();
        redrawSelectionOverlayNow();
        return;
      }

      if (
        shapeStartRef.current &&
        (padState.tool === 'line' ||
          padState.tool === 'circle' ||
          padState.tool === 'rectangle' ||
          padState.tool === 'star')
      ) {
        const pt = getCanvasPoint(e);
        if (activeLayer) {
          const layerCanvas = ensureLayerCanvas(activeLayer.id);
          const layerCtx = layerCanvas.getContext('2d', { willReadFrequently: true });
          if (layerCtx) {
            drawMirroredShape(
              layerCtx,
              padState.tool,
              shapeStartRef.current,
              pt,
              padState.color,
              Math.max(2, padState.brushSize * (canvasW / 376)),
              padState.opacity / 100,
              activeLayer.alphaLock
            );
          }
        }
        const pCanvas = shapePreviewRef.current;
        pCanvas?.getContext('2d')?.clearRect(0, 0, pCanvas.width, pCanvas.height);
        shapeStartRef.current = null;
        recompositeDisplay();
        pushSnapshot();
        return;
      }

      lastPtRef.current = null;
      lastStampPtRef.current = null;
      midPtRef.current = null;
      recompositeDisplay();
      pushSnapshot();
    };

    // Separate Text Layer dragging handlers
    const handleTextPointerDown = (
      e: React.PointerEvent<HTMLDivElement>,
      item: ArtistTextItem
    ) => {
      e.stopPropagation();
      onSelectText(item.id);
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const itemPxX = (item.x / 100) * rect.width;
      const itemPxY = (item.y / 100) * rect.height;
      textDragRef.current = {
        id: item.id,
        rect,
        offsetX: e.clientX - rect.left - itemPxX,
        offsetY: e.clientY - rect.top - itemPxY,
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    };

    const handleTextPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = textDragRef.current;
      if (!drag) return;
      e.stopPropagation();
      const nx = Math.max(
        6,
        Math.min(94, ((e.clientX - drag.rect.left - drag.offsetX) / drag.rect.width) * 100)
      );
      const ny = Math.max(
        6,
        Math.min(94, ((e.clientY - drag.rect.top - drag.offsetY) / drag.rect.height) * 100)
      );
      onMoveText(drag.id, Math.round(nx * 10) / 10, Math.round(ny * 10) / 10);
    };

    const handleTextPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!textDragRef.current) return;
      e.stopPropagation();
      textDragRef.current = null;
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }
    };

    const aspectClass = ratioCfg.previewCardClass;

    const bgStyle: React.CSSProperties =
      padState.canvasBg === 'transparent'
        ? {
            backgroundColor: '#1E293B',
            backgroundImage:
              'linear-gradient(45deg, rgba(255,255,255,0.08) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.08) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.08) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.08) 75%)',
            backgroundSize: '18px 18px',
            backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
          }
        : { backgroundColor: padState.canvasBg };

    const cursorClass =
      isHandMode || isSpaceHeld
        ? 'cursor-grab active:cursor-grabbing'
        : 'cursor-crosshair';

    return (
      <div className="flex w-full flex-col items-center gap-2.5">
        {/* Compact Floating Viewport Zoom & Pan Bar */}
        <div
          role="toolbar"
          aria-label="Canvas zoom and pan controls"
          className="flex w-full max-w-[420px] flex-wrap items-center justify-between gap-1.5 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)]/95 px-2 py-1.5 shadow-xs"
        >
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(z - 0.25))}
              disabled={zoom <= MIN_ZOOM}
              aria-label="Zoom out"
              title="Zoom Out (-)"
              className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text)] hover:border-[var(--iqc-accent)] disabled:opacity-40"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span
              aria-label="Current canvas zoom"
              className="min-w-[54px] text-center text-[12px] font-semibold tabular-nums text-[var(--iqc-accent-text)]"
            >
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(z + 0.25))}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoom in"
              title="Zoom In (+)"
              className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text)] hover:border-[var(--iqc-accent)] disabled:opacity-40"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleResetViewport}
              aria-label="Fit canvas to screen"
              title="Fit to Screen (100%)"
              className="inline-flex h-10 items-center gap-1 rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] px-2.5 text-[11.5px] font-semibold text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Fit
            </button>
          </div>

          <button
            type="button"
            aria-pressed={isHandMode}
            onClick={() => setIsHandMode((prev) => !prev)}
            title="Hand / Pan Tool (or hold Spacebar + drag)"
            className={`inline-flex h-10 items-center gap-1.5 rounded-[8px] border px-2.5 text-[12px] font-semibold transition-colors ${
              isHandMode || isSpaceHeld
                ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                : 'border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
            }`}
          >
            <Hand className="h-3.5 w-3.5" />
            Pan
          </button>
        </div>

        {/* Floating Selection Transform Action Bar (shown when a Box/Lasso selection is active) */}
        {hasActiveSelection && (
          <div
            role="toolbar"
            aria-label="Selection transform actions"
            className="flex w-full max-w-[420px] flex-wrap items-center justify-center gap-1.5 rounded-[12px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)]/70 px-2 py-1.5"
          >
            <button
              type="button"
              onClick={() => handleFlipSelection('h')}
              aria-label="Flip selection horizontally"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[11.5px] font-semibold text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
            >
              <FlipHorizontal2 className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
              Flip H
            </button>
            <button
              type="button"
              onClick={() => handleFlipSelection('v')}
              aria-label="Flip selection vertically"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[11.5px] font-semibold text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
            >
              <FlipVertical2 className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
              Flip V
            </button>
            <button
              type="button"
              onClick={handleDuplicateSelection}
              aria-label="Duplicate selection"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[11.5px] font-semibold text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
            >
              <Copy className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
              Duplicate
            </button>
            <button
              type="button"
              onClick={handleDeleteSelection}
              aria-label="Delete selected pixels"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-[8px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-2.5 text-[11.5px] font-semibold text-[var(--iqc-oxblood-text)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
            <button
              type="button"
              onClick={() => commitActiveSelection(true)}
              aria-label="Commit selection transform"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-[8px] bg-[var(--iqc-accent)] px-3 text-[11.5px] font-semibold text-[var(--iqc-on-accent)] hover:bg-[var(--iqc-accent-hover)]"
            >
              <Check className="h-3.5 w-3.5" />
              Done
            </button>
          </div>
        )}

        {/* Clipped Viewport Frame (supports smooth 50%–400% zoom & pan) */}
        <div
          ref={viewportRef}
          onWheel={handleWheelZoom}
          onContextMenu={!isPaid ? (e) => e.preventDefault() : undefined}
          onDragStart={!isPaid ? (e) => e.preventDefault() : undefined}
          draggable={false}
          className={`relative w-full overflow-hidden rounded-2xl shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)] ring-1 ring-[#E5C567]/45 select-none ${aspectClass}`}
          style={{ backgroundColor: '#0B1424' }}
        >
          <div
            ref={containerRef}
            data-artist-pad-canvas="true"
            onContextMenu={!isPaid ? (e) => e.preventDefault() : undefined}
            onDragStart={!isPaid ? (e) => e.preventDefault() : undefined}
            draggable={false}
            className="relative h-full w-full origin-center"
            style={{
              ...bgStyle,
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              willChange: zoom !== 1 || pan.x !== 0 || pan.y !== 0 ? 'transform' : undefined,
            }}
          >
            {/* Optional Tracing / Reference Image Guide Layer (excluded from exports) */}
            {padState.tracingImageUrl && (
              <img
                src={padState.tracingImageUrl}
                alt="Tracing guide"
                draggable={false}
                className="pointer-events-none absolute inset-0 z-[1] h-full w-full object-contain select-none"
                style={{ opacity: padState.tracingOpacity / 100 }}
              />
            )}

            {/* Composited Multi-Layer Drawing Canvas (touch-action: none) */}
            <canvas
              ref={drawCanvasRef}
              width={canvasW}
              height={canvasH}
              aria-label="AI Artist Pad interactive multi-layer drawing canvas"
              draggable={false}
              onContextMenu={!isPaid ? (e) => e.preventDefault() : undefined}
              onDragStart={!isPaid ? (e) => e.preventDefault() : undefined}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              className={`absolute inset-0 z-[5] h-full w-full touch-none ${cursorClass}`}
            />

            {/* Rubber-Band Shape Preview Overlay Canvas */}
            <canvas
              ref={shapePreviewRef}
              width={canvasW}
              height={canvasH}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[6] h-full w-full"
            />

            {/* Strictly Non-Exporting Visual Guides Overlay Canvas (Grid, Safe Margin, Symmetry Axes) */}
            <canvas
              ref={guidesCanvasRef}
              width={canvasW}
              height={canvasH}
              data-artist-guides-overlay="true"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[8] h-full w-full"
            />

            {/* Strictly Non-Exporting Marching-Ants Selection & Transform Handles Overlay */}
            <canvas
              ref={selectionCanvasRef}
              width={canvasW}
              height={canvasH}
              data-artist-selection-overlay="true"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[9] h-full w-full"
            />

            {/* Separate Crisp Typed Text Layer (always on top of drawing layers so AI Enhance protects text) */}
            <div className="pointer-events-none absolute inset-0 z-[10]">
              {padState.textItems.map((item) => {
                const isSelected = padState.selectedTextId === item.id;
                const useGraphic = Boolean(item.useStylizedGraphic && item.stylizedImageUrl);
                const artisticCss = getArtistTextCssStyle(item.textStyle, item.color);
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Artist pad text: ${item.text}. Drag to move.`}
                    onPointerDown={(e) => handleTextPointerDown(e, item)}
                    onPointerMove={handleTextPointerMove}
                    onPointerUp={handleTextPointerUp}
                    onPointerCancel={handleTextPointerUp}
                    className={`pointer-events-auto absolute touch-none cursor-grab whitespace-pre-wrap px-2 py-1 text-center active:cursor-grabbing ${
                      isSelected
                        ? 'rounded-lg ring-2 ring-[#E5C567] ring-offset-1 ring-offset-transparent'
                        : ''
                    }`}
                    style={{
                      left: `${item.x}%`,
                      top: `${item.y}%`,
                      maxWidth: '94%',
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    {useGraphic && item.stylizedImageUrl ? (
                      <img
                        src={item.stylizedImageUrl}
                        alt={item.text}
                        draggable={false}
                        className="pointer-events-none block h-auto max-w-full select-none object-contain"
                        style={{
                          width: `${Math.min(440, Math.max(96, item.fontSize * 5.2))}px`,
                        }}
                      />
                    ) : (
                      <span
                        className="block break-words"
                        style={{
                          fontFamily: item.fontFamily,
                          fontSize: `${item.fontSize}px`,
                          fontWeight: item.fontWeight,
                          lineHeight: 1.18,
                          overflowWrap: 'break-word',
                          ...artisticCss,
                        }}
                      >
                        {item.text}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Existing Stripe Payment Preview Watermark Overlay (fixed over viewport, pointer-events: none, z-30) */}
          {!isPaid && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30 select-none overflow-hidden"
            >
              <div className="absolute -inset-[45%] flex flex-col justify-center gap-9 -rotate-[32deg]">
                {WATERMARK_ROWS.map((row) => (
                  <div
                    key={row}
                    className="flex shrink-0 items-center justify-center gap-8 whitespace-nowrap"
                    style={{
                      transform: row % 2 === 0 ? 'translateX(-28px)' : 'translateX(28px)',
                    }}
                  >
                    {Array.from({ length: 4 }, (_, col) => (
                      <span
                        key={col}
                        className="text-[12px] font-bold tracking-[0.22em] text-white/55 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]"
                      >
                        PREVIEW ONLY • UNLOCK TO DOWNLOAD
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
);
