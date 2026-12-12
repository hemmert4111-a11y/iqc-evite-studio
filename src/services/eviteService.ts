import type {
  EviteDesign,
  EviteTemplate,
  FontStyle,
  StudioStyleConfig,
} from '../types/evite';
import {
  createDefaultStyleConfig,
  DEFAULT_STUDIO_STATE,
  FONT_STYLE_OPTIONS,
} from '../data/templates';
import { supabase } from '../lib/supabase';
import { resolveTextOffsets } from '../utils/textPositioning';

export const CHECKOUT_DRAFT_KEY = 'iqc_evite_draft';
const LEGACY_STORAGE_PREFIX = 'iqc_evite_';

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

export interface CheckoutDraftPayload {
  design: EviteDesign;
  customTemplates?: EviteTemplate[];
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
  const resolvedOffsets = resolveTextOffsets(raw);
  return {
    ...base,
    ...raw,
    textOffsetX: resolvedOffsets.x,
    textOffsetY: resolvedOffsets.y,
    isTextUnlinked: raw.isTextUnlinked === true,
    headlineStyle: raw.headlineStyle,
    accentStyle: raw.accentStyle,
    bodyStyle: raw.bodyStyle,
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
    headlineWeight: raw.headlineWeight ?? base.headlineWeight,
    bodyWeight: raw.bodyWeight ?? base.bodyWeight,
    photoFrames: Array.isArray(raw.photoFrames) ? raw.photoFrames : [],
    elements: Array.isArray(raw.elements) ? raw.elements : [],
    customTextBoxes: Array.isArray(raw.customTextBoxes) ? raw.customTextBoxes : [],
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

/**
 * Clears any leftover draft storage from both localStorage and sessionStorage
 * so every fresh page open (and post-download reset) starts cleanly on DEFAULT_STUDIO_STATE.
 */
export function clearAllDraftStorage(): void {
  try {
    window.localStorage.removeItem(CHECKOUT_DRAFT_KEY);
    window.sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);

    // Sweep any legacy per-id keys left in localStorage from earlier versions
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(LEGACY_STORAGE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in private browsing modes
  }
}

/**
 * Saves the buyer's active design to sessionStorage ONLY at the moment they
 * click the Stripe Checkout button right before redirecting to Stripe.
 * Never persists isPaid: true.
 */
export function saveCheckoutDraft(
  design: EviteDesign,
  customTemplates: EviteTemplate[] = []
): void {
  try {
    // Only persist custom templates that aren't ephemeral blob: URLs
    const serializableCustom = customTemplates.filter(
      (t) => t.imageUrl && !t.imageUrl.startsWith('blob:')
    );
    const payload: CheckoutDraftPayload = {
      design: { ...design, isPaid: false },
      customTemplates: serializableCustom,
    };
    window.sessionStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(payload));
  } catch {
    // Fallback: store just the design without large custom image payload if quota is tight
    try {
      const minimal: CheckoutDraftPayload = {
        design: { ...design, isPaid: false },
      };
      window.sessionStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(minimal));
    } catch {
      // Ignore storage quota errors
    }
  }
}

/**
 * Restores the saved checkout draft from sessionStorage ONLY when returning
 * from Stripe with ?payment=success. Always forces isPaid: false until
 * Supabase verifies data.is_paid === true.
 */
export function loadCheckoutDraft(): CheckoutDraftPayload | null {
  try {
    const raw = window.sessionStorage.getItem(CHECKOUT_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CheckoutDraftPayload>;
    const rawDesign = parsed.design;
    if (!rawDesign || typeof rawDesign !== 'object') return null;

    const textColor = rawDesign.textColor || DEFAULT_STUDIO_STATE.textColor;
    const fontStyle = FONT_STYLE_OPTIONS.some((f) => f.id === rawDesign.fontStyle)
      ? (rawDesign.fontStyle as FontStyle)
      : DEFAULT_STUDIO_STATE.fontStyle;

    return {
      design: {
        id: rawDesign.id || generateEviteId(),
        templateId: rawDesign.templateId || DEFAULT_STUDIO_STATE.templateId,
        title: rawDesign.title ?? DEFAULT_STUDIO_STATE.title,
        dateTime: rawDesign.dateTime ?? DEFAULT_STUDIO_STATE.dateTime,
        location: rawDesign.location ?? DEFAULT_STUDIO_STATE.location,
        details: rawDesign.details ?? DEFAULT_STUDIO_STATE.details,
        fontStyle,
        textColor,
        isPaid: false,
        styleConfig: mergeStyleConfig(rawDesign.styleConfig, textColor, fontStyle),
        createdAt: rawDesign.createdAt,
        updatedAt: rawDesign.updatedAt,
      },
      customTemplates: Array.isArray(parsed.customTemplates)
        ? parsed.customTemplates
        : [],
    };
  } catch {
    return null;
  }
}

/**
 * Syncs checkout designs with Supabase (`public.evites`) when configured.
 *
 * IMPORTANT:
 * - Normal page loads never read or write localStorage drafts.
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
      return fromRow(data);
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
    return this.getRemoteById(id);
  },

  async save(design: EviteDesign): Promise<EviteDesign> {
    const now = new Date().toISOString();
    const next: EviteDesign = {
      ...design,
      textColor: design.styleConfig.headlineColor,
      createdAt: design.createdAt ?? now,
      updatedAt: now,
    };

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

export function isPaymentSuccessReturn(): boolean {
  const params = new URLSearchParams(window.location.search);
  return params.get('payment') === 'success';
}
