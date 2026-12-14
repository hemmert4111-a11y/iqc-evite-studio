const JSON_HEADERS = {
  'Content-Type': 'application/json',
};

const VALID_CATEGORIES = [
  'Holidays',
  'Weddings',
  'Birthdays',
  'Baby Shower',
  'Graduation',
  'Custom',
];

const VALID_HOLIDAYS = [
  'Christmas',
  "New Year's Eve",
  "Valentine's Day",
  'Easter',
  "Mother's Day",
  "Father's Day",
  'Fourth of July',
  'Halloween',
  'Thanksgiving',
  'Lunar New Year',
  'Mardi Gras',
  "Galentine's Day",
  "St. Patrick's Day",
  'Cinco de Mayo',
  'Hanukkah',
  'Kwanzaa',
  'Game Day / Watch Party',
  'Oktoberfest',
];

const VALID_SHAPES = ['arch', 'circle', 'oval', 'heart', 'rounded', 'rectangle'];

function normalizeOpeningShape(raw) {
  const lower = String(raw || '').toLowerCase().trim();
  if (lower === 'square') return 'rounded';
  if (VALID_SHAPES.includes(lower)) return lower;
  return 'arch';
}

function shapeDescription(shape) {
  switch (shape) {
    case 'circle':
      return 'circular ring opening in the exact center';
    case 'oval':
      return 'vertical oval medallion opening in the exact center';
    case 'heart':
      return 'symmetrical heart-shaped opening in the exact center';
    case 'rectangle':
      return 'classic rectangular portrait opening in the exact center';
    case 'rounded':
      return 'rounded-square opening in the exact center';
    case 'arch':
    default:
      return 'elegant arched window opening (curved top, flat bottom) in the exact center';
  }
}

function buildFallbackFramePlan(userPrompt, openingShape, styleDirective) {
  const lower = (userPrompt || '').toLowerCase();
  const shape = normalizeOpeningShape(openingShape);

  let category = 'Custom';
  let subcategory = null;
  if (/\b(wedding|bridal|bride|groom|floral arch|eucalyptus|engagement)\b/.test(lower)) {
    category = 'Weddings';
  } else if (/\b(baby|stork|teddy|shower|nursery|cloud|rattle)\b/.test(lower)) {
    category = 'Baby Shower';
  } else if (/\b(birthday|balloon|confetti|party|gatsby|art deco)\b/.test(lower)) {
    category = 'Birthdays';
  } else if (/\b(grad|graduation|diploma|cap|laurel)\b/.test(lower)) {
    category = 'Graduation';
  } else if (/\b(christmas|snowflake|pine|holly|wreath|winter)\b/.test(lower)) {
    category = 'Holidays';
    subcategory = 'Christmas';
  } else if (/\b(valentine|heart|cupid|rose)\b/.test(lower)) {
    category = 'Holidays';
    subcategory = "Valentine's Day";
  } else if (/\b(halloween|pumpkin|bat|cobweb|gothic)\b/.test(lower)) {
    category = 'Holidays';
    subcategory = 'Halloween';
  } else if (/\b(new year|nye|champagne|firework)\b/.test(lower)) {
    category = 'Holidays';
    subcategory = "New Year's Eve";
  } else if (/\b(easter|spring|bunny|blossom)\b/.test(lower)) {
    category = 'Holidays';
    subcategory = 'Easter';
  } else if (/\b(thanksgiving|autumn|fall|harvest|maple)\b/.test(lower)) {
    category = 'Holidays';
    subcategory = 'Thanksgiving';
  }

  const words = (userPrompt || '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 4)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');

  const recommendedMaskScale =
    shape === 'heart' ? 78 : shape === 'circle' || shape === 'oval' ? 82 : 84;

  const styleClause = (styleDirective || '').trim();
  const framePrompt = [
    `Isolated front-facing symmetrical decorative picture frame border ONLY: ${userPrompt}.`,
    `Shape: ${shapeDescription(shape)}.`,
    styleClause || 'Fine luxury stationery illustration with crisp ornamental border details.',
    'The entire inner window opening MUST be 100% empty solid flat pure #FFFFFF white with NOTHING inside it (no portrait, no person, no scenery, no flowers crossing the middle, no text, no watermark).',
    'The outer background outside the frame MUST also be 100% solid flat pure #FFFFFF white with generous even margins and zero drop shadows.',
  ].join(' ');

  return {
    suggestedName: words ? `${words} Frame` : 'AI Designer Frame',
    category,
    subcategory,
    recommendedCutoutShape: shape,
    recommendedMaskScale,
    framePrompt,
  };
}

/**
 * Step A: Gemini structured JSON reasoning strictly for decorative picture frame design.
 */
async function planFrameWithGemini(apiKey, userPrompt, openingShape, styleDirective) {
  const fallback = buildFallbackFramePlan(userPrompt, openingShape, styleDirective);
  const textModel = process.env.GEMINI_TEXT_MODEL || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    textModel
  )}:generateContent`;

  const instruction = [
    'You are the dedicated AI Frame Designer Agent for a luxury digital invitation studio.',
    'You ONLY design isolated, empty decorative picture frames for photos—NEVER full scenes, NEVER photos/people/animals inside the frame, and NEVER any text or letters.',
    'Analyze the user request and return ONLY valid JSON with these exact keys:',
    '- suggestedName: short 2-4 word frame title (e.g. "Gold Botanical Arch")',
    `- category: one of ${JSON.stringify(VALID_CATEGORIES)}`,
    `- subcategory: if category is "Holidays", one of ${JSON.stringify(VALID_HOLIDAYS)}, otherwise null`,
    `- recommendedCutoutShape: one of ${JSON.stringify(VALID_SHAPES)} (prefer the user requested shape "${fallback.recommendedCutoutShape}")`,
    '- recommendedMaskScale: integer between 76 and 90 (smaller like 78 for thick floral borders, larger like 88 for thin metallic lines)',
    '- framePrompt: a precise image-generation prompt describing a front-facing, centered, symmetrical decorative picture frame border in the requested style and shape. MUST specify that both the center photo opening and outer background are 100% empty pure flat #FFFFFF white with zero drop shadows, zero text, zero people, and zero objects inside the center window.',
    `User frame description: "${userPrompt}"`,
    `Requested opening shape: "${fallback.recommendedCutoutShape}"`,
    styleDirective ? `Requested artistic style: "${styleDirective}"` : '',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: instruction }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3,
        },
      }),
    });

    if (!res.ok) return fallback;
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return fallback;

    const parsed = JSON.parse(rawText);
    const category = VALID_CATEGORIES.includes(parsed.category)
      ? parsed.category
      : fallback.category;
    const subcategory =
      category === 'Holidays' && VALID_HOLIDAYS.includes(parsed.subcategory)
        ? parsed.subcategory
        : category === 'Holidays'
          ? fallback.subcategory || 'Christmas'
          : null;
    const recommendedCutoutShape = normalizeOpeningShape(
      parsed.recommendedCutoutShape || fallback.recommendedCutoutShape
    );
    const recommendedMaskScale =
      typeof parsed.recommendedMaskScale === 'number' &&
      Number.isFinite(parsed.recommendedMaskScale)
        ? Math.max(76, Math.min(90, Math.round(parsed.recommendedMaskScale)))
        : fallback.recommendedMaskScale;

    return {
      suggestedName:
        typeof parsed.suggestedName === 'string' && parsed.suggestedName.trim()
          ? parsed.suggestedName.trim().slice(0, 44)
          : fallback.suggestedName,
      category,
      subcategory,
      recommendedCutoutShape,
      recommendedMaskScale,
      framePrompt:
        typeof parsed.framePrompt === 'string' && parsed.framePrompt.trim()
          ? parsed.framePrompt.trim()
          : fallback.framePrompt,
    };
  } catch {
    return fallback;
  }
}

/**
 * Step B: Generate isolated 1:1 picture frame border via Gemini Image API.
 */
async function callGeminiFrameImageApi(apiKey, strictPrompt) {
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
        contents: [{ parts: [{ text: strictPrompt }] }],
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
    throw new Error('Gemini API did not return a frame image. Please try a different description.');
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

  const prompt =
    typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 220) : '';
  if (!prompt) {
    return {
      statusCode: 422,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: 'Please describe the picture frame you want to design.',
      }),
    };
  }

  const openingShape = normalizeOpeningShape(body.openingShape || 'arch');
  const styleDirective =
    typeof body.styleDirective === 'string'
      ? body.styleDirective.trim().slice(0, 360)
      : '';

  try {
    const plan = await planFrameWithGemini(
      apiKey,
      prompt,
      openingShape,
      styleDirective
    );

    const finalImagePrompt = [
      plan.framePrompt,
      'CRITICAL REQUIREMENTS:',
      '1. Strictly front-facing 2D flat-lay decorative picture frame border ONLY.',
      `2. Clear, uninterrupted ${shapeDescription(plan.recommendedCutoutShape)} filled with 100% pure solid flat #FFFFFF white.`,
      '3. Outer area around the frame MUST be 100% pure solid flat #FFFFFF white with generous even margin and NO shadows.',
      '4. Strictly NO photo, NO person, NO face, NO scene, NO text, NO words, NO letters, NO numbers, NO watermarks.',
    ].join(' ');

    const { base64, mimeType } = await callGeminiFrameImageApi(
      apiKey,
      finalImagePrompt
    );

    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        imageUrl: `data:${mimeType};base64,${base64}`,
        suggestedName: plan.suggestedName,
        category: plan.category,
        subcategory: plan.subcategory,
        recommendedCutoutShape: plan.recommendedCutoutShape,
        recommendedMaskScale: plan.recommendedMaskScale,
      }),
    };
  } catch (err) {
    console.error('[create-ai-frame] Error:', err);
    return {
      statusCode: err?.statusCode && err.statusCode >= 400 ? err.statusCode : 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to generate custom frame right now.',
      }),
    };
  }
};
