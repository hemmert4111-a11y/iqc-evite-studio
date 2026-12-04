import type { EviteDesign, FontStyle } from '../types/evite';
import { FONT_STYLE_OPTIONS } from '../data/templates';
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
  created_at: string;
  updated_at: string;
}

export interface EviteRepository {
  getById(id: string): Promise<EviteDesign | null>;
  save(design: EviteDesign): Promise<EviteDesign>;
  markAsPaid(id: string): Promise<EviteDesign | null>;
}

export function generateEviteId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 8);
  }
  return Math.random().toString(36).slice(2, 10);
}

function toRow(design: EviteDesign): EviteRow {
  const now = new Date().toISOString();
  return {
    id: design.id,
    template_id: design.templateId,
    title: design.title,
    date_time: design.dateTime,
    location: design.location,
    details: design.details,
    font_style: design.fontStyle,
    text_color: design.textColor,
    is_paid: design.isPaid,
    created_at: design.createdAt ?? now,
    updated_at: design.updatedAt ?? now,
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
    isPaid: row.is_paid,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function saveLocal(design: EviteDesign): void {
  try {
    window.localStorage.setItem(`${STORAGE_KEY_PREFIX}${design.id}`, JSON.stringify(design));
  } catch {
    // Ignore storage quota errors
  }
}

function getLocal(id: string): EviteDesign | null {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${id}`);
    if (!raw) return null;
    return JSON.parse(raw) as EviteDesign;
  } catch {
    return null;
  }
}

/**
 * Automatically syncs with Supabase (`public.evites`) when VITE_SUPABASE_URL
 * and VITE_SUPABASE_ANON_KEY are configured in .env.local, and gracefully
 * falls back to localStorage otherwise.
 */
export const eviteService: EviteRepository = {
  async getById(id: string): Promise<EviteDesign | null> {
    if (supabase) {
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
    }
    return getLocal(id);
  },

  async save(design: EviteDesign): Promise<EviteDesign> {
    const next: EviteDesign = {
      ...design,
      updatedAt: new Date().toISOString(),
    };
    saveLocal(next);

    if (supabase) {
      // Public RLS allows inserting/updating draft fields; Stripe webhook owns is_paid = true.
      const row = toRow({ ...next, isPaid: false });
      await supabase.from('evites').upsert(row, { onConflict: 'id' });
    }

    return next;
  },

  async markAsPaid(id: string): Promise<EviteDesign | null> {
    const existing = await this.getById(id);
    if (!existing) return null;
    const updated: EviteDesign = {
      ...existing,
      isPaid: true,
      updatedAt: new Date().toISOString(),
    };
    saveLocal(updated);
    return updated;
  },
};

export function buildShareableUrl(design: EviteDesign): string {
  const url = new URL(window.location.href);
  url.searchParams.set('id', design.id);
  url.searchParams.set('t', design.templateId);
  url.searchParams.set('title', design.title);
  url.searchParams.set('dt', design.dateTime);
  url.searchParams.set('loc', design.location);
  url.searchParams.set('det', design.details);
  url.searchParams.set('font', design.fontStyle);
  url.searchParams.set('color', design.textColor);
  if (design.isPaid) {
    url.searchParams.set('unlocked', '1');
  } else {
    url.searchParams.delete('unlocked');
  }
  return url.toString();
}

export function hydrateDesignFromUrl(): Partial<EviteDesign> | null {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const title = params.get('title');
  if (!id && !title) return null;

  const font = params.get('font');
  const validFont = FONT_STYLE_OPTIONS.some((f) => f.id === font)
    ? (font as FontStyle)
    : undefined;

  return {
    ...(id ? { id } : {}),
    ...(params.get('t') ? { templateId: params.get('t')! } : {}),
    ...(title !== null ? { title } : {}),
    ...(params.get('dt') !== null ? { dateTime: params.get('dt')! } : {}),
    ...(params.get('loc') !== null ? { location: params.get('loc')! } : {}),
    ...(params.get('det') !== null ? { details: params.get('det')! } : {}),
    ...(validFont ? { fontStyle: validFont } : {}),
    ...(params.get('color') ? { textColor: params.get('color')! } : {}),
    ...(params.get('unlocked') === '1' ? { isPaid: true } : {}),
  };
}
