import type { ArtistToolId } from '../types/artistPad';
import { hexToRgb } from './artistLayerEngine';
import type { Point2D } from './artistSymmetry';

/**
 * Applies weighted real-time StreamLine smoothing.
 * stabilizer = 0 -> instant raw point.
 * stabilizer = 100 -> very smooth gliding curve.
 */
export function applyStrokeStabilizer(
  prev: Point2D,
  target: Point2D,
  stabilizerPct: number
): Point2D {
  const clamped = Math.max(0, Math.min(100, stabilizerPct));
  if (clamped <= 0) return target;
  // Map 0..100 to smoothing blend alpha 1.0 .. 0.14
  const weight = 1 - (clamped / 100) * 0.86;
  return {
    x: prev.x + (target.x - prev.x) * weight,
    y: prev.y + (target.y - prev.y) * weight,
  };
}

/**
 * Computes stroke width factoring in Apple Pencil / stylus pressure when available,
 * or smooth speed-based tapering for mouse/touch when `pressureTaper` is enabled.
 */
export function computeEffectiveBrushSize(params: {
  tool: ArtistToolId;
  brushSize: number;
  canvasW: number;
  pressure: number;
  speedPxPerMs: number;
  pressureTaper: boolean;
}): number {
  const { tool, brushSize, canvasW, pressure, speedPxPerMs, pressureTaper } = params;
  const scaleFactor = canvasW / 376;
  const base = brushSize * scaleFactor;

  if (!pressureTaper) {
    return Math.max(1.5, base);
  }

  // Use real stylus pressure when present (non-default mouse value of 0 or 0.5)
  if (pressure > 0 && Math.abs(pressure - 0.5) > 0.01) {
    const minMul = tool === 'ink' || tool === 'calligraphy' ? 0.35 : 0.55;
    const maxMul = tool === 'ink' || tool === 'calligraphy' ? 1.35 : 1.15;
    return Math.max(1.5, base * (minMul + pressure * (maxMul - minMul)));
  }

  // Fallback for mouse / finger: smooth speed-based taper (faster = crisper & thinner)
  const clampedSpeed = Math.max(0, Math.min(3.5, speedPxPerMs));
  const taperStrength = tool === 'ink' || tool === 'calligraphy' ? 0.55 : 0.25;
  const speedMul = 1.12 - (clampedSpeed / 3.5) * taperStrength;
  return Math.max(1.5, base * speedMul);
}

function drawFourPointSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
) {
  const inner = radius * 0.24;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? radius : inner;
    const angle = (i * Math.PI) / 4;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function tintRgb(
  r: number,
  g: number,
  b: number,
  lightenAmount: number
): [number, number, number] {
  return [
    Math.min(255, Math.round(r + (255 - r) * lightenAmount)),
    Math.min(255, Math.round(g + (255 - g) * lightenAmount)),
    Math.min(255, Math.round(b + (255 - b) * lightenAmount)),
  ];
}

// Reusable scratch canvas for Smudge / Blend brush so we don't allocate per frame
let smudgeScratchCanvas: HTMLCanvasElement | null = null;

function getSmudgeScratch(size: number): HTMLCanvasElement {
  const dim = Math.max(8, Math.ceil(size));
  if (!smudgeScratchCanvas) {
    smudgeScratchCanvas = document.createElement('canvas');
  }
  if (smudgeScratchCanvas.width !== dim || smudgeScratchCanvas.height !== dim) {
    smudgeScratchCanvas.width = dim;
    smudgeScratchCanvas.height = dim;
  }
  return smudgeScratchCanvas;
}

export interface BrushSegmentOptions {
  tool: ArtistToolId;
  color: string;
  effectiveSize: number;
  opacity: number; // 0 - 100
  alphaLock: boolean;
  p0: Point2D;
  p1: Point2D;
  mid: Point2D;
}

/**
 * Renders a single brush segment onto `ctx`, supporting all 8 Pro Brushes + Eraser
 * and strictly respecting Alpha Lock (`source-atop`).
 */
export function renderBrushSegment(
  ctx: CanvasRenderingContext2D,
  opts: BrushSegmentOptions
) {
  const { tool, color, effectiveSize, opacity, alphaLock, p0, p1, mid } = opts;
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
    ctx.restore();
    return;
  }

  if (alphaLock) {
    ctx.globalCompositeOperation = 'source-atop';
  }

  if (tool === 'smudge') {
    // Softly sample existing pixels around p0 and push/blend them along the stroke
    const radius = Math.max(6, effectiveSize * 1.15);
    const dia = Math.ceil(radius * 2);
    const scratch = getSmudgeScratch(dia);
    const sCtx = scratch.getContext('2d');
    if (sCtx) {
      const dist = Math.hypot(mid.x - p0.x, mid.y - p0.y);
      const steps = Math.max(1, Math.ceil(dist / Math.max(2, radius * 0.28)));
      const blendStrength = Math.max(0.12, Math.min(0.75, alpha * 0.52));

      for (let i = 0; i < steps; i += 1) {
        const t0 = i / steps;
        const t1 = (i + 1) / steps;
        const sx = p0.x + (mid.x - p0.x) * t0;
        const sy = p0.y + (mid.y - p0.y) * t0;
        const dx = p0.x + (mid.x - p0.x) * t1;
        const dy = p0.y + (mid.y - p0.y) * t1;

        sCtx.clearRect(0, 0, dia, dia);
        sCtx.save();
        sCtx.globalCompositeOperation = 'source-over';
        sCtx.drawImage(
          ctx.canvas,
          sx - radius,
          sy - radius,
          dia,
          dia,
          0,
          0,
          dia,
          dia
        );
        // Apply soft circular feather mask
        sCtx.globalCompositeOperation = 'destination-in';
        const maskGrad = sCtx.createRadialGradient(
          radius,
          radius,
          radius * 0.1,
          radius,
          radius,
          radius
        );
        maskGrad.addColorStop(0, 'rgba(0,0,0,1)');
        maskGrad.addColorStop(0.65, 'rgba(0,0,0,0.55)');
        maskGrad.addColorStop(1, 'rgba(0,0,0,0)');
        sCtx.fillStyle = maskGrad;
        sCtx.fillRect(0, 0, dia, dia);
        sCtx.restore();

        ctx.globalAlpha = blendStrength;
        ctx.drawImage(scratch, dx - radius, dy - radius);
      }
    }
  } else if (tool === 'airbrush') {
    // Soft radial gradient spray that builds up smoothly
    const dist = Math.hypot(mid.x - p0.x, mid.y - p0.y);
    const steps = Math.max(1, Math.ceil(dist / Math.max(2, effectiveSize * 0.22)));
    const [r, g, b] = hexToRgb(color);
    const rad = effectiveSize * 1.9;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const x = p0.x + (mid.x - p0.x) * t;
      const y = p0.y + (mid.y - p0.y) * t;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, `rgba(${r},${g},${b},${(alpha * 0.14).toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(${r},${g},${b},${(alpha * 0.065).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool === 'watercolor') {
    // Organic translucent wet wash with soft feathered edge
    const dist = Math.hypot(mid.x - p0.x, mid.y - p0.y);
    const steps = Math.max(1, Math.ceil(dist / Math.max(2, effectiveSize * 0.28)));
    const [r, g, b] = hexToRgb(color);
    const rad = effectiveSize * 1.25;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const x = p0.x + (mid.x - p0.x) * t;
      const y = p0.y + (mid.y - p0.y) * t;
      const grad = ctx.createRadialGradient(x, y, rad * 0.15, x, y, rad);
      grad.addColorStop(0, `rgba(${r},${g},${b},${(alpha * 0.18).toFixed(3)})`);
      grad.addColorStop(0.7, `rgba(${r},${g},${b},${(alpha * 0.12).toFixed(3)})`);
      grad.addColorStop(0.92, `rgba(${r},${g},${b},${(alpha * 0.17).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool === 'glitter') {
    // Metallic / starlight bokeh dots + crisp 4-point sparkles along stroke
    const dist = Math.hypot(mid.x - p0.x, mid.y - p0.y);
    const spacing = Math.max(6, effectiveSize * 0.45);
    const count = Math.max(1, Math.ceil(dist / spacing));
    const [r, g, b] = hexToRgb(color);
    const spread = effectiveSize * 1.45;

    for (let i = 0; i < count; i += 1) {
      const t = count === 1 ? 0.5 : i / count;
      const bx = p0.x + (mid.x - p0.x) * t;
      const by = p0.y + (mid.y - p0.y) * t;

      // Scatter 2-3 particles per step
      const particles = 3;
      for (let k = 0; k < particles; k += 1) {
        const angle = Math.random() * Math.PI * 2;
        const offset = Math.random() * spread;
        const px = bx + Math.cos(angle) * offset;
        const py = by + Math.sin(angle) * offset;

        const brightness = Math.random();
        const [tr, tg, tb] =
          brightness > 0.72
            ? [255, 253, 244] // bright starlight highlight
            : brightness > 0.35
              ? tintRgb(r, g, b, 0.48)
              : [r, g, b];

        ctx.globalAlpha = alpha * (0.55 + Math.random() * 0.45);
        ctx.fillStyle = `rgb(${tr},${tg},${tb})`;

        if (Math.random() < 0.34) {
          // Crisp 4-point starlight sparkle
          const starR = Math.max(2.5, effectiveSize * (0.22 + Math.random() * 0.35));
          drawFourPointSparkle(ctx, px, py, starR);
        } else {
          // Metallic glint dot
          const dotR = Math.max(1.2, effectiveSize * (0.08 + Math.random() * 0.16));
          ctx.beginPath();
          ctx.arc(px, py, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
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
}
