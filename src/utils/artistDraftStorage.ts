import type { SavedArtistDraft } from '../types/artistPad';

export const ARTIST_DRAFTS_STORAGE_KEY = 'iqc_artist_pad_drafts';
export const MAX_SAVED_ARTIST_DRAFTS = 8;

/**
 * Downscales a canvas to keep multi-layer localStorage payloads crisp yet compact.
 */
export function compressCanvasForDraft(
  sourceCanvas: HTMLCanvasElement,
  maxDimension = 640
): string {
  const { width, height } = sourceCanvas;
  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const outW = Math.max(1, Math.round(width * scale));
  const outH = Math.max(1, Math.round(height * scale));
  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d');
  if (!ctx) return sourceCanvas.toDataURL('image/png');
  ctx.drawImage(sourceCanvas, 0, 0, outW, outH);
  return out.toDataURL('image/png');
}

export function readArtistDraftsFromStorage(): SavedArtistDraft[] {
  try {
    const raw = window.localStorage.getItem(ARTIST_DRAFTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedArtistDraft =>
        Boolean(item && typeof item.id === 'string' && typeof item.dataUrl === 'string')
    );
  } catch {
    return [];
  }
}

export interface SaveDraftsResult {
  savedDrafts: SavedArtistDraft[];
  warning: string | null;
}

/**
 * Safely writes `drafts` into `iqc_artist_pad_drafts`, handling browser storage
 * quota limits gracefully without crashing.
 */
export function writeArtistDraftsToStorage(
  drafts: SavedArtistDraft[]
): SaveDraftsResult {
  const trimmed = drafts.slice(0, MAX_SAVED_ARTIST_DRAFTS);

  // Attempt 1: save full list
  try {
    window.localStorage.setItem(ARTIST_DRAFTS_STORAGE_KEY, JSON.stringify(trimmed));
    return { savedDrafts: trimmed, warning: null };
  } catch {
    // Storage tight — trim oldest drafts one by one
  }

  for (let keep = trimmed.length - 1; keep >= 1; keep -= 1) {
    const subset = trimmed.slice(0, keep);
    try {
      window.localStorage.setItem(ARTIST_DRAFTS_STORAGE_KEY, JSON.stringify(subset));
      return {
        savedDrafts: subset,
        warning: `Browser storage is nearly full—kept your ${keep} most recent draft${keep === 1 ? '' : 's'}. Delete old drafts to free space.`,
      };
    } catch {
      // Keep shrinking
    }
  }

  // Final fallback: strip layer pixel data from the newest draft and save flattened preview only
  const newestFlat: SavedArtistDraft = {
    id: trimmed[0].id,
    name: trimmed[0].name,
    dataUrl: trimmed[0].dataUrl,
    savedAt: trimmed[0].savedAt,
  };
  try {
    window.localStorage.setItem(
      ARTIST_DRAFTS_STORAGE_KEY,
      JSON.stringify([newestFlat])
    );
    return {
      savedDrafts: [newestFlat],
      warning:
        'Browser storage is almost full, so this draft was saved as a flattened image. Delete old saved assets to restore multi-layer draft storage.',
    };
  } catch {
    return {
      savedDrafts: readArtistDraftsFromStorage(),
      warning:
        'Browser storage is full! Please delete a saved draft or saved sticker to make room.',
    };
  }
}
