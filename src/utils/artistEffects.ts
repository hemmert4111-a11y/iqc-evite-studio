import type { ArtistColorAdjustment, ArtistLayerFx } from '../types/artistPad';
import { hexToRgb } from './artistLayerEngine';

export const DEFAULT_COLOR_ADJUSTMENT: ArtistColorAdjustment = {
  hue: 0,
  saturation: 0,
  brightness: 0,
};

export function getDefaultLayerFx(): ArtistLayerFx {
  return {
    stickerOutline: {
      enabled: false,
      thickness: 14,
      color: '#FFFFFF',
    },
    dropShadow: {
      enabled: false,
      blur: 14,
      opacity: 45,
      distance: 10,
      color: '#000000',
    },
    outerGlow: {
      enabled: false,
      size: 18,
      intensity: 75,
      color: '#E5C567',
    },
  };
}

export function hasActiveLayerFx(fx?: ArtistLayerFx): boolean {
  if (!fx) return false;
  return Boolean(
    fx.stickerOutline.enabled || fx.dropShadow.enabled || fx.outerGlow.enabled
  );
}

export function hasColorAdjustment(adj?: ArtistColorAdjustment | null): boolean {
  if (!adj) return false;
  return adj.hue !== 0 || adj.saturation !== 0 || adj.brightness !== 0;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}

function hue2rgb(p: number, q: number, tInput: number): number {
  let t = tInput;
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

/**
 * Applies pixel-accurate Hue / Saturation / Brightness adjustment to a source canvas
 * and returns a new canvas (preserving exact pixel alpha).
 */
export function createColorAdjustedCanvas(
  srcCanvas: HTMLCanvasElement,
  adj: ArtistColorAdjustment
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = srcCanvas.width;
  out.height = srcCanvas.height;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return srcCanvas;

  ctx.drawImage(srcCanvas, 0, 0);
  if (!hasColorAdjustment(adj)) return out;

  const imgData = ctx.getImageData(0, 0, out.width, out.height);
  const d = imgData.data;
  const hueShift = adj.hue / 360;
  const satDelta = adj.saturation / 100;
  const lightDelta = adj.brightness / 100;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const [h, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
    let nh = (h + hueShift) % 1;
    if (nh < 0) nh += 1;
    const ns = Math.max(0, Math.min(1, s + satDelta));
    const nl = Math.max(0, Math.min(1, l + lightDelta * 0.5));
    const [nr, ng, nb] = hslToRgb(nh, ns, nl);
    d[i] = nr;
    d[i + 1] = ng;
    d[i + 2] = nb;
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

/**
 * Applies Hue / Saturation / Brightness permanently in-place onto `layerCanvas`.
 */
export function applyColorAdjustmentInPlace(
  layerCanvas: HTMLCanvasElement,
  adj: ArtistColorAdjustment
) {
  if (!hasColorAdjustment(adj)) return;
  const adjusted = createColorAdjustedCanvas(layerCanvas, adj);
  const ctx = layerCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  ctx.clearRect(0, 0, layerCanvas.width, layerCanvas.height);
  ctx.drawImage(adjusted, 0, 0);
}

function createSolidSilhouetteCanvas(
  srcCanvas: HTMLCanvasElement,
  fillColor: string
): HTMLCanvasElement {
  const sil = document.createElement('canvas');
  sil.width = srcCanvas.width;
  sil.height = srcCanvas.height;
  const ctx = sil.getContext('2d');
  if (!ctx) return sil;
  ctx.drawImage(srcCanvas, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = fillColor;
  ctx.fillRect(0, 0, sil.width, sil.height);
  ctx.globalCompositeOperation = 'source-over';
  return sil;
}

function stampOutlineRing(
  ctx: CanvasRenderingContext2D,
  silhouette: HTMLCanvasElement,
  thickness: number
) {
  const r = Math.max(2, thickness);
  // Two concentric rings for thick outlines so there are zero interior gaps
  const rings = r > 14 ? [r * 0.55, r] : [r];
  for (const rad of rings) {
    const steps = Math.max(16, Math.min(32, Math.ceil(rad * 1.4)));
    for (let i = 0; i < steps; i += 1) {
      const angle = (i * Math.PI * 2) / steps;
      ctx.drawImage(
        silhouette,
        Math.cos(angle) * rad,
        Math.sin(angle) * rad
      );
    }
  }
}

/**
 * Renders a single layer with optional live color adjustment + non-destructive FX
 * (Die-Cut Sticker Outline, Outer Glow, Drop Shadow) onto an offscreen canvas.
 */
export function renderLayerWithEffects(
  sourceCanvas: HTMLCanvasElement,
  fx?: ArtistLayerFx,
  liveAdjustment?: ArtistColorAdjustment | null
): HTMLCanvasElement {
  const baseCanvas = hasColorAdjustment(liveAdjustment)
    ? createColorAdjustedCanvas(sourceCanvas, liveAdjustment!)
    : sourceCanvas;

  if (!hasActiveLayerFx(fx) || !fx) {
    return baseCanvas;
  }

  const w = baseCanvas.width;
  const h = baseCanvas.height;

  // Build combined "artwork + optional die-cut outline" shape first so shadow/glow hugs the sticker edge
  const shapeCanvas = document.createElement('canvas');
  shapeCanvas.width = w;
  shapeCanvas.height = h;
  const sCtx = shapeCanvas.getContext('2d');
  if (!sCtx) return baseCanvas;

  if (fx.stickerOutline.enabled && fx.stickerOutline.thickness > 0) {
    const sil = createSolidSilhouetteCanvas(baseCanvas, fx.stickerOutline.color);
    stampOutlineRing(sCtx, sil, fx.stickerOutline.thickness);
  }
  sCtx.drawImage(baseCanvas, 0, 0);

  // Final FX composite canvas
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return shapeCanvas;

  // 1. Drop Shadow
  if (fx.dropShadow.enabled) {
    const [r, g, b] = hexToRgb(fx.dropShadow.color);
    const a = Math.max(0, Math.min(1, fx.dropShadow.opacity / 100));
    ctx.save();
    ctx.shadowColor = `rgba(${r},${g},${b},${a.toFixed(3)})`;
    ctx.shadowBlur = Math.max(0, fx.dropShadow.blur * 1.4);
    ctx.shadowOffsetX = fx.dropShadow.distance * 0.65;
    ctx.shadowOffsetY = fx.dropShadow.distance;
    ctx.drawImage(shapeCanvas, 0, 0);
    ctx.restore();
  }

  // 2. Outer Glow
  if (fx.outerGlow.enabled) {
    const [r, g, b] = hexToRgb(fx.outerGlow.color);
    const a = Math.max(0.1, Math.min(1, fx.outerGlow.intensity / 100));
    const glowSil = createSolidSilhouetteCanvas(shapeCanvas, fx.outerGlow.color);
    ctx.save();
    ctx.shadowColor = `rgba(${r},${g},${b},${a.toFixed(3)})`;
    ctx.shadowBlur = Math.max(4, fx.outerGlow.size * 1.6);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.globalAlpha = a * 0.85;
    ctx.drawImage(glowSil, 0, 0);
    ctx.drawImage(glowSil, 0, 0);
    ctx.restore();
  }

  // 3. Crisp Sticker Outline + Artwork on top
  ctx.drawImage(shapeCanvas, 0, 0);
  return out;
}
