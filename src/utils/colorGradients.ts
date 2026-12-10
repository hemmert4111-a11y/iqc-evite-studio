import type React from 'react';

export interface ColorGradientValue {
  enabled: boolean;
  colors: string[];
  angle: number; // 0 - 360
}

export interface PresetGradientSwatch {
  id: string;
  label: string;
  colors: string[];
  angle: number;
}

export const PRESET_GRADIENT_SWATCHES: PresetGradientSwatch[] = [
  {
    id: 'sunset-gold',
    label: 'Sunset Gold',
    colors: ['#F59E0B', '#D97706', '#FDE68A'],
    angle: 135,
  },
  {
    id: 'rose-champagne',
    label: 'Rose Champagne',
    colors: ['#F4C2C2', '#C98278', '#FDE8E1'],
    angle: 135,
  },
  {
    id: 'midnight-aurora',
    label: 'Midnight Aurora',
    colors: ['#0F1C2E', '#2563EB', '#38BDF8'],
    angle: 135,
  },
  {
    id: 'royal-emerald',
    label: 'Royal Emerald',
    colors: ['#064E3B', '#10B981', '#A7F3D0'],
    angle: 135,
  },
  {
    id: 'berry-velvet',
    label: 'Berry Velvet',
    colors: ['#782230', '#BE185D', '#F472B6'],
    angle: 135,
  },
  {
    id: 'ocean-mist',
    label: 'Ocean Mist',
    colors: ['#0E7490', '#38BDF8', '#BAE6FD'],
    angle: 90,
  },
  {
    id: 'lavender-dusk',
    label: 'Lavender Dusk',
    colors: ['#4C1D95', '#8B5CF6', '#F0ABFC'],
    angle: 135,
  },
  {
    id: 'warm-copper',
    label: 'Warm Copper',
    colors: ['#7C2D12', '#C2410C', '#FDBA74'],
    angle: 135,
  },
];

const HEX_REGEX = /#[0-9a-fA-F]{6}\b/g;

export function isGradientValue(value?: string | null): boolean {
  if (!value || typeof value !== 'string') return false;
  return value.trim().toLowerCase().startsWith('linear-gradient(');
}

export function normalizeHexSafe(value: string, fallback = '#D4AF37'): string {
  const clean = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) return clean.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    const r = clean[1];
    const g = clean[2];
    const b = clean[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

/**
 * Serializes a ColorGradientValue (2 or 3 stops + angle) into a CSS linear-gradient string.
 */
export function toCssLinearGradient(
  gradient: Pick<ColorGradientValue, 'colors' | 'angle'>
): string {
  const stops = (gradient.colors.length >= 2 ? gradient.colors : ['#D4AF37', '#F3D89B'])
    .slice(0, 3)
    .map((c) => normalizeHexSafe(c));
  const angle = Number.isFinite(gradient.angle)
    ? ((Math.round(gradient.angle) % 360) + 360) % 360
    : 135;
  return `linear-gradient(${angle}deg, ${stops.join(', ')})`;
}

/**
 * Parses either a CSS `linear-gradient(...)` string or a solid `#hex` string
 * into a structured ColorGradientValue. Always backward-compatible with solid hex.
 */
export function parseColorGradient(value?: string | null): ColorGradientValue {
  if (!value || typeof value !== 'string') {
    return { enabled: false, colors: ['#D4AF37', '#F3D89B'], angle: 135 };
  }
  const trimmed = value.trim();
  if (!isGradientValue(trimmed)) {
    const solid = normalizeHexSafe(trimmed, '#D4AF37');
    return {
      enabled: false,
      colors: [solid, solid === '#FFFFFF' ? '#E5C567' : '#F3D89B'],
      angle: 135,
    };
  }

  const angleMatch = trimmed.match(/(-?\d+(?:\.\d+)?)deg/i);
  const angle = angleMatch
    ? ((Math.round(parseFloat(angleMatch[1])) % 360) + 360) % 360
    : 135;
  const hexMatches = trimmed.match(HEX_REGEX);
  const colors =
    hexMatches && hexMatches.length >= 2
      ? hexMatches.slice(0, 3).map((c) => c.toUpperCase())
      : ['#D4AF37', '#F3D89B'];

  return { enabled: true, colors, angle };
}

/**
 * Returns the primary solid `#hex` color for any solid or gradient color value.
 * Used for SVG fallbacks, opacity alpha conversions, light/dark contrast checks, and recent swatches.
 */
export function getFallbackSolidColor(
  value?: string | null,
  defaultHex = '#D4AF37'
): string {
  if (!value || typeof value !== 'string') return defaultHex;
  const trimmed = value.trim();
  if (!isGradientValue(trimmed)) {
    return normalizeHexSafe(trimmed, defaultHex);
  }
  const parsed = parseColorGradient(trimmed);
  return normalizeHexSafe(parsed.colors[0] ?? defaultHex, defaultHex);
}

/**
 * Returns a React background style that renders either a solid color or linear-gradient swatch cleanly.
 */
export function getSwatchBackgroundStyle(value?: string | null): React.CSSProperties {
  if (!value) return { backgroundColor: '#D4AF37' };
  if (isGradientValue(value)) {
    return { background: value };
  }
  return { backgroundColor: value };
}

/**
 * Returns CSS properties to paint a linear-gradient cleanly onto text elements.
 */
export function getGradientTextCss(
  gradientCss: string,
  dropShadowFilter?: string
): React.CSSProperties {
  return {
    display: 'inline-block',
    backgroundImage: gradientCss,
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    color: 'transparent',
    ...(dropShadowFilter ? { filter: dropShadowFilter } : {}),
  };
}

/**
 * Returns CSS properties for Body text supporting both solid hex and linear gradients.
 */
export function getBodyTextColorStyle(
  value: string,
  textShadow?: string
): React.CSSProperties {
  if (isGradientValue(value)) {
    return {
      backgroundImage: value,
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      color: 'transparent',
    };
  }
  return {
    color: value,
    WebkitTextFillColor: value,
    ...(textShadow ? { textShadow } : {}),
  };
}
