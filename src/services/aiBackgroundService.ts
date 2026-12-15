import type { AspectRatioMode } from '../types/evite';
import { trackStudioEvent } from './analyticsService';

export type AiArtStyle =
  | 'Watercolor'
  | 'Minimalist Paper'
  | 'Luxury Foil & Velvet'
  | 'Botanical Line Art'
  | 'Festive Illustration';

export type AiComposition = 'Open Center' | 'Border Frame' | 'Corner Accents';

export const AI_ART_STYLES: AiArtStyle[] = [
  'Watercolor',
  'Minimalist Paper',
  'Luxury Foil & Velvet',
  'Botanical Line Art',
  'Festive Illustration',
];

export const AI_COLOR_MOODS: string[] = [
  'Midnight Navy & Gold',
  'Soft Ivory & Sage',
  'Blush & Rose Gold',
  'Burgundy & Brass',
  'Warm Terracotta',
  'Champagne Pearl',
];

export const AI_COMPOSITIONS: AiComposition[] = [
  'Open Center',
  'Border Frame',
  'Corner Accents',
];

export const MAX_FREE_AI_GENERATIONS = 2;
const CUSTOMER_QUOTA_KEY = 'iqc_ai_bg_gen_count';

export function getCustomerGenerationsUsed(): number {
  try {
    const raw = window.localStorage.getItem(CUSTOMER_QUOTA_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function getRemainingCustomerGenerations(): number {
  return Math.max(0, MAX_FREE_AI_GENERATIONS - getCustomerGenerationsUsed());
}

export function recordCustomerGenerationUsed(): number {
  const next = getCustomerGenerationsUsed() + 1;
  try {
    window.localStorage.setItem(CUSTOMER_QUOTA_KEY, String(next));
  } catch {
    // Ignore storage quota errors
  }
  return Math.max(0, MAX_FREE_AI_GENERATIONS - next);
}

export interface GenerateBackgroundRequest {
  theme: string;
  artStyle: AiArtStyle;
  colorMood: string;
  composition: AiComposition;
  aspectRatio: AspectRatioMode;
  mode: 'admin' | 'buyer';
}

export interface GenerateBackgroundResponse {
  imageUrl: string;
  provider?: string;
}

export async function generateAiBackground(
  req: GenerateBackgroundRequest
): Promise<GenerateBackgroundResponse> {
  trackStudioEvent('ai_generate', {
    category: 'AI Background',
    label: `${req.artStyle} (${req.aspectRatio})`,
  });
  const response = await fetch('/.netlify/functions/create-ai-bg', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');

  if (response.ok && isJson) {
    const data = (await response.json()) as { imageUrl?: string; provider?: string };
    if (data.imageUrl) {
      return { imageUrl: data.imageUrl, provider: data.provider };
    }
  }

  if (isJson) {
    const errData = (await response.json()) as { error?: string; status?: number };
    const statusLabel = errData.status || response.status;
    throw new Error(
      errData.error ||
        `Background generation failed (HTTP ${statusLabel}). Please try again.`
    );
  }

  throw new Error(
    `AI Background endpoint (/.netlify/functions/create-ai-bg) returned HTTP ${response.status}. Deploy to Netlify or run with \`netlify dev\` and set GEMINI_API_KEY.`
  );
}
