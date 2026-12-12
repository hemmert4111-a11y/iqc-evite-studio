import type {
  ElementMainCategory,
  HolidaySubcategory,
  MotionEffectPreset,
  ParticleMotionMode,
  ParticleTuningConfig,
} from '../types/evite';

export type BuiltinParticlePresetId = Exclude<
  MotionEffectPreset,
  'none' | 'champagne-bokeh' | 'foil-shimmer' | 'custom-sprite'
>;

export interface BuiltinParticlePresetDef {
  id: BuiltinParticlePresetId;
  name: string;
  shortName: string;
  description: string;
  category: Exclude<ElementMainCategory, 'Custom'>;
  subcategory: HolidaySubcategory | null;
  /** Additional holiday sub-categories that should also surface this overlay */
  extraSubcategories?: HolidaySubcategory[];
  motionMode: ParticleMotionMode;
  svgPreview: string;
}

export const DEFAULT_PARTICLE_TUNING: ParticleTuningConfig = {
  speed: 1.0,
  density: 1.0,
  tintColor: null,
};

export function normalizeParticleTuning(
  raw?: Partial<ParticleTuningConfig> | null
): ParticleTuningConfig {
  return {
    speed:
      typeof raw?.speed === 'number' && Number.isFinite(raw.speed)
        ? Math.max(0.25, Math.min(2.5, Number(raw.speed.toFixed(2))))
        : 1.0,
    density:
      typeof raw?.density === 'number' && Number.isFinite(raw.density)
        ? Math.max(0.2, Math.min(2.0, Number(raw.density.toFixed(2))))
        : 1.0,
    tintColor:
      typeof raw?.tintColor === 'string' && /^#[0-9a-f]{6}$/i.test(raw.tintColor.trim())
        ? raw.tintColor.trim().toUpperCase()
        : null,
  };
}

/**
 * Generates harmonious light, base, and deep shades from a single hex tint color
 * so tinted particles retain depth and shimmer instead of looking flat.
 */
export function buildTintPalette(tintHex: string): [string, string, string, string] {
  const clean = tintHex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 212;
  const g = parseInt(clean.slice(2, 4), 16) || 175;
  const b = parseInt(clean.slice(4, 6), 16) || 55;
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (rr: number, gg: number, bb: number) =>
    `#${[rr, gg, bb].map((v) => clamp(v).toString(16).padStart(2, '0')).join('')}`;

  const highlight = toHex(r + (255 - r) * 0.55, g + (255 - g) * 0.55, b + (255 - b) * 0.55);
  const soft = toHex(r + (255 - r) * 0.25, g + (255 - g) * 0.25, b + (255 - b) * 0.25);
  const base = toHex(r, g, b);
  const deep = toHex(r * 0.72, g * 0.72, b * 0.72);
  return [highlight, soft, base, deep];
}

export function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16) || 212,
    parseInt(clean.slice(2, 4), 16) || 175,
    parseInt(clean.slice(4, 6), 16) || 55,
  ];
}

/**
 * All 22 Built-In Category-Aware Particle Overlays (preserving the original 5 IDs
 * for full backward compatibility).
 */
export const BUILTIN_PARTICLE_PRESETS: BuiltinParticlePresetDef[] = [
  // ---- HOLIDAYS (6) ----
  {
    id: 'winter-snow',
    name: 'Snowflakes & Sparkles',
    shortName: 'Snowflakes',
    description: 'Crystalline drifting snowflakes with twinkling starlight',
    category: 'Holidays',
    subcategory: 'Christmas',
    extraSubcategories: ['Hanukkah', 'Kwanzaa'],
    motionMode: 'fall',
    svgPreview: `
      <g stroke="#E0F2FE" stroke-width="2.2" stroke-linecap="round">
        <line x1="36" y1="10" x2="36" y2="54"/><line x1="17" y1="21" x2="55" y2="43"/><line x1="55" y1="21" x2="17" y2="43"/>
        <path d="M31 15 L36 20 L41 15 M31 49 L36 44 L41 49" fill="none"/>
      </g>
      <path d="M66 12 L68 18 L74 20 L68 22 L66 28 L64 22 L58 20 L64 18 Z" fill="#FDE68A"/>
    `,
  },
  {
    id: 'floating-hearts',
    name: 'Floating Hearts',
    shortName: 'Floating Hearts',
    description: 'Soft romantic blush & crimson hearts rising with gentle sway',
    category: 'Holidays',
    subcategory: "Valentine's Day",
    extraSubcategories: ["Galentine's Day", "Mother's Day"],
    motionMode: 'rise',
    svgPreview: `
      <path d="M32 42 C20 33 14 25 18 17 C22 11 30 13 32 20 C34 13 42 11 46 17 C50 25 44 33 32 42 Z" fill="#FB7185"/>
      <path d="M58 30 C51 24 47 19 50 14 C52 10 57 11 58 16 C59 11 64 10 66 14 C69 19 65 24 58 30 Z" fill="#FDA4AF" opacity="0.9"/>
      <path d="M54 52 C49 48 46 44 48 40 C50 37 53 38 54 41 C55 38 58 37 60 40 C62 44 59 48 54 52 Z" fill="#F43F5E" opacity="0.8"/>
    `,
  },
  {
    id: 'bats-embers',
    name: 'Bats & Glowing Embers',
    shortName: 'Bats & Embers',
    description: 'Fluttering bat silhouettes paired with warm glowing autumn embers',
    category: 'Holidays',
    subcategory: 'Halloween',
    motionMode: 'float',
    svgPreview: `
      <path d="M16 32 Q26 20 36 28 Q42 22 48 28 Q58 20 68 32 Q56 30 50 36 Q42 32 34 36 Q28 30 16 32 Z" fill="#CBD5E1"/>
      <circle cx="22" cy="48" r="3.5" fill="#FB923C"/><circle cx="62" cy="18" r="2.8" fill="#F97316"/>
      <circle cx="48" cy="48" r="2.4" fill="#FDBA74"/><circle cx="28" cy="16" r="2" fill="#FDE047"/>
    `,
  },
  {
    id: 'autumn-leaves',
    name: 'Autumn Leaves',
    shortName: 'Autumn Leaves',
    description: 'Tumbling amber, rust, and golden maple leaves',
    category: 'Holidays',
    subcategory: 'Thanksgiving',
    extraSubcategories: ['Oktoberfest', "Father's Day"],
    motionMode: 'fall',
    svgPreview: `
      <path d="M36 12 L42 24 L54 22 L46 32 L52 42 L38 38 L36 52 L34 38 L20 42 L26 32 L18 22 L30 24 Z" fill="#D97706"/>
      <path d="M62 28 L66 36 L74 36 L68 42 L70 50 L62 46 L54 50 L56 42 L50 36 L58 36 Z" fill="#B45309" opacity="0.9"/>
    `,
  },
  {
    id: 'champagne-sparkles',
    name: 'Champagne Sparkles',
    shortName: 'Champagne Sparkles',
    description: 'Effervescent rising gold bubbles & crisp 4-point celebration glints',
    category: 'Holidays',
    subcategory: "New Year's Eve",
    extraSubcategories: ['Fourth of July', 'Lunar New Year', 'Mardi Gras', 'Cinco de Mayo', 'Game Day / Watch Party'],
    motionMode: 'rise',
    svgPreview: `
      <circle cx="26" cy="44" r="6" fill="none" stroke="#FDE68A" stroke-width="2"/>
      <circle cx="52" cy="36" r="4.5" fill="none" stroke="#FEF3C7" stroke-width="1.8"/>
      <circle cx="38" cy="24" r="3" fill="#FDE68A" opacity="0.7"/>
      <path d="M62 12 L64 19 L71 21 L64 23 L62 30 L60 23 L53 21 L60 19 Z" fill="#F5D061"/>
      <path d="M22 16 L23.5 20 L27.5 21.5 L23.5 23 L22 27 L20.5 23 L16.5 21.5 L20.5 20 Z" fill="#FFFDF5"/>
    `,
  },
  {
    id: 'spring-blossoms',
    name: 'Spring Blossoms',
    shortName: 'Spring Blossoms',
    description: 'Drifting pastel cherry & apple blossom petals',
    category: 'Holidays',
    subcategory: 'Easter',
    extraSubcategories: ["St. Patrick's Day", "Mother's Day"],
    motionMode: 'fall',
    svgPreview: `
      <g transform="translate(34,30)">
        <ellipse cx="0" cy="-10" rx="5" ry="9" fill="#FBCFE8"/>
        <ellipse cx="9.5" cy="-3" rx="5" ry="9" transform="rotate(72 9.5 -3)" fill="#F9A8D4"/>
        <ellipse cx="6" cy="8" rx="5" ry="9" transform="rotate(144 6 8)" fill="#FBCFE8"/>
        <ellipse cx="-6" cy="8" rx="5" ry="9" transform="rotate(-144 -6 8)" fill="#F9A8D4"/>
        <ellipse cx="-9.5" cy="-3" rx="5" ry="9" transform="rotate(-72 -9.5 -3)" fill="#FCE7F3"/>
        <circle cx="0" cy="0" r="3.5" fill="#FDE047"/>
      </g>
      <circle cx="62" cy="46" r="4.5" fill="#F9A8D4" opacity="0.8"/>
    `,
  },

  // ---- WEDDINGS (4) ----
  {
    id: 'rose-petals',
    name: 'Rose Petals',
    shortName: 'Rose Petals',
    description: 'Soft blush & crimson rose petals fluttering gently downward',
    category: 'Weddings',
    subcategory: null,
    motionMode: 'fall',
    svgPreview: `
      <path d="M26 14 C36 16, 38 28, 26 36 C16 30, 16 18, 26 14 Z" transform="rotate(-18 26 25)" fill="#F9A8B8"/>
      <path d="M54 16 C64 18, 65 30, 54 37 C44 31, 45 20, 54 16 Z" transform="rotate(24 54 26)" fill="#E11D48" opacity="0.88"/>
      <path d="M38 36 C47 38, 48 48, 38 55 C29 50, 29 40, 38 36 Z" transform="rotate(10 38 45)" fill="#FBCFE8"/>
    `,
  },
  {
    id: 'gold-leaf-flakes',
    name: 'Gold Leaf Flakes',
    shortName: 'Gold Leaf',
    description: 'Shimmering irregular metallic gold foil flakes drifting softly',
    category: 'Weddings',
    subcategory: null,
    motionMode: 'fall',
    svgPreview: `
      <polygon points="22,16 36,12 40,26 26,30" fill="#E5C158"/>
      <polygon points="48,22 64,18 68,30 52,36" fill="#F7DF94"/>
      <polygon points="28,38 42,35 45,48 30,52" fill="#C99C33"/>
      <polygon points="54,42 66,40 68,50 56,52" fill="#FFF3C4"/>
    `,
  },
  {
    id: 'champagne-bubbles',
    name: 'Champagne Bubbles',
    shortName: 'Champagne Bubbles',
    description: 'Delicate translucent rising pearls & champagne bubbles',
    category: 'Weddings',
    subcategory: null,
    motionMode: 'rise',
    svgPreview: `
      <circle cx="32" cy="36" r="11" fill="rgba(255,248,220,0.16)" stroke="#FDE68A" stroke-width="1.8"/>
      <circle cx="28" cy="32" r="2.5" fill="#FFFFFF" opacity="0.85"/>
      <circle cx="56" cy="24" r="7.5" fill="rgba(255,248,220,0.14)" stroke="#FEF3C7" stroke-width="1.5"/>
      <circle cx="50" cy="48" r="5" fill="rgba(255,248,220,0.16)" stroke="#FDE68A" stroke-width="1.3"/>
    `,
  },
  {
    id: 'eucalyptus-leaves',
    name: 'Eucalyptus Leaves',
    shortName: 'Eucalyptus',
    description: 'Graceful swaying sage-green botanical eucalyptus leaves',
    category: 'Weddings',
    subcategory: null,
    motionMode: 'fall',
    svgPreview: `
      <ellipse cx="30" cy="24" rx="11" ry="7" transform="rotate(-28 30 24)" fill="#86A789"/>
      <ellipse cx="52" cy="34" rx="12" ry="7.5" transform="rotate(22 52 34)" fill="#A3C1A6"/>
      <ellipse cx="34" cy="46" rx="10" ry="6.5" transform="rotate(-14 34 46)" fill="#6B8E70"/>
    `,
  },

  // ---- BIRTHDAYS (3) ----
  {
    id: 'golden-confetti',
    name: 'Confetti & Sparkles',
    shortName: 'Confetti',
    description: 'Tumbling metallic gold & celebratory confetti with glinting sparkles',
    category: 'Birthdays',
    subcategory: null,
    motionMode: 'fall',
    svgPreview: `
      <rect x="16" y="14" width="11" height="6" rx="1.5" transform="rotate(-24 21 17)" fill="#E5C567"/>
      <rect x="44" y="12" width="10" height="6" rx="1.5" transform="rotate(28 49 15)" fill="#F9A8D4"/>
      <rect x="28" y="34" width="12" height="6" rx="1.5" transform="rotate(18 34 37)" fill="#FDE047"/>
      <rect x="54" y="32" width="10" height="6" rx="1.5" transform="rotate(-35 59 35)" fill="#6EE7B7"/>
      <path d="M64 14 L66 19 L71 21 L66 23 L64 28 L62 23 L57 21 L62 19 Z" fill="#FFF6D1"/>
    `,
  },
  {
    id: 'floating-balloons',
    name: 'Floating Balloons',
    shortName: 'Balloons',
    description: 'Glossy party balloons with curved strings rising gently upward',
    category: 'Birthdays',
    subcategory: null,
    motionMode: 'rise',
    svgPreview: `
      <ellipse cx="30" cy="24" rx="11" ry="14" fill="#F472B6"/>
      <path d="M30 38 Q26 46 32 54" fill="none" stroke="#FBCFE8" stroke-width="1.5"/>
      <ellipse cx="54" cy="28" rx="10" ry="13" fill="#FBBF24"/>
      <path d="M54 41 Q58 48 52 56" fill="none" stroke="#FDE68A" stroke-width="1.5"/>
    `,
  },
  {
    id: 'metallic-streamers',
    name: 'Metallic Curled Streamers',
    shortName: 'Streamers',
    description: 'Spinning curled metallic party streamers tumbling down',
    category: 'Birthdays',
    subcategory: null,
    motionMode: 'fall',
    svgPreview: `
      <path d="M18 14 C28 18 14 30 28 36 C38 40 24 50 34 54" fill="none" stroke="#F59E0B" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M52 12 C62 18 46 28 60 36 C70 42 54 50 64 56" fill="none" stroke="#EC4899" stroke-width="3.5" stroke-linecap="round"/>
    `,
  },

  // ---- BABY SHOWER (3) ----
  {
    id: 'falling-stars',
    name: 'Stars & Sparkles',
    shortName: 'Stars & Sparkles',
    description: 'Glowing metallic stars floating with trailing stardust sparkles',
    category: 'Baby Shower',
    subcategory: null,
    motionMode: 'float',
    svgPreview: `
      <polygon points="34,12 38,22 49,22 40,29 43,39 34,33 25,39 28,29 19,22 30,22" fill="#F5D061"/>
      <polygon points="60,28 62.5,34 69,34 64,38 66,44 60,40.5 54,44 56,38 51,34 57.5,34" fill="#FFF3C4"/>
      <path d="M20 40 L21.5 44 L25.5 45.5 L21.5 47 L20 51 L18.5 47 L14.5 45.5 L18.5 44 Z" fill="#FDE68A"/>
    `,
  },
  {
    id: 'soap-bubbles',
    name: 'Iridescent Soap Bubbles',
    shortName: 'Soap Bubbles',
    description: 'Pastel rainbow-rimmed translucent bubbles floating upward',
    category: 'Baby Shower',
    subcategory: null,
    motionMode: 'rise',
    svgPreview: `
      <circle cx="30" cy="34" r="13" fill="rgba(186,230,253,0.18)" stroke="#93C5FD" stroke-width="2"/>
      <path d="M23 28 A8 8 0 0 1 32 23" fill="none" stroke="#FBCFE8" stroke-width="2" stroke-linecap="round"/>
      <circle cx="56" cy="24" r="8" fill="rgba(251,207,232,0.18)" stroke="#C4B5FD" stroke-width="1.8"/>
      <circle cx="54" cy="48" r="5.5" fill="rgba(167,243,208,0.18)" stroke="#6EE7B7" stroke-width="1.5"/>
    `,
  },
  {
    id: 'drifting-feathers',
    name: 'Soft Drifting Feathers',
    shortName: 'Feathers',
    description: 'Airy cream & blush feathers gliding gently side-to-side',
    category: 'Baby Shower',
    subcategory: null,
    motionMode: 'fall',
    svgPreview: `
      <path d="M20 46 Q32 20 56 14 Q46 38 20 46 Z" fill="#FFF1F2" stroke="#FBCFE8" stroke-width="1.5"/>
      <path d="M18 48 Q34 32 54 16" fill="none" stroke="#F9A8D4" stroke-width="1.4"/>
      <path d="M44 52 Q54 38 70 36 Q62 50 44 52 Z" fill="#FEF3C7" opacity="0.88"/>
    `,
  },

  // ---- GRADUATION (3) ----
  {
    id: 'blowing-ribbons',
    name: 'Blowing Ribbons',
    shortName: 'Blowing Ribbons',
    description: 'Curled satin ribbons drifting and swirling on gentle wind paths',
    category: 'Graduation',
    subcategory: null,
    motionMode: 'fall',
    svgPreview: `
      <path d="M12 24 C24 10, 34 34, 48 18 C56 10, 64 18, 70 14" fill="none" stroke="#E5C567" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M14 42 C26 28, 38 52, 54 36 C60 30, 66 36, 72 32" fill="none" stroke="#F472B6" stroke-width="4" stroke-linecap="round"/>
      <path d="M22 54 C32 46, 44 58, 60 48" fill="none" stroke="#63A8A3" stroke-width="3.5" stroke-linecap="round"/>
    `,
  },
  {
    id: 'foil-confetti',
    name: 'Gold & Silver Foil Confetti',
    shortName: 'Foil Confetti',
    description: 'Fluttering metallic gold & silver rectangles and diamonds',
    category: 'Graduation',
    subcategory: null,
    motionMode: 'fall',
    svgPreview: `
      <rect x="18" y="14" width="12" height="7" rx="1" transform="rotate(-20 24 17)" fill="#E5C158"/>
      <rect x="46" y="16" width="12" height="7" rx="1" transform="rotate(24 52 19)" fill="#E2E8F0"/>
      <polygon points="32,34 38,42 32,50 26,42" fill="#FDE68A"/>
      <polygon points="58,36 64,44 58,52 52,44" fill="#CBD5E1"/>
    `,
  },
  {
    id: 'grad-caps',
    name: 'Tossing Grad Caps',
    shortName: 'Grad Caps',
    description: 'Crisp mortarboard silhouettes with gold tassels tumbling gently',
    category: 'Graduation',
    subcategory: null,
    motionMode: 'fall',
    svgPreview: `
      <polygon points="42,14 66,24 42,34 18,24" fill="#E2E8F0"/>
      <path d="M28 29 V38 Q42 44 56 38 V29" fill="#94A3B8"/>
      <path d="M62 25 V40" stroke="#F5D061" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="62" cy="42" r="2.8" fill="#F5D061"/>
    `,
  },

  // ---- GENERAL / ACCENTS (3) ----
  {
    id: 'fairy-lights',
    name: 'Warm Fairy Lights / Bokeh',
    shortName: 'Fairy Lights',
    description: 'Softly pulsing warm amber-gold fairy light orbs',
    category: 'General / Accents',
    subcategory: null,
    motionMode: 'float',
    svgPreview: `
      <circle cx="28" cy="28" r="12" fill="rgba(253,224,71,0.35)"/>
      <circle cx="28" cy="28" r="5" fill="#FEF08A"/>
      <circle cx="56" cy="22" r="9" fill="rgba(251,191,36,0.35)"/>
      <circle cx="56" cy="22" r="3.5" fill="#FFFBEB"/>
      <circle cx="48" cy="46" r="10" fill="rgba(245,158,11,0.3)"/>
      <circle cx="48" cy="46" r="4" fill="#FDE68A"/>
    `,
  },
  {
    id: 'luxury-gold-shimmer',
    name: 'Luxury Gold Shimmer',
    shortName: 'Gold Shimmer',
    description: 'Fine twinkling gold stardust glinting across the invitation',
    category: 'General / Accents',
    subcategory: null,
    motionMode: 'float',
    svgPreview: `
      <path d="M28 14 L30 22 L38 24 L30 26 L28 34 L26 26 L18 24 L26 22 Z" fill="#F5D061"/>
      <path d="M58 26 L59.5 32 L65.5 33.5 L59.5 35 L58 41 L56.5 35 L50.5 33.5 L56.5 32 Z" fill="#FFF8DC"/>
      <circle cx="42" cy="48" r="2.2" fill="#E5C158"/><circle cx="20" cy="46" r="1.8" fill="#FEF08A"/>
      <circle cx="64" cy="14" r="2" fill="#FDE68A"/>
    `,
  },
  {
    id: 'petals-light-dust',
    name: 'Soft Petals & Light Dust',
    shortName: 'Petals & Dust',
    description: 'Delicate ivory petals mixed with warm glowing light motes',
    category: 'General / Accents',
    subcategory: null,
    motionMode: 'float',
    svgPreview: `
      <path d="M28 18 C38 20 39 32 28 38 C18 32 19 21 28 18 Z" transform="rotate(-15 28 28)" fill="#FFFDF5" opacity="0.92"/>
      <path d="M54 32 C62 34 63 44 54 50 C46 45 46 35 54 32 Z" transform="rotate(18 54 41)" fill="#FDE68A" opacity="0.85"/>
      <circle cx="56" cy="16" r="2.6" fill="#FFFBEB"/><circle cx="24" cy="48" r="2.2" fill="#FDE68A"/>
    `,
  },
];

export function getBuiltinParticlePreset(
  id: MotionEffectPreset
): BuiltinParticlePresetDef | undefined {
  return BUILTIN_PARTICLE_PRESETS.find((p) => p.id === id);
}

export function doesPresetMatchCategory(
  preset: BuiltinParticlePresetDef,
  category: ElementMainCategory,
  holidaySubcategory: 'all' | HolidaySubcategory = 'all'
): boolean {
  if (category === 'Custom') return false;
  if (preset.category !== category) return false;
  if (category === 'Holidays' && holidaySubcategory !== 'all') {
    return (
      preset.subcategory === holidaySubcategory ||
      Boolean(preset.extraSubcategories?.includes(holidaySubcategory))
    );
  }
  return true;
}

// ---------------- CANVAS 2D RENDERERS FOR THE 17 NEW PRESETS ----------------
const TWO_PI = Math.PI * 2;

function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrap01(v: number): number {
  const r = v % 1;
  return r < 0 ? r + 1 : r;
}

interface GenericParticle {
  x0: number;
  y0: number;
  speed: number;
  swayAmp: number;
  swayCycles: number;
  phase: number;
  size: number;
  rotSpeed: number;
  flipSpeed: number;
  colorIdx: number;
  alpha: number;
}

const PRESET_PARTICLE_POOL: GenericParticle[] = (() => {
  const rng = createSeededRng(314159);
  const total = 72;
  return Array.from({ length: total }, (_, idx) => ({
    x0: rng(),
    y0: wrap01((idx + rng() * 0.85) / total),
    speed: 0.75 + rng() * 0.65,
    swayAmp: 0.02 + rng() * 0.055,
    swayCycles: 1 + Math.floor(rng() * 2),
    phase: rng(),
    size: 6 + rng() * 8,
    rotSpeed: (rng() < 0.5 ? 1 : -1) * (0.4 + rng() * 1.4),
    flipSpeed: 1 + Math.floor(rng() * 2),
    colorIdx: Math.floor(rng() * 4),
    alpha: 0.68 + rng() * 0.3,
  }));
})();

function drawGlint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha: number,
  color: string
) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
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

function getDefaultPaletteForPreset(
  preset: BuiltinParticlePresetId
): [string, string, string, string] {
  switch (preset) {
    case 'floating-hearts':
      return ['#FDA4AF', '#FB7185', '#F43F5E', '#FFE4E6'];
    case 'bats-embers':
      return ['#1E293B', '#334155', '#FB923C', '#FDE047'];
    case 'autumn-leaves':
      return ['#F59E0B', '#D97706', '#B45309', '#DC2626'];
    case 'champagne-sparkles':
      return ['#FFFDF5', '#FEF3C7', '#FDE68A', '#E5C158'];
    case 'spring-blossoms':
      return ['#FCE7F3', '#FBCFE8', '#F9A8D4', '#FFF1F2'];
    case 'gold-leaf-flakes':
      return ['#FFF5C8', '#F7DF94', '#E5C158', '#B88920'];
    case 'champagne-bubbles':
      return ['#FFFBEB', '#FEF3C7', '#FDE68A', '#FFFFFF'];
    case 'eucalyptus-leaves':
      return ['#A3C1A6', '#86A789', '#6B8E70', '#CBE0CD'];
    case 'floating-balloons':
      return ['#F472B6', '#FBBF24', '#60A5FA', '#34D399'];
    case 'metallic-streamers':
      return ['#F59E0B', '#EC4899', '#38BDF8', '#E5C158'];
    case 'soap-bubbles':
      return ['#BAE6FD', '#FBCFE8', '#DDD6FE', '#A7F3D0'];
    case 'drifting-feathers':
      return ['#FFFFFF', '#FFF1F2', '#FEF3C7', '#FBCFE8'];
    case 'foil-confetti':
      return ['#F7DF94', '#E5C158', '#F1F5F9', '#CBD5E1'];
    case 'grad-caps':
      return ['#1E293B', '#334155', '#0F172A', '#F5D061'];
    case 'fairy-lights':
      return ['#FFFBEB', '#FEF08A', '#FDE047', '#F59E0B'];
    case 'luxury-gold-shimmer':
      return ['#FFFDF5', '#FEF08A', '#F5D061', '#D4AF37'];
    case 'petals-light-dust':
      return ['#FFFDF5', '#FEF3C7', '#FBCFE8', '#FDE68A'];
    default:
      return ['#FFF5C8', '#F7DF94', '#E5C158', '#C99C33'];
  }
}

/**
 * Renders any of the 17 newly added built-in Canvas 2D particle presets with
 * full support for `fall` / `rise` / `float` motion modes, `speed`, `density`,
 * and harmonious `tintColor`.
 */
export function drawExtendedParticlePreset(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  preset: BuiltinParticlePresetId,
  t: number,
  scale: number,
  tuning: ParticleTuningConfig
): boolean {
  const def = getBuiltinParticlePreset(preset);
  if (!def) return false;

  // The original 5 presets are handled directly in motionEngine.ts
  if (
    preset === 'winter-snow' ||
    preset === 'golden-confetti' ||
    preset === 'blowing-ribbons' ||
    preset === 'rose-petals' ||
    preset === 'falling-stars'
  ) {
    return false;
  }

  const palette = tuning.tintColor
    ? buildTintPalette(tuning.tintColor)
    : getDefaultPaletteForPreset(preset);

  const baseCount =
    preset === 'luxury-gold-shimmer' || preset === 'fairy-lights' ? 40 : 28;
  const count = Math.max(
    6,
    Math.min(PRESET_PARTICLE_POOL.length, Math.round(baseCount * tuning.density))
  );

  const pad = 34 * scale;
  const spanY = height + pad * 2;
  const speedT = t * tuning.speed;

  for (let i = 0; i < count; i += 1) {
    const p = PRESET_PARTICLE_POOL[i];
    const color = palette[p.colorIdx % palette.length];
    const accent = palette[(p.colorIdx + 1) % palette.length];

    let nx: number;
    let ny: number;
    if (def.motionMode === 'rise') {
      ny = wrap01(p.y0 - p.speed * 0.85 * speedT);
      nx = wrap01(
        p.x0 + Math.sin(TWO_PI * (speedT * p.swayCycles + p.phase)) * p.swayAmp
      );
    } else if (def.motionMode === 'float') {
      ny = wrap01(
        p.y0 +
          Math.sin(TWO_PI * (speedT * 0.45 + p.phase)) * 0.07 +
          speedT * 0.14 * (i % 2 === 0 ? -1 : 1)
      );
      nx = wrap01(
        p.x0 + Math.cos(TWO_PI * (speedT * 0.55 + p.phase)) * (p.swayAmp * 1.3)
      );
    } else {
      // fall
      ny = wrap01(p.y0 + p.speed * speedT);
      nx = wrap01(
        p.x0 + Math.sin(TWO_PI * (speedT * p.swayCycles + p.phase)) * p.swayAmp
      );
    }

    const x = nx * width;
    const y = ny * spanY - pad;
    const edgeFade = Math.min(1, Math.min(ny * 7, (1 - ny) * 7));
    const s = p.size * scale;
    const rot = TWO_PI * (speedT * p.rotSpeed * 0.45 + p.phase);
    const pulse = 0.55 + 0.45 * Math.sin(TWO_PI * (speedT * 1.8 + p.phase));

    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = p.alpha * edgeFade;

    switch (preset) {
      case 'floating-hearts': {
        ctx.rotate(Math.sin(TWO_PI * (speedT + p.phase)) * 0.25);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.6);
        ctx.bezierCurveTo(-s * 1.1, -s * 0.2, -s * 0.65, -s * 1.05, 0, -s * 0.35);
        ctx.bezierCurveTo(s * 0.65, -s * 1.05, s * 1.1, -s * 0.2, 0, s * 0.6);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'bats-embers': {
        if (i % 3 === 0) {
          // Glowing ember mote
          const [cr, cg, cb] = hexToRgbTuple(tuning.tintColor ?? '#FB923C');
          const r = s * 0.75;
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.8);
          g.addColorStop(0, `rgba(255,245,210,${(0.95 * pulse).toFixed(2)})`);
          g.addColorStop(0.45, `rgba(${cr},${cg},${cb},${(0.7 * pulse).toFixed(2)})`);
          g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.8, 0, TWO_PI);
          ctx.fill();
        } else {
          // Fluttering bat silhouette
          const flap = Math.sin(TWO_PI * (speedT * 3.5 + p.phase)) * 0.35;
          ctx.rotate(Math.sin(TWO_PI * (speedT + p.phase)) * 0.2);
          ctx.fillStyle = tuning.tintColor ? palette[3] : '#1E293B';
          ctx.beginPath();
          ctx.moveTo(0, -s * 0.2);
          ctx.quadraticCurveTo(s * 0.6, -s * (0.9 + flap), s * 1.3, -s * flap);
          ctx.quadraticCurveTo(s * 0.65, s * 0.2, s * 0.35, s * 0.45);
          ctx.lineTo(0, s * 0.2);
          ctx.lineTo(-s * 0.35, s * 0.45);
          ctx.quadraticCurveTo(-s * 0.65, s * 0.2, -s * 1.3, -s * flap);
          ctx.quadraticCurveTo(-s * 0.6, -s * (0.9 + flap), 0, -s * 0.2);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }

      case 'autumn-leaves': {
        ctx.rotate(rot);
        ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(TWO_PI * (speedT + p.phase))));
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.4, -s * 0.35);
        ctx.lineTo(s * 0.95, -s * 0.25);
        ctx.lineTo(s * 0.45, s * 0.2);
        ctx.lineTo(s * 0.6, s * 0.85);
        ctx.lineTo(0, s * 0.5);
        ctx.lineTo(-s * 0.6, s * 0.85);
        ctx.lineTo(-s * 0.45, s * 0.2);
        ctx.lineTo(-s * 0.95, -s * 0.25);
        ctx.lineTo(-s * 0.4, -s * 0.35);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'champagne-sparkles': {
        if (i % 2 === 0) {
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(1, scale * 1.2);
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.55, 0, TWO_PI);
          ctx.stroke();
        } else {
          drawGlint(ctx, 0, 0, s * (0.55 + 0.5 * pulse), p.alpha * edgeFade * pulse, color);
        }
        break;
      }

      case 'spring-blossoms': {
        ctx.rotate(rot);
        ctx.fillStyle = color;
        for (let k = 0; k < 5; k += 1) {
          ctx.save();
          ctx.rotate((k * TWO_PI) / 5);
          ctx.beginPath();
          ctx.ellipse(0, -s * 0.48, s * 0.26, s * 0.45, 0, 0, TWO_PI);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = tuning.tintColor ? palette[0] : '#FDE047';
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.2, 0, TWO_PI);
        ctx.fill();
        break;
      }

      case 'gold-leaf-flakes': {
        ctx.rotate(rot);
        ctx.scale(1, 0.3 + 0.7 * Math.abs(Math.cos(TWO_PI * (speedT * 1.6 + p.phase))));
        const g = ctx.createLinearGradient(-s, -s, s, s);
        g.addColorStop(0, palette[0]);
        g.addColorStop(0.5, color);
        g.addColorStop(1, palette[3]);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-s * 0.7, -s * 0.45);
        ctx.lineTo(s * 0.55, -s * 0.75);
        ctx.lineTo(s * 0.85, s * 0.35);
        ctx.lineTo(-s * 0.35, s * 0.7);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'champagne-bubbles': {
        const r = s * 0.78;
        ctx.fillStyle = 'rgba(255,250,235,0.16)';
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1, scale * 1.15);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TWO_PI);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.arc(-r * 0.32, -r * 0.32, r * 0.22, 0, TWO_PI);
        ctx.fill();
        break;
      }

      case 'eucalyptus-leaves': {
        ctx.rotate(rot * 0.7);
        ctx.scale(1, 0.65 + 0.35 * Math.cos(TWO_PI * (speedT + p.phase)));
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.9, s * 0.55, 0, 0, TWO_PI);
        ctx.fill();
        ctx.strokeStyle = palette[0];
        ctx.lineWidth = Math.max(0.8, scale * 0.9);
        ctx.beginPath();
        ctx.moveTo(-s * 0.75, 0);
        ctx.lineTo(s * 0.75, 0);
        ctx.stroke();
        break;
      }

      case 'floating-balloons': {
        const rx = s * 0.85;
        const ry = s * 1.08;
        ctx.rotate(Math.sin(TWO_PI * (speedT + p.phase)) * 0.14);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, TWO_PI);
        ctx.fill();
        // Gloss highlight
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.beginPath();
        ctx.ellipse(-rx * 0.32, -ry * 0.28, rx * 0.22, ry * 0.32, -0.35, 0, TWO_PI);
        ctx.fill();
        // Curved string
        ctx.strokeStyle = accent;
        ctx.lineWidth = Math.max(1, scale * 1.05);
        ctx.beginPath();
        ctx.moveTo(0, ry);
        ctx.quadraticCurveTo(
          Math.sin(TWO_PI * (speedT * 2 + p.phase)) * s * 0.5,
          ry + s * 0.8,
          0,
          ry + s * 1.5
        );
        ctx.stroke();
        break;
      }

      case 'metallic-streamers': {
        ctx.rotate(rot);
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1.8, scale * 2.4);
        ctx.lineCap = 'round';
        const wave = Math.sin(TWO_PI * (speedT * 2.2 + p.phase)) * s * 0.5;
        ctx.beginPath();
        ctx.moveTo(-s * 1.2, 0);
        ctx.bezierCurveTo(-s * 0.4, -wave, s * 0.4, wave, s * 1.2, 0);
        ctx.stroke();
        break;
      }

      case 'soap-bubbles': {
        const r = s * 0.95;
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1.2, scale * 1.4);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TWO_PI);
        ctx.fill();
        ctx.stroke();
        // Iridescent rim highlight
        ctx.strokeStyle = accent;
        ctx.lineWidth = Math.max(1, scale * 1.2);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.78, -Math.PI * 0.85, -Math.PI * 0.3);
        ctx.stroke();
        break;
      }

      case 'drifting-feathers': {
        ctx.rotate(Math.sin(TWO_PI * (speedT + p.phase)) * 0.55 - 0.3);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-s * 1.2, s * 0.35);
        ctx.quadraticCurveTo(0, -s * 0.7, s * 1.25, -s * 0.25);
        ctx.quadraticCurveTo(s * 0.25, s * 0.65, -s * 1.2, s * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = Math.max(0.8, scale);
        ctx.beginPath();
        ctx.moveTo(-s * 1.35, s * 0.42);
        ctx.quadraticCurveTo(0, 0, s * 1.15, -s * 0.22);
        ctx.stroke();
        break;
      }

      case 'foil-confetti': {
        ctx.rotate(rot);
        ctx.scale(1, 0.24 + 0.76 * Math.abs(Math.cos(TWO_PI * (speedT * 2 + p.phase))));
        ctx.fillStyle = color;
        if (i % 2 === 0) {
          ctx.fillRect(-s * 0.65, -s * 0.35, s * 1.3, s * 0.7);
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -s * 0.65);
          ctx.lineTo(s * 0.5, 0);
          ctx.lineTo(0, s * 0.65);
          ctx.lineTo(-s * 0.5, 0);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }

      case 'grad-caps': {
        ctx.rotate(rot * 0.65);
        ctx.fillStyle = tuning.tintColor ? palette[3] : '#1E293B';
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.6);
        ctx.lineTo(s * 1.05, 0);
        ctx.lineTo(0, s * 0.6);
        ctx.lineTo(-s * 1.05, 0);
        ctx.closePath();
        ctx.fill();
        // Gold tassel
        ctx.strokeStyle = tuning.tintColor ? palette[0] : '#F5D061';
        ctx.lineWidth = Math.max(1.2, scale * 1.4);
        ctx.beginPath();
        ctx.moveTo(s * 0.85, 0);
        ctx.lineTo(s * 0.95, s * 0.75);
        ctx.stroke();
        break;
      }

      case 'fairy-lights': {
        const [cr, cg, cb] = hexToRgbTuple(color);
        const r = s * (1.2 + 0.45 * pulse);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, `rgba(255,253,240,${(0.9 * pulse).toFixed(2)})`);
        g.addColorStop(0.4, `rgba(${cr},${cg},${cb},${(0.45 * pulse).toFixed(2)})`);
        g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TWO_PI);
        ctx.fill();
        break;
      }

      case 'luxury-gold-shimmer': {
        drawGlint(
          ctx,
          0,
          0,
          s * (0.42 + 0.65 * pulse),
          p.alpha * edgeFade * Math.pow(pulse, 1.8),
          color
        );
        break;
      }

      case 'petals-light-dust': {
        if (i % 2 === 0) {
          ctx.rotate(rot * 0.55);
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(0, -s * 0.75);
          ctx.bezierCurveTo(s * 0.7, -s * 0.5, s * 0.75, s * 0.4, 0, s * 0.75);
          ctx.bezierCurveTo(-s * 0.7, s * 0.4, -s * 0.65, -s * 0.5, 0, -s * 0.75);
          ctx.closePath();
          ctx.fill();
        } else {
          drawGlint(ctx, 0, 0, s * 0.55 * pulse, p.alpha * edgeFade * pulse, accent);
        }
        break;
      }
    }

    ctx.restore();
  }

  return true;
}
