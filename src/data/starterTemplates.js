/**
 * Complete built-in starter catalog: 36 high-resolution self-contained SVG invite
 * backgrounds (6 per category across all 6 categories).
 *
 * Uses inline SVG data URIs (zero external URLs) so templates load instantaneously,
 * scale crisply across 5:7 Invite and 9:16 Story ratios, and never trigger CORS
 * tainting during 3x High-Res PNG export.
 */

function makeSvgUri(innerMarkup, bg = '#FBF7F0') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1400" preserveAspectRatio="xMidYMid slice"><rect width="1000" height="1400" fill="${bg}"/>${innerMarkup}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// Reusable crisp vector corner motif helpers
const HOLLY_CORNER = `
  <g stroke-linecap="round" stroke-linejoin="round">
    <path d="M20 20 Q95 50 170 42" fill="none" stroke="#2D5A3C" stroke-width="5"/>
    <path d="M20 20 Q50 105 42 185" fill="none" stroke="#2D5A3C" stroke-width="5"/>
    <path d="M55 34 C82 14,112 22,126 42 C104 54,78 52,55 34 Z" fill="#2F6240"/>
    <path d="M112 42 C142 20,174 28,192 48 C168 62,138 60,112 42 Z" fill="#3B744E"/>
    <path d="M36 70 C16 96,24 128,44 146 C56 122,54 94,36 70 Z" fill="#2F6240"/>
    <path d="M44 132 C24 162,32 194,52 212 C66 186,62 158,44 132 Z" fill="#3B744E"/>
    <circle cx="52" cy="52" r="9" fill="#9E2A2B"/>
    <circle cx="69" cy="60" r="8" fill="#B53334"/>
    <circle cx="56" cy="70" r="8" fill="#8C2324"/>
    <circle cx="144" cy="48" r="6" fill="#9E2A2B"/>
    <circle cx="50" cy="162" r="6" fill="#9E2A2B"/>
  </g>
`;

const EUCALYPTUS_SPRIG = `
  <g fill="#6E8F78" stroke="#4D6E57" stroke-width="2.5">
    <path d="M20 20 Q110 85 215 110" fill="none" stroke-width="3.5"/>
    <ellipse cx="72" cy="44" rx="22" ry="13" transform="rotate(-24 72 44)"/>
    <ellipse cx="122" cy="68" rx="24" ry="14" transform="rotate(-18 122 68)"/>
    <ellipse cx="174" cy="92" rx="22" ry="13" transform="rotate(-12 174 92)"/>
    <ellipse cx="66" cy="84" rx="22" ry="13" transform="rotate(34 66 84)"/>
    <ellipse cx="118" cy="108" rx="23" ry="13" transform="rotate(28 118 108)"/>
    <ellipse cx="168" cy="126" rx="20" ry="12" transform="rotate(22 168 126)"/>
  </g>
`;

const GOLD_DECO_CORNER = `
  <g fill="none" stroke="#D4AF37" stroke-width="2.5">
    <path d="M48 168 V48 H168"/>
    <path d="M64 148 V64 H148" opacity="0.7"/>
    <path d="M48 96 L96 48" opacity="0.75"/>
    <circle cx="48" cy="48" r="5" fill="#D4AF37"/>
  </g>
`;

export const STARTER_TEMPLATES = [
  // =========================================================================
  // 1. HOLIDAYS (6)
  // =========================================================================
  {
    id: 'holiday-vintage-holly-gold',
    name: 'Vintage Holly & Gold Frame',
    category: 'Holidays',
    headlineFont: 'serif',
    bodyFont: 'lora',
    defaultFontStyle: 'serif',
    headlineColor: '#1F3A2E',
    bodyColor: '#2C473B',
    accentColor: '#C8A23A',
    defaultTextColor: '#1F3A2E',
    defaultEffect: 'none',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <radialGradient id="vhg" cx="50%" cy="45%" r="70%">
          <stop offset="0%" stop-color="#FDF8EC"/>
          <stop offset="100%" stop-color="#EFE3C8"/>
        </radialGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#vhg)"/>
      <rect x="48" y="48" width="904" height="1304" rx="18" fill="none" stroke="#C8A23A" stroke-width="3"/>
      <rect x="64" y="64" width="872" height="1272" rx="12" fill="none" stroke="#C8A23A" stroke-width="1.2" opacity="0.7"/>
      <g transform="translate(36,36)">${HOLLY_CORNER}</g>
      <g transform="translate(964,36) scale(-1,1)">${HOLLY_CORNER}</g>
      <g transform="translate(36,1364) scale(1,-1)">${HOLLY_CORNER}</g>
      <g transform="translate(964,1364) scale(-1,-1)">${HOLLY_CORNER}</g>
      `,
      '#F8F1E1'
    ),
  },
  {
    id: 'holiday-midnight-winter-starlight',
    name: 'Midnight Winter Starlight',
    category: 'Holidays',
    headlineFont: 'cinzel',
    bodyFont: 'montserrat',
    defaultFontStyle: 'cinzel',
    headlineColor: '#F3E5AB',
    bodyColor: '#E7E2D3',
    accentColor: '#D4AF37',
    defaultTextColor: '#F3E5AB',
    defaultEffect: 'glow',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <linearGradient id="mws" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#091326"/>
          <stop offset="55%" stop-color="#112240"/>
          <stop offset="100%" stop-color="#0A1529"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#mws)"/>
      <rect x="46" y="46" width="908" height="1308" fill="none" stroke="#C7D2E0" stroke-width="2" opacity="0.65"/>
      <rect x="60" y="60" width="880" height="1280" fill="none" stroke="#C7D2E0" stroke-width="1" opacity="0.35"/>
      <g fill="#E5C567">
        <circle cx="130" cy="140" r="3"/><circle cx="210" cy="95" r="2"/><circle cx="840" cy="120" r="3.5"/>
        <circle cx="890" cy="210" r="2"/><circle cx="150" cy="260" r="2.2"/><circle cx="780" cy="190" r="2.5"/>
        <circle cx="120" cy="1180" r="3"/><circle cx="860" cy="1250" r="3.5"/><circle cx="230" cy="1290" r="2"/>
        <circle cx="760" cy="1210" r="2.2"/><circle cx="900" cy="1120" r="2.5"/><circle cx="500" cy="118" r="2.5"/>
        <path d="M180 180 L185 198 L203 203 L185 208 L180 226 L175 208 L157 203 L175 198 Z" opacity="0.9"/>
        <path d="M835 240 L839 254 L853 258 L839 262 L835 276 L831 262 L817 258 L831 254 Z" opacity="0.85"/>
        <path d="M500 1248 L505 1266 L523 1271 L505 1276 L500 1294 L495 1276 L477 1271 L495 1266 Z" opacity="0.85"/>
      </g>
      `,
      '#0B172B'
    ),
  },
  {
    id: 'holiday-crimson-velvet-foil',
    name: 'Crimson Velvet & Foil',
    category: 'Holidays',
    headlineFont: 'script',
    bodyFont: 'cormorant',
    defaultFontStyle: 'script',
    headlineColor: '#F6E27F',
    bodyColor: '#F9EBD0',
    accentColor: '#D4AF37',
    defaultTextColor: '#F6E27F',
    defaultEffect: 'gold',
    defaultLayout: 'arched-header',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <radialGradient id="cvf" cx="50%" cy="40%" r="72%">
          <stop offset="0%" stop-color="#7A1F2C"/>
          <stop offset="65%" stop-color="#53121C"/>
          <stop offset="100%" stop-color="#350A11"/>
        </radialGradient>
        <linearGradient id="cvfgold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#F7E29C"/>
          <stop offset="50%" stop-color="#C8A23A"/>
          <stop offset="100%" stop-color="#F2D47E"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#cvf)"/>
      <path d="M90 1310 V470 A410 380 0 0 1 910 470 V1310 Z" fill="none" stroke="url(#cvfgold)" stroke-width="4"/>
      <path d="M112 1288 V475 A388 358 0 0 1 888 475 V1288 Z" fill="none" stroke="url(#cvfgold)" stroke-width="1.6" opacity="0.75"/>
      <circle cx="500" cy="128" r="7" fill="#E5C567"/>
      `,
      '#53121C'
    ),
  },
  {
    id: 'holiday-snowy-evergreen-forest',
    name: 'Snowy Evergreen Forest',
    category: 'Holidays',
    headlineFont: 'cormorant',
    bodyFont: 'sans',
    defaultFontStyle: 'cormorant',
    headlineColor: '#1B3B2B',
    bodyColor: '#2B4A3B',
    accentColor: '#4F7562',
    defaultTextColor: '#1B3B2B',
    defaultEffect: 'none',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <linearGradient id="sef" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#E4ECE8"/>
          <stop offset="55%" stop-color="#F4F7F5"/>
          <stop offset="100%" stop-color="#DCE7E0"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#sef)"/>
      <g fill="#FFFFFF" opacity="0.8">
        <circle cx="140" cy="160" r="6"/><circle cx="310" cy="110" r="4"/><circle cx="690" cy="130" r="5"/>
        <circle cx="860" cy="210" r="7"/><circle cx="210" cy="290" r="4"/><circle cx="790" cy="310" r="5"/>
      </g>
      <g fill="#3E6151" opacity="0.28">
        <polygon points="110,1400 185,1120 260,1400"/>
        <polygon points="210,1400 300,1170 390,1400"/>
        <polygon points="620,1400 715,1150 810,1400"/>
        <polygon points="750,1400 845,1100 940,1400"/>
      </g>
      <g fill="#2A4B3C" opacity="0.45">
        <polygon points="30,1400 120,1180 210,1400"/>
        <polygon points="790,1400 895,1165 1000,1400"/>
      </g>
      <rect x="44" y="44" width="912" height="1312" rx="14" fill="none" stroke="#7A9A89" stroke-width="1.5" opacity="0.5"/>
      `,
      '#EEF3F0'
    ),
  },
  {
    id: 'holiday-champagne-new-year-gala',
    name: 'Champagne New Year Gala',
    category: 'Holidays',
    headlineFont: 'poiret-one',
    bodyFont: 'josefin-sans',
    defaultFontStyle: 'poiret-one',
    headlineColor: '#F5D061',
    bodyColor: '#F4ECD8',
    accentColor: '#D4AF37',
    defaultTextColor: '#F5D061',
    defaultEffect: 'gold',
    defaultLayout: 'editorial-split',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <linearGradient id="cnyg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#141416"/>
          <stop offset="50%" stop-color="#1E1D21"/>
          <stop offset="100%" stop-color="#0E0E10"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#cnyg)"/>
      <g>${GOLD_DECO_CORNER}</g>
      <g transform="translate(1000,0) scale(-1,1)">${GOLD_DECO_CORNER}</g>
      <g transform="translate(0,1400) scale(1,-1)">${GOLD_DECO_CORNER}</g>
      <g transform="translate(1000,1400) scale(-1,-1)">${GOLD_DECO_CORNER}</g>
      <g fill="#E5C158" opacity="0.85">
        <circle cx="190" cy="110" r="6"/><circle cx="240" cy="175" r="4"/><circle cx="310" cy="95" r="5"/>
        <circle cx="420" cy="145" r="3"/><circle cx="580" cy="120" r="5"/><circle cx="690" cy="165" r="6"/>
        <circle cx="770" cy="105" r="4"/><circle cx="830" cy="190" r="5"/><circle cx="160" cy="240" r="3.5"/>
        <rect x="265" y="130" width="14" height="6" rx="2" transform="rotate(32 265 130)"/>
        <rect x="715" y="128" width="14" height="6" rx="2" transform="rotate(-28 715 128)"/>
        <rect x="490" y="96" width="16" height="6" rx="2" transform="rotate(14 490 96)"/>
        <circle cx="220" cy="1260" r="5"/><circle cx="790" cy="1245" r="6"/><circle cx="500" cy="1295" r="4"/>
      </g>
      `,
      '#161618'
    ),
  },
  {
    id: 'holiday-cozy-gingerbread-plaid',
    name: 'Cozy Gingerbread & Plaid',
    category: 'Holidays',
    headlineFont: 'libre-baskerville',
    bodyFont: 'dm-sans',
    defaultFontStyle: 'libre-baskerville',
    headlineColor: '#3E2723',
    bodyColor: '#543933',
    accentColor: '#9E6B43',
    defaultTextColor: '#3E2723',
    defaultEffect: 'letterpress',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <pattern id="tartan" width="120" height="120" patternUnits="userSpaceOnUse">
          <rect width="120" height="120" fill="#7D2E2E"/>
          <rect x="0" y="0" width="34" height="120" fill="#2A4D3B" opacity="0.65"/>
          <rect x="0" y="0" width="120" height="34" fill="#2A4D3B" opacity="0.65"/>
          <rect x="54" y="0" width="6" height="120" fill="#D8B36A" opacity="0.75"/>
          <rect x="0" y="54" width="120" height="6" fill="#D8B36A" opacity="0.75"/>
          <rect x="86" y="0" width="14" height="120" fill="#4B1D1D" opacity="0.45"/>
          <rect x="0" y="86" width="120" height="14" fill="#4B1D1D" opacity="0.45"/>
        </pattern>
      </defs>
      <rect width="1000" height="1400" fill="url(#tartan)"/>
      <rect x="72" y="72" width="856" height="1256" rx="20" fill="#F8F1E3"/>
      <rect x="92" y="92" width="816" height="1216" rx="14" fill="none" stroke="#C59D5F" stroke-width="2"/>
      `,
      '#F8F1E3'
    ),
  },

  // =========================================================================
  // 2. WEDDINGS & BRIDAL (6)
  // =========================================================================
  {
    id: 'wedding-sunlit-cathedral-arch',
    name: 'Sunlit Cathedral Arch',
    category: 'Weddings & Bridal',
    headlineFont: 'cormorant',
    bodyFont: 'montserrat',
    defaultFontStyle: 'cormorant',
    headlineColor: '#3B312B',
    bodyColor: '#52453D',
    accentColor: '#C68663',
    defaultTextColor: '#3B312B',
    defaultEffect: 'none',
    defaultLayout: 'arched-header',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <linearGradient id="sca" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#F6EBDC"/>
          <stop offset="100%" stop-color="#E7D4BC"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#sca)"/>
      <path d="M115 1310 V490 A385 370 0 0 1 885 490 V1310 Z" fill="#FBF7F0"/>
      <path d="M115 1310 V490 A385 370 0 0 1 885 490 V1310 Z" fill="none" stroke="#C68663" stroke-width="4" opacity="0.7"/>
      <path d="M138 1288 V495 A362 346 0 0 1 862 495 V1288 Z" fill="none" stroke="#C8A23A" stroke-width="1.5" opacity="0.8"/>
      `,
      '#F3E6D4'
    ),
  },
  {
    id: 'wedding-botanical-eucalyptus-wreath',
    name: 'Botanical Eucalyptus Wreath',
    category: 'Weddings & Bridal',
    headlineFont: 'alex-brush',
    bodyFont: 'lora',
    defaultFontStyle: 'alex-brush',
    headlineColor: '#2D3B32',
    bodyColor: '#3F5045',
    accentColor: '#C8A23A',
    defaultTextColor: '#2D3B32',
    defaultEffect: 'none',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <rect width="1000" height="1400" fill="#FCFBF8"/>
      <polygon points="500,82 908,330 908,1070 500,1318 92,1070 92,330" fill="none" stroke="#C8A23A" stroke-width="2.5" opacity="0.8"/>
      <polygon points="500,104 888,342 888,1058 500,1296 112,1058 112,342" fill="none" stroke="#C8A23A" stroke-width="1.2" opacity="0.5"/>
      <g transform="translate(80,190) rotate(-18)">${EUCALYPTUS_SPRIG}</g>
      <g transform="translate(920,190) scale(-1,1) rotate(-18)">${EUCALYPTUS_SPRIG}</g>
      <g transform="translate(80,1210) scale(1,-1) rotate(-18)">${EUCALYPTUS_SPRIG}</g>
      <g transform="translate(920,1210) scale(-1,-1) rotate(-18)">${EUCALYPTUS_SPRIG}</g>
      `,
      '#FCFBF8'
    ),
  },
  {
    id: 'wedding-black-tie-editorial',
    name: 'Black-Tie Editorial',
    category: 'Weddings & Bridal',
    headlineFont: 'cinzel',
    bodyFont: 'raleway',
    defaultFontStyle: 'cinzel',
    headlineColor: '#111827',
    bodyColor: '#374151',
    accentColor: '#111827',
    defaultTextColor: '#111827',
    defaultEffect: 'none',
    defaultLayout: 'editorial-split',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <rect width="1000" height="1400" fill="#F8F7F4"/>
      <rect x="46" y="46" width="908" height="1308" fill="none" stroke="#141414" stroke-width="4.5"/>
      <rect x="64" y="64" width="872" height="1272" fill="none" stroke="#141414" stroke-width="1.5"/>
      <line x1="420" y1="126" x2="580" y2="126" stroke="#141414" stroke-width="1.5"/>
      <line x1="420" y1="1274" x2="580" y2="1274" stroke="#141414" stroke-width="1.5"/>
      `,
      '#F8F7F4'
    ),
  },
  {
    id: 'wedding-blush-watercolor-wash',
    name: 'Blush Watercolor Wash',
    category: 'Weddings & Bridal',
    headlineFont: 'parisienne',
    bodyFont: 'cormorant',
    defaultFontStyle: 'parisienne',
    headlineColor: '#4A2C35',
    bodyColor: '#5E3D47',
    accentColor: '#C98A7E',
    defaultTextColor: '#4A2C35',
    defaultEffect: 'rose-gold',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <radialGradient id="bww1" cx="20%" cy="18%" r="55%">
          <stop offset="0%" stop-color="#E7B7BE" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="#FDF7F5" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="bww2" cx="85%" cy="84%" r="58%">
          <stop offset="0%" stop-color="#DF9FA9" stop-opacity="0.65"/>
          <stop offset="100%" stop-color="#FDF7F5" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1000" height="1400" fill="#FDF7F5"/>
      <rect width="1000" height="1400" fill="url(#bww1)"/>
      <rect width="1000" height="1400" fill="url(#bww2)"/>
      <rect x="56" y="56" width="888" height="1288" rx="16" fill="none" stroke="#C98A7E" stroke-width="2.5"/>
      <rect x="70" y="70" width="860" height="1260" rx="12" fill="none" stroke="#C98A7E" stroke-width="1" opacity="0.6"/>
      `,
      '#FDF7F5'
    ),
  },
  {
    id: 'wedding-midnight-garden-romance',
    name: 'Midnight Garden Romance',
    category: 'Weddings & Bridal',
    headlineFont: 'serif',
    bodyFont: 'josefin-sans',
    defaultFontStyle: 'serif',
    headlineColor: '#F2D680',
    bodyColor: '#F5ECD7',
    accentColor: '#D4AF37',
    defaultTextColor: '#F2D680',
    defaultEffect: 'gold',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <radialGradient id="mgr" cx="50%" cy="45%" r="72%">
          <stop offset="0%" stop-color="#153E32"/>
          <stop offset="100%" stop-color="#0A221B"/>
        </radialGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#mgr)"/>
      <rect x="48" y="48" width="904" height="1304" rx="14" fill="none" stroke="#D4AF37" stroke-width="2" opacity="0.75"/>
      <g stroke="#D4AF37" fill="none" stroke-width="2" opacity="0.65">
        <path d="M60 280 Q150 180 280 80"/>
        <ellipse cx="145" cy="185" rx="22" ry="10" transform="rotate(-42 145 185)"/>
        <ellipse cx="205" cy="140" rx="22" ry="10" transform="rotate(-38 205 140)"/>
        <path d="M940 1120 Q850 1220 720 1320"/>
        <ellipse cx="855" cy="1215" rx="22" ry="10" transform="rotate(-42 855 1215)"/>
        <ellipse cx="795" cy="1260" rx="22" ry="10" transform="rotate(-38 795 1260)"/>
      </g>
      `,
      '#0E2C23'
    ),
  },
  {
    id: 'wedding-pressed-wildflower-linen',
    name: 'Pressed Wildflower Linen',
    category: 'Weddings & Bridal',
    headlineFont: 'sacramento',
    bodyFont: 'libre-baskerville',
    defaultFontStyle: 'sacramento',
    headlineColor: '#3D352E',
    bodyColor: '#544A40',
    accentColor: '#9A856C',
    defaultTextColor: '#3D352E',
    defaultEffect: 'none',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <pattern id="linen" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M0 8 H16 M8 0 V16" stroke="#D5C8B3" stroke-width="0.6" opacity="0.45"/>
        </pattern>
      </defs>
      <rect width="1000" height="1400" fill="#EFE7D8"/>
      <rect width="1000" height="1400" fill="url(#linen)"/>
      <rect x="64" y="64" width="872" height="1272" fill="none" stroke="#B6A58C" stroke-width="1.8"/>
      <g stroke="#7D8C6D" stroke-width="3" fill="none" stroke-linecap="round">
        <path d="M160 1336 Q190 1200 225 1090"/>
        <path d="M840 1336 Q810 1210 775 1110"/>
        <path d="M260 1336 Q280 1235 300 1165"/>
        <path d="M740 1336 Q720 1235 695 1160"/>
      </g>
      <g>
        <circle cx="225" cy="1085" r="16" fill="#D9A79C"/>
        <circle cx="225" cy="1085" r="6" fill="#E8C77B"/>
        <circle cx="775" cy="1105" r="15" fill="#C9B3D6"/>
        <circle cx="775" cy="1105" r="5" fill="#E8C77B"/>
        <circle cx="300" cy="1160" r="11" fill="#E6C57A"/>
        <circle cx="695" cy="1155" r="12" fill="#D9A79C"/>
      </g>
      `,
      '#EFE7D8'
    ),
  },

  // =========================================================================
  // 3. BIRTHDAYS (6)
  // =========================================================================
  {
    id: 'birthday-liquid-gold-confetti',
    name: 'Liquid Gold Confetti',
    category: 'Birthdays',
    headlineFont: 'abril',
    bodyFont: 'montserrat',
    defaultFontStyle: 'abril',
    headlineColor: '#F7D774',
    bodyColor: '#F7EFE0',
    accentColor: '#D4AF37',
    defaultTextColor: '#F7D774',
    defaultEffect: 'gold',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <rect width="1000" height="1400" fill="#121214"/>
      <g fill="#D4AF37">
        <circle cx="110" cy="110" r="12" opacity="0.9"/><circle cx="215" cy="82" r="8" opacity="0.7"/>
        <circle cx="340" cy="140" r="10" opacity="0.85"/><circle cx="485" cy="75" r="7" opacity="0.65"/>
        <circle cx="655" cy="115" r="13" opacity="0.9"/><circle cx="810" cy="92" r="9" opacity="0.75"/>
        <circle cx="910" cy="175" r="11" opacity="0.85"/><circle cx="145" cy="245" r="7" opacity="0.6"/>
        <circle cx="860" cy="285" r="8" opacity="0.7"/><circle cx="120" cy="1260" r="12" opacity="0.85"/>
        <circle cx="280" cy="1310" r="9" opacity="0.7"/><circle cx="720" cy="1290" r="11" opacity="0.85"/>
        <circle cx="880" cy="1235" r="13" opacity="0.9"/>
        <rect x="260" y="180" width="22" height="9" rx="3" transform="rotate(28 260 180)" fill="#F3D88B"/>
        <rect x="740" y="170" width="22" height="9" rx="3" transform="rotate(-34 740 170)" fill="#F3D88B"/>
        <rect x="440" y="1280" width="24" height="9" rx="3" transform="rotate(18 440 1280)" fill="#F3D88B"/>
      </g>
      <rect x="52" y="52" width="896" height="1296" rx="18" fill="none" stroke="#D4AF37" stroke-width="2" opacity="0.5"/>
      `,
      '#121214'
    ),
  },
  {
    id: 'birthday-pastel-terrazzo-party',
    name: 'Pastel Terrazzo Party',
    category: 'Birthdays',
    headlineFont: 'sans',
    bodyFont: 'dm-sans',
    defaultFontStyle: 'sans',
    headlineColor: '#2E2433',
    bodyColor: '#4A3F52',
    accentColor: '#D98C8C',
    defaultTextColor: '#2E2433',
    defaultEffect: 'none',
    defaultLayout: 'modern-left',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <rect width="1000" height="1400" fill="#FBF5EC"/>
      <g opacity="0.88">
        <polygon points="65,90 135,62 152,126 84,142" fill="#E8A5A5"/>
        <polygon points="240,55 295,88 262,135 215,105" fill="#9BB89E"/>
        <polygon points="730,72 815,54 832,118 756,125" fill="#E5BE67"/>
        <polygon points="880,170 945,145 960,218 898,232" fill="#E8A5A5"/>
        <polygon points="52,250 112,238 124,296 66,304" fill="#E5BE67"/>
        <polygon points="90,1180 165,1152 178,1222 104,1244" fill="#9BB89E"/>
        <polygon points="260,1275 340,1255 352,1322 278,1338" fill="#E8A5A5"/>
        <polygon points="675,1260 752,1240 765,1310 692,1325" fill="#9BB89E"/>
        <polygon points="845,1165 928,1140 944,1212 862,1235" fill="#E5BE67"/>
      </g>
      <rect x="96" y="190" width="808" height="1020" rx="28" fill="#FFFFFF" opacity="0.86"/>
      `,
      '#FBF5EC'
    ),
  },
  {
    id: 'birthday-retro-sunset-arch',
    name: 'Retro Sunset Arch',
    category: 'Birthdays',
    headlineFont: 'abril',
    bodyFont: 'space-grotesk',
    defaultFontStyle: 'abril',
    headlineColor: '#7C2D12',
    bodyColor: '#5C2A18',
    accentColor: '#D96B4B',
    defaultTextColor: '#7C2D12',
    defaultEffect: 'none',
    defaultLayout: 'arched-header',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <rect width="1000" height="1400" fill="#F9EFE1"/>
      <path d="M60 1340 V500 A440 440 0 0 1 940 500 V1340 Z" fill="#D96B4B"/>
      <path d="M115 1340 V500 A385 385 0 0 1 885 500 V1340 Z" fill="#E69A4F"/>
      <path d="M170 1340 V500 A330 330 0 0 1 830 500 V1340 Z" fill="#F2C879"/>
      <path d="M220 1340 V505 A280 280 0 0 1 780 505 V1340 Z" fill="#FBF5EB"/>
      `,
      '#F9EFE1'
    ),
  },
  {
    id: 'birthday-neon-midnight-glow',
    name: 'Neon Midnight Glow',
    category: 'Birthdays',
    headlineFont: 'space-grotesk',
    bodyFont: 'dm-sans',
    defaultFontStyle: 'space-grotesk',
    headlineColor: '#F8FAFC',
    bodyColor: '#E2E8F0',
    accentColor: '#22D3EE',
    defaultTextColor: '#F8FAFC',
    defaultEffect: 'glow',
    defaultLayout: 'ticket',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <linearGradient id="nmg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#120B2E"/>
          <stop offset="50%" stop-color="#1E1148"/>
          <stop offset="100%" stop-color="#0B1836"/>
        </linearGradient>
        <linearGradient id="nmgborder" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#F43F9E"/>
          <stop offset="50%" stop-color="#A855F7"/>
          <stop offset="100%" stop-color="#22D3EE"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#nmg)"/>
      <rect x="48" y="48" width="904" height="1304" rx="24" fill="none" stroke="url(#nmgborder)" stroke-width="6"/>
      <rect x="68" y="68" width="864" height="1264" rx="18" fill="none" stroke="url(#nmgborder)" stroke-width="1.5" opacity="0.6"/>
      `,
      '#150D36'
    ),
  },
  {
    id: 'birthday-champagne-toast-milestone',
    name: 'Champagne Toast Milestone',
    category: 'Birthdays',
    headlineFont: 'serif',
    bodyFont: 'raleway',
    defaultFontStyle: 'serif',
    headlineColor: '#4A3728',
    bodyColor: '#5E4A3A',
    accentColor: '#C8A23A',
    defaultTextColor: '#4A3728',
    defaultEffect: 'gold',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <radialGradient id="ctm" cx="50%" cy="35%" r="70%">
          <stop offset="0%" stop-color="#FFFDF8"/>
          <stop offset="100%" stop-color="#EFE4D2"/>
        </radialGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#ctm)"/>
      <g fill="#C8A23A" opacity="0.72">
        <circle cx="140" cy="145" r="5"/><circle cx="230" cy="215" r="3"/><circle cx="320" cy="115" r="4"/>
        <circle cx="760" cy="135" r="5"/><circle cx="850" cy="205" r="4"/><circle cx="700" cy="230" r="3"/>
        <circle cx="160" cy="1240" r="4"/><circle cx="840" cy="1265" r="5"/><circle cx="500" cy="130" r="3.5"/>
        <circle cx="500" cy="1275" r="3.5"/>
      </g>
      <rect x="54" y="54" width="892" height="1292" rx="18" fill="none" stroke="#C8A23A" stroke-width="2" opacity="0.65"/>
      `,
      '#F8F2E7'
    ),
  },
  {
    id: 'birthday-modern-bold-stripes',
    name: 'Modern Bold Stripes',
    category: 'Birthdays',
    headlineFont: 'oswald',
    bodyFont: 'sans',
    defaultFontStyle: 'oswald',
    headlineColor: '#1E293B',
    bodyColor: '#334155',
    accentColor: '#6B8E76',
    defaultTextColor: '#1E293B',
    defaultEffect: 'none',
    defaultLayout: 'modern-left',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <pattern id="cabana" width="100" height="100" patternUnits="userSpaceOnUse">
          <rect width="50" height="100" fill="#B5C9BA"/>
          <rect x="50" width="50" height="100" fill="#F8F3E8"/>
        </pattern>
      </defs>
      <rect width="1000" height="1400" fill="url(#cabana)"/>
      <rect x="86" y="106" width="828" height="1188" rx="22" fill="#FFFFFF"/>
      <rect x="106" y="126" width="788" height="1148" rx="16" fill="none" stroke="#8AA892" stroke-width="2"/>
      `,
      '#F8F3E8'
    ),
  },

  // =========================================================================
  // 4. BABY SHOWERS (6)
  // =========================================================================
  {
    id: 'baby-soft-cloud-starlight',
    name: 'Soft Cloud & Starlight',
    category: 'Baby Showers',
    headlineFont: 'parisienne',
    bodyFont: 'sans',
    defaultFontStyle: 'parisienne',
    headlineColor: '#2C3E50',
    bodyColor: '#41576E',
    accentColor: '#C8A23A',
    defaultTextColor: '#2C3E50',
    defaultEffect: 'none',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <linearGradient id="scs" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#DCEBF7"/>
          <stop offset="55%" stop-color="#F7FAFD"/>
          <stop offset="100%" stop-color="#E6F0F8"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#scs)"/>
      <g fill="#FFFFFF" opacity="0.88">
        <circle cx="150" cy="1330" r="120"/><circle cx="320" cy="1360" r="130"/>
        <circle cx="520" cy="1350" r="145"/><circle cx="730" cy="1365" r="135"/>
        <circle cx="890" cy="1335" r="125"/>
      </g>
      <g fill="#D4AF37">
        <path d="M180 150 L186 170 L206 176 L186 182 L180 202 L174 182 L154 176 L174 170 Z"/>
        <path d="M820 190 L825 206 L841 211 L825 216 L820 232 L815 216 L799 211 L815 206 Z"/>
        <circle cx="310" cy="125" r="4"/><circle cx="690" cy="140" r="4.5"/><circle cx="500" cy="108" r="3.5"/>
      </g>
      `,
      '#EBF3FA'
    ),
  },
  {
    id: 'baby-boho-terracotta-pampas',
    name: 'Boho Terracotta & Pampas',
    category: 'Baby Showers',
    headlineFont: 'cormorant',
    bodyFont: 'dm-sans',
    defaultFontStyle: 'cormorant',
    headlineColor: '#5C3A2E',
    bodyColor: '#6E4B3E',
    accentColor: '#C57B57',
    defaultTextColor: '#5C3A2E',
    defaultEffect: 'none',
    defaultLayout: 'arched-header',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <rect width="1000" height="1400" fill="#EFE4D6"/>
      <path d="M135 1290 V500 A365 365 0 0 1 865 500 V1290 Z" fill="#FAF5EE"/>
      <path d="M135 1290 V500 A365 365 0 0 1 865 500 V1290 Z" fill="none" stroke="#C57B57" stroke-width="3.5" opacity="0.7"/>
      <g stroke="#B98B68" fill="#D8BEA2" opacity="0.85">
        <path d="M110 1360 Q140 1190 195 1060" fill="none" stroke-width="4"/>
        <ellipse cx="195" cy="1060" rx="22" ry="62" transform="rotate(18 195 1060)"/>
        <path d="M890 1360 Q860 1190 805 1060" fill="none" stroke-width="4"/>
        <ellipse cx="805" cy="1060" rx="22" ry="62" transform="rotate(-18 805 1060)"/>
      </g>
      `,
      '#EFE4D6'
    ),
  },
  {
    id: 'baby-sweet-sage-gingham',
    name: 'Sweet Sage & Gingham',
    category: 'Baby Showers',
    headlineFont: 'sacramento',
    bodyFont: 'lora',
    defaultFontStyle: 'sacramento',
    headlineColor: '#2E4436',
    bodyColor: '#425C4B',
    accentColor: '#7A9E84',
    defaultTextColor: '#2E4436',
    defaultEffect: 'none',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <pattern id="gingham" width="64" height="64" patternUnits="userSpaceOnUse">
          <rect width="64" height="64" fill="#F4F7F3"/>
          <rect width="32" height="64" fill="#B6CEBC" opacity="0.55"/>
          <rect width="64" height="32" fill="#B6CEBC" opacity="0.55"/>
        </pattern>
      </defs>
      <rect width="1000" height="1400" fill="url(#gingham)"/>
      <rect x="78" y="88" width="844" height="1224" rx="24" fill="#FDFBF6"/>
      <rect x="98" y="108" width="804" height="1184" rx="18" fill="none" stroke="#8FB099" stroke-width="2" stroke-dasharray="6 6"/>
      `,
      '#FDFBF6'
    ),
  },
  {
    id: 'baby-little-wildflower-meadow',
    name: 'Little Wildflower Meadow',
    category: 'Baby Showers',
    headlineFont: 'serif',
    bodyFont: 'dm-sans',
    defaultFontStyle: 'serif',
    headlineColor: '#363B2E',
    bodyColor: '#4C5242',
    accentColor: '#B89B5E',
    defaultTextColor: '#363B2E',
    defaultEffect: 'none',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <rect width="1000" height="1400" fill="#FDF7E5"/>
      <rect x="48" y="48" width="904" height="1304" rx="18" fill="none" stroke="#DECBA4" stroke-width="2"/>
      <g stroke="#7B9B76" stroke-width="3.5" fill="none" stroke-linecap="round">
        <path d="M120 1352 Q135 1230 160 1150"/>
        <path d="M240 1352 Q250 1245 270 1175"/>
        <path d="M380 1352 Q385 1265 395 1205"/>
        <path d="M620 1352 Q615 1265 605 1205"/>
        <path d="M760 1352 Q750 1245 730 1175"/>
        <path d="M880 1352 Q865 1230 840 1150"/>
      </g>
      <g>
        <circle cx="160" cy="1145" r="18" fill="#F2B8C6"/><circle cx="160" cy="1145" r="6" fill="#F2D06B"/>
        <circle cx="270" cy="1170" r="14" fill="#B7D6EC"/><circle cx="270" cy="1170" r="5" fill="#F2D06B"/>
        <circle cx="395" cy="1200" r="13" fill="#F4D58D"/>
        <circle cx="605" cy="1200" r="13" fill="#D5C1E8"/>
        <circle cx="730" cy="1170" r="15" fill="#F2B8C6"/><circle cx="730" cy="1170" r="5" fill="#F2D06B"/>
        <circle cx="840" cy="1145" r="18" fill="#B7D6EC"/><circle cx="840" cy="1145" r="6" fill="#F2D06B"/>
      </g>
      `,
      '#FDF7E5'
    ),
  },
  {
    id: 'baby-storybook-teddy-linen',
    name: 'Storybook Teddy & Linen',
    category: 'Baby Showers',
    headlineFont: 'libre-baskerville',
    bodyFont: 'montserrat',
    defaultFontStyle: 'libre-baskerville',
    headlineColor: '#4A3525',
    bodyColor: '#5F4836',
    accentColor: '#B69878',
    defaultTextColor: '#4A3525',
    defaultEffect: 'letterpress',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <rect width="1000" height="1400" fill="#EFE6D8"/>
      <rect x="52" y="52" width="896" height="1296" rx="22" fill="#F8F3EA"/>
      <rect x="74" y="74" width="852" height="1252" rx="16" fill="none" stroke="#B69878" stroke-width="2.2" stroke-dasharray="10 7"/>
      <rect x="88" y="88" width="824" height="1224" rx="12" fill="none" stroke="#CBB398" stroke-width="1.2"/>
      `,
      '#EFE6D8'
    ),
  },
  {
    id: 'baby-blush-peony-dream',
    name: 'Blush Peony Dream',
    category: 'Baby Showers',
    headlineFont: 'script',
    bodyFont: 'lora',
    defaultFontStyle: 'script',
    headlineColor: '#592E3B',
    bodyColor: '#6E404E',
    accentColor: '#C98A7E',
    defaultTextColor: '#592E3B',
    defaultEffect: 'rose-gold',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <radialGradient id="bpd" cx="50%" cy="50%" r="72%">
          <stop offset="0%" stop-color="#FFF9FA"/>
          <stop offset="70%" stop-color="#FBE9EE"/>
          <stop offset="100%" stop-color="#F2CED8"/>
        </radialGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#bpd)"/>
      <rect x="54" y="54" width="892" height="1292" rx="20" fill="none" stroke="#D4AF37" stroke-width="2.2"/>
      <rect x="68" y="68" width="864" height="1264" rx="14" fill="none" stroke="#D4AF37" stroke-width="1" opacity="0.55"/>
      `,
      '#FCEFF3'
    ),
  },

  // =========================================================================
  // 5. DINNER & COCKTAIL (6)
  // =========================================================================
  {
    id: 'dinner-candlelit-bistro-noir',
    name: 'Candlelit Bistro Noir',
    category: 'Dinner & Cocktail',
    headlineFont: 'cinzel',
    bodyFont: 'montserrat',
    defaultFontStyle: 'cinzel',
    headlineColor: '#E5C158',
    bodyColor: '#EFE4CC',
    accentColor: '#C8A23A',
    defaultTextColor: '#E5C158',
    defaultEffect: 'gold',
    defaultLayout: 'editorial-split',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <radialGradient id="cbn" cx="50%" cy="35%" r="75%">
          <stop offset="0%" stop-color="#27201C"/>
          <stop offset="100%" stop-color="#130F0D"/>
        </radialGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#cbn)"/>
      <rect x="48" y="48" width="904" height="1304" fill="none" stroke="#C8A23A" stroke-width="2.5"/>
      <g>${GOLD_DECO_CORNER}</g>
      <g transform="translate(1000,0) scale(-1,1)">${GOLD_DECO_CORNER}</g>
      <g transform="translate(0,1400) scale(1,-1)">${GOLD_DECO_CORNER}</g>
      <g transform="translate(1000,1400) scale(-1,-1)">${GOLD_DECO_CORNER}</g>
      `,
      '#1A1513'
    ),
  },
  {
    id: 'dinner-mediterranean-olive-linen',
    name: 'Mediterranean Olive & Linen',
    category: 'Dinner & Cocktail',
    headlineFont: 'cormorant',
    bodyFont: 'raleway',
    defaultFontStyle: 'cormorant',
    headlineColor: '#2E3529',
    bodyColor: '#444D3D',
    accentColor: '#7A8A68',
    defaultTextColor: '#2E3529',
    defaultEffect: 'none',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <rect width="1000" height="1400" fill="#EFEAE0"/>
      <rect x="56" y="56" width="888" height="1288" rx="14" fill="none" stroke="#8C977C" stroke-width="2" opacity="0.7"/>
      <g transform="translate(80,64) rotate(-8)">${EUCALYPTUS_SPRIG}</g>
      <g transform="translate(920,1336) rotate(172)">${EUCALYPTUS_SPRIG}</g>
      `,
      '#EFEAE0'
    ),
  },
  {
    id: 'dinner-velvet-lounge-martini',
    name: 'Velvet Lounge Martini',
    category: 'Dinner & Cocktail',
    headlineFont: 'poiret-one',
    bodyFont: 'montserrat',
    defaultFontStyle: 'poiret-one',
    headlineColor: '#F3E5AB',
    bodyColor: '#F4EAD2',
    accentColor: '#D4AF37',
    defaultTextColor: '#F3E5AB',
    defaultEffect: 'none',
    defaultLayout: 'editorial-split',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <linearGradient id="vlm" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#3E1529"/>
          <stop offset="55%" stop-color="#2A0E1C"/>
          <stop offset="100%" stop-color="#190811"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#vlm)"/>
      <path d="M74 74 H926 V1326 H74 Z" fill="none" stroke="#D4AF37" stroke-width="2"/>
      <line x1="74" y1="168" x2="926" y2="168" stroke="#D4AF37" stroke-width="1" opacity="0.5"/>
      <line x1="74" y1="1232" x2="926" y2="1232" stroke="#D4AF37" stroke-width="1" opacity="0.5"/>
      `,
      '#2B0E1D'
    ),
  },
  {
    id: 'dinner-tuscan-sunset-terracotta',
    name: 'Tuscan Sunset Terracotta',
    category: 'Dinner & Cocktail',
    headlineFont: 'serif',
    bodyFont: 'lora',
    defaultFontStyle: 'serif',
    headlineColor: '#2D1E17',
    bodyColor: '#473228',
    accentColor: '#C86D51',
    defaultTextColor: '#2D1E17',
    defaultEffect: 'none',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <linearGradient id="tst" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#C86D51"/>
          <stop offset="100%" stop-color="#A65239"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#tst)"/>
      <rect x="78" y="88" width="844" height="1224" rx="18" fill="#FBF5EB"/>
      <rect x="98" y="108" width="804" height="1184" rx="12" fill="none" stroke="#C86D51" stroke-width="1.6" opacity="0.55"/>
      `,
      '#B85F45'
    ),
  },
  {
    id: 'dinner-art-deco-gatsby-gold',
    name: 'Art Deco Gatsby Gold',
    category: 'Dinner & Cocktail',
    headlineFont: 'poiret-one',
    bodyFont: 'josefin-sans',
    defaultFontStyle: 'poiret-one',
    headlineColor: '#F5D061',
    bodyColor: '#F2E7CA',
    accentColor: '#D4AF37',
    defaultTextColor: '#F5D061',
    defaultEffect: 'gold',
    defaultLayout: 'editorial-split',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <pattern id="gatsbyfan" width="120" height="120" patternUnits="userSpaceOnUse">
          <rect width="120" height="120" fill="#0D2A24"/>
          <path d="M0 120 A60 60 0 0 1 120 120" fill="none" stroke="#D4AF37" stroke-width="1.5" opacity="0.5"/>
          <path d="M20 120 A40 40 0 0 1 100 120" fill="none" stroke="#D4AF37" stroke-width="1.2" opacity="0.45"/>
          <path d="M40 120 A20 20 0 0 1 80 120" fill="none" stroke="#D4AF37" stroke-width="1" opacity="0.4"/>
          <line x1="60" y1="120" x2="60" y2="60" stroke="#D4AF37" stroke-width="1" opacity="0.35"/>
        </pattern>
      </defs>
      <rect width="1000" height="1400" fill="url(#gatsbyfan)"/>
      <rect x="82" y="106" width="836" height="1188" fill="#0B1F1B" stroke="#D4AF37" stroke-width="3"/>
      <rect x="98" y="122" width="804" height="1156" fill="none" stroke="#D4AF37" stroke-width="1.2" opacity="0.7"/>
      `,
      '#0B1F1B'
    ),
  },
  {
    id: 'dinner-crisp-sommelier-menu',
    name: 'Crisp Sommelier Menu',
    category: 'Dinner & Cocktail',
    headlineFont: 'libre-baskerville',
    bodyFont: 'raleway',
    defaultFontStyle: 'libre-baskerville',
    headlineColor: '#18181B',
    bodyColor: '#3F3F46',
    accentColor: '#27272A',
    defaultTextColor: '#18181B',
    defaultEffect: 'none',
    defaultLayout: 'ticket',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <rect width="1000" height="1400" fill="#FCFAF6"/>
      <line x1="90" y1="120" x2="910" y2="120" stroke="#22201D" stroke-width="2"/>
      <line x1="90" y1="128" x2="910" y2="128" stroke="#22201D" stroke-width="0.8"/>
      <line x1="90" y1="1272" x2="910" y2="1272" stroke="#22201D" stroke-width="0.8"/>
      <line x1="90" y1="1280" x2="910" y2="1280" stroke="#22201D" stroke-width="2"/>
      `,
      '#FCFAF6'
    ),
  },

  // =========================================================================
  // 6. MINIMALIST (6)
  // =========================================================================
  {
    id: 'minimal-warm-alabaster-paper',
    name: 'Warm Alabaster Paper',
    category: 'Minimalist',
    headlineFont: 'cormorant',
    bodyFont: 'sans',
    defaultFontStyle: 'cormorant',
    headlineColor: '#27272A',
    bodyColor: '#4A4A50',
    accentColor: '#A89B87',
    defaultTextColor: '#27272A',
    defaultEffect: 'letterpress',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <radialGradient id="wap" cx="50%" cy="40%" r="75%">
          <stop offset="0%" stop-color="#FAF7F1"/>
          <stop offset="100%" stop-color="#EFE9DE"/>
        </radialGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#wap)"/>
      <rect x="36" y="36" width="928" height="1328" fill="none" stroke="#DDD4C5" stroke-width="1.5"/>
      `,
      '#F7F3EB'
    ),
  },
  {
    id: 'minimal-architectural-stone-arch',
    name: 'Architectural Stone Arch',
    category: 'Minimalist',
    headlineFont: 'space-grotesk',
    bodyFont: 'dm-sans',
    defaultFontStyle: 'space-grotesk',
    headlineColor: '#1E293B',
    bodyColor: '#475569',
    accentColor: '#94A3B8',
    defaultTextColor: '#1E293B',
    defaultEffect: 'none',
    defaultLayout: 'arched-header',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <rect width="1000" height="1400" fill="#DDD7CE"/>
      <path d="M126 1300 V495 A374 374 0 0 1 874 495 V1300 Z" fill="#FAF8F4"/>
      `,
      '#DDD7CE'
    ),
  },
  {
    id: 'minimal-gallery-hairline-mat',
    name: 'Gallery Hairline Mat',
    category: 'Minimalist',
    headlineFont: 'cinzel',
    bodyFont: 'raleway',
    defaultFontStyle: 'cinzel',
    headlineColor: '#0F172A',
    bodyColor: '#334155',
    accentColor: '#18181B',
    defaultTextColor: '#0F172A',
    defaultEffect: 'none',
    defaultLayout: 'editorial-split',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <rect width="1000" height="1400" fill="#FFFFFF"/>
      <rect x="64" y="64" width="872" height="1272" fill="none" stroke="#27272A" stroke-width="1.6"/>
      `,
      '#FFFFFF'
    ),
  },
  {
    id: 'minimal-moody-slate-silver',
    name: 'Moody Slate & Silver',
    category: 'Minimalist',
    headlineFont: 'montserrat',
    bodyFont: 'dm-sans',
    defaultFontStyle: 'montserrat',
    headlineColor: '#E2E8F0',
    bodyColor: '#CBD5E1',
    accentColor: '#94A3B8',
    defaultTextColor: '#E2E8F0',
    defaultEffect: 'silver',
    defaultLayout: 'modern-left',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <linearGradient id="mss" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#222831"/>
          <stop offset="100%" stop-color="#14181F"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#mss)"/>
      <rect x="58" y="58" width="884" height="1284" fill="none" stroke="#94A3B8" stroke-width="1.5" opacity="0.65"/>
      `,
      '#1C2129'
    ),
  },
  {
    id: 'minimal-soft-sand-gradient',
    name: 'Soft Sand Gradient',
    category: 'Minimalist',
    headlineFont: 'serif',
    bodyFont: 'sans',
    defaultFontStyle: 'serif',
    headlineColor: '#3F362E',
    bodyColor: '#594E43',
    accentColor: '#B59E82',
    defaultTextColor: '#3F362E',
    defaultEffect: 'none',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <linearGradient id="ssg" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#E5D7C3"/>
          <stop offset="52%" stop-color="#F6F0E6"/>
          <stop offset="100%" stop-color="#EAE0D0"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#ssg)"/>
      `,
      '#F3ECE0'
    ),
  },
  {
    id: 'minimal-modern-editorial-split',
    name: 'Modern Editorial Split',
    category: 'Minimalist',
    headlineFont: 'oswald',
    bodyFont: 'dm-sans',
    defaultFontStyle: 'oswald',
    headlineColor: '#1C2A24',
    bodyColor: '#354940',
    accentColor: '#6E8A77',
    defaultTextColor: '#1C2A24',
    defaultEffect: 'none',
    defaultLayout: 'modern-left',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <rect width="500" height="1400" fill="#F8F4EC"/>
      <rect x="500" width="500" height="1400" fill="#DCE5DC"/>
      <rect x="54" y="54" width="892" height="1292" fill="none" stroke="#8DA392" stroke-width="1.5" opacity="0.6"/>
      `,
      '#F8F4EC'
    ),
  },

  // =========================================================================
  // 7. SIGNATURE STYLE ADDITIONS (Comic Book, 70s Retro, Atomic, Desert Boho)
  // =========================================================================
  {
    id: 'birthday-comic-book-pop-art',
    name: 'Comic Book Pop Art',
    category: 'Birthdays',
    headlineFont: 'oswald',
    bodyFont: 'space-grotesk',
    defaultFontStyle: 'oswald',
    headlineColor: '#111827',
    bodyColor: '#1E293B',
    accentColor: '#EF4444',
    defaultTextColor: '#111827',
    defaultEffect: 'shadow',
    defaultLayout: 'classic',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <pattern id="benday" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="12" cy="12" r="4.2" fill="#06B6D4" opacity="0.35"/>
        </pattern>
      </defs>
      <rect width="1000" height="1400" fill="#FDE047"/>
      <g fill="#FEF08A" opacity="0.7">
        <polygon points="500,700 0,0 240,0"/><polygon points="500,700 440,0 640,0"/>
        <polygon points="500,700 840,0 1000,120"/><polygon points="500,700 1000,480 1000,780"/>
        <polygon points="500,700 1000,1180 760,1400"/><polygon points="500,700 540,1400 320,1400"/>
        <polygon points="500,700 140,1400 0,1180"/><polygon points="500,700 0,760 0,460"/>
      </g>
      <rect width="1000" height="1400" fill="url(#benday)"/>
      <rect x="44" y="44" width="912" height="1312" fill="none" stroke="#111827" stroke-width="14"/>
      <rect x="86" y="136" width="828" height="1128" fill="#FFFDF5" stroke="#111827" stroke-width="10"/>
      <rect x="102" y="152" width="828" height="1128" fill="none" stroke="#111827" stroke-width="4" opacity="0.2"/>
      `,
      '#FDE047'
    ),
  },
  {
    id: 'birthday-70s-groovy-retro',
    name: '70s Groovy Retro',
    category: 'Birthdays',
    headlineFont: 'abril',
    bodyFont: 'dm-sans',
    defaultFontStyle: 'abril',
    headlineColor: '#3B2314',
    bodyColor: '#523421',
    accentColor: '#D96B27',
    defaultTextColor: '#3B2314',
    defaultEffect: 'none',
    defaultLayout: 'arched-header',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <rect width="1000" height="1400" fill="#FBF3E4"/>
      <path d="M0 160 Q280 40 540 160 T1000 130 V0 H0 Z" fill="#D96B27"/>
      <path d="M0 215 Q280 95 540 215 T1000 185 V130 Q760 220 540 160 Q280 40 0 160 Z" fill="#E5A93B"/>
      <path d="M0 265 Q280 145 540 265 T1000 235 V185 Q760 275 540 215 Q280 95 0 215 Z" fill="#7D8E4E"/>
      <path d="M0 1240 Q280 1360 540 1240 T1000 1270 V1400 H0 Z" fill="#D96B27"/>
      <path d="M0 1185 Q280 1305 540 1185 T1000 1215 V1270 Q760 1180 540 1240 Q280 1360 0 1240 Z" fill="#E5A93B"/>
      <path d="M0 1135 Q280 1255 540 1135 T1000 1165 V1215 Q760 1125 540 1185 Q280 1305 0 1185 Z" fill="#7D8E4E"/>
      `,
      '#FBF3E4'
    ),
  },
  {
    id: 'dinner-mid-century-atomic-lounge',
    name: 'Mid-Century Atomic Lounge',
    category: 'Dinner & Cocktail',
    headlineFont: 'poiret-one',
    bodyFont: 'josefin-sans',
    defaultFontStyle: 'poiret-one',
    headlineColor: '#F4E4B5',
    bodyColor: '#E8E3D5',
    accentColor: '#E5B95C',
    defaultTextColor: '#F4E4B5',
    defaultEffect: 'gold',
    defaultLayout: 'editorial-split',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <defs>
        <linearGradient id="mcal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#133337"/>
          <stop offset="55%" stop-color="#1A2C32"/>
          <stop offset="100%" stop-color="#0E1D21"/>
        </linearGradient>
      </defs>
      <rect width="1000" height="1400" fill="url(#mcal)"/>
      <g fill="#E5B95C" opacity="0.82">
        <path d="M140 120 L146 168 L194 174 L146 180 L140 228 L134 180 L86 174 L134 168 Z"/>
        <path d="M860 1160 L865 1200 L905 1205 L865 1210 L860 1250 L855 1210 L815 1205 L855 1200 Z"/>
        <path d="M770 110 C820 90,875 110,900 165 C865 140,820 135,770 155 C785 135,785 122,770 110 Z" opacity="0.65"/>
        <path d="M100 1235 C150 1215,205 1235,230 1290 C195 1265,150 1260,100 1280 C115 1260,115 1247,100 1235 Z" opacity="0.65"/>
      </g>
      <rect x="52" y="52" width="896" height="1296" rx="18" fill="none" stroke="#E5B95C" stroke-width="2" opacity="0.55"/>
      `,
      '#162B30'
    ),
  },
  {
    id: 'wedding-desert-boho-sun-pampas',
    name: 'Desert Boho Sun & Pampas',
    category: 'Weddings & Bridal',
    headlineFont: 'cormorant',
    bodyFont: 'montserrat',
    defaultFontStyle: 'cormorant',
    headlineColor: '#4A2F24',
    bodyColor: '#614335',
    accentColor: '#C57B57',
    defaultTextColor: '#4A2F24',
    defaultEffect: 'none',
    defaultLayout: 'arched-header',
    recommendedBackdrop: 'none',
    imageUrl: makeSvgUri(
      `
      <rect width="1000" height="1400" fill="#EBD8C3"/>
      <path d="M110 1310 V520 A390 390 0 0 1 890 520 V1310 Z" fill="#FAF3EA"/>
      <path d="M110 1310 V520 A390 390 0 0 1 890 520 V1310 Z" fill="none" stroke="#C57B57" stroke-width="3.5" opacity="0.75"/>
      <g stroke="#C57B57" stroke-width="2.5" stroke-linecap="round" opacity="0.65">
        <line x1="500" y1="88" x2="500" y2="36"/>
        <line x1="370" y1="115" x2="342" y2="66"/>
        <line x1="630" y1="115" x2="658" y2="66"/>
        <line x1="255" y1="185" x2="215" y2="146"/>
        <line x1="745" y1="185" x2="785" y2="146"/>
      </g>
      <g stroke="#B88766" fill="#D9BE9F" opacity="0.85">
        <path d="M100 1370 Q135 1210 185 1090" fill="none" stroke-width="4"/>
        <ellipse cx="185" cy="1090" rx="20" ry="56" transform="rotate(16 185 1090)"/>
        <path d="M900 1370 Q865 1210 815 1090" fill="none" stroke-width="4"/>
        <ellipse cx="815" cy="1090" rx="20" ry="56" transform="rotate(-16 815 1090)"/>
      </g>
      `,
      '#EBD8C3'
    ),
  },
];
