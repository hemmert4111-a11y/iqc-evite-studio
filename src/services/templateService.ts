import { supabase } from '../lib/supabase';
import { EVITE_TEMPLATES, TEMPLATE_CATEGORIES } from '../data/templates';
import type {
  EviteTemplate,
  FontStyle,
  TemplateCategory,
  TextBackdropMode,
  TextLayoutPreset,
} from '../types/evite';

interface TemplateRow {
  id: string;
  name: string;
  category: string;
  image_url: string;
  default_text_color?: string | null;
  default_font_style?: string | null;
  default_layout?: string | null;
  recommended_backdrop?: string | null;
}

export interface UploadTemplateInput {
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

function mapTemplateRow(row: TemplateRow): EviteTemplate {
  const defaultColor = row.default_text_color || '#1B3B2B';
  const defaultFont = (row.default_font_style as FontStyle) || 'serif';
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
    defaultLayout: normalizeLayout(row.default_layout),
    recommendedBackdrop: normalizeBackdrop(row.recommended_backdrop),
    fromSupabase: true,
  };
}

/**
 * Fetches templates from Supabase `public.templates` and merges them with the
 * built-in fallback templates so the editor always has curated backgrounds available.
 */
export async function fetchTemplatesWithFallback(): Promise<EviteTemplate[]> {
  if (!supabase) return EVITE_TEMPLATES;

  try {
    const { data, error } = await supabase
      .from('templates')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data || data.length === 0) {
      return EVITE_TEMPLATES;
    }

    const remoteTemplates = (data as TemplateRow[]).map(mapTemplateRow);
    const remoteIds = new Set(remoteTemplates.map((t) => t.id));
    const fallbackRemaining = EVITE_TEMPLATES.filter((t) => !remoteIds.has(t.id));
    return [...remoteTemplates, ...fallbackRemaining];
  } catch {
    return EVITE_TEMPLATES;
  }
}

/**
 * Uploads a background image to the `template-backgrounds` Supabase Storage bucket
 * and inserts a new row into `public.templates` (requires authenticated Supabase user).
 */
export async function uploadAdminTemplate(
  input: UploadTemplateInput
): Promise<EviteTemplate> {
  if (!supabase) {
    throw new Error('Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }

  const ext = input.file.name.split('.').pop()?.toLowerCase() || 'png';
  const safeSlug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const filePath = `${input.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}/${Date.now()}-${safeSlug || 'template'}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('template-backgrounds')
    .upload(filePath, input.file, {
      cacheControl: '3600',
      upsert: false,
      contentType: input.file.type || undefined,
    });

  if (uploadError) {
    throw new Error(`Storage upload failed: ${uploadError.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from('template-backgrounds')
    .getPublicUrl(filePath);

  const imageUrl = publicUrlData.publicUrl;

  const { data: inserted, error: insertError } = await supabase
    .from('templates')
    .insert({
      name: input.name.trim(),
      category: input.category,
      image_url: imageUrl,
      default_text_color: input.defaultTextColor,
      default_font_style: input.defaultFontStyle,
      default_layout: input.defaultLayout,
      recommended_backdrop: 'none',
    })
    .select('*')
    .single<TemplateRow>();

  if (insertError || !inserted) {
    throw new Error(
      `Database insert failed: ${insertError?.message || 'No row returned from public.templates'}`
    );
  }

  return mapTemplateRow(inserted);
}

export interface PublishTemplateUrlInput {
  name: string;
  category: TemplateCategory;
  imageUrl: string;
  defaultTextColor: string;
  defaultFontStyle: FontStyle;
  defaultLayout: TextLayoutPreset;
}

/**
 * Inserts an already-uploaded Supabase Storage URL (such as one generated by
 * `/api/generate-background`) directly into `public.templates`.
 */
export async function publishTemplateUrl(
  input: PublishTemplateUrlInput
): Promise<EviteTemplate> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }

  const { data: inserted, error } = await supabase
    .from('templates')
    .insert({
      name: input.name.trim(),
      category: input.category,
      image_url: input.imageUrl,
      default_text_color: input.defaultTextColor,
      default_font_style: input.defaultFontStyle,
      default_layout: input.defaultLayout,
      recommended_backdrop: 'none',
    })
    .select('*')
    .single<TemplateRow>();

  if (error || !inserted) {
    throw new Error(
      `Database insert failed: ${error?.message || 'No row returned from public.templates'}`
    );
  }

  return mapTemplateRow(inserted);
}
