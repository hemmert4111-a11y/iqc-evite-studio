import type { CSSProperties } from 'react';
import type {
  CustomTextBox,
  FontStyle,
  HiddenEventFields,
  StudioStyleConfig,
  TextLayoutPreset,
  TextSuiteConfig,
  TextSuiteTarget,
  TextSuiteTransform,
  TextTargetStyle,
} from '../types/evite';
import { getFallbackSolidColor } from './colorGradients';

/**
 * Centralized Font Size Limits (200% / 2x ceiling across the entire studio).
 * Starting defaults remain unchanged (100% / 15px / 28px) for 100% backward
 * compatibility with existing templates and saved drafts.
 */
export const FONT_SCALE_MIN_TITLE = 70;
export const FONT_SCALE_MIN_BODY = 80;
export const FONT_SCALE_MIN_UNLINKED = 60;
export const FONT_SCALE_DEFAULT = 100;
export const FONT_SCALE_MAX = 200;

export const CUSTOM_TEXT_BOX_FONT_MIN = 10;
export const CUSTOM_TEXT_BOX_FONT_DEFAULT = 15;
export const CUSTOM_TEXT_BOX_FONT_MAX = 96;

export const ARTIST_PAD_TEXT_FONT_MIN = 14;
export const ARTIST_PAD_TEXT_FONT_DEFAULT = 28;
export const ARTIST_PAD_TEXT_FONT_MAX = 128;

export const CURVED_TEXT_SVG_MAX_FONT_PX = 96;

export interface DesignerFontPairing {
  id: string;
  name: string;
  occasionTag: string;
  headlineFont: FontStyle;
  bodyFont: FontStyle;
  headlineLetterSpacing?: number;
  bodyTransform?: TextSuiteTransform;
}

/**
 * 10 Curated 1-Click Designer Font Pairings using preloaded Google Fonts
 * from `FONT_STYLE_OPTIONS` in `src/data/templates.ts`.
 */
export const DESIGNER_FONT_PAIRINGS: DesignerFontPairing[] = [
  {
    id: 'formal-wedding',
    name: 'Formal Wedding',
    occasionTag: 'Timeless Serif',
    headlineFont: 'cormorant',
    bodyFont: 'montserrat',
    headlineLetterSpacing: 0.03,
    bodyTransform: 'none',
  },
  {
    id: 'romantic-script',
    name: 'Romantic Script',
    occasionTag: 'Calligraphy',
    headlineFont: 'script',
    bodyFont: 'cormorant',
    headlineLetterSpacing: 0,
    bodyTransform: 'none',
  },
  {
    id: 'modern-minimal',
    name: 'Modern Minimal',
    occasionTag: 'Clean Editorial',
    headlineFont: 'space-grotesk',
    bodyFont: 'dm-sans',
    headlineLetterSpacing: -0.02,
    bodyTransform: 'none',
  },
  {
    id: 'black-tie-gala',
    name: 'Black-Tie Gala',
    occasionTag: 'Luxury Display',
    headlineFont: 'cinzel',
    bodyFont: 'raleway',
    headlineLetterSpacing: 0.08,
    bodyTransform: 'uppercase',
  },
  {
    id: 'playful-birthday',
    name: 'Playful Birthday',
    occasionTag: 'Bold & Fun',
    headlineFont: 'abril',
    bodyFont: 'sans',
    headlineLetterSpacing: 0.01,
    bodyTransform: 'none',
  },
  {
    id: 'sweet-baby-shower',
    name: 'Sweet Baby Shower',
    occasionTag: 'Soft & Airy',
    headlineFont: 'parisienne',
    bodyFont: 'lora',
    headlineLetterSpacing: 0,
    bodyTransform: 'none',
  },
  {
    id: 'classic-holiday',
    name: 'Classic Holiday',
    occasionTag: 'Festive Heirloom',
    headlineFont: 'serif',
    bodyFont: 'libre-baskerville',
    headlineLetterSpacing: 0.01,
    bodyTransform: 'none',
  },
  {
    id: 'editorial-luxe',
    name: 'Editorial Luxe',
    occasionTag: 'Art Deco',
    headlineFont: 'poiret-one',
    bodyFont: 'josefin-sans',
    headlineLetterSpacing: 0.06,
    bodyTransform: 'uppercase',
  },
  {
    id: 'graduation-bold',
    name: 'Graduation Bold',
    occasionTag: 'Statement',
    headlineFont: 'oswald',
    bodyFont: 'dm-sans',
    headlineLetterSpacing: 0.04,
    bodyTransform: 'uppercase',
  },
  {
    id: 'boho-garden',
    name: 'Boho Garden',
    occasionTag: 'Organic Chic',
    headlineFont: 'alex-brush',
    bodyFont: 'josefin-sans',
    headlineLetterSpacing: 0,
    bodyTransform: 'none',
  },
];

/**
 * Curated Headline + Body font pairing for each of the 10 Text Layout Presets
 * so switching presets in Details updates BOTH Headline and Body typography cleanly.
 */
export const LAYOUT_PRESET_FONT_PAIRINGS: Partial<
  Record<TextLayoutPreset, { headlineFont: FontStyle; bodyFont: FontStyle }>
> = {
  classic: { headlineFont: 'serif', bodyFont: 'lora' },
  'editorial-split': { headlineFont: 'cormorant', bodyFont: 'montserrat' },
  'modern-left': { headlineFont: 'space-grotesk', bodyFont: 'dm-sans' },
  'arched-header': { headlineFont: 'script', bodyFont: 'cormorant' },
  ticket: { headlineFont: 'oswald', bodyFont: 'montserrat' },
  'top-bottom-split': { headlineFont: 'serif', bodyFont: 'raleway' },
  'monogram-crest': { headlineFont: 'cinzel', bodyFont: 'libre-baskerville' },
  'asymmetric-cascade': { headlineFont: 'poiret-one', bodyFont: 'josefin-sans' },
  'bold-poster-stack': { headlineFont: 'abril', bodyFont: 'sans' },
  'ribbon-badge': { headlineFont: 'parisienne', bodyFont: 'lora' },
};

export function createDefaultTextTargetStyle(
  target: TextSuiteTarget
): TextTargetStyle {
  return {
    letterSpacing: 0,
    lineHeight: target === 'headline' ? 1.16 : 1.45,
    textAlign: 'auto',
    textTransform: 'none',
    outlineEnabled: false,
    outlineWidth: 1.5,
    outlineColor: '#0F1C2E',
    shadowEnabled: false,
    shadowBlur: 8,
    shadowOffsetX: 0,
    shadowOffsetY: 3,
    shadowOpacity: 0.45,
    shadowColor: '#000000',
  };
}

export function createDefaultTextSuiteConfig(): TextSuiteConfig {
  return {
    headline: createDefaultTextTargetStyle('headline'),
    body: createDefaultTextTargetStyle('body'),
    accent: createDefaultTextTargetStyle('accent'),
  };
}

export function resolveTextTargetStyle(
  styleConfig: StudioStyleConfig,
  target: TextSuiteTarget
): TextTargetStyle {
  const defaults = createDefaultTextTargetStyle(target);
  const raw = styleConfig.textSuite?.[target];
  return {
    ...defaults,
    ...(raw ?? {}),
    // Keep backward compatibility with legacy top-level letterSpacing / lineHeight if not overridden
    letterSpacing:
      raw?.letterSpacing ??
      (target === 'headline' ? styleConfig.letterSpacing ?? 0 : defaults.letterSpacing),
    lineHeight:
      raw?.lineHeight ??
      (target === 'body' ? styleConfig.lineHeight ?? 1.45 : defaults.lineHeight),
  };
}

export function resolveHiddenFields(
  styleConfig: StudioStyleConfig
): Required<HiddenEventFields> {
  const raw = styleConfig.hiddenFields ?? {};
  return {
    title: raw.title === true,
    dateTime: raw.dateTime === true,
    location: raw.location === true,
    details: raw.details === true,
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = getFallbackSolidColor(hex, '#000000').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(2)})`;
}

/**
 * Shared CSS builder for Phase 1 Text Suite properties (spacing, line height,
 * alignment, case transform, outline stroke, and drop shadow).
 *
 * CRITICAL FOIL & GRADIENT RULE:
 * When `isClippedText` is true (metallic foil or custom Color Gradient using
 * `background-clip: text` + `-webkit-text-fill-color: transparent`), drop
 * shadow is applied via `filter: drop-shadow(...)` instead of `text-shadow`
 * so the shadow never bleeds behind transparent text in Chrome/Safari.
 */
export function buildTextSuiteCss(
  style: TextTargetStyle,
  options: {
    isClippedText?: boolean;
    existingFilter?: string;
    existingTextShadow?: string;
  } = {}
): CSSProperties {
  const css: CSSProperties = {
    letterSpacing: `${style.letterSpacing}em`,
    lineHeight: style.lineHeight,
    textTransform: style.textTransform,
  };

  if (style.textAlign !== 'auto') {
    css.textAlign = style.textAlign;
  }

  if (style.outlineEnabled && style.outlineWidth > 0) {
    const strokeHex = getFallbackSolidColor(style.outlineColor, '#0F1C2E');
    css.WebkitTextStroke = `${style.outlineWidth}px ${strokeHex}`;
    css.paintOrder = 'stroke fill';
  }

  if (style.shadowEnabled && style.shadowOpacity > 0) {
    const shadowRgba = hexToRgba(style.shadowColor, style.shadowOpacity);
    if (options.isClippedText) {
      const ds = `drop-shadow(${style.shadowOffsetX}px ${style.shadowOffsetY}px ${style.shadowBlur}px ${shadowRgba})`;
      css.filter = options.existingFilter ? `${options.existingFilter} ${ds}` : ds;
    } else {
      const ts = `${style.shadowOffsetX}px ${style.shadowOffsetY}px ${style.shadowBlur}px ${shadowRgba}`;
      css.textShadow = options.existingTextShadow
        ? `${ts}, ${options.existingTextShadow}`
        : ts;
    }
  }

  return css;
}

const STARTER_NOTES = [
  'Adults-Only Reception',
  'Black Tie Optional',
  'Dinner & Dancing to Follow',
  'Registry at Zola.com',
];

export function createDefaultCustomTextBox(
  existingCount: number,
  defaultColor = '#1B3B2B',
  defaultFont: FontStyle = 'montserrat'
): CustomTextBox {
  const id = `ctb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const starter = STARTER_NOTES[existingCount % STARTER_NOTES.length];
  return {
    id,
    text: starter,
    x: 50,
    y: Math.min(84, 72 + (existingCount % 3) * 5),
    width: 68,
    fontFamily: defaultFont,
    fontSize: 15,
    fontWeight: 600,
    color: defaultColor,
    letterSpacing: 0.04,
    lineHeight: 1.35,
    textAlign: 'center',
    textTransform: 'none',
    outlineEnabled: false,
    outlineWidth: 1.5,
    outlineColor: '#0F1C2E',
    shadowEnabled: false,
    shadowBlur: 6,
    shadowOffsetX: 0,
    shadowOffsetY: 2,
    shadowOpacity: 0.45,
    shadowColor: '#000000',
    rotation: 0,
  };
}
