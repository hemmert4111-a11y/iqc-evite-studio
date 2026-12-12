export type AssetArtStyleId =
  | 'line-art'
  | 'watercolor'
  | 'gold-foil'
  | 'vintage-engraving'
  | 'boho'
  | 'cottagecore'
  | 'art-deco'
  | 'paper-cut'
  | 'comic-book'
  | 'neon'
  | 'clay-3d'
  | 'kawaii'
  | 'stained-glass'
  | 'glitter'
  | 'retro-70s'
  | 'custom';

export type ArtStyleGroup =
  | 'Classic & Elegant'
  | 'Trendy & Aesthetic'
  | 'Fun & Bold'
  | 'Festive & Modern';

export interface AssetArtStyleDef {
  id: AssetArtStyleId;
  label: string;
  shortLabel: string;
  group: ArtStyleGroup;
  swatchColor: string;
  featuredQuickPick: boolean;
  /** Concise visual style recipe shared across Elements, Stickers, and AI Artist Pad */
  promptRecipe: string;
  /** Optional dark background hint for glowing styles like Neon */
  preferDarkBackdrop?: boolean;
}

export const ART_STYLE_GROUPS: ArtStyleGroup[] = [
  'Classic & Elegant',
  'Trendy & Aesthetic',
  'Fun & Bold',
  'Festive & Modern',
];

export const ASSET_ART_STYLES: AssetArtStyleDef[] = [
  // ---- Classic & Elegant ----
  {
    id: 'line-art',
    label: 'Fine Line Art',
    shortLabel: 'Line Art',
    group: 'Classic & Elegant',
    swatchColor: '#1E293B',
    featuredQuickPick: false,
    promptRecipe:
      'clean monochrome fine ink editorial line art illustration with delicate crisp linework and refined stationery elegance',
  },
  {
    id: 'watercolor',
    label: 'Soft Watercolor',
    shortLabel: 'Watercolor',
    group: 'Classic & Elegant',
    swatchColor: '#F4A8B8',
    featuredQuickPick: true,
    promptRecipe:
      'hand-painted soft watercolor illustration with translucent botanical pigment washes, organic brushstrokes, and gentle pastel edges',
  },
  {
    id: 'gold-foil',
    label: 'Gold Foil & Embossed',
    shortLabel: 'Gold Foil',
    group: 'Classic & Elegant',
    swatchColor: '#D4AF37',
    featuredQuickPick: true,
    promptRecipe:
      'luminous metallic liquid gold foil and subtle embossed luxury stationery illustration with crisp specular highlights and rich gold leaf sheen',
  },
  {
    id: 'vintage-engraving',
    label: 'Vintage Engraving',
    shortLabel: 'Engraving',
    group: 'Classic & Elegant',
    swatchColor: '#78716C',
    featuredQuickPick: false,
    promptRecipe:
      'classic vintage botanical etching and woodcut print engraving with fine ink cross-hatching and timeless heirloom detail',
  },

  // ---- Trendy & Aesthetic ----
  {
    id: 'boho',
    label: 'Boho / Earthy',
    shortLabel: 'Boho',
    group: 'Trendy & Aesthetic',
    swatchColor: '#C27D63',
    featuredQuickPick: true,
    promptRecipe:
      'warm boho earthy minimalist illustration in terracotta, sage green, muted cream, and ochre with organic hand-drawn shapes',
  },
  {
    id: 'cottagecore',
    label: 'Cottagecore / Storybook',
    shortLabel: 'Cottagecore',
    group: 'Trendy & Aesthetic',
    swatchColor: '#A3C1A6',
    featuredQuickPick: false,
    promptRecipe:
      'cozy cottagecore storybook gouache painting with soft matte pastel textures, gentle brush grain, and whimsical hand-painted charm',
  },
  {
    id: 'art-deco',
    label: 'Art Deco / Gatsby',
    shortLabel: 'Art Deco',
    group: 'Trendy & Aesthetic',
    swatchColor: '#E5C158',
    featuredQuickPick: false,
    promptRecipe:
      '1920s Art Deco Gatsby glamour illustration with sharp geometric gold filigree, symmetrical sunburst lines, and luxury emerald/navy accents',
  },
  {
    id: 'paper-cut',
    label: 'Paper Cut / Layered Craft',
    shortLabel: 'Paper Cut',
    group: 'Trendy & Aesthetic',
    swatchColor: '#E2C6A6',
    featuredQuickPick: false,
    promptRecipe:
      'dimensional layered cardstock paper-cut craft illustration with crisp cut-paper edges and subtle tactile depth between paper layers',
  },

  // ---- Fun & Bold ----
  {
    id: 'comic-book',
    label: 'Comic Book / Pop Art',
    shortLabel: 'Comic Book',
    group: 'Fun & Bold',
    swatchColor: '#EF4444',
    featuredQuickPick: true,
    promptRecipe:
      'vibrant comic book pop art illustration with bold black ink outlines, punchy saturated colors, and subtle halftone dot shading',
  },
  {
    id: 'neon',
    label: 'Neon Glow',
    shortLabel: 'Neon Glow',
    group: 'Fun & Bold',
    swatchColor: '#22D3EE',
    featuredQuickPick: true,
    preferDarkBackdrop: true,
    promptRecipe:
      'vivid electric glowing neon sign tube illustration with radiant cyan, magenta, and warm gold light tubes and crisp luminous edges',
  },
  {
    id: 'clay-3d',
    label: '3D Clay / Plush Toy',
    shortLabel: '3D Clay',
    group: 'Fun & Bold',
    swatchColor: '#F9A8D4',
    featuredQuickPick: true,
    promptRecipe:
      'cute soft matte 3D sculpted polymer clay and plush toy illustration with rounded charming proportions and gentle soft studio lighting',
  },
  {
    id: 'kawaii',
    label: 'Kawaii / Cute Pastel',
    shortLabel: 'Kawaii',
    group: 'Fun & Bold',
    swatchColor: '#C4B5FD',
    featuredQuickPick: false,
    promptRecipe:
      'adorable kawaii cute pastel illustration with friendly rounded outlines, cheerful candy pastel fills, and playful storybook charm',
  },

  // ---- Festive & Modern ----
  {
    id: 'stained-glass',
    label: 'Stained Glass / Mosaic',
    shortLabel: 'Stained Glass',
    group: 'Festive & Modern',
    swatchColor: '#6366F1',
    featuredQuickPick: false,
    promptRecipe:
      'luminous Art Nouveau stained glass mosaic illustration with rich jewel-tone glass segments framed in crisp dark or gold leading',
  },
  {
    id: 'glitter',
    label: 'Glitter & Sparkle',
    shortLabel: 'Glitter',
    group: 'Festive & Modern',
    swatchColor: '#FDE047',
    featuredQuickPick: false,
    promptRecipe:
      'festive shimmering metallic glitter and sequin stardust illustration with sparkling multifaceted highlights and glamorous sheen',
  },
  {
    id: 'retro-70s',
    label: 'Retro 70s / Groovy',
    shortLabel: 'Retro 70s',
    group: 'Festive & Modern',
    swatchColor: '#EA580C',
    featuredQuickPick: false,
    promptRecipe:
      'playful retro 1970s groovy illustration in warm mustard yellow, coral orange, and vintage teal with bold rounded vintage curves',
  },
  {
    id: 'custom',
    label: 'Custom Style...',
    shortLabel: 'Custom...',
    group: 'Festive & Modern',
    swatchColor: '#94A3B8',
    featuredQuickPick: false,
    promptRecipe: '',
  },
];

export const QUICK_PICK_ART_STYLES: AssetArtStyleDef[] = ASSET_ART_STYLES.filter(
  (s) => s.featuredQuickPick
);

export function getArtStyleById(id?: string | null): AssetArtStyleDef {
  const normalized = normalizeArtStyleId(id);
  return (
    ASSET_ART_STYLES.find((s) => s.id === normalized) ?? ASSET_ART_STYLES[1] // watercolor default
  );
}

/**
 * Backward-compatible mapper for legacy AI Artist Pad style labels so saved
 * presets and existing calls never break.
 */
export function normalizeArtStyleId(raw?: string | null): AssetArtStyleId {
  if (!raw) return 'watercolor';
  const v = raw.trim();
  const direct = ASSET_ART_STYLES.find((s) => s.id === v);
  if (direct) return direct.id;

  const lower = v.toLowerCase();
  if (lower.includes('watercolor') || lower.includes('ink & wash')) return 'watercolor';
  if (lower.includes('gold') && !lower.includes('deco')) return 'gold-foil';
  if (lower.includes('engraving') || lower.includes('etching') || lower.includes('charcoal')) {
    return 'vintage-engraving';
  }
  if (lower.includes('gouache') || lower.includes('pastel')) return 'cottagecore';
  if (lower.includes('deco')) return 'art-deco';
  if (lower.includes('comic') || lower.includes('pop art')) return 'comic-book';
  if (lower.includes('3d') || lower.includes('clay')) return 'clay-3d';
  if (lower.includes('kawaii') || lower.includes('storybook')) return 'kawaii';
  if (lower.includes('stained glass')) return 'stained-glass';
  if (lower.includes('neon')) return 'neon';
  if (lower.includes('boho')) return 'boho';
  if (lower.includes('paper')) return 'paper-cut';
  if (lower.includes('glitter')) return 'glitter';
  if (lower.includes('retro') || lower.includes('70s')) return 'retro-70s';
  if (lower.includes('vector') || lower.includes('line')) return 'line-art';
  if (lower === 'custom') return 'custom';
  return 'watercolor';
}

/**
 * Builds clean visual style instructions tailored to `'element'` (borderless
 * isolated stationery element) vs `'sticker'` (expressive die-cut vinyl sticker
 * with crisp white contour border).
 */
export function buildAssetStylePrompt(
  styleId: AssetArtStyleId,
  customStyleText: string,
  mode: 'element' | 'sticker'
): {
  styleLabel: string;
  styleDirective: string;
  backdropDirective: string;
} {
  const def = getArtStyleById(styleId);
  const customClean = (customStyleText || '').trim();
  const isCustom = def.id === 'custom';

  const styleLabel = isCustom
    ? customClean || 'Custom Illustration'
    : def.label;

  const visualRecipe = isCustom
    ? customClean
      ? `${customClean} artistic illustration style`
      : 'refined hand-crafted editorial illustration style'
    : def.promptRecipe;

  const backdropDirective =
    def.preferDarkBackdrop && mode === 'element'
      ? 'Centered with generous margins on a 100% pure solid flat #000000 black background so the neon glow stays crisp and radiant.'
      : 'Centered with generous margins on a 100% pure solid flat #FFFFFF white background, crisp clean silhouette edges, zero cast shadow on the background.';

  if (mode === 'sticker') {
    return {
      styleLabel,
      styleDirective: `Rendered in ${visualRecipe}. Expressive die-cut vinyl invitation sticker illustration with a clean crisp white die-cut contour border around the subject. Strictly NO full-page scene, NO rectangular card frame, NO watermarks.`,
      backdropDirective,
    };
  }

  return {
    styleLabel,
    styleDirective: `Rendered in ${visualRecipe}. Borderless decorative invitation element, clean single isolated subject with zero text, zero words, zero rectangular frame or box, zero watermarks.`,
    backdropDirective,
  };
}

/**
 * Returns the prompt recipe used by the standalone AI Artist Pad
 * (Enhance Drawing / Generate Sketch / AI Stylize Text).
 */
export function buildArtistPadStylePrompt(
  styleId: string,
  customStyleText: string
): string {
  if (styleId === 'none') return '';
  if (styleId === 'custom') {
    return (customStyleText || '').trim();
  }
  const def = getArtStyleById(styleId);
  return `${def.label}: ${def.promptRecipe}`;
}
