import { hexToRgb, rgbToHex } from './artistLayerEngine';

export interface ColorHarmonyGroup {
  id: string;
  label: string;
  colors: string[];
}

export interface CuratedEventPalette {
  id: string;
  name: string;
  colors: string[];
}

export const CURATED_EVENT_PALETTES: CuratedEventPalette[] = [
  {
    id: 'midnight-gold',
    name: 'Midnight & Gold',
    colors: ['#0F1C2E', '#1E3352', '#D4AF37', '#F3D89B', '#FFFDF8'],
  },
  {
    id: 'blush-wedding',
    name: 'Blush Wedding',
    colors: ['#5E3A42', '#B76E79', '#E6B2BA', '#F7DCE0', '#FFF9F7'],
  },
  {
    id: 'botanical-sage',
    name: 'Botanical Sage',
    colors: ['#243B2E', '#4F775C', '#8FB098', '#D7E3D4', '#C9A24B'],
  },
  {
    id: 'holiday-cranberry',
    name: 'Holiday Cranberry',
    colors: ['#163B2C', '#8B1E2B', '#C93844', '#D4AF37', '#FBF4E8'],
  },
  {
    id: 'pastel-baby',
    name: 'Pastel Baby Shower',
    colors: ['#6B8CAE', '#A8C8E8', '#F2C6D0', '#F8E3B8', '#FFFDF8'],
  },
  {
    id: 'neon-birthday',
    name: 'Neon Birthday',
    colors: ['#1A103D', '#FF2E93', '#A855F7', '#38BDF8', '#FACC15'],
  },
  {
    id: 'terracotta-autumn',
    name: 'Terracotta Autumn',
    colors: ['#4A2518', '#B85334', '#D98A5F', '#E8C39E', '#3A5344'],
  },
];

function rgbToHslDeg(r: number, g: number, b: number): [number, number, number] {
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
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

function hslDegToHex(hDeg: number, sPct: number, lPct: number): string {
  const h = (((hDeg % 360) + 360) % 360) / 360;
  const s = Math.max(0, Math.min(100, sPct)) / 100;
  const l = Math.max(0, Math.min(100, lPct)) / 100;

  if (s === 0) {
    const v = Math.round(l * 255);
    return rgbToHex(v, v, v).toUpperCase();
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (tIn: number) => {
    let t = tIn;
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return rgbToHex(
    hue2rgb(h + 1 / 3) * 255,
    hue2rgb(h) * 255,
    hue2rgb(h - 1 / 3) * 255
  ).toUpperCase();
}

/**
 * Generates live color harmony swatches from any active hex color.
 */
export function getColorHarmonies(baseHex: string): ColorHarmonyGroup[] {
  const [r, g, b] = hexToRgb(baseHex);
  const [h, sRaw, lRaw] = rgbToHslDeg(r, g, b);
  const s = Math.max(18, sRaw);
  const l = Math.max(20, Math.min(82, lRaw));

  return [
    {
      id: 'complementary',
      label: 'Complementary',
      colors: [
        baseHex.toUpperCase(),
        hslDegToHex(h + 180, s, l),
        hslDegToHex(h + 180, s, Math.min(88, l + 18)),
        hslDegToHex(h, s, Math.max(18, l - 18)),
      ],
    },
    {
      id: 'analogous',
      label: 'Analogous',
      colors: [
        hslDegToHex(h - 32, s, l),
        hslDegToHex(h - 16, s, l),
        baseHex.toUpperCase(),
        hslDegToHex(h + 16, s, l),
        hslDegToHex(h + 32, s, l),
      ],
    },
    {
      id: 'triadic',
      label: 'Triadic',
      colors: [
        baseHex.toUpperCase(),
        hslDegToHex(h + 120, s, l),
        hslDegToHex(h + 240, s, l),
      ],
    },
    {
      id: 'split-comp',
      label: 'Split-Comp',
      colors: [
        baseHex.toUpperCase(),
        hslDegToHex(h + 150, s, l),
        hslDegToHex(h + 210, s, l),
      ],
    },
    {
      id: 'tints-shades',
      label: 'Tints & Shades',
      colors: [
        hslDegToHex(h, sRaw, Math.min(94, lRaw + 32)),
        hslDegToHex(h, sRaw, Math.min(86, lRaw + 16)),
        baseHex.toUpperCase(),
        hslDegToHex(h, sRaw, Math.max(16, lRaw - 16)),
        hslDegToHex(h, sRaw, Math.max(8, lRaw - 30)),
      ],
    },
  ];
}

const SPECTRUM_QUICK_SWATCHES_KEY = 'iqc_evite_quick_swatches';
const QUICK_SWATCHES_LEGACY_KEY = 'iqc_quick_swatches';
const QUICK_SWATCHES_SYNC_EVENT = 'iqc-quick-swatches-updated';

/**
 * Appends/saves colors into the studio's 8-slot Quick Swatches localStorage key
 * and broadcasts the live sync event so every SpectrumColorPicker updates instantly.
 */
export function saveColorsToStudioQuickSwatches(newHexes: string[]): string[] {
  const cleanIncoming = newHexes
    .map((c) => c.trim().toUpperCase())
    .filter((c) => /^#[0-9A-F]{6}$/.test(c));

  let current: string[] = [
    '#D4AF37',
    '#F5DEB3',
    '#1A1A1A',
    '#FFFFFF',
    '#1B5E3A',
    '#8B2635',
    '#1E242B',
    '#F4C2C2',
  ];

  try {
    const raw =
      window.localStorage.getItem(SPECTRUM_QUICK_SWATCHES_KEY) ||
      window.localStorage.getItem(QUICK_SWATCHES_LEGACY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === 8) {
        current = parsed.map((v, i) =>
          typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v)
            ? v.toUpperCase()
            : current[i]
        );
      }
    }
  } catch {
    // Keep defaults
  }

  // Prepend unique incoming colors and keep 8 slots cleanly
  const merged: string[] = [];
  for (const hex of [...cleanIncoming, ...current]) {
    if (!merged.includes(hex)) {
      merged.push(hex);
    }
    if (merged.length === 8) break;
  }
  while (merged.length < 8) {
    merged.push(current[merged.length] ?? '#D4AF37');
  }

  try {
    const serialized = JSON.stringify(merged);
    window.localStorage.setItem(SPECTRUM_QUICK_SWATCHES_KEY, serialized);
    window.localStorage.setItem(QUICK_SWATCHES_LEGACY_KEY, serialized);
  } catch {
    // Ignore storage quota errors
  }

  window.dispatchEvent(
    new CustomEvent(QUICK_SWATCHES_SYNC_EVENT, { detail: merged })
  );
  return merged;
}
