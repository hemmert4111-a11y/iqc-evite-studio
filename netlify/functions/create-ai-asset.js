const JSON_HEADERS = {
  'Content-Type': 'application/json',
};

// Strict scope-check regexes so Elements AI only generates decorative structural elements
// and Stickers AI only generates expressive die-cut invitation stickers.
const STICKER_INTENT_PATTERN =
  /\b(santa|snowman|reindeer|elf|pumpkin|ghost|witch|turkey|bunny|easter egg|cupid|character|mascot|cartoon|animal|puppy|kitten|dog|cat|unicorn|dinosaur|mermaid|cake|cupcake|balloon|balloons|champagne glass|cocktail|martini|beer|taco|pizza|baby bottle|stroller|pacifier|rattle|teddy bear|graduation cap|diploma|speech bubble|emoji|smiley|face|person|bride|groom|couple|sticker)\b/i;

const ELEMENT_INTENT_PATTERN =
  /\b(divider|horizontal line|separator|filigree|corner bracket|ornamental border|page border|frame border|full background|wallpaper|scene background|card background|backdrop|texture background|structural line|flourish divider|art deco border)\b/i;

// Detect when a user is asking for a falling/particle overlay sprite
const PARTICLE_OVERLAY_INTENT_PATTERN =
  /\b(animated|falling|overlay|full\s*screen|fullscreen|particles?|drifting|floating|snowing|raining|shower|confetti\s+overlay)\b/i;

/**
 * Strips layout/motion filler words (like "animated", "falling overlay",
 * "full screen", "particles") so Gemini generates a single clean, centered,
 * isolated illustration of the actual subject (e.g., "pink teddy bear").
 */
function sanitizeParticleSubjectPrompt(rawPrompt) {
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

function checkScope(agentKind, userPrompt) {
  const clean = (userPrompt || '').trim();
  if (!clean) {
    return {
      allowed: false,
      message:
        agentKind === 'element'
          ? 'Please describe a decorative element (e.g., "gold foil laurel wreath" or "pink teddy bear falling overlay").'
          : 'Please describe a sticker (e.g., "champagne flutes clinking" or "cute birthday cake with candles").',
    };
  }

  const isParticleIntent = PARTICLE_OVERLAY_INTENT_PATTERN.test(clean);

  // Allow any subject in Elements AI when the user explicitly requests a falling/particle overlay sprite
  if (agentKind === 'element' && !isParticleIntent && STICKER_INTENT_PATTERN.test(clean)) {
    return {
      allowed: false,
      redirectTarget: 'stickers',
      message:
        'That sounds like an expressive Sticker! Please switch to the Stickers tab to generate holiday icons, characters, party items, or speech bubbles (or include "falling overlay" to generate a particle sprite).',
    };
  }

  if (agentKind === 'sticker' && ELEMENT_INTENT_PATTERN.test(clean)) {
    return {
      allowed: false,
      redirectTarget: 'elements',
      message:
        'That sounds like a structural Element or divider! Please switch to the Elements tab to generate ornamental dividers, borders, filigree corners, or particle sprites.',
    };
  }

  return { allowed: true, isParticleIntent };
}

function buildStrictAssetPrompt(
  agentKind,
  userPrompt,
  isParticleIntent = false,
  styleDirective = '',
  backdropDirective = ''
) {
  const subject = isParticleIntent
    ? sanitizeParticleSubjectPrompt(userPrompt)
    : userPrompt;
  const cleanStyle = (styleDirective || '').trim();
  const cleanBackdrop =
    (backdropDirective || '').trim() ||
    'Centered with generous white margins on a 100% pure solid flat #FFFFFF white background, crisp clean silhouette edges, zero drop shadow on the background.';

  if (isParticleIntent) {
    return [
      `Single isolated illustrated graphic sprite of ONE ${subject}, designed to be tiled as a falling particle overlay.`,
      cleanStyle,
      'Draw ONLY ONE single centered subject (not a pattern, not a scattered grid, not an abstract icon, not a full card scene).',
      cleanBackdrop,
      'Strictly NO text, NO words, NO letters, NO numbers, NO watermarks, NO rectangular borders.',
    ]
      .filter(Boolean)
      .join(' ');
  }

  if (agentKind === 'element') {
    return [
      `Isolated single decorative fine-stationery invitation design element ONLY: ${subject}.`,
      cleanStyle ||
        'Strictly ornamental structural graphic (metallic foil divider, filigree corner, laurel wreath, starburst, ribbon flourish, geometric accent, or particle sprite).',
      cleanBackdrop,
      'Strictly NO text, NO words, NO letters, NO numbers, NO people, NO characters, NO faces, NO full-card scenes, NO watermarks.',
    ]
      .filter(Boolean)
      .join(' ');
  }

  return [
    `Isolated single die-cut borderless invitation sticker illustration ONLY: ${subject}.`,
    cleanStyle ||
      'Expressive celebratory graphic or festive party icon with polished illustration detail and crisp clean outer silhouette edges.',
    cleanBackdrop,
    'Strictly NO full-page background scene, NO page borders, NO rectangular card frame, NO watermarks.',
  ]
    .filter(Boolean)
    .join(' ');
}

async function callGeminiAssetApi(apiKey, prompt) {
  const model = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const makeRequest = (includeImageConfig) =>
    fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: includeImageConfig
          ? {
              responseModalities: ['IMAGE'],
              imageConfig: { aspectRatio: '1:1' },
            }
          : {
              responseModalities: ['IMAGE'],
            },
      }),
    });

  let response = await makeRequest(true);
  if (response.status === 400) {
    response = await makeRequest(false);
  }

  if (!response.ok) {
    const errText = await response.text();
    let parsedMessage = errText.slice(0, 400);
    try {
      const errJson = JSON.parse(errText);
      if (errJson?.error?.message) {
        parsedMessage = errJson.error.message;
      }
    } catch {
      // Keep raw response
    }
    const apiErr = new Error(`Gemini API error (${response.status}): ${parsedMessage}`);
    apiErr.statusCode = response.status;
    throw apiErr;
  }

  const data = await response.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const imagePart = parts.find((part) => part?.inlineData?.data);

  if (!imagePart?.inlineData?.data) {
    throw new Error('Gemini API did not return an image. Please try a different prompt.');
  }

  return {
    base64: imagePart.inlineData.data,
    mimeType: imagePart.inlineData.mimeType || 'image/png',
  };
}

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.IMAGE_GEN_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: 'GEMINI_API_KEY is not configured in Netlify Environment Variables.',
      }),
    };
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Invalid JSON request body.' }),
    };
  }

  const agentKind = body.agentKind === 'sticker' ? 'sticker' : 'element';
  const prompt =
    typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 160) : '';
  const styleDirective =
    typeof body.styleDirective === 'string'
      ? body.styleDirective.trim().slice(0, 360)
      : '';
  const backdropDirective =
    typeof body.backdropDirective === 'string'
      ? body.backdropDirective.trim().slice(0, 220)
      : '';
  const isRestyle = Boolean(body.isRestyle);

  const scope = isRestyle
    ? { allowed: Boolean(prompt), isParticleIntent: false, message: 'Missing asset subject.' }
    : checkScope(agentKind, prompt);
  if (!scope.allowed) {
    return {
      statusCode: 422,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: scope.message,
        redirectTarget: scope.redirectTarget || null,
      }),
    };
  }

  try {
    const isParticleIntent = Boolean(scope.isParticleIntent);
    const cleanedSubject = isParticleIntent
      ? sanitizeParticleSubjectPrompt(prompt)
      : prompt;
    const strictPrompt = buildStrictAssetPrompt(
      agentKind,
      prompt,
      isParticleIntent,
      styleDirective,
      backdropDirective
    );
    const { base64, mimeType } = await callGeminiAssetApi(apiKey, strictPrompt);
    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        imageUrl: `data:${mimeType};base64,${base64}`,
        agentKind,
        isParticleIntent,
        cleanedSubject,
      }),
    };
  } catch (err) {
    const statusCode =
      typeof err?.statusCode === 'number' && err.statusCode >= 400 && err.statusCode < 600
        ? err.statusCode
        : 500;
    return {
      statusCode,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error:
          err instanceof Error
            ? err.message
            : 'AI generation failed. Please try again.',
      }),
    };
  }
};
