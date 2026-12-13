import type {
  CustomItemKind,
  ElementMainCategory,
  HolidaySubcategory,
  SavedCustomElement,
} from '../types/evite';
import {
  normalizeElementCategory,
  normalizeHolidaySubcategory,
} from '../data/categories';

export const SAVED_ELEMENTS_STORAGE_KEY = 'iqc_saved_elements';
export const SAVED_STICKERS_STORAGE_KEY = 'iqc_saved_stickers';

export type SavedElementsStorageKey =
  | typeof SAVED_ELEMENTS_STORAGE_KEY
  | typeof SAVED_STICKERS_STORAGE_KEY;

export const ELEMENT_DROP_CATEGORIES: Exclude<ElementMainCategory, 'Custom'>[] = [
  'Holidays',
  'Weddings',
  'Birthdays',
  'Baby Shower',
  'Graduation',
  'General / Accents',
];

export function getSavedStorageKey(
  itemKind: CustomItemKind
): SavedElementsStorageKey {
  return itemKind === 'sticker'
    ? SAVED_STICKERS_STORAGE_KEY
    : SAVED_ELEMENTS_STORAGE_KEY;
}

function inferKindFromKey(storageKey: SavedElementsStorageKey): CustomItemKind {
  return storageKey === SAVED_STICKERS_STORAGE_KEY ? 'sticker' : 'element';
}

function normalizeSavedItem(
  raw: Partial<SavedCustomElement>,
  fallbackKind: CustomItemKind
): SavedCustomElement | null {
  if (!raw || typeof raw !== 'object' || !raw.elementUrl) return null;
  const rawCat = raw.category ? normalizeElementCategory(raw.category) : 'General / Accents';
  const normalizedCat: ElementMainCategory =
    rawCat === 'Custom' ? 'General / Accents' : rawCat;
  const normalizedSub: HolidaySubcategory | null =
    normalizedCat === 'Holidays'
      ? normalizeHolidaySubcategory(raw.subcategory) ?? null
      : null;

  return {
    id:
      raw.id ||
      `buyer-el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: (raw.name || (fallbackKind === 'sticker' ? 'Saved Sticker' : 'Saved Element')).trim(),
    elementUrl: raw.elementUrl,
    mediaType: raw.mediaType || 'image',
    itemKind: raw.itemKind === 'sticker' || raw.itemKind === 'element' ? raw.itemKind : fallbackKind,
    category: normalizedCat,
    subcategory: normalizedSub,
    defaultAnimation: raw.defaultAnimation || 'none',
    isFeatured: Boolean(raw.isFeatured),
    fromSupabase: false,
  };
}

export function readSavedElementsFromStorage(
  storageKey: SavedElementsStorageKey
): SavedCustomElement[] {
  const fallbackKind = inferKindFromKey(storageKey);
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const results: SavedCustomElement[] = [];
    for (const entry of parsed) {
      const normalized = normalizeSavedItem(entry, fallbackKind);
      if (normalized) results.push(normalized);
    }
    return results;
  } catch {
    return [];
  }
}

export function writeSavedElementsToStorage(
  storageKey: SavedElementsStorageKey,
  items: SavedCustomElement[]
): { ok: boolean; error?: string } {
  try {
    const localOnly = items.filter((item) => !item.fromSupabase);
    window.localStorage.setItem(storageKey, JSON.stringify(localOnly));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.code === 22);
    return {
      ok: false,
      error: isQuota
        ? 'Browser storage is full. Please delete a few older saved items and try again.'
        : 'Could not save to browser storage.',
    };
  }
}

export function saveElementToCategory(
  storageKey: SavedElementsStorageKey,
  item: Omit<SavedCustomElement, 'id'> & { id?: string },
  category: ElementMainCategory,
  subcategory?: HolidaySubcategory | null
): {
  items: SavedCustomElement[];
  savedItem: SavedCustomElement;
  wasUpdated: boolean;
  error?: string;
} {
  const existing = readSavedElementsFromStorage(storageKey);
  const fallbackKind = inferKindFromKey(storageKey);
  const normCat = normalizeElementCategory(category);
  const targetCat: ElementMainCategory =
    normCat === 'Custom' ? 'General / Accents' : normCat;
  const targetSub: HolidaySubcategory | null =
    targetCat === 'Holidays'
      ? normalizeHolidaySubcategory(subcategory) ?? null
      : null;

  const matchIdx = existing.findIndex(
    (entry) =>
      (item.id && entry.id === item.id) ||
      entry.elementUrl === item.elementUrl
  );

  let nextItems: SavedCustomElement[];
  let savedItem: SavedCustomElement;
  let wasUpdated = false;

  if (matchIdx >= 0) {
    wasUpdated = true;
    savedItem = {
      ...existing[matchIdx],
      name: item.name || existing[matchIdx].name,
      category: targetCat,
      subcategory: targetSub,
      fromSupabase: false,
    };
    nextItems = existing.map((entry, idx) => (idx === matchIdx ? savedItem : entry));
  } else {
    savedItem = {
      id:
        item.id ||
        `buyer-el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: item.name,
      elementUrl: item.elementUrl,
      mediaType: item.mediaType,
      itemKind: item.itemKind ?? fallbackKind,
      category: targetCat,
      subcategory: targetSub,
      defaultAnimation: item.defaultAnimation ?? 'none',
      isFeatured: false,
      fromSupabase: false,
    };
    nextItems = [savedItem, ...existing];
  }

  const writeRes = writeSavedElementsToStorage(storageKey, nextItems);
  return {
    items: writeRes.ok ? nextItems : existing,
    savedItem,
    wasUpdated,
    error: writeRes.error,
  };
}

export function moveSavedElementCategory(
  storageKey: SavedElementsStorageKey,
  itemId: string,
  newCategory: ElementMainCategory,
  newSubcategory?: HolidaySubcategory | null
): {
  items: SavedCustomElement[];
  movedItem: SavedCustomElement | null;
  error?: string;
} {
  const existing = readSavedElementsFromStorage(storageKey);
  const normCat = normalizeElementCategory(newCategory);
  const targetCat: ElementMainCategory =
    normCat === 'Custom' ? 'General / Accents' : normCat;
  const targetSub: HolidaySubcategory | null =
    targetCat === 'Holidays'
      ? normalizeHolidaySubcategory(newSubcategory) ?? null
      : null;

  let movedItem: SavedCustomElement | null = null;
  const nextItems = existing.map((entry) => {
    if (entry.id !== itemId) return entry;
    movedItem = {
      ...entry,
      category: targetCat,
      subcategory: targetSub,
    };
    return movedItem;
  });

  if (!movedItem) {
    return { items: existing, movedItem: null };
  }

  const writeRes = writeSavedElementsToStorage(storageKey, nextItems);
  return {
    items: writeRes.ok ? nextItems : existing,
    movedItem: writeRes.ok ? movedItem : null,
    error: writeRes.error,
  };
}

export function deleteSavedElement(
  storageKey: SavedElementsStorageKey,
  itemId: string
): {
  items: SavedCustomElement[];
  error?: string;
} {
  const existing = readSavedElementsFromStorage(storageKey);
  const nextItems = existing.filter((entry) => entry.id !== itemId);
  const writeRes = writeSavedElementsToStorage(storageKey, nextItems);
  return {
    items: writeRes.ok ? nextItems : existing,
    error: writeRes.error,
  };
}

export function getSavedElementsByCategory(
  storageKey: SavedElementsStorageKey,
  category: 'all' | 'featured' | ElementMainCategory,
  subcategory?: 'all' | HolidaySubcategory | null
): SavedCustomElement[] {
  const items = readSavedElementsFromStorage(storageKey);
  if (category === 'all' || category === 'featured' || category === 'Custom') {
    return items;
  }
  const targetCat = normalizeElementCategory(category);
  return items.filter((item) => {
    if (normalizeElementCategory(item.category) !== targetCat) return false;
    if (
      targetCat === 'Holidays' &&
      subcategory &&
      subcategory !== 'all'
    ) {
      return item.subcategory === subcategory;
    }
    return true;
  });
}

/**
 * Downscales large uploaded raster images (PNG/JPG/WebP) to a crisp max dimension
 * (default 1024px) before storing in localStorage so storage doesn't fill up quickly.
 * SVG and GIF data URLs are returned untouched so vector crispness & animation stay intact.
 */
export async function downscaleImageDataUrlForStorage(
  dataUrl: string,
  maxDimension = 1024
): Promise<string> {
  if (
    !dataUrl.startsWith('data:image/') ||
    dataUrl.startsWith('data:image/svg+xml') ||
    dataUrl.startsWith('data:image/gif')
  ) {
    return dataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (w <= maxDimension && h <= maxDimension) {
        resolve(dataUrl);
        return;
      }
      const scale = maxDimension / Math.max(w, h);
      const targetW = Math.max(1, Math.round(w * scale));
      const targetH = Math.max(1, Math.round(h * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);
      try {
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
