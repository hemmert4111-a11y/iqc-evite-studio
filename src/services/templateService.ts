import { supabase } from '../lib/supabase';
import { EVITE_TEMPLATES, TEMPLATE_CATEGORIES } from '../data/templates';
import { detectMediaTypeFromUrl } from '../utils/mediaUtils';
import type {
  CustomFramePhotoShape,
  EviteTemplate,
  FontStyle,
  FramePosition,
  PictureFramePresetId,
  SavedCustomFrame,
  TemplateCategory,
  TextBackdropMode,
  TextLayoutPreset,
} from '../types/evite';

interface TemplateRow {
  id: string;
  name: string;
  category: string;
  image_url: string;
  default_font?: string | null;
  default_color?: string | null;
  recommended_layout?: string | null;
  default_frame_id?: string | null;
  custom_frame_url?: string | null;
  frame_shape?: string | null;
  frame_mask_scale?: number | null;
  frame_position?: FramePosition | null;
  // Legacy fallback fields if older rows exist
  default_font_style?: string | null;
  default_text_color?: string | null;
  default_layout?: string | null;
  recommended_backdrop?: string | null;
}

export interface PreAttachedFrameInput {
  defaultFrameId?: PictureFramePresetId | null;
  customFrameBlob?: Blob | null;
  customFrameExt?: string;
  customFrameContentType?: string;
  customFrameUrl?: string | null;
  frameShape?: CustomFramePhotoShape | null;
  frameMaskScale?: number | null;
  framePosition?: FramePosition | null;
}

export interface UploadTemplateInput extends PreAttachedFrameInput {
  name: string;
  category: TemplateCategory;
  defaultTextColor: string;
  defaultFontStyle: FontStyle;
  defaultLayout: TextLayoutPreset;
  file: File;
}

function normalizeCategory(raw: string): TemplateCategory {
  return TEMPLATE_CATEGORIES.includes(raw as TemplateCategory)
    ? (raw as TemplateCategory)
    : 'Minimalist';
}

function normalizeBackdrop(raw?: string | null): TextBackdropMode {
  if (raw === 'soft' || raw === 'auto' || raw === 'none') return raw;
  return 'none';
}

function normalizeLayout(raw?: string | null): TextLayoutPreset {
  if (
    raw === 'classic' ||
    raw === 'editorial-split' ||
    raw === 'modern-left' ||
    raw === 'arched-header' ||
    raw === 'ticket'
  ) {
    return raw;
  }
  return 'classic';
}

function formatSupabaseError(
  prefix: string,
  error: { message?: string; details?: string | null; hint?: string | null } | null
): string {
  if (!error) return `${prefix}: No row returned from public.templates.`;
  const parts = [error.message, error.details, error.hint].filter(Boolean);
  return `${prefix}: ${parts.join(' — ') || 'Unknown Supabase error'}`;
}

function normalizeFrameShape(raw?: string | null): CustomFramePhotoShape | null {
  if (
    raw === 'none' ||
    raw === 'circle' ||
    raw === 'oval' ||
    raw === 'arch' ||
    raw === 'rounded' ||
    raw === 'heart' ||
    raw === 'rectangle'
  ) {
    return raw;
  }
  return null;
}

function normalizeFrameId(raw?: string | null): PictureFramePresetId | null {
  if (raw === 'holiday-wreath') return 'christmas-pine';
  const valid: PictureFramePresetId[] = [
    'gold-ornate',
    'modern-circle',
    'bridal-arch',
    'classic-polaroid',
    'romantic-heart',
    'vintage-scallop',
    'editorial-double',
    'art-deco-gold',
    'christmas-pine',
    'nye-fireworks',
    'wedding-floral-arch',
    'baby-shower-clouds',
    'quinceanera-tiara',
    'birthday-balloons',
    'custom',
  ];
  return valid.includes(raw as PictureFramePresetId)
    ? (raw as PictureFramePresetId)
    : null;
}

function normalizeFramePosition(raw?: FramePosition | null): FramePosition | null {
  if (!raw || typeof raw !== 'object') return null;
  const x = Number(raw.x);
  const y = Number(raw.y);
  const width = Number(raw.width);
  const height = Number(raw.height);
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height)
  ) {
    return null;
  }
  return { x, y, width, height };
}

function mapTemplateRow(row: TemplateRow): EviteTemplate {
  const defaultColor = row.default_color || row.default_text_color || '#1B3B2B';
  const defaultFont =
    ((row.default_font || row.default_font_style) as FontStyle) || 'serif';
  const layout = normalizeLayout(row.recommended_layout || row.default_layout);

  return {
    id: row.id,
    name: row.name,
    category: normalizeCategory(row.category),
    imageUrl: row.image_url,
    defaultTextColor: defaultColor,
    defaultFontStyle: defaultFont,
    headlineFont: defaultFont,
    bodyFont: 'montserrat',
    headlineColor: defaultColor,
    bodyColor: defaultColor,
    accentColor: defaultColor,
    defaultEffect: 'none',
    defaultLayout: layout,
    recommendedBackdrop: normalizeBackdrop(row.recommended_backdrop),
    mediaType: detectMediaTypeFromUrl(row.image_url),
    defaultFrameId: normalizeFrameId(row.default_frame_id),
    customFrameUrl: row.custom_frame_url || null,
    frameShape: normalizeFrameShape(row.frame_shape),
    frameMaskScale:
      typeof row.frame_mask_scale === 'number' &&
      Number.isFinite(row.frame_mask_scale)
        ? Math.max(50, Math.min(100, row.frame_mask_scale))
        : null,
    framePosition: normalizeFramePosition(row.frame_position),
    fromSupabase: true,
  };
}

/**
 * Fetches templates from Supabase `public.templates` ordered newest-first
 * and merges them directly ahead of the built-in starter catalog so newly
 * published templates appear immediately in their active category list.
 */
export async function fetchTemplatesWithFallback(): Promise<EviteTemplate[]> {
  if (!supabase) return EVITE_TEMPLATES;

  try {
    const { data, error } = await supabase
      .from('templates')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[templateService] Failed to fetch public.templates:', error.message);
      return EVITE_TEMPLATES;
    }

    if (!data || data.length === 0) {
      return EVITE_TEMPLATES;
    }

    const remoteTemplates = (data as TemplateRow[]).map(mapTemplateRow);
    const remoteIds = new Set(remoteTemplates.map((t) => t.id));
    const fallbackRemaining = EVITE_TEMPLATES.filter((t) => !remoteIds.has(t.id));
    return [...remoteTemplates, ...fallbackRemaining];
  } catch (err) {
    console.error('[templateService] Unexpected error fetching templates:', err);
    return EVITE_TEMPLATES;
  }
}

/**
 * Uploads a custom transparent frame overlay to the `template-backgrounds`
 * bucket under `frames/...` and returns its public URL.
 */
async function uploadCustomFrameOverlay(
  blob: Blob,
  templateName: string,
  ext = 'png',
  contentType = 'image/png'
): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  const safeSlug = templateName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const framePath = `frames/${Date.now()}-${safeSlug || 'custom-frame'}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('template-backgrounds')
    .upload(framePath, blob, {
      cacheControl: '3600',
      upsert: false,
      contentType,
    });

  if (uploadError) {
    console.error('[templateService] Custom frame upload failed:', uploadError);
    throw new Error(`Custom frame upload failed: ${uploadError.message}`);
  }

  const { data } = supabase.storage
    .from('template-backgrounds')
    .getPublicUrl(framePath);
  return data.publicUrl;
}

async function buildFrameInsertFields(
  input: PreAttachedFrameInput,
  templateName: string
): Promise<Record<string, unknown>> {
  if (!input.defaultFrameId) return {};

  let resolvedCustomFrameUrl = input.customFrameUrl ?? null;
  if (input.defaultFrameId === 'custom' && input.customFrameBlob) {
    resolvedCustomFrameUrl = await uploadCustomFrameOverlay(
      input.customFrameBlob,
      templateName,
      input.customFrameExt || 'png',
      input.customFrameContentType || 'image/png'
    );
  }

  return {
    default_frame_id: input.defaultFrameId,
    custom_frame_url: resolvedCustomFrameUrl,
    frame_shape: input.frameShape ?? 'circle',
    frame_mask_scale: input.frameMaskScale ?? 82,
    frame_position: input.framePosition ?? { x: 50, y: 36, width: 48, height: 42 },
  };
}

/**
 * Uploads a background image/video to the `template-backgrounds` Supabase Storage bucket
 * and inserts a new row into `public.templates` (including optional pre-attached frame fields).
 */
export async function uploadAdminTemplate(
  input: UploadTemplateInput
): Promise<EviteTemplate> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }

  const ext = input.file.name.split('.').pop()?.toLowerCase() || 'png';
  const safeSlug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const filePath = `${input.category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')}/${Date.now()}-${safeSlug || 'template'}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('template-backgrounds')
    .upload(filePath, input.file, {
      cacheControl: '3600',
      upsert: false,
      contentType: input.file.type || undefined,
    });

  if (uploadError) {
    console.error('[templateService] Storage upload failed:', uploadError);
    throw new Error(`Storage upload failed: ${uploadError.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from('template-backgrounds')
    .getPublicUrl(filePath);

  const imageUrl = publicUrlData.publicUrl;
  const frameFields = await buildFrameInsertFields(input, input.name);

  const { data: inserted, error: insertError } = await supabase
    .from('templates')
    .insert([
      {
        name: input.name.trim(),
        category: input.category,
        image_url: imageUrl,
        default_font: input.defaultFontStyle,
        default_color: input.defaultTextColor,
        recommended_layout: input.defaultLayout,
        ...frameFields,
      },
    ])
    .select('*')
    .single<TemplateRow>();

  if (insertError || !inserted) {
    console.error('[templateService] public.templates insert failed:', insertError);
    throw new Error(formatSupabaseError('Database insert failed', insertError));
  }

  return mapTemplateRow(inserted);
}

export interface PublishTemplateUrlInput extends PreAttachedFrameInput {
  name: string;
  category: TemplateCategory;
  imageUrl: string;
  defaultTextColor: string;
  defaultFontStyle: FontStyle;
  defaultLayout: TextLayoutPreset;
}

/**
 * Inserts an already-uploaded Supabase Storage URL (such as one generated by
 * `/.netlify/functions/create-ai-bg`) directly into `public.templates`.
 */
export async function publishTemplateUrl(
  input: PublishTemplateUrlInput
): Promise<EviteTemplate> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }

  const frameFields = await buildFrameInsertFields(input, input.name);

  const { data: inserted, error } = await supabase
    .from('templates')
    .insert([
      {
        name: input.name.trim(),
        category: input.category,
        image_url: input.imageUrl,
        default_font: input.defaultFontStyle,
        default_color: input.defaultTextColor,
        recommended_layout: input.defaultLayout,
        ...frameFields,
      },
    ])
    .select('*')
    .single<TemplateRow>();

  if (error || !inserted) {
    console.error('[templateService] public.templates insert failed:', error);
    throw new Error(formatSupabaseError('Database insert failed', error));
  }

  return mapTemplateRow(inserted);
}

/**
 * Fetches ONLY templates stored in Supabase `public.templates` (ordered newest-first)
 * for the authenticated `/admin` management list.
 */
export async function fetchPublishedTemplates(): Promise<EviteTemplate[]> {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('templates')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[templateService] Failed to load published templates:', error);
    throw new Error(formatSupabaseError('Failed to load published templates', error));
  }

  return ((data ?? []) as TemplateRow[]).map(mapTemplateRow);
}

/**
 * Extracts the bucket-relative storage path from a Supabase Storage URL
 * (e.g. `.../storage/v1/object/public/template-backgrounds/holidays/123-card.png` -> `holidays/123-card.png`).
 */
export function extractStorageFilePath(
  mediaUrl: string,
  bucket = 'template-backgrounds'
): string | null {
  if (!mediaUrl) return null;
  try {
    const parsed = new URL(mediaUrl);
    const markers = [
      `/storage/v1/object/public/${bucket}/`,
      `/storage/v1/object/authenticated/${bucket}/`,
      `/storage/v1/object/sign/${bucket}/`,
    ];
    for (const marker of markers) {
      const idx = parsed.pathname.indexOf(marker);
      if (idx !== -1) {
        const rawPath = parsed.pathname.slice(idx + marker.length);
        const decoded = decodeURIComponent(rawPath).replace(/^\/+/, '');
        return decoded || null;
      }
    }
  } catch {
    const marker = `/storage/v1/object/public/${bucket}/`;
    const idx = mediaUrl.indexOf(marker);
    if (idx !== -1) {
      const clean = mediaUrl.slice(idx + marker.length).split(/[?#]/)[0];
      return decodeURIComponent(clean).replace(/^\/+/, '') || null;
    }
  }
  return null;
}

/**
 * Permanently deletes a published template from both Supabase Storage
 * (`template-backgrounds` bucket) and the `public.templates` table.
 */
export async function deleteAdminTemplate(template: EviteTemplate): Promise<void> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }

  const pathsToRemove: string[] = [];
  const bgPath = extractStorageFilePath(template.imageUrl, 'template-backgrounds');
  if (bgPath) pathsToRemove.push(bgPath);
  if (template.customFrameUrl) {
    const framePath = extractStorageFilePath(
      template.customFrameUrl,
      'template-backgrounds'
    );
    if (framePath) pathsToRemove.push(framePath);
  }

  if (pathsToRemove.length > 0) {
    const { error: storageError } = await supabase.storage
      .from('template-backgrounds')
      .remove(pathsToRemove);
    if (storageError) {
      console.warn(
        '[templateService] Storage file removal warning (continuing DB delete):',
        storageError.message
      );
    }
  }

  const { error: deleteError } = await supabase
    .from('templates')
    .delete()
    .eq('id', template.id);

  if (deleteError) {
    console.error('[templateService] public.templates delete failed:', deleteError);
    throw new Error(formatSupabaseError('Database delete failed', deleteError));
  }
}

/**
 * Lists all reusable custom frame overlays saved in the `template-backgrounds`
 * Supabase Storage bucket under `frames/`.
 */
export async function listSavedSupabaseCustomFrames(): Promise<SavedCustomFrame[]> {
  if (!supabase) return [];

  try {
    const { data, error } = await supabase.storage
      .from('template-backgrounds')
      .list('frames', {
        limit: 50,
        sortBy: { column: 'created_at', order: 'desc' },
      });

    if (error || !data) return [];

    return data
      .filter((item) => item.name && !item.name.startsWith('.') && /\.(png|svg|webp)$/i.test(item.name))
      .map((item) => {
        const path = `frames/${item.name}`;
        const { data: urlData } = supabase!.storage
          .from('template-backgrounds')
          .getPublicUrl(path);
        const cleanLabel = item.name
          .replace(/^\d+-/, '')
          .replace(/\.[^.]+$/, '')
          .replace(/[-_]+/g, ' ')
          .trim();
        return {
          id: path,
          name: cleanLabel || 'Custom Frame',
          imageUrl: urlData.publicUrl,
          defaultShape: 'rounded' as CustomFramePhotoShape,
          fromSupabase: true,
        };
      });
  } catch {
    return [];
  }
}

/**
 * Uploads and saves a reusable transparent custom frame overlay into
 * `template-backgrounds/frames/...` so it can be picked on any template.
 */
export async function saveAdminCustomFrame(
  blob: Blob,
  name: string,
  ext = 'png',
  contentType = 'image/png',
  defaultShape: CustomFramePhotoShape = 'rounded'
): Promise<SavedCustomFrame> {
  const imageUrl = await uploadCustomFrameOverlay(blob, name, ext, contentType);
  const path = extractStorageFilePath(imageUrl, 'template-backgrounds') || `frames/${Date.now()}`;
  return {
    id: path,
    name: name.trim() || 'Custom Frame',
    imageUrl,
    defaultShape,
    fromSupabase: true,
  };
}

/**
 * Deletes a saved custom frame overlay from `template-backgrounds/frames/...`.
 */
export async function deleteAdminCustomFrame(imageUrl: string): Promise<void> {
  if (!supabase) return;
  const path = extractStorageFilePath(imageUrl, 'template-backgrounds');
  if (!path) return;
  const { error } = await supabase.storage
    .from('template-backgrounds')
    .remove([path]);
  if (error) {
    throw new Error(`Failed to remove saved frame: ${error.message}`);
  }
}
