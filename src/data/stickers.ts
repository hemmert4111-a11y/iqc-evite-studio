import type {
  CustomItemKind,
  ElementArtStyle,
  ElementFinish,
  StickerCategory,
} from '../types/evite';

export function inferBuiltInItemKind(s: Pick<StickerDefinition, 'id' | 'label' | 'category' | 'editableText'>): CustomItemKind {
  const hay = `${s.id} ${s.label}`.toLowerCase();
  // Expressive party icons, speech bubbles, celebratory motifs, holiday icons -> 'sticker'
  if (
    s.editableText ||
    /bubble|daisy|lightning|confetti|champagne|cake|balloon|heart|rose|holly|pine|snow|pumpkin|starburst|cupid|cloud|moon|sun|butterfly|rainbow|cocktail|ring|gift|crown|tiara|disco/.test(
      hay
    )
  ) {
    return 'sticker';
  }
  // Dividers, corners, filigree, geometric accents, flourishes, crests, laurels -> 'element'
  if (
    s.category === 'Dividers' ||
    /divider|wave|zigzag|corner|bracket|flourish|arch|diamond|chevron|halftone|laurel|frame|crest|line|wreath/.test(
      hay
    )
  ) {
    return 'element';
  }
  return s.category === 'Badges & Stamps' ? 'element' : 'sticker';
}

export interface StickerDefinition {
  id: string;
  label: string;
  category: StickerCategory;
  artStyle: ElementArtStyle;
  viewBox: string;
  defaultWidth: number;
  editableText?: boolean;
  defaultLabel?: string;
  baseFontSize?: number;
  /** Comic Book elements keep bold #111827 ink outlines paired with user's selected fill color */
  preserveInkOutline?: boolean;
  svgMarkup: string;
}

export const ELEMENT_ART_STYLES: ElementArtStyle[] = [
  'Retro',
  'Vintage',
  'Comic Book',
  'Boho',
  'Art Deco',
  'Minimalist',
];

export const STICKER_CATEGORIES: StickerCategory[] = [
  'Dividers',
  'Badges & Stamps',
  'Holidays',
  'Weddings',
  'Birthdays',
  'Baby & Kids',
];

export const STICKER_LIBRARY: StickerDefinition[] = [
  // =========================================================================
  // COMIC BOOK / POP ART (Bold black-ink outlines + selectable fill color)
  // =========================================================================
  {
    id: 'comic-speech-bubble',
    label: 'Comic Speech Bubble',
    category: 'Badges & Stamps',
    artStyle: 'Comic Book',
    viewBox: '0 0 210 120',
    defaultWidth: 165,
    editableText: true,
    defaultLabel: 'PARTY!',
    baseFontSize: 24,
    preserveInkOutline: true,
    svgMarkup: `
      <path d="M26 16 H184 C194 16,200 22,200 32 V72 C200 82,194 88,184 88 H78 L42 110 L54 88 H26 C16 88,10 82,10 72 V32 C10 22,16 16,26 16 Z" fill="currentColor" stroke="#111827" stroke-width="5" stroke-linejoin="round"/>
      <path d="M22 28 H40" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" opacity="0.75"/>
      <text x="105" y="61" text-anchor="middle" fill="#111827" font-family="Oswald, sans-serif" font-size="{{FONT_SIZE}}" font-weight="700" letter-spacing="1.5">{{LABEL}}</text>
    `,
  },
  {
    id: 'comic-starburst',
    label: 'Comic Starburst',
    category: 'Badges & Stamps',
    artStyle: 'Comic Book',
    viewBox: '0 0 200 140',
    defaultWidth: 162,
    editableText: true,
    defaultLabel: 'BOOM!',
    baseFontSize: 24,
    preserveInkOutline: true,
    svgMarkup: `
      <polygon points="100,6 118,34 156,14 150,48 192,48 164,74 190,104 148,98 148,132 114,108 92,134 80,104 42,126 52,92 10,94 38,68 14,38 56,44 60,10 88,34" fill="currentColor" stroke="#111827" stroke-width="4.5" stroke-linejoin="round"/>
      <text x="100" y="79" text-anchor="middle" fill="#111827" font-family="Oswald, sans-serif" font-size="{{FONT_SIZE}}" font-weight="700" letter-spacing="1.6">{{LABEL}}</text>
    `,
  },
  {
    id: 'comic-halftone',
    label: 'Halftone Dot Accent',
    category: 'Birthdays',
    artStyle: 'Comic Book',
    viewBox: '0 0 110 110',
    defaultWidth: 82,
    preserveInkOutline: true,
    svgMarkup: `
      <circle cx="55" cy="55" r="46" fill="currentColor" opacity="0.22" stroke="#111827" stroke-width="3.5"/>
      <g fill="currentColor" stroke="#111827" stroke-width="1.2">
        <circle cx="35" cy="35" r="5.5"/><circle cx="55" cy="35" r="6.5"/><circle cx="75" cy="35" r="5.5"/>
        <circle cx="25" cy="55" r="5"/><circle cx="45" cy="55" r="7"/><circle cx="65" cy="55" r="7"/><circle cx="85" cy="55" r="5"/>
        <circle cx="35" cy="75" r="5.5"/><circle cx="55" cy="75" r="6.5"/><circle cx="75" cy="75" r="5.5"/>
      </g>
    `,
  },
  {
    id: 'comic-lightning',
    label: 'Comic Lightning Bolt',
    category: 'Birthdays',
    artStyle: 'Comic Book',
    viewBox: '0 0 90 120',
    defaultWidth: 66,
    preserveInkOutline: true,
    svgMarkup: `
      <polygon points="56,8 16,66 44,66 32,112 76,50 48,50" fill="currentColor" stroke="#111827" stroke-width="4.5" stroke-linejoin="round"/>
    `,
  },
  {
    id: 'comic-zigzag',
    label: 'Comic Zig-Zag Divider',
    category: 'Dividers',
    artStyle: 'Comic Book',
    viewBox: '0 0 240 36',
    defaultWidth: 185,
    preserveInkOutline: true,
    svgMarkup: `
      <polyline points="8,26 28,10 48,26 68,10 88,26 108,10 128,26 148,10 168,26 188,10 208,26 232,10" fill="none" stroke="#111827" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="8,26 28,10 48,26 68,10 88,26 108,10 128,26 148,10 168,26 188,10 208,26 232,10" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    `,
  },

  // =========================================================================
  // RETRO (50s-70s)
  // =========================================================================
  {
    id: 'retro-atomic-starburst',
    label: 'Atomic Starburst',
    category: 'Birthdays',
    artStyle: 'Retro',
    viewBox: '0 0 110 110',
    defaultWidth: 82,
    svgMarkup: `
      <path d="M55 6 L59 47 L104 55 L59 63 L55 104 L51 63 L6 55 L51 47 Z" fill="currentColor"/>
      <path d="M22 22 L53 51 L88 22 M22 88 L53 59 L88 88" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <circle cx="22" cy="22" r="3.5" fill="currentColor"/><circle cx="88" cy="22" r="3.5" fill="currentColor"/>
      <circle cx="22" cy="88" r="3.5" fill="currentColor"/><circle cx="88" cy="88" r="3.5" fill="currentColor"/>
    `,
  },
  {
    id: 'retro-groovy-daisy',
    label: 'Groovy 70s Daisy',
    category: 'Birthdays',
    artStyle: 'Retro',
    viewBox: '0 0 110 110',
    defaultWidth: 78,
    svgMarkup: `
      <g fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="2.2">
        <ellipse cx="55" cy="24" rx="12" ry="18"/>
        <ellipse cx="55" cy="86" rx="12" ry="18"/>
        <ellipse cx="24" cy="55" rx="18" ry="12"/>
        <ellipse cx="86" cy="55" rx="18" ry="12"/>
        <ellipse cx="33" cy="33" rx="12" ry="17" transform="rotate(-45 33 33)"/>
        <ellipse cx="77" cy="77" rx="12" ry="17" transform="rotate(-45 77 77)"/>
        <ellipse cx="77" cy="33" rx="12" ry="17" transform="rotate(45 77 33)"/>
        <ellipse cx="33" cy="77" rx="12" ry="17" transform="rotate(45 33 77)"/>
      </g>
      <circle cx="55" cy="55" r="14" fill="currentColor"/>
    `,
  },
  {
    id: 'retro-checker-wave',
    label: 'Checker Wave Divider',
    category: 'Dividers',
    artStyle: 'Retro',
    viewBox: '0 0 240 34',
    defaultWidth: 185,
    svgMarkup: `
      <path d="M8 17 Q38 4 68 17 T128 17 T188 17 T232 17" fill="none" stroke="currentColor" stroke-width="2.2"/>
      <rect x="24" y="11" width="12" height="12" fill="currentColor"/>
      <rect x="48" y="11" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <rect x="84" y="11" width="12" height="12" fill="currentColor"/>
      <rect x="114" y="11" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <rect x="144" y="11" width="12" height="12" fill="currentColor"/>
      <rect x="174" y="11" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <rect x="204" y="11" width="12" height="12" fill="currentColor"/>
    `,
  },
  {
    id: 'retro-good-times',
    label: 'Curved Retro Badge',
    category: 'Badges & Stamps',
    artStyle: 'Retro',
    viewBox: '0 0 220 96',
    defaultWidth: 175,
    editableText: true,
    defaultLabel: 'GOOD TIMES',
    baseFontSize: 20,
    svgMarkup: `
      <path d="M16 74 Q110 18 204 74 L192 88 Q110 42 28 88 Z" fill="currentColor" opacity="0.16" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
      <path id="retro-arc-{{UID}}" d="M26 74 Q110 28 194 74" fill="none"/>
      <text fill="currentColor" font-family="Abril Fatface, Georgia, serif" font-size="{{FONT_SIZE}}" letter-spacing="1.6">
        <textPath href="#retro-arc-{{UID}}" startOffset="50%" text-anchor="middle">{{LABEL}}</textPath>
      </text>
    `,
  },
  {
    id: 'bday-disco',
    label: 'Retro Disco Ball',
    category: 'Birthdays',
    artStyle: 'Retro',
    viewBox: '0 0 100 115',
    defaultWidth: 74,
    svgMarkup: `
      <line x1="50" y1="4" x2="50" y2="26" stroke="currentColor" stroke-width="1.6"/>
      <circle cx="50" cy="60" r="32" fill="none" stroke="currentColor" stroke-width="2"/>
      <ellipse cx="50" cy="60" rx="16" ry="32" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <line x1="50" y1="28" x2="50" y2="92" stroke="currentColor" stroke-width="1.2"/>
      <line x1="18" y1="60" x2="82" y2="60" stroke="currentColor" stroke-width="1.3"/>
      <path d="M22 44 H78 M22 76 H78" stroke="currentColor" stroke-width="1.2"/>
      <path d="M86 24 L88 30 L94 32 L88 34 L86 40 L84 34 L78 32 L84 30 Z" fill="currentColor"/>
      <path d="M14 82 L16 87 L21 89 L16 91 L14 96 L12 91 L7 89 L12 87 Z" fill="currentColor"/>
    `,
  },

  // =========================================================================
  // VINTAGE & VICTORIAN
  // =========================================================================
  {
    id: 'vintage-rose',
    label: 'Engraved Botanical Rose',
    category: 'Weddings',
    artStyle: 'Vintage',
    viewBox: '0 0 110 130',
    defaultWidth: 82,
    svgMarkup: `
      <path d="M55 120 Q52 88 55 58" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M55 96 C36 90,28 78,34 70 C44 74,52 82,55 96 Z" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <path d="M55 86 C74 80,82 68,76 60 C66 64,58 72,55 86 Z" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <circle cx="55" cy="38" r="22" fill="none" stroke="currentColor" stroke-width="1.7"/>
      <path d="M40 34 C46 22,64 22,70 34 C72 46,60 54,48 50 C40 46,40 36,48 32 C55 28,62 34,58 41 C54 46,48 42,52 37" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    `,
  },
  {
    id: 'div-filigree',
    label: 'Victorian Scroll Divider',
    category: 'Dividers',
    artStyle: 'Vintage',
    viewBox: '0 0 240 44',
    defaultWidth: 185,
    svgMarkup: `
      <path d="M10 22 C38 22,48 8,74 12 C90 14,98 22,120 22 C142 22,150 14,166 12 C192 8,202 22,230 22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M44 24 C66 35,92 31,120 22 C148 31,174 35,196 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M120 14 L125 22 L120 30 L115 22 Z" fill="currentColor"/>
      <circle cx="74" cy="18" r="2" fill="currentColor"/><circle cx="166" cy="18" r="2" fill="currentColor"/>
    `,
  },
  {
    id: 'seal-botanical',
    label: 'Embossed Wax Seal',
    category: 'Badges & Stamps',
    artStyle: 'Vintage',
    viewBox: '0 0 110 110',
    defaultWidth: 84,
    svgMarkup: `
      <path d="M55 8 C64 6,72 13,80 14 C89 15,94 23,97 32 C101 40,104 48,101 57 C103 66,97 74,94 82 C90 91,81 95,72 97 C64 101,55 103,46 99 C37 101,29 94,21 90 C13 85,11 76,9 67 C5 59,6 50,10 42 C9 33,16 25,22 19 C28 12,37 11,46 9 Z" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="2"/>
      <circle cx="55" cy="55" r="34" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <path d="M55 76 V34" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="46" cy="56" rx="8" ry="4" transform="rotate(-35 46 56)" fill="currentColor"/>
      <ellipse cx="64" cy="56" rx="8" ry="4" transform="rotate(35 64 56)" fill="currentColor"/>
      <ellipse cx="47" cy="44" rx="7" ry="3.5" transform="rotate(-32 47 44)" fill="currentColor"/>
      <ellipse cx="63" cy="44" rx="7" ry="3.5" transform="rotate(32 63 44)" fill="currentColor"/>
    `,
  },
  {
    id: 'badge-rsvp',
    label: 'Antique Postage Stamp',
    category: 'Badges & Stamps',
    artStyle: 'Vintage',
    viewBox: '0 0 130 116',
    defaultWidth: 96,
    editableText: true,
    defaultLabel: 'RSVP',
    baseFontSize: 22,
    svgMarkup: `
      <rect x="10" y="10" width="110" height="96" rx="4" fill="currentColor" opacity="0.1" stroke="currentColor" stroke-width="2" stroke-dasharray="6 4"/>
      <rect x="18" y="18" width="94" height="80" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <text x="65" y="56" text-anchor="middle" fill="currentColor" font-family="Playfair Display, Georgia, serif" font-size="{{FONT_SIZE}}" font-weight="700" letter-spacing="1.6">{{LABEL}}</text>
      <line x1="34" y1="66" x2="96" y2="66" stroke="currentColor" stroke-width="1"/>
      <text x="65" y="81" text-anchor="middle" fill="currentColor" font-family="Montserrat, sans-serif" font-size="8.5" font-weight="600" letter-spacing="2">KINDLY REPLY</text>
    `,
  },
  {
    id: 'badge-save-date',
    label: 'Vintage Ribbon Banner',
    category: 'Badges & Stamps',
    artStyle: 'Vintage',
    viewBox: '0 0 220 64',
    defaultWidth: 170,
    editableText: true,
    defaultLabel: 'SAVE THE DATE',
    baseFontSize: 13.5,
    svgMarkup: `
      <path d="M16 14 H204 L194 32 L204 50 H16 L26 32 Z" fill="currentColor" opacity="0.12" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M26 20 H194 M26 44 H194" stroke="currentColor" stroke-width="0.8" opacity="0.6"/>
      <text x="110" y="36" text-anchor="middle" fill="currentColor" font-family="Montserrat, sans-serif" font-size="{{FONT_SIZE}}" font-weight="700" letter-spacing="2">{{LABEL}}</text>
    `,
  },
  {
    id: 'badge-invited',
    label: "You're Invited Crest",
    category: 'Badges & Stamps',
    artStyle: 'Vintage',
    viewBox: '0 0 210 76',
    defaultWidth: 165,
    editableText: true,
    defaultLabel: "YOU'RE INVITED",
    baseFontSize: 15.5,
    svgMarkup: `
      <rect x="8" y="14" width="194" height="48" rx="24" fill="currentColor" opacity="0.1" stroke="currentColor" stroke-width="1.8"/>
      <rect x="14" y="20" width="182" height="36" rx="18" fill="none" stroke="currentColor" stroke-width="0.9" stroke-dasharray="3 3"/>
      <path d="M105 4 L108 10 L114 12 L108 14 L105 20 L102 14 L96 12 L102 10 Z" fill="currentColor"/>
      <text x="105" y="43" text-anchor="middle" fill="currentColor" font-family="Playfair Display, Georgia, serif" font-size="{{FONT_SIZE}}" font-weight="600" letter-spacing="1.2">{{LABEL}}</text>
    `,
  },
  {
    id: 'hol-holly',
    label: 'Holly & Pine Sprig',
    category: 'Holidays',
    artStyle: 'Vintage',
    viewBox: '0 0 140 84',
    defaultWidth: 112,
    svgMarkup: `
      <path d="M16 44 Q70 36 124 44" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M34 40 C44 18,64 16,70 36 C56 44,44 46,34 40 Z" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <path d="M106 40 C96 18,76 16,70 36 C84 44,96 46,106 40 Z" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <circle cx="70" cy="42" r="4.5" fill="currentColor"/><circle cx="62" cy="48" r="4" fill="currentColor"/><circle cx="78" cy="48" r="4" fill="currentColor"/>
    `,
  },
  {
    id: 'hol-ornament',
    label: 'Vintage Ornament',
    category: 'Holidays',
    artStyle: 'Vintage',
    viewBox: '0 0 90 120',
    defaultWidth: 68,
    svgMarkup: `
      <line x1="45" y1="4" x2="45" y2="24" stroke="currentColor" stroke-width="1.6"/>
      <rect x="37" y="24" width="16" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <circle cx="45" cy="70" r="34" fill="none" stroke="currentColor" stroke-width="2"/>
      <path d="M13 62 Q45 74 77 62 M13 78 Q45 90 77 78" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <path d="M45 50 L48 59 L57 62 L48 65 L45 74 L42 65 L33 62 L42 59 Z" fill="currentColor"/>
    `,
  },

  // =========================================================================
  // BOHO & ORGANIC
  // =========================================================================
  {
    id: 'boho-sun-arch',
    label: 'Boho Sun-Ray Arch',
    category: 'Weddings',
    artStyle: 'Boho',
    viewBox: '0 0 180 110',
    defaultWidth: 148,
    svgMarkup: `
      <line x1="16" y1="92" x2="164" y2="92" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M46 92 A44 44 0 0 1 134 92" fill="currentColor" opacity="0.16" stroke="currentColor" stroke-width="1.8"/>
      <path d="M62 92 A28 28 0 0 1 118 92" fill="none" stroke="currentColor" stroke-width="1.4"/>
      <g stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
        <line x1="90" y1="36" x2="90" y2="14"/>
        <line x1="64" y1="44" x2="52" y2="26"/>
        <line x1="116" y1="44" x2="128" y2="26"/>
        <line x1="44" y1="62" x2="26" y2="52"/>
        <line x1="136" y1="62" x2="154" y2="52"/>
      </g>
    `,
  },
  {
    id: 'baby-pampas',
    label: 'Pampas Grass Plume',
    category: 'Baby & Kids',
    artStyle: 'Boho',
    viewBox: '0 0 90 130',
    defaultWidth: 68,
    svgMarkup: `
      <path d="M45 124 Q42 82 48 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <g stroke="currentColor" stroke-width="1.3" stroke-linecap="round">
        <path d="M47 26 L30 16 M47 26 L64 16"/>
        <path d="M46 38 L24 28 M46 38 L68 28"/>
        <path d="M45 50 L20 42 M45 50 L70 42"/>
        <path d="M45 62 L24 56 M45 62 L66 56"/>
        <path d="M44 74 L28 70 M44 74 L60 70"/>
      </g>
    `,
  },
  {
    id: 'baby-moon',
    label: 'Moon & Hanging Stars',
    category: 'Baby & Kids',
    artStyle: 'Boho',
    viewBox: '0 0 110 120',
    defaultWidth: 82,
    svgMarkup: `
      <path d="M62 12 A34 34 0 1 0 88 68 A26 26 0 1 1 62 12 Z" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
      <line x1="68" y1="44" x2="68" y2="76" stroke="currentColor" stroke-width="1.1"/>
      <line x1="82" y1="62" x2="82" y2="96" stroke="currentColor" stroke-width="1.1"/>
      <path d="M68 74 L70.5 81 L77 83 L70.5 85 L68 92 L65.5 85 L59 83 L65.5 81 Z" fill="currentColor"/>
      <path d="M82 94 L84 100 L90 102 L84 104 L82 110 L80 104 L74 102 L80 100 Z" fill="currentColor"/>
    `,
  },
  {
    id: 'wed-wildflower',
    label: 'Wildflower Sprig',
    category: 'Weddings',
    artStyle: 'Boho',
    viewBox: '0 0 96 120',
    defaultWidth: 74,
    svgMarkup: `
      <path d="M48 112 Q44 68 50 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M47 80 Q28 70 22 52 M48 64 Q68 54 74 36" fill="none" stroke="currentColor" stroke-width="1.4"/>
      <circle cx="50" cy="20" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <circle cx="50" cy="20" r="3" fill="currentColor"/>
      <circle cx="20" cy="48" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <circle cx="76" cy="34" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <ellipse cx="36" cy="92" rx="9" ry="4" transform="rotate(-32 36 92)" fill="currentColor" opacity="0.75"/>
      <ellipse cx="60" cy="84" rx="9" ry="4" transform="rotate(30 60 84)" fill="currentColor" opacity="0.75"/>
    `,
  },
  {
    id: 'div-botanical',
    label: 'Olive Branch Divider',
    category: 'Dividers',
    artStyle: 'Boho',
    viewBox: '0 0 240 40',
    defaultWidth: 180,
    svgMarkup: `
      <path d="M14 22 Q120 12 226 22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="58" cy="14" rx="10" ry="4" transform="rotate(-22 58 14)" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <ellipse cx="86" cy="23" rx="10" ry="4" transform="rotate(18 86 23)" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <ellipse cx="154" cy="23" rx="10" ry="4" transform="rotate(-18 154 23)" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <ellipse cx="182" cy="14" rx="10" ry="4" transform="rotate(22 182 14)" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <circle cx="120" cy="22" r="2.5" fill="currentColor"/>
    `,
  },
  {
    id: 'baby-teddy',
    label: 'Teddy Bear Line-Art',
    category: 'Baby & Kids',
    artStyle: 'Boho',
    viewBox: '0 0 100 108',
    defaultWidth: 74,
    svgMarkup: `
      <circle cx="30" cy="24" r="10" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <circle cx="70" cy="24" r="10" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <circle cx="50" cy="40" r="22" fill="none" stroke="currentColor" stroke-width="2"/>
      <ellipse cx="50" cy="46" rx="9" ry="7" fill="none" stroke="currentColor" stroke-width="1.4"/>
      <circle cx="42" cy="36" r="2" fill="currentColor"/><circle cx="58" cy="36" r="2" fill="currentColor"/>
      <circle cx="50" cy="44" r="2.5" fill="currentColor"/>
      <ellipse cx="50" cy="78" rx="22" ry="20" fill="none" stroke="currentColor" stroke-width="2"/>
    `,
  },

  // =========================================================================
  // ART DECO
  // =========================================================================
  {
    id: 'div-deco-fan',
    label: 'Gatsby Fan Divider',
    category: 'Dividers',
    artStyle: 'Art Deco',
    viewBox: '0 0 240 44',
    defaultWidth: 185,
    svgMarkup: `
      <line x1="8" y1="30" x2="88" y2="30" stroke="currentColor" stroke-width="1.5"/>
      <line x1="152" y1="30" x2="232" y2="30" stroke="currentColor" stroke-width="1.5"/>
      <path d="M92 32 A28 24 0 0 1 148 32" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <path d="M101 32 A19 16 0 0 1 139 32" fill="none" stroke="currentColor" stroke-width="1.2"/>
      <line x1="120" y1="32" x2="120" y2="8" stroke="currentColor" stroke-width="1.2"/>
      <line x1="120" y1="32" x2="105" y2="12" stroke="currentColor" stroke-width="1"/>
      <line x1="120" y1="32" x2="135" y2="12" stroke="currentColor" stroke-width="1"/>
      <circle cx="120" cy="32" r="3" fill="currentColor"/>
    `,
  },
  {
    id: 'deco-corner-frame',
    label: 'Stepped Deco Frame',
    category: 'Weddings',
    artStyle: 'Art Deco',
    viewBox: '0 0 160 200',
    defaultWidth: 155,
    svgMarkup: `
      <path d="M24 10 H136 V24 H150 V176 H136 V190 H24 V176 H10 V24 H24 Z" fill="none" stroke="currentColor" stroke-width="2"/>
      <path d="M32 18 H128 V32 H142 V168 H128 V182 H32 V168 H18 V32 H32 Z" fill="none" stroke="currentColor" stroke-width="1" opacity="0.7"/>
    `,
  },
  {
    id: 'deco-coupe-glass',
    label: 'Vintage Coupe Glass',
    category: 'Birthdays',
    artStyle: 'Art Deco',
    viewBox: '0 0 96 120',
    defaultWidth: 68,
    svgMarkup: `
      <path d="M18 32 H78 C78 52,64 62,48 62 C32 62,18 52,18 32 Z" fill="currentColor" opacity="0.14" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
      <line x1="48" y1="62" x2="48" y2="104" stroke="currentColor" stroke-width="2"/>
      <line x1="28" y1="104" x2="68" y2="104" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="42" cy="20" r="2.8" fill="currentColor"/><circle cx="56" cy="14" r="3.4" fill="currentColor"/>
      <path d="M48 6 L50 12 L56 14 L50 16 L48 22 L46 16 L40 14 L46 12 Z" fill="currentColor" opacity="0.7"/>
    `,
  },
  {
    id: 'badge-vip',
    label: 'VIP Art-Deco Badge',
    category: 'Badges & Stamps',
    artStyle: 'Art Deco',
    viewBox: '0 0 160 76',
    defaultWidth: 128,
    editableText: true,
    defaultLabel: 'VIP',
    baseFontSize: 22,
    svgMarkup: `
      <polygon points="22,8 138,8 152,22 152,54 138,68 22,68 8,54 8,22" fill="currentColor" opacity="0.14" stroke="currentColor" stroke-width="1.8"/>
      <polygon points="26,14 134,14 145,25 145,51 134,62 26,62 15,51 15,25" fill="none" stroke="currentColor" stroke-width="1"/>
      <text x="80" y="45" text-anchor="middle" fill="currentColor" font-family="Cinzel, Georgia, serif" font-size="{{FONT_SIZE}}" font-weight="700" letter-spacing="4">{{LABEL}}</text>
    `,
  },

  // =========================================================================
  // MINIMALIST
  // =========================================================================
  {
    id: 'div-tapered',
    label: 'Tapered Double Line',
    category: 'Dividers',
    artStyle: 'Minimalist',
    viewBox: '0 0 240 26',
    defaultWidth: 175,
    svgMarkup: `
      <path d="M12 10 Q120 7 228 10 Q120 13 12 10 Z" fill="currentColor"/>
      <line x1="38" y1="18" x2="202" y2="18" stroke="currentColor" stroke-width="0.9" opacity="0.75"/>
      <circle cx="120" cy="18" r="2.2" fill="currentColor"/>
    `,
  },
  {
    id: 'div-diamond',
    label: 'Diamond Starburst',
    category: 'Dividers',
    artStyle: 'Minimalist',
    viewBox: '0 0 240 36',
    defaultWidth: 175,
    svgMarkup: `
      <line x1="10" y1="18" x2="94" y2="18" stroke="currentColor" stroke-width="1.4"/>
      <line x1="146" y1="18" x2="230" y2="18" stroke="currentColor" stroke-width="1.4"/>
      <polygon points="120,4 126,14 136,18 126,22 120,32 114,22 104,18 114,14" fill="currentColor"/>
    `,
  },
  {
    id: 'wed-rings',
    label: 'Interlocking Rings',
    category: 'Weddings',
    artStyle: 'Minimalist',
    viewBox: '0 0 120 76',
    defaultWidth: 94,
    svgMarkup: `
      <circle cx="44" cy="44" r="22" fill="none" stroke="currentColor" stroke-width="2.4"/>
      <circle cx="76" cy="44" r="22" fill="none" stroke="currentColor" stroke-width="2.4"/>
      <polygon points="44,12 52,20 44,26 36,20" fill="currentColor"/>
    `,
  },
  {
    id: 'hol-snowflake',
    label: 'Minimalist Snowflake',
    category: 'Holidays',
    artStyle: 'Minimalist',
    viewBox: '0 0 100 100',
    defaultWidth: 74,
    svgMarkup: `
      <g stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none">
        <line x1="50" y1="8" x2="50" y2="92"/>
        <line x1="14" y1="29" x2="86" y2="71"/>
        <line x1="86" y1="29" x2="14" y2="71"/>
        <polygon points="50,36 62,43 62,57 50,64 38,57 38,43" stroke-width="1.3"/>
      </g>
    `,
  },
  {
    id: 'icon-sparkles',
    label: 'Twinkle Star Cluster',
    category: 'Holidays',
    artStyle: 'Minimalist',
    viewBox: '0 0 96 96',
    defaultWidth: 68,
    svgMarkup: `
      <path d="M40 12 L45 34 L67 39 L45 44 L40 66 L35 44 L13 39 L35 34 Z" fill="currentColor"/>
      <path d="M72 52 L75 63 L86 66 L75 69 L72 80 L69 69 L58 66 L69 63 Z" fill="currentColor" opacity="0.88"/>
      <circle cx="74" cy="24" r="3" fill="currentColor"/>
    `,
  },
  {
    id: 'icon-cake',
    label: 'Birthday Cake',
    category: 'Birthdays',
    artStyle: 'Minimalist',
    viewBox: '0 0 96 96',
    defaultWidth: 72,
    svgMarkup: `
      <rect x="18" y="48" width="60" height="32" rx="5" fill="none" stroke="currentColor" stroke-width="2"/>
      <path d="M18 58 Q28 66 38 58 Q48 66 58 58 Q68 66 78 58" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <line x1="34" y1="30" x2="34" y2="48" stroke="currentColor" stroke-width="2"/>
      <line x1="48" y1="24" x2="48" y2="48" stroke="currentColor" stroke-width="2"/>
      <line x1="62" y1="30" x2="62" y2="48" stroke="currentColor" stroke-width="2"/>
      <circle cx="34" cy="23" r="2.5" fill="currentColor"/><circle cx="48" cy="17" r="2.5" fill="currentColor"/><circle cx="62" cy="23" r="2.5" fill="currentColor"/>
    `,
  },
];

export function getStickerById(id: string): StickerDefinition | undefined {
  return STICKER_LIBRARY.find((s) => s.id === id);
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Renders sticker SVG markup with live editable custom text (auto-fitted font size)
 * and metallic foil SVG gradients when a foil finish is active.
 */
export function renderStickerSvgMarkup(
  def: StickerDefinition,
  options?: {
    customText?: string;
    finish?: ElementFinish;
    uid?: string;
  }
): string {
  let markup = def.svgMarkup;
  const safeUid = (options?.uid || def.id).replace(/[^a-zA-Z0-9_-]/g, '');
  markup = markup.replace(/\{\{UID\}\}/g, safeUid);

  if (def.editableText) {
    const labelText = (options?.customText ?? def.defaultLabel ?? '').trim() || def.defaultLabel || '';
    const baseSize = def.baseFontSize ?? 18;
    const len = labelText.length;
    let fittedSize = baseSize;
    if (len > 15) {
      fittedSize = Math.max(9, Math.round(baseSize * 0.62));
    } else if (len > 11) {
      fittedSize = Math.max(10, Math.round(baseSize * 0.76));
    } else if (len > 7) {
      fittedSize = Math.max(11, Math.round(baseSize * 0.88));
    }
    markup = markup
      .replace(/\{\{LABEL\}\}/g, escapeXml(labelText))
      .replace(/\{\{FONT_SIZE\}\}/g, String(fittedSize));
  }

  const finish = options?.finish ?? 'solid';
  if (finish === 'gold-foil') {
    markup = markup.replace(/currentColor/g, 'url(#iqc-el-gold-foil)');
  } else if (finish === 'rose-gold-foil') {
    markup = markup.replace(/currentColor/g, 'url(#iqc-el-rose-gold-foil)');
  } else if (finish === 'silver-foil') {
    markup = markup.replace(/currentColor/g, 'url(#iqc-el-silver-foil)');
  }

  return markup;
}
