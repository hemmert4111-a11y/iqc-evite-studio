import { createClient } from '@supabase/supabase-js';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
};

function buildPrompt({ theme, artStyle, colorMood, composition, aspectRatio }) {
  const motif = theme || 'timeless fine stationery accents';
  const ratioNote =
    aspectRatio === '9:16'
      ? 'Vertical 9:16 mobile story aspect ratio.'
      : aspectRatio === '7:5'
        ? 'Horizontal 7:5 wide landscape postcard invitation aspect ratio.'
        : 'Vertical 5:7 portrait invitation card aspect ratio.';

  return `Invitation card background artwork only, ${artStyle} style depicting ${motif}, ${colorMood} color palette, ${composition} layout with clean open negative space in the center for event typography, flat stationery texture, strictly NO text, NO words, NO letters, NO numbers, NO watermarks, NO signatures. ${ratioNote}`;
}

async function callGeminiImageApi(apiKey, prompt, aspectRatio) {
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
        contents: [{ parts: [{ text: prompt }] }],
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

  // Retry cleanly without imageConfig if the selected Gemini model rejects imageConfig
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
      // Keep raw response text if not JSON
    }
    console.error(
      `[create-ai-bg] Gemini API error (${response.status}):`,
      parsedMessage
    );
    const apiErr = new Error(`Gemini API error (${response.status}): ${parsedMessage}`);
    apiErr.statusCode = response.status;
    throw apiErr;
  }

  const data = await response.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const imagePart = parts.find((part) => part?.inlineData?.data);

  if (!imagePart?.inlineData?.data) {
    console.error('[create-ai-bg] Gemini response missing inlineData image:', JSON.stringify(data).slice(0, 400));
    throw new Error('Gemini API did not return an image. Please try a different motif.');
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
    console.error('[create-ai-bg] Missing GEMINI_API_KEY environment variable.');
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

  const theme = typeof body.theme === 'string' ? body.theme.trim().slice(0, 120) : '';
  const artStyle =
    typeof body.artStyle === 'string' && body.artStyle.trim()
      ? body.artStyle.trim()
      : 'Watercolor';
  const colorMood =
    typeof body.colorMood === 'string' && body.colorMood.trim()
      ? body.colorMood.trim()
      : 'Soft Ivory & Sage';
  const composition =
    typeof body.composition === 'string' && body.composition.trim()
      ? body.composition.trim()
      : 'Open Center';
  const aspectRatio =
    body.aspectRatio === '9:16'
      ? '9:16'
      : body.aspectRatio === '7:5'
        ? '7:5'
        : '5:7';
  const mode = body.mode === 'admin' ? 'admin' : 'buyer';

  const prompt = buildPrompt({
    theme,
    artStyle,
    colorMood,
    composition,
    aspectRatio,
  });

  try {
    const { base64, mimeType } = await callGeminiImageApi(apiKey, prompt, aspectRatio);

    // In buyer preview mode, return the base64 data URL directly (no Storage bloat, zero CORS issues)
    if (mode === 'buyer') {
      return {
        statusCode: 200,
        headers: JSON_HEADERS,
        body: JSON.stringify({
          imageUrl: `data:${mimeType};base64,${base64}`,
        }),
      };
    }

    // In admin mode, upload to Supabase `template-backgrounds` Storage bucket and return public URL
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && supabaseServiceKey) {
      const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });

      const ext = mimeType.includes('jpeg') ? 'jpg' : 'png';
      const slug = (theme || artStyle)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 36);
      const filePath = `ai-generated/${Date.now()}-${slug || 'background'}.${ext}`;
      const buffer = Buffer.from(base64, 'base64');

      const { error: uploadError } = await supabaseAdmin.storage
        .from('template-backgrounds')
        .upload(filePath, buffer, {
          contentType: mimeType,
          cacheControl: '31536000',
          upsert: false,
        });

      if (uploadError) {
        console.error('[create-ai-bg] Supabase Storage upload error:', uploadError);
        throw new Error(`Storage upload failed: ${uploadError.message}`);
      }

      const { data: publicUrlData } = supabaseAdmin.storage
        .from('template-backgrounds')
        .getPublicUrl(filePath);

      return {
        statusCode: 200,
        headers: JSON_HEADERS,
        body: JSON.stringify({
          imageUrl: publicUrlData.publicUrl,
        }),
      };
    }

    // Fallback to data URL if SUPABASE_SERVICE_ROLE_KEY is not set
    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        imageUrl: `data:${mimeType};base64,${base64}`,
      }),
    };
  } catch (err) {
    console.error('[create-ai-bg] Generation failed:', err);
    const statusCode =
      typeof err?.statusCode === 'number' && err.statusCode >= 400 && err.statusCode < 600
        ? err.statusCode
        : 500;
    return {
      statusCode,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        status: statusCode,
        error:
          err instanceof Error
            ? err.message
            : 'Background generation failed. Please try again.',
      }),
    };
  }
};
