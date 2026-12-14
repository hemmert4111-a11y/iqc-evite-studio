import { supabase } from '../lib/supabase';
import { EVITE_TEMPLATES } from '../data/templates';
import {
  inferHolidaySubcategory,
  normalizeElementCategory,
  normalizeHolidaySubcategory,
  normalizeStudioCategory,
} from '../data/categories';
import {
  detectElementMediaType,
  normalizeElementAnimationPreset,
} from '../utils/elementAnimationEngine';
import { normalizeCustomParticleMotionPattern } from '../utils/motionEngine';
import { detectMediaTypeFromUrl } from '../utils/mediaUtils';
import type {
  AspectRatioMode,
  CustomFramePhotoShape,
  CustomItemKind,
  CustomParticleMotionPattern,
  ElementAnimationPreset,
  ElementMainCategory,
  ElementMediaType,
  EviteTemplate,
  FontStyle,
  FramePosition,
  HolidaySubcategory,
  PictureFramePresetId,
  SavedCustomElement,
  SavedCustomFrame,
  SavedCustomParticleOverlay,
  StudioMainCategory,
  TemplateCategory,
  TextBackdropMode,
  TextLayoutPreset,
} from '../types/evite';

interface TemplateRow {
  id: string;
  name: string;
  category: string;
  subcategory?: string | null;
  is_featured?: boolean | null;
  image_url: string;
  default_font?: string | null;
  default_color?: string | null;
  recommended_layout?: string | null;
  aspect_ratio?: string | null;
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
  subcategory?: HolidaySubcategory | null;
  isFeatured?: boolean;
  defaultTextColor: string;
  defaultFontStyle: FontStyle;
  defaultLayout: TextLayoutPreset;
  aspectRatio?: AspectRatioMode;
  file: File;
}

function normalizeAspectRatio(raw?: string | null): AspectRatioMode {
  if (raw === '7:5' || raw === '9:16' || raw === '5:7') return raw;
  return '5:7';
}

function normalizeCategory(raw: string): StudioMainCategory {
  return normalizeStudioCategory(raw);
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
    raw === 'ticket' ||
    raw === 'top-bottom-split' ||
    raw === 'monogram-crest' ||
    raw === 'asymmetric-cascade' ||
    raw === 'bold-poster-stack' ||
    raw === 'ribbon-badge'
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
  const category = normalizeCategory(row.category);
  const subcategory =
    normalizeHolidaySubcategory(row.subcategory) ??
    (category === 'Holidays' ? inferHolidaySubcategory(row.name, row.id) : null);

  return {
    id: row.id,
    name: row.name,
    category,
    subcategory,
    isFeatured: row.is_featured === true,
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
    aspectRatio: normalizeAspectRatio(row.aspect_ratio),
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
  const normalizedCat = normalizeCategory(input.category);

  if (input.isFeatured) {
    await supabase
      .from('templates')
      .update({ is_featured: false })
      .eq('category', normalizedCat);
  }

  const basePayload: Record<string, unknown> = {
    name: input.name.trim(),
    category: normalizedCat,
    image_url: imageUrl,
    default_font: input.defaultFontStyle,
    default_color: input.defaultTextColor,
    recommended_layout: input.defaultLayout,
    aspect_ratio: normalizeAspectRatio(input.aspectRatio),
    ...frameFields,
  };
  if (input.subcategory) {
    basePayload.subcategory = input.subcategory;
  }
  if (input.isFeatured) {
    basePayload.is_featured = true;
  }

  let { data: inserted, error: insertError } = await supabase
    .from('templates')
    .insert([basePayload])
    .select('*')
    .single<TemplateRow>();

  // Graceful fallback if `aspect_ratio` column has not been migrated in Supabase yet
  if (insertError && /aspect_ratio/i.test(insertError.message || '')) {
    const fallbackPayload = { ...basePayload };
    delete fallbackPayload.aspect_ratio;
    const retry = await supabase
      .from('templates')
      .insert([fallbackPayload])
      .select('*')
      .single<TemplateRow>();
    inserted = retry.data;
    insertError = retry.error;
  }

  if (insertError || !inserted) {
    console.error('[templateService] public.templates insert failed:', insertError);
    throw new Error(formatSupabaseError('Database insert failed', insertError));
  }

  return mapTemplateRow(inserted);
}

export interface PublishTemplateUrlInput extends PreAttachedFrameInput {
  name: string;
  category: TemplateCategory;
  subcategory?: HolidaySubcategory | null;
  isFeatured?: boolean;
  imageUrl: string;
  defaultTextColor: string;
  defaultFontStyle: FontStyle;
  defaultLayout: TextLayoutPreset;
  aspectRatio?: AspectRatioMode;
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
  const normalizedCat = normalizeCategory(input.category);

  if (input.isFeatured) {
    await supabase
      .from('templates')
      .update({ is_featured: false })
      .eq('category', normalizedCat);
  }

  const basePayload: Record<string, unknown> = {
    name: input.name.trim(),
    category: normalizedCat,
    image_url: input.imageUrl,
    default_font: input.defaultFontStyle,
    default_color: input.defaultTextColor,
    recommended_layout: input.defaultLayout,
    aspect_ratio: normalizeAspectRatio(input.aspectRatio),
    ...frameFields,
  };
  if (input.subcategory) {
    basePayload.subcategory = input.subcategory;
  }
  if (input.isFeatured) {
    basePayload.is_featured = true;
  }

  let { data: inserted, error } = await supabase
    .from('templates')
    .insert([basePayload])
    .select('*')
    .single<TemplateRow>();

  if (error && /aspect_ratio/i.test(error.message || '')) {
    const fallbackPayload = { ...basePayload };
    delete fallbackPayload.aspect_ratio;
    const retry = await supabase
      .from('templates')
      .insert([fallbackPayload])
      .select('*')
      .single<TemplateRow>();
    inserted = retry.data;
    error = retry.error;
  }

  if (error || !inserted) {
    console.error('[templateService] public.templates insert failed:', error);
    throw new Error(formatSupabaseError('Database insert failed', error));
  }

  return mapTemplateRow(inserted);
}

/**
 * Toggles `is_featured` on a published template in `public.templates`,
 * automatically un-featuring any previous featured template in the same category.
 */
export async function toggleTemplateFeatured(
  template: EviteTemplate,
  nextFeatured: boolean
): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  const normalizedCat = normalizeCategory(template.category);

  if (nextFeatured) {
    const { error: clearErr } = await supabase
      .from('templates')
      .update({ is_featured: false })
      .eq('category', normalizedCat);
    if (clearErr) {
      throw new Error(formatSupabaseError('Failed to clear previous featured template', clearErr));
    }
  }

  const { error } = await supabase
    .from('templates')
    .update({ is_featured: nextFeatured })
    .eq('id', template.id);

  if (error) {
    throw new Error(formatSupabaseError('Failed to update featured status', error));
  }
}

/**
 * Moves a published template in `public.templates` to a new main category
 * (and holiday sub-category when `category === 'Holidays'`). Automatically
 * clears any leftover `subcategory` (`null`) when moving out of Holidays so
 * the template never lingers under Christmas or another holiday sub-category.
 */
export async function updateTemplateCategory(
  templateId: string,
  category: StudioMainCategory | TemplateCategory,
  subcategory?: HolidaySubcategory | null
): Promise<EviteTemplate> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }

  const normalizedCat = normalizeCategory(category);
  const nextSubcategory: HolidaySubcategory | null =
    normalizedCat === 'Holidays'
      ? normalizeHolidaySubcategory(subcategory) ?? 'Christmas'
      : null;

  const { data, error } = await supabase
    .from('templates')
    .update({
      category: normalizedCat,
      subcategory: nextSubcategory,
    })
    .eq('id', templateId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(
      formatSupabaseError('Failed to update template category', error)
    );
  }

  return mapTemplateRow(data as TemplateRow);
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

interface CustomFrameRow {
  id: string;
  name: string;
  category?: string | null;
  subcategory?: string | null;
  is_featured?: boolean | null;
  frame_url: string;
  frame_shape?: string | null;
  frame_mask_scale?: number | null;
  created_at?: string;
}

/**
 * Checks whether a custom frame URL is still referenced by `public.custom_frames`
 * or any template row in `public.templates`.
 */
async function isFrameUrlStillReferenced(
  frameUrl: string,
  excludeTemplateId?: string
): Promise<boolean> {
  if (!supabase || !frameUrl) return false;

  // Check public.custom_frames
  const { data: savedRows, error: savedErr } = await supabase
    .from('custom_frames')
    .select('id')
    .eq('frame_url', frameUrl)
    .limit(1);
  if (!savedErr && savedRows && savedRows.length > 0) {
    return true;
  }

  // Check public.templates
  let query = supabase
    .from('templates')
    .select('id')
    .eq('custom_frame_url', frameUrl)
    .limit(1);
  if (excludeTemplateId) {
    query = query.neq('id', excludeTemplateId);
  }
  const { data: tplRows, error: tplErr } = await query;
  if (!tplErr && tplRows && tplRows.length > 0) {
    return true;
  }

  return false;
}

/**
 * Permanently deletes a published template from `public.templates` and cleans up
 * its background file from Supabase Storage. Only deletes `custom_frame_url` from
 * Storage if it is NOT referenced by `public.custom_frames` or any other template.
 */
export async function deleteAdminTemplate(template: EviteTemplate): Promise<void> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }

  const { error: deleteError } = await supabase
    .from('templates')
    .delete()
    .eq('id', template.id);

  if (deleteError) {
    console.error('[templateService] public.templates delete failed:', deleteError);
    throw new Error(formatSupabaseError('Database delete failed', deleteError));
  }

  const pathsToRemove: string[] = [];
  const bgPath = extractStorageFilePath(template.imageUrl, 'template-backgrounds');
  if (bgPath) pathsToRemove.push(bgPath);

  if (template.customFrameUrl) {
    const stillUsed = await isFrameUrlStillReferenced(
      template.customFrameUrl,
      template.id
    );
    if (!stillUsed) {
      const framePath = extractStorageFilePath(
        template.customFrameUrl,
        'template-backgrounds'
      );
      if (framePath) pathsToRemove.push(framePath);
    }
  }

  if (pathsToRemove.length > 0) {
    const { error: storageError } = await supabase.storage
      .from('template-backgrounds')
      .remove(pathsToRemove);
    if (storageError) {
      console.warn(
        '[templateService] Storage file removal warning:',
        storageError.message
      );
    }
  }
}

/** Alias for `deleteAdminTemplate` for concise imports. */
export const deleteTemplate = deleteAdminTemplate;

/**
 * Lists all reusable custom frames saved in `public.custom_frames` (newest first),
 * falling back cleanly to listing `template-backgrounds/frames/` if the table
 * has not been migrated yet.
 */
export async function listSavedSupabaseCustomFrames(): Promise<SavedCustomFrame[]> {
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from('custom_frames')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      return (data as CustomFrameRow[]).map((row) => {
        const category = normalizeCategory(row.category || 'Custom');
        const subcategory =
          normalizeHolidaySubcategory(row.subcategory) ??
          (category === 'Holidays' ? inferHolidaySubcategory(row.name, row.id) : null);
        return {
          id: row.id,
          name: row.name,
          imageUrl: row.frame_url,
          defaultShape: normalizeFrameShape(row.frame_shape) ?? 'circle',
          photoMaskScale:
            typeof row.frame_mask_scale === 'number' &&
            Number.isFinite(row.frame_mask_scale)
              ? Math.max(50, Math.min(100, row.frame_mask_scale))
              : 82,
          category,
          subcategory,
          isFeatured: row.is_featured === true,
          fromSupabase: true,
        };
      });
    }

    // Fallback to storage listing if public.custom_frames table is not yet created
    const { data: storageData, error: storageErr } = await supabase.storage
      .from('template-backgrounds')
      .list('frames', {
        limit: 50,
        sortBy: { column: 'created_at', order: 'desc' },
      });

    if (storageErr || !storageData) return [];

    return storageData
      .filter(
        (item) =>
          item.name &&
          !item.name.startsWith('.') &&
          /\.(png|svg|webp)$/i.test(item.name)
      )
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
          defaultShape: 'circle' as CustomFramePhotoShape,
          photoMaskScale: 82,
          fromSupabase: true,
        };
      });
  } catch {
    return [];
  }
}

/**
 * Uploads a transparent custom frame overlay to `template-backgrounds/frames/...`
 * and inserts a reusable record into `public.custom_frames`.
 */
export async function saveAdminCustomFrame(
  blob: Blob,
  name: string,
  ext = 'png',
  contentType = 'image/png',
  defaultShape: CustomFramePhotoShape = 'circle',
  photoMaskScale = 82,
  category: StudioMainCategory = 'Custom',
  subcategory: HolidaySubcategory | null = null,
  isFeatured = false
): Promise<SavedCustomFrame> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const cleanName = name.trim() || 'Custom Frame';
  const frameUrl = await uploadCustomFrameOverlay(blob, cleanName, ext, contentType);
  const normalizedCat = normalizeCategory(category);

  if (isFeatured) {
    await supabase
      .from('custom_frames')
      .update({ is_featured: false })
      .eq('category', normalizedCat);
  }

  const payload: Record<string, unknown> = {
    name: cleanName,
    category: normalizedCat,
    frame_url: frameUrl,
    frame_shape: defaultShape,
    frame_mask_scale: photoMaskScale,
    is_featured: isFeatured,
  };
  if (subcategory) {
    payload.subcategory = subcategory;
  }

  const { data: inserted, error: insertError } = await supabase
    .from('custom_frames')
    .insert([payload])
    .select('*')
    .single<CustomFrameRow>();

  if (!insertError && inserted) {
    return {
      id: inserted.id,
      name: inserted.name,
      imageUrl: inserted.frame_url,
      defaultShape: normalizeFrameShape(inserted.frame_shape) ?? defaultShape,
      photoMaskScale: inserted.frame_mask_scale ?? photoMaskScale,
      category: normalizeCategory(inserted.category || normalizedCat),
      subcategory: normalizeHolidaySubcategory(inserted.subcategory) ?? subcategory,
      isFeatured: inserted.is_featured === true,
      fromSupabase: true,
    };
  }

  // If public.custom_frames table is not yet created, still return the uploaded Storage URL
  console.warn(
    '[templateService] public.custom_frames insert warning (using storage fallback):',
    insertError?.message
  );
  const path =
    extractStorageFilePath(frameUrl, 'template-backgrounds') ||
    `frames/${Date.now()}`;
  return {
    id: path,
    name: cleanName,
    imageUrl: frameUrl,
    defaultShape,
    photoMaskScale,
    category: normalizedCat,
    subcategory,
    isFeatured,
    fromSupabase: true,
  };
}

/**
 * Toggles `is_featured` on a saved custom frame in `public.custom_frames`,
 * automatically un-featuring any previous featured frame in the same category.
 */
export async function toggleCustomFrameFeatured(
  frame: SavedCustomFrame,
  nextFeatured: boolean
): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  const normalizedCat = normalizeCategory(frame.category || 'Custom');

  if (nextFeatured) {
    const { error: clearErr } = await supabase
      .from('custom_frames')
      .update({ is_featured: false })
      .eq('category', normalizedCat);
    if (clearErr) {
      throw new Error(formatSupabaseError('Failed to clear previous featured frame', clearErr));
    }
  }

  const { error } = await supabase
    .from('custom_frames')
    .update({ is_featured: nextFeatured })
    .eq('id', frame.id);

  if (error) {
    throw new Error(formatSupabaseError('Failed to update frame featured status', error));
  }
}

/**
 * Moves an admin-published custom frame in `public.custom_frames` to a new
 * category (and optional Holiday sub-category; clears subcategory when moving
 * out of Holidays).
 */
export async function updateAdminCustomFrameCategory(
  frameId: string,
  nextCategory: StudioMainCategory,
  nextSubcategory: HolidaySubcategory | null
): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  if (frameId.startsWith('frames/')) {
    throw new Error('This legacy storage frame cannot be moved in the database.');
  }

  const normalizedCat = normalizeCategory(nextCategory);
  const resolvedSub =
    normalizedCat === 'Holidays'
      ? normalizeHolidaySubcategory(nextSubcategory)
      : null;

  const { error } = await supabase
    .from('custom_frames')
    .update({
      category: normalizedCat,
      subcategory: resolvedSub,
    })
    .eq('id', frameId);

  if (error) {
    throw new Error(
      formatSupabaseError('Failed to update custom frame category', error)
    );
  }
}

/**
 * Removes a saved frame from `public.custom_frames` and deletes its underlying
 * file from Supabase Storage only if no template still references it.
 */
export async function deleteAdminCustomFrame(frame: SavedCustomFrame): Promise<void> {
  if (!supabase) return;

  // Delete DB row if ID looks like a UUID (not a fallback storage path)
  if (!frame.id.startsWith('frames/')) {
    const { error: dbErr } = await supabase
      .from('custom_frames')
      .delete()
      .eq('id', frame.id);
    if (dbErr) {
      throw new Error(formatSupabaseError('Failed to delete saved frame', dbErr));
    }
  }

  // Only delete underlying storage object if no template still uses this frame URL
  const { data: tplRows } = await supabase
    .from('templates')
    .select('id')
    .eq('custom_frame_url', frame.imageUrl)
    .limit(1);

  if (!tplRows || tplRows.length === 0) {
    const path = extractStorageFilePath(frame.imageUrl, 'template-backgrounds');
    if (path) {
      const { error: storageErr } = await supabase.storage
        .from('template-backgrounds')
        .remove([path]);
      if (storageErr) {
        console.warn(
          '[templateService] Storage removal warning for custom frame:',
          storageErr.message
        );
      }
    }
  }
}

// ============================================================================
// Reusable Custom Elements & Stickers Library (`public.custom_elements`)
// ============================================================================

interface CustomElementRow {
  id: string;
  name: string;
  element_url: string;
  media_type?: string | null;
  item_kind?: string | null;
  category?: string | null;
  subcategory?: string | null;
  default_animation?: string | null;
  is_featured?: boolean | null;
  created_at?: string;
}

function mapCustomElementRow(row: CustomElementRow): SavedCustomElement {
  const category = normalizeElementCategory(row.category);
  const subcategory =
    normalizeHolidaySubcategory(row.subcategory) ??
    (category === 'Holidays' ? inferHolidaySubcategory(row.name, row.id) : null);
  const itemKind: CustomItemKind =
    row.item_kind === 'sticker' ? 'sticker' : 'element';

  return {
    id: row.id,
    name: row.name,
    elementUrl: row.element_url,
    mediaType: detectElementMediaType(
      row.element_url,
      (row.media_type as ElementMediaType | undefined) || undefined
    ),
    itemKind,
    category,
    subcategory,
    defaultAnimation: normalizeElementAnimationPreset(row.default_animation),
    isFeatured: Boolean(row.is_featured),
    fromSupabase: true,
  };
}

/**
 * Fetches reusable admin-published custom elements & stickers from `public.custom_elements`
 * (newest first). Optionally filters by `item_kind` (`'element' | 'sticker'`).
 */
export async function listSavedSupabaseCustomElements(
  itemKind?: CustomItemKind
): Promise<SavedCustomElement[]> {
  if (!supabase) return [];

  let query = supabase
    .from('custom_elements')
    .select('*')
    .order('created_at', { ascending: false });

  if (itemKind) {
    query = query.eq('item_kind', itemKind);
  }

  const { data, error } = await query;

  if (error) {
    console.warn('[templateService] custom_elements query skipped:', error.message);
    return [];
  }

  return ((data ?? []) as CustomElementRow[]).map(mapCustomElementRow);
}

export interface SaveAdminCustomElementInput {
  name: string;
  file?: File;
  /** Optional processed data URL (e.g. PNG after automatic background knockout) */
  processedDataUrl?: string;
  mediaType: ElementMediaType;
  itemKind?: CustomItemKind;
  category: ElementMainCategory;
  subcategory?: HolidaySubcategory | null;
  defaultAnimation: ElementAnimationPreset;
  isFeatured?: boolean;
}

/**
 * Uploads a custom element/sticker to `template-backgrounds/elements/{timestamp}-{name}.{ext}`
 * and inserts a reusable row into `public.custom_elements`.
 */
export async function saveAdminCustomElement(
  input: SaveAdminCustomElementInput
): Promise<SavedCustomElement> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }

  let uploadBlob: Blob;
  let ext = 'png';
  let contentType = 'image/png';

  if (input.processedDataUrl && input.mediaType === 'image') {
    const res = await fetch(input.processedDataUrl);
    uploadBlob = await res.blob();
    contentType = uploadBlob.type || 'image/png';
    ext = contentType.includes('webp') ? 'webp' : 'png';
  } else if (input.file) {
    uploadBlob = input.file;
    contentType = input.file.type || 'application/octet-stream';
    const rawExt = input.file.name.split('.').pop()?.toLowerCase() || '';
    if (['svg', 'png', 'webp', 'gif', 'webm', 'mp4', 'mov', 'jpg', 'jpeg'].includes(rawExt)) {
      ext = rawExt;
    } else if (input.mediaType === 'svg') {
      ext = 'svg';
    } else if (input.mediaType === 'gif') {
      ext = 'gif';
    } else if (input.mediaType === 'video') {
      ext = contentType.includes('webm') ? 'webm' : 'mp4';
    }
  } else {
    throw new Error('Please choose a file to upload.');
  }

  const safeName = input.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'element';
  const filePath = `elements/${Date.now()}-${safeName}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('template-backgrounds')
    .upload(filePath, uploadBlob, {
      cacheControl: '3600',
      upsert: false,
      contentType,
    });

  if (uploadError) {
    throw new Error(formatSupabaseError('Element storage upload failed', uploadError));
  }

  const { data: urlData } = supabase.storage
    .from('template-backgrounds')
    .getPublicUrl(filePath);
  const publicUrl = urlData.publicUrl;

  const itemKind: CustomItemKind =
    input.itemKind === 'sticker' ? 'sticker' : 'element';
  const normalizedCategory = normalizeElementCategory(input.category);
  const normalizedSubcategory =
    normalizedCategory === 'Holidays'
      ? normalizeHolidaySubcategory(input.subcategory)
      : null;

  if (input.isFeatured) {
    await supabase
      .from('custom_elements')
      .update({ is_featured: false })
      .eq('category', normalizedCategory)
      .eq('item_kind', itemKind)
      .eq('is_featured', true);
  }

  const { data, error } = await supabase
    .from('custom_elements')
    .insert({
      name: input.name.trim() || (itemKind === 'sticker' ? 'Custom Sticker' : 'Custom Element'),
      element_url: publicUrl,
      media_type: input.mediaType,
      item_kind: itemKind,
      category: normalizedCategory,
      subcategory: normalizedSubcategory,
      default_animation: input.defaultAnimation,
      is_featured: Boolean(input.isFeatured),
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(
      formatSupabaseError('Failed to save custom element record', error)
    );
  }

  return mapCustomElementRow(data as CustomElementRow);
}

/**
 * Toggles `is_featured` on a `public.custom_elements` row (automatically clearing
 * any previously featured element in the same category when enabling).
 */
export async function toggleCustomElementFeatured(
  id: string,
  category: ElementMainCategory,
  nextFeatured: boolean,
  itemKind: CustomItemKind = 'element'
): Promise<void> {
  if (!supabase) return;
  const normalizedCategory = normalizeElementCategory(category);

  if (nextFeatured) {
    const { error: clearErr } = await supabase
      .from('custom_elements')
      .update({ is_featured: false })
      .eq('category', normalizedCategory)
      .eq('item_kind', itemKind)
      .eq('is_featured', true);
    if (clearErr) {
      throw new Error(formatSupabaseError('Failed to clear previous featured element', clearErr));
    }
  }

  const { error } = await supabase
    .from('custom_elements')
    .update({ is_featured: nextFeatured })
    .eq('id', id);

  if (error) {
    throw new Error(formatSupabaseError('Failed to update featured element', error));
  }
}

/**
 * Deletes an admin-published element from `public.custom_elements` and removes
 * its underlying file from Supabase Storage (`template-backgrounds/elements/...`).
 */
export async function deleteAdminCustomElement(
  element: SavedCustomElement
): Promise<void> {
  if (!supabase) return;

  const { error: dbErr } = await supabase
    .from('custom_elements')
    .delete()
    .eq('id', element.id);

  if (dbErr) {
    throw new Error(formatSupabaseError('Failed to delete custom element', dbErr));
  }

  const path = extractStorageFilePath(element.elementUrl, 'template-backgrounds');
  if (path) {
    const { error: storageErr } = await supabase.storage
      .from('template-backgrounds')
      .remove([path]);
    if (storageErr) {
      console.warn(
        '[templateService] Storage removal warning for custom element:',
        storageErr.message
      );
    }
  }
}

// ============================================================================
// Reusable Custom Animated Particle Overlays (`public.custom_particle_overlays`)
// ============================================================================

interface CustomParticleRow {
  id: string;
  name: string;
  sprite_url: string;
  motion_pattern?: string | null;
  include_sparkles?: boolean | null;
  particle_size?: number | null;
  particle_density?: number | null;
  particle_speed?: number | string | null;
  category?: string | null;
  subcategory?: string | null;
  is_featured?: boolean | null;
  created_at?: string;
}

function mapCustomParticleRow(row: CustomParticleRow): SavedCustomParticleOverlay {
  const category = normalizeElementCategory(row.category);
  const subcategory =
    normalizeHolidaySubcategory(row.subcategory) ??
    (category === 'Holidays' ? inferHolidaySubcategory(row.name, row.id) : null);

  return {
    id: row.id,
    name: row.name,
    spriteUrl: row.sprite_url,
    motionPattern: normalizeCustomParticleMotionPattern(row.motion_pattern),
    includeSparkles: row.include_sparkles !== false,
    particleSize: Number(row.particle_size) || 26,
    particleDensity: Number(row.particle_density) || 28,
    particleSpeed: Number(row.particle_speed) || 1,
    category,
    subcategory,
    isFeatured: Boolean(row.is_featured),
    fromSupabase: true,
  };
}

export async function listSavedSupabaseCustomParticles(): Promise<
  SavedCustomParticleOverlay[]
> {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('custom_particle_overlays')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.warn(
      '[templateService] custom_particle_overlays query skipped:',
      error.message
    );
    return [];
  }

  return ((data ?? []) as CustomParticleRow[]).map(mapCustomParticleRow);
}

export interface SaveAdminCustomParticleInput {
  name: string;
  file?: File;
  processedDataUrl?: string;
  motionPattern: CustomParticleMotionPattern;
  includeSparkles: boolean;
  particleSize: number;
  particleDensity: number;
  particleSpeed: number;
  category: ElementMainCategory;
  subcategory?: HolidaySubcategory | null;
  isFeatured?: boolean;
}

export async function saveAdminCustomParticleOverlay(
  input: SaveAdminCustomParticleInput
): Promise<SavedCustomParticleOverlay> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }

  let uploadBlob: Blob;
  let ext = 'png';
  let contentType = 'image/png';

  if (input.processedDataUrl) {
    const res = await fetch(input.processedDataUrl);
    uploadBlob = await res.blob();
    contentType = uploadBlob.type || 'image/png';
    ext = contentType.includes('svg')
      ? 'svg'
      : contentType.includes('webp')
        ? 'webp'
        : 'png';
  } else if (input.file) {
    uploadBlob = input.file;
    contentType = input.file.type || 'image/png';
    const rawExt = input.file.name.split('.').pop()?.toLowerCase() || '';
    if (['svg', 'png', 'webp', 'jpg', 'jpeg'].includes(rawExt)) {
      ext = rawExt;
    }
  } else {
    throw new Error('Please choose a particle sprite image to upload.');
  }

  const safeName =
    input.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'particle';
  const filePath = `particles/${Date.now()}-${safeName}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('template-backgrounds')
    .upload(filePath, uploadBlob, {
      cacheControl: '3600',
      upsert: false,
      contentType,
    });

  if (uploadError) {
    throw new Error(formatSupabaseError('Particle sprite upload failed', uploadError));
  }

  const { data: urlData } = supabase.storage
    .from('template-backgrounds')
    .getPublicUrl(filePath);
  const publicUrl = urlData.publicUrl;

  const normalizedCategory = normalizeElementCategory(input.category);
  const normalizedSubcategory =
    normalizedCategory === 'Holidays'
      ? normalizeHolidaySubcategory(input.subcategory)
      : null;

  if (input.isFeatured) {
    await supabase
      .from('custom_particle_overlays')
      .update({ is_featured: false })
      .eq('category', normalizedCategory)
      .eq('is_featured', true);
  }

  const { data, error } = await supabase
    .from('custom_particle_overlays')
    .insert({
      name: input.name.trim() || 'Custom Particles',
      sprite_url: publicUrl,
      motion_pattern: input.motionPattern,
      include_sparkles: input.includeSparkles,
      particle_size: Math.round(input.particleSize),
      particle_density: Math.round(input.particleDensity),
      particle_speed: Number(input.particleSpeed.toFixed(2)),
      category: normalizedCategory,
      subcategory: normalizedSubcategory,
      is_featured: Boolean(input.isFeatured),
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(
      formatSupabaseError('Failed to save custom particle overlay', error)
    );
  }

  return mapCustomParticleRow(data as CustomParticleRow);
}

export async function toggleCustomParticleFeatured(
  id: string,
  category: ElementMainCategory,
  nextFeatured: boolean
): Promise<void> {
  if (!supabase) return;
  const normalizedCategory = normalizeElementCategory(category);

  if (nextFeatured) {
    const { error: clearErr } = await supabase
      .from('custom_particle_overlays')
      .update({ is_featured: false })
      .eq('category', normalizedCategory)
      .eq('is_featured', true);
    if (clearErr) {
      throw new Error(
        formatSupabaseError('Failed to clear previous featured particle overlay', clearErr)
      );
    }
  }

  const { error } = await supabase
    .from('custom_particle_overlays')
    .update({ is_featured: nextFeatured })
    .eq('id', id);

  if (error) {
    throw new Error(
      formatSupabaseError('Failed to update featured particle overlay', error)
    );
  }
}

export async function deleteAdminCustomParticleOverlay(
  overlay: SavedCustomParticleOverlay
): Promise<void> {
  if (!supabase) return;

  const { error: dbErr } = await supabase
    .from('custom_particle_overlays')
    .delete()
    .eq('id', overlay.id);

  if (dbErr) {
    throw new Error(
      formatSupabaseError('Failed to delete custom particle overlay', dbErr)
    );
  }

  const path = extractStorageFilePath(overlay.spriteUrl, 'template-backgrounds');
  if (path) {
    const { error: storageErr } = await supabase.storage
      .from('template-backgrounds')
      .remove([path]);
    if (storageErr) {
      console.warn(
        '[templateService] Storage removal warning for particle sprite:',
        storageErr.message
      );
    }
  }
}
