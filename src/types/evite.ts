export type FontStyle =
  | 'serif'
  | 'cormorant'
  | 'libre-baskerville'
  | 'lora'
  | 'sans'
  | 'montserrat'
  | 'dm-sans'
  | 'raleway'
  | 'josefin-sans'
  | 'space-grotesk'
  | 'quicksand'
  | 'script'
  | 'alex-brush'
  | 'sacramento'
  | 'parisienne'
  | 'allura'
  | 'dancing-script'
  | 'pinyon-script'
  | 'cinzel'
  | 'abril'
  | 'poiret-one'
  | 'oswald'
  | 'fraunces'
  | 'bodoni'
  | 'caveat';

export type FontCategory = 'Serif' | 'Modern Sans' | 'Script' | 'Display';

import type {
  ElementMainCategory,
  HolidaySubcategory,
  StudioMainCategory,
} from '../data/categories';
import type { TextElementStyle } from '../utils/textElements';

export type { ElementMainCategory, HolidaySubcategory, StudioMainCategory };

export type TemplateCategory =
  | StudioMainCategory
  | 'Weddings & Bridal'
  | 'Baby Showers'
  | 'Dinner & Cocktail'
  | 'Minimalist';

export type AspectRatioMode = '5:7' | '7:5' | '9:16';

export type TextLayoutPreset =
  | 'none'
  | 'classic'
  | 'editorial-split'
  | 'modern-left'
  | 'arched-header'
  | 'ticket'
  | 'top-bottom-split'
  | 'monogram-crest'
  | 'asymmetric-cascade'
  | 'bold-poster-stack'
  | 'ribbon-badge';

export type TextEffectMode =
  | 'none'
  | 'gold'
  | 'rose-gold'
  | 'silver'
  | 'watercolor-wash'
  | 'neon-glow'
  | 'embossed-3d'
  | 'comic-pop'
  | 'glitter-stardust'
  | 'shadow'
  | 'letterpress'
  | 'glow'
  | 'outline';

export type MotionEffectPreset =
  | 'none'
  // Existing 5 + legacy 2 + custom
  | 'golden-confetti'
  | 'winter-snow'
  | 'blowing-ribbons'
  | 'rose-petals'
  | 'falling-stars'
  | 'champagne-bokeh'
  | 'foil-shimmer'
  | 'custom-sprite'
  // 17 New Built-In Category Overlays (22 total built-ins)
  | 'floating-hearts'
  | 'bats-embers'
  | 'autumn-leaves'
  | 'champagne-sparkles'
  | 'spring-blossoms'
  | 'gold-leaf-flakes'
  | 'champagne-bubbles'
  | 'eucalyptus-leaves'
  | 'floating-balloons'
  | 'metallic-streamers'
  | 'soap-bubbles'
  | 'drifting-feathers'
  | 'foil-confetti'
  | 'grad-caps'
  | 'fairy-lights'
  | 'luxury-gold-shimmer'
  | 'petals-light-dust';

export type ParticleMotionMode = 'fall' | 'rise' | 'float';

export interface ParticleTuningConfig {
  /** Speed multiplier (0.25 to 2.5, default 1.0) */
  speed: number;
  /** Density multiplier (0.2 to 2.0, default 1.0) */
  density: number;
  /** Optional solid hex tint color (null = original colors) */
  tintColor: string | null;
}

export type MotionEffectDensity = 'light' | 'medium' | 'festive';

export type CustomParticleMotionPattern =
  | 'gentle-fall'
  | 'flutter-tumble'
  | 'blowing-wind'
  | 'float-upward';

export interface CustomParticleConfig {
  id?: string;
  name: string;
  spriteUrl: string;
  motionPattern: CustomParticleMotionPattern;
  includeSparkles: boolean;
  /** Particle base size in preview px (12 - 56, default 26) */
  particleSize: number;
  /** Particle count (10 - 65, default 28) */
  particleDensity: number;
  /** Speed multiplier (0.5 - 2.0, default 1.0) */
  particleSpeed: number;
}

export interface SavedCustomParticleOverlay extends CustomParticleConfig {
  id: string;
  category: ElementMainCategory;
  subcategory?: HolidaySubcategory | null;
  isFeatured?: boolean;
  fromSupabase?: boolean;
}

export type BackgroundMediaType = 'image' | 'video' | 'gif';

export type TextBackdropStyle =
  | 'none'
  | 'frosted-glass'
  | 'radial-vignette'
  | 'solid-cardstock'
  | 'double-border';

export type BackdropCornerRadius = 'sharp' | 'rounded' | 'arch';

export type BorderFrameStyle =
  | 'none'
  | 'solid'
  | 'double'
  | 'dashed'
  | 'dotted'
  | 'corners'
  | 'inset-mat';

export type PhotoFilterPreset =
  | 'none'
  | 'bw'
  | 'vintage'
  | 'sepia'
  | 'airy'
  | 'moody';

export type PictureFramePresetId =
  | 'gold-ornate'
  | 'modern-circle'
  | 'bridal-arch'
  | 'classic-polaroid'
  | 'romantic-heart'
  | 'vintage-scallop'
  | 'editorial-double'
  | 'art-deco-gold'
  | 'christmas-pine'
  | 'nye-fireworks'
  | 'wedding-floral-arch'
  | 'baby-shower-clouds'
  | 'quinceanera-tiara'
  | 'birthday-balloons'
  | 'holiday-wreath'
  | 'custom';

export type CustomFramePhotoShape =
  | 'none'
  | 'circle'
  | 'oval'
  | 'arch'
  | 'rounded'
  | 'heart'
  | 'rectangle';

export interface SavedCustomFrame {
  id: string;
  name: string;
  imageUrl: string;
  silhouetteMaskUrl?: string;
  defaultShape: CustomFramePhotoShape;
  photoMaskScale?: number;
  category?: StudioMainCategory;
  subcategory?: HolidaySubcategory | null;
  isFeatured?: boolean;
  fromSupabase?: boolean;
  isLocalSaved?: boolean;
}

export interface FramePosition {
  /** Center X percentage of canvas (0-100) */
  x: number;
  /** Center Y percentage of canvas (0-100) */
  y: number;
  /** Frame width percentage of canvas (20-95) */
  width: number;
  /** Frame height percentage of canvas (20-95) */
  height: number;
}

export interface PlacedPhotoFrame {
  uid: string;
  presetId: PictureFramePresetId;
  /** Optional custom uploaded transparent PNG/SVG frame overlay */
  customFrameUrl?: string;
  /** Solid silhouette alpha mask PNG preventing photo bleed past irregular/circular frame rims */
  silhouetteMaskUrl?: string;
  /** Clip shape for photo inside a custom frame */
  customShape?: CustomFramePhotoShape;
  /** Inner photo mask scale percentage (50 - 100%, default 82%) */
  photoMaskScale?: number;
  /** Optional uploaded photo inside the frame */
  photoUrl?: string;
  /** Center X position on canvas (0-100%) */
  x: number;
  /** Center Y position on canvas (0-100%) */
  y: number;
  /** Optional explicit width percentage (from admin frame_position) */
  widthPct?: number;
  /** Optional explicit height percentage (from admin frame_position) */
  heightPct?: number;
  /** Frame scale multiplier (0.4 - 2.2) */
  scale: number;
  /** Photo zoom inside the frame (0.25 - 3) */
  photoZoom: number;
  /** Photo horizontal pan (-50 to 50%) */
  photoPanX: number;
  /** Photo vertical pan (-50 to 50%) */
  photoPanY: number;
  /** Photo rotation in degrees (-180 to 180, default 0) */
  photoRotation?: number;
  /** Flip photo horizontally */
  photoFlipX?: boolean;
  /** Flip photo vertically */
  photoFlipY?: boolean;
  /** Quick photo filter preset */
  photoFilter?: PhotoFilterPreset;
  /** Photo brightness percentage (50 - 150, default 100) */
  photoBrightness?: number;
  /** Photo contrast percentage (50 - 150, default 100) */
  photoContrast?: number;
  /** Photo saturation percentage (0 - 200, default 100) */
  photoSaturation?: number;
  /** Frame rotation in degrees (-180 to 180, default 0) */
  frameRotation?: number;
  /** Frame opacity percentage (10 - 100, default 100) */
  frameOpacity?: number;
  /** Enable subtle color tint overlay on the frame */
  frameTintEnabled?: boolean;
  /** Solid hex color for frame tint */
  frameTintColor?: string;
  /** Enable frame drop shadow */
  frameShadowEnabled?: boolean;
  /** Frame drop shadow blur in px (0 - 36, default 14) */
  frameShadowBlur?: number;
  /** Frame drop shadow opacity percentage (0 - 100, default 45) */
  frameShadowOpacity?: number;
  /** Enable frame outer glow */
  frameGlowEnabled?: boolean;
  /** Frame outer glow radius in px (2 - 32, default 12) */
  frameGlowSize?: number;
  /** Solid hex color for frame outer glow */
  frameGlowColor?: string;
  /** Lock frame position on canvas to prevent accidental dragging */
  locked?: boolean;
  /** Layer stacking order relative to invitation text */
  layerOrder?: 'behind-text' | 'above-text';
  /** True when auto-attached from a template's default_frame_id */
  fromTemplate?: boolean;
}

export type TextBackdropMode = 'auto' | 'soft' | 'none';

export type TextSuiteAlign = 'auto' | 'left' | 'center' | 'right';
export type TextSuiteTransform = 'none' | 'uppercase' | 'capitalize';
export type TextSuiteTarget = 'headline' | 'body' | 'accent';

export interface TextTargetStyle {
  /** Letter spacing in em (-0.05 to 0.35, default 0) */
  letterSpacing: number;
  /** Line height multiplier (0.9 to 2.0) */
  lineHeight: number;
  textAlign: TextSuiteAlign;
  textTransform: TextSuiteTransform;
  outlineEnabled: boolean;
  /** Outline stroke width in px (0.5 to 4) */
  outlineWidth: number;
  outlineColor: string;
  shadowEnabled: boolean;
  /** Drop shadow blur in px (0 to 24) */
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  /** Drop shadow opacity (0 to 1) */
  shadowOpacity: number;
  shadowColor: string;
  /** Optional curved/arched text intensity (-100 downward smile to +100 upward rainbow arch, 0 = flat) */
  curveAmount?: number;
}

export interface TextSuiteConfig {
  headline: TextTargetStyle;
  body: TextTargetStyle;
  accent: TextTargetStyle;
}

export interface HiddenEventFields {
  title?: boolean;
  dateTime?: boolean;
  location?: boolean;
  details?: boolean;
}

export interface CustomTextBox {
  id: string;
  text: string;
  /** Center X percentage on card (6 - 94) */
  x: number;
  /** Center Y percentage on card (6 - 94) */
  y: number;
  /** Box width percentage of card (20 - 95) */
  width: number;
  fontFamily: FontStyle;
  /** Font size in preview px (10 - 96) */
  fontSize: number;
  /** Font weight (100 - 900) */
  fontWeight: number;
  /** Solid #hex or custom gradient string */
  color: string;
  letterSpacing: number;
  lineHeight: number;
  textAlign: 'left' | 'center' | 'right';
  textTransform: TextSuiteTransform;
  outlineEnabled: boolean;
  outlineWidth: number;
  outlineColor: string;
  shadowEnabled: boolean;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  shadowOpacity: number;
  shadowColor: string;
  rotation?: number;
  /** Optional curved/arched text intensity (-100 to +100, default 0) */
  curveAmount?: number;
  /** Optional artistic text finish applied to this custom text box */
  textEffect?: TextEffectMode;
}

export type ElementArtStyle =
  | 'Retro'
  | 'Vintage'
  | 'Comic Book'
  | 'Boho'
  | 'Art Deco'
  | 'Minimalist';

export type StickerCategory =
  | 'Dividers'
  | 'Badges & Stamps'
  | 'Holidays'
  | 'Weddings'
  | 'Birthdays'
  | 'Baby & Kids';

export type ElementFinish =
  | 'solid'
  | 'gold-foil'
  | 'rose-gold-foil'
  | 'silver-foil'
  | 'emboss'
  | 'soft-glow'
  | 'paper-blend';

export type ElementAnimationPreset =
  | 'none'
  | 'float'
  | 'twinkle'
  | 'pulse'
  | 'sway'
  | 'spin'
  | 'bounce';

export type ElementMediaType = 'svg' | 'image' | 'gif' | 'video';

export type CustomItemKind = 'element' | 'sticker';

export interface SavedCustomElement {
  id: string;
  name: string;
  elementUrl: string;
  mediaType: ElementMediaType;
  itemKind: CustomItemKind;
  category: ElementMainCategory;
  subcategory?: HolidaySubcategory | null;
  defaultAnimation: ElementAnimationPreset;
  isFeatured?: boolean;
  fromSupabase?: boolean;
}

export interface PlacedElement {
  uid: string;
  stickerId: string;
  /** Optional custom image/SVG/GIF/video sticker URL (Supabase or buyer-uploaded) */
  customUrl?: string;
  /** Display name for custom uploaded stickers */
  customLabel?: string;
  /** Media type for custom stickers (svg, image, gif, video) */
  mediaType?: ElementMediaType;
  /** Percentage from left edge of canvas (0-100) */
  x: number;
  /** Percentage from top edge of canvas (0-100) */
  y: number;
  /** Scale multiplier (0.4 - 2.4) */
  scale: number;
  /** Degrees (-180 to 180) */
  rotation: number;
  color: string;
  /** Opacity (0.1 - 1) */
  opacity: number;
  /** Visual finish (solid, metallic foil, emboss, glow, paper blend) */
  finish?: ElementFinish;
  /** Optional buyer-edited text inside editable badges / speech bubbles */
  customText?: string;
  /** Per-element animation preset */
  animation?: ElementAnimationPreset;
  /** Animation speed multiplier (0.5 - 2.0, default 1.0) */
  animationSpeed?: number;
  /** Animation intensity percentage (25 - 150, default 100) */
  animationIntensity?: number;
}

export interface StudioStyleConfig {
  aspectRatio: AspectRatioMode;
  /** Background dark overlay dimmer (0 - 50 %) */
  bgDimmer: number;
  /** Background zoom percentage (100 - 200 %) */
  bgZoom: number;
  /** Background horizontal pan offset (-50 - 50 %) */
  bgPanX: number;
  /** Background vertical pan offset (-50 - 50 %) */
  bgPanY: number;
  layoutPreset: TextLayoutPreset;
  bodyFontStyle: FontStyle;
  /** Title scale percentage (70 - 200) */
  titleSize: number;
  /** Body scale percentage (80 - 200) */
  bodySize: number;
  /** Headline font weight / boldness (100 - 900, step 50, default 500) */
  headlineWeight: number;
  /** Body font weight / boldness (100 - 900, step 50, default 500) */
  bodyWeight: number;
  /** Letter spacing in em (-0.04 to 0.2) */
  letterSpacing: number;
  /** Line height multiplier (1.1 to 2.0) */
  lineHeight: number;
  /** Horizontal text offset percentage (-45 to 45, default 0) */
  textOffsetX: number;
  /** Vertical text offset percentage (-45 to 45, default 0) */
  textOffsetY: number;
  /** Legacy vertical text offset in px (retained for backward compatibility with older drafts) */
  verticalOffset?: number;
  /** When true, Headline, Accent, and Body render & drag as independent layers */
  isTextUnlinked?: boolean;
  /** Per-element style/offset override for Headline when unlinked */
  headlineStyle?: TextElementStyle;
  /** Per-element style/offset override for Accent when unlinked */
  accentStyle?: TextElementStyle;
  /** Per-element style/offset override for Body when unlinked */
  bodyStyle?: TextElementStyle;
  /** Optional show/hide flags for built-in event copy fields */
  hiddenFields?: HiddenEventFields;
  /** Phase 1 Full Text Suite per-target spacing, alignment, case, outline & shadow */
  textSuite?: TextSuiteConfig;
  /** Freeform draggable Custom Text Boxes placed on the invitation card */
  customTextBoxes?: CustomTextBox[];
  textEffect: TextEffectMode;
  /** Effect intensity (0 - 100 %) */
  effectIntensity: number;
  /** Optional 4-second loopable motion graphics overlay */
  motionEffect: MotionEffectPreset;
  /** Particle density / intensity for animated falling overlays */
  motionDensity?: MotionEffectDensity;
  /** Live Speed (0.25-2.5), Density (0.2-2.0), and Tint tuning for active particle overlay */
  motionTuning?: ParticleTuningConfig;
  /** Active custom sprite particle overlay configuration (when motionEffect === 'custom-sprite') */
  customParticle?: CustomParticleConfig | null;
  backdropStyle: TextBackdropStyle;
  backdropColor: string;
  /** Backdrop opacity (0 - 100 %) */
  backdropOpacity: number;
  backdropRadius: BackdropCornerRadius;
  /** Backdrop inner padding in px (12 - 48) */
  backdropPadding: number;
  headlineColor: string;
  bodyColor: string;
  accentColor: string;
  frameColor: string;
  borderFrame: BorderFrameStyle;
  /** Outer card border line thickness in px (1 - 12, default 2) */
  borderWidth?: number;
  /** Outer card border inset margin in px (4 - 36, default 14) */
  borderInset?: number;
  /** Outer card border corner radius in px (0 - 40, default 12) */
  borderRadius?: number;
  photoFrames: PlacedPhotoFrame[];
  elements: PlacedElement[];
}

export interface EviteTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  subcategory?: HolidaySubcategory | null;
  isFeatured?: boolean;
  imageUrl: string;
  defaultTextColor: string;
  defaultFontStyle?: FontStyle;
  defaultLayout?: TextLayoutPreset;
  headlineFont?: FontStyle;
  bodyFont?: FontStyle;
  headlineColor?: string;
  bodyColor?: string;
  accentColor?: string;
  defaultEffect?: TextEffectMode;
  recommendedBackdrop: TextBackdropMode;
  aspectRatio?: AspectRatioMode;
  mediaType?: BackgroundMediaType;
  defaultFrameId?: PictureFramePresetId | null;
  customFrameUrl?: string | null;
  frameShape?: CustomFramePhotoShape | null;
  frameMaskScale?: number | null;
  framePosition?: FramePosition | null;
  isCustom?: boolean;
  isLocalSaved?: boolean;
  fromSupabase?: boolean;
}

/**
 * Core persistence model mapped to `public.evites` in Supabase
 * and verified by the Netlify Stripe webhook.
 */
export interface EviteDesign {
  id: string;
  templateId: string;
  title: string;
  dateTime: string;
  location: string;
  details: string;
  fontStyle: FontStyle;
  textColor: string;
  isPaid: boolean;
  styleConfig: StudioStyleConfig;
  createdAt?: string;
  updatedAt?: string;
}

export interface FontStyleOption {
  id: FontStyle;
  label: string;
  category: FontCategory;
  googleFamily: string;
  titleFontFamily: string;
  bodyFontFamily: string;
  isScript?: boolean;
  preloaded?: boolean;
  titleTrackingClass?: string;
}

export interface ColorSwatch {
  label: string;
  value: string;
}

export interface ColorThemePreset {
  id: string;
  label: string;
  headlineColor: string;
  accentColor: string;
  bodyColor: string;
  frameColor: string;
}
