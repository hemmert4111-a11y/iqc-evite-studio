const JSON_HEADERS = {
  'Content-Type': 'application/json',
};

const TEXT_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'];

function buildWordingPrompt({
  occasion,
  tone,
  notes,
  currentDetails,
  keepUserLogistics,
}) {
  const safeOccasion = (occasion || 'General Event').slice(0, 60);
  const safeTone = (tone || 'Warm').slice(0, 40);
  const safeNotes = (notes || '').trim().slice(0, 400);
  const curTitle = (currentDetails?.title || '').trim().slice(0, 100);
  const curDateTime = (currentDetails?.dateTime || '').trim().slice(0, 120);
  const curLocation = (currentDetails?.location || '').trim().slice(0, 150);
  const curDetails = (currentDetails?.details || '').trim().slice(0, 220);

  const logisticsRule = keepUserLogistics
    ? `CRITICAL RULE: Preserve the user's real logistics verbatim if provided:
- Current Date & Time: "${curDateTime || '(none provided)'}"
- Current Location: "${curLocation || '(none provided)'}"
- Current RSVP / Details: "${curDetails || '(none provided)'}"
NEVER invent fake street addresses, dates, or phone numbers when the user already provided real ones.`
    : 'You may refine or suggest polished placeholder date/time, venue, and RSVP lines if the user did not supply them in notes.';

  return `You are an expert luxury stationery copywriter for digital invitations.
Draft 3 distinct, ready-to-use invitation wording variations for:
- Occasion: ${safeOccasion}
- Tone: ${safeTone}
- User Notes: ${safeNotes || '(none)'}
- Existing Title: ${curTitle || '(none)'}

${logisticsRule}

Return ONLY valid JSON matching this exact schema:
{
  "variations": [
    {
      "styleLabel": "Short 2-3 word label like 'Classic & Timeless'",
      "title": "Concise, expressive event headline (max 58 chars)",
      "dateTime": "Date and time line (max 80 chars)",
      "location": "Venue / address line (max 100 chars)",
      "details": "Warm RSVP or short closing line (max 140 chars)",
      "optionalNote": "Short 3-6 word extra note suitable for a small Custom Text Box (e.g., 'Black Tie Optional', 'Dinner & Dancing to Follow', 'Adults-Only Reception')"
    }
  ]
}
Provide exactly 3 variations with genuinely distinct phrasing.`;
}

async function callGeminiWording(apiKey, prompt) {
  let lastError = null;
  for (const model of TEXT_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.85,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      lastError = new Error(`Gemini ${model} failed (${res.status}): ${errText.slice(0, 180)}`);
      continue;
    }

    const data = await res.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim() || '';

    if (!rawText) {
      lastError = new Error('Empty response from Gemini wording model.');
      continue;
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed?.variations) && parsed.variations.length > 0) {
      return parsed.variations.slice(0, 3);
    }
  }
  throw lastError || new Error('Could not draft wording ideas.');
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

  const occasion = typeof body.occasion === 'string' ? body.occasion : 'General Event';
  const tone = typeof body.tone === 'string' ? body.tone : 'Warm';
  const notes = typeof body.notes === 'string' ? body.notes : '';
  const currentDetails =
    body.currentDetails && typeof body.currentDetails === 'object'
      ? body.currentDetails
      : {};
  const keepUserLogistics = body.keepUserLogistics !== false;

  try {
    const prompt = buildWordingPrompt({
      occasion,
      tone,
      notes,
      currentDetails,
      keepUserLogistics,
    });
    const rawVariations = await callGeminiWording(apiKey, prompt);

    // Enforce keepUserLogistics strictly server-side too
    const variations = rawVariations.map((v, idx) => ({
      styleLabel: String(v.styleLabel || `Option ${idx + 1}`).slice(0, 40),
      title: String(v.title || currentDetails.title || 'You Are Invited').slice(0, 80),
      dateTime:
        keepUserLogistics && currentDetails.dateTime?.trim()
          ? currentDetails.dateTime
          : String(v.dateTime || currentDetails.dateTime || '').slice(0, 90),
      location:
        keepUserLogistics && currentDetails.location?.trim()
          ? currentDetails.location
          : String(v.location || currentDetails.location || '').slice(0, 120),
      details: String(v.details || currentDetails.details || '').slice(0, 180),
      optionalNote: String(v.optionalNote || '').slice(0, 80),
    }));

    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({ variations }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error:
          err instanceof Error
            ? err.message
            : 'AI wording generation failed. Please try again.',
      }),
    };
  }
};
