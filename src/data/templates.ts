import type { ColorSwatch, EviteDesign, EviteTemplate, FontStyleOption } from '../types/evite';

export const EVITE_TEMPLATES: EviteTemplate[] = [
  {
    id: 'invite-bg',
    name: 'Vintage Christmas',
    imageUrl: '/templates/vintage-christmas.jpg',
    defaultTextColor: '#1B3B2B',
    recommendedBackdrop: 'none',
  },
  {
    id: 'botanical-garden',
    name: 'Botanical Garden',
    imageUrl: '/templates/botanical-garden.jpg',
    defaultTextColor: '#1B3B2B',
    recommendedBackdrop: 'none',
  },
  {
    id: 'midnight-soiree',
    name: 'Midnight Soiree',
    imageUrl: '/templates/midnight-soiree.jpg',
    defaultTextColor: '#F3D89B',
    recommendedBackdrop: 'none',
  },
  {
    id: 'terracotta-arch',
    name: 'Sunlit Arch',
    imageUrl: '/templates/terracotta-arch.jpg',
    defaultTextColor: '#262320',
    recommendedBackdrop: 'none',
  },
];

export const FONT_STYLE_OPTIONS: FontStyleOption[] = [
  // Classic Serif
  {
    id: 'serif',
    label: 'Playfair Display',
    category: 'Classic Serif',
    googleFamily: 'Playfair+Display:wght@500;600;700',
    titleFontFamily: '"Playfair Display", Georgia, serif',
    bodyFontFamily: '"Playfair Display", Georgia, serif',
    preloaded: true,
    titleTrackingClass: 'tracking-[-0.015em]',
  },
  {
    id: 'cormorant',
    label: 'Cormorant Garamond',
    category: 'Classic Serif',
    googleFamily: 'Cormorant+Garamond:wght@500;600;700',
    titleFontFamily: '"Cormorant Garamond", Georgia, serif',
    bodyFontFamily: '"Cormorant Garamond", Georgia, serif',
    titleTrackingClass: 'tracking-[-0.01em]',
  },
  {
    id: 'libre-baskerville',
    label: 'Libre Baskerville',
    category: 'Classic Serif',
    googleFamily: 'Libre+Baskerville:wght@400;700',
    titleFontFamily: '"Libre Baskerville", Georgia, serif',
    bodyFontFamily: '"Libre Baskerville", Georgia, serif',
    titleTrackingClass: 'tracking-[-0.015em]',
  },
  {
    id: 'lora',
    label: 'Lora',
    category: 'Classic Serif',
    googleFamily: 'Lora:wght@400;500;600;700',
    titleFontFamily: '"Lora", Georgia, serif',
    bodyFontFamily: '"Lora", Georgia, serif',
    titleTrackingClass: 'tracking-[-0.01em]',
  },
  {
    id: 'bodoni',
    label: 'Bodoni Moda',
    category: 'Classic Serif',
    googleFamily: 'Bodoni+Moda:wght@500;600;700',
    titleFontFamily: '"Bodoni Moda", Georgia, serif',
    bodyFontFamily: '"Playfair Display", Georgia, serif',
    titleTrackingClass: 'tracking-[-0.01em]',
  },

  // Calligraphy & Script
  {
    id: 'script',
    label: 'Great Vibes',
    category: 'Calligraphy & Script',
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
    category: 'Calligraphy & Script',
    googleFamily: 'Alex+Brush',
    titleFontFamily: '"Alex Brush", cursive',
    bodyFontFamily: '"Playfair Display", Georgia, serif',
    isScript: true,
    titleTrackingClass: 'tracking-normal',
  },
  {
    id: 'allura',
    label: 'Allura',
    category: 'Calligraphy & Script',
    googleFamily: 'Allura',
    titleFontFamily: '"Allura", cursive',
    bodyFontFamily: '"Playfair Display", Georgia, serif',
    isScript: true,
    titleTrackingClass: 'tracking-normal',
  },
  {
    id: 'dancing-script',
    label: 'Dancing Script',
    category: 'Calligraphy & Script',
    googleFamily: 'Dancing+Script:wght@500;600;700',
    titleFontFamily: '"Dancing Script", cursive',
    bodyFontFamily: '"Plus Jakarta Sans", sans-serif',
    isScript: true,
    titleTrackingClass: 'tracking-normal',
  },
  {
    id: 'parisienne',
    label: 'Parisienne',
    category: 'Calligraphy & Script',
    googleFamily: 'Parisienne',
    titleFontFamily: '"Parisienne", cursive',
    bodyFontFamily: '"Playfair Display", Georgia, serif',
    isScript: true,
    titleTrackingClass: 'tracking-normal',
  },
  {
    id: 'sacramento',
    label: 'Sacramento',
    category: 'Calligraphy & Script',
    googleFamily: 'Sacramento',
    titleFontFamily: '"Sacramento", cursive',
    bodyFontFamily: '"Plus Jakarta Sans", sans-serif',
    isScript: true,
    titleTrackingClass: 'tracking-normal',
  },
  {
    id: 'pinyon-script',
    label: 'Pinyon Script',
    category: 'Calligraphy & Script',
    googleFamily: 'Pinyon+Script',
    titleFontFamily: '"Pinyon Script", cursive',
    bodyFontFamily: '"Playfair Display", Georgia, serif',
    isScript: true,
    titleTrackingClass: 'tracking-normal',
  },
  {
    id: 'caveat',
    label: 'Caveat',
    category: 'Calligraphy & Script',
    googleFamily: 'Caveat:wght@500;600;700',
    titleFontFamily: '"Caveat", cursive',
    bodyFontFamily: '"Plus Jakarta Sans", sans-serif',
    isScript: true,
    titleTrackingClass: 'tracking-normal',
  },

  // Luxury & Vintage
  {
    id: 'cinzel',
    label: 'Cinzel',
    category: 'Luxury & Vintage',
    googleFamily: 'Cinzel:wght@500;600;700',
    titleFontFamily: '"Cinzel", Georgia, serif',
    bodyFontFamily: '"Playfair Display", Georgia, serif',
    titleTrackingClass: 'tracking-[0.04em]',
  },
  {
    id: 'abril',
    label: 'Abril Fatface',
    category: 'Luxury & Vintage',
    googleFamily: 'Abril+Fatface',
    titleFontFamily: '"Abril Fatface", Georgia, serif',
    bodyFontFamily: '"Plus Jakarta Sans", sans-serif',
    titleTrackingClass: 'tracking-normal',
  },
  {
    id: 'fraunces',
    label: 'Fraunces',
    category: 'Luxury & Vintage',
    googleFamily: 'Fraunces:wght@500;600;700',
    titleFontFamily: '"Fraunces", Georgia, serif',
    bodyFontFamily: '"Fraunces", Georgia, serif',
    titleTrackingClass: 'tracking-[-0.02em]',
  },

  // Modern Sans
  {
    id: 'sans',
    label: 'Plus Jakarta Sans',
    category: 'Modern Sans',
    googleFamily: 'Plus+Jakarta+Sans:wght@400;500;600;700',
    titleFontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    bodyFontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    titleTrackingClass: 'tracking-[-0.025em]',
  },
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
  { label: 'Navy', value: '#1E293B' },
];

export function getTemplateById(
  templateId: string,
  templates: EviteTemplate[] = EVITE_TEMPLATES
): EviteTemplate {
  return templates.find((t) => t.id === templateId) ?? templates[0] ?? EVITE_TEMPLATES[0];
}

export function createDefaultDesign(id: string): EviteDesign {
  const now = new Date().toISOString();
  return {
    id,
    templateId: 'invite-bg',
    title: "Sarah's 30th Birthday",
    dateTime: 'Saturday, October 24 at 7:00 PM',
    location: 'The Garden Conservatory, 123 Main St',
    details: 'RSVP to 555-0199 by Oct 10',
    fontStyle: 'serif',
    textColor: '#1B3B2B',
    isPaid: false,
    createdAt: now,
    updatedAt: now,
  };
}
