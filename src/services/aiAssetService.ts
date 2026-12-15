import type { CustomItemKind } from '../types/evite';
import { processCustomFrameImage } from '../utils/frameTransparency';
import { trackStudioEvent } from './analyticsService';
import {
  buildAssetStylePrompt,
  type AssetArtStyleId,
} from '../utils/assetArtStyles';

const STICKER_INTENT_PATTERN =
  /\b(santa|snowman|reindeer|elf|pumpkin|ghost|witch|turkey|bunny|easter egg|cupid|character|mascot|cartoon|animal|puppy|kitten|dog|cat|unicorn|dinosaur|mermaid|cake|cupcake|balloon|balloons|champagne glass|cocktail|martini|beer|taco|pizza|baby bottle|stroller|pacifier|rattle|teddy bear|graduation cap|diploma|speech bubble|emoji|smiley|face|person|bride|groom|couple|sticker)\b/i;

const ELEMENT_INTENT_PATTERN =
  /\b(divider|horizontal line|separator|filigree|corner bracket|ornamental border|page border|frame border|full background|wallpaper|scene background|card background|backdrop|texture background|structural line|flourish divider|art deco border)\b/i;

const PARTICLE_OVERLAY_INTENT_PATTERN =
  /\b(animated|falling|overlay|full\s*screen|fullscreen|particles?|drifting|floating|snowing|raining|shower|confetti\s+overlay)\b/i;

export function isParticleOverlayPrompt(prompt: string): boolean {
  return PARTICLE_OVERLAY_INTENT_PATTERN.test((prompt || '').trim());
}

export function sanitizeParticleSubjectPrompt(rawPrompt: string): string {
  const cleaned = (rawPrompt || '')
    .replace(
      /\b(animated|falling|drifting|floating|snowing|raining|looping|full[\s-]*screen|overlay|overlays|particles?|sprites?|effects?|background|across\s+the\s+card|on\s+screen)\b/gi,
      ' '
    )
    .replace(/[.,;:/|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || (rawPrompt || '').trim();
}

export interface ScopeCheckResult {
  allowed: boolean;
  isParticleIntent?: boolean;
  redirectTarget?: 'elements' | 'stickers';
  message?: string;
}

export function validateAiAssetPromptScope(
  agentKind: CustomItemKind,
  prompt: string
): ScopeCheckResult {
  const clean = prompt.trim();
  if (!clean) {
    return {
      allowed: false,
      message:
        agentKind === 'element'
          ? 'Describe a decorative element (e.g., "gold foil laurel wreath" or "pink teddy bear falling overlay").'
          : 'Describe a sticker (e.g., "clinking champagne glasses" or "cute birthday cake with candles").',
    };
  }

  const isParticleIntent = isParticleOverlayPrompt(clean);

  // Allow any subject in Elements AI when explicitly generating a falling particle overlay sprite
  if (agentKind === 'element' && !isParticleIntent && STICKER_INTENT_PATTERN.test(clean)) {
    return {
      allowed: false,
      redirectTarget: 'stickers',
      message:
        'That sounds like a Sticker! Switch to the Stickers tab to generate holiday icons, characters, party items, or speech bubbles (or include "falling overlay" to generate a particle sprite).',
    };
  }

  if (agentKind === 'sticker' && ELEMENT_INTENT_PATTERN.test(clean)) {
    return {
      allowed: false,
      redirectTarget: 'elements',
      message:
        'That sounds like a decorative Element! Switch to the Elements tab to generate ornamental dividers, borders, filigree corners, or particle sprites.',
    };
  }

  return { allowed: true, isParticleIntent };
}

export interface GeneratedAiAsset {
  name: string;
  transparentDataUrl: string;
  agentKind: CustomItemKind;
  isParticleIntent?: boolean;
}

export class AiAssetScopeError extends Error {
  redirectTarget?: 'elements' | 'stickers';
  constructor(message: string, redirectTarget?: 'elements' | 'stickers') {
    super(message);
    this.name = 'AiAssetScopeError';
    this.redirectTarget = redirectTarget;
  }
}

export interface GenerateAiAssetOptions {
  styleId?: AssetArtStyleId;
  customStyleText?: string;
  isRestyle?: boolean;
}

/**
 * Calls the category-locked Netlify AI Asset function (`create-ai-asset`) and
 * automatically runs corner-color background knockout on the returned image
 * so every generated element or sticker is 100% borderless and transparent.
 */
export async function generateCategoryLockedAiAsset(
  agentKind: CustomItemKind,
  prompt: string,
  options?: GenerateAiAssetOptions
): Promise<GeneratedAiAsset> {
  const isRestyle = Boolean(options?.isRestyle);
  const scope = isRestyle
    ? { allowed: Boolean(prompt.trim()), isParticleIntent: false }
    : validateAiAssetPromptScope(agentKind, prompt);
  if (!scope.allowed) {
    throw new AiAssetScopeError(
      scope.message || 'Prompt is outside this generator scope.',
      scope.redirectTarget
    );
  }

  const styleInfo = options?.styleId
    ? buildAssetStylePrompt(
        options.styleId,
        options.customStyleText ?? '',
        agentKind
      )
    : null;

  trackStudioEvent('ai_generate', {
    category: agentKind === 'sticker' ? 'AI Stickers' : 'AI Elements',
    label: isRestyle ? 'Restyle' : styleInfo?.styleLabel ?? prompt.trim().slice(0, 50),
  });
  let response: Response;
  try {
    response = await fetch('/.netlify/functions/create-ai-asset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentKind,
        prompt: prompt.trim(),
        styleDirective: styleInfo?.styleDirective ?? '',
        backdropDirective: styleInfo?.backdropDirective ?? '',
        isRestyle,
      }),
    });
  } catch {
    throw new Error(
      'Could not reach the AI generator endpoint. Please ensure the app is running on Netlify or `netlify dev`.'
    );
  }

  const data = (await response.json().catch(() => ({}))) as {
    imageUrl?: string;
    error?: string;
    redirectTarget?: 'elements' | 'stickers' | null;
    isParticleIntent?: boolean;
    cleanedSubject?: string;
  };

  if (response.status === 422 && data.error) {
    throw new AiAssetScopeError(data.error, data.redirectTarget ?? undefined);
  }

  if (!response.ok || !data.imageUrl) {
    throw new Error(
      data.error ||
        `AI ${agentKind === 'element' ? 'Element' : 'Sticker'} generator returned an error (${response.status}).`
    );
  }

  // Convert returned #FFFFFF-isolated PNG into a File and run automatic background knockout
  let transparentDataUrl = data.imageUrl;
  try {
    const res = await fetch(data.imageUrl);
    const blob = await res.blob();
    const tempFile = new File([blob], 'ai-asset.png', {
      type: blob.type || 'image/png',
    });
    const processed = await processCustomFrameImage(tempFile, true);
    transparentDataUrl = processed.dataUrl;
  } catch {
    // Fall back to raw returned image if knockout fails
  }

  const isParticleIntent = Boolean(data.isParticleIntent ?? scope.isParticleIntent);
  const rawName = (
    isParticleIntent
      ? data.cleanedSubject || sanitizeParticleSubjectPrompt(prompt)
      : prompt
  )
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 36);
  const baseTitle = rawName.replace(/\b\w/g, (ch) => ch.toUpperCase());
  const cleanTitle =
    isRestyle && styleInfo?.styleLabel
      ? `${baseTitle} (${styleInfo.styleLabel})`.slice(0, 48)
      : baseTitle;

  return {
    name: cleanTitle || (agentKind === 'element' ? 'AI Element' : 'AI Sticker'),
    transparentDataUrl,
    agentKind,
    isParticleIntent,
  };
}
