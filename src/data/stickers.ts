import type { StickerCategory } from '../types/evite';

export interface StickerDefinition {
  id: string;
  label: string;
  category: StickerCategory;
  viewBox: string;
  defaultWidth: number;
  /** SVG inner markup using `currentColor` so it inherits live color picker & exports cleanly */
  svgMarkup: string;
}

export const STICKER_CATEGORIES: StickerCategory[] = [
  'Dividers',
  'Badges & Stamps',
  'Frames',
  'Celebration Icons',
];

export const STICKER_LIBRARY: StickerDefinition[] = [
  // Dividers
  {
    id: 'div-diamond',
    label: 'Diamond Rule',
    category: 'Dividers',
    viewBox: '0 0 200 24',
    defaultWidth: 150,
    svgMarkup: `
      <line x1="8" y1="12" x2="84" y2="12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <polygon points="100,4 108,12 100,20 92,12" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <circle cx="100" cy="12" r="2.2" fill="currentColor"/>
      <line x1="116" y1="12" x2="192" y2="12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    `,
  },
  {
    id: 'div-filigree',
    label: 'Classic Flourish',
    category: 'Dividers',
    viewBox: '0 0 220 36',
    defaultWidth: 165,
    svgMarkup: `
      <path d="M12 18 C 44 18, 56 6, 82 12 C 94 15, 98 18, 110 18 C 122 18, 126 15, 138 12 C 164 6, 176 18, 208 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M56 22 C 74 28, 92 24, 110 18 C 128 24, 146 28, 164 22" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
      <circle cx="110" cy="18" r="2.8" fill="currentColor"/>
    `,
  },
  {
    id: 'div-stars',
    label: 'Starlight Line',
    category: 'Dividers',
    viewBox: '0 0 200 28',
    defaultWidth: 150,
    svgMarkup: `
      <line x1="10" y1="14" x2="72" y2="14" stroke="currentColor" stroke-width="1.2"/>
      <path d="M100 3 L102.5 11.5 L111 14 L102.5 16.5 L100 25 L97.5 16.5 L89 14 L97.5 11.5 Z" fill="currentColor"/>
      <circle cx="81" cy="14" r="1.8" fill="currentColor"/>
      <circle cx="119" cy="14" r="1.8" fill="currentColor"/>
      <line x1="128" y1="14" x2="190" y2="14" stroke="currentColor" stroke-width="1.2"/>
    `,
  },
  {
    id: 'div-botanical',
    label: 'Olive Sprig',
    category: 'Dividers',
    viewBox: '0 0 200 32',
    defaultWidth: 155,
    svgMarkup: `
      <path d="M16 18 Q100 10 184 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
      <ellipse cx="62" cy="11" rx="8" ry="3.5" transform="rotate(-22 62 11)" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <ellipse cx="86" cy="19" rx="8" ry="3.5" transform="rotate(18 86 19)" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <ellipse cx="114" cy="19" rx="8" ry="3.5" transform="rotate(-18 114 19)" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <ellipse cx="138" cy="11" rx="8" ry="3.5" transform="rotate(22 138 11)" fill="none" stroke="currentColor" stroke-width="1.3"/>
    `,
  },

  // Badges & Stamps
  {
    id: 'badge-invited',
    label: "You're Invited",
    category: 'Badges & Stamps',
    viewBox: '0 0 180 56',
    defaultWidth: 145,
    svgMarkup: `
      <rect x="4" y="6" width="172" height="44" rx="22" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <rect x="9" y="11" width="162" height="34" rx="17" fill="none" stroke="currentColor" stroke-width="0.9" stroke-dasharray="3 3"/>
      <text x="90" y="33" text-anchor="middle" fill="currentColor" font-family="Playfair Display, Georgia, serif" font-size="16" font-weight="600" letter-spacing="1.2">YOU'RE INVITED</text>
    `,
  },
  {
    id: 'badge-save-date',
    label: 'Save the Date',
    category: 'Badges & Stamps',
    viewBox: '0 0 180 56',
    defaultWidth: 145,
    svgMarkup: `
      <path d="M14 10 H166 L158 28 L166 46 H14 L22 28 Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
      <text x="90" y="33" text-anchor="middle" fill="currentColor" font-family="Montserrat, sans-serif" font-size="13" font-weight="600" letter-spacing="2.2">SAVE THE DATE</text>
    `,
  },
  {
    id: 'badge-rsvp',
    label: 'RSVP Seal',
    category: 'Badges & Stamps',
    viewBox: '0 0 96 96',
    defaultWidth: 78,
    svgMarkup: `
      <circle cx="48" cy="48" r="42" fill="none" stroke="currentColor" stroke-width="2"/>
      <circle cx="48" cy="48" r="35" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3"/>
      <text x="48" y="45" text-anchor="middle" fill="currentColor" font-family="Playfair Display, Georgia, serif" font-size="18" font-weight="700" letter-spacing="2">RSVP</text>
      <text x="48" y="61" text-anchor="middle" fill="currentColor" font-family="Montserrat, sans-serif" font-size="8" font-weight="600" letter-spacing="1.8">KINDLY REPLY</text>
    `,
  },
  {
    id: 'badge-celebrate',
    label: 'Celebrate Stamp',
    category: 'Badges & Stamps',
    viewBox: '0 0 140 60',
    defaultWidth: 120,
    svgMarkup: `
      <rect x="6" y="8" width="128" height="44" rx="6" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <line x1="18" y1="18" x2="122" y2="18" stroke="currentColor" stroke-width="0.9"/>
      <line x1="18" y1="42" x2="122" y2="42" stroke="currentColor" stroke-width="0.9"/>
      <text x="70" y="35" text-anchor="middle" fill="currentColor" font-family="Montserrat, sans-serif" font-size="13" font-weight="700" letter-spacing="2.6">CELEBRATE</text>
    `,
  },

  // Frames
  {
    id: 'frame-arch',
    label: 'Minimalist Arch',
    category: 'Frames',
    viewBox: '0 0 160 220',
    defaultWidth: 165,
    svgMarkup: `
      <path d="M12 208 V84 A68 68 0 0 1 148 84 V208 Z" fill="none" stroke="currentColor" stroke-width="2"/>
      <path d="M20 200 V84 A60 60 0 0 1 140 84 V200 Z" fill="none" stroke="currentColor" stroke-width="0.9"/>
    `,
  },
  {
    id: 'frame-crest',
    label: 'Oval Laurel',
    category: 'Frames',
    viewBox: '0 0 140 160',
    defaultWidth: 120,
    svgMarkup: `
      <ellipse cx="70" cy="80" rx="54" ry="66" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <ellipse cx="70" cy="80" rx="48" ry="60" fill="none" stroke="currentColor" stroke-width="0.9" stroke-dasharray="4 3"/>
      <circle cx="70" cy="14" r="3" fill="currentColor"/>
      <circle cx="70" cy="146" r="3" fill="currentColor"/>
    `,
  },
  {
    id: 'frame-deco',
    label: 'Art Deco Frame',
    category: 'Frames',
    viewBox: '0 0 160 200',
    defaultWidth: 155,
    svgMarkup: `
      <path d="M22 10 H138 L150 22 V178 L138 190 H22 L10 178 V22 Z" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <path d="M28 18 H132 L142 28 V172 L132 182 H28 L18 172 V28 Z" fill="none" stroke="currentColor" stroke-width="1"/>
    `,
  },

  // Celebration Icons
  {
    id: 'icon-champagne',
    label: 'Champagne Toast',
    category: 'Celebration Icons',
    viewBox: '0 0 80 80',
    defaultWidth: 64,
    svgMarkup: `
      <path d="M26 16 L34 42 C36 48 31 52 26 52 C21 52 17 48 19 42 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
      <line x1="27" y1="52" x2="22" y2="68" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="15" y1="68" x2="29" y2="68" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M54 16 L61 42 C63 48 59 52 54 52 C49 52 44 48 46 42 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
      <line x1="53" y1="52" x2="58" y2="68" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="51" y1="68" x2="65" y2="68" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M40 8 L41.5 13 L46 14.5 L41.5 16 L40 21 L38.5 16 L34 14.5 L38.5 13 Z" fill="currentColor"/>
    `,
  },
  {
    id: 'icon-sparkles',
    label: 'Sparkle Cluster',
    category: 'Celebration Icons',
    viewBox: '0 0 80 80',
    defaultWidth: 58,
    svgMarkup: `
      <path d="M36 12 L40 30 L58 34 L40 38 L36 56 L32 38 L14 34 L32 30 Z" fill="currentColor"/>
      <path d="M60 44 L62 52 L70 54 L62 56 L60 64 L58 56 L50 54 L58 52 Z" fill="currentColor" opacity="0.85"/>
      <path d="M20 52 L21.5 57 L26.5 58.5 L21.5 60 L20 65 L18.5 60 L13.5 58.5 L18.5 57 Z" fill="currentColor" opacity="0.7"/>
    `,
  },
  {
    id: 'icon-quill',
    label: 'Quill Feather',
    category: 'Celebration Icons',
    viewBox: '0 0 80 80',
    defaultWidth: 60,
    svgMarkup: `
      <path d="M64 14 C46 16 28 32 18 62 C36 58 56 44 64 14 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M14 68 L62 16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M34 46 L46 44 M42 36 L54 34 M49 27 L58 26" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
    `,
  },
  {
    id: 'icon-heart-seal',
    label: 'Heart Seal',
    category: 'Celebration Icons',
    viewBox: '0 0 80 80',
    defaultWidth: 58,
    svgMarkup: `
      <circle cx="40" cy="40" r="30" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <path d="M40 54 C40 54 24 44 24 33 C24 27.5 28.5 24 33.5 24 C36.8 24 39.2 25.8 40 28 C40.8 25.8 43.2 24 46.5 24 C51.5 24 56 27.5 56 33 C56 44 40 54 40 54 Z" fill="currentColor"/>
    `,
  },
  {
    id: 'icon-cake',
    label: 'Birthday Cake',
    category: 'Celebration Icons',
    viewBox: '0 0 80 80',
    defaultWidth: 60,
    svgMarkup: `
      <rect x="16" y="42" width="48" height="24" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <path d="M16 50 Q24 56 32 50 Q40 56 48 50 Q56 56 64 50" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <line x1="30" y1="28" x2="30" y2="42" stroke="currentColor" stroke-width="1.8"/>
      <line x1="40" y1="24" x2="40" y2="42" stroke="currentColor" stroke-width="1.8"/>
      <line x1="50" y1="28" x2="50" y2="42" stroke="currentColor" stroke-width="1.8"/>
      <circle cx="30" cy="23" r="2.2" fill="currentColor"/>
      <circle cx="40" cy="19" r="2.2" fill="currentColor"/>
      <circle cx="50" cy="23" r="2.2" fill="currentColor"/>
    `,
  },
];

export function getStickerById(id: string): StickerDefinition | undefined {
  return STICKER_LIBRARY.find((s) => s.id === id);
}
