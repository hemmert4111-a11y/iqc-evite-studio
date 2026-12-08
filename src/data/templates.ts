import type {
  ColorSwatch,
  ColorThemePreset,
  EviteDesign,
  EviteTemplate,
  FontStyleOption,
  StudioStyleConfig,
  TemplateCategory,
} from '../types/evite';
import { STARTER_TEMPLATES } from './starterTemplates';
import {
  inferHolidaySubcategory,
  normalizeStudioCategory,
  STUDIO_MAIN_CATEGORIES,
} from './categories';

export const TEMPLATE_CATEGORIES: TemplateCategory[] = STUDIO_MAIN_CATEGORIES;

export const EVITE_TEMPLATES: EviteTemplate[] = STARTER_TEMPLATES.map((tpl, idx) => {
  const normalizedCat =
    /graduation|diploma|class of/i.test(`${tpl.name} ${tpl.id}`) ||
    (tpl.category === 'Dinner & Cocktail' && idx % 3 === 0)
      ? 'Graduation'
      : normalizeStudioCategory(tpl.category);

  return {
    ...tpl,
    category: normalizedCat,
    subcategory:
      normalizedCat === 'Holidays'
        ? tpl.subcategory ?? inferHolidaySubcategory(tpl.name, tpl.id)
        : null,
  };
});

/**
 * 18 Curated Google Fonts grouped cleanly by Serif, Modern Sans, Script, and Display
 * for Headline and Body typography pairings (preloaded in index.html).
 */
export const FONT_STYLE_OPTIONS: FontStyleOption[] = [
  // Serif (4)
  {
    id: 'serif',
    label: 'Playfair Display',
    category: 'Serif',
    googleFamily: 'Playfair+Display:wght@400;500;600;700',
    titleFontFamily: '"Playfair Display", Georgia, serif',
    bodyFontFamily: '"Playfair Display", Georgia, serif',
    preloaded: true,
    titleTrackingClass: 'tracking-[-0.015em]',
  },
  {
    id: 'cormorant',
    label: 'Cormorant Garamond',
    category: 'Serif',
    googleFamily: 'Cormorant+Garamond:wght@400;500;600;700',
    titleFontFamily: '"Cormorant Garamond", Georgia, serif',
    bodyFontFamily: '"Cormorant Garamond", Georgia, serif',
    preloaded: true,
    titleTrackingClass: 'tracking-[-0.01em]',
  },
  {
    id: 'libre-baskerville',
    label: 'Libre Baskerville',
    category: 'Serif',
    googleFamily: 'Libre+Baskerville:wght@400;700',
    titleFontFamily: '"Libre Baskerville", Georgia, serif',
    bodyFontFamily: '"Libre Baskerville", Georgia, serif',
    preloaded: true,
    titleTrackingClass: 'tracking-[-0.015em]',
  },
  {
    id: 'lora',
    label: 'Lora',
    category: 'Serif',
    googleFamily: 'Lora:wght@400;500;600;700',
    titleFontFamily: '"Lora", Georgia, serif',
    bodyFontFamily: '"Lora", Georgia, serif',
    preloaded: true,
    titleTrackingClass: 'tracking-[-0.01em]',
  },

  // Modern Sans (6)
  {
    id: 'montserrat',
    label: 'Montserrat',
    category: 'Modern Sans',
    googleFamily: 'Montserrat:wght@400;500;600;700',
    titleFontFamily: '"Montserrat", ui-sans-serif, system-ui, sans-serif',
    bodyFontFamily: '"Montserrat", ui-sans-serif, system-ui, sans-serif',
    preloaded: true,
    titleTrackingClass: 'tracking-[0.02em]',
  },
  {
    id: 'dm-sans',
    label: 'DM Sans',
    category: 'Modern Sans',
    googleFamily: 'DM+Sans:wght@400;500;600;700',
    titleFontFamily: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
    bodyFontFamily: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
    preloaded: true,
    titleTrackingClass: 'tracking-[-0.015em]',
  },
  {
    id: 'sans',
    label: 'Plus Jakarta Sans',
    category: 'Modern Sans',
    googleFamily: 'Plus+Jakarta+Sans:wght@400;500;600;700',
    titleFontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    bodyFontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    preloaded: true,
    titleTrackingClass: 'tracking-[-0.02em]',
  },
  {
    id: 'raleway',
    label: 'Raleway',
    category: 'Modern Sans',
    googleFamily: 'Raleway:wght@400;500;600;700',
    titleFontFamily: '"Raleway", ui-sans-serif, system-ui, sans-serif',
    bodyFontFamily: '"Raleway", ui-sans-serif, system-ui, sans-serif',
    preloaded: true,
    titleTrackingClass: 'tracking-[0.02em]',
  },
  {
    id: 'josefin-sans',
    label: 'Josefin Sans',
    category: 'Modern Sans',
    googleFamily: 'Josefin+Sans:wght@400;500;600;700',
    titleFontFamily: '"Josefin Sans", ui-sans-serif, system-ui, sans-serif',
    bodyFontFamily: '"Josefin Sans", ui-sans-serif, system-ui, sans-serif',
    preloaded: true,
    titleTrackingClass: 'tracking-[0.03em]',
  },
  {
    id: 'space-grotesk',
    label: 'Space Grotesk',
    category: 'Modern Sans',
    googleFamily: 'Space+Grotesk:wght@400;500;600;700',
    titleFontFamily: '"Space Grotesk", ui-sans-serif, system-ui, sans-serif',
    bodyFontFamily: '"Space Grotesk", ui-sans-serif, system-ui, sans-serif',
    preloaded: true,
    titleTrackingClass: 'tracking-[-0.02em]',
  },

  // Script (4)
  {
    id: 'script',
    label: 'Great Vibes',
    category: 'Script',
    googleFamily: 'Great+Vibes',
    titleFontFamily: '"Great Vibes", cursive',
    bodyFontFamily: '"Cormorant Garamond", Georgia, serif',
    isScript: true,
    preloaded: true,
    titleTrackingClass: 'tracking-normal',
  },
  {
    id: 'alex-brush',
    label: 'Alex Brush',
    category: 'Script',
    googleFamily: 'Alex+Brush',
    titleFontFamily: '"Alex Brush", cursive',
    bodyFontFamily: '"Lora", Georgia, serif',
    isScript: true,
    preloaded: true,
    titleTrackingClass: 'tracking-normal',
  },
  {
    id: 'sacramento',
    label: 'Sacramento',
    category: 'Script',
    googleFamily: 'Sacramento',
    titleFontFamily: '"Sacramento", cursive',
    bodyFontFamily: '"Libre Baskerville", Georgia, serif',
    isScript: true,
    preloaded: true,
    titleTrackingClass: 'tracking-normal',
  },
  {
    id: 'parisienne',
    label: 'Parisienne',
    category: 'Script',
    googleFamily: 'Parisienne',
    titleFontFamily: '"Parisienne", cursive',
    bodyFontFamily: '"Cormorant Garamond", Georgia, serif',
    isScript: true,
    preloaded: true,
    titleTrackingClass: 'tracking-normal',
  },

  // Display (4)
  {
    id: 'cinzel',
    label: 'Cinzel',
    category: 'Display',
    googleFamily: 'Cinzel:wght@400;500;600;700',
    titleFontFamily: '"Cinzel", Georgia, serif',
    bodyFontFamily: '"Montserrat", sans-serif',
    preloaded: true,
    titleTrackingClass: 'tracking-[0.04em]',
  },
  {
    id: 'abril',
    label: 'Abril Fatface',
    category: 'Display',
    googleFamily: 'Abril+Fatface',
    titleFontFamily: '"Abril Fatface", Georgia, serif',
    bodyFontFamily: '"Montserrat", sans-serif',
    preloaded: true,
    titleTrackingClass: 'tracking-normal',
  },
  {
    id: 'poiret-one',
    label: 'Poiret One',
    category: 'Display',
    googleFamily: 'Poiret+One',
    titleFontFamily: '"Poiret One", ui-sans-serif, sans-serif',
    bodyFontFamily: '"Josefin Sans", sans-serif',
    preloaded: true,
    titleTrackingClass: 'tracking-[0.04em]',
  },
  {
    id: 'oswald',
    label: 'Oswald',
    category: 'Display',
    googleFamily: 'Oswald:wght@400;500;600;700',
    titleFontFamily: '"Oswald", ui-sans-serif, sans-serif',
    bodyFontFamily: '"DM Sans", sans-serif',
    preloaded: true,
    titleTrackingClass: 'tracking-[0.02em]',
  },
];

export function getFontStyleOption(fontStyle: string): FontStyleOption {
  return FONT_STYLE_OPTIONS.find((f) => f.id === fontStyle) ?? FONT_STYLE_OPTIONS[0];
}

export const TEXT_COLOR_SWATCHES: ColorSwatch[] = [
  { label: 'Ivory', value: '#FFFDF8' },
  { label: 'Charcoal', value: '#18181B' },
  { label: 'Forest', value: '#1B3B2B' },
  { label: 'Champagne', value: '#F3D89B' },
  { label: 'Burgundy', value: '#7F1D1D' },
  { label: 'Navy', value: '#0F1C2E' },
];

export const COLOR_THEME_PRESETS: ColorThemePreset[] = [
  {
    id: 'forest-heirloom',
    label: 'Forest & Gold',
    headlineColor: '#1B3B2B',
    bodyColor: '#2B4236',
    accentColor: '#9E7B2F',
  },
  {
    id: 'midnight-gold',
    label: 'Midnight Gold',
    headlineColor: '#F3D89B',
    bodyColor: '#FBF4E8',
    accentColor: '#C8A23A',
  },
  {
    id: 'ivory-noir',
    label: 'Noir Editorial',
    headlineColor: '#18181B',
    bodyColor: '#3F3F46',
    accentColor: '#71717A',
  },
  {
    id: 'oxblood-velvet',
    label: 'Oxblood Velvet',
    headlineColor: '#782230',
    bodyColor: '#3B2327',
    accentColor: '#B5893D',
  },
  {
    id: 'champagne-light',
    label: 'Ivory & Pearl',
    headlineColor: '#FFFDF8',
    bodyColor: '#F5EFE4',
    accentColor: '#E5C567',
  },
  {
    id: 'coastal-navy',
    label: 'Deep Ink Navy',
    headlineColor: '#0F1C2E',
    bodyColor: '#334155',
    accentColor: '#3F706D',
  },
];

export function getTemplateById(
  templateId: string,
  templates: EviteTemplate[] = EVITE_TEMPLATES
): EviteTemplate {
  return templates.find((t) => t.id === templateId) ?? templates[0] ?? EVITE_TEMPLATES[0];
}

export function createDefaultStyleConfig(textColor = '#1B3B2B'): StudioStyleConfig {
  return {
    aspectRatio: '5:7',
    bgDimmer: 0,
    bgZoom: 100,
    bgPanX: 0,
    bgPanY: 0,
    layoutPreset: 'classic',
    bodyFontStyle: 'serif',
    titleSize: 100,
    bodySize: 100,
    headlineWeight: 500,
    bodyWeight: 500,
    letterSpacing: 0,
    lineHeight: 1.45,
    verticalOffset: 0,
    textEffect: 'none',
    effectIntensity: 65,
    motionEffect: 'none',
  motionDensity: 'medium',
    backdropStyle: 'none',
    backdropColor: '#FFFDF8',
    backdropOpacity: 78,
    backdropRadius: 'rounded',
    backdropPadding: 24,
    headlineColor: textColor,
    bodyColor: textColor,
    accentColor: '#9E7B2F',
    frameColor: '#9E7B2F',
    borderFrame: 'none',
    photoFrames: [],
    elements: [],
  };
}

const DEFAULT_STARTER_TEMPLATE = EVITE_TEMPLATES[0];
const DEFAULT_HEADLINE_COLOR =
  DEFAULT_STARTER_TEMPLATE?.headlineColor ??
  DEFAULT_STARTER_TEMPLATE?.defaultTextColor ??
  '#1F3A2E';
const DEFAULT_BODY_COLOR = DEFAULT_STARTER_TEMPLATE?.bodyColor ?? DEFAULT_HEADLINE_COLOR;
const DEFAULT_ACCENT_COLOR = DEFAULT_STARTER_TEMPLATE?.accentColor ?? '#C8A23A';
const DEFAULT_HEADLINE_FONT =
  DEFAULT_STARTER_TEMPLATE?.headlineFont ??
  DEFAULT_STARTER_TEMPLATE?.defaultFontStyle ??
  'serif';
const DEFAULT_BODY_FONT = DEFAULT_STARTER_TEMPLATE?.bodyFont ?? 'lora';

/**
 * Single canonical clean default studio state used on every fresh page load,
 * after completed paid downloads, and when clicking the manual Reset button.
 */
export const DEFAULT_STUDIO_STATE: EviteDesign = {
  id: 'default',
  templateId: DEFAULT_STARTER_TEMPLATE?.id ?? 'holiday-vintage-holly-gold',
  title: "Sarah's 30th Birthday",
  dateTime: 'Saturday, October 24 at 7:00 PM',
  location: 'The Garden Conservatory, 123 Main St',
  details: 'RSVP to 555-0199 by Oct 10',
  fontStyle: DEFAULT_HEADLINE_FONT,
  textColor: DEFAULT_HEADLINE_COLOR,
  isPaid: false,
  styleConfig: {
    ...createDefaultStyleConfig(DEFAULT_HEADLINE_COLOR),
    bodyFontStyle: DEFAULT_BODY_FONT,
    headlineColor: DEFAULT_HEADLINE_COLOR,
    bodyColor: DEFAULT_BODY_COLOR,
    accentColor: DEFAULT_ACCENT_COLOR,
    frameColor: DEFAULT_ACCENT_COLOR,
    textEffect: DEFAULT_STARTER_TEMPLATE?.defaultEffect ?? 'none',
    layoutPreset: DEFAULT_STARTER_TEMPLATE?.defaultLayout ?? 'classic',
    motionEffect: 'none',
  motionDensity: 'medium',
    photoFrames: [],
    elements: [],
  },
};

export function createDefaultDesign(id: string): EviteDesign {
  const now = new Date().toISOString();
  return {
    ...DEFAULT_STUDIO_STATE,
    id,
    isPaid: false,
    styleConfig: {
      ...DEFAULT_STUDIO_STATE.styleConfig,
      photoFrames: [],
      elements: [],
    },
    createdAt: now,
    updatedAt: now,
  };
}
