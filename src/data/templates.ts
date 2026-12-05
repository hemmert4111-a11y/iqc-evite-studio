import type {
  ColorSwatch,
  ColorThemePreset,
  EviteDesign,
  EviteTemplate,
  FontStyleOption,
  StudioStyleConfig,
  TemplateCategory,
} from '../types/evite';

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'Holidays',
  'Weddings & Bridal',
  'Birthdays',
  'Baby Showers',
  'Dinner & Cocktail',
  'Minimalist',
];

export const EVITE_TEMPLATES: EviteTemplate[] = [
  {
    id: 'invite-bg',
    name: 'Vintage Christmas',
    category: 'Holidays',
    imageUrl: '/templates/vintage-christmas.jpg',
    defaultTextColor: '#1B3B2B',
    defaultFontStyle: 'serif',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
  },
  {
    id: 'botanical-garden',
    name: 'Botanical Garden',
    category: 'Weddings & Bridal',
    imageUrl: '/templates/botanical-garden.jpg',
    defaultTextColor: '#1B3B2B',
    defaultFontStyle: 'cormorant',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
  },
  {
    id: 'midnight-soiree',
    name: 'Midnight Soiree',
    category: 'Dinner & Cocktail',
    imageUrl: '/templates/midnight-soiree.jpg',
    defaultTextColor: '#F3D89B',
    defaultFontStyle: 'cinzel',
    defaultLayout: 'editorial-split',
    recommendedBackdrop: 'none',
  },
  {
    id: 'terracotta-arch',
    name: 'Sunlit Arch',
    category: 'Minimalist',
    imageUrl: '/templates/terracotta-arch.jpg',
    defaultTextColor: '#262320',
    defaultFontStyle: 'fraunces',
    defaultLayout: 'arched-header',
    recommendedBackdrop: 'none',
  },
];

/**
 * 16 Curated Google Fonts grouped cleanly by Serif, Modern Sans, Script, and Display
 * for Headline and Body typography controls.
 */
export const FONT_STYLE_OPTIONS: FontStyleOption[] = [
  // Serif (4)
  {
    id: 'serif',
    label: 'Playfair Display',
    category: 'Serif',
    googleFamily: 'Playfair+Display:wght@500;600;700',
    titleFontFamily: '"Playfair Display", Georgia, serif',
    bodyFontFamily: '"Playfair Display", Georgia, serif',
    preloaded: true,
    titleTrackingClass: 'tracking-[-0.015em]',
  },
  {
    id: 'cormorant',
    label: 'Cormorant Garamond',
    category: 'Serif',
    googleFamily: 'Cormorant+Garamond:wght@500;600;700',
    titleFontFamily: '"Cormorant Garamond", Georgia, serif',
    bodyFontFamily: '"Cormorant Garamond", Georgia, serif',
    titleTrackingClass: 'tracking-[-0.01em]',
  },
  {
    id: 'libre-baskerville',
    label: 'Libre Baskerville',
    category: 'Serif',
    googleFamily: 'Libre+Baskerville:wght@400;700',
    titleFontFamily: '"Libre Baskerville", Georgia, serif',
    bodyFontFamily: '"Libre Baskerville", Georgia, serif',
    titleTrackingClass: 'tracking-[-0.015em]',
  },
  {
    id: 'lora',
    label: 'Lora',
    category: 'Serif',
    googleFamily: 'Lora:wght@400;500;600;700',
    titleFontFamily: '"Lora", Georgia, serif',
    bodyFontFamily: '"Lora", Georgia, serif',
    titleTrackingClass: 'tracking-[-0.01em]',
  },

  // Modern Sans (4)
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
    id: 'sans',
    label: 'Plus Jakarta Sans',
    category: 'Modern Sans',
    googleFamily: 'Plus+Jakarta+Sans:wght@400;500;600;700',
    titleFontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    bodyFontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    titleTrackingClass: 'tracking-[-0.02em]',
  },
  {
    id: 'josefin-sans',
    label: 'Josefin Sans',
    category: 'Modern Sans',
    googleFamily: 'Josefin+Sans:wght@400;500;600;700',
    titleFontFamily: '"Josefin Sans", ui-sans-serif, system-ui, sans-serif',
    bodyFontFamily: '"Josefin Sans", ui-sans-serif, system-ui, sans-serif',
    titleTrackingClass: 'tracking-[0.03em]',
  },
  {
    id: 'quicksand',
    label: 'Quicksand',
    category: 'Modern Sans',
    googleFamily: 'Quicksand:wght@500;600;700',
    titleFontFamily: '"Quicksand", ui-sans-serif, system-ui, sans-serif',
    bodyFontFamily: '"Quicksand", ui-sans-serif, system-ui, sans-serif',
    titleTrackingClass: 'tracking-[-0.01em]',
  },

  // Script (4)
  {
    id: 'script',
    label: 'Great Vibes',
    category: 'Script',
    googleFamily: 'Great+Vibes',
    titleFontFamily: '"Great Vibes", cursive',
    bodyFontFamily: '"Playfair Display", Georgia, serif',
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
    bodyFontFamily: '"Playfair Display", Georgia, serif',
    isScript: true,
    titleTrackingClass: 'tracking-normal',
  },
  {
    id: 'dancing-script',
    label: 'Dancing Script',
    category: 'Script',
    googleFamily: 'Dancing+Script:wght@500;600;700',
    titleFontFamily: '"Dancing Script", cursive',
    bodyFontFamily: '"Montserrat", sans-serif',
    isScript: true,
    titleTrackingClass: 'tracking-normal',
  },
  {
    id: 'pinyon-script',
    label: 'Pinyon Script',
    category: 'Script',
    googleFamily: 'Pinyon+Script',
    titleFontFamily: '"Pinyon Script", cursive',
    bodyFontFamily: '"Playfair Display", Georgia, serif',
    isScript: true,
    titleTrackingClass: 'tracking-normal',
  },

  // Display (4)
  {
    id: 'cinzel',
    label: 'Cinzel',
    category: 'Display',
    googleFamily: 'Cinzel:wght@500;600;700',
    titleFontFamily: '"Cinzel", Georgia, serif',
    bodyFontFamily: '"Playfair Display", Georgia, serif',
    titleTrackingClass: 'tracking-[0.04em]',
  },
  {
    id: 'abril',
    label: 'Abril Fatface',
    category: 'Display',
    googleFamily: 'Abril+Fatface',
    titleFontFamily: '"Abril Fatface", Georgia, serif',
    bodyFontFamily: '"Montserrat", sans-serif',
    titleTrackingClass: 'tracking-normal',
  },
  {
    id: 'fraunces',
    label: 'Fraunces',
    category: 'Display',
    googleFamily: 'Fraunces:wght@500;600;700',
    titleFontFamily: '"Fraunces", Georgia, serif',
    bodyFontFamily: '"Fraunces", Georgia, serif',
    titleTrackingClass: 'tracking-[-0.02em]',
  },
  {
    id: 'bodoni',
    label: 'Bodoni Moda',
    category: 'Display',
    googleFamily: 'Bodoni+Moda:wght@500;600;700',
    titleFontFamily: '"Bodoni Moda", Georgia, serif',
    bodyFontFamily: '"Playfair Display", Georgia, serif',
    titleTrackingClass: 'tracking-[-0.01em]',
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
    layoutPreset: 'classic',
    bodyFontStyle: 'serif',
    titleSize: 100,
    bodySize: 100,
    letterSpacing: 0,
    lineHeight: 1.45,
    verticalOffset: 0,
    textEffect: 'none',
    effectIntensity: 65,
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
    elements: [],
  };
}

export function createDefaultDesign(id: string): EviteDesign {
  const now = new Date().toISOString();
  const defaultColor = '#1B3B2B';
  return {
    id,
    templateId: 'invite-bg',
    title: "Sarah's 30th Birthday",
    dateTime: 'Saturday, October 24 at 7:00 PM',
    location: 'The Garden Conservatory, 123 Main St',
    details: 'RSVP to 555-0199 by Oct 10',
    fontStyle: 'serif',
    textColor: defaultColor,
    isPaid: false,
    styleConfig: createDefaultStyleConfig(defaultColor),
    createdAt: now,
    updatedAt: now,
  };
}
