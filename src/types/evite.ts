export type FontStyle =
  | 'serif'
  | 'sans'
  | 'script'
  | 'cormorant'
  | 'cinzel'
  | 'abril'
  | 'fraunces'
  | 'libre-baskerville'
  | 'bodoni'
  | 'lora'
  | 'alex-brush'
  | 'allura'
  | 'dancing-script'
  | 'parisienne'
  | 'sacramento'
  | 'pinyon-script'
  | 'caveat'
  | 'montserrat'
  | 'josefin-sans'
  | 'quicksand';

export type TextBackdropMode = 'auto' | 'soft' | 'none';

export interface EviteTemplate {
  id: string;
  name: string;
  imageUrl: string;
  defaultTextColor: string;
  recommendedBackdrop: TextBackdropMode;
  isCustom?: boolean;
}

/**
 * Core persistence model designed to map 1:1 to a Supabase table row
 * or Cloud Firestore document, and to be verified by a Stripe webhook.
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
  createdAt?: string;
  updatedAt?: string;
}

export interface FontStyleOption {
  id: FontStyle;
  label: string;
  category: 'Classic Serif' | 'Calligraphy & Script' | 'Luxury & Vintage' | 'Modern Sans';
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
