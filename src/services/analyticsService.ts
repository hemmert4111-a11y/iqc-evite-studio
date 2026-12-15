import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type StudioAnalyticsEventType =
  | 'landing_view'
  | 'studio_enter'
  | 'template_select'
  | 'tab_view'
  | 'artist_pad_open'
  | 'aspect_ratio_change'
  | 'ai_generate'
  | 'checkout_start'
  | 'payment_verified'
  | 'download_complete';

export type AnalyticsDeviceType = 'mobile' | 'tablet' | 'desktop';
export type AnalyticsTimeframe = 'today' | '7d' | '30d' | 'all';

export interface StudioAnalyticsEventRow {
  id: string;
  created_at: string;
  session_id: string;
  event_type: string;
  category: string | null;
  label: string | null;
  device_type: AnalyticsDeviceType;
  referrer: string;
  is_admin: boolean;
}

export interface AnalyticsDailyPoint {
  dateKey: string;
  shortLabel: string;
  uniqueVisits: number;
  totalActions: number;
}

export interface AnalyticsRankedItem {
  name: string;
  sublabel?: string;
  count: number;
  percent: number;
}

export interface AnalyticsFunnelStep {
  id: string;
  label: string;
  count: number;
  percentOfTop: number;
}

export interface AnalyticsSummary {
  timeframe: AnalyticsTimeframe;
  excludeAdmin: boolean;
  tableMissing: boolean;
  errorMessage?: string;
  totalEvents: number;
  uniqueVisits: number;
  studioEntries: number;
  landingToStudioRate: number;
  aiGenerations: number;
  checkoutStarts: number;
  paidUnlocks: number;
  estimatedRevenueUsd: number;
  downloadsCompleted: number;
  dailySeries: AnalyticsDailyPoint[];
  funnel: AnalyticsFunnelStep[];
  topTemplates: AnalyticsRankedItem[];
  topCategories: AnalyticsRankedItem[];
  aiBreakdown: AnalyticsRankedItem[];
  devices: {
    mobile: number;
    tablet: number;
    desktop: number;
    mobilePct: number;
    tabletPct: number;
    desktopPct: number;
  };
  topReferrers: AnalyticsRankedItem[];
  recentEvents: StudioAnalyticsEventRow[];
  rawRows: StudioAnalyticsEventRow[];
}

const SESSION_STORAGE_KEY = 'iqc_analytics_session_id';
const DEDUPED_EVENTS = new Set<StudioAnalyticsEventType>([
  'landing_view',
  'studio_enter',
]);

let cachedIsAdmin = false;

/**
 * Keeps the lightweight tracker aware of whether an authenticated Admin session
 * is currently active so `is_admin` is tagged automatically on every event.
 */
export function setAnalyticsAdminFlag(isAdmin: boolean): void {
  cachedIsAdmin = Boolean(isAdmin);
}

function getOrCreateSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `sess_mem_${Date.now().toString(36)}`;
  }
}

function detectDeviceType(): AnalyticsDeviceType {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 768) return 'mobile';
  if (w <= 1024) return 'tablet';
  return 'desktop';
}

function sanitizeReferrerHost(): string {
  if (typeof document === 'undefined' || !document.referrer) return 'direct';
  try {
    const refUrl = new URL(document.referrer);
    const host = refUrl.hostname.replace(/^www\./i, '').toLowerCase();
    if (!host) return 'direct';
    if (
      typeof window !== 'undefined' &&
      window.location?.hostname &&
      host === window.location.hostname.replace(/^www\./i, '').toLowerCase()
    ) {
      return 'direct';
    }
    return host.slice(0, 80);
  } catch {
    return 'direct';
  }
}

function hasAlreadyLoggedForSession(
  sessionId: string,
  eventType: StudioAnalyticsEventType
): boolean {
  if (!DEDUPED_EVENTS.has(eventType)) return false;
  const dedupeKey = `iqc_analytics_logged_${eventType}_${sessionId}`;
  try {
    if (window.sessionStorage.getItem(dedupeKey) === '1') {
      return true;
    }
    window.sessionStorage.setItem(dedupeKey, '1');
    return false;
  } catch {
    return false;
  }
}

/**
 * Tiny, non-blocking, fire-and-forget studio event tracker.
 * Never throws, never blocks UI interactions, and never stores PII or cookies.
 */
export function trackStudioEvent(
  eventType: StudioAnalyticsEventType,
  options?: {
    category?: string | null;
    label?: string | null;
    isAdmin?: boolean;
  }
): void {
  if (!isSupabaseConfigured || !supabase || typeof window === 'undefined') {
    return;
  }

  try {
    const sessionId = getOrCreateSessionId();
    if (hasAlreadyLoggedForSession(sessionId, eventType)) {
      return;
    }

    const payload = {
      session_id: sessionId,
      event_type: eventType,
      category: options?.category ? String(options.category).slice(0, 80) : null,
      label: options?.label ? String(options.label).slice(0, 120) : null,
      device_type: detectDeviceType(),
      referrer: sanitizeReferrerHost(),
      is_admin:
        typeof options?.isAdmin === 'boolean' ? options.isAdmin : cachedIsAdmin,
    };

    void Promise.resolve(
      supabase.from('studio_analytics_events').insert([payload])
    ).catch(() => {
      // Silently ignore network/ad-blocker/missing-table errors
    });
  } catch {
    // Never interrupt studio UX
  }
}

function getTimeframeStartIso(timeframe: AnalyticsTimeframe): string | null {
  const now = new Date();
  if (timeframe === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return start.toISOString();
  }
  if (timeframe === '7d') {
    const start = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
    start.setHours(0, 0, 0, 0);
    return start.toISOString();
  }
  if (timeframe === '30d') {
    const start = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);
    start.setHours(0, 0, 0, 0);
    return start.toISOString();
  }
  return null;
}

function formatDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatShortDay(d: Date): string {
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function buildRankedList(
  counts: Map<string, { count: number; sublabel?: string }>,
  limit = 6
): AnalyticsRankedItem[] {
  const entries = Array.from(counts.entries()).sort(
    (a, b) => b[1].count - a[1].count
  );
  const top = entries.slice(0, limit);
  const total = entries.reduce((sum, [, v]) => sum + v.count, 0) || 1;
  return top.map(([name, meta]) => ({
    name,
    sublabel: meta.sublabel,
    count: meta.count,
    percent: Math.round((meta.count / total) * 100),
  }));
}

/**
 * Admin-only query helper that loads and aggregates studio analytics from
 * `public.studio_analytics_events`. Protected by Supabase RLS (`authenticated` only).
 */
export async function fetchAnalyticsSummary(params: {
  timeframe: AnalyticsTimeframe;
  excludeAdmin: boolean;
}): Promise<AnalyticsSummary> {
  const { timeframe, excludeAdmin } = params;

  const emptySummary = (
    tableMissing = false,
    errorMessage?: string
  ): AnalyticsSummary => ({
    timeframe,
    excludeAdmin,
    tableMissing,
    errorMessage,
    totalEvents: 0,
    uniqueVisits: 0,
    studioEntries: 0,
    landingToStudioRate: 0,
    aiGenerations: 0,
    checkoutStarts: 0,
    paidUnlocks: 0,
    estimatedRevenueUsd: 0,
    downloadsCompleted: 0,
    dailySeries: [],
    funnel: [
      { id: 'landing', label: 'Landing View', count: 0, percentOfTop: 0 },
      { id: 'studio', label: 'Entered Studio', count: 0, percentOfTop: 0 },
      { id: 'engaged', label: 'Customized / AI Used', count: 0, percentOfTop: 0 },
      { id: 'checkout', label: 'Clicked Unlock ($1.99)', count: 0, percentOfTop: 0 },
      { id: 'paid', label: 'Paid Unlock', count: 0, percentOfTop: 0 },
    ],
    topTemplates: [],
    topCategories: [],
    aiBreakdown: [],
    devices: {
      mobile: 0,
      tablet: 0,
      desktop: 0,
      mobilePct: 0,
      tabletPct: 0,
      desktopPct: 0,
    },
    topReferrers: [],
    recentEvents: [],
    rawRows: [],
  });

  if (!isSupabaseConfigured || !supabase) {
    return emptySummary(false, 'Supabase is not configured.');
  }

  try {
    let query = supabase
      .from('studio_analytics_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5000);

    const startIso = getTimeframeStartIso(timeframe);
    if (startIso) {
      query = query.gte('created_at', startIso);
    }
    if (excludeAdmin) {
      query = query.eq('is_admin', false);
    }

    const { data, error } = await query;

    if (error) {
      const msg = error.message || '';
      const isMissingTable =
        /relation .*studio_analytics_events.* does not exist/i.test(msg) ||
        /could not find the table/i.test(msg) ||
        error.code === '42P01' ||
        error.code === 'PGRST205';
      if (isMissingTable) {
        return emptySummary(true);
      }
      return emptySummary(false, msg || 'Failed to load analytics.');
    }

    const rows = (data ?? []) as StudioAnalyticsEventRow[];

    const uniqueSessions = new Set<string>();
    const landingSessions = new Set<string>();
    const studioSessions = new Set<string>();
    const engagedSessions = new Set<string>();
    const checkoutSessions = new Set<string>();
    const paidSessions = new Set<string>();

    const sessionDevice = new Map<string, AnalyticsDeviceType>();
    const sessionReferrer = new Map<string, string>();
    const templateCounts = new Map<string, { count: number; sublabel?: string }>();
    const categoryCounts = new Map<string, { count: number }>();
    const aiCounts = new Map<string, { count: number }>();

    let aiGenerations = 0;
    let checkoutStarts = 0;
    let paidUnlocks = 0;
    let downloadsCompleted = 0;

    // Daily buckets
    const dailyMap = new Map<string, { sessions: Set<string>; actions: number }>();

    // Pre-seed date slots for 7d / 30d / today so zero-activity days still show on chart
    const today = new Date();
    const seedDays = timeframe === 'today' ? 1 : timeframe === '7d' ? 7 : timeframe === '30d' ? 14 : 0;
    if (seedDays > 0) {
      for (let i = seedDays - 1; i >= 0; i--) {
        const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
        dailyMap.set(formatDayKey(d), { sessions: new Set<string>(), actions: 0 });
      }
    }

    for (const row of rows) {
      uniqueSessions.add(row.session_id);

      if (!sessionDevice.has(row.session_id)) {
        sessionDevice.set(row.session_id, row.device_type || 'desktop');
      }
      if (!sessionReferrer.has(row.session_id)) {
        sessionReferrer.set(row.session_id, row.referrer || 'direct');
      }

      const dayDate = new Date(row.created_at);
      if (!Number.isNaN(dayDate.getTime())) {
        const key = formatDayKey(dayDate);
        if (!dailyMap.has(key)) {
          dailyMap.set(key, { sessions: new Set<string>(), actions: 0 });
        }
        const bucket = dailyMap.get(key)!;
        bucket.sessions.add(row.session_id);
        bucket.actions += 1;
      }

      switch (row.event_type) {
        case 'landing_view':
          landingSessions.add(row.session_id);
          break;
        case 'studio_enter':
          studioSessions.add(row.session_id);
          break;
        case 'template_select': {
          engagedSessions.add(row.session_id);
          const tplName = row.label?.trim() || 'Untitled Template';
          const prevTpl = templateCounts.get(tplName);
          templateCounts.set(tplName, {
            count: (prevTpl?.count ?? 0) + 1,
            sublabel: row.category || prevTpl?.sublabel,
          });
          if (row.category) {
            const prevCat = categoryCounts.get(row.category);
            categoryCounts.set(row.category, {
              count: (prevCat?.count ?? 0) + 1,
            });
          }
          break;
        }
        case 'artist_pad_open':
        case 'aspect_ratio_change':
        case 'tab_view':
          engagedSessions.add(row.session_id);
          break;
        case 'ai_generate': {
          aiGenerations += 1;
          engagedSessions.add(row.session_id);
          const aiCat = row.category?.trim() || 'AI Studio';
          const prevAi = aiCounts.get(aiCat);
          aiCounts.set(aiCat, { count: (prevAi?.count ?? 0) + 1 });
          break;
        }
        case 'checkout_start':
          checkoutStarts += 1;
          checkoutSessions.add(row.session_id);
          engagedSessions.add(row.session_id);
          break;
        case 'payment_verified':
          paidUnlocks += 1;
          paidSessions.add(row.session_id);
          checkoutSessions.add(row.session_id);
          engagedSessions.add(row.session_id);
          break;
        case 'download_complete':
          downloadsCompleted += 1;
          engagedSessions.add(row.session_id);
          break;
        default:
          break;
      }
    }

    const uniqueVisits = uniqueSessions.size;
    const studioEntries = studioSessions.size;
    const landingBase = Math.max(landingSessions.size, uniqueVisits);
    const landingToStudioRate =
      landingBase > 0 ? Math.min(100, Math.round((studioEntries / landingBase) * 100)) : 0;

    // Sort daily series chronologically (cap to last 14 bars for clean readability)
    const dailySeries: AnalyticsDailyPoint[] = Array.from(dailyMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-14)
      .map(([dateKey, bucket]) => {
        const [y, m, d] = dateKey.split('-').map(Number);
        const dt = new Date(y, (m || 1) - 1, d || 1);
        return {
          dateKey,
          shortLabel: formatShortDay(dt),
          uniqueVisits: bucket.sessions.size,
          totalActions: bucket.actions,
        };
      });

    // 5-Step Conversion Funnel
    const funnelTop = Math.max(1, landingBase);
    const funnel: AnalyticsFunnelStep[] = [
      {
        id: 'landing',
        label: 'Landing View',
        count: landingBase,
        percentOfTop: landingBase > 0 ? 100 : 0,
      },
      {
        id: 'studio',
        label: 'Entered Studio',
        count: studioEntries,
        percentOfTop: Math.min(100, Math.round((studioEntries / funnelTop) * 100)),
      },
      {
        id: 'engaged',
        label: 'Customized / AI Used',
        count: engagedSessions.size,
        percentOfTop: Math.min(100, Math.round((engagedSessions.size / funnelTop) * 100)),
      },
      {
        id: 'checkout',
        label: 'Clicked Unlock ($1.99)',
        count: checkoutSessions.size,
        percentOfTop: Math.min(100, Math.round((checkoutSessions.size / funnelTop) * 100)),
      },
      {
        id: 'paid',
        label: 'Paid Unlock',
        count: paidSessions.size,
        percentOfTop: Math.min(100, Math.round((paidSessions.size / funnelTop) * 100)),
      },
    ];

    // Device breakdown (by unique session)
    let mobile = 0;
    let tablet = 0;
    let desktop = 0;
    for (const dev of sessionDevice.values()) {
      if (dev === 'mobile') mobile += 1;
      else if (dev === 'tablet') tablet += 1;
      else desktop += 1;
    }
    const devTotal = Math.max(1, mobile + tablet + desktop);

    // Referrer breakdown (by unique session)
    const refCounts = new Map<string, { count: number }>();
    for (const ref of sessionReferrer.values()) {
      const cleanRef = ref || 'direct';
      refCounts.set(cleanRef, { count: (refCounts.get(cleanRef)?.count ?? 0) + 1 });
    }

    return {
      timeframe,
      excludeAdmin,
      tableMissing: false,
      totalEvents: rows.length,
      uniqueVisits,
      studioEntries,
      landingToStudioRate,
      aiGenerations,
      checkoutStarts,
      paidUnlocks,
      estimatedRevenueUsd: Number((paidUnlocks * 1.99).toFixed(2)),
      downloadsCompleted,
      dailySeries,
      funnel,
      topTemplates: buildRankedList(templateCounts, 6),
      topCategories: buildRankedList(categoryCounts, 6),
      aiBreakdown: buildRankedList(aiCounts, 8),
      devices: {
        mobile,
        tablet,
        desktop,
        mobilePct: Math.round((mobile / devTotal) * 100),
        tabletPct: Math.round((tablet / devTotal) * 100),
        desktopPct: Math.round((desktop / devTotal) * 100),
      },
      topReferrers: buildRankedList(refCounts, 6),
      recentEvents: rows.slice(0, 30),
      rawRows: rows,
    };
  } catch (err) {
    return emptySummary(
      false,
      err instanceof Error ? err.message : 'Unable to fetch studio analytics.'
    );
  }
}

/**
 * Generates and downloads a CSV export of the filtered analytics events.
 * Intended strictly for authenticated Admins inside `AdminAnalyticsTab.tsx`.
 */
export function exportAnalyticsCsv(
  rows: StudioAnalyticsEventRow[],
  timeframe: AnalyticsTimeframe
): void {
  const header = [
    'timestamp',
    'event_type',
    'category',
    'label',
    'device_type',
    'referrer',
    'is_admin',
    'session_id',
  ];
  const escapeCell = (val: unknown): string => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    header.join(','),
    ...rows.map((r) =>
      [
        r.created_at,
        r.event_type,
        r.category ?? '',
        r.label ?? '',
        r.device_type,
        r.referrer,
        r.is_admin ? 'true' : 'false',
        r.session_id,
      ]
        .map(escapeCell)
        .join(',')
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `iqc-studio-analytics-${timeframe}-${stamp}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
