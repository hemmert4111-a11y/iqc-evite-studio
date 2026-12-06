import type { EviteDesign, FontStyle, StudioStyleConfig } from '../types/evite';
import { createDefaultStyleConfig, FONT_STYLE_OPTIONS } from '../data/templates';
import { supabase } from '../lib/supabase';

const STORAGE_KEY_PREFIX = 'iqc_evite_';

interface EviteRow {
  id: string;
  template_id: string;
  title: string;
  date_time: string;
  location: string;
  details: string;
  font_style: string;
  text_color: string;
  is_paid: boolean;
  style_config?: Partial<StudioStyleConfig> | null;
  created_at: string;
  updated_at: string;
}

export interface EviteRepository {
  getById(id: string): Promise<EviteDesign | null>;
  getRemoteById(id: string): Promise<EviteDesign | null>;
  checkIsPaid(id: string): Promise<boolean>;
  save(design: EviteDesign): Promise<EviteDesign>;
}

export function generateEviteId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 8);
  }
  return Math.random().toString(36).slice(2, 10);
}

function mergeStyleConfig(
  raw: Partial<StudioStyleConfig> | null | undefined,
  fallbackColor: string,
  fallbackFont: FontStyle
): StudioStyleConfig {
  const base = createDefaultStyleConfig(fallbackColor);
  if (!raw || typeof raw !== 'object') {
    return { ...base, bodyFontStyle: fallbackFont };
  }
  return {
    ...base,
    ...raw,
    frameColor: raw.frameColor ?? raw.accentColor ?? base.frameColor,
    bgZoom: raw.bgZoom ?? base.bgZoom,
    bgPanX: raw.bgPanX ?? base.bgPanX,
    bgPanY: raw.bgPanY ?? base.bgPanY,
    effectIntensity: raw.effectIntensity ?? base.effectIntensity,
    motionEffect: raw.motionEffect ?? base.motionEffect,
    backdropStyle: raw.backdropStyle ?? base.backdropStyle,
    backdropColor: raw.backdropColor ?? base.backdropColor,
    backdropOpacity: raw.backdropOpacity ?? base.backdropOpacity,
    backdropRadius: raw.backdropRadius ?? base.backdropRadius,
    backdropPadding: raw.backdropPadding ?? base.backdropPadding,
    elements: Array.isArray(raw.elements) ? raw.elements : [],
  };
}

function toCoreEditableFields(design: EviteDesign) {
  return {
    template_id: design.templateId,
    title: design.title,
    date_time: design.dateTime,
    location: design.location,
    details: design.details,
    font_style: design.fontStyle,
    text_color: design.textColor,
    updated_at: design.updatedAt ?? new Date().toISOString(),
  };
}

function fromRow(row: EviteRow): EviteDesign {
  const validFont = FONT_STYLE_OPTIONS.some((f) => f.id === row.font_style)
    ? (row.font_style as FontStyle)
    : 'serif';

  return {
    id: row.id,
    templateId: row.template_id,
    title: row.title,
    dateTime: row.date_time,
    location: row.location,
    details: row.details,
    fontStyle: validFont,
    textColor: row.text_color,
    isPaid: row.is_paid === true,
    styleConfig: mergeStyleConfig(row.style_config, row.text_color, validFont),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function saveLocal(design: EviteDesign): void {
  try {
    // Never persist paid/unlocked status in localStorage; Supabase is the sole source of truth.
    window.localStorage.setItem(
      `${STORAGE_KEY_PREFIX}${design.id}`,
      JSON.stringify({ ...design, isPaid: false })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function getLocal(id: string): EviteDesign | null {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${id}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<EviteDesign>;
    const textColor = parsed.textColor || '#1B3B2B';
    const fontStyle = (parsed.fontStyle as FontStyle) || 'serif';
    return {
      id: parsed.id || id,
      templateId: parsed.templateId || 'invite-bg',
      title: parsed.title ?? '',
      dateTime: parsed.dateTime ?? '',
      location: parsed.location ?? '',
      details: parsed.details ?? '',
      fontStyle,
      textColor,
      isPaid: false,
      styleConfig: mergeStyleConfig(parsed.styleConfig, textColor, fontStyle),
      createdAt: parsed.createdAt,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

/**
 * Automatically syncs with Supabase (`public.evites`) when configured,
 * falling back cleanly to localStorage.
 *
 * IMPORTANT:
 * - `save()` never overwrites `is_paid` on an existing row.
 * - `checkIsPaid()` strictly queries Supabase `select('is_paid').eq('id', id).single()`.
 */
export const eviteService: EviteRepository = {
  async getRemoteById(id: string): Promise<EviteDesign | null> {
    if (!supabase) return null;

    const { data, error } = await supabase
      .from('evites')
      .select('*')
      .eq('id', id)
      .maybeSingle<EviteRow>();

    if (!error && data) {
      const mapped = fromRow(data);
      saveLocal(mapped);
      return mapped;
    }
    return null;
  },

  async checkIsPaid(id: string): Promise<boolean> {
    if (!supabase) return false;

    const { data, error } = await supabase
      .from('evites')
      .select('is_paid')
      .eq('id', id)
      .single<{ is_paid: boolean }>();

    return !error && data?.is_paid === true;
  },

  async getById(id: string): Promise<EviteDesign | null> {
    const remote = await this.getRemoteById(id);
    if (remote) return remote;
    return getLocal(id);
  },

  async save(design: EviteDesign): Promise<EviteDesign> {
    const now = new Date().toISOString();
    const next: EviteDesign = {
      ...design,
      textColor: design.styleConfig.headlineColor,
      createdAt: design.createdAt ?? now,
      updatedAt: now,
    };
    saveLocal(next);

    if (supabase) {
      const coreFields = toCoreEditableFields(next);
      const extendedFields = { ...coreFields, style_config: next.styleConfig };

      if (next.isPaid) {
        const { error } = await supabase
          .from('evites')
          .update(extendedFields)
          .eq('id', next.id);
        if (error) {
          await supabase.from('evites').update(coreFields).eq('id', next.id);
        }
        return next;
      }

      // First try updating only editable fields on an existing row (without sending `is_paid`)
      let updateRes = await supabase
        .from('evites')
        .update(extendedFields)
        .eq('id', next.id)
        .select('id');

      if (updateRes.error) {
        updateRes = await supabase
          .from('evites')
          .update(coreFields)
          .eq('id', next.id)
          .select('id');
      }

      // Only insert with `is_paid: false` if no row exists yet
      if (!updateRes.error && (!updateRes.data || updateRes.data.length === 0)) {
        const insertRes = await supabase.from('evites').insert({
          id: next.id,
          ...extendedFields,
          is_paid: false,
          created_at: next.createdAt,
        });
        if (insertRes.error) {
          await supabase.from('evites').insert({
            id: next.id,
            ...coreFields,
            is_paid: false,
            created_at: next.createdAt,
          });
        }
      }
    }

    return next;
  },
};

export function getEviteIdFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id')?.trim();
  return id || null;
}
