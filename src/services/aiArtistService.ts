import type { AspectRatioMode } from '../types/evite';
import { processCustomFrameImage } from '../utils/frameTransparency';
import { trackStudioEvent } from './analyticsService';

export type AiArtistMode = 'enhance' | 'sketch' | 'stylize-text';

export async function runAiStylizeText(params: {
  text: string;
  style: string;
  aspectRatio: AspectRatioMode;
}): Promise<string> {
  const cleanText = params.text.trim();
  if (!cleanText) {
    throw new Error('Please type text first before stylizing.');
  }

  trackStudioEvent('ai_generate', {
    category: 'AI Artist Pad',
    label: 'Stylize Text',
  });
  let response: Response;
  try {
    response = await fetch('/.netlify/functions/create-ai-artist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'stylize-text',
        text: cleanText,
        prompt: params.style.trim() || 'Liquid Gold Foil & Fine Calligraphy',
        aspectRatio: params.aspectRatio,
      }),
    });
  } catch {
    throw new Error(
      'Could not reach the AI Stylize Text endpoint. Please run on Netlify or `netlify dev`.'
    );
  }

  const data = (await response.json().catch(() => ({}))) as {
    imageUrl?: string;
    error?: string;
  };

  if (!response.ok || !data.imageUrl) {
    throw new Error(
      data.error || `AI Stylize Text returned an error (${response.status}).`
    );
  }

  // Auto-knockout pure #FFFFFF background so the AI lettering graphic is 100% transparent
  try {
    const res = await fetch(data.imageUrl);
    const blob = await res.blob();
    const tempFile = new File([blob], 'ai-text-art.png', {
      type: blob.type || 'image/png',
    });
    const processed = await processCustomFrameImage(tempFile, true);
    return processed.dataUrl;
  } catch {
    return data.imageUrl;
  }
}

export async function runAiArtistAssistant(params: {
  mode: AiArtistMode;
  prompt: string;
  aspectRatio: AspectRatioMode;
  drawingDataUrl?: string;
  knockoutWhiteBg?: boolean;
}): Promise<string> {
  const cleanPrompt = params.prompt.trim();
  if (!cleanPrompt) {
    throw new Error(
      params.mode === 'enhance'
        ? 'Enter a style prompt (e.g., "watercolor floral illustration" or "metallic gold line art").'
        : 'Enter a subject to generate clean line art to color.'
    );
  }

  trackStudioEvent('ai_generate', {
    category: 'AI Artist Pad',
    label: 'Stylize Text',
  });
  let response: Response;
  try {
    response = await fetch('/.netlify/functions/create-ai-artist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: params.mode,
        prompt: cleanPrompt,
        aspectRatio: params.aspectRatio,
        drawingDataUrl: params.drawingDataUrl,
      }),
    });
  } catch {
    throw new Error(
      'Could not reach the AI Artist endpoint. Please run on Netlify or `netlify dev`.'
    );
  }

  const data = (await response.json().catch(() => ({}))) as {
    imageUrl?: string;
    error?: string;
  };

  if (!response.ok || !data.imageUrl) {
    throw new Error(
      data.error || `AI Artist Assistant returned an error (${response.status}).`
    );
  }

  if (params.knockoutWhiteBg) {
    try {
      const res = await fetch(data.imageUrl);
      const blob = await res.blob();
      const tempFile = new File([blob], 'ai-artist.png', {
        type: blob.type || 'image/png',
      });
      const processed = await processCustomFrameImage(tempFile, true);
      return processed.dataUrl;
    } catch {
      return data.imageUrl;
    }
  }

  return data.imageUrl;
}
