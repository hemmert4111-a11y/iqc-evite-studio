import { createClient } from '@supabase/supabase-js';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
};

function buildStrictBackgroundPrompt({
  theme,
  artStyle,
  colorMood,
  composition,
  aspectRatio,
}) {
  const ratioDesc =
    aspectRatio === '9:16'
      ? 'vertical 9:16 mobile story portrait'
      : 'vertical 5:7 classic invitation card portrait';

  const compositionRules = {
    'Open Center':
      'Leave a wide, clean, completely uncluttered negative space in the center 65% of the frame for overlaid invitation typography, with subtle tonal texture and delicate accents only near the outer margins.',
    'Border Frame':
      'Frame the outer perimeter with an elegant decorative border and keep the entire inner center area completely clean, calm, and open for overlaid typography.',
    'Corner Accents':
      'Place delicate artistic motifs exclusively in the outer corners, keeping the central area spacious, unobstructed, and low-contrast for crisp overlaid text.',
  };

  const compRule =
    compositionRules[composition] || compositionRules['Open Center'];

  const motifLine = theme
    ? `Subtle thematic motif: ${theme}.`
    : 'Subtle timeless stationery motif.';

  return [
    `High-resolution ${ratioDesc} digital invitation background artwork only.`,
    `Art style: ${artStyle || 'Watercolor'}.`,
    `Color palette and mood: ${colorMood || 'Soft Ivory & Sage'}.`,
    motifLine,
    compRule,
    'Editorial luxury stationery quality, balanced lighting, print-ready finish.',
    'STRICT REQUIREMENT: Background artwork ONLY. Absolutely NO text, NO letters, NO words, NO numbers, NO calligraphy, NO monograms, NO logos, NO watermarks, and NO signatures anywhere in the image.',
  ].join(' ');
}

async function generateWithGemini(apiKey, prompt, aspectRatio) {
  const geminiRatio = aspectRatio === '9:16' ? '9:16' : '3:4';

  // Primary: Imagen 3 endpoint via Gemini API
  const imagenUrl = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(
    apiKey
  )}`;

  const imagenRes = await fetch(imagenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      instances: [{ prompt }],
      parameters: {
        sampleCount: 1,
        aspectRatio: geminiRatio,
        personGeneration: 'dont_allow',
      },
    }),
  });

  if (imagenRes.ok) {
    const data = await imagenRes.json();
    const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
    if (b64) {
      return { base64: b64, mimeType: 'image/png' };
    }
  }

  // Fallback: Gemini multimodal image generation model
  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const geminiRes = await fetch(geminiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ['IMAGE'],
      },
    }),
  });

  if (!geminiRes.ok) {
    const errText = await geminiRes.text();
    throw new Error(`Gemini image API error (${geminiRes.status}): ${errText.slice(0, 220)}`);
  }

  const geminiData = await geminiRes.json();
  const parts = geminiData?.candidates?.[0]?.content?.parts || [];
  const imgPart = parts.find((p) => p?.inlineData?.data);
  if (!imgPart?.inlineData?.data) {
    throw new Error('Gemini API returned no image data.');
  }

  return {
    base64: imgPart.inlineData.data,
    mimeType: imgPart.inlineData.mimeType || 'image/png',
  };
}

async function generateWithOpenAI(apiKey, prompt, aspectRatio) {
  const size = aspectRatio === '9:16' ? '1024x1536' : '1024x1536';

  const response = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1',
      prompt,
      size,
      n: 1,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenAI Images API error (${response.status}): ${errText.slice(0, 220)}`);
  }

  const data = await response.json();
  const item = data?.data?.[0];

  if (item?.b64_json) {
    return { base64: item.b64_json, mimeType: 'image/png' };
  }

  if (item?.url) {
    const imgRes = await fetch(item.url);
    const arrayBuf = await imgRes.arrayBuffer();
    return {
      base64: Buffer.from(arrayBuf).toString('base64'),
      mimeType: imgRes.headers.get('content-type') || 'image/png',
    };
  }

  throw new Error('OpenAI Images API returned no image data.');
}

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  const apiKey = process.env.IMAGE_GEN_API_KEY;
  if (!apiKey) {
    console.error('[generate-background] Missing IMAGE_GEN_API_KEY environment variable.');
    return {
      statusCode: 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error:
          'IMAGE_GEN_API_KEY is not configured in Netlify Environment Variables.',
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
  const aspectRatio = body.aspectRatio === '9:16' ? '9:16' : '5:7';

  const prompt = buildStrictBackgroundPrompt({
    theme,
    artStyle,
    colorMood,
    composition,
    aspectRatio,
  });

  const explicitProvider = (process.env.IMAGE_GEN_PROVIDER || '').toLowerCase();
  const useOpenAI =
    explicitProvider === 'openai' ||
    (!explicitProvider && apiKey.startsWith('sk-'));

  try {
    const generated = useOpenAI
      ? await generateWithOpenAI(apiKey, prompt, aspectRatio)
      : await generateWithGemini(apiKey, prompt, aspectRatio);

    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    // Upload directly to Supabase `template-backgrounds` bucket when configured
    if (supabaseUrl && supabaseServiceKey) {
      const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });

      const ext = generated.mimeType.includes('jpeg') ? 'jpg' : 'png';
      const slug = (theme || artStyle)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 36);
      const filePath = `ai-generated/${Date.now()}-${slug || 'background'}.${ext}`;
      const buffer = Buffer.from(generated.base64, 'base64');

      const { error: uploadError } = await supabaseAdmin.storage
        .from('template-backgrounds')
        .upload(filePath, buffer, {
          contentType: generated.mimeType,
          cacheControl: '31536000',
          upsert: false,
        });

      if (uploadError) {
        console.error('[generate-background] Supabase Storage upload error:', uploadError);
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
          provider: useOpenAI ? 'openai' : 'gemini',
        }),
      };
    }

    // Fallback data URL when Supabase service role key isn't set locally
    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        imageUrl: `data:${generated.mimeType};base64,${generated.base64}`,
        provider: useOpenAI ? 'openai' : 'gemini',
      }),
    };
  } catch (err) {
    console.error('[generate-background] Generation failed:', err);
    return {
      statusCode: 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error:
          err instanceof Error
            ? err.message
            : 'Background generation failed. Please try again.',
      }),
    };
  }
};
