const JSON_HEADERS = {
  'Content-Type': 'application/json',
};

const VALID_CATEGORIES = [
  'Holidays',
  'Weddings',
  'Birthdays',
  'Baby Shower',
  'Graduation',
  'General / Accents',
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

function sanitizeSubjectFallback(raw) {
  const cleaned = (raw || '')
    .replace(
      /\b(animated|falling|rising|drifting|floating|snowing|raining|looping|full[\s-]*screen|overlay|overlays|particles?|sprites?|effects?|background|for\s+baby\s+shower|for\s+wedding|for\s+birthday|for\s+graduation|for\s+christmas|for\s+halloween)\b/gi,
      ' '
    )
    .replace(/[.,;:/|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || (raw || '').trim();
}

function buildFallbackPlan(userPrompt) {
  const lower = (userPrompt || '').toLowerCase();
  const subject = sanitizeSubjectFallback(userPrompt);
  const title = subject
    .split(/\s+/)
    .slice(0, 4)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  let motionMode = 'fall';
  if (/\b(ris|float\s*up|balloon|bubble|lantern|sparkle|champagne|heart)\b/.test(lower)) {
    motionMode = 'rise';
  } else if (/\b(float|drift|butterfl|firefl|bat|orb|fairy|star|dust|shimmer)\b/.test(lower)) {
    motionMode = 'float';
  }

  let category = 'General / Accents';
  let subcategory = null;
  if (/\b(baby|teddy|rattle|stork|pacifier|onesie|diaper)\b/.test(lower)) {
    category = 'Baby Shower';
  } else if (/\b(wedding|bride|ring|rose|eucalyptus|champagne|dove)\b/.test(lower)) {
    category = 'Weddings';
  } else if (/\b(birthday|balloon|cake|cupcake|confetti|candle)\b/.test(lower)) {
    category = 'Birthdays';
  } else if (/\b(grad|diploma|tassel|cap)\b/.test(lower)) {
    category = 'Graduation';
  } else if (/\b(shamrock|clover|patrick)\b/.test(lower)) {
    category = 'Holidays';
    subcategory = "St. Patrick's Day";
  } else if (/\b(halloween|bat|pumpkin|ghost|witch|spider)\b/.test(lower)) {
    category = 'Holidays';
    subcategory = 'Halloween';
  } else if (/\b(christmas|santa|snow|holly|ornament|reindeer)\b/.test(lower)) {
    category = 'Holidays';
    subcategory = 'Christmas';
  } else if (/\b(valentine|cupid|heart)\b/.test(lower)) {
    category = 'Holidays';
    subcategory = "Valentine's Day";
  } else if (/\b(easter|bunny|egg|blossom)\b/.test(lower)) {
    category = 'Holidays';
    subcategory = 'Easter';
  } else if (/\b(thanksgiving|autumn|maple|leaf|leaves)\b/.test(lower)) {
    category = 'Holidays';
    subcategory = 'Thanksgiving';
  }

  return {
    suggestedName: title || 'Custom Particle Overlay',
    category,
    subcategory,
    motionMode,
    defaultSpeed: 1.0,
    defaultDensity: 1.0,
    rotationStyle: motionMode === 'rise' ? 'gentle-sway' : 'tumble',
    swayStrength: 0.6,
    spritePrompt: subject || 'golden decorative sparkle icon',
  };
}

/**
 * Step A: Gemini structured JSON reasoning to plan particle overlay physics & clean sprite subject.
 */
async function planParticleOverlayWithGemini(apiKey, userPrompt) {
  const fallback = buildFallbackPlan(userPrompt);
  const textModel = process.env.GEMINI_TEXT_MODEL || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    textModel
  )}:generateContent`;

  const instruction = [
    'You are the dedicated AI Particle Overlay Agent for a digital invitation studio.',
    'Analyze the user request and return ONLY valid JSON with these exact keys:',
    '- suggestedName: short 2-4 word display title (e.g. "Pink Teddy Bears")',
    `- category: one of ${JSON.stringify(VALID_CATEGORIES)}`,
    `- subcategory: if category is "Holidays", one of ${JSON.stringify(VALID_HOLIDAYS)}, otherwise null`,
    '- motionMode: one of "fall", "rise", or "float"',
    '- defaultSpeed: number between 0.5 and 1.6 (usually 0.9 to 1.2)',
    '- defaultDensity: number between 0.6 and 1.5 (usually 1.0)',
    '- rotationStyle: one of "gentle-sway", "tumble", or "spin"',
    '- swayStrength: number between 0.2 and 1.0',
    '- spritePrompt: a concise description of ONE single isolated particle item to draw (strip all motion/layout words like "animated", "falling", "overlay", "full screen", "particles"). Example: "cute plush pastel pink teddy bear".',
    `User request: "${userPrompt}"`,
  ].join('\n');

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
    const motionMode = ['fall', 'rise', 'float'].includes(parsed.motionMode)
      ? parsed.motionMode
      : fallback.motionMode;

    return {
      suggestedName:
        typeof parsed.suggestedName === 'string' && parsed.suggestedName.trim()
          ? parsed.suggestedName.trim().slice(0, 42)
          : fallback.suggestedName,
      category,
      subcategory,
      motionMode,
      defaultSpeed:
        typeof parsed.defaultSpeed === 'number' && Number.isFinite(parsed.defaultSpeed)
          ? Math.max(0.5, Math.min(1.8, Number(parsed.defaultSpeed.toFixed(2))))
          : fallback.defaultSpeed,
      defaultDensity:
        typeof parsed.defaultDensity === 'number' && Number.isFinite(parsed.defaultDensity)
          ? Math.max(0.5, Math.min(1.6, Number(parsed.defaultDensity.toFixed(2))))
          : fallback.defaultDensity,
      rotationStyle: ['gentle-sway', 'tumble', 'spin'].includes(parsed.rotationStyle)
        ? parsed.rotationStyle
        : fallback.rotationStyle,
      swayStrength:
        typeof parsed.swayStrength === 'number' && Number.isFinite(parsed.swayStrength)
          ? Math.max(0.2, Math.min(1.0, Number(parsed.swayStrength.toFixed(2))))
          : fallback.swayStrength,
      spritePrompt:
        typeof parsed.spritePrompt === 'string' && parsed.spritePrompt.trim()
          ? parsed.spritePrompt.trim().slice(0, 140)
          : fallback.spritePrompt,
    };
  } catch {
    return fallback;
  }
}

/**
 * Step B: Generate ONE single isolated centered particle sprite on pure #FFFFFF.
 */
async function generateParticleSpriteImage(apiKey, spritePrompt) {
  const model = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const strictPrompt = [
    `Single isolated illustrated graphic sprite of ONE ${spritePrompt}, crafted as a repeating floating particle overlay asset for luxury digital invitations.`,
    'Draw ONLY ONE single centered object (strictly NO scattered pattern, NO collage, NO multiple copies, NO full card scene, NO frame, NO border).',
    'Centered with generous pure white margins on a 100% pure solid flat #FFFFFF white background, crisp clean outer silhouette edges, zero cast shadow on the white background.',
    'Strictly NO text, NO letters, NO words, NO numbers, NO watermarks.',
  ].join(' ');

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
          : { responseModalities: ['IMAGE'] },
      }),
    });

  let response = await makeRequest(true);
  if (response.status === 400) {
    response = await makeRequest(false);
  }

  if (!response.ok) {
    const errText = await response.text();
    let msg = errText.slice(0, 320);
    try {
      const parsed = JSON.parse(errText);
      if (parsed?.error?.message) msg = parsed.error.message;
    } catch {
      // Keep raw
    }
    throw new Error(`Gemini Particle Sprite API error (${response.status}): ${msg}`);
  }

  const data = await response.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const imagePart = parts.find((part) => part?.inlineData?.data);

  if (!imagePart?.inlineData?.data) {
    throw new Error('Gemini did not return a particle sprite image. Try a different prompt.');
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
    typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 180) : '';
  if (!prompt) {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: 'Please describe the particle overlay you want (e.g., "drifting pink teddy bears").',
      }),
    };
  }

  try {
    const plan = await planParticleOverlayWithGemini(apiKey, prompt);
    const { base64, mimeType } = await generateParticleSpriteImage(
      apiKey,
      plan.spritePrompt
    );

    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        imageUrl: `data:${mimeType};base64,${base64}`,
        ...plan,
      }),
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error:
          err instanceof Error
            ? err.message
            : 'Unexpected error generating AI particle overlay.',
      }),
    };
  }
};
