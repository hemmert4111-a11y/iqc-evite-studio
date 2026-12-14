import type { CSSProperties } from 'react';
import type {
  BackdropCornerRadius,
  EviteDesign,
  FontStyle,
  FontStyleOption,
  StudioStyleConfig,
  TextBackdropStyle,
  TextEffectMode,
  TextLayoutPreset,
} from '../types/evite';
import {
  getFallbackSolidColor,
  getGradientTextCss,
  isGradientValue,
  toCssLinearGradient,
  parseColorGradient,
} from './colorGradients';
import { clampTextOffset, resolveTextOffsets } from './textPositioning';
import { FONT_SCALE_MAX } from './textSuitePresets';

export type TextElementRole = 'headline' | 'accent' | 'body';
export type TextElementAlign = 'left' | 'center' | 'right';

export interface TextElementBackdrop {
  style: TextBackdropStyle;
  color: string;
  opacity: number;
  padding: number;
  radius: BackdropCornerRadius;
}

export interface TextElementStyle {
  fontFamily: FontStyle;
  /** Scale percentage (60 - 180) */
  fontSize: number;
  /** Font weight / boldness (100 - 900, step 50) */
  fontWeight: number;
  textFinish: TextEffectMode;
  /** Effect intensity (0 - 100%) */
  effectIntensity: number;
  textBackdrop: TextElementBackdrop;
  /** Solid #hex or custom linear gradient string */
  color: string;
  textAlign: TextElementAlign;
  /** Letter spacing in em (-0.04 to 0.24) */
  letterSpacing: number;
  /** Horizontal percentage offset (-45 to 45) */
  offsetX: number;
  /** Vertical percentage offset (-45 to 45) */
  offsetY: number;
}

export const TEXT_ELEMENT_ROLES: {
  id: TextElementRole;
  label: string;
  hint: string;
}[] = [
  { id: 'headline', label: 'Headline', hint: 'Main event title' },
  { id: 'accent', label: 'Accent', hint: 'Divider & RSVP callout' },
  { id: 'body', label: 'Body', hint: 'Date, time & venue' },
];

export const UNLINKED_FOIL_GRADIENTS: Record<'gold' | 'rose-gold' | 'silver', string> = {
  gold: 'linear-gradient(135deg, #FFF5C8 0%, #E5C158 28%, #A5781A 56%, #F6DF8E 82%, #C99C33 100%)',
  'rose-gold':
    'linear-gradient(135deg, #FDE8E1 0%, #E7ABA0 30%, #A9645B 58%, #F7CFC4 84%, #C98278 100%)',
  silver:
    'linear-gradient(135deg, #FFFFFF 0%, #D9E0E8 30%, #7C8897 58%, #F1F5F9 84%, #A8B3C2 100%)',
};

export function isMetallicFoilFinish(finish: TextEffectMode): boolean {
  return finish === 'gold' || finish === 'rose-gold' || finish === 'silver';
}

export function getElementStyleKey(
  role: TextElementRole
): 'headlineStyle' | 'accentStyle' | 'bodyStyle' {
  if (role === 'headline') return 'headlineStyle';
  if (role === 'accent') return 'accentStyle';
  return 'bodyStyle';
}

function hexToRgba(colorValue: string, alpha: number): string {
  const hex = getFallbackSolidColor(colorValue, '#1A1A1A');
  const clean = hex.replace('#', '');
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
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export interface UnlinkedElementPlacement {
  offsetX: number;
  offsetY: number;
  textAlign: TextElementAlign;
}

export interface UnlinkedLayoutArrangement {
  headline: UnlinkedElementPlacement;
  body: UnlinkedElementPlacement;
  accent: UnlinkedElementPlacement;
}

/**
 * Curated 2D starting arrangements for each of the 10 Text Layout Presets
 * when Text Layers are Unlinked. Coordinates are card-percentage offsets
 * (-45 to +45) around the card center (50%, 50%).
 */
export const UNLINKED_LAYOUT_ARRANGEMENTS: Record<
  TextLayoutPreset,
  UnlinkedLayoutArrangement
> = {
  none: {
    headline: { offsetX: 0, offsetY: -16, textAlign: 'center' },
    body: { offsetX: 0, offsetY: 6, textAlign: 'center' },
    accent: { offsetX: 0, offsetY: 24, textAlign: 'center' },
  },
  classic: {
    headline: { offsetX: 0, offsetY: -16, textAlign: 'center' },
    body: { offsetX: 0, offsetY: 6, textAlign: 'center' },
    accent: { offsetX: 0, offsetY: 24, textAlign: 'center' },
  },
  'editorial-split': {
    headline: { offsetX: 0, offsetY: -20, textAlign: 'center' },
    body: { offsetX: -10, offsetY: 8, textAlign: 'left' },
    accent: { offsetX: 10, offsetY: 26, textAlign: 'right' },
  },
  'modern-left': {
    headline: { offsetX: -6, offsetY: -18, textAlign: 'left' },
    body: { offsetX: -6, offsetY: 6, textAlign: 'left' },
    accent: { offsetX: -6, offsetY: 26, textAlign: 'left' },
  },
  'arched-header': {
    headline: { offsetX: 0, offsetY: -28, textAlign: 'center' },
    body: { offsetX: 0, offsetY: 6, textAlign: 'center' },
    accent: { offsetX: 0, offsetY: 26, textAlign: 'center' },
  },
  ticket: {
    headline: { offsetX: 0, offsetY: -24, textAlign: 'center' },
    body: { offsetX: 0, offsetY: 2, textAlign: 'center' },
    accent: { offsetX: 0, offsetY: 28, textAlign: 'center' },
  },
  'top-bottom-split': {
    headline: { offsetX: 0, offsetY: -34, textAlign: 'center' },
    body: { offsetX: 0, offsetY: 22, textAlign: 'center' },
    accent: { offsetX: 0, offsetY: 36, textAlign: 'center' },
  },
  'monogram-crest': {
    headline: { offsetX: 0, offsetY: -14, textAlign: 'center' },
    body: { offsetX: 0, offsetY: 12, textAlign: 'center' },
    accent: { offsetX: 0, offsetY: -32, textAlign: 'center' },
  },
  'asymmetric-cascade': {
    headline: { offsetX: -8, offsetY: -28, textAlign: 'left' },
    body: { offsetX: 10, offsetY: 4, textAlign: 'right' },
    accent: { offsetX: -8, offsetY: 30, textAlign: 'left' },
  },
  'bold-poster-stack': {
    headline: { offsetX: -4, offsetY: -24, textAlign: 'left' },
    body: { offsetX: -4, offsetY: 18, textAlign: 'left' },
    accent: { offsetX: -4, offsetY: 34, textAlign: 'left' },
  },
  'ribbon-badge': {
    headline: { offsetX: 0, offsetY: -26, textAlign: 'center' },
    body: { offsetX: 0, offsetY: 6, textAlign: 'center' },
    accent: { offsetX: 0, offsetY: 26, textAlign: 'center' },
  },
};

/**
 * Apply a Text Layout Preset's positions & alignments to Unlinked elements
 * while keeping each element's custom font, size, weight, finish, backdrop,
 * and color completely intact.
 */
export function applyLayoutPresetToUnlinkedElements(
  presetId: TextLayoutPreset,
  currentElements: {
    headlineStyle: TextElementStyle;
    accentStyle: TextElementStyle;
    bodyStyle: TextElementStyle;
  }
): {
  headlineStyle: TextElementStyle;
  accentStyle: TextElementStyle;
  bodyStyle: TextElementStyle;
} {
  const arrangement =
    UNLINKED_LAYOUT_ARRANGEMENTS[presetId] ?? UNLINKED_LAYOUT_ARRANGEMENTS.classic;

  return {
    headlineStyle: {
      ...currentElements.headlineStyle,
      offsetX: clampTextOffset(arrangement.headline.offsetX),
      offsetY: clampTextOffset(arrangement.headline.offsetY),
      textAlign: arrangement.headline.textAlign,
    },
    bodyStyle: {
      ...currentElements.bodyStyle,
      offsetX: clampTextOffset(arrangement.body.offsetX),
      offsetY: clampTextOffset(arrangement.body.offsetY),
      textAlign: arrangement.body.textAlign,
    },
    accentStyle: {
      ...currentElements.accentStyle,
      offsetX: clampTextOffset(arrangement.accent.offsetX),
      offsetY: clampTextOffset(arrangement.accent.offsetY),
      textAlign: arrangement.accent.textAlign,
    },
  };
}

/**
 * Initialize independent Headline, Accent, and Body layer styles from the
 * current linked invitation settings and active Text Layout Preset so toggling
 * Unlink preserves the visual arrangement cleanly before elements diverge.
 */
export function createInitialUnlinkedStyles(design: EviteDesign): {
  headlineStyle: TextElementStyle;
  accentStyle: TextElementStyle;
  bodyStyle: TextElementStyle;
} {
  const sc = design.styleConfig;
  const baseOffsets = resolveTextOffsets(sc);
  const arrangement =
    UNLINKED_LAYOUT_ARRANGEMENTS[sc.layoutPreset] ??
    UNLINKED_LAYOUT_ARRANGEMENTS.classic;

  const sharedBackdrop: TextElementBackdrop = {
    style: sc.backdropStyle ?? 'none',
    color: sc.backdropColor ?? '#FFFDF8',
    opacity: sc.backdropOpacity ?? 78,
    padding: Math.max(8, Math.min(36, Math.round((sc.backdropPadding ?? 24) * 0.7))),
    radius: sc.backdropRadius ?? 'rounded',
  };

  const noneBackdrop: TextElementBackdrop = {
    ...sharedBackdrop,
    style: 'none',
  };

  const headlineStyle: TextElementStyle = {
    fontFamily: design.fontStyle,
    fontSize: sc.titleSize ?? 100,
    fontWeight: sc.headlineWeight ?? 500,
    textFinish: sc.textEffect ?? 'none',
    effectIntensity: sc.effectIntensity ?? 65,
    textBackdrop: { ...sharedBackdrop },
    color: sc.headlineColor ?? design.textColor ?? '#1B3B2B',
    textAlign: arrangement.headline.textAlign,
    letterSpacing: sc.letterSpacing ?? 0,
    offsetX: clampTextOffset(baseOffsets.x + arrangement.headline.offsetX),
    offsetY: clampTextOffset(baseOffsets.y + arrangement.headline.offsetY),
  };

  const bodyStyle: TextElementStyle = {
    fontFamily: sc.bodyFontStyle ?? 'serif',
    fontSize: sc.bodySize ?? 100,
    fontWeight: sc.bodyWeight ?? 500,
    textFinish: 'none',
    effectIntensity: sc.effectIntensity ?? 65,
    textBackdrop: sc.backdropStyle !== 'none' ? { ...sharedBackdrop } : { ...noneBackdrop },
    color: sc.bodyColor ?? design.textColor ?? '#1B3B2B',
    textAlign: arrangement.body.textAlign,
    letterSpacing: 0,
    offsetX: clampTextOffset(baseOffsets.x + arrangement.body.offsetX),
    offsetY: clampTextOffset(baseOffsets.y + arrangement.body.offsetY),
  };

  const accentStyle: TextElementStyle = {
    fontFamily: sc.bodyFontStyle ?? 'serif',
    fontSize: Math.max(80, Math.min(FONT_SCALE_MAX, sc.bodySize ?? 100)),
    fontWeight: Math.min(900, Math.max(500, sc.bodyWeight ?? 500)),
    textFinish: sc.textEffect ?? 'none',
    effectIntensity: sc.effectIntensity ?? 65,
    textBackdrop: { ...noneBackdrop },
    color: sc.accentColor ?? '#9E7B2F',
    textAlign: arrangement.accent.textAlign,
    letterSpacing: 0.05,
    offsetX: clampTextOffset(baseOffsets.x + arrangement.accent.offsetX),
    offsetY: clampTextOffset(baseOffsets.y + arrangement.accent.offsetY),
  };

  return { headlineStyle, accentStyle, bodyStyle };
}

/**
 * Safely resolve an element's style from `design.styleConfig`, merging any
 * partial fields with defaults so older drafts never crash.
 */
export function resolveTextElementStyle(
  design: EviteDesign,
  role: TextElementRole
): TextElementStyle {
  const defaults = createInitialUnlinkedStyles(design);
  const key = getElementStyleKey(role);
  const raw = design.styleConfig[key];
  const fallback = defaults[key];
  if (!raw) return fallback;

  return {
    ...fallback,
    ...raw,
    offsetX: clampTextOffset(raw.offsetX ?? fallback.offsetX),
    offsetY: clampTextOffset(raw.offsetY ?? fallback.offsetY),
    textBackdrop: {
      ...fallback.textBackdrop,
      ...(raw.textBackdrop ?? {}),
    },
  };
}

/**
 * Compute full typography + finish + faux-bold CSS for an unlinked text element.
 */
export function computeElementTextCss(
  style: TextElementStyle,
  role: TextElementRole,
  fontOption: FontStyleOption,
  isStoryAspect: boolean
): CSSProperties {
  const basePx =
    role === 'headline'
      ? isStoryAspect
        ? 30
        : 34
      : role === 'accent'
        ? isStoryAspect
          ? 12.5
          : 13.5
        : isStoryAspect
          ? 13
          : 14;

  const computedPx = Math.round((basePx * (style.fontSize / 100)) * 10) / 10;
  const weight = style.fontWeight ?? 500;
  const intensity = Math.max(0, Math.min(1, (style.effectIntensity ?? 65) / 100));
  const solidFallback = getFallbackSolidColor(style.color, '#1A1A1A');
  const useCustomGradient =
    isGradientValue(style.color) && !isMetallicFoilFinish(style.textFinish);

  // Proportional faux-bold stroke for thin serif/script fonts when weight > 500
  const maxStroke = role === 'headline' ? 1.8 : 1.4;
  const fauxBoldStrokePx =
    weight > 500
      ? Number((((weight - 500) / 400) * maxStroke).toFixed(2))
      : 0;

  const baseCss: CSSProperties = {
    fontFamily:
      role === 'headline' ? fontOption.titleFontFamily : fontOption.bodyFontFamily,
    fontSize: `${computedPx}px`,
    fontWeight: weight,
    lineHeight: role === 'headline' ? (fontOption.isScript ? 1.12 : 1.16) : 1.42,
    letterSpacing: `${style.letterSpacing}em`,
    textAlign: style.textAlign,
  };

  if (isMetallicFoilFinish(style.textFinish)) {
    const foilKey = style.textFinish as 'gold' | 'rose-gold' | 'silver';
    return {
      ...baseCss,
      backgroundImage: UNLINKED_FOIL_GRADIENTS[foilKey],
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      color: 'transparent',
      filter: `drop-shadow(0 1px ${Math.round(2 + intensity * 3)}px rgba(0,0,0,${(
        0.18 +
        intensity * 0.25
      ).toFixed(2)}))`,
    };
  }

  const finishExtra: CSSProperties = {};
  if (style.textFinish === 'shadow') {
    finishExtra.textShadow = `0 ${Math.round(1 + intensity * 4)}px ${Math.round(
      4 + intensity * 12
    )}px rgba(0, 0, 0, ${(0.25 + intensity * 0.5).toFixed(2)})`;
  } else if (style.textFinish === 'letterpress') {
    finishExtra.textShadow = `0 1px 0 rgba(255, 255, 255, ${(0.35 + intensity * 0.45).toFixed(
      2
    )}), 0 -1px 1px rgba(0, 0, 0, ${(0.18 + intensity * 0.32).toFixed(2)})`;
  } else if (style.textFinish === 'glow') {
    finishExtra.textShadow = `0 0 ${Math.round(6 + intensity * 14)}px ${hexToRgba(
      solidFallback,
      0.45 + intensity * 0.45
    )}, 0 0 ${Math.round(2 + intensity * 6)}px rgba(255,255,255,${(
      0.2 +
      intensity * 0.35
    ).toFixed(2)})`;
  } else if (style.textFinish === 'outline') {
    finishExtra.WebkitTextStroke = `${(0.75 + intensity * 1.1).toFixed(2)}px ${solidFallback}`;
    finishExtra.color = hexToRgba(solidFallback, 0.14);
    return {
      ...baseCss,
      ...finishExtra,
    };
  }

  if (useCustomGradient) {
    return {
      ...baseCss,
      ...getGradientTextCss(style.color),
      ...(finishExtra.textShadow
        ? { filter: `drop-shadow(0 2px 4px rgba(0,0,0,0.28))` }
        : {}),
    };
  }

  return {
    ...baseCss,
    color: solidFallback,
    ...finishExtra,
    ...(fauxBoldStrokePx > 0
      ? {
          WebkitTextStroke: `${fauxBoldStrokePx}px ${solidFallback}`,
          paintOrder: 'stroke fill',
        }
      : {}),
  };
}

/**
 * Compute CSS for an unlinked element's independent Text Backdrop.
 */
export function computeElementBackdropCss(
  backdrop: TextElementBackdrop,
  accentFallbackColor: string
): CSSProperties {
  if (!backdrop || backdrop.style === 'none') {
    return {
      padding: '6px 12px',
      borderRadius: '12px',
    };
  }

  const alpha = Math.max(0, Math.min(1, (backdrop.opacity ?? 78) / 100));
  const pad = Math.max(6, Math.min(44, backdrop.padding ?? 16));
  const borderRadius =
    backdrop.radius === 'sharp'
      ? '2px'
      : backdrop.radius === 'arch'
        ? '999px 999px 14px 14px'
        : '14px';

  const isGrad = isGradientValue(backdrop.color);
  const gradObj = isGrad ? parseColorGradient(backdrop.color) : null;
  const solidHex = getFallbackSolidColor(backdrop.color, '#FFFDF8');
  const bgValue = gradObj
    ? toCssLinearGradient({
        ...gradObj,
        colors: gradObj.colors.map((c) => hexToRgba(c, alpha)),
      })
    : hexToRgba(solidHex, alpha);

  if (backdrop.style === 'frosted-glass') {
    return {
      padding: `${pad}px`,
      borderRadius,
      background: bgValue,
      backdropFilter: 'blur(10px)',
      WebkitBackdropFilter: 'blur(10px)',
      border: `1px solid ${hexToRgba('#FFFFFF', Math.min(0.45, alpha * 0.55))}`,
      boxShadow: '0 8px 24px -8px rgba(0,0,0,0.28)',
    };
  }

  if (backdrop.style === 'radial-vignette') {
    return {
      padding: `${pad}px`,
      borderRadius,
      background: `radial-gradient(ellipse at center, ${hexToRgba(
        solidHex,
        alpha
      )} 0%, ${hexToRgba(solidHex, alpha * 0.6)} 58%, ${hexToRgba(solidHex, 0)} 100%)`,
    };
  }

  if (backdrop.style === 'double-border') {
    return {
      padding: `${pad}px`,
      borderRadius,
      background: bgValue,
      border: `1.5px solid ${hexToRgba(accentFallbackColor, 0.85)}`,
      boxShadow: `inset 0 0 0 4px ${hexToRgba(solidHex, 0.12)}, 0 10px 26px -10px rgba(0,0,0,0.3)`,
    };
  }

  // solid-cardstock
  return {
    padding: `${pad}px`,
    borderRadius,
    background: bgValue,
    boxShadow: '0 10px 26px -10px rgba(0,0,0,0.28)',
  };
}

/**
 * Helper to apply a partial patch to one unlinked element style inside
 * StudioStyleConfig (automatically clearing metallic foil when a custom color
 * is chosen, matching linked behavior).
 */
export function patchUnlinkedElementInStyleConfig(
  design: EviteDesign,
  role: TextElementRole,
  patch: Partial<TextElementStyle>
): StudioStyleConfig {
  const current = resolveTextElementStyle(design, role);
  const key = getElementStyleKey(role);

  const shouldClearFoil =
    patch.color !== undefined &&
    patch.textFinish === undefined &&
    isMetallicFoilFinish(current.textFinish);

  const nextElement: TextElementStyle = {
    ...current,
    ...patch,
    ...(shouldClearFoil ? { textFinish: 'none' as TextEffectMode } : {}),
    offsetX: clampTextOffset(patch.offsetX ?? current.offsetX),
    offsetY: clampTextOffset(patch.offsetY ?? current.offsetY),
    textBackdrop: patch.textBackdrop
      ? { ...current.textBackdrop, ...patch.textBackdrop }
      : current.textBackdrop,
  };

  return {
    ...design.styleConfig,
    [key]: nextElement,
  };
}
