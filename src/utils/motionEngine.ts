import type { MotionEffectPreset } from '../types/evite';

export const MOTION_LOOP_DURATION_MS = 4000;

export interface MotionEffectOption {
  id: MotionEffectPreset;
  label: string;
  shortLabel: string;
  description: string;
}

export const MOTION_EFFECT_OPTIONS: MotionEffectOption[] = [
  {
    id: 'none',
    label: 'None (Static Card)',
    shortLabel: 'Static',
    description: 'Crisp static invitation with High-Res PNG export',
  },
  {
    id: 'golden-confetti',
    label: 'Golden Confetti Fall',
    shortLabel: 'Golden Confetti',
    description: 'Animated metallic gold & champagne confetti',
  },
  {
    id: 'winter-snow',
    label: 'Winter Snow & Starlight',
    shortLabel: 'Winter Snow',
    description: 'Gentle falling snow with twinkling starlight',
  },
  {
    id: 'champagne-bokeh',
    label: 'Champagne Bokeh & Sparkles',
    shortLabel: 'Champagne Bokeh',
    description: 'Soft floating light orbs & delicate sparkles',
  },
  {
    id: 'foil-shimmer',
    label: 'Foil Shimmer & Elegant Fade',
    shortLabel: 'Foil Shimmer',
    description: 'Metallic light sweep with smooth text entrance',
  },
  {
    id: 'rose-petals',
    label: 'Floating Rose Petals',
    shortLabel: 'Rose Petals',
    description: 'Soft drifting blush & ivory petals',
  },
];

export function getMotionEffectOption(id: MotionEffectPreset): MotionEffectOption {
  return (
    MOTION_EFFECT_OPTIONS.find((opt) => opt.id === id) ?? MOTION_EFFECT_OPTIONS[0]
  );
}

// Deterministic PRNG so particles are stable across frames, previews, and exports
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ConfettiParticle {
  x0: number;
  y0: number;
  speedY: number; // integer for seamless 4s loop
  swayAmp: number;
  swayCycles: number;
  phase: number;
  w: number;
  h: number;
  rotSpeed: number; // integer cycles per loop
  flipSpeed: number; // integer cycles per loop
  color: string;
  highlight: string;
  shape: 'rect' | 'diamond';
  alpha: number;
}

interface SnowFlake {
  x0: number;
  y0: number;
  speedY: number;
  driftX: number;
  swayAmp: number;
  phase: number;
  radius: number;
  alpha: number;
}

interface TwinkleStar {
  x: number;
  y: number;
  size: number;
  phase: number;
  cycles: number;
  color: string;
}

interface BokehOrb {
  x0: number;
  y0: number;
  speedY: number;
  swayAmp: number;
  phase: number;
  radius: number;
  color: [number, number, number];
  maxAlpha: number;
}

interface RosePetal {
  x0: number;
  y0: number;
  speedY: number;
  driftX: number;
  swayAmp: number;
  phase: number;
  size: number;
  rotSpeed: number;
  flutterSpeed: number;
  colorInner: string;
  colorOuter: string;
  alpha: number;
}

interface ShimmerGlint {
  x: number;
  y: number;
  size: number;
  triggerT: number;
  color: string;
}

const CONFETTI_PALETTE: Array<[string, string]> = [
  ['#D9AF42', '#FFF6CC'],
  ['#F2D27A', '#FFFFFF'],
  ['#B8861E', '#F8DF95'],
  ['#E8C670', '#FFF9E2'],
  ['#FBF3DC', '#FFFFFF'],
  ['#C89238', '#FDE9B0'],
];

const CONFETTI_PARTICLES: ConfettiParticle[] = (() => {
  const rand = createRng(104729);
  return Array.from({ length: 42 }, () => {
    const [color, highlight] =
      CONFETTI_PALETTE[Math.floor(rand() * CONFETTI_PALETTE.length)];
    return {
      x0: rand(),
      y0: rand(),
      speedY: rand() > 0.45 ? 1 : 2,
      swayAmp: 0.015 + rand() * 0.032,
      swayCycles: rand() > 0.5 ? 1 : 2,
      phase: rand(),
      w: 5 + rand() * 6,
      h: 3 + rand() * 4.5,
      rotSpeed: (rand() > 0.5 ? 1 : -1) * (1 + Math.floor(rand() * 2)),
      flipSpeed: 2 + Math.floor(rand() * 3),
      color,
      highlight,
      shape: rand() > 0.3 ? 'rect' : 'diamond',
      alpha: 0.65 + rand() * 0.3,
    };
  });
})();

const SNOW_FLAKES: SnowFlake[] = (() => {
  const rand = createRng(209317);
  return Array.from({ length: 44 }, () => ({
    x0: rand(),
    y0: rand(),
    speedY: 1,
    driftX: (rand() - 0.35) * 0.08,
    swayAmp: 0.014 + rand() * 0.025,
    phase: rand(),
    radius: 1.4 + rand() * 3.1,
    alpha: 0.42 + rand() * 0.48,
  }));
})();

const TWINKLE_STARS: TwinkleStar[] = (() => {
  const rand = createRng(318421);
  return Array.from({ length: 16 }, () => ({
    x: 0.06 + rand() * 0.88,
    y: 0.05 + rand() * 0.86,
    size: 4.5 + rand() * 6.5,
    phase: rand(),
    cycles: rand() > 0.4 ? 1 : 2,
    color: rand() > 0.35 ? '#FFFDF5' : '#F6E2A5',
  }));
})();

const BOKEH_COLORS: Array<[number, number, number]> = [
  [255, 244, 206],
  [242, 206, 122],
  [255, 250, 238],
  [234, 192, 134],
  [252, 228, 174],
];

const BOKEH_ORBS: BokehOrb[] = (() => {
  const rand = createRng(427993);
  return Array.from({ length: 24 }, () => ({
    x0: rand(),
    y0: rand(),
    speedY: 1,
    swayAmp: 0.02 + rand() * 0.035,
    phase: rand(),
    radius: 10 + rand() * 24,
    color: BOKEH_COLORS[Math.floor(rand() * BOKEH_COLORS.length)],
    maxAlpha: 0.16 + rand() * 0.24,
  }));
})();

const BOKEH_SPARKLES: TwinkleStar[] = (() => {
  const rand = createRng(539111);
  return Array.from({ length: 14 }, () => ({
    x: 0.08 + rand() * 0.84,
    y: 0.08 + rand() * 0.84,
    size: 3.5 + rand() * 5,
    phase: rand(),
    cycles: 2,
    color: '#FFF6D6',
  }));
})();

const PETAL_PALETTES: Array<[string, string]> = [
  ['#F7C5CF', '#D97B93'],
  ['#FBE0E6', '#E498AB'],
  ['#F4B0C0', '#C9667E'],
  ['#FFF2F4', '#EAB7C3'],
  ['#EFA3B4', '#B95872'],
];

const ROSE_PETALS: RosePetal[] = (() => {
  const rand = createRng(649283);
  return Array.from({ length: 26 }, () => {
    const [colorInner, colorOuter] =
      PETAL_PALETTES[Math.floor(rand() * PETAL_PALETTES.length)];
    return {
      x0: rand(),
      y0: rand(),
      speedY: 1,
      driftX: 0.14 + rand() * 0.12,
      swayAmp: 0.028 + rand() * 0.035,
      phase: rand(),
      size: 6.5 + rand() * 6.5,
      rotSpeed: rand() > 0.5 ? 1 : -1,
      flutterSpeed: 1 + Math.floor(rand() * 2),
      colorInner,
      colorOuter,
      alpha: 0.62 + rand() * 0.28,
    };
  });
})();

const SHIMMER_GLINTS: ShimmerGlint[] = [
  { x: 0.22, y: 0.28, size: 8, triggerT: 0.18, color: '#FFF8DC' },
  { x: 0.54, y: 0.36, size: 10, triggerT: 0.28, color: '#FFFFFF' },
  { x: 0.78, y: 0.44, size: 7.5, triggerT: 0.37, color: '#F7DF94' },
  { x: 0.32, y: 0.58, size: 7, triggerT: 0.66, color: '#FFF6D1' },
  { x: 0.66, y: 0.64, size: 9, triggerT: 0.76, color: '#FFFFFF' },
];

const TWO_PI = Math.PI * 2;

function wrap01(v: number): number {
  const r = v % 1;
  return r < 0 ? r + 1 : r;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha: number,
  color: string
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;

  // Soft radial halo
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.35);
  glow.addColorStop(0, 'rgba(255, 250, 232, 0.75)');
  glow.addColorStop(0.5, 'rgba(255, 240, 195, 0.22)');
  glow.addColorStop(1, 'rgba(255, 240, 195, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.35, 0, TWO_PI);
  ctx.fill();

  // Crisp 4-point diamond star
  ctx.fillStyle = color;
  const inner = size * 0.22;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(inner, -inner, size, 0);
  ctx.quadraticCurveTo(inner, inner, 0, size);
  ctx.quadraticCurveTo(-inner, inner, -size, 0);
  ctx.quadraticCurveTo(-inner, -inner, 0, -size);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawGoldenConfetti(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  scale: number
) {
  const pad = 28 * scale;
  const spanY = height + pad * 2;

  for (const p of CONFETTI_PARTICLES) {
    const ny = wrap01(p.y0 + p.speedY * t);
    const y = ny * spanY - pad;
    const x =
      wrap01(p.x0 + Math.sin(TWO_PI * (t * p.swayCycles + p.phase)) * p.swayAmp) *
      width;

    const rot = TWO_PI * (t * p.rotSpeed + p.phase);
    const flip = Math.cos(TWO_PI * (t * p.flipSpeed + p.phase));
    const scaleY = 0.22 + 0.78 * Math.abs(flip);
    const shimmer = 0.5 + 0.5 * Math.sin(TWO_PI * (t * p.flipSpeed + p.phase));

    // Soft fade near top & bottom edges for seamless entry/exit
    const edgeFade = Math.min(1, Math.min(ny * 8, (1 - ny) * 8));

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(1, scaleY);
    ctx.globalAlpha = p.alpha * edgeFade;

    const w = p.w * scale;
    const h = p.h * scale;
    const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    grad.addColorStop(0, p.color);
    grad.addColorStop(0.5, shimmer > 0.65 ? p.highlight : p.color);
    grad.addColorStop(1, p.color);
    ctx.fillStyle = grad;

    if (p.shape === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(0, -w * 0.55);
      ctx.lineTo(w * 0.45, 0);
      ctx.lineTo(0, w * 0.55);
      ctx.lineTo(-w * 0.45, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(-w / 2, -h / 2, w, h);
    }

    ctx.restore();
  }
}

function drawWinterSnow(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  scale: number
) {
  const pad = 20 * scale;
  const spanY = height + pad * 2;

  // Soft falling snow
  for (const f of SNOW_FLAKES) {
    const ny = wrap01(f.y0 + f.speedY * t);
    const y = ny * spanY - pad;
    const nx = wrap01(
      f.x0 +
        f.driftX * Math.sin(TWO_PI * (t + f.phase)) +
        Math.sin(TWO_PI * (t + f.phase)) * f.swayAmp
    );
    const x = nx * width;
    const r = f.radius * scale;
    const edgeFade = Math.min(1, Math.min(ny * 7, (1 - ny) * 7));

    const grad = ctx.createRadialGradient(x, y, 0, x, y, r * 1.9);
    grad.addColorStop(0, `rgba(255, 255, 255, ${(f.alpha * edgeFade).toFixed(3)})`);
    grad.addColorStop(
      0.55,
      `rgba(240, 248, 255, ${(f.alpha * 0.55 * edgeFade).toFixed(3)})`
    );
    grad.addColorStop(1, 'rgba(240, 248, 255, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.9, 0, TWO_PI);
    ctx.fill();
  }

  // Twinkling starlight
  for (const s of TWINKLE_STARS) {
    const wave = 0.5 + 0.5 * Math.sin(TWO_PI * (t * s.cycles + s.phase));
    const pulse = Math.pow(wave, 2.4);
    drawFourPointStar(
      ctx,
      s.x * width,
      s.y * height,
      s.size * scale * (0.65 + 0.45 * pulse),
      0.15 + 0.78 * pulse,
      s.color
    );
  }
}

function drawChampagneBokeh(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  scale: number
) {
  const pad = 42 * scale;
  const spanY = height + pad * 2;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  // Gently rising warm bokeh orbs
  for (const orb of BOKEH_ORBS) {
    const ny = wrap01(orb.y0 - orb.speedY * t);
    const y = ny * spanY - pad;
    const nx = wrap01(orb.x0 + Math.sin(TWO_PI * (t + orb.phase)) * orb.swayAmp);
    const x = nx * width;
    const r = orb.radius * scale;

    const breathe = 0.7 + 0.3 * Math.sin(TWO_PI * (t * 2 + orb.phase));
    const edgeFade = Math.min(1, Math.min(ny * 6, (1 - ny) * 6));
    const alpha = orb.maxAlpha * breathe * edgeFade;
    const [cr, cg, cb] = orb.color;

    const grad = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
    grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.95).toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.42).toFixed(3)})`);
    grad.addColorStop(0.85, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.16).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TWO_PI);
    ctx.fill();
  }

  ctx.restore();

  // Delicate champagne sparkles
  for (const sp of BOKEH_SPARKLES) {
    const wave = 0.5 + 0.5 * Math.sin(TWO_PI * (t * sp.cycles + sp.phase));
    const pulse = Math.pow(wave, 3);
    drawFourPointStar(
      ctx,
      sp.x * width,
      sp.y * height,
      sp.size * scale * (0.6 + 0.5 * pulse),
      0.85 * pulse,
      sp.color
    );
  }
}

function drawFoilShimmer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  scale: number
) {
  // Two graceful diagonal metallic light sweeps per 4-second loop
  const sweepWindows: Array<[number, number, number]> = [
    [0.08, 0.46, 0.42],
    [0.56, 0.92, 0.32],
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  for (const [start, end, peakAlpha] of sweepWindows) {
    if (t >= start && t <= end) {
      const localT = (t - start) / (end - start);
      // Smooth ease-in-out
      const eased = localT * localT * (3 - 2 * localT);
      const diag = Math.hypot(width, height);
      const sweepPos = -diag * 0.55 + eased * (diag * 1.9);
      const bandHalfWidth = Math.max(width, height) * 0.22;
      const envelope = Math.sin(Math.PI * localT);

      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate((-28 * Math.PI) / 180);

      const xCenter = sweepPos - diag * 0.4;
      const grad = ctx.createLinearGradient(
        xCenter - bandHalfWidth,
        0,
        xCenter + bandHalfWidth,
        0
      );
      grad.addColorStop(0, 'rgba(255, 245, 204, 0)');
      grad.addColorStop(
        0.35,
        `rgba(246, 223, 142, ${(peakAlpha * 0.45 * envelope).toFixed(3)})`
      );
      grad.addColorStop(
        0.5,
        `rgba(255, 252, 236, ${(peakAlpha * envelope).toFixed(3)})`
      );
      grad.addColorStop(
        0.65,
        `rgba(246, 223, 142, ${(peakAlpha * 0.45 * envelope).toFixed(3)})`
      );
      grad.addColorStop(1, 'rgba(255, 245, 204, 0)');

      ctx.fillStyle = grad;
      ctx.fillRect(-diag, -diag, diag * 2, diag * 2);
      ctx.restore();
    }
  }

  ctx.restore();

  // Subtle foil glint stars timed to the light sweeps
  for (const glint of SHIMMER_GLINTS) {
    const dist = Math.abs(t - glint.triggerT);
    if (dist < 0.12) {
      const pulse = Math.cos((dist / 0.12) * (Math.PI / 2));
      const intensity = pulse * pulse;
      drawFourPointStar(
        ctx,
        glint.x * width,
        glint.y * height,
        glint.size * scale * (0.7 + 0.4 * intensity),
        0.82 * intensity,
        glint.color
      );
    }
  }
}

function drawRosePetals(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  scale: number
) {
  const pad = 32 * scale;
  const spanY = height + pad * 2;

  for (const p of ROSE_PETALS) {
    const ny = wrap01(p.y0 + p.speedY * t);
    const y = ny * spanY - pad;
    const nx = wrap01(
      p.x0 +
        p.driftX * t +
        Math.sin(TWO_PI * (t + p.phase)) * p.swayAmp
    );
    const x = nx * width;

    const rot = TWO_PI * (t * p.rotSpeed + p.phase) + Math.sin(TWO_PI * (t + p.phase)) * 0.5;
    const flutter = 0.55 + 0.45 * Math.cos(TWO_PI * (t * p.flutterSpeed + p.phase));
    const edgeFade = Math.min(1, Math.min(ny * 7, (1 - ny) * 7));
    const s = p.size * scale;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(1, flutter);
    ctx.globalAlpha = p.alpha * edgeFade;

    const grad = ctx.createRadialGradient(-s * 0.2, -s * 0.2, s * 0.1, 0, 0, s * 1.25);
    grad.addColorStop(0, p.colorInner);
    grad.addColorStop(1, p.colorOuter);
    ctx.fillStyle = grad;

    // Organic heart-curved rose petal silhouette
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.95, -s * 0.75, s * 1.05, s * 0.45, 0, s * 0.95);
    ctx.bezierCurveTo(-s * 0.9, s * 0.5, -s * 0.85, -s * 0.65, 0, -s);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

/**
 * Renders a single deterministic frame of the selected 4-second motion overlay.
 * `progress` should be in `[0, 1)`.
 */
export function drawMotionOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  preset: MotionEffectPreset,
  progress: number
): void {
  if (preset === 'none' || width <= 0 || height <= 0) return;

  const t = wrap01(progress);
  const scale = Math.min(width, height) / 376;

  switch (preset) {
    case 'golden-confetti':
      drawGoldenConfetti(ctx, width, height, t, scale);
      break;
    case 'winter-snow':
      drawWinterSnow(ctx, width, height, t, scale);
      break;
    case 'champagne-bokeh':
      drawChampagneBokeh(ctx, width, height, t, scale);
      break;
    case 'foil-shimmer':
      drawFoilShimmer(ctx, width, height, t, scale);
      break;
    case 'rose-petals':
      drawRosePetals(ctx, width, height, t, scale);
      break;
  }
}
