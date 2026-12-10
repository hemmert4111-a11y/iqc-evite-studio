import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import type { AspectRatioMode } from '../types/evite';
import type {
  ArtistBlendMode,
  ArtistLayerMeta,
  ArtistPadCanvasHandle,
  ArtistPadState,
  ArtistTextItem,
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
} from '../utils/artistSymmetry';

interface ArtistPadCanvasProps {
  aspectRatio: AspectRatioMode;
  padState: ArtistPadState;
  isPaid: boolean;
  onPickColor: (hex: string) => void;
  onSelectText: (id: string | null) => void;
  onMoveText: (id: string, x: number, y: number) => void;
  onHistoryChange: (canUndo: boolean, canRedo: boolean) => void;
  onRestoreLayerState: (layers: ArtistLayerMeta[], activeLayerId: string) => void;
  onLayerThumbnailsChange: (thumbs: Record<string, string>) => void;
}

interface LayerHistorySnapshot {
  layers: ArtistLayerMeta[];
  activeLayerId: string;
  pixels: Record<string, ImageData>;
}

const WATERMARK_ROWS = Array.from({ length: 11 }, (_, i) => i);
const MAX_HISTORY = 20;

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
    const canvasW = 900;
    const canvasH = aspectRatio === '9:16' ? 1600 : 1260;

    const containerRef = useRef<HTMLDivElement>(null);
    const drawCanvasRef = useRef<HTMLCanvasElement>(null);
    const shapePreviewRef = useRef<HTMLCanvasElement>(null);
    const guidesCanvasRef = useRef<HTMLCanvasElement>(null);

    // Offscreen pixel buffers keyed by layer ID
    const layerCanvasesRef = useRef<Map<string, HTMLCanvasElement>>(new Map());

    const historyRef = useRef<LayerHistorySnapshot[]>([]);
    const historyIndexRef = useRef<number>(-1);

    const isDrawingRef = useRef(false);
    const lastPtRef = useRef<{ x: number; y: number } | null>(null);
    const midPtRef = useRef<{ x: number; y: number } | null>(null);
    const lastTimeRef = useRef<number>(0);
    const shapeStartRef = useRef<{ x: number; y: number } | null>(null);

    const textDragRef = useRef<{
      id: string;
      rect: DOMRect;
      offsetX: number;
      offsetY: number;
    } | null>(null);

    const padStateRef = useRef(padState);
    padStateRef.current = padState;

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
          { clearFirst: true }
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
          layers: layers.map((l) => ({ ...l })),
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

    const applySnapshot = useCallback(
      (snap: LayerHistorySnapshot) => {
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

    // Recomposite display canvas whenever layer metadata (order, opacity, visibility, blendMode) changes
    useEffect(() => {
      for (const layer of padState.layers) {
        ensureLayerCanvas(layer.id);
      }
      recompositeDisplay(padState.layers);
      emitThumbnails(padState.layers);
    }, [padState.layers, ensureLayerCanvas, recompositeDisplay, emitThumbnails]);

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
          // Clear all layers cleanly
          for (const layer of padStateRef.current.layers) {
            const lc = ensureLayerCanvas(layer.id);
            lc.getContext('2d')?.clearRect(0, 0, canvasW, canvasH);
          }
          recompositeDisplay();
          pushSnapshot();
        },
        clearLayer: (layerId?: string) => {
          const targetId = layerId ?? padStateRef.current.activeLayerId;
          const lc = ensureLayerCanvas(targetId);
          lc.getContext('2d')?.clearRect(0, 0, canvasW, canvasH);
          recompositeDisplay();
          pushSnapshot();
        },
        duplicateLayer: (sourceId: string, newId: string) => {
          const src = ensureLayerCanvas(sourceId);
          const dup = createOffscreenLayerCanvas(canvasW, canvasH);
          dup.getContext('2d')?.drawImage(src, 0, 0, canvasW, canvasH);
          layerCanvasesRef.current.set(newId, dup);
        },
        deleteLayer: (layerId: string) => {
          layerCanvasesRef.current.delete(layerId);
        },
        mergeLayerDown: (
          topLayerId: string,
          bottomLayerId: string,
          topOpacity: number,
          topBlendMode: ArtistBlendMode
        ) => {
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
        getDrawingLayerDataUrl: () => {
          // Composite visible drawing layers over pure #FFFFFF so Gemini AI Enhance sees crisp strokes (zero text!)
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
            { clearFirst: true, backgroundFill: '#FFFFFF' }
          );
          return temp.toDataURL('image/png');
        },
        drawImageOntoDrawingLayer: async (
          dataUrl: string,
          clearFirst = true,
          targetLayerId?: string
        ) => {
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

          // 1. Optional Paper Background + all visible drawing layers (with opacity & blend modes)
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
            }
          );

          // 2. Separate crisp typed text layer on top
          const previewW = containerRef.current?.getBoundingClientRect().width || 376;
          const textScale = out.width / previewW;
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
        ensureLayerCanvas,
        pushSnapshot,
        recompositeDisplay,
      ]
    );

    const getActiveLayerMeta = (): ArtistLayerMeta | null => {
      const { layers, activeLayerId } = padStateRef.current;
      return layers.find((l) => l.id === activeLayerId) ?? layers[0] ?? null;
    };

    const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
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
      p0: { x: number; y: number },
      p1: { x: number; y: number },
      mid: { x: number; y: number },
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

    const drawMirroredShape = (
      ctx: CanvasRenderingContext2D,
      tool: 'line' | 'circle' | 'rectangle' | 'star',
      startPt: { x: number; y: number },
      endPt: { x: number; y: number },
      color: string,
      lineWidth: number,
      alpha: number,
      alphaLock: boolean
    ) => {
      const { symmetryMode, radialSpokes } = padStateRef.current;
      const starts = getSymmetryPoints(
        startPt,
        symmetryMode,
        canvasW,
        canvasH,
        radialSpokes
      );
      const ends = getSymmetryPoints(
        endPt,
        symmetryMode,
        canvasW,
        canvasH,
        radialSpokes
      );
      for (let i = 0; i < starts.length; i += 1) {
        const s = starts[i];
        const e = ends[i] ?? s;
        drawShapeOnContext(
          ctx,
          tool,
          s.x,
          s.y,
          e.x,
          e.y,
          color,
          lineWidth,
          alpha,
          alphaLock
        );
      }
    };

    const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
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
      if (!isDrawingRef.current) return;
      const rawPt = getCanvasPoint(e);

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
      if (!activeLayer || !lastPtRef.current || !midPtRef.current) return;
      const layerCanvas = ensureLayerCanvas(activeLayer.id);
      const layerCtx = layerCanvas.getContext('2d', { willReadFrequently: true });
      if (!layerCtx) return;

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

    const aspectClass =
      aspectRatio === '9:16'
        ? 'aspect-[9/16] max-w-[310px]'
        : 'aspect-[5/7] max-w-[376px]';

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

    return (
      <div className="flex w-full flex-col items-center">
        <div
          ref={containerRef}
          data-artist-pad-canvas="true"
          onContextMenu={!isPaid ? (e) => e.preventDefault() : undefined}
          className={`relative w-full overflow-hidden rounded-2xl shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)] ring-1 ring-[#E5C567]/45 select-none ${aspectClass}`}
          style={bgStyle}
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
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
            className="absolute inset-0 z-[5] h-full w-full touch-none cursor-crosshair"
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
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  {useGraphic && item.stylizedImageUrl ? (
                    <img
                      src={item.stylizedImageUrl}
                      alt={item.text}
                      draggable={false}
                      className="pointer-events-none block h-auto max-w-[260px] select-none object-contain"
                      style={{
                        width: `${Math.min(260, Math.max(96, item.fontSize * 6.2))}px`,
                      }}
                    />
                  ) : (
                    <span
                      className="block"
                      style={{
                        fontFamily: item.fontFamily,
                        fontSize: `${item.fontSize}px`,
                        fontWeight: item.fontWeight,
                        lineHeight: 1.18,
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

          {/* Existing Stripe Payment Preview Watermark Overlay (pointer-events: none, z-30) */}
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
