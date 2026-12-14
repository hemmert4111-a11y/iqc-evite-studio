import type {
  CustomFramePhotoShape,
  HolidaySubcategory,
  SavedCustomFrame,
  StudioMainCategory,
} from '../types/evite';

export const FRAME_DROP_CATEGORIES: StudioMainCategory[] = [
  'Holidays',
  'Weddings',
  'Birthdays',
  'Baby Shower',
  'Graduation',
  'Custom',
];

export interface SavedLocalFrame {
  id: string;
  name: string;
  category: StudioMainCategory;
  subcategory?: HolidaySubcategory | null;
  imageUrl: string;
  silhouetteMaskUrl?: string;
  defaultShape: CustomFramePhotoShape;
  photoMaskScale: number;
  createdAt: string;
  isLocalSaved: true;
}

export interface SaveLocalFrameInput {
  id?: string;
  name: string;
  imageUrl: string;
  silhouetteMaskUrl?: string;
  defaultShape?: CustomFramePhotoShape;
  photoMaskScale?: number;
}

const DB_NAME = 'iqc_studio_custom_frames';
const DB_VERSION = 1;
const STORE_NAME = 'frames';

function openFramesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(
        new Error(
          'Local frame storage is unavailable in this private browsing session.'
        )
      );
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(
        request.error ??
          new Error('Could not open local frame storage (IndexedDB).')
      );
  });
}

export async function listSavedLocalFrames(): Promise<SavedLocalFrame[]> {
  try {
    const db = await openFramesDb();
    return await new Promise<SavedLocalFrame[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result)
          ? (req.result as SavedLocalFrame[])
          : [];
        rows.sort((a, b) =>
          (b.createdAt || '').localeCompare(a.createdAt || '')
        );
        resolve(rows);
      };
      req.onerror = () =>
        reject(req.error ?? new Error('Failed to read saved frames.'));
      tx.oncomplete = () => db.close();
    });
  } catch (err) {
    console.warn('[savedFramesStorage] IndexedDB unavailable:', err);
    return [];
  }
}

export async function saveLocalFrameToCategory(
  frameData: SaveLocalFrameInput,
  category: StudioMainCategory,
  subcategory?: HolidaySubcategory | null
): Promise<{
  ok: boolean;
  item?: SavedLocalFrame;
  wasUpdated?: boolean;
  error?: string;
}> {
  try {
    const existingList = await listSavedLocalFrames();
    const match = existingList.find(
      (f) =>
        (frameData.id && f.id === frameData.id) ||
        f.imageUrl === frameData.imageUrl
    );

    const normalizedSub: HolidaySubcategory | null =
      category === 'Holidays' ? (subcategory ?? 'Christmas') : null;

    const record: SavedLocalFrame = {
      id:
        match?.id ??
        frameData.id ??
        `local-frame-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: frameData.name.trim() || 'Custom Frame',
      category,
      subcategory: normalizedSub,
      imageUrl: frameData.imageUrl,
      silhouetteMaskUrl: frameData.silhouetteMaskUrl ?? match?.silhouetteMaskUrl,
      defaultShape: frameData.defaultShape ?? match?.defaultShape ?? 'circle',
      photoMaskScale:
        typeof frameData.photoMaskScale === 'number'
          ? Math.max(40, Math.min(115, Math.round(frameData.photoMaskScale)))
          : match?.photoMaskScale ?? 82,
      createdAt: match?.createdAt ?? new Date().toISOString(),
      isLocalSaved: true,
    };

    const db = await openFramesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record);
      req.onsuccess = () => resolve();
      req.onerror = () =>
        reject(req.error ?? new Error('Could not save frame locally.'));
      tx.oncomplete = () => db.close();
    });

    return { ok: true, item: record, wasUpdated: Boolean(match) };
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : 'Unable to save frame locally (storage may be blocked in private mode).';
    return { ok: false, error: msg };
  }
}

export async function moveLocalFrameCategory(
  id: string,
  newCategory: StudioMainCategory,
  newSubcategory?: HolidaySubcategory | null
): Promise<{ ok: boolean; item?: SavedLocalFrame; error?: string }> {
  try {
    const existingList = await listSavedLocalFrames();
    const target = existingList.find((f) => f.id === id);
    if (!target) {
      return { ok: false, error: 'Saved frame not found.' };
    }

    const updated: SavedLocalFrame = {
      ...target,
      category: newCategory,
      subcategory:
        newCategory === 'Holidays' ? (newSubcategory ?? 'Christmas') : null,
    };

    const db = await openFramesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(updated);
      req.onsuccess = () => resolve();
      req.onerror = () =>
        reject(req.error ?? new Error('Could not update saved frame category.'));
      tx.oncomplete = () => db.close();
    });

    return { ok: true, item: updated };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Could not move saved frame.',
    };
  }
}

export async function deleteSavedLocalFrame(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const db = await openFramesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () =>
        reject(req.error ?? new Error('Could not delete saved frame.'));
      tx.oncomplete = () => db.close();
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Could not delete saved frame.',
    };
  }
}

export function savedLocalFrameToCustomFrame(
  saved: SavedLocalFrame
): SavedCustomFrame {
  return {
    id: saved.id,
    name: saved.name,
    imageUrl: saved.imageUrl,
    silhouetteMaskUrl: saved.silhouetteMaskUrl,
    defaultShape: saved.defaultShape,
    photoMaskScale: saved.photoMaskScale,
    category: saved.category,
    subcategory:
      saved.category === 'Holidays' ? (saved.subcategory ?? null) : null,
    isFeatured: false,
    fromSupabase: false,
    isLocalSaved: true,
  };
}
