import type { CSSProperties } from 'react';
import type { ArtistTextItem, ArtistTextStyleId } from '../types/artistPad';
import type { TextEffectMode } from '../types/evite';
import {
  getFallbackSolidColor,
  getGradientTextCss,
  isGradientValue,
  parseColorGradient,
} from './colorGradients';

export interface ArtistTextStyleOption {
  id: ArtistTextStyleId;
  label: string;
  swatchBg: string;
}

export interface UnifiedTextFinishOption {
  id: TextEffectMode;
  artistStyleId?: ArtistTextStyleId;
  label: string;
  shortLabel: string;
  /** Fixed metallic foil fills (Gold, Rose Gold, Silver) clear when a custom color is picked */
  isFixedMetallic: boolean;
  /** True when the finish renders via background-clip: text + transparent fill */
  isClippedFill: boolean;
  /** Preview swatch background CSS for visual finish cards */
  swatchBg: string;
}

export const UNIFIED_TEXT_FINISH_OPTIONS: UnifiedTextFinishOption[] = [
  {
    id: 'none',
    artistStyleId: 'solid',
    label: 'Standard Solid',
    shortLabel: 'Solid',
    isFixedMetallic: false,
    isClippedFill: false,
    swatchBg: 'linear-gradient(135deg, #1E293B, #0F172A)',
  },
  {
    id: 'gold',
    artistStyleId: 'gold-foil',
    label: 'Liquid Gold Foil',
    shortLabel: 'Gold Foil',
    isFixedMetallic: true,
    isClippedFill: true,
    swatchBg:
      'linear-gradient(135deg, #FFF5C8 0%, #E5C158 32%, #9A6E14 58%, #F8E296 82%, #C89B30 100%)',
  },
  {
    id: 'rose-gold',
    artistStyleId: 'rose-gold',
    label: 'Rose Gold Foil',
    shortLabel: 'Rose Gold',
    isFixedMetallic: true,
    isClippedFill: true,
    swatchBg:
      'linear-gradient(135deg, #FFF0E8 0%, #EAB3A8 34%, #A55E56 60%, #F9D7CC 84%, #C98178 100%)',
  },
  {
    id: 'silver',
    artistStyleId: 'chrome-silver',
    label: 'Chrome / Silver',
    shortLabel: 'Chrome',
    isFixedMetallic: true,
    isClippedFill: true,
    swatchBg:
      'linear-gradient(135deg, #FFFFFF 0%, #CBD5E1 30%, #64748B 54%, #F8FAFC 78%, #94A3B8 100%)',
  },
  {
    id: 'watercolor-wash',
    artistStyleId: 'watercolor-wash',
    label: 'Watercolor Wash',
    shortLabel: 'Watercolor',
    isFixedMetallic: false,
    isClippedFill: true,
    swatchBg:
      'linear-gradient(125deg, #EC4899 0%, #A855F7 38%, #38BDF8 74%, #34D399 100%)',
  },
  {
    id: 'neon-glow',
    artistStyleId: 'neon-glow',
    label: 'Neon Glow Sign',
    shortLabel: 'Neon',
    isFixedMetallic: false,
    isClippedFill: false,
    swatchBg: 'radial-gradient(circle, #FFFFFF 15%, #38BDF8 55%, #0F172A 100%)',
  },
  {
    id: 'embossed-3d',
    artistStyleId: 'embossed-3d',
    label: '3D Emboss',
    shortLabel: '3D Emboss',
    isFixedMetallic: false,
    isClippedFill: false,
    swatchBg: 'linear-gradient(180deg, #E2E8F0 0%, #94A3B8 55%, #475569 100%)',
  },
  {
    id: 'comic-pop',
    artistStyleId: 'comic-pop',
    label: 'Comic Pop Ink',
    shortLabel: 'Comic Ink',
    isFixedMetallic: false,
    isClippedFill: false,
    swatchBg: 'linear-gradient(135deg, #FACC15 0%, #F97316 70%, #111827 100%)',
  },
  {
    id: 'glitter-stardust',
    artistStyleId: 'glitter-stardust',
    label: 'Glitter & Stardust',
    shortLabel: 'Glitter',
    isFixedMetallic: false,
    isClippedFill: true,
    swatchBg:
      'radial-gradient(circle at 25% 30%, #FFFFFF 4%, transparent 18%), radial-gradient(circle at 70% 65%, #FEF08A 6%, transparent 20%), linear-gradient(135deg, #D4AF37 0%, #FDE047 50%, #B45309 100%)',
  },
  {
    id: 'letterpress',
    label: 'Letterpress',
    shortLabel: 'Letterpress',
    isFixedMetallic: false,
    isClippedFill: false,
    swatchBg: 'linear-gradient(180deg, #CBD5E1 0%, #64748B 100%)',
  },
  {
    id: 'glow',
    label: 'Soft Glow',
    shortLabel: 'Soft Glow',
    isFixedMetallic: false,
    isClippedFill: false,
    swatchBg: 'radial-gradient(circle, #FEF3C7 10%, #D97706 65%, #1E293B 100%)',
  },
  {
    id: 'shadow',
    label: 'Soft Shadow',
    shortLabel: 'Shadow',
    isFixedMetallic: false,
    isClippedFill: false,
    swatchBg: 'linear-gradient(135deg, #475569 0%, #0F172A 100%)',
  },
  {
    id: 'outline',
    label: 'Editorial Outline',
    shortLabel: 'Outline',
    isFixedMetallic: false,
    isClippedFill: false,
    swatchBg: 'linear-gradient(135deg, #334155 0%, #0F172A 100%)',
  },
];

export function isFixedMetallicEffect(effect?: TextEffectMode | null): boolean {
  return effect === 'gold' || effect === 'rose-gold' || effect === 'silver';
}

export function isClippedFinishEffect(effect?: TextEffectMode | null): boolean {
  return (
    effect === 'gold' ||
    effect === 'rose-gold' ||
    effect === 'silver' ||
    effect === 'watercolor-wash' ||
    effect === 'glitter-stardust'
  );
}

export function mapArtistStyleToEviteEffect(
  styleId?: ArtistTextStyleId | null
): TextEffectMode {
  switch (styleId) {
    case 'gold-foil':
      return 'gold';
    case 'rose-gold':
      return 'rose-gold';
    case 'chrome-silver':
      return 'silver';
    case 'watercolor-wash':
      return 'watercolor-wash';
    case 'neon-glow':
      return 'neon-glow';
    case 'embossed-3d':
      return 'embossed-3d';
    case 'comic-pop':
      return 'comic-pop';
    case 'glitter-stardust':
      return 'glitter-stardust';
    case 'solid':
    default:
      return 'none';
  }
}

export function mapEviteEffectToArtistStyle(
  effect?: TextEffectMode | null
): ArtistTextStyleId {
  switch (effect) {
    case 'gold':
      return 'gold-foil';
    case 'rose-gold':
      return 'rose-gold';
    case 'silver':
      return 'chrome-silver';
    case 'watercolor-wash':
      return 'watercolor-wash';
    case 'neon-glow':
      return 'neon-glow';
    case 'embossed-3d':
      return 'embossed-3d';
    case 'comic-pop':
      return 'comic-pop';
    case 'glitter-stardust':
      return 'glitter-stardust';
    default:
      return 'solid';
  }
}

export const ARTIST_TEXT_STYLE_OPTIONS: ArtistTextStyleOption[] = [
  {
    id: 'solid',
    label: 'Standard Solid',
    swatchBg: 'linear-gradient(135deg, #1E293B, #0F172A)',
  },
  {
    id: 'gold-foil',
    label: 'Liquid Gold Foil',
    swatchBg:
      'linear-gradient(135deg, #FFF5C8 0%, #E5C158 32%, #9A6E14 58%, #F8E296 82%, #C89B30 100%)',
  },
  {
    id: 'rose-gold',
    label: 'Rose Gold & Champagne Foil',
    swatchBg:
      'linear-gradient(135deg, #FFF0E8 0%, #EAB3A8 34%, #A55E56 60%, #F9D7CC 84%, #C98178 100%)',
  },
  {
    id: 'chrome-silver',
    label: 'Chrome / Liquid Silver',
    swatchBg:
      'linear-gradient(135deg, #FFFFFF 0%, #CBD5E1 30%, #64748B 54%, #F8FAFC 78%, #94A3B8 100%)',
  },
  {
    id: 'watercolor-wash',
    label: 'Watercolor Pigment Wash',
    swatchBg:
      'linear-gradient(125deg, #EC4899 0%, #A855F7 38%, #38BDF8 74%, #34D399 100%)',
  },
  {
    id: 'neon-glow',
    label: 'Neon Glow Sign',
    swatchBg: 'radial-gradient(circle, #FFFFFF 15%, #38BDF8 55%, #0F172A 100%)',
  },
  {
    id: 'embossed-3d',
    label: '3D Letterpress / Embossed',
    swatchBg: 'linear-gradient(180deg, #E2E8F0 0%, #94A3B8 55%, #475569 100%)',
  },
  {
    id: 'comic-pop',
    label: 'Comic Pop-Art Ink',
    swatchBg: 'linear-gradient(135deg, #FACC15 0%, #F97316 70%, #111827 100%)',
  },
  {
    id: 'glitter-stardust',
    label: 'Glitter & Stardust',
    swatchBg:
      'radial-gradient(circle at 25% 30%, #FFFFFF 4%, transparent 18%), radial-gradient(circle at 70% 65%, #FEF08A 6%, transparent 20%), linear-gradient(135deg, #D4AF37 0%, #FDE047 50%, #B45309 100%)',
  },
];

function hexToRgba(hex: string, alpha: number): string {
  const solid = getFallbackSolidColor(hex, '#C8A23A');
  const clean = solid.replace('#', '');
  if (clean.length !== 6) return `rgba(200, 162, 58, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function adjustHexBrightness(hex: string, delta: number): string {
  const solid = getFallbackSolidColor(hex, '#D4AF37').replace('#', '');
  if (solid.length !== 6) return '#D4AF37';
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const r = clamp(parseInt(solid.slice(0, 2), 16) + delta);
  const g = clamp(parseInt(solid.slice(2, 4), 16) + delta);
  const b = clamp(parseInt(solid.slice(4, 6), 16) + delta);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * Shared HTML/CSS renderer for ALL unified E-Vite text finishes (used on the
 * live E-Vite card, Custom Text Boxes, and finish swatch previews).
 * Fixed metallic fills override color; tintable finishes react immediately to baseColor.
 */
export function getEviteTextFinishStyle(
  effect: TextEffectMode | undefined,
  rawColor: string,
  intensityPercent = 70,
  options?: { hasBackdrop?: boolean; isLightBase?: boolean }
): CSSProperties {
  const active: TextEffectMode = effect ?? 'none';
  const intensity = Math.max(0, Math.min(1, intensityPercent / 100));
  const solidColor = getFallbackSolidColor(rawColor, '#1F2937');
  const hasCustomGradient = isGradientValue(rawColor);

  if (active === 'gold') {
    return {
      backgroundImage:
        'linear-gradient(135deg, #FFF7D1 0%, #E6C35A 28%, #9A6D14 52%, #FCE89C 76%, #C89B2B 100%)',
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      color: 'transparent',
      filter: `drop-shadow(0 1px 0 rgba(255,250,220,${(0.3 + intensity * 0.25).toFixed(2)})) drop-shadow(0 2px ${Math.round(3 + intensity * 6)}px rgba(0,0,0,${(0.2 + intensity * 0.35).toFixed(2)}))`,
    };
  }

  if (active === 'rose-gold') {
    return {
      backgroundImage:
        'linear-gradient(135deg, #FFF1EA 0%, #EEB7AC 30%, #A15A52 55%, #FADAD0 80%, #CA8278 100%)',
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      color: 'transparent',
      filter: `drop-shadow(0 1px 0 rgba(255,244,238,${(0.3 + intensity * 0.25).toFixed(2)})) drop-shadow(0 2px ${Math.round(3 + intensity * 6)}px rgba(0,0,0,${(0.2 + intensity * 0.35).toFixed(2)}))`,
    };
  }

  if (active === 'silver') {
    return {
      backgroundImage:
        'linear-gradient(180deg, #FFFFFF 0%, #E2E8F0 28%, #64748B 50%, #F8FAFC 72%, #94A3B8 100%)',
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      color: 'transparent',
      filter: `drop-shadow(0 1px 0 rgba(255,255,255,${(0.45 + intensity * 0.25).toFixed(2)})) drop-shadow(0 2px ${Math.round(3 + intensity * 6)}px rgba(15,23,42,${(0.22 + intensity * 0.35).toFixed(2)}))`,
    };
  }

  if (active === 'watercolor-wash') {
    const lightTint = adjustHexBrightness(solidColor, 55);
    const deepTint = adjustHexBrightness(solidColor, -42);
    return {
      backgroundImage: `radial-gradient(circle at 20% 35%, ${hexToRgba(lightTint, 0.92)} 0%, transparent 56%), radial-gradient(circle at 82% 65%, ${hexToRgba(deepTint, 0.88)} 0%, transparent 58%), linear-gradient(125deg, ${solidColor} 0%, ${lightTint} 48%, ${deepTint} 100%)`,
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      color: 'transparent',
      filter: `drop-shadow(0 2px ${Math.round(3 + intensity * 4)}px ${hexToRgba(deepTint, 0.28)})`,
    };
  }

  if (active === 'glitter-stardust') {
    const bright = adjustHexBrightness(solidColor, 85);
    const dark = adjustHexBrightness(solidColor, -45);
    return {
      backgroundImage: `radial-gradient(circle at 14% 28%, #FFFFFF 0 2px, transparent 3px), radial-gradient(circle at 46% 62%, ${bright} 0 2px, transparent 3px), radial-gradient(circle at 78% 32%, #FFFFFF 0 2.5px, transparent 3.5px), radial-gradient(circle at 64% 78%, ${bright} 0 2px, transparent 3px), linear-gradient(135deg, ${dark} 0%, ${bright} 32%, #FFFDF5 50%, ${solidColor} 72%, ${dark} 100%)`,
      backgroundSize: '36px 36px, 42px 42px, 32px 32px, 40px 40px, 100% 100%',
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      color: 'transparent',
      filter: `drop-shadow(0 0 ${Math.round(4 + intensity * 6)}px ${hexToRgba(solidColor, 0.55)}) drop-shadow(0 2px 3px rgba(0,0,0,0.35))`,
    };
  }

  if (active === 'neon-glow') {
    const r1 = Math.round(6 + intensity * 10);
    const r2 = Math.round(14 + intensity * 18);
    const r3 = Math.round(24 + intensity * 22);
    return {
      color: '#FFFFFF',
      WebkitTextFillColor: '#FFFFFF',
      textShadow: `0 0 4px #FFFFFF, 0 0 ${r1}px ${solidColor}, 0 0 ${r2}px ${solidColor}, 0 0 ${r3}px ${hexToRgba(solidColor, 0.8)}`,
    };
  }

  if (active === 'embossed-3d') {
    const depth = Math.max(1, Math.round(1 + intensity * 2));
    return {
      ...(hasCustomGradient ? getGradientTextCss(rawColor) : { color: solidColor, WebkitTextFillColor: solidColor }),
      ...(hasCustomGradient
        ? {
            filter: `drop-shadow(-1px -1px 0 rgba(255,255,255,0.68)) drop-shadow(${depth}px ${depth + 1}px 3px rgba(0,0,0,0.4))`,
          }
        : {
            textShadow: `-1px -1px 0 rgba(255,255,255,0.72), 1px 1px 0 rgba(0,0,0,0.42), ${depth}px ${depth + 1}px 5px rgba(0,0,0,0.35)`,
          }),
    };
  }

  if (active === 'comic-pop') {
    const strokePx = (1.1 + intensity * 1.1).toFixed(1);
    return {
      color: solidColor,
      WebkitTextFillColor: solidColor,
      WebkitTextStroke: `${strokePx}px #111827`,
      paintOrder: 'stroke fill',
      textShadow: '3px 3px 0 #111827, 4.5px 4.5px 0 rgba(17,24,39,0.35)',
    };
  }

  if (hasCustomGradient) {
    const gradCss = getGradientTextCss(rawColor);
    if (active === 'shadow') {
      return {
        ...gradCss,
        filter: `drop-shadow(0 ${Math.round(1 + intensity * 5)}px ${Math.round(3 + intensity * 12)}px rgba(0,0,0,${(0.25 + intensity * 0.45).toFixed(2)}))`,
      };
    }
    if (active === 'glow') {
      return {
        ...gradCss,
        filter: `drop-shadow(0 0 ${Math.round(4 + intensity * 14)}px ${hexToRgba(solidColor, 0.55)})`,
      };
    }
    if (active === 'letterpress') {
      return {
        ...gradCss,
        filter: 'drop-shadow(0 1px 0 rgba(255,255,255,0.45))',
      };
    }
    return gradCss;
  }

  if (active === 'outline') {
    const strokeWidth = (0.75 + intensity * 1.25).toFixed(2);
    return {
      color: 'transparent',
      WebkitTextFillColor: hexToRgba(solidColor, 0.14),
      WebkitTextStroke: `${strokeWidth}px ${solidColor}`,
      paintOrder: 'stroke fill',
      textShadow: 'none',
    };
  }

  if (active === 'shadow') {
    const blur = Math.round(3 + intensity * 14);
    const offsetY = Math.round(1 + intensity * 5);
    const alpha = (0.2 + intensity * 0.55).toFixed(2);
    return {
      color: solidColor,
      WebkitTextFillColor: solidColor,
      textShadow: `0 ${offsetY}px ${blur}px rgba(0,0,0,${alpha})`,
    };
  }

  if (active === 'letterpress') {
    const darkAlpha = (0.18 + intensity * 0.45).toFixed(2);
    const lightAlpha = (0.25 + intensity * 0.5).toFixed(2);
    return {
      color: solidColor,
      WebkitTextFillColor: solidColor,
      textShadow: `0 -1px 0 rgba(0,0,0,${darkAlpha}), 0 1px 1px rgba(255,255,255,${lightAlpha})`,
    };
  }

  if (active === 'glow') {
    const blur1 = Math.round(4 + intensity * 14);
    const blur2 = Math.round(10 + intensity * 24);
    return {
      color: solidColor,
      WebkitTextFillColor: solidColor,
      textShadow: `0 0 ${blur1}px ${hexToRgba(solidColor, 0.35 + intensity * 0.5)}, 0 0 ${blur2}px ${hexToRgba(solidColor, 0.2 + intensity * 0.4)}`,
    };
  }

  return {
    color: solidColor,
    WebkitTextFillColor: solidColor,
    textShadow: options?.hasBackdrop
      ? 'none'
      : options?.isLightBase
        ? '0 2px 12px rgba(0,0,0,0.35)'
        : '0 1px 8px rgba(255,255,255,0.45)',
  };
}

export interface SvgFinishGradientStop {
  offset: string;
  color: string;
}

export interface SvgFinishConfig {
  gradientStops: SvgFinishGradientStop[] | null;
  gradientAngle: number;
  solidFill: string;
  strokeColor?: string;
  strokeWidth?: number;
  filter?: string;
}

/**
 * Computes SVG fill/gradient/stroke/filter metadata for CurvedTextRenderer
 * so curved SVG text matches every flat HTML artistic finish and custom gradient.
 */
export function getSvgFinishConfig(
  effect: TextEffectMode | undefined,
  rawColor: string,
  intensityPercent = 70
): SvgFinishConfig {
  const active: TextEffectMode = effect ?? 'none';
  const intensity = Math.max(0, Math.min(1, intensityPercent / 100));
  const solid = getFallbackSolidColor(rawColor, '#1F2937');

  if (active === 'gold') {
    return {
      gradientStops: [
        { offset: '0%', color: '#FFF7D1' },
        { offset: '28%', color: '#E6C35A' },
        { offset: '52%', color: '#9A6D14' },
        { offset: '78%', color: '#FCE89C' },
        { offset: '100%', color: '#C89B2B' },
      ],
      gradientAngle: 135,
      solidFill: '#D4AF37',
      filter: `drop-shadow(0 2px ${Math.round(3 + intensity * 5)}px rgba(0,0,0,0.35))`,
    };
  }
  if (active === 'rose-gold') {
    return {
      gradientStops: [
        { offset: '0%', color: '#FFF1EA' },
        { offset: '30%', color: '#EEB7AC' },
        { offset: '55%', color: '#A15A52' },
        { offset: '82%', color: '#FADAD0' },
        { offset: '100%', color: '#CA8278' },
      ],
      gradientAngle: 135,
      solidFill: '#E5A79C',
      filter: `drop-shadow(0 2px ${Math.round(3 + intensity * 5)}px rgba(0,0,0,0.32))`,
    };
  }
  if (active === 'silver') {
    return {
      gradientStops: [
        { offset: '0%', color: '#FFFFFF' },
        { offset: '28%', color: '#E2E8F0' },
        { offset: '52%', color: '#64748B' },
        { offset: '76%', color: '#F8FAFC' },
        { offset: '100%', color: '#94A3B8' },
      ],
      gradientAngle: 180,
      solidFill: '#CBD5E1',
      filter: `drop-shadow(0 2px ${Math.round(3 + intensity * 5)}px rgba(15,23,42,0.38))`,
    };
  }
  if (active === 'watercolor-wash') {
    const lightTint = adjustHexBrightness(solid, 55);
    const deepTint = adjustHexBrightness(solid, -42);
    return {
      gradientStops: [
        { offset: '0%', color: solid },
        { offset: '48%', color: lightTint },
        { offset: '100%', color: deepTint },
      ],
      gradientAngle: 125,
      solidFill: solid,
      filter: `drop-shadow(0 2px 4px ${hexToRgba(deepTint, 0.28)})`,
    };
  }
  if (active === 'glitter-stardust') {
    const bright = adjustHexBrightness(solid, 85);
    const dark = adjustHexBrightness(solid, -45);
    return {
      gradientStops: [
        { offset: '0%', color: dark },
        { offset: '30%', color: bright },
        { offset: '50%', color: '#FFFDF5' },
        { offset: '75%', color: solid },
        { offset: '100%', color: dark },
      ],
      gradientAngle: 135,
      solidFill: solid,
      filter: `drop-shadow(0 0 ${Math.round(4 + intensity * 6)}px ${hexToRgba(solid, 0.55)}) drop-shadow(0 2px 3px rgba(0,0,0,0.35))`,
    };
  }
  if (active === 'neon-glow') {
    return {
      gradientStops: null,
      gradientAngle: 135,
      solidFill: '#FFFFFF',
      filter: `drop-shadow(0 0 4px #FFFFFF) drop-shadow(0 0 ${Math.round(8 + intensity * 12)}px ${solid}) drop-shadow(0 0 ${Math.round(16 + intensity * 16)}px ${solid})`,
    };
  }
  if (active === 'comic-pop') {
    return {
      gradientStops: null,
      gradientAngle: 135,
      solidFill: solid,
      strokeColor: '#111827',
      strokeWidth: 1.4 + intensity * 1.1,
      filter: 'drop-shadow(3px 3px 0 #111827)',
    };
  }
  if (active === 'embossed-3d') {
    return {
      gradientStops: isGradientValue(rawColor)
        ? parseColorGradient(rawColor).colors.map((c, i, arr) => ({
            offset: `${arr.length === 1 ? 0 : Math.round((i / (arr.length - 1)) * 100)}%`,
            color: c,
          }))
        : null,
      gradientAngle: isGradientValue(rawColor) ? parseColorGradient(rawColor).angle : 135,
      solidFill: solid,
      filter: 'drop-shadow(-1px -1px 0 rgba(255,255,255,0.68)) drop-shadow(2px 2px 3px rgba(0,0,0,0.4))',
    };
  }
  if (active === 'outline') {
    return {
      gradientStops: null,
      gradientAngle: 135,
      solidFill: hexToRgba(solid, 0.14),
      strokeColor: solid,
      strokeWidth: 0.8 + intensity * 1.1,
    };
  }

  const customGrad = isGradientValue(rawColor) ? parseColorGradient(rawColor) : null;
  let filter: string | undefined;
  if (active === 'shadow') {
    filter = `drop-shadow(0 ${Math.round(1 + intensity * 4)}px ${Math.round(3 + intensity * 10)}px rgba(0,0,0,${(0.25 + intensity * 0.45).toFixed(2)}))`;
  } else if (active === 'glow') {
    filter = `drop-shadow(0 0 ${Math.round(4 + intensity * 12)}px ${hexToRgba(solid, 0.45 + intensity * 0.45)})`;
  } else if (active === 'letterpress') {
    filter = `drop-shadow(0 1px 0 rgba(255,255,255,${(0.35 + intensity * 0.45).toFixed(2)}))`;
  }

  return {
    gradientStops: customGrad
      ? customGrad.colors.map((c, i, arr) => ({
          offset: `${arr.length === 1 ? 0 : Math.round((i / (arr.length - 1)) * 100)}%`,
          color: c,
        }))
      : null,
    gradientAngle: customGrad ? customGrad.angle : 135,
    solidFill: solid,
    filter,
  };
}

/**
 * Computes rich live CSS styles for a typed text block on the Artist Pad.
 */
export function getArtistTextCssStyle(
  styleId: ArtistTextStyleId | undefined,
  baseColor: string
): CSSProperties {
  const active = styleId ?? 'solid';

  switch (active) {
    case 'gold-foil':
      return {
        backgroundImage:
          'linear-gradient(135deg, #FFF7D1 0%, #E6C35A 28%, #9A6D14 52%, #FCE89C 76%, #C89B2B 100%)',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        color: '#D4AF37',
        filter:
          'drop-shadow(0 1px 0 rgba(255,250,220,0.45)) drop-shadow(0 2px 4px rgba(15,28,46,0.42))',
      };

    case 'rose-gold':
      return {
        backgroundImage:
          'linear-gradient(135deg, #FFF1EA 0%, #EEB7AC 30%, #A15A52 55%, #FADAD0 80%, #CA8278 100%)',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        color: '#E5A79C',
        filter:
          'drop-shadow(0 1px 0 rgba(255,244,238,0.45)) drop-shadow(0 2px 4px rgba(15,28,46,0.38))',
      };

    case 'chrome-silver':
      return {
        backgroundImage:
          'linear-gradient(180deg, #FFFFFF 0%, #E2E8F0 28%, #64748B 50%, #F8FAFC 72%, #94A3B8 100%)',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        color: '#CBD5E1',
        filter:
          'drop-shadow(0 1px 0 rgba(255,255,255,0.65)) drop-shadow(0 2.5px 4px rgba(15,23,42,0.45))',
      };

    case 'watercolor-wash':
      return {
        backgroundImage: `radial-gradient(circle at 18% 35%, ${hexToRgba(
          baseColor,
          0.95
        )} 0%, transparent 55%), radial-gradient(circle at 80% 65%, rgba(236,72,153,0.85) 0%, transparent 58%), linear-gradient(125deg, ${baseColor} 0%, #A855F7 48%, #38BDF8 100%)`,
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        color: baseColor,
        filter: 'drop-shadow(0 2px 5px rgba(15,28,46,0.22))',
      };

    case 'neon-glow':
      return {
        color: '#FFFFFF',
        textShadow: `0 0 4px #FFFFFF, 0 0 10px ${baseColor}, 0 0 22px ${baseColor}, 0 0 38px ${hexToRgba(
          baseColor,
          0.8
        )}`,
      };

    case 'embossed-3d':
      return {
        color: baseColor,
        textShadow:
          '-1px -1px 0 rgba(255,255,255,0.72), 1px 1px 0 rgba(0,0,0,0.42), 2px 3px 5px rgba(0,0,0,0.35)',
      };

    case 'comic-pop':
      return {
        color: baseColor,
        WebkitTextStroke: '1.6px #111827',
        paintOrder: 'stroke fill',
        textShadow: '3px 3px 0 #111827, 4.5px 4.5px 0 rgba(17,24,39,0.35)',
      };

    case 'glitter-stardust':
      return {
        backgroundImage:
          'radial-gradient(circle at 14% 28%, #FFFFFF 0 2px, transparent 3px), radial-gradient(circle at 46% 62%, #FEF9C3 0 2px, transparent 3px), radial-gradient(circle at 78% 32%, #FFFFFF 0 2.5px, transparent 3.5px), radial-gradient(circle at 64% 78%, #FDE047 0 2px, transparent 3px), linear-gradient(135deg, #B45309 0%, #FDE047 30%, #FFFBEB 50%, #D4AF37 72%, #92400E 100%)',
        backgroundSize: '36px 36px, 42px 42px, 32px 32px, 40px 40px, 100% 100%',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        color: '#E5C567',
        filter: 'drop-shadow(0 0 6px rgba(250,204,21,0.55)) drop-shadow(0 2px 3px rgba(0,0,0,0.35))',
      };

    case 'custom':
      return {
        backgroundImage: `linear-gradient(135deg, #FFFFFF 0%, ${baseColor} 45%, ${hexToRgba(
          baseColor,
          0.75
        )} 78%, #FDE68A 100%)`,
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        color: baseColor,
        filter: `drop-shadow(0 2px 6px ${hexToRgba(baseColor, 0.4)})`,
      };

    case 'solid':
    default:
      return {
        color: baseColor,
      };
  }
}

/**
 * Draws a styled typed text item onto a 2D export canvas with matching gradients,
 * strokes, neon halos, 3D letterpress bevels, and glitter sparkles.
 */
export function drawStyledArtistTextOnCanvas(
  ctx: CanvasRenderingContext2D,
  item: ArtistTextItem,
  tx: number,
  ty: number,
  scaledFontPx: number
): void {
  const styleId: ArtistTextStyleId = item.textStyle ?? 'solid';
  const lines = item.text.split('\n');
  const lineH = scaledFontPx * 1.18;

  ctx.save();
  ctx.font = `${item.fontWeight} ${Math.round(scaledFontPx)}px ${item.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Compute bounding width for gradient fills
  let maxW = scaledFontPx * 2;
  for (const line of lines) {
    maxW = Math.max(maxW, ctx.measureText(line).width);
  }
  const totalH = Math.max(scaledFontPx, lines.length * lineH);
  const x0 = tx - maxW / 2;
  const y0 = ty - totalH / 2;
  const x1 = tx + maxW / 2;
  const y1 = ty + totalH / 2;

  const drawLines = (mode: 'fill' | 'stroke', ox = 0, oy = 0) => {
    lines.forEach((line, idx) => {
      const ly = ty + (idx - (lines.length - 1) / 2) * lineH + oy;
      if (mode === 'stroke') {
        ctx.strokeText(line, tx + ox, ly);
      } else {
        ctx.fillText(line, tx + ox, ly);
      }
    });
  };

  if (styleId === 'gold-foil') {
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, '#FFF7D1');
    grad.addColorStop(0.28, '#E6C35A');
    grad.addColorStop(0.52, '#9A6D14');
    grad.addColorStop(0.76, '#FCE89C');
    grad.addColorStop(1, '#C89B2B');
    ctx.shadowColor = 'rgba(15, 28, 46, 0.42)';
    ctx.shadowBlur = scaledFontPx * 0.12;
    ctx.shadowOffsetY = scaledFontPx * 0.06;
    ctx.fillStyle = grad;
    drawLines('fill');
  } else if (styleId === 'rose-gold') {
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, '#FFF1EA');
    grad.addColorStop(0.3, '#EEB7AC');
    grad.addColorStop(0.55, '#A15A52');
    grad.addColorStop(0.8, '#FADAD0');
    grad.addColorStop(1, '#CA8278');
    ctx.shadowColor = 'rgba(15, 28, 46, 0.38)';
    ctx.shadowBlur = scaledFontPx * 0.12;
    ctx.shadowOffsetY = scaledFontPx * 0.06;
    ctx.fillStyle = grad;
    drawLines('fill');
  } else if (styleId === 'chrome-silver') {
    const grad = ctx.createLinearGradient(tx, y0, tx, y1);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.28, '#E2E8F0');
    grad.addColorStop(0.5, '#64748B');
    grad.addColorStop(0.72, '#F8FAFC');
    grad.addColorStop(1, '#94A3B8');
    ctx.shadowColor = 'rgba(15, 23, 42, 0.45)';
    ctx.shadowBlur = scaledFontPx * 0.12;
    ctx.shadowOffsetY = scaledFontPx * 0.07;
    ctx.fillStyle = grad;
    drawLines('fill');
  } else if (styleId === 'watercolor-wash') {
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, item.color);
    grad.addColorStop(0.5, '#A855F7');
    grad.addColorStop(1, '#38BDF8');
    ctx.shadowColor = 'rgba(15, 28, 46, 0.22)';
    ctx.shadowBlur = scaledFontPx * 0.14;
    ctx.fillStyle = grad;
    drawLines('fill');
  } else if (styleId === 'neon-glow') {
    // Outer neon halo pass
    ctx.shadowColor = item.color;
    ctx.shadowBlur = scaledFontPx * 0.55;
    ctx.fillStyle = item.color;
    drawLines('fill');
    // Inner luminous white core
    ctx.shadowBlur = scaledFontPx * 0.2;
    ctx.fillStyle = '#FFFFFF';
    drawLines('fill');
  } else if (styleId === 'embossed-3d') {
    const d = Math.max(1.5, scaledFontPx * 0.04);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    drawLines('fill', -d, -d);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    drawLines('fill', d, d);
    ctx.fillStyle = item.color;
    drawLines('fill');
  } else if (styleId === 'comic-pop') {
    const off = Math.max(3, scaledFontPx * 0.1);
    ctx.fillStyle = '#111827';
    drawLines('fill', off, off);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = Math.max(3, scaledFontPx * 0.12);
    drawLines('stroke');
    ctx.fillStyle = item.color;
    drawLines('fill');
  } else if (styleId === 'glitter-stardust') {
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, '#B45309');
    grad.addColorStop(0.3, '#FDE047');
    grad.addColorStop(0.5, '#FFFBEB');
    grad.addColorStop(0.72, '#D4AF37');
    grad.addColorStop(1, '#92400E');
    ctx.shadowColor = 'rgba(250, 204, 21, 0.55)';
    ctx.shadowBlur = scaledFontPx * 0.18;
    ctx.fillStyle = grad;
    drawLines('fill');
  } else if (styleId === 'custom') {
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.45, item.color);
    grad.addColorStop(1, '#FDE68A');
    ctx.shadowColor = hexToRgba(item.color, 0.4);
    ctx.shadowBlur = scaledFontPx * 0.16;
    ctx.fillStyle = grad;
    drawLines('fill');
  } else {
    ctx.fillStyle = item.color;
    drawLines('fill');
  }

  ctx.restore();
}
