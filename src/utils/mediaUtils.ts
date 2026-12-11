export type BackgroundMediaType = 'image' | 'video' | 'gif';

const VIDEO_EXT_RE = /\.(mp4|webm|mov|ogg)$/i;
const GIF_EXT_RE = /\.gif$/i;

export function detectMediaTypeFromFile(file: File): BackgroundMediaType {
  const mime = (file.type || '').toLowerCase();
  if (
    mime === 'video/mp4' ||
    mime === 'video/webm' ||
    mime === 'video/quicktime' ||
    mime === 'video/ogg' ||
    mime.startsWith('video/') ||
    VIDEO_EXT_RE.test(file.name)
  ) {
    return 'video';
  }
  if (mime === 'image/gif' || GIF_EXT_RE.test(file.name)) {
    return 'gif';
  }
  return 'image';
}

export function detectMediaTypeFromUrl(
  url: string,
  explicitType?: BackgroundMediaType
): BackgroundMediaType {
  if (explicitType) return explicitType;
  const trimmed = (url || '').trim();
  if (!trimmed) return 'image';

  if (/^data:video\/(mp4|webm|quicktime|ogg)/i.test(trimmed)) return 'video';
  if (/^data:image\/gif/i.test(trimmed)) return 'gif';

  try {
    const parsed = new URL(trimmed, 'https://placeholder.local');
    const pathname = parsed.pathname;
    if (VIDEO_EXT_RE.test(pathname)) return 'video';
    if (GIF_EXT_RE.test(pathname)) return 'gif';
  } catch {
    const clean = trimmed.split(/[?#]/)[0];
    if (VIDEO_EXT_RE.test(clean)) return 'video';
    if (GIF_EXT_RE.test(clean)) return 'gif';
  }

  return 'image';
}

export function isAnimatedBackground(
  url: string,
  explicitType?: BackgroundMediaType
): boolean {
  const type = detectMediaTypeFromUrl(url, explicitType);
  return type === 'video' || type === 'gif';
}
