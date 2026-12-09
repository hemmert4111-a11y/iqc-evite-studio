import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import type { AspectRatioMode } from '../types/evite';
import type {
  ArtistPadCanvasHandle,
  ArtistPadState,
  ArtistTextItem,
} from '../types/artistPad';
import {
  drawStyledArtistTextOnCanvas,
  getArtistTextCssStyle,
} from '../utils/artistTextStyles';

interface ArtistPadCanvasProps {
  aspectRatio: AspectRatioMode;
  padState: ArtistPadState;
  isPaid: boolean;
  onPickColor: (hex: string) => void;
  onSelectText: (id: string | null) => void;
  onMoveText: (id: string, x: number, y: number) => void;
  onHistoryChange: (canUndo: boolean, canRedo: boolean) => void;
}

const WATERMARK_ROWS = Array.from({ length: 11 }, (_, i) => i);
const MAX_HISTORY = 25;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [15, 28, 46];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toH = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toH(r)}${toH(g)}${toH(b)}`;
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawShapeOnContext(
  ctx: CanvasRenderingContext2D,
  tool: 'line' | 'circle' | 'rectangle' | 'star',
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  lineWidth: number,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (tool === 'line') {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  } else if (tool === 'rectangle') {
    ctx.strokeRect(
      Math.min(x0, x1),
      Math.min(y0, y1),
      Math.abs(x1 - x0),
      Math.abs(y1 - y0)
    );
  } else if (tool === 'circle') {
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const rx = Math.max(1, Math.abs(x1 - x0) / 2);
    const ry = Math.max(1, Math.abs(y1 - y0) / 2);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (tool === 'star') {
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const outerR = Math.max(4, Math.hypot(x1 - x0, y1 - y0) / 2);
    drawStarPath(ctx, cx, cy, outerR, outerR * 0.44);
    ctx.stroke();
  }

  ctx.restore();
}

function floodFillCanvas(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  fillHex: string,
  fillAlphaByte: number
) {
  const { width, height } = ctx.canvas;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sx >= width || sy < 0 || sy >= height) return;

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const startIdx = (sy * width + sx) * 4;
  const sr = data[startIdx];
  const sg = data[startIdx + 1];
  const sb = data[startIdx + 2];
  const sa = data[startIdx + 3];

  const [fr, fg, fb] = hexToRgb(fillHex);
  const fa = fillAlphaByte;

  if (
    Math.abs(sr - fr) <= 4 &&
    Math.abs(sg - fg) <= 4 &&
    Math.abs(sb - fb) <= 4 &&
    Math.abs(sa - fa) <= 4
  ) {
    return;
  }

  const tolerance = 32;
  const matchesStart = (idx: number) =>
    Math.abs(data[idx] - sr) <= tolerance &&
    Math.abs(data[idx + 1] - sg) <= tolerance &&
    Math.abs(data[idx + 2] - sb) <= tolerance &&
    Math.abs(data[idx + 3] - sa) <= tolerance;

  const visited = new Uint8Array(width * height);
  const stack: number[] = [sx, sy];

  while (stack.length > 0) {
    const y = stack.pop()!;
    const x = stack.pop()!;
    const pos = y * width + x;
    if (visited[pos]) continue;

    let lx = x;
    while (lx >= 0 && !visited[y * width + lx] && matchesStart((y * width + lx) * 4)) {
      lx -= 1;
    }
    lx += 1;

    let rx = x;
    while (rx < width && !visited[y * width + rx] && matchesStart((y * width + rx) * 4)) {
      rx += 1;
    }
    rx -= 1;

    for (let cx = lx; cx <= rx; cx += 1) {
      const cpos = y * width + cx;
      visited[cpos] = 1;
      const idx = cpos * 4;
      data[idx] = fr;
      data[idx + 1] = fg;
      data[idx + 2] = fb;
      data[idx + 3] = fa;

      if (y > 0) {
        const upPos = (y - 1) * width + cx;
        if (!visited[upPos] && matchesStart(upPos * 4)) {
          stack.push(cx, y - 1);
        }
      }
      if (y < height - 1) {
        const dnPos = (y + 1) * width + cx;
        if (!visited[dnPos] && matchesStart(dnPos * 4)) {
          stack.push(cx, y + 1);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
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
    },
    ref
  ) {
    const canvasW = 900;
    const canvasH = aspectRatio === '9:16' ? 1600 : 1260;

    const containerRef = useRef<HTMLDivElement>(null);
    const drawCanvasRef = useRef<HTMLCanvasElement>(null);
    const shapePreviewRef = useRef<HTMLCanvasElement>(null);

    const historyRef = useRef<ImageData[]>([]);
    const historyIndexRef = useRef<number>(-1);

    const isDrawingRef = useRef(false);
    const lastPtRef = useRef<{ x: number; y: number } | null>(null);
    const midPtRef = useRef<{ x: number; y: number } | null>(null);
    const shapeStartRef = useRef<{ x: number; y: number } | null>(null);

    const textDragRef = useRef<{
      id: string;
      rect: DOMRect;
      offsetX: number;
      offsetY: number;
    } | null>(null);

    const onHistoryChangeRef = useRef(onHistoryChange);
    onHistoryChangeRef.current = onHistoryChange;

    const notifyHistory = useCallback(() => {
      onHistoryChangeRef.current(
        historyIndexRef.current > 0,
        historyIndexRef.current < historyRef.current.length - 1
      );
    }, []);

    const pushSnapshot = useCallback(() => {
      const canvas = drawCanvasRef.current;
      const ctx = canvas?.getContext('2d', { willReadFrequently: true });
      if (!canvas || !ctx) return;
      const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const next = historyRef.current.slice(0, historyIndexRef.current + 1);
      next.push(snap);
      if (next.length > MAX_HISTORY) {
        next.shift();
      }
      historyRef.current = next;
      historyIndexRef.current = next.length - 1;
      notifyHistory();
    }, [notifyHistory]);

    // Initialize blank canvas snapshot on mount / aspect ratio change
    useEffect(() => {
      const canvas = drawCanvasRef.current;
      const ctx = canvas?.getContext('2d', { willReadFrequently: true });
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const initial = ctx.getImageData(0, 0, canvas.width, canvas.height);
      historyRef.current = [initial];
      historyIndexRef.current = 0;
      notifyHistory();
    }, [canvasW, canvasH, notifyHistory]);

    useImperativeHandle(
      ref,
      () => ({
        undo: () => {
          if (historyIndexRef.current <= 0) return;
          const canvas = drawCanvasRef.current;
          const ctx = canvas?.getContext('2d', { willReadFrequently: true });
          if (!canvas || !ctx) return;
          historyIndexRef.current -= 1;
          ctx.putImageData(historyRef.current[historyIndexRef.current], 0, 0);
          notifyHistory();
        },
        redo: () => {
          if (historyIndexRef.current >= historyRef.current.length - 1) return;
          const canvas = drawCanvasRef.current;
          const ctx = canvas?.getContext('2d', { willReadFrequently: true });
          if (!canvas || !ctx) return;
          historyIndexRef.current += 1;
          ctx.putImageData(historyRef.current[historyIndexRef.current], 0, 0);
          notifyHistory();
        },
        clearCanvas: () => {
          const canvas = drawCanvasRef.current;
          const ctx = canvas?.getContext('2d', { willReadFrequently: true });
          if (!canvas || !ctx) return;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          pushSnapshot();
        },
        getDrawingLayerDataUrl: () => {
          const canvas = drawCanvasRef.current;
          if (!canvas) return '';
          // Composite drawing layer over pure white so Gemini AI Enhance sees crisp strokes (zero text!)
          const temp = document.createElement('canvas');
          temp.width = canvas.width;
          temp.height = canvas.height;
          const tctx = temp.getContext('2d');
          if (!tctx) return canvas.toDataURL('image/png');
          tctx.fillStyle = '#FFFFFF';
          tctx.fillRect(0, 0, temp.width, temp.height);
          tctx.drawImage(canvas, 0, 0);
          return temp.toDataURL('image/png');
        },
        drawImageOntoDrawingLayer: async (dataUrl: string, clearFirst = true) => {
          const canvas = drawCanvasRef.current;
          const ctx = canvas?.getContext('2d', { willReadFrequently: true });
          if (!canvas || !ctx) return;
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.crossOrigin = 'anonymous';
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('Could not load artwork onto pad.'));
            el.src = dataUrl;
          });
          if (clearFirst) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
          }
          const scale = Math.min(
            canvas.width / Math.max(1, img.naturalWidth),
            canvas.height / Math.max(1, img.naturalHeight)
          );
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
          pushSnapshot();
        },
        exportCompositePng: async (includeBackground: boolean) => {
          const canvas = drawCanvasRef.current;
          if (!canvas) return '';
          const out = document.createElement('canvas');
          out.width = canvas.width;
          out.height = canvas.height;
          const ctx = out.getContext('2d');
          if (!ctx) return '';

          if (includeBackground && padState.canvasBg !== 'transparent') {
            ctx.fillStyle = padState.canvasBg;
            ctx.fillRect(0, 0, out.width, out.height);
          }

          // 1. Freehand drawing layer
          ctx.drawImage(canvas, 0, 0);

          // 2. Separate crisp typed text layer (styled finishes or AI-stylized transparent PNG)
          const previewW = containerRef.current?.getBoundingClientRect().width || 376;
          const textScale = out.width / previewW;
          for (const item of padState.textItems) {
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
                const targetW = Math.min(out.width * 0.85, Math.max(180, item.fontSize * textScale * 6.5));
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
      [notifyHistory, padState.canvasBg, padState.textItems, pushSnapshot]
    );

    const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = drawCanvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
      };
    };

    const strokeSegment = (
      ctx: CanvasRenderingContext2D,
      p0: { x: number; y: number },
      p1: { x: number; y: number },
      mid: { x: number; y: number },
      pressure: number
    ) => {
      const { tool, color, brushSize, opacity } = padState;
      const scaleFactor = canvasW / 376;
      const effectiveSize = Math.max(
        1.5,
        brushSize * scaleFactor * (pressure > 0 && pressure !== 0.5 ? 0.55 + pressure * 0.9 : 1)
      );
      const alpha = Math.max(0.05, Math.min(1, opacity / 100));

      ctx.save();
      if (tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.lineWidth = effectiveSize * 1.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(p1.x, p1.y, mid.x, mid.y);
        ctx.stroke();
      } else if (tool === 'airbrush') {
        const dist = Math.hypot(mid.x - p0.x, mid.y - p0.y);
        const steps = Math.max(1, Math.ceil(dist / Math.max(2, effectiveSize * 0.25)));
        const [r, g, b] = hexToRgb(color);
        const rad = effectiveSize * 1.35;
        for (let i = 0; i <= steps; i += 1) {
          const t = i / steps;
          const x = p0.x + (mid.x - p0.x) * t;
          const y = p0.y + (mid.y - p0.y) * t;
          const grad = ctx.createRadialGradient(x, y, 0, x, y, rad);
          grad.addColorStop(0, `rgba(${r},${g},${b},${(alpha * 0.22).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(${r},${g},${b},${(alpha * 0.09).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tool === 'calligraphy') {
        const dist = Math.hypot(mid.x - p0.x, mid.y - p0.y);
        const steps = Math.max(1, Math.ceil(dist / 2));
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1.5, effectiveSize * 0.26);
        ctx.lineCap = 'butt';
        const nibHalf = effectiveSize * 0.65;
        const cos45 = 0.7071;
        for (let i = 0; i <= steps; i += 1) {
          const t = i / steps;
          const x = p0.x + (mid.x - p0.x) * t;
          const y = p0.y + (mid.y - p0.y) * t;
          ctx.beginPath();
          ctx.moveTo(x - nibHalf * cos45, y + nibHalf * cos45);
          ctx.lineTo(x + nibHalf * cos45, y - nibHalf * cos45);
          ctx.stroke();
        }
      } else if (tool === 'marker') {
        ctx.globalAlpha = alpha * 0.32;
        ctx.strokeStyle = color;
        ctx.lineWidth = effectiveSize * 1.7;
        ctx.lineCap = 'square';
        ctx.lineJoin = 'bevel';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(mid.x, mid.y);
        ctx.stroke();
      } else if (tool === 'pencil') {
        ctx.globalAlpha = alpha * 0.72;
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1.5, effectiveSize * 0.55);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(p1.x, p1.y, mid.x, mid.y);
        ctx.stroke();
      } else {
        // Smooth Ink Pen
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = effectiveSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(p1.x, p1.y, mid.x, mid.y);
        ctx.stroke();
      }
      ctx.restore();
    };

    const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const canvas = drawCanvasRef.current;
      const ctx = canvas?.getContext('2d', { willReadFrequently: true });
      if (!canvas || !ctx) return;

      onSelectText(null);
      const pt = getCanvasPoint(e);

      if (padState.tool === 'eyedropper') {
        const pixel = ctx.getImageData(
          Math.max(0, Math.min(canvas.width - 1, Math.floor(pt.x))),
          Math.max(0, Math.min(canvas.height - 1, Math.floor(pt.y))),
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

      if (padState.tool === 'bucket') {
        floodFillCanvas(
          ctx,
          pt.x,
          pt.y,
          padState.color,
          Math.round((padState.opacity / 100) * 255)
        );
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
      strokeSegment(ctx, pt, pt, { x: pt.x + 0.1, y: pt.y + 0.1 }, e.pressure);
    };

    const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!isDrawingRef.current) return;
      const pt = getCanvasPoint(e);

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
          drawShapeOnContext(
            pCtx,
            padState.tool,
            shapeStartRef.current.x,
            shapeStartRef.current.y,
            pt.x,
            pt.y,
            padState.color,
            Math.max(2, padState.brushSize * (canvasW / 376)),
            padState.opacity / 100
          );
        }
        return;
      }

      const canvas = drawCanvasRef.current;
      const ctx = canvas?.getContext('2d', { willReadFrequently: true });
      if (!canvas || !ctx || !lastPtRef.current || !midPtRef.current) return;

      const newMid = {
        x: (lastPtRef.current.x + pt.x) / 2,
        y: (lastPtRef.current.y + pt.y) / 2,
      };
      strokeSegment(ctx, midPtRef.current, lastPtRef.current, newMid, e.pressure);
      lastPtRef.current = pt;
      midPtRef.current = newMid;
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

      if (
        shapeStartRef.current &&
        (padState.tool === 'line' ||
          padState.tool === 'circle' ||
          padState.tool === 'rectangle' ||
          padState.tool === 'star')
      ) {
        const pt = getCanvasPoint(e);
        const canvas = drawCanvasRef.current;
        const ctx = canvas?.getContext('2d', { willReadFrequently: true });
        if (canvas && ctx) {
          drawShapeOnContext(
            ctx,
            padState.tool,
            shapeStartRef.current.x,
            shapeStartRef.current.y,
            pt.x,
            pt.y,
            padState.color,
            Math.max(2, padState.brushSize * (canvasW / 376)),
            padState.opacity / 100
          );
        }
        const pCanvas = shapePreviewRef.current;
        pCanvas?.getContext('2d')?.clearRect(0, 0, pCanvas.width, pCanvas.height);
        shapeStartRef.current = null;
        pushSnapshot();
        return;
      }

      lastPtRef.current = null;
      midPtRef.current = null;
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

          {/* Main Interactive Freehand Drawing Canvas (touch-action: none) */}
          <canvas
            ref={drawCanvasRef}
            width={canvasW}
            height={canvasH}
            aria-label="AI Artist Pad interactive drawing canvas"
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

          {/* Separate Crisp Typed Text Layer (isolated from drawing layer so AI Enhance never warps text) */}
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
