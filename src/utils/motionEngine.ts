import type {
  CustomParticleConfig,
  CustomParticleMotionPattern,
  MotionEffectDensity,
  MotionEffectPreset,
  ParticleTuningConfig,
} from '../types/evite';
import {
  drawExtendedParticlePreset,
  getBuiltinParticlePreset,
  normalizeParticleTuning,
  type BuiltinParticlePresetId,
} from './particlePresets';

export const MOTION_LOOP_DURATION_MS = 4000;

export const CUSTOM_PARTICLE_MOTION_OPTIONS: {
  id: CustomParticleMotionPattern;
  label: string;
}[] = [
  { id: 'gentle-fall', label: 'Gentle Fall' },
  { id: 'flutter-tumble', label: 'Flutter & Tumble' },
  { id: 'blowing-wind', label: 'Blowing Wind' },
  { id: 'float-upward', label: 'Float Upward' },
];

export function normalizeCustomParticleMotionPattern(
  raw?: string | null
): CustomParticleMotionPattern {
  const valid: CustomParticleMotionPattern[] = [
    'gentle-fall',
    'flutter-tumble',
    'blowing-wind',
    'float-upward',
  ];
  return valid.includes(raw as CustomParticleMotionPattern)
    ? (raw as CustomParticleMotionPattern)
    : 'gentle-fall';
}

export function getCustomParticleMotionLabel(
  pattern?: CustomParticleMotionPattern
): string {
  const found = CUSTOM_PARTICLE_MOTION_OPTIONS.find(
    (o) => o.id === (pattern ?? 'gentle-fall')
  );
  return found ? found.label : 'Gentle Fall';
}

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
    id: 'winter-snow',
    label: 'Falling Snowflakes & Sparkles',
    shortLabel: 'Snowflakes & Sparkles',
    description: 'Intricate drifting snowflakes with twinkling diamond sparkles',
  },
  {
    id: 'golden-confetti',
    label: 'Falling Confetti & Sparkles',
    shortLabel: 'Confetti & Sparkles',
    description: 'Tumbling metallic gold & celebratory confetti with glinting sparkles',
  },
  {
    id: 'blowing-ribbons',
    label: 'Blowing Ribbons',
    shortLabel: 'Blowing Ribbons',
    description: 'Curled satin ribbons drifting and swirling on gentle wind paths',
  },
  {
    id: 'rose-petals',
    label: 'Falling Rose Petals',
    shortLabel: 'Rose Petals',
    description: 'Soft blush & crimson rose petals fluttering gently downward',
  },
  {
    id: 'falling-stars',
    label: 'Falling Stars & Sparkles',
    shortLabel: 'Stars & Sparkles',
    description: 'Glowing metallic stars drifting down with trailing stardust',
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
    id: 'custom-sprite',
    label: 'Custom Animated Particles',
    shortLabel: 'Custom Particles',
    description: 'Custom sprite particles with live motion & sparkles',
  },
];

export function getMotionEffectOption(id: MotionEffectPreset): MotionEffectOption {
  const builtin = getBuiltinParticlePreset(id);
  if (builtin) {
    return {
      id: builtin.id,
      label: builtin.name,
      shortLabel: builtin.shortName,
      description: builtin.description,
    };
  }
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

  // Glinting diamond sparkles alongside tumbling confetti
  for (let i = 0; i < TWINKLE_STARS.length; i += 2) {
    const s = TWINKLE_STARS[i];
    const wave = 0.5 + 0.5 * Math.sin(TWO_PI * (t * (s.cycles + 1) + s.phase));
    const pulse = Math.pow(wave, 2.2);
    drawFourPointStar(
      ctx,
      s.x * width,
      s.y * height,
      s.size * scale * (0.45 + 0.65 * pulse),
      pulse * 0.85,
      '#FFF6D1'
    );
  }
}

function drawCrystallineSnowflake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rot: number,
  alpha: number
) {
  if (alpha <= 0.02 || radius <= 1.2) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.lineWidth = Math.max(0.85, radius * 0.14);
  ctx.lineCap = 'round';

  for (let arm = 0; arm < 6; arm += 1) {
    ctx.save();
    ctx.rotate((arm * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    // Tiny crystalline side branches
    ctx.moveTo(0, -radius * 0.55);
    ctx.lineTo(radius * 0.28, -radius * 0.78);
    ctx.moveTo(0, -radius * 0.55);
    ctx.lineTo(-radius * 0.28, -radius * 0.78);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawWinterSnow(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  scale: number
) {
  const pad = 22 * scale;
  const spanY = height + pad * 2;

  // Intricate 6-point crystalline snowflakes + soft drifting flurries
  SNOW_FLAKES.forEach((f, idx) => {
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

    if (idx % 2 === 0 && f.radius >= 2.2) {
      const rot = TWO_PI * (t * (idx % 3 === 0 ? 1 : -1) * 0.5 + f.phase);
      drawCrystallineSnowflake(ctx, x, y, r * 2.15, rot, f.alpha * edgeFade * 0.95);
    } else {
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
  });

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

interface SatinRibbon {
  x0: number;
  y0: number;
  speedX: number;
  speedY: number;
  swayAmp: number;
  phase: number;
  length: number;
  widthPx: number;
  rotSpeed: number;
  color: string;
  highlight: string;
  alpha: number;
}

const BLOWING_RIBBONS: SatinRibbon[] = (() => {
  const rng = createRng(7719);
  const palettes: [string, string][] = [
    ['#D4AF37', '#FFF2B2'], // Liquid Gold
    ['#C85A6B', '#F9CED6'], // Rose Satin
    ['#F3D89B', '#FFFDF5'], // Champagne Ivory
    ['#4E8B86', '#B2E2DE'], // Patina Teal
    ['#9B2C3B', '#E88A97'], // Crimson Ribbon
  ];
  return Array.from({ length: 24 }, () => {
    const [color, highlight] = palettes[Math.floor(rng() * palettes.length)];
    return {
      x0: rng(),
      y0: rng(),
      speedX: rng() < 0.7 ? 1 : -1,
      speedY: rng() < 0.5 ? 1 : 2,
      swayAmp: 0.04 + rng() * 0.08,
      phase: rng(),
      length: 22 + rng() * 20,
      widthPx: 3.2 + rng() * 2.4,
      rotSpeed: (rng() < 0.5 ? 1 : -1) * (1 + Math.floor(rng() * 2)),
      color,
      highlight,
      alpha: 0.68 + rng() * 0.28,
    };
  });
})();

function drawBlowingRibbons(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  scale: number
) {
  const pad = 34 * scale;
  const spanX = width + pad * 2;
  const spanY = height + pad * 2;

  for (const r of BLOWING_RIBBONS) {
    const nx = wrap01(
      r.x0 + r.speedX * t * 0.5 + Math.sin(TWO_PI * (t + r.phase)) * r.swayAmp
    );
    const ny = wrap01(r.y0 + r.speedY * t);
    const x = nx * spanX - pad;
    const y = ny * spanY - pad;
    const edgeFade = Math.min(1, Math.min(ny * 7, (1 - ny) * 7));

    const rot = TWO_PI * (t * r.rotSpeed * 0.5 + r.phase);
    const len = r.length * scale;
    const lw = r.widthPx * scale;
    const curl = Math.sin(TWO_PI * (t * 2 + r.phase)) * (len * 0.28);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = r.alpha * edgeFade;

    const grad = ctx.createLinearGradient(-len / 2, 0, len / 2, 0);
    grad.addColorStop(0, r.color);
    grad.addColorStop(0.5, r.highlight);
    grad.addColorStop(1, r.color);

    ctx.strokeStyle = grad;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-len / 2, 0);
    ctx.bezierCurveTo(-len / 6, -curl, len / 6, curl, len / 2, 0);
    ctx.stroke();
    ctx.restore();
  }
}

interface FallingStar {
  x0: number;
  y0: number;
  speedY: number;
  swayAmp: number;
  phase: number;
  size: number;
  rotSpeed: number;
  color: string;
  alpha: number;
}

const FALLING_STARS: FallingStar[] = (() => {
  const rng = createRng(9923);
  const colors = ['#F5D061', '#FFF3C4', '#E5B94C', '#FFFFFF', '#F7D9A8'];
  return Array.from({ length: 30 }, () => ({
    x0: rng(),
    y0: rng(),
    speedY: rng() < 0.65 ? 1 : 2,
    swayAmp: 0.02 + rng() * 0.04,
    phase: rng(),
    size: 5.5 + rng() * 6.5,
    rotSpeed: (rng() < 0.5 ? 1 : -1) * (1 + Math.floor(rng() * 2)),
    color: colors[Math.floor(rng() * colors.length)],
    alpha: 0.72 + rng() * 0.28,
  }));
})();

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  rot: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.shadowColor = color;
  ctx.shadowBlur = outerR * 1.1;
  ctx.fillStyle = color;

  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFallingStars(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  scale: number
) {
  const pad = 26 * scale;
  const spanY = height + pad * 2;

  for (const s of FALLING_STARS) {
    const ny = wrap01(s.y0 + s.speedY * t);
    const y = ny * spanY - pad;
    const nx = wrap01(s.x0 + Math.sin(TWO_PI * (t + s.phase)) * s.swayAmp);
    const x = nx * width;
    const edgeFade = Math.min(1, Math.min(ny * 7, (1 - ny) * 7));
    const twinkle = 0.72 + 0.28 * Math.sin(TWO_PI * (t * 3 + s.phase));
    const outerR = s.size * scale;
    const rot = TWO_PI * (t * s.rotSpeed * 0.5 + s.phase);

    // Trailing stardust sparkles right above each falling star
    drawFourPointStar(
      ctx,
      x - 3 * scale,
      y - outerR * 1.65,
      outerR * 0.45,
      s.alpha * edgeFade * twinkle * 0.55,
      '#FFF9E0'
    );
    drawFivePointStar(
      ctx,
      x,
      y,
      outerR,
      outerR * 0.44,
      rot,
      s.color,
      s.alpha * edgeFade * twinkle
    );
  }
}

function drawPresetPass(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  preset: MotionEffectPreset,
  t: number,
  scale: number
) {
  switch (preset) {
    case 'golden-confetti':
      drawGoldenConfetti(ctx, width, height, t, scale);
      break;
    case 'winter-snow':
      drawWinterSnow(ctx, width, height, t, scale);
      break;
    case 'blowing-ribbons':
      drawBlowingRibbons(ctx, width, height, t, scale);
      break;
    case 'rose-petals':
      drawRosePetals(ctx, width, height, t, scale);
      break;
    case 'falling-stars':
      drawFallingStars(ctx, width, height, t, scale);
      break;
    case 'champagne-bokeh':
      drawChampagneBokeh(ctx, width, height, t, scale);
      break;
    case 'foil-shimmer':
      drawFoilShimmer(ctx, width, height, wrap01(t), scale);
      break;
  }
}

interface CustomSpriteParticleSeed {
  x0: number;
  y0: number;
  speedMult: number;
  swayAmp: number;
  swayCycles: number;
  phase: number;
  scaleVar: number;
  rotSpeed: number;
  flipSpeed: number;
  alpha: number;
}

const CUSTOM_SPRITE_SEEDS: CustomSpriteParticleSeed[] = (() => {
  const rng = createRng(48271);
  const total = 75;
  return Array.from({ length: total }, (_, idx) => ({
    x0: rng(),
    // Stratified vertical pre-seeding so particles evenly span top-to-bottom from frame 1
    y0: wrap01((idx + rng() * 0.85) / total),
    speedMult: 0.72 + rng() * 0.62,
    swayAmp: 0.025 + rng() * 0.06,
    swayCycles: 1 + Math.floor(rng() * 2),
    phase: rng(),
    scaleVar: 0.62 + rng() * 0.68,
    rotSpeed: (rng() < 0.5 ? 1 : -1) * (0.5 + rng() * 1.5),
    flipSpeed: 1 + Math.floor(rng() * 2),
    alpha: 0.78 + rng() * 0.22,
  }));
})();

/**
 * Loads a particle sprite image with `crossOrigin="anonymous"` and falls back to
 * a same-origin Blob URL so export canvases never taint.
 */
export async function loadCorsSafeSpriteImage(
  spriteUrl: string
): Promise<{ img: HTMLImageElement; tempBlobUrl?: string }> {
  const loadEl = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not load particle sprite image.'));
      img.src = src;
    });

  if (spriteUrl.startsWith('data:') || spriteUrl.startsWith('blob:')) {
    const img = await loadEl(spriteUrl);
    return { img };
  }

  try {
    const res = await fetch(spriteUrl, { mode: 'cors' });
    if (res.ok) {
      const blob = await res.blob();
      const tempBlobUrl = URL.createObjectURL(blob);
      try {
        const img = await loadEl(tempBlobUrl);
        return { img, tempBlobUrl };
      } catch {
        URL.revokeObjectURL(tempBlobUrl);
      }
    }
  } catch {
    // Fall back to direct crossOrigin load
  }

  const img = await loadEl(spriteUrl);
  return { img };
}

// Lightweight offscreen sprite tint cache so 60fps custom-sprite tinting never re-allocates
let cachedTintKey = '';
let cachedTintedSprite: HTMLCanvasElement | null = null;

function getTintedSpriteSource(
  spriteImg: HTMLImageElement,
  tintColor: string | null
): HTMLImageElement | HTMLCanvasElement {
  if (!tintColor || typeof document === 'undefined') return spriteImg;
  const key = `${spriteImg.src}|${tintColor}`;
  if (cachedTintKey === key && cachedTintedSprite) return cachedTintedSprite;

  const w = Math.max(1, spriteImg.naturalWidth || 64);
  const h = Math.max(1, spriteImg.naturalHeight || 64);
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx) return spriteImg;

  octx.drawImage(spriteImg, 0, 0, w, h);
  octx.globalCompositeOperation = 'source-atop';
  octx.fillStyle = tintColor;
  octx.globalAlpha = 0.72;
  octx.fillRect(0, 0, w, h);
  octx.globalCompositeOperation = 'source-over';

  cachedTintKey = key;
  cachedTintedSprite = off;
  return off;
}

// Reusable offscreen buffer for cleanly tinting legacy 5 built-in presets at 60fps
let legacyTintCanvas: HTMLCanvasElement | null = null;

function drawWithOptionalTint(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  tintColor: string | null,
  drawFn: (targetCtx: CanvasRenderingContext2D) => void
) {
  if (!tintColor || typeof document === 'undefined') {
    drawFn(ctx);
    return;
  }
  if (!legacyTintCanvas) {
    legacyTintCanvas = document.createElement('canvas');
  }
  const tw = Math.max(2, Math.round(width));
  const th = Math.max(2, Math.round(height));
  if (legacyTintCanvas.width !== tw || legacyTintCanvas.height !== th) {
    legacyTintCanvas.width = tw;
    legacyTintCanvas.height = th;
  }
  const octx = legacyTintCanvas.getContext('2d');
  if (!octx) {
    drawFn(ctx);
    return;
  }
  octx.setTransform(1, 0, 0, 1, 0, 0);
  octx.clearRect(0, 0, tw, th);
  drawFn(octx);
  octx.globalCompositeOperation = 'source-atop';
  octx.fillStyle = tintColor;
  octx.globalAlpha = 0.78;
  octx.fillRect(0, 0, tw, th);
  octx.globalCompositeOperation = 'source-over';
  octx.globalAlpha = 1;
  ctx.drawImage(legacyTintCanvas, 0, 0, width, height);
}

function drawCustomSpriteParticles(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  spriteImg: HTMLImageElement,
  config: CustomParticleConfig,
  t: number,
  scale: number,
  tuning: ParticleTuningConfig
) {
  const natW = spriteImg.naturalWidth || 64;
  const natH = spriteImg.naturalHeight || 64;
  if (natW <= 0 || natH <= 0) return;

  const drawable = getTintedSpriteSource(spriteImg, tuning.tintColor);
  const aspect = natW / natH;
  const count = Math.max(
    6,
    Math.min(
      CUSTOM_SPRITE_SEEDS.length,
      Math.round((config.particleDensity || 28) * tuning.density)
    )
  );
  const speed = Math.max(
    0.25,
    Math.min(3.0, (config.particleSpeed || 1) * tuning.speed)
  );
  const baseSizePx = Math.max(12, Math.min(56, config.particleSize || 26)) * scale;
  const pad = baseSizePx * 1.6;
  const spanX = width + pad * 2;
  const spanY = height + pad * 2;
  const pattern = config.motionPattern || 'gentle-fall';

  for (let i = 0; i < count; i += 1) {
    const p = CUSTOM_SPRITE_SEEDS[i];
    const step = p.speedMult * speed;

    let nx = p.x0;
    let ny = p.y0;
    let rot = 0;
    let scaleYMult = 1;

    if (pattern === 'gentle-fall') {
      ny = wrap01(p.y0 + step * t);
      nx = wrap01(
        p.x0 + Math.sin(TWO_PI * (t * p.swayCycles + p.phase)) * p.swayAmp
      );
      rot = Math.sin(TWO_PI * (t + p.phase)) * 0.35;
    } else if (pattern === 'flutter-tumble') {
      ny = wrap01(p.y0 + step * t);
      nx = wrap01(
        p.x0 + Math.sin(TWO_PI * (t * p.swayCycles + p.phase)) * (p.swayAmp * 1.45)
      );
      rot = TWO_PI * (t * p.rotSpeed + p.phase);
      scaleYMult = 0.38 + 0.62 * Math.abs(Math.cos(TWO_PI * (t * p.flipSpeed + p.phase)));
    } else if (pattern === 'blowing-wind') {
      ny = wrap01(p.y0 + step * 0.65 * t);
      nx = wrap01(
        p.x0 + step * 0.85 * t + Math.sin(TWO_PI * (t * 2 + p.phase)) * (p.swayAmp * 1.2)
      );
      rot = TWO_PI * (t * p.rotSpeed * 0.75 + p.phase);
    } else {
      // float-upward
      ny = wrap01(p.y0 - step * 0.85 * t);
      nx = wrap01(
        p.x0 + Math.sin(TWO_PI * (t * p.swayCycles + p.phase)) * p.swayAmp
      );
      rot = Math.sin(TWO_PI * (t + p.phase)) * 0.28;
    }

    const x = pattern === 'blowing-wind' ? nx * spanX - pad : nx * width;
    const y = ny * spanY - pad;
    const edgeFade = Math.min(1, Math.min(ny * 7, (1 - ny) * 7));
    const drawW = baseSizePx * p.scaleVar * (aspect >= 1 ? 1 : aspect);
    const drawH = drawW / aspect;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(1, scaleYMult);
    ctx.globalAlpha = p.alpha * edgeFade;
    ctx.drawImage(drawable, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  // Optional glinting gold & white diamond sparkles alongside custom sprite
  if (config.includeSparkles) {
    for (let i = 0; i < TWINKLE_STARS.length; i += 2) {
      const s = TWINKLE_STARS[i];
      const wave = 0.5 + 0.5 * Math.sin(TWO_PI * (t * tuning.speed * (s.cycles + 1) + s.phase));
      const pulse = Math.pow(wave, 2.2);
      drawFourPointStar(
        ctx,
        s.x * width,
        s.y * height,
        s.size * scale * (0.45 + 0.65 * pulse),
        pulse * 0.85,
        tuning.tintColor ?? (i % 4 === 0 ? '#FFFDF5' : '#FDE68A')
      );
    }
  }
}

/**
 * Renders a single deterministic frame of the selected 4-second motion overlay.
 * `progress` can be in `[0, 1)` (export) or continuous `>= 0` (live preview).
 */
export function drawMotionOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  preset: MotionEffectPreset,
  progress: number,
  density: MotionEffectDensity = 'medium',
  customParticle?: CustomParticleConfig | null,
  customSpriteImg?: HTMLImageElement | null,
  rawTuning?: Partial<ParticleTuningConfig> | null
): void {
  if (preset === 'none' || width <= 0 || height <= 0) return;

  // Preserve continuous progress >= 0 so non-integer particle speeds never jump at 4s boundaries
  const t = Number.isFinite(progress) ? Math.max(0, progress) : 0;
  const scale = Math.min(width, height) / 376;
  const tuning = normalizeParticleTuning(rawTuning);

  if (preset === 'custom-sprite') {
    if (!customParticle || !customSpriteImg) return;
    drawCustomSpriteParticles(
      ctx,
      width,
      height,
      customSpriteImg,
      customParticle,
      t,
      scale,
      tuning
    );
    return;
  }

  // Handle all 17 newly added built-in Canvas 2D category presets directly
  const densityFactor =
    density === 'light' ? 0.65 : density === 'festive' ? 1.45 : 1.0;
  const effectiveTuning: ParticleTuningConfig = {
    ...tuning,
    density: Math.max(0.2, Math.min(2.0, tuning.density * densityFactor)),
  };

  if (
    drawExtendedParticlePreset(
      ctx,
      width,
      height,
      preset as BuiltinParticlePresetId,
      t,
      scale,
      effectiveTuning
    )
  ) {
    return;
  }

  // Legacy 5 + bokeh/shimmer presets with full Speed, Density, and Tint support
  const speedT = t * tuning.speed;

  drawWithOptionalTint(ctx, width, height, tuning.tintColor, (targetCtx) => {
    if (effectiveTuning.density <= 0.72) {
      targetCtx.save();
      targetCtx.globalAlpha = Math.max(0.45, effectiveTuning.density);
      drawPresetPass(targetCtx, width, height, preset, speedT, scale * 0.92);
      targetCtx.restore();
      return;
    }

    drawPresetPass(targetCtx, width, height, preset, speedT, scale);

    if (effectiveTuning.density >= 1.32) {
      // Second phase-shifted & horizontally mirrored pass for lush density
      targetCtx.save();
      targetCtx.translate(width, 0);
      targetCtx.scale(-1, 1);
      targetCtx.globalAlpha = Math.min(0.88, (effectiveTuning.density - 0.85) * 0.85);
      drawPresetPass(
        targetCtx,
        width,
        height,
        preset,
        speedT + 0.47,
        scale * 0.88
      );
      targetCtx.restore();
    }
  });
}
