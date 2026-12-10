import type { ArtistStampConfig } from '../types/artistPad';
import type { SavedCustomElement } from '../types/evite';

export interface BuiltInStampDef {
  id: string;
  label: string;
}

export const BUILTIN_STATIONERY_STAMPS: BuiltInStampDef[] = [
  { id: 'leaf', label: 'Botanical Leaf' },
  { id: 'rosebud', label: 'Rosebud' },
  { id: 'sparkle', label: 'Sparkle Star' },
  { id: 'wax-heart', label: 'Wax Heart' },
  { id: 'confetti', label: 'Confetti' },
  { id: 'flourish', label: 'Flourish' },
  { id: 'snowflake', label: 'Snowflake' },
];

export interface SavedUserStampItem {
  id: string;
  name: string;
  imageUrl: string;
  source: 'sticker' | 'element' | 'layer';
}

export function loadSavedUserStampsFromStorage(): SavedUserStampItem[] {
  const results: SavedUserStampItem[] = [];
  const readKey = (key: string, source: 'sticker' | 'element') => {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw) as SavedCustomElement[];
      if (!Array.isArray(parsed)) return;
      for (const item of parsed) {
        if (item?.elementUrl && item.mediaType !== 'video') {
          results.push({
            id: `${source}-${item.id}`,
            name: item.name || (source === 'sticker' ? 'Saved Sticker' : 'Saved Element'),
            imageUrl: item.elementUrl,
            source,
          });
        }
      }
    } catch {
      // Ignore invalid storage
    }
  };

  readKey('iqc_saved_stickers', 'sticker');
  readKey('iqc_saved_elements', 'element');
  return results;
}

// Cache loaded HTMLImageElements for custom stamp URLs
const stampImageCache = new Map<string, HTMLImageElement>();

export function getOrLoadStampImage(
  url: string,
  onReady?: () => void
): HTMLImageElement | null {
  const cached = stampImageCache.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }
  if (!cached) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      onReady?.();
    };
    img.src = url;
    stampImageCache.set(url, img);
  }
  return null;
}

/**
 * Draws a crisp built-in stationery stamp centered at (0, 0) within `size` px.
 */
export function drawBuiltInStampCentered(
  ctx: CanvasRenderingContext2D,
  stampId: string,
  size: number,
  color: string
) {
  const r = size / 2;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stampId === 'leaf') {
    // Elegant botanical leaf with center vein
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.72, -r * 0.45, r * 0.68, r * 0.45, 0, r * 0.85);
    ctx.bezierCurveTo(-r * 0.68, r * 0.45, -r * 0.72, -r * 0.45, 0, -r);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = Math.max(1.5, size * 0.045);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.68);
    ctx.lineTo(0, r * 0.75);
    ctx.moveTo(0, -r * 0.2);
    ctx.lineTo(r * 0.26, -r * 0.42);
    ctx.moveTo(0, r * 0.12);
    ctx.lineTo(-r * 0.28, -r * 0.1);
    ctx.stroke();
    ctx.restore();
  } else if (stampId === 'rosebud') {
    // Layered minimalist rosebud petals
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = Math.max(1.8, size * 0.065);
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 3.6; a += 0.15) {
      const sr = (a / (Math.PI * 3.6)) * r * 0.64;
      const sx = Math.cos(a) * sr;
      const sy = Math.sin(a) * sr;
      if (a === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();
  } else if (stampId === 'sparkle') {
    // Crisp 4-point diamond star + tiny side glints
    const inner = r * 0.22;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const rad = i % 2 === 0 ? r : inner;
      const angle = (i * Math.PI) / 4;
      const px = Math.cos(angle) * rad;
      const py = Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.65, -r * 0.62, r * 0.12, 0, Math.PI * 2);
    ctx.arc(-r * 0.62, r * 0.58, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  } else if (stampId === 'wax-heart') {
    // Classic stationery heart
    ctx.beginPath();
    ctx.moveTo(0, r * 0.85);
    ctx.bezierCurveTo(-r * 1.15, r * 0.15, -r * 0.95, -r * 0.9, 0, -r * 0.28);
    ctx.bezierCurveTo(r * 0.95, -r * 0.9, r * 1.15, r * 0.15, 0, r * 0.85);
    ctx.closePath();
    ctx.fill();
  } else if (stampId === 'confetti') {
    // Celebratory cluster of ribbon & dot confetti
    ctx.save();
    ctx.rotate(-0.35);
    ctx.fillRect(-r * 0.65, -r * 0.25, r * 0.72, r * 0.28);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(r * 0.42, -r * 0.32, r * 0.22, 0, Math.PI * 2);
    ctx.arc(-r * 0.15, r * 0.45, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(r * 0.35, r * 0.35);
    ctx.rotate(0.5);
    ctx.fillRect(-r * 0.28, -r * 0.1, r * 0.56, r * 0.2);
    ctx.restore();
  } else if (stampId === 'flourish') {
    // Calligraphic S-curve swirl
    ctx.lineWidth = Math.max(2.2, size * 0.09);
    ctx.beginPath();
    ctx.moveTo(-r * 0.82, r * 0.35);
    ctx.bezierCurveTo(-r * 0.4, -r * 0.75, r * 0.4, r * 0.75, r * 0.82, -r * 0.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-r * 0.78, r * 0.38, r * 0.14, 0, Math.PI * 2);
    ctx.arc(r * 0.78, -r * 0.38, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Snowflake (6-arm geometric crystal)
    ctx.lineWidth = Math.max(2, size * 0.075);
    for (let i = 0; i < 6; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r * 0.9);
      ctx.moveTo(0, -r * 0.52);
      ctx.lineTo(-r * 0.22, -r * 0.72);
      ctx.moveTo(0, -r * 0.52);
      ctx.lineTo(r * 0.22, -r * 0.72);
      ctx.stroke();
      ctx.restore();
    }
  }
}

let stampTintScratch: HTMLCanvasElement | null = null;

function drawTintedImageCentered(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  size: number,
  tintColor: string | null
) {
  const aspect = (img.naturalWidth || 1) / Math.max(1, img.naturalHeight || 1);
  const drawW = aspect >= 1 ? size : size * aspect;
  const drawH = aspect >= 1 ? size / aspect : size;

  if (!tintColor) {
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    return;
  }

  const dim = Math.max(8, Math.ceil(Math.max(drawW, drawH)));
  if (!stampTintScratch) {
    stampTintScratch = document.createElement('canvas');
  }
  if (stampTintScratch.width !== dim || stampTintScratch.height !== dim) {
    stampTintScratch.width = dim;
    stampTintScratch.height = dim;
  }
  const sCtx = stampTintScratch.getContext('2d');
  if (!sCtx) {
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    return;
  }

  sCtx.clearRect(0, 0, dim, dim);
  sCtx.globalCompositeOperation = 'source-over';
  sCtx.drawImage(img, (dim - drawW) / 2, (dim - drawH) / 2, drawW, drawH);
  sCtx.globalCompositeOperation = 'source-in';
  sCtx.fillStyle = tintColor;
  sCtx.fillRect(0, 0, dim, dim);
  sCtx.globalCompositeOperation = 'source-over';

  ctx.drawImage(stampTintScratch, -dim / 2, -dim / 2, dim, dim);
}

/**
 * Renders a stamp at `(x, y)` on `ctx`, honoring Alpha Lock, Opacity, Size Jitter,
 * Random Rotation, and Active Color Tinting.
 */
export function renderStampAtPoint(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    config: ArtistStampConfig;
    color: string;
    opacity: number;
    canvasW: number;
    alphaLock: boolean;
    rotationRad: number;
    sizeMultiplier: number;
  }
) {
  const { x, y, config, color, opacity, canvasW, alphaLock, rotationRad, sizeMultiplier } =
    opts;
  const scaleFactor = canvasW / 376;
  const finalSize = Math.max(12, config.size * scaleFactor * sizeMultiplier);
  const alpha = Math.max(0.05, Math.min(1, opacity / 100));

  ctx.save();
  if (alphaLock) {
    ctx.globalCompositeOperation = 'source-atop';
  }
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rotationRad);

  if (config.activeStampId === 'custom' && config.customImageUrl) {
    const img = getOrLoadStampImage(config.customImageUrl);
    if (img) {
      drawTintedImageCentered(
        ctx,
        img,
        finalSize,
        config.tintWithColor ? color : null
      );
    }
  } else {
    drawBuiltInStampCentered(ctx, config.activeStampId, finalSize, color);
  }

  ctx.restore();
}

/**
 * Generates a small preview data URL for a built-in stamp button.
 */
const builtinPreviewCache = new Map<string, string>();

export function getBuiltInStampPreviewUrl(stampId: string): string {
  const cached = builtinPreviewCache.get(stampId);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  ctx.translate(32, 32);
  drawBuiltInStampCentered(ctx, stampId, 46, '#E5C567');
  const url = c.toDataURL('image/png');
  builtinPreviewCache.set(stampId, url);
  return url;
}
