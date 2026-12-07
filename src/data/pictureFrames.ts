import type {
  CustomFramePhotoShape,
  PictureFramePresetId,
} from '../types/evite';

export interface PictureFrameDef {
  id: Exclude<PictureFramePresetId, 'custom'>;
  label: string;
  description: string;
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
  /** Optional background card behind the photo (e.g. Polaroid white cardstock) */
  cardBgClass?: string;
  /** Inline SVG overlay (viewBox 0 0 200 240 or 0 0 200 200) */
  viewBox: string;
  svgOverlay: string;
}

export const CUSTOM_FRAME_SHAPES: {
  id: CustomFramePhotoShape;
  label: string;
  borderRadius: string;
}[] = [
  { id: 'rectangle', label: 'Rectangle', borderRadius: '0px' },
  { id: 'rounded', label: 'Rounded', borderRadius: '16px' },
  { id: 'circle', label: 'Circle', borderRadius: '9999px' },
  { id: 'arch', label: 'Arch', borderRadius: '999px 999px 10px 10px' },
];

export const BUILTIN_PICTURE_FRAMES: PictureFrameDef[] = [
  {
    id: 'gold-ornate',
    label: 'Gold Foil Ornate',
    description: 'Double gold border with corner flourishes',
    defaultWidth: 168,
    defaultHeight: 204,
    photoInset: { top: 8, right: 9, bottom: 8, left: 9 },
    photoBorderRadius: '4px',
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
      <!-- Ornate Corner Flourishes -->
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
    label: 'Modern Circle',
    description: 'Circular photo mask + sleek metallic ring',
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
      <circle cx="100" cy="100" r="86" fill="none" stroke="url(#pf-modern-ring)" stroke-width="1.3" stroke-opacity="0.85"/>
    `,
  },
  {
    id: 'bridal-arch',
    label: 'Bridal Arch',
    description: 'Arch-top mask + thin elegant border',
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
    label: 'Classic Polaroid',
    description: 'White instant-camera border with bottom margin',
    defaultWidth: 168,
    defaultHeight: 202,
    photoInset: { top: 6.5, right: 7, bottom: 22, left: 7 },
    photoBorderRadius: '2px',
    cardBgClass: 'bg-[#FCFBF7] shadow-[0_12px_28px_-6px_rgba(0,0,0,0.42)]',
    viewBox: '0 0 200 240',
    svgOverlay: `
      <path d="M2 2 H198 V238 H2 Z M14 15.5 H186 V187 H14 Z" fill="#FCFBF7" fill-rule="evenodd"/>
      <rect x="2" y="2" width="196" height="236" rx="3" fill="none" stroke="rgba(15,28,46,0.22)" stroke-width="2"/>
      <rect x="14" y="15.5" width="172" height="171.5" rx="1.5" fill="none" stroke="rgba(15,28,46,0.18)" stroke-width="1.2"/>
    `,
  },
  {
    id: 'romantic-heart',
    label: 'Romantic Heart',
    description: 'Heart-shaped clip path + rose-gold rim',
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
    id: 'holiday-wreath',
    label: 'Holiday Wreath',
    description: 'Festive evergreen & gold circular wreath',
    defaultWidth: 192,
    defaultHeight: 192,
    photoInset: { top: 13, right: 13, bottom: 13, left: 13 },
    photoBorderRadius: '9999px',
    viewBox: '0 0 220 220',
    svgOverlay: `
      <defs>
        <linearGradient id="pf-wreath-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFF5C8"/>
          <stop offset="45%" stop-color="#DFB84F"/>
          <stop offset="100%" stop-color="#9E7117"/>
        </linearGradient>
      </defs>
      <!-- Inner gold ring -->
      <circle cx="110" cy="110" r="81" fill="none" stroke="url(#pf-wreath-gold)" stroke-width="2.6"/>
      <circle cx="110" cy="110" r="91" fill="none" stroke="#1E4D36" stroke-width="11" stroke-dasharray="14 6" stroke-linecap="round"/>
      <circle cx="110" cy="110" r="94" fill="none" stroke="#2D6A4A" stroke-width="7" stroke-dasharray="9 11" stroke-linecap="round"/>
      <circle cx="110" cy="110" r="87" fill="none" stroke="#3E825E" stroke-width="5" stroke-dasharray="6 14" stroke-linecap="round"/>
      <!-- Festive Red Berries & Gold Accents -->
      <circle cx="110" cy="18" r="4.5" fill="#B91C1C"/><circle cx="117" cy="20" r="3.2" fill="#DC2626"/>
      <circle cx="186" cy="58" r="4.2" fill="#B91C1C"/><circle cx="190" cy="65" r="3.2" fill="url(#pf-wreath-gold)"/>
      <circle cx="200" cy="128" r="4.2" fill="#B91C1C"/><circle cx="195" cy="135" r="3" fill="#DC2626"/>
      <circle cx="152" cy="192" r="4.5" fill="#B91C1C"/><circle cx="144" cy="196" r="3.4" fill="url(#pf-wreath-gold)"/>
      <circle cx="68" cy="192" r="4.2" fill="#B91C1C"/><circle cx="75" cy="196" r="3" fill="#DC2626"/>
      <circle cx="20" cy="126" r="4.4" fill="#B91C1C"/><circle cx="23" cy="118" r="3.2" fill="url(#pf-wreath-gold)"/>
      <circle cx="38" cy="56" r="4.2" fill="#B91C1C"/><circle cx="44" cy="50" r="3" fill="#DC2626"/>
      <!-- Top Gold Star Accent -->
      <path d="M110 8 L113 15 L120 15 L114.5 19.5 L116.5 26 L110 22 L103.5 26 L105.5 19.5 L100 15 L107 15 Z" fill="url(#pf-wreath-gold)"/>
    `,
  },
  {
    id: 'vintage-scallop',
    label: 'Vintage Scallop',
    description: 'Scalloped heirloom postage stamp edge',
    defaultWidth: 172,
    defaultHeight: 204,
    photoInset: { top: 9, right: 10, bottom: 9, left: 10 },
    photoBorderRadius: '4px',
    cardBgClass: 'bg-[#FAF3E3] shadow-[0_10px_24px_-8px_rgba(0,0,0,0.38)]',
    viewBox: '0 0 200 240',
    svgOverlay: `
      <rect x="6" y="6" width="188" height="228" fill="none" stroke="#C8A23A" stroke-width="5" stroke-dasharray="2 10" stroke-linecap="round"/>
      <rect x="16" y="17" width="168" height="206" rx="3" fill="none" stroke="#9E7B2F" stroke-width="1.5"/>
      <rect x="20" y="21" width="160" height="198" rx="2" fill="none" stroke="#9E7B2F" stroke-width="0.8" stroke-opacity="0.65"/>
    `,
  },
  {
    id: 'editorial-double',
    label: 'Editorial Double Rim',
    description: 'Minimalist offset double-line rectangle',
    defaultWidth: 168,
    defaultHeight: 200,
    photoInset: { top: 7, right: 7, bottom: 7, left: 7 },
    photoBorderRadius: '2px',
    viewBox: '0 0 200 240',
    svgOverlay: `
      <rect x="6" y="6" width="182" height="222" fill="none" stroke="#FBF4E8" stroke-width="2.2" stroke-opacity="0.92"/>
      <rect x="12" y="12" width="182" height="222" fill="none" stroke="#C8A23A" stroke-width="2"/>
    `,
  },
];

export function getPictureFrameDef(
  presetId: PictureFramePresetId
): PictureFrameDef | null {
  if (presetId === 'custom') return null;
  return BUILTIN_PICTURE_FRAMES.find((f) => f.id === presetId) ?? null;
}

export function getCustomFrameBorderRadius(
  shape: CustomFramePhotoShape = 'rounded'
): string {
  return (
    CUSTOM_FRAME_SHAPES.find((s) => s.id === shape)?.borderRadius ?? '16px'
  );
}
