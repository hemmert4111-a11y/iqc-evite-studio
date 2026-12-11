const JSON_HEADERS = {
  'Content-Type': 'application/json',
};

async function callGeminiArtistApi(apiKey, parts, aspectRatio) {
  const model = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;
  const geminiAspect =
    aspectRatio === '9:16' ? '9:16' : aspectRatio === '7:5' ? '4:3' : '3:4';

  const makeRequest = (includeImageConfig) =>
    fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: includeImageConfig
          ? {
              responseModalities: ['IMAGE'],
              imageConfig: { aspectRatio: geminiAspect },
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
      // Keep raw text
    }
    const apiErr = new Error(`Gemini API error (${response.status}): ${parsedMessage}`);
    apiErr.statusCode = response.status;
    throw apiErr;
  }

  const data = await response.json();
  const resParts = data?.candidates?.[0]?.content?.parts || [];
  const imagePart = resParts.find((p) => p?.inlineData?.data);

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

  const mode =
    body.mode === 'enhance'
      ? 'enhance'
      : body.mode === 'stylize-text'
        ? 'stylize-text'
        : 'sketch';
  const prompt =
    typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 180) : '';
  const textPhrase =
    typeof body.text === 'string' ? body.text.trim().slice(0, 80) : '';
  const aspectRatio =
    body.aspectRatio === '9:16'
      ? '9:16'
      : body.aspectRatio === '7:5'
        ? '7:5'
        : '5:7';

  if (mode === 'stylize-text' && !textPhrase) {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: 'Please type a phrase to stylize into illustrated lettering.',
      }),
    };
  }

  if (mode !== 'stylize-text' && !prompt) {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error:
          mode === 'enhance'
            ? 'Please enter an art style prompt (e.g., "watercolor floral illustration" or "metallic gold line art").'
            : 'Please describe what line art or sketch you want to generate.',
      }),
    };
  }

  try {
    let parts;
    if (mode === 'enhance') {
      const drawingDataUrl =
        typeof body.drawingDataUrl === 'string' ? body.drawingDataUrl : '';
      const match = drawingDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!match) {
        return {
          statusCode: 400,
          headers: JSON_HEADERS,
          body: JSON.stringify({
            error: 'Please draw something on the Artist Pad before enhancing.',
          }),
        };
      }
      const [, mimeType, base64Data] = match;
      const enhancePrompt = [
        `Polish and transform this hand-drawn sketch/doodle into a finished ${prompt} artwork suitable for a luxury digital invitation.`,
        'Preserve the exact layout, shapes, and placement of the user drawing.',
        'Render cleanly on a pure flat #FFFFFF white background so it layers crisply behind separate typography.',
        'Strictly NO text, NO letters, NO words, NO numbers, NO watermarks.',
      ].join(' ');
      parts = [
        { inlineData: { mimeType, data: base64Data } },
        { text: enhancePrompt },
      ];
    } else if (mode === 'stylize-text') {
      const activeStyle = prompt || 'Liquid Gold Foil & Fine Stationery Calligraphy';
      const stylizePrompt = [
        `Render the exact text phrase "${textPhrase}" as a single centered isolated artistic hand-lettering graphic in ${activeStyle} style.`,
        `Exact spelling of "${textPhrase}" is strictly mandatory — do not misspell, duplicate, add, or omit any letters or punctuation.`,
        'Crisp clean outer edges, centered horizontally with generous white margins on a 100% pure solid flat #FFFFFF white background, zero background texture, zero card frame, zero watermarks.',
      ].join(' ');
      parts = [{ text: stylizePrompt }];
    } else {
      const sketchPrompt = [
        `Clean crisp black-and-white line art coloring illustration of: ${prompt}.`,
        'Fine ink outlines with generous open areas ready for painting and watercolor coloring, centered on a pure solid flat #FFFFFF white background.',
        'Strictly NO shading gradients, NO gray fills, NO text, NO words, NO letters, NO watermarks.',
      ].join(' ');
      parts = [{ text: sketchPrompt }];
    }

    const { base64, mimeType } = await callGeminiArtistApi(apiKey, parts, aspectRatio);
    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        imageUrl: `data:${mimeType};base64,${base64}`,
        mode,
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
            : 'AI Artist generation failed. Please try again.',
      }),
    };
  }
};
