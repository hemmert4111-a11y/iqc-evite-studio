import type {
  ArtistBlendMode,
  ArtistColorAdjustment,
  ArtistLayerMeta,
} from '../types/artistPad';
import {
  hasActiveLayerFx,
  hasColorAdjustment,
  renderLayerWithEffects,
} from './artistEffects';
import {
  drawActiveSelectionOnContext,
  type ActiveSelection,
} from './artistSelection';

export const MAX_ARTIST_LAYERS = 10;

export const ARTIST_BLEND_MODE_OPTIONS: {
  value: ArtistBlendMode;
  label: string;
}[] = [
  { value: 'source-over', label: 'Normal' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'screen', label: 'Screen' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'darken', label: 'Darken' },
  { value: 'lighten', label: 'Lighten' },
  { value: 'soft-light', label: 'Soft Light' },
];

export function getBlendModeLabel(mode: ArtistBlendMode): string {
  return ARTIST_BLEND_MODE_OPTIONS.find((o) => o.value === mode)?.label ?? 'Normal';
}

export function createNewLayerMeta(existingLayers: ArtistLayerMeta[], customName?: string): ArtistLayerMeta {
  const id = `layer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  if (customName) {
    return {
      id,
      name: customName,
      visible: true,
      opacity: 100,
      blendMode: 'source-over',
      alphaLock: false,
    };
  }
  let num = existingLayers.length + 1;
  const usedNames = new Set(existingLayers.map((l) => l.name.toLowerCase()));
  while (usedNames.has(`layer ${num}`)) {
    num += 1;
  }
  return {
    id,
    name: `Layer ${num}`,
    visible: true,
    opacity: 100,
    blendMode: 'source-over',
    alphaLock: false,
  };
}

export function createOffscreenLayerCanvas(width: number, height: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c;
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [15, 28, 46];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toH = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toH(r)}${toH(g)}${toH(b)}`;
}

/**
 * Composites all visible layers bottom-to-top onto `targetCtx` with each layer's
 * opacity, blend mode, non-destructive FX, optional live color preview, and floating selection applied.
 */
export function compositeLayersToContext(
  targetCtx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layers: ArtistLayerMeta[],
  layerCanvases: Map<string, HTMLCanvasElement>,
  options?: {
    clearFirst?: boolean;
    backgroundFill?: string | null;
    liveColorPreview?: { layerId: string; adjustment: ArtistColorAdjustment } | null;
    activeSelection?: ActiveSelection | null;
  }
) {
  if (options?.clearFirst !== false) {
    targetCtx.clearRect(0, 0, width, height);
  }
  if (options?.backgroundFill && options.backgroundFill !== 'transparent') {
    targetCtx.save();
    targetCtx.globalAlpha = 1;
    targetCtx.globalCompositeOperation = 'source-over';
    targetCtx.fillStyle = options.backgroundFill;
    targetCtx.fillRect(0, 0, width, height);
    targetCtx.restore();
  }

  for (const layer of layers) {
    if (!layer.visible || layer.opacity <= 0) continue;
    const lc = layerCanvases.get(layer.id);
    if (!lc) continue;

    // If this layer has an active floating selection cutout, composite it onto a scratch copy first
    let layerSource = lc;
    if (options?.activeSelection && options.activeSelection.layerId === layer.id) {
      const merged = createOffscreenLayerCanvas(width, height);
      const mCtx = merged.getContext('2d');
      if (mCtx) {
        mCtx.drawImage(lc, 0, 0, width, height);
        drawActiveSelectionOnContext(mCtx, options.activeSelection);
        layerSource = merged;
      }
    }

    const liveAdj =
      options?.liveColorPreview && options.liveColorPreview.layerId === layer.id
        ? options.liveColorPreview.adjustment
        : null;

    const finalLayerCanvas =
      hasActiveLayerFx(layer.fx) || hasColorAdjustment(liveAdj)
        ? renderLayerWithEffects(layerSource, layer.fx, liveAdj)
        : layerSource;

    targetCtx.save();
    targetCtx.globalAlpha = Math.max(0, Math.min(1, layer.opacity / 100));
    targetCtx.globalCompositeOperation = layer.blendMode;
    targetCtx.drawImage(finalLayerCanvas, 0, 0, width, height);
    targetCtx.restore();
  }
}

/**
 * Merges `topCanvas` into `bottomCanvas` using the top layer's opacity & blend mode.
 */
export function mergeLayerCanvasDown(
  topCanvas: HTMLCanvasElement,
  bottomCanvas: HTMLCanvasElement,
  topOpacity: number,
  topBlendMode: ArtistBlendMode
) {
  const bCtx = bottomCanvas.getContext('2d', { willReadFrequently: true });
  if (!bCtx) return;
  bCtx.save();
  bCtx.globalAlpha = Math.max(0, Math.min(1, topOpacity / 100));
  bCtx.globalCompositeOperation = topBlendMode;
  bCtx.drawImage(topCanvas, 0, 0, bottomCanvas.width, bottomCanvas.height);
  bCtx.restore();
}

/**
 * Renders a small, fast thumbnail data URL for the Layers list preview.
 */
export function renderLayerThumbnail(
  layerCanvas: HTMLCanvasElement,
  thumbWidth = 64
): string {
  const aspect = layerCanvas.height / Math.max(1, layerCanvas.width);
  const thumbHeight = Math.max(1, Math.round(thumbWidth * aspect));
  const thumb = document.createElement('canvas');
  thumb.width = thumbWidth;
  thumb.height = thumbHeight;
  const ctx = thumb.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(layerCanvas, 0, 0, thumbWidth, thumbHeight);
  return thumb.toDataURL('image/png');
}

export function drawStarPath(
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

export function drawShapeOnContext(
  ctx: CanvasRenderingContext2D,
  tool: 'line' | 'circle' | 'rectangle' | 'star',
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  lineWidth: number,
  alpha: number,
  alphaLock = false
) {
  ctx.save();
  if (alphaLock) {
    ctx.globalCompositeOperation = 'source-atop';
  }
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

export function floodFillCanvas(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  fillHex: string,
  fillAlphaByte: number,
  alphaLock = false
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

  // If Alpha Lock is active, do not flood-fill transparent pixels
  if (alphaLock && sa === 0) return;

  const [fr, fg, fb] = hexToRgb(fillHex);
  const fa = alphaLock ? sa : fillAlphaByte;

  if (
    Math.abs(sr - fr) <= 4 &&
    Math.abs(sg - fg) <= 4 &&
    Math.abs(sb - fb) <= 4 &&
    Math.abs(sa - fa) <= 4
  ) {
    return;
  }

  const tolerance = 32;
  const matchesStart = (idx: number) => {
    if (alphaLock && data[idx + 3] === 0) return false;
    return (
      Math.abs(data[idx] - sr) <= tolerance &&
      Math.abs(data[idx + 1] - sg) <= tolerance &&
      Math.abs(data[idx + 2] - sb) <= tolerance &&
      Math.abs(data[idx + 3] - sa) <= tolerance
    );
  };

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
      data[idx + 3] = alphaLock ? data[idx + 3] : fa;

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
