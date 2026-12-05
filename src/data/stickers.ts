import type { StickerCategory } from '../types/evite';

export interface StickerDefinition {
  id: string;
  label: string;
  category: StickerCategory;
  viewBox: string;
  defaultWidth: number;
  /** Inline SVG inner markup using `currentColor` so solid colors & metallic SVG gradients apply cleanly */
  svgMarkup: string;
}

export const STICKER_CATEGORIES: StickerCategory[] = [
  'Dividers & Flourishes',
  'Wax Seals & Badges',
  'Weddings & Romance',
  'Holidays & Seasonal',
  'Birthdays & Party',
  'Baby & Boho',
];

export const STICKER_LIBRARY: StickerDefinition[] = [
  // =========================================================================
  // 1. DIVIDERS & FLOURISHES (6)
  // =========================================================================
  {
    id: 'div-filigree',
    label: 'Victorian Filigree',
    category: 'Dividers & Flourishes',
    viewBox: '0 0 240 44',
    defaultWidth: 185,
    svgMarkup: `
      <path d="M10 22 C38 22,48 8,74 12 C90 14,98 22,120 22 C142 22,150 14,166 12 C192 8,202 22,230 22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M44 24 C66 35,92 31,120 22 C148 31,174 35,196 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M96 15 C104 7,112 7,120 14 C128 7,136 7,144 15" fill="none" stroke="currentColor" stroke-width="1.2"/>
      <path d="M120 14 L125 22 L120 30 L115 22 Z" fill="currentColor"/>
      <circle cx="74" cy="18" r="2" fill="currentColor"/><circle cx="166" cy="18" r="2" fill="currentColor"/>
    `,
  },
  {
    id: 'div-deco-fan',
    label: 'Art Deco Fan Rule',
    category: 'Dividers & Flourishes',
    viewBox: '0 0 240 44',
    defaultWidth: 185,
    svgMarkup: `
      <line x1="8" y1="30" x2="88" y2="30" stroke="currentColor" stroke-width="1.5"/>
      <line x1="22" y1="34" x2="84" y2="34" stroke="currentColor" stroke-width="0.9" opacity="0.75"/>
      <line x1="152" y1="30" x2="232" y2="30" stroke="currentColor" stroke-width="1.5"/>
      <line x1="156" y1="34" x2="218" y2="34" stroke="currentColor" stroke-width="0.9" opacity="0.75"/>
      <path d="M92 32 A28 24 0 0 1 148 32" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <path d="M101 32 A19 16 0 0 1 139 32" fill="none" stroke="currentColor" stroke-width="1.2"/>
      <line x1="120" y1="32" x2="120" y2="8" stroke="currentColor" stroke-width="1.2"/>
      <line x1="120" y1="32" x2="105" y2="12" stroke="currentColor" stroke-width="1"/>
      <line x1="120" y1="32" x2="135" y2="12" stroke="currentColor" stroke-width="1"/>
      <circle cx="120" cy="32" r="3" fill="currentColor"/>
    `,
  },
  {
    id: 'div-celestial',
    label: 'Celestial Moon Line',
    category: 'Dividers & Flourishes',
    viewBox: '0 0 240 40',
    defaultWidth: 180,
    svgMarkup: `
      <line x1="10" y1="20" x2="82" y2="20" stroke="currentColor" stroke-width="1.2"/>
      <line x1="158" y1="20" x2="230" y2="20" stroke="currentColor" stroke-width="1.2"/>
      <path d="M124 8 A12 12 0 1 0 124 32 A9.5 9.5 0 1 1 124 8 Z" fill="currentColor"/>
      <path d="M95 12 L97 18 L103 20 L97 22 L95 28 L93 22 L87 20 L93 18 Z" fill="currentColor"/>
      <path d="M145 12 L147 18 L153 20 L147 22 L145 28 L143 22 L137 20 L143 18 Z" fill="currentColor"/>
      <circle cx="72" cy="20" r="2" fill="currentColor"/><circle cx="168" cy="20" r="2" fill="currentColor"/>
    `,
  },
  {
    id: 'div-botanical',
    label: 'Olive Branch Divider',
    category: 'Dividers & Flourishes',
    viewBox: '0 0 240 40',
    defaultWidth: 180,
    svgMarkup: `
      <path d="M14 22 Q120 12 226 22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="58" cy="14" rx="10" ry="4" transform="rotate(-22 58 14)" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <ellipse cx="86" cy="23" rx="10" ry="4" transform="rotate(18 86 23)" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <ellipse cx="108" cy="12" rx="9" ry="3.8" transform="rotate(-14 108 12)" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <ellipse cx="132" cy="12" rx="9" ry="3.8" transform="rotate(14 132 12)" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <ellipse cx="154" cy="23" rx="10" ry="4" transform="rotate(-18 154 23)" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <ellipse cx="182" cy="14" rx="10" ry="4" transform="rotate(22 182 14)" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <circle cx="120" cy="22" r="2.5" fill="currentColor"/>
    `,
  },
  {
    id: 'div-diamond',
    label: 'Diamond Starburst',
    category: 'Dividers & Flourishes',
    viewBox: '0 0 240 36',
    defaultWidth: 175,
    svgMarkup: `
      <line x1="10" y1="18" x2="94" y2="18" stroke="currentColor" stroke-width="1.4"/>
      <line x1="146" y1="18" x2="230" y2="18" stroke="currentColor" stroke-width="1.4"/>
      <polygon points="120,4 126,14 136,18 126,22 120,32 114,22 104,18 114,14" fill="currentColor"/>
      <polygon points="96,13 101,18 96,23 91,18" fill="none" stroke="currentColor" stroke-width="1.2"/>
      <polygon points="144,13 149,18 144,23 139,18" fill="none" stroke="currentColor" stroke-width="1.2"/>
    `,
  },
  {
    id: 'div-tapered',
    label: 'Tapered Double Line',
    category: 'Dividers & Flourishes',
    viewBox: '0 0 240 26',
    defaultWidth: 175,
    svgMarkup: `
      <path d="M12 10 Q120 7 228 10 Q120 13 12 10 Z" fill="currentColor"/>
      <line x1="38" y1="18" x2="202" y2="18" stroke="currentColor" stroke-width="0.9" opacity="0.75"/>
      <circle cx="120" cy="18" r="2.2" fill="currentColor"/>
    `,
  },

  // =========================================================================
  // 2. WAX SEALS & BADGES (6)
  // =========================================================================
  {
    id: 'seal-botanical',
    label: 'Botanical Wax Seal',
    category: 'Wax Seals & Badges',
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
      <circle cx="55" cy="31" r="3" fill="currentColor"/>
    `,
  },
  {
    id: 'badge-save-date',
    label: 'Save the Date Ribbon',
    category: 'Wax Seals & Badges',
    viewBox: '0 0 210 62',
    defaultWidth: 165,
    svgMarkup: `
      <path d="M18 14 H192 L182 31 L192 48 H18 L28 31 Z" fill="currentColor" opacity="0.12" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M26 20 H184 M26 42 H184" stroke="currentColor" stroke-width="0.8" opacity="0.6"/>
      <text x="105" y="35" text-anchor="middle" fill="currentColor" font-family="Montserrat, sans-serif" font-size="13" font-weight="700" letter-spacing="2.4">SAVE THE DATE</text>
    `,
  },
  {
    id: 'badge-invited',
    label: "You're Invited Crest",
    category: 'Wax Seals & Badges',
    viewBox: '0 0 200 74',
    defaultWidth: 160,
    svgMarkup: `
      <rect x="8" y="14" width="184" height="46" rx="23" fill="currentColor" opacity="0.1" stroke="currentColor" stroke-width="1.8"/>
      <rect x="14" y="20" width="172" height="34" rx="17" fill="none" stroke="currentColor" stroke-width="0.9" stroke-dasharray="3 3"/>
      <path d="M100 4 L103 10 L109 12 L103 14 L100 20 L97 14 L91 12 L97 10 Z" fill="currentColor"/>
      <text x="100" y="42" text-anchor="middle" fill="currentColor" font-family="Playfair Display, Georgia, serif" font-size="16" font-weight="600" letter-spacing="1.4">YOU'RE INVITED</text>
    `,
  },
  {
    id: 'badge-rsvp',
    label: 'RSVP Postage Stamp',
    category: 'Wax Seals & Badges',
    viewBox: '0 0 116 116',
    defaultWidth: 86,
    svgMarkup: `
      <rect x="10" y="10" width="96" height="96" rx="4" fill="currentColor" opacity="0.1" stroke="currentColor" stroke-width="2" stroke-dasharray="6 4"/>
      <rect x="18" y="18" width="80" height="80" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <text x="58" y="54" text-anchor="middle" fill="currentColor" font-family="Playfair Display, Georgia, serif" font-size="22" font-weight="700" letter-spacing="2">RSVP</text>
      <line x1="30" y1="64" x2="86" y2="64" stroke="currentColor" stroke-width="1"/>
      <text x="58" y="79" text-anchor="middle" fill="currentColor" font-family="Montserrat, sans-serif" font-size="8.5" font-weight="600" letter-spacing="2">KINDLY REPLY</text>
    `,
  },
  {
    id: 'seal-laurel',
    label: 'Monogram Laurel Wreath',
    category: 'Wax Seals & Badges',
    viewBox: '0 0 130 130',
    defaultWidth: 105,
    svgMarkup: `
      <path d="M52 106 C24 96,18 62,32 36 C40 22,52 16,60 15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M78 106 C106 96,112 62,98 36 C90 22,78 16,70 15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      <g fill="currentColor">
        <ellipse cx="26" cy="72" rx="8" ry="3.5" transform="rotate(-55 26 72)"/>
        <ellipse cx="26" cy="52" rx="8" ry="3.5" transform="rotate(-35 26 52)"/>
        <ellipse cx="36" cy="34" rx="8" ry="3.5" transform="rotate(-15 36 34)"/>
        <ellipse cx="104" cy="72" rx="8" ry="3.5" transform="rotate(55 104 72)"/>
        <ellipse cx="104" cy="52" rx="8" ry="3.5" transform="rotate(35 104 52)"/>
        <ellipse cx="94" cy="34" rx="8" ry="3.5" transform="rotate(15 94 34)"/>
        <circle cx="65" cy="108" r="3.2"/>
      </g>
      <circle cx="65" cy="62" r="24" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3"/>
    `,
  },
  {
    id: 'badge-vip',
    label: 'VIP Art-Deco Badge',
    category: 'Wax Seals & Badges',
    viewBox: '0 0 150 74',
    defaultWidth: 122,
    svgMarkup: `
      <polygon points="22,8 128,8 142,22 142,52 128,66 22,66 8,52 8,22" fill="currentColor" opacity="0.14" stroke="currentColor" stroke-width="1.8"/>
      <polygon points="26,14 124,14 135,25 135,49 124,60 26,60 15,49 15,25" fill="none" stroke="currentColor" stroke-width="1"/>
      <text x="75" y="44" text-anchor="middle" fill="currentColor" font-family="Cinzel, Georgia, serif" font-size="22" font-weight="700" letter-spacing="5">VIP</text>
    `,
  },

  // =========================================================================
  // 3. WEDDINGS & ROMANCE (5)
  // =========================================================================
  {
    id: 'wed-rings',
    label: 'Interlocking Rings',
    category: 'Weddings & Romance',
    viewBox: '0 0 120 76',
    defaultWidth: 94,
    svgMarkup: `
      <circle cx="44" cy="44" r="22" fill="none" stroke="currentColor" stroke-width="2.4"/>
      <circle cx="76" cy="44" r="22" fill="none" stroke="currentColor" stroke-width="2.4"/>
      <polygon points="44,12 52,20 44,26 36,20" fill="currentColor"/>
      <path d="M44 4 L45.5 9 M31 11 L35 15 M57 11 L53 15" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
    `,
  },
  {
    id: 'icon-champagne',
    label: 'Champagne Flutes',
    category: 'Weddings & Romance',
    viewBox: '0 0 96 96',
    defaultWidth: 74,
    svgMarkup: `
      <path d="M26 20 L38 50 C40 56 35 61 29 61 C23 61 19 56 21 50 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
      <line x1="30" y1="61" x2="23" y2="82" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="14" y1="82" x2="32" y2="82" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M70 20 L58 50 C56 56 61 61 67 61 C73 61 77 56 75 50 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
      <line x1="66" y1="61" x2="73" y2="82" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="64" y1="82" x2="82" y2="82" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M48 8 L50 15 L57 17 L50 19 L48 26 L46 19 L39 17 L46 15 Z" fill="currentColor"/>
      <circle cx="38" cy="14" r="1.8" fill="currentColor"/><circle cx="58" cy="14" r="1.8" fill="currentColor"/>
    `,
  },
  {
    id: 'wed-wildflower',
    label: 'Wildflower Sprig',
    category: 'Weddings & Romance',
    viewBox: '0 0 96 120',
    defaultWidth: 74,
    svgMarkup: `
      <path d="M48 112 Q44 68 50 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M47 80 Q28 70 22 52" fill="none" stroke="currentColor" stroke-width="1.4"/>
      <path d="M48 64 Q68 54 74 36" fill="none" stroke="currentColor" stroke-width="1.4"/>
      <circle cx="50" cy="20" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <circle cx="50" cy="20" r="3" fill="currentColor"/>
      <circle cx="20" cy="48" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <circle cx="76" cy="34" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <ellipse cx="36" cy="92" rx="9" ry="4" transform="rotate(-32 36 92)" fill="currentColor" opacity="0.75"/>
      <ellipse cx="60" cy="84" rx="9" ry="4" transform="rotate(30 60 84)" fill="currentColor" opacity="0.75"/>
    `,
  },
  {
    id: 'wed-doves',
    label: 'Ribbon Doves',
    category: 'Weddings & Romance',
    viewBox: '0 0 140 80',
    defaultWidth: 112,
    svgMarkup: `
      <path d="M18 46 C26 28,44 26,56 36 C48 22,58 14,68 22 C60 32,64 46,52 54 C38 60,24 56,18 46 Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M122 46 C114 28,96 26,84 36 C92 22,82 14,72 22 C80 32,76 46,88 54 C102 60,116 56,122 46 Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M62 24 Q70 36 78 24" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <path d="M40 62 Q70 74 100 62" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 3"/>
    `,
  },
  {
    id: 'frame-arch',
    label: 'Cathedral Arch Frame',
    category: 'Weddings & Romance',
    viewBox: '0 0 160 220',
    defaultWidth: 165,
    svgMarkup: `
      <path d="M12 208 V84 A68 68 0 0 1 148 84 V208 Z" fill="none" stroke="currentColor" stroke-width="2"/>
      <path d="M20 200 V84 A60 60 0 0 1 140 84 V200 Z" fill="none" stroke="currentColor" stroke-width="1"/>
      <path d="M80 10 L83 18 L91 20 L83 22 L80 30 L77 22 L69 20 L77 18 Z" fill="currentColor"/>
    `,
  },

  // =========================================================================
  // 4. HOLIDAYS & SEASONAL (5)
  // =========================================================================
  {
    id: 'hol-holly',
    label: 'Holly & Pine Sprig',
    category: 'Holidays & Seasonal',
    viewBox: '0 0 140 84',
    defaultWidth: 112,
    svgMarkup: `
      <path d="M16 44 Q70 36 124 44" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M34 40 C44 18,64 16,70 36 C56 44,44 46,34 40 Z" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <path d="M106 40 C96 18,76 16,70 36 C84 44,96 46,106 40 Z" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <path d="M44 46 C50 66,64 68,70 50 C58 46,50 44,44 46 Z" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <path d="M96 46 C90 66,76 68,70 50 C82 46,90 44,96 46 Z" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <circle cx="70" cy="42" r="4.5" fill="currentColor"/>
      <circle cx="62" cy="48" r="4" fill="currentColor"/>
      <circle cx="78" cy="48" r="4" fill="currentColor"/>
    `,
  },
  {
    id: 'hol-snowflake',
    label: 'Intricate Snowflake',
    category: 'Holidays & Seasonal',
    viewBox: '0 0 100 100',
    defaultWidth: 74,
    svgMarkup: `
      <g stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none">
        <line x1="50" y1="8" x2="50" y2="92"/>
        <line x1="14" y1="29" x2="86" y2="71"/>
        <line x1="86" y1="29" x2="14" y2="71"/>
        <path d="M42 18 L50 26 L58 18 M42 82 L50 74 L58 82"/>
        <path d="M22 25 L31 38 L18 42 M78 75 L69 62 L82 58"/>
        <path d="M78 25 L69 38 L82 42 M22 75 L31 62 L18 58"/>
        <polygon points="50,36 62,43 62,57 50,64 38,57 38,43" stroke-width="1.3"/>
      </g>
    `,
  },
  {
    id: 'hol-ornament',
    label: 'Vintage Ornament',
    category: 'Holidays & Seasonal',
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
  {
    id: 'hol-firework',
    label: 'Firework Burst',
    category: 'Holidays & Seasonal',
    viewBox: '0 0 110 110',
    defaultWidth: 82,
    svgMarkup: `
      <g stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
        <line x1="55" y1="55" x2="55" y2="12"/><line x1="55" y1="55" x2="55" y2="98"/>
        <line x1="55" y1="55" x2="12" y2="55"/><line x1="55" y1="55" x2="98" y2="55"/>
        <line x1="55" y1="55" x2="24" y2="24"/><line x1="55" y1="55" x2="86" y2="86"/>
        <line x1="55" y1="55" x2="86" y2="24"/><line x1="55" y1="55" x2="24" y2="86"/>
        <line x1="55" y1="55" x2="36" y2="18" stroke-dasharray="3 4"/><line x1="55" y1="55" x2="74" y2="92" stroke-dasharray="3 4"/>
        <line x1="55" y1="55" x2="92" y2="36" stroke-dasharray="3 4"/><line x1="55" y1="55" x2="18" y2="74" stroke-dasharray="3 4"/>
      </g>
      <circle cx="55" cy="10" r="2.5" fill="currentColor"/><circle cx="55" cy="100" r="2.5" fill="currentColor"/>
      <circle cx="10" cy="55" r="2.5" fill="currentColor"/><circle cx="100" cy="55" r="2.5" fill="currentColor"/>
    `,
  },
  {
    id: 'icon-sparkles',
    label: 'Twinkle Star Cluster',
    category: 'Holidays & Seasonal',
    viewBox: '0 0 96 96',
    defaultWidth: 68,
    svgMarkup: `
      <path d="M40 12 L45 34 L67 39 L45 44 L40 66 L35 44 L13 39 L35 34 Z" fill="currentColor"/>
      <path d="M72 52 L75 63 L86 66 L75 69 L72 80 L69 69 L58 66 L69 63 Z" fill="currentColor" opacity="0.88"/>
      <path d="M24 64 L26 71 L33 73 L26 75 L24 82 L22 75 L15 73 L22 71 Z" fill="currentColor" opacity="0.72"/>
      <circle cx="74" cy="24" r="3" fill="currentColor"/>
    `,
  },

  // =========================================================================
  // 5. BIRTHDAYS & PARTY (5)
  // =========================================================================
  {
    id: 'icon-cake',
    label: 'Birthday Cake',
    category: 'Birthdays & Party',
    viewBox: '0 0 96 96',
    defaultWidth: 72,
    svgMarkup: `
      <rect x="18" y="48" width="60" height="32" rx="5" fill="none" stroke="currentColor" stroke-width="2"/>
      <path d="M18 58 Q28 66 38 58 Q48 66 58 58 Q68 66 78 58" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <line x1="34" y1="30" x2="34" y2="48" stroke="currentColor" stroke-width="2"/>
      <line x1="48" y1="24" x2="48" y2="48" stroke="currentColor" stroke-width="2"/>
      <line x1="62" y1="30" x2="62" y2="48" stroke="currentColor" stroke-width="2"/>
      <path d="M34 20 C37 24,37 27,34 28 C31 27,31 24,34 20 Z" fill="currentColor"/>
      <path d="M48 14 C51 18,51 21,48 22 C45 21,45 18,48 14 Z" fill="currentColor"/>
      <path d="M62 20 C65 24,65 27,62 28 C59 27,59 24,62 20 Z" fill="currentColor"/>
    `,
  },
  {
    id: 'bday-balloons',
    label: 'Balloon Bouquet',
    category: 'Birthdays & Party',
    viewBox: '0 0 100 120',
    defaultWidth: 76,
    svgMarkup: `
      <ellipse cx="32" cy="40" rx="18" ry="24" fill="currentColor" opacity="0.14" stroke="currentColor" stroke-width="1.8"/>
      <ellipse cx="68" cy="44" rx="18" ry="24" fill="currentColor" opacity="0.14" stroke="currentColor" stroke-width="1.8"/>
      <ellipse cx="50" cy="30" rx="20" ry="26" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="2"/>
      <path d="M32 64 Q42 88 50 112 M68 68 Q58 90 50 112 M50 56 V112" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
    `,
  },
  {
    id: 'bday-confetti',
    label: 'Confetti Burst',
    category: 'Birthdays & Party',
    viewBox: '0 0 140 80',
    defaultWidth: 112,
    svgMarkup: `
      <circle cx="24" cy="24" r="4" fill="currentColor"/>
      <circle cx="114" cy="22" r="4.5" fill="currentColor"/>
      <circle cx="70" cy="14" r="3" fill="currentColor"/>
      <circle cx="46" cy="58" r="3.5" fill="currentColor"/>
      <circle cx="96" cy="60" r="3.5" fill="currentColor"/>
      <rect x="40" y="20" width="12" height="5" rx="2" transform="rotate(28 40 20)" fill="currentColor"/>
      <rect x="88" y="24" width="12" height="5" rx="2" transform="rotate(-32 88 24)" fill="currentColor"/>
      <path d="M18 52 Q26 42 34 52 Q42 62 50 52" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M90 48 Q98 38 106 48 Q114 58 122 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M70 30 L72.5 38 L80 40 L72.5 42 L70 50 L67.5 42 L60 40 L67.5 38 Z" fill="currentColor"/>
    `,
  },
  {
    id: 'bday-disco',
    label: 'Disco Ball',
    category: 'Birthdays & Party',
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
  {
    id: 'bday-bunting',
    label: 'Party Bunting',
    category: 'Birthdays & Party',
    viewBox: '0 0 220 64',
    defaultWidth: 175,
    svgMarkup: `
      <path d="M10 14 Q110 46 210 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <polygon points="24,18 48,25 32,46" fill="currentColor" opacity="0.25" stroke="currentColor" stroke-width="1.5"/>
      <polygon points="58,27 84,32 68,54" fill="currentColor" opacity="0.15" stroke="currentColor" stroke-width="1.5"/>
      <polygon points="96,33 124,33 110,58" fill="currentColor" opacity="0.28" stroke="currentColor" stroke-width="1.5"/>
      <polygon points="136,32 162,27 152,54" fill="currentColor" opacity="0.15" stroke="currentColor" stroke-width="1.5"/>
      <polygon points="172,25 196,18 188,46" fill="currentColor" opacity="0.25" stroke="currentColor" stroke-width="1.5"/>
    `,
  },

  // =========================================================================
  // 6. BABY & BOHO (5)
  // =========================================================================
  {
    id: 'baby-moon',
    label: 'Crescent Moon & Stars',
    category: 'Baby & Boho',
    viewBox: '0 0 100 100',
    defaultWidth: 74,
    svgMarkup: `
      <path d="M58 14 A34 34 0 1 0 84 70 A26 26 0 1 1 58 14 Z" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
      <path d="M68 24 L70.5 32 L78 34.5 L70.5 37 L68 45 L65.5 37 L58 34.5 L65.5 32 Z" fill="currentColor"/>
      <circle cx="80" cy="48" r="3" fill="currentColor"/>
      <circle cx="58" cy="48" r="2.2" fill="currentColor"/>
    `,
  },
  {
    id: 'baby-pampas',
    label: 'Pampas Grass Sprig',
    category: 'Baby & Boho',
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
    id: 'baby-pram',
    label: 'Vintage Pram',
    category: 'Baby & Boho',
    viewBox: '0 0 110 96',
    defaultWidth: 84,
    svgMarkup: `
      <path d="M22 44 H84 C84 62,70 72,54 72 C38 72,22 62,22 44 Z" fill="currentColor" opacity="0.14" stroke="currentColor" stroke-width="2"/>
      <path d="M52 44 V18 A28 26 0 0 1 82 44" fill="none" stroke="currentColor" stroke-width="2"/>
      <path d="M22 44 L14 34 H8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <circle cx="34" cy="80" r="9" fill="none" stroke="currentColor" stroke-width="2"/>
      <circle cx="72" cy="80" r="9" fill="none" stroke="currentColor" stroke-width="2"/>
      <circle cx="34" cy="80" r="2.2" fill="currentColor"/><circle cx="72" cy="80" r="2.2" fill="currentColor"/>
    `,
  },
  {
    id: 'baby-teddy',
    label: 'Teddy Bear Line-Art',
    category: 'Baby & Boho',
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
      <circle cx="30" cy="92" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <circle cx="70" cy="92" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/>
    `,
  },
  {
    id: 'baby-daisy',
    label: 'Daisy Chain',
    category: 'Baby & Boho',
    viewBox: '0 0 210 56',
    defaultWidth: 168,
    svgMarkup: `
      <path d="M14 34 Q60 18 105 32 Q150 46 196 28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <g transform="translate(52,24)">
        <circle cx="0" cy="-9" r="4.5" fill="none" stroke="currentColor" stroke-width="1.4"/>
        <circle cx="0" cy="9" r="4.5" fill="none" stroke="currentColor" stroke-width="1.4"/>
        <circle cx="-9" cy="0" r="4.5" fill="none" stroke="currentColor" stroke-width="1.4"/>
        <circle cx="9" cy="0" r="4.5" fill="none" stroke="currentColor" stroke-width="1.4"/>
        <circle cx="0" cy="0" r="4" fill="currentColor"/>
      </g>
      <g transform="translate(105,32)">
        <circle cx="0" cy="-10" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/>
        <circle cx="0" cy="10" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/>
        <circle cx="-10" cy="0" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/>
        <circle cx="10" cy="0" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/>
        <circle cx="0" cy="0" r="4.5" fill="currentColor"/>
      </g>
      <g transform="translate(158,34)">
        <circle cx="0" cy="-9" r="4.5" fill="none" stroke="currentColor" stroke-width="1.4"/>
        <circle cx="0" cy="9" r="4.5" fill="none" stroke="currentColor" stroke-width="1.4"/>
        <circle cx="-9" cy="0" r="4.5" fill="none" stroke="currentColor" stroke-width="1.4"/>
        <circle cx="9" cy="0" r="4.5" fill="none" stroke="currentColor" stroke-width="1.4"/>
        <circle cx="0" cy="0" r="4" fill="currentColor"/>
      </g>
    `,
  },
];

export function getStickerById(id: string): StickerDefinition | undefined {
  return STICKER_LIBRARY.find((s) => s.id === id);
}
