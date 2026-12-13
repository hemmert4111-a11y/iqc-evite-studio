import type {
  AspectRatioMode,
  BackgroundMediaType,
  EviteTemplate,
  HolidaySubcategory,
  StudioMainCategory,
} from '../types/evite';

export const TEMPLATE_DROP_CATEGORIES: StudioMainCategory[] = [
  'Holidays',
  'Weddings',
  'Birthdays',
  'Baby Shower',
  'Graduation',
  'Custom',
];

export interface SavedLocalTemplate {
  id: string;
  name: string;
  category: StudioMainCategory;
  subcategory?: HolidaySubcategory | null;
  aspectRatio: AspectRatioMode;
  mediaDataUrl: string;
  mimeType: string;
  mediaType: BackgroundMediaType;
  createdAt: string;
  isLocalCustom: true;
}

const DB_NAME = 'iqc_studio_custom_templates';
const DB_VERSION = 1;
const STORE_NAME = 'templates';

function openTemplatesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(
        new Error(
          'Local template storage is unavailable in this private browsing session.'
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
          new Error('Could not open local template storage (IndexedDB).')
      );
  });
}

export async function listSavedTemplates(): Promise<SavedLocalTemplate[]> {
  try {
    const db = await openTemplatesDb();
    return await new Promise<SavedLocalTemplate[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result)
          ? (req.result as SavedLocalTemplate[])
          : [];
        rows.sort((a, b) =>
          (b.createdAt || '').localeCompare(a.createdAt || '')
        );
        resolve(rows);
      };
      req.onerror = () =>
        reject(req.error ?? new Error('Failed to read saved templates.'));
      tx.oncomplete = () => db.close();
    });
  } catch (err) {
    console.warn('[savedTemplatesStorage] IndexedDB unavailable:', err);
    return [];
  }
}

export interface SaveTemplateInput {
  id?: string;
  name: string;
  aspectRatio: AspectRatioMode;
  mediaDataUrl: string;
  mimeType?: string;
  mediaType?: BackgroundMediaType;
}

export async function saveTemplateToCategory(
  templateData: SaveTemplateInput,
  category: StudioMainCategory,
  subcategory?: HolidaySubcategory | null
): Promise<{
  ok: boolean;
  item?: SavedLocalTemplate;
  wasUpdated?: boolean;
  error?: string;
}> {
  try {
    const existingList = await listSavedTemplates();
    const match = existingList.find(
      (t) =>
        (templateData.id && t.id === templateData.id) ||
        t.mediaDataUrl === templateData.mediaDataUrl
    );

    const normalizedSub: HolidaySubcategory | null =
      category === 'Holidays' ? (subcategory ?? 'Christmas') : null;

    const record: SavedLocalTemplate = {
      id:
        match?.id ??
        templateData.id ??
        `local-tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: templateData.name.trim() || 'Custom Background',
      category,
      subcategory: normalizedSub,
      aspectRatio: templateData.aspectRatio || '5:7',
      mediaDataUrl: templateData.mediaDataUrl,
      mimeType: templateData.mimeType || 'image/png',
      mediaType: templateData.mediaType || 'image',
      createdAt: match?.createdAt ?? new Date().toISOString(),
      isLocalCustom: true,
    };

    const db = await openTemplatesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record);
      req.onsuccess = () => resolve();
      req.onerror = () =>
        reject(req.error ?? new Error('Could not save background locally.'));
      tx.oncomplete = () => db.close();
    });

    return { ok: true, item: record, wasUpdated: Boolean(match) };
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : 'Unable to save background locally (storage may be blocked in private mode).';
    return { ok: false, error: msg };
  }
}

export async function moveSavedTemplateCategory(
  id: string,
  newCategory: StudioMainCategory,
  newSubcategory?: HolidaySubcategory | null
): Promise<{ ok: boolean; item?: SavedLocalTemplate; error?: string }> {
  try {
    const existingList = await listSavedTemplates();
    const target = existingList.find((t) => t.id === id);
    if (!target) {
      return { ok: false, error: 'Saved template not found.' };
    }

    const updated: SavedLocalTemplate = {
      ...target,
      category: newCategory,
      subcategory:
        newCategory === 'Holidays' ? (newSubcategory ?? 'Christmas') : null,
    };

    const db = await openTemplatesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(updated);
      req.onsuccess = () => resolve();
      req.onerror = () =>
        reject(req.error ?? new Error('Could not update saved template category.'));
      tx.oncomplete = () => db.close();
    });

    return { ok: true, item: updated };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Could not move saved background.',
    };
  }
}

export async function deleteSavedTemplate(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const db = await openTemplatesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () =>
        reject(req.error ?? new Error('Could not delete saved template.'));
      tx.oncomplete = () => db.close();
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Could not delete saved background.',
    };
  }
}

export function savedLocalTemplateToEviteTemplate(
  saved: SavedLocalTemplate
): EviteTemplate {
  return {
    id: saved.id,
    name: saved.name,
    category: saved.category,
    subcategory: saved.category === 'Holidays' ? (saved.subcategory ?? null) : null,
    imageUrl: saved.mediaDataUrl,
    mediaType: saved.mediaType,
    aspectRatio: saved.aspectRatio,
    defaultTextColor: '#FFFDF8',
    recommendedBackdrop: 'soft',
    isCustom: true,
    isLocalSaved: true,
    fromSupabase: false,
  };
}
