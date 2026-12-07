import type {
  CustomFramePhotoShape,
  HolidaySubcategory,
  PictureFramePresetId,
  StudioMainCategory,
} from '../types/evite';

export type PictureFrameGroup = 'classic' | 'event';
export type FrameCutoutShape = 'rectangle' | 'rounded' | 'circle' | 'arch' | 'heart';

export interface PictureFrameDef {
  id: Exclude<PictureFramePresetId, 'custom' | 'holiday-wreath'>;
  group: PictureFrameGroup;
  studioCategory: StudioMainCategory;
  holidaySubcategory?: HolidaySubcategory | null;
  label: string;
  description: string;
  cutoutShape: FrameCutoutShape;
  /** Default pixel width on the 376px preview canvas */
  defaultWidth: number;
  /** Default pixel height on the 376px preview canvas */
  defaultHeight: number;
  /** Photo window inset percentages relative to frame box */
  photoInset: { top: number; right: number; bottom: number; left: number };
  /** CSS border-radius for the photo window */
  photoBorderRadius: string;
  /** Optional SVG clipPath path (in 0..1 objectBoundingBox coordinates) */
  svgClipPathD?: string;
  /** Optional background card behind the photo */
  cardBgClass?: string;
  /** Inline SVG overlay viewBox */
  viewBox: string;
  svgOverlay: string;
}

export const HEART_CLIP_PATH_D =
  'M0.5,0.92 C0.47,0.90 0.05,0.62 0.05,0.32 C0.05,0.14 0.19,0.04 0.34,0.04 C0.42,0.04 0.47,0.08 0.5,0.14 C0.53,0.08 0.58,0.04 0.66,0.04 C0.81,0.04 0.95,0.14 0.95,0.32 C0.95,0.62 0.53,0.90 0.5,0.92 Z';

export const CUSTOM_FRAME_SHAPES: {
  id: CustomFramePhotoShape;
  label: string;
  borderRadius: string;
}[] = [
  { id: 'circle', label: 'Circle', borderRadius: '9999px' },
  { id: 'oval', label: 'Oval', borderRadius: '50%' },
  { id: 'arch', label: 'Arch', borderRadius: '999px 999px 10px 10px' },
  { id: 'rounded', label: 'Rounded', borderRadius: '18px' },
  { id: 'heart', label: 'Heart', borderRadius: '0px' },
  { id: 'rectangle', label: 'Rectangle', borderRadius: '0px' },
];

export const BUILTIN_PICTURE_FRAMES: PictureFrameDef[] = [
  // ── Classic Frames (8) ───────────────────────────────────────────────────────
  {
    id: 'gold-ornate',
    group: 'classic',
    studioCategory: 'Graduation',
    label: 'Gold Foil Ornate',
    description: 'Double metallic gold border with corner flourishes',
    cutoutShape: 'rectangle',
    defaultWidth: 168,
    defaultHeight: 204,
    photoInset: { top: 7, right: 8, bottom: 7, left: 8 },
    photoBorderRadius: '2px',
    viewBox: '0 0 200 240',
    svgOverlay: `
      <defs>
        <linearGradient id="pf-gold-ornate" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF4C2"/>
          <stop offset="32%" stop-color="#E2BA50"/>
          <stop offset="60%" stop-color="#9F7218"/>
          <stop offset="86%" stop-color="#F6DE8A"/>
          <stop offset="100%" stop-color="#C89A2E"/>
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="188" height="228" rx="4" fill="none" stroke="url(#pf-gold-ornate)" stroke-width="4.5"/>
      <rect x="14" y="14" width="172" height="212" rx="2" fill="none" stroke="url(#pf-gold-ornate)" stroke-width="1.6"/>
      <path d="M6 34 C14 34, 18 24, 18 14 M34 6 C34 14, 24 18, 14 18 M8 8 L22 22" fill="none" stroke="url(#pf-gold-ornate)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M194 34 C186 34, 182 24, 182 14 M166 6 C166 14, 176 18, 186 18 M192 8 L178 22" fill="none" stroke="url(#pf-gold-ornate)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M6 206 C14 206, 18 216, 18 226 M34 234 C34 226, 24 222, 14 222 M8 232 L22 218" fill="none" stroke="url(#pf-gold-ornate)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M194 206 C186 206, 182 216, 182 226 M166 234 C166 226, 176 222, 186 222 M192 232 L178 218" fill="none" stroke="url(#pf-gold-ornate)" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="14" cy="14" r="3.5" fill="url(#pf-gold-ornate)"/>
      <circle cx="186" cy="14" r="3.5" fill="url(#pf-gold-ornate)"/>
      <circle cx="14" cy="226" r="3.5" fill="url(#pf-gold-ornate)"/>
      <circle cx="186" cy="226" r="3.5" fill="url(#pf-gold-ornate)"/>
    `,
  },
  {
    id: 'modern-circle',
    group: 'classic',
    studioCategory: 'Custom',
    label: 'Modern Circle',
    description: 'Crisp circular mask with thin gold & white ring',
    cutoutShape: 'circle',
    defaultWidth: 176,
    defaultHeight: 176,
    photoInset: { top: 6, right: 6, bottom: 6, left: 6 },
    photoBorderRadius: '9999px',
    viewBox: '0 0 200 200',
    svgOverlay: `
      <defs>
        <linearGradient id="pf-modern-ring" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF7D6"/>
          <stop offset="35%" stop-color="#DFB852"/>
          <stop offset="68%" stop-color="#A67B20"/>
          <stop offset="100%" stop-color="#F7E39A"/>
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r="93" fill="none" stroke="url(#pf-modern-ring)" stroke-width="4"/>
      <circle cx="100" cy="100" r="86" fill="none" stroke="#FFFDF8" stroke-width="1.4" stroke-opacity="0.9"/>
    `,
  },
  {
    id: 'bridal-arch',
    group: 'classic',
    studioCategory: 'Weddings',
    label: 'Bridal Arch',
    description: 'Trendy rounded arch cutout with thin gold rim',
    cutoutShape: 'arch',
    defaultWidth: 164,
    defaultHeight: 206,
    photoInset: { top: 5, right: 6, bottom: 5, left: 6 },
    photoBorderRadius: '999px 999px 6px 6px',
    viewBox: '0 0 200 250',
    svgOverlay: `
      <defs>
        <linearGradient id="pf-bridal-arch" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF8E2"/>
          <stop offset="45%" stop-color="#E5C266"/>
          <stop offset="100%" stop-color="#B98E2F"/>
        </linearGradient>
      </defs>
      <path d="M10 240 L10 100 A90 90 0 0 1 190 100 L190 240 Z" fill="none" stroke="url(#pf-bridal-arch)" stroke-width="3.2"/>
      <path d="M16 234 L16 101 A84 84 0 0 1 184 101 L184 234 Z" fill="none" stroke="url(#pf-bridal-arch)" stroke-width="1.1" stroke-opacity="0.8"/>
    `,
  },
  {
    id: 'classic-polaroid',
    group: 'classic',
    studioCategory: 'Birthdays',
    label: 'Classic Polaroid',
    description: 'White instant-camera border with wider bottom margin',
    cutoutShape: 'rectangle',
    defaultWidth: 168,
    defaultHeight: 202,
    photoInset: { top: 6.5, right: 7, bottom: 22, left: 7 },
    photoBorderRadius: '1px',
    viewBox: '0 0 200 240',
    svgOverlay: `
      <path d="M2 2 H198 V238 H2 Z M14 15.5 H186 V187 H14 Z" fill="#FCFBF7" fill-rule="evenodd"/>
      <rect x="2" y="2" width="196" height="236" rx="3" fill="none" stroke="rgba(15,28,46,0.22)" stroke-width="2"/>
      <rect x="14" y="15.5" width="172" height="171.5" rx="1.5" fill="none" stroke="rgba(15,28,46,0.18)" stroke-width="1.2"/>
    `,
  },
  {
    id: 'romantic-heart',
    group: 'classic',
    studioCategory: 'Holidays',
    holidaySubcategory: "Valentine's Day",
    label: 'Romantic Heart',
    description: 'Heart-shaped photo mask with rose-gold trim',
    cutoutShape: 'heart',
    defaultWidth: 182,
    defaultHeight: 168,
    photoInset: { top: 4, right: 4, bottom: 4, left: 4 },
    photoBorderRadius: '0px',
    svgClipPathD:
      'M0.5,0.92 C0.47,0.90 0.05,0.62 0.05,0.32 C0.05,0.14 0.19,0.04 0.34,0.04 C0.42,0.04 0.47,0.08 0.5,0.14 C0.53,0.08 0.58,0.04 0.66,0.04 C0.81,0.04 0.95,0.14 0.95,0.32 C0.95,0.62 0.53,0.90 0.5,0.92 Z',
    viewBox: '0 0 200 185',
    svgOverlay: `
      <defs>
        <linearGradient id="pf-rose-heart" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FCE4DC"/>
          <stop offset="35%" stop-color="#E7A59A"/>
          <stop offset="68%" stop-color="#A85D55"/>
          <stop offset="100%" stop-color="#F7CEC4"/>
        </linearGradient>
      </defs>
      <path d="M100 168 C94 164, 14 115, 14 60 C14 29, 40 11, 69 11 C84 11, 94 19, 100 29 C106 19, 116 11, 131 11 C160 11, 186 29, 186 60 C186 115, 106 164, 100 168 Z" fill="none" stroke="url(#pf-rose-heart)" stroke-width="5.5" stroke-linejoin="round"/>
      <path d="M100 161 C95 157, 21 112, 21 61 C21 34, 44 18, 69 18 C82 18, 92 25, 100 35 C108 25, 118 18, 131 18 C156 18, 179 34, 179 61 C179 112, 105 157, 100 161 Z" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1.2"/>
    `,
  },
  {
    id: 'vintage-scallop',
    group: 'classic',
    studioCategory: 'Weddings',
    label: 'Vintage Scallop',
    description: 'Perforated postage-stamp & scalloped lace edge',
    cutoutShape: 'rounded',
    defaultWidth: 172,
    defaultHeight: 204,
    photoInset: { top: 9, right: 10, bottom: 9, left: 10 },
    photoBorderRadius: '10px',
    viewBox: '0 0 200 240',
    svgOverlay: `
      <path d="M4 4 H196 V236 H4 Z M18 19 H182 V221 H18 Z" fill="#FAF3E3" fill-rule="evenodd"/>
      <rect x="6" y="6" width="188" height="228" fill="none" stroke="#C8A23A" stroke-width="5" stroke-dasharray="2 10" stroke-linecap="round"/>
      <rect x="16" y="17" width="168" height="206" rx="10" fill="none" stroke="#9E7B2F" stroke-width="1.6"/>
      <rect x="20" y="21" width="160" height="198" rx="8" fill="none" stroke="#9E7B2F" stroke-width="0.9" stroke-opacity="0.65"/>
    `,
  },
  {
    id: 'editorial-double',
    group: 'classic',
    studioCategory: 'Graduation',
    label: 'Editorial Double Rim',
    description: 'Sleek offset double-line rectangle frame',
    cutoutShape: 'rectangle',
    defaultWidth: 168,
    defaultHeight: 200,
    photoInset: { top: 7, right: 7, bottom: 7, left: 7 },
    photoBorderRadius: '1px',
    viewBox: '0 0 200 240',
    svgOverlay: `
      <rect x="6" y="6" width="182" height="222" fill="none" stroke="#FBF4E8" stroke-width="2.2" stroke-opacity="0.92"/>
      <rect x="12" y="12" width="182" height="222" fill="none" stroke="#C8A23A" stroke-width="2"/>
    `,
  },
  {
    id: 'art-deco-gold',
    group: 'classic',
    studioCategory: 'Graduation',
    label: 'Art Deco Gold Geometric',
    description: '1920s stepped gold corner lines & fan accents',
    cutoutShape: 'rectangle',
    defaultWidth: 170,
    defaultHeight: 206,
    photoInset: { top: 9, right: 9, bottom: 9, left: 9 },
    photoBorderRadius: '2px',
    viewBox: '0 0 200 240',
    svgOverlay: `
      <defs>
        <linearGradient id="pf-art-deco" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF5C4"/>
          <stop offset="40%" stop-color="#DFB84B"/>
          <stop offset="72%" stop-color="#9A6D14"/>
          <stop offset="100%" stop-color="#F6DF8E"/>
        </linearGradient>
      </defs>
      <!-- Outer & inner geometric rails -->
      <rect x="8" y="8" width="184" height="224" fill="none" stroke="url(#pf-art-deco)" stroke-width="2.6"/>
      <rect x="16" y="16" width="168" height="208" fill="none" stroke="url(#pf-art-deco)" stroke-width="1.5"/>
      <!-- Stepped 1920s corner chevrons -->
      <path d="M8 38 L24 38 L24 24 L38 24 L38 8" fill="none" stroke="url(#pf-art-deco)" stroke-width="2.4"/>
      <path d="M192 38 L176 38 L176 24 L162 24 L162 8" fill="none" stroke="url(#pf-art-deco)" stroke-width="2.4"/>
      <path d="M8 202 L24 202 L24 216 L38 216 L38 232" fill="none" stroke="url(#pf-art-deco)" stroke-width="2.4"/>
      <path d="M192 202 L176 202 L176 216 L162 216 L162 232" fill="none" stroke="url(#pf-art-deco)" stroke-width="2.4"/>
      <!-- Top & bottom Deco fan bursts -->
      <path d="M84 16 L100 3 L116 16 M91 16 L100 6 L109 16 M100 3 L100 16" fill="none" stroke="url(#pf-art-deco)" stroke-width="1.6"/>
      <path d="M84 224 L100 237 L116 224 M91 224 L100 234 L109 224 M100 237 L100 224" fill="none" stroke="url(#pf-art-deco)" stroke-width="1.6"/>
    `,
  },

  // ── Event & Holiday Frames (6) ───────────────────────────────────────────────
  {
    id: 'christmas-pine',
    group: 'event',
    studioCategory: 'Holidays',
    holidaySubcategory: 'Christmas',
    label: 'Christmas Pine & Ornaments',
    description: 'Evergreen pine boughs, holly berries, gold baubles & ribbon bow',
    cutoutShape: 'circle',
    defaultWidth: 194,
    defaultHeight: 194,
    photoInset: { top: 14, right: 14, bottom: 14, left: 14 },
    photoBorderRadius: '9999px',
    viewBox: '0 0 220 220',
    svgOverlay: `
      <defs>
        <linearGradient id="pf-xmas-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF5C8"/>
          <stop offset="45%" stop-color="#DFB84F"/>
          <stop offset="100%" stop-color="#9E7117"/>
        </linearGradient>
      </defs>
      <!-- Inner gold ring & layered evergreen pine boughs -->
      <circle cx="110" cy="110" r="79" fill="none" stroke="url(#pf-xmas-gold)" stroke-width="2.8"/>
      <circle cx="110" cy="110" r="89" fill="none" stroke="#18422C" stroke-width="12" stroke-dasharray="15 5" stroke-linecap="round"/>
      <circle cx="110" cy="110" r="93" fill="none" stroke="#256141" stroke-width="7.5" stroke-dasharray="10 10" stroke-linecap="round"/>
      <circle cx="110" cy="110" r="85" fill="none" stroke="#3B825B" stroke-width="5" stroke-dasharray="6 14" stroke-linecap="round"/>
      <!-- Gold Baubles -->
      <circle cx="186" cy="60" r="6.5" fill="url(#pf-xmas-gold)" stroke="#8A6112" stroke-width="1"/>
      <circle cx="34" cy="160" r="6.5" fill="url(#pf-xmas-gold)" stroke="#8A6112" stroke-width="1"/>
      <circle cx="184" cy="160" r="5.5" fill="url(#pf-xmas-gold)" stroke="#8A6112" stroke-width="1"/>
      <circle cx="36" cy="58" r="5.5" fill="url(#pf-xmas-gold)" stroke="#8A6112" stroke-width="1"/>
      <!-- Red Holly Berries -->
      <circle cx="198" cy="112" r="4" fill="#B91C1C"/><circle cx="194" cy="120" r="3.2" fill="#DC2626"/>
      <circle cx="22" cy="108" r="4" fill="#B91C1C"/><circle cx="26" cy="116" r="3.2" fill="#DC2626"/>
      <circle cx="148" cy="192" r="4" fill="#B91C1C"/><circle cx="140" cy="195" r="3.2" fill="#DC2626"/>
      <circle cx="74" cy="193" r="4" fill="#B91C1C"/><circle cx="82" cy="196" r="3.2" fill="#DC2626"/>
      <!-- Festive Crimson Ribbon Bow at Top -->
      <path d="M110 22 C96 8, 76 14, 84 28 C90 36, 102 30, 110 24 C118 30, 130 36, 136 28 C144 14, 124 8, 110 22 Z" fill="#B91C1C" stroke="#F6DF8E" stroke-width="1.3"/>
      <path d="M107 25 L95 42 L103 39 L109 27 Z M113 25 L125 42 L117 39 L111 27 Z" fill="#991B1B"/>
      <circle cx="110" cy="23" r="4.5" fill="#DC2626" stroke="#F6DF8E" stroke-width="1.2"/>
    `,
  },
  {
    id: 'nye-fireworks',
    group: 'event',
    studioCategory: 'Holidays',
    holidaySubcategory: "New Year's Eve",
    label: "New Year's Eve Fireworks",
    description: 'Champagne gold & silver starbursts with sleek arch border',
    cutoutShape: 'arch',
    defaultWidth: 174,
    defaultHeight: 214,
    photoInset: { top: 9, right: 9, bottom: 7, left: 9 },
    photoBorderRadius: '999px 999px 8px 8px',
    viewBox: '0 0 200 245',
    svgOverlay: `
      <defs>
        <linearGradient id="pf-nye-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF9DC"/>
          <stop offset="45%" stop-color="#E7C25B"/>
          <stop offset="100%" stop-color="#B18422"/>
        </linearGradient>
      </defs>
      <!-- Sleek Champagne Arch Border -->
      <path d="M16 230 L16 102 A84 84 0 0 1 184 102 L184 230 Z" fill="none" stroke="url(#pf-nye-gold)" stroke-width="3.2"/>
      <path d="M22 224 L22 103 A78 78 0 0 1 178 103 L178 224 Z" fill="none" stroke="#E2E8F0" stroke-width="1.1" stroke-opacity="0.8"/>
      <!-- Top-Left Gold Firework Starburst -->
      <g stroke="url(#pf-nye-gold)" stroke-width="1.7" stroke-linecap="round">
        <line x1="34" y1="34" x2="34" y2="12"/><line x1="34" y1="34" x2="34" y2="52"/>
        <line x1="34" y1="34" x2="14" y2="34"/><line x1="34" y1="34" x2="52" y2="34"/>
        <line x1="34" y1="34" x2="20" y2="20"/><line x1="34" y1="34" x2="48" y2="48"/>
        <line x1="34" y1="34" x2="48" y2="20"/><line x1="34" y1="34" x2="20" y2="48"/>
      </g>
      <circle cx="34" cy="34" r="3.5" fill="#FFFDF5"/>
      <!-- Top-Right Silver/Champagne Starburst -->
      <g stroke="#F1F5F9" stroke-width="1.6" stroke-linecap="round">
        <line x1="168" y1="36" x2="168" y2="18"/><line x1="168" y1="36" x2="168" y2="52"/>
        <line x1="168" y1="36" x2="150" y2="36"/><line x1="168" y1="36" x2="186" y2="36"/>
        <line x1="168" y1="36" x2="156" y2="24"/><line x1="168" y1="36" x2="180" y2="48"/>
        <line x1="168" y1="36" x2="180" y2="24"/><line x1="168" y1="36" x2="156" y2="48"/>
      </g>
      <circle cx="168" cy="36" r="3" fill="#FDE68A"/>
      <!-- Sparkles along Arch & Bottom Corners -->
      <path d="M100 4 L102.5 11 L109.5 13.5 L102.5 16 L100 23 L97.5 16 L90.5 13.5 L97.5 11 Z" fill="#FFF8DC"/>
      <path d="M18 220 L20 225 L25 227 L20 229 L18 234 L16 229 L11 227 L16 225 Z" fill="url(#pf-nye-gold)"/>
      <path d="M182 220 L184 225 L189 227 L184 229 L182 234 L180 229 L175 227 L180 225 Z" fill="#F1F5F9"/>
      <circle cx="62" cy="14" r="2.2" fill="#F6DF8E"/><circle cx="138" cy="14" r="2.2" fill="#FFFFFF"/>
    `,
  },
  {
    id: 'wedding-floral-arch',
    group: 'event',
    studioCategory: 'Weddings',
    label: 'Luxury Wedding Floral Arch',
    description: 'Ivory roses, eucalyptus leaves & delicate gold wire arch',
    cutoutShape: 'arch',
    defaultWidth: 176,
    defaultHeight: 216,
    photoInset: { top: 8, right: 8, bottom: 7, left: 8 },
    photoBorderRadius: '999px 999px 8px 8px',
    viewBox: '0 0 200 245',
    svgOverlay: `
      <defs>
        <linearGradient id="pf-wedding-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF7D9"/>
          <stop offset="50%" stop-color="#DFB852"/>
          <stop offset="100%" stop-color="#A67B1F"/>
        </linearGradient>
      </defs>
      <!-- Delicate Double Gold Wire Arch -->
      <path d="M16 230 L16 102 A84 84 0 0 1 184 102 L184 230 Z" fill="none" stroke="url(#pf-wedding-gold)" stroke-width="2.4"/>
      <path d="M21 225 L21 103 A79 79 0 0 1 179 103 L179 225 Z" fill="none" stroke="url(#pf-wedding-gold)" stroke-width="1" stroke-opacity="0.75"/>
      <!-- Eucalyptus Sprigs (Top-Left & Bottom-Right) -->
      <g fill="#6B8E78" stroke="#4D6E59" stroke-width="0.8">
        <ellipse cx="26" cy="56" rx="11" ry="5.5" transform="rotate(-38 26 56)"/>
        <ellipse cx="42" cy="36" rx="10" ry="5" transform="rotate(-18 42 36)"/>
        <ellipse cx="18" cy="76" rx="10" ry="5" transform="rotate(-68 18 76)"/>
        <ellipse cx="174" cy="198" rx="11" ry="5.5" transform="rotate(-35 174 198)"/>
        <ellipse cx="156" cy="222" rx="10" ry="5" transform="rotate(-12 156 222)"/>
        <ellipse cx="182" cy="176" rx="9" ry="4.8" transform="rotate(-70 182 176)"/>
      </g>
      <!-- Ivory Roses Cluster (Top-Left) -->
      <g>
        <circle cx="34" cy="46" r="12" fill="#FFFDF7" stroke="#E5D8C0" stroke-width="1.2"/>
        <path d="M28 46 C30 40, 38 40, 40 46 C38 51, 31 51, 30 47 C31 44, 36 44, 36 46" fill="none" stroke="#D1BA92" stroke-width="1.2"/>
        <circle cx="50" cy="30" r="8.5" fill="#FBF2E3" stroke="#E2CFAF" stroke-width="1"/>
        <circle cx="22" cy="64" r="7.5" fill="#FFFDF9" stroke="#E2CFAF" stroke-width="1"/>
      </g>
      <!-- Ivory Roses Cluster (Bottom-Right) -->
      <g>
        <circle cx="168" cy="212" r="12" fill="#FFFDF7" stroke="#E5D8C0" stroke-width="1.2"/>
        <path d="M162 212 C164 206, 172 206, 174 212 C172 217, 165 217, 164 213 C165 210, 170 210, 170 212" fill="none" stroke="#D1BA92" stroke-width="1.2"/>
        <circle cx="150" cy="226" r="8" fill="#FBF2E3" stroke="#E2CFAF" stroke-width="1"/>
        <circle cx="180" cy="194" r="7" fill="#FFFDF9" stroke="#E2CFAF" stroke-width="1"/>
      </g>
    `,
  },
  {
    id: 'baby-shower-clouds',
    group: 'event',
    studioCategory: 'Baby Shower',
    label: 'Baby Shower Clouds & Stars',
    description: 'Soft pastel clouds, twinkling gold stars & gentle scalloped border',
    cutoutShape: 'rounded',
    defaultWidth: 176,
    defaultHeight: 208,
    photoInset: { top: 9, right: 9, bottom: 11, left: 9 },
    photoBorderRadius: '18px',
    viewBox: '0 0 200 240',
    svgOverlay: `
      <defs>
        <linearGradient id="pf-baby-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF5C4"/>
          <stop offset="55%" stop-color="#E8C25A"/>
          <stop offset="100%" stop-color="#C99832"/>
        </linearGradient>
      </defs>
      <!-- Soft Scalloped Dotted Pastel Border -->
      <rect x="13" y="16" width="174" height="202" rx="20" fill="none" stroke="#F5E6C8" stroke-width="4.5" stroke-dasharray="2 9" stroke-linecap="round"/>
      <rect x="17" y="20" width="166" height="194" rx="17" fill="none" stroke="url(#pf-baby-gold)" stroke-width="1.6"/>
      <!-- Soft Pastel Cloud (Bottom-Left) -->
      <g fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.2">
        <circle cx="30" cy="212" r="13"/>
        <circle cx="46" cy="206" r="16"/>
        <circle cx="64" cy="213" r="12"/>
        <rect x="28" y="210" width="38" height="15" rx="7" stroke="none"/>
      </g>
      <!-- Soft Pastel Cloud (Bottom-Right) -->
      <g fill="#FFF7FA" stroke="#E2D4DF" stroke-width="1.2">
        <circle cx="144" cy="214" r="11"/>
        <circle cx="160" cy="208" r="15"/>
        <circle cx="174" cy="214" r="11"/>
        <rect x="142" y="212" width="34" height="13" rx="6" stroke="none"/>
      </g>
      <!-- Crescent Moon & Twinkling Gold Stars at Top -->
      <path d="M106 8 A12 12 0 1 0 116 26 A9.5 9.5 0 1 1 106 8 Z" fill="url(#pf-baby-gold)"/>
      <path d="M36 16 L38.5 22 L44.5 22 L39.5 25.5 L41.5 31.5 L36 28 L30.5 31.5 L32.5 25.5 L27.5 22 L33.5 22 Z" fill="url(#pf-baby-gold)"/>
      <path d="M164 18 L166 23 L171 23 L167 26 L168.5 31 L164 28 L159.5 31 L161 26 L157 23 L162 23 Z" fill="url(#pf-baby-gold)"/>
      <circle cx="66" cy="14" r="2.2" fill="#FDE68A"/>
      <circle cx="136" cy="14" r="2.2" fill="#FDE68A"/>
    `,
  },
  {
    id: 'quinceanera-tiara',
    group: 'event',
    studioCategory: 'Birthdays',
    label: 'Quinceañera Tiara & Blush Florals',
    description: 'Crystal & gold tiara crest with blush roses framing a royal arch',
    cutoutShape: 'arch',
    defaultWidth: 176,
    defaultHeight: 220,
    photoInset: { top: 13, right: 8, bottom: 7, left: 8 },
    photoBorderRadius: '999px 999px 8px 8px',
    viewBox: '0 0 200 250',
    svgOverlay: `
      <defs>
        <linearGradient id="pf-quince-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF7D6"/>
          <stop offset="40%" stop-color="#E7C15A"/>
          <stop offset="75%" stop-color="#A6761B"/>
          <stop offset="100%" stop-color="#F7E199"/>
        </linearGradient>
      </defs>
      <!-- Royal Double Arch -->
      <path d="M16 236 L16 112 A84 84 0 0 1 184 112 L184 236 Z" fill="none" stroke="url(#pf-quince-gold)" stroke-width="3"/>
      <path d="M22 230 L22 113 A78 78 0 0 1 178 113 L178 230 Z" fill="none" stroke="#F8C8D4" stroke-width="1.3"/>
      <!-- Sparkling Crystal & Gold Tiara Crest at Apex -->
      <path d="M68 34 L76 16 L88 26 L100 6 L112 26 L124 16 L132 34 Z" fill="url(#pf-quince-gold)" stroke="#FFF8DC" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M66 34 Q100 28 134 34" fill="none" stroke="#FFFDF5" stroke-width="2"/>
      <circle cx="100" cy="6" r="3" fill="#FFFFFF"/>
      <circle cx="76" cy="16" r="2.3" fill="#FFFFFF"/>
      <circle cx="124" cy="16" r="2.3" fill="#FFFFFF"/>
      <circle cx="100" cy="22" r="2.6" fill="#FDE8EE"/>
      <!-- Blush Roses on Left & Right Arch Curves -->
      <g>
        <circle cx="26" cy="196" r="11" fill="#F9C6D3" stroke="#D9829B" stroke-width="1.1"/>
        <path d="M21 196 C23 191, 29 191, 31 196 C29 200, 23 200, 22 197" fill="none" stroke="#C0647F" stroke-width="1.1"/>
        <circle cx="18" cy="214" r="8" fill="#FCE0E8" stroke="#D9829B" stroke-width="1"/>
        <circle cx="174" cy="196" r="11" fill="#F9C6D3" stroke="#D9829B" stroke-width="1.1"/>
        <path d="M169 196 C171 191, 177 191, 179 196 C177 200, 171 200, 170 197" fill="none" stroke="#C0647F" stroke-width="1.1"/>
        <circle cx="182" cy="214" r="8" fill="#FCE0E8" stroke="#D9829B" stroke-width="1"/>
      </g>
    `,
  },
  {
    id: 'birthday-balloons',
    group: 'event',
    studioCategory: 'Birthdays',
    label: 'Birthday Balloons & Confetti',
    description: 'Festive metallic balloons & colorful confetti ribbons',
    cutoutShape: 'rounded',
    defaultWidth: 176,
    defaultHeight: 208,
    photoInset: { top: 9, right: 9, bottom: 9, left: 9 },
    photoBorderRadius: '16px',
    viewBox: '0 0 200 240',
    svgOverlay: `
      <defs>
        <linearGradient id="pf-bday-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF5C4"/>
          <stop offset="50%" stop-color="#E5BC4F"/>
          <stop offset="100%" stop-color="#B0801B"/>
        </linearGradient>
      </defs>
      <!-- Rounded Celebration Frame -->
      <rect x="14" y="18" width="172" height="204" rx="18" fill="none" stroke="url(#pf-bday-gold)" stroke-width="3.2"/>
      <rect x="19" y="23" width="162" height="194" rx="14" fill="none" stroke="#FFFDF5" stroke-width="1.1" stroke-opacity="0.75"/>
      <!-- Top-Left Balloon Cluster -->
      <path d="M26 52 Q24 68 20 80 M42 46 Q42 62 34 76" fill="none" stroke="#F6DF8E" stroke-width="1.1"/>
      <ellipse cx="24" cy="34" rx="12" ry="15" fill="url(#pf-bday-gold)" stroke="#FFF8DC" stroke-width="1"/>
      <ellipse cx="42" cy="28" rx="11" ry="14" fill="#EC4899" stroke="#FBCFE8" stroke-width="1"/>
      <ellipse cx="16" cy="26" rx="4" ry="6" fill="rgba(255,255,255,0.45)"/>
      <!-- Bottom-Right Balloon Cluster -->
      <path d="M174 206 Q176 220 180 232" fill="none" stroke="#F6DF8E" stroke-width="1.1"/>
      <ellipse cx="174" cy="190" rx="12" ry="15" fill="#38BDF8" stroke="#E0F2FE" stroke-width="1"/>
      <ellipse cx="158" cy="202" rx="10.5" ry="13.5" fill="url(#pf-bday-gold)" stroke="#FFF8DC" stroke-width="1"/>
      <!-- Colorful Confetti Ribbons & Dots -->
      <rect x="164" y="14" width="10" height="4.5" rx="1.5" fill="#F472B6" transform="rotate(28 169 16)"/>
      <rect x="178" y="34" width="9" height="4" rx="1.5" fill="#FDE047" transform="rotate(-35 182 36)"/>
      <rect x="14" y="212" width="10" height="4.5" rx="1.5" fill="#38BDF8" transform="rotate(-24 19 214)"/>
      <rect x="34" y="222" width="9" height="4" rx="1.5" fill="#F472B6" transform="rotate(32 38 224)"/>
      <circle cx="144" cy="14" r="3" fill="#FDE047"/>
      <circle cx="98" cy="12" r="2.8" fill="#F472B6"/>
      <circle cx="60" cy="226" r="2.8" fill="#FDE047"/>
      <circle cx="122" cy="227" r="2.6" fill="#38BDF8"/>
    `,
  },
];

export const CLASSIC_PICTURE_FRAMES = BUILTIN_PICTURE_FRAMES.filter(
  (f) => f.group === 'classic'
);

export const EVENT_PICTURE_FRAMES = BUILTIN_PICTURE_FRAMES.filter(
  (f) => f.group === 'event'
);

export function getPictureFrameDef(
  presetId: PictureFramePresetId
): PictureFrameDef | null {
  if (presetId === 'custom') return null;
  const resolvedId = presetId === 'holiday-wreath' ? 'christmas-pine' : presetId;
  return BUILTIN_PICTURE_FRAMES.find((f) => f.id === resolvedId) ?? null;
}

export function getCustomFrameBorderRadius(
  shape: CustomFramePhotoShape = 'rounded'
): string {
  return (
    CUSTOM_FRAME_SHAPES.find((s) => s.id === shape)?.borderRadius ?? '16px'
  );
}
