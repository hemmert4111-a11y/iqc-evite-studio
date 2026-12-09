const JSON_HEADERS = {
  'Content-Type': 'application/json',
};

// Strict scope-check regexes so Elements AI only generates decorative structural elements
// and Stickers AI only generates expressive die-cut invitation stickers.
const STICKER_INTENT_PATTERN =
  /\b(santa|snowman|reindeer|elf|pumpkin|ghost|witch|turkey|bunny|easter egg|cupid|character|mascot|cartoon|animal|puppy|kitten|dog|cat|unicorn|dinosaur|mermaid|cake|cupcake|balloon|balloons|champagne glass|cocktail|martini|beer|taco|pizza|baby bottle|stroller|pacifier|rattle|teddy bear|graduation cap|diploma|speech bubble|emoji|smiley|face|person|bride|groom|couple|sticker)\b/i;

const ELEMENT_INTENT_PATTERN =
  /\b(divider|horizontal line|separator|filigree|corner bracket|ornamental border|page border|frame border|full background|wallpaper|scene background|card background|backdrop|texture background|structural line|flourish divider|art deco border)\b/i;

function checkScope(agentKind, userPrompt) {
  const clean = (userPrompt || '').trim();
  if (!clean) {
    return {
      allowed: false,
      message:
        agentKind === 'element'
          ? 'Please describe a decorative element (e.g., "gold foil laurel wreath" or "art deco filigree divider").'
          : 'Please describe a sticker (e.g., "champagne flutes clinking" or "cute birthday cake with candles").',
    };
  }

  if (agentKind === 'element' && STICKER_INTENT_PATTERN.test(clean)) {
    return {
      allowed: false,
      redirectTarget: 'stickers',
      message:
        'That sounds like an expressive Sticker! Please switch to the Stickers tab to generate holiday icons, characters, party items, or speech bubbles.',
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

  return { allowed: true };
}

function buildStrictAssetPrompt(agentKind, userPrompt) {
  if (agentKind === 'element') {
    return [
      `Isolated single decorative fine-stationery invitation design element ONLY: ${userPrompt}.`,
      'Strictly ornamental structural graphic (metallic foil divider, filigree corner, laurel wreath, starburst, ribbon flourish, geometric accent, or particle sprite).',
      'Centered with generous white margins on a 100% pure solid flat #FFFFFF white background, crisp clean silhouette edges, zero drop shadow on the background.',
      'Strictly NO text, NO words, NO letters, NO numbers, NO people, NO characters, NO faces, NO full-card scenes, NO watermarks.',
    ].join(' ');
  }

  return [
    `Isolated single die-cut borderless invitation sticker illustration ONLY: ${userPrompt}.`,
    'Expressive celebratory graphic or festive party icon with polished illustration detail and crisp clean outer silhouette edges.',
    'Centered with generous white margins on a 100% pure solid flat #FFFFFF white background, zero drop shadow on the background.',
    'Strictly NO full-page background scene, NO page borders, NO rectangular card frame, NO watermarks.',
  ].join(' ');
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

  const scope = checkScope(agentKind, prompt);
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
    const strictPrompt = buildStrictAssetPrompt(agentKind, prompt);
    const { base64, mimeType } = await callGeminiAssetApi(apiKey, strictPrompt);
    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        imageUrl: `data:${mimeType};base64,${base64}`,
        agentKind,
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
