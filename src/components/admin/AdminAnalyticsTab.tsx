import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Database,
  DollarSign,
  Download,
  Globe,
  Loader2,
  Monitor,
  RefreshCw,
  Smartphone,
  Sparkles,
  Tablet,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  exportAnalyticsCsv,
  fetchAnalyticsSummary,
  type AnalyticsSummary,
  type AnalyticsTimeframe,
} from '../../services/analyticsService';

const TIMEFRAMES: { id: AnalyticsTimeframe; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: 'all', label: 'All Time' },
];

const EVENT_LABELS: Record<string, { label: string; tone: string }> = {
  landing_view: {
    label: 'Landing View',
    tone: 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)]',
  },
  studio_enter: {
    label: 'Entered Studio',
    tone: 'border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]',
  },
  template_select: {
    label: 'Template Selected',
    tone: 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface-elevated)] text-[var(--iqc-text)]',
  },
  artist_pad_open: {
    label: 'Artist Pad Open',
    tone: 'border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]',
  },
  aspect_ratio_change: {
    label: 'Canvas Ratio',
    tone: 'border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)]',
  },
  ai_generate: {
    label: 'AI Generated',
    tone: 'border-purple-400/40 bg-purple-500/15 text-purple-300',
  },
  checkout_start: {
    label: 'Checkout Started',
    tone: 'border-amber-400/45 bg-amber-500/15 text-amber-300',
  },
  payment_verified: {
    label: 'Paid Unlock ($1.99)',
    tone: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300',
  },
  download_complete: {
    label: 'Download Complete',
    tone: 'border-[var(--iqc-teal-border)] bg-[var(--iqc-teal-bg)] text-[var(--iqc-teal-text)]',
  },
};

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export function AdminAnalyticsTab() {
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('7d');
  const [excludeAdmin, setExcludeAdmin] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const next = await fetchAnalyticsSummary({ timeframe, excludeAdmin });
      setSummary(next);
    } finally {
      setLoading(false);
    }
  }, [timeframe, excludeAdmin]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const maxDailyActions = Math.max(
    1,
    ...(summary?.dailySeries.map((d) => Math.max(d.totalActions, d.uniqueVisits)) ?? [1])
  );

  return (
    <div data-admin-analytics-tab="true" className="space-y-5">
      {/* Header Controls: Timeframe Pills, Exclude Admin Toggle, Refresh & Export CSV */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="radiogroup"
            aria-label="Analytics timeframe"
            className="inline-flex rounded-[11px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1"
          >
            {TIMEFRAMES.map((tf) => {
              const active = timeframe === tf.id;
              return (
                <button
                  key={tf.id}
                  type="button"
                  role="radio"
                  data-analytics-timeframe={tf.id}
                  aria-checked={active}
                  onClick={() => setTimeframe(tf.id)}
                  className={`min-h-[36px] rounded-[8px] px-3 text-[12px] font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                      : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                  }`}
                >
                  {tf.label}
                </button>
              );
            })}
          </div>

          <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12px] font-medium text-[var(--iqc-text)]">
            <input
              type="checkbox"
              data-analytics-exclude-admin="true"
              checked={excludeAdmin}
              onChange={(e) => setExcludeAdmin(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
            />
            <span>Exclude Admin Activity</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAnalytics()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            type="button"
            disabled={!summary || summary.rawRows.length === 0}
            onClick={() => {
              if (!summary) return;
              exportAnalyticsCsv(summary.rawRows, timeframe);
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-accent-text)] transition-colors hover:border-[var(--iqc-accent)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading && !summary && (
        <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 rounded-[18px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-8 text-[var(--iqc-text-muted)]">
          <Loader2 className="h-6 w-6 animate-spin text-[var(--iqc-accent-text)]" />
          <span className="text-[13px] font-medium">Loading Studio Analytics...</span>
        </div>
      )}

      {/* Graceful Setup State if Supabase table hasn't been created yet */}
      {summary?.tableMissing && (
        <div
          data-analytics-setup-state="true"
          className="space-y-3 rounded-[18px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)]/45 p-6 text-center"
        >
          <Database className="mx-auto h-8 w-8 text-[var(--iqc-accent-text)]" />
          <div className="space-y-1">
            <h3 className="font-iqc-display text-[17px] font-semibold text-[var(--iqc-text)]">
              One-Time Supabase Table Setup Needed
            </h3>
            <p className="mx-auto max-w-lg text-[13px] leading-relaxed text-[var(--iqc-text-muted)]">
              The <code className="rounded bg-[var(--iqc-surface)] px-1.5 py-0.5 text-[12px] text-[var(--iqc-text)]">public.studio_analytics_events</code> table hasn&apos;t been created in your Supabase project yet. Run the SQL block from <code className="rounded bg-[var(--iqc-surface)] px-1.5 py-0.5 text-[12px] text-[var(--iqc-text)]">supabase/schema.sql</code> in your Supabase SQL Editor, then click <strong>Refresh</strong>.
            </p>
          </div>
        </div>
      )}

      {/* General Error Banner */}
      {summary?.errorMessage && !summary.tableMissing && (
        <div className="rounded-[14px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-4 py-3 text-[13px] text-[var(--iqc-oxblood-text)]">
          {summary.errorMessage}
        </div>
      )}

      {/* Main Analytics Dashboard */}
      {summary && !summary.tableMissing && (
        <>
          {/* 1. Top KPI Cards (4 Cards) */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[16px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4">
              <div className="flex items-center justify-between text-[var(--iqc-text-muted)]">
                <span className="text-[12px] font-semibold">Unique Visits</span>
                <Users className="h-4 w-4 text-[var(--iqc-accent-text)]" />
              </div>
              <p className="mt-2 font-iqc-display text-[28px] font-bold leading-none text-[var(--iqc-text)]">
                {summary.uniqueVisits.toLocaleString()}
              </p>
              <p className="mt-1.5 text-[11.5px] text-[var(--iqc-text-muted)]">
                {summary.totalEvents.toLocaleString()} total tracked actions
              </p>
            </div>

            <div className="rounded-[16px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4">
              <div className="flex items-center justify-between text-[var(--iqc-text-muted)]">
                <span className="text-[12px] font-semibold">Studio Entries</span>
                <TrendingUp className="h-4 w-4 text-[var(--iqc-accent-text)]" />
              </div>
              <p className="mt-2 font-iqc-display text-[28px] font-bold leading-none text-[var(--iqc-text)]">
                {summary.studioEntries.toLocaleString()}
              </p>
              <p className="mt-1.5 text-[11.5px] text-[var(--iqc-text-muted)]">
                {summary.landingToStudioRate}% landing-to-studio rate
              </p>
            </div>

            <div className="rounded-[16px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4">
              <div className="flex items-center justify-between text-[var(--iqc-text-muted)]">
                <span className="text-[12px] font-semibold">AI Generations</span>
                <Sparkles className="h-4 w-4 text-[var(--iqc-accent-text)]" />
              </div>
              <p className="mt-2 font-iqc-display text-[28px] font-bold leading-none text-[var(--iqc-text)]">
                {summary.aiGenerations.toLocaleString()}
              </p>
              <p className="mt-1.5 text-[11.5px] text-[var(--iqc-text-muted)]">
                Across all AI studio generators
              </p>
            </div>

            <div className="rounded-[16px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)]/35 p-4">
              <div className="flex items-center justify-between text-[var(--iqc-text-muted)]">
                <span className="text-[12px] font-semibold">Paid Unlocks ($1.99)</span>
                <DollarSign className="h-4 w-4 text-[var(--iqc-accent-text)]" />
              </div>
              <p className="mt-2 font-iqc-display text-[28px] font-bold leading-none text-[var(--iqc-text)]">
                {summary.paidUnlocks.toLocaleString()}
                <span className="ml-2 text-[14px] font-semibold text-[var(--iqc-accent-text)]">
                  (${summary.estimatedRevenueUsd.toFixed(2)})
                </span>
              </p>
              <p className="mt-1.5 text-[11.5px] text-[var(--iqc-text-muted)]">
                {summary.checkoutStarts} checkout clicks • {summary.downloadsCompleted} downloads
              </p>
            </div>
          </div>

          {/* 2. Daily Visits & Activity Bar Chart + 3. Conversion Funnel */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Daily Bar Chart */}
            <div className="rounded-[18px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4 sm:p-5 lg:col-span-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[var(--iqc-accent-text)]" />
                  <h3 className="font-iqc-display text-[15px] font-semibold text-[var(--iqc-text)]">
                    Daily Visits &amp; Studio Activity
                  </h3>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-[var(--iqc-text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[var(--iqc-accent)]" />
                    Unique Visits
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[var(--iqc-accent)]/35" />
                    Total Actions
                  </span>
                </div>
              </div>

              {summary.dailySeries.length === 0 ? (
                <div className="flex h-[170px] items-center justify-center rounded-[12px] border border-dashed border-[var(--iqc-border)] text-[12.5px] text-[var(--iqc-text-muted)]">
                  No activity recorded for this timeframe yet.
                </div>
              ) : (
                <div className="flex h-[180px] items-end gap-1.5 overflow-x-auto pb-1 pt-4">
                  {summary.dailySeries.map((day) => {
                    const actionPct = Math.max(
                      day.totalActions > 0 ? 8 : 2,
                      Math.round((day.totalActions / maxDailyActions) * 100)
                    );
                    const visitPct = Math.max(
                      day.uniqueVisits > 0 ? 8 : 0,
                      Math.round((day.uniqueVisits / maxDailyActions) * 100)
                    );
                    return (
                      <div
                        key={day.dateKey}
                        title={`${day.shortLabel}: ${day.uniqueVisits} unique visits, ${day.totalActions} actions`}
                        className="group flex h-full min-w-[34px] flex-1 flex-col items-center justify-end gap-1.5"
                      >
                        <div className="relative flex h-[136px] w-full max-w-[36px] items-end justify-center gap-1">
                          <div
                            className="w-2.5 rounded-t-sm bg-[var(--iqc-accent)] transition-all group-hover:brightness-110"
                            style={{ height: `${visitPct}%` }}
                          />
                          <div
                            className="w-2.5 rounded-t-sm bg-[var(--iqc-accent)]/35 transition-all group-hover:bg-[var(--iqc-accent)]/55"
                            style={{ height: `${actionPct}%` }}
                          />
                        </div>
                        <span className="truncate text-[10px] font-medium text-[var(--iqc-text-muted)]">
                          {day.shortLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 5-Step Conversion Funnel */}
            <div className="rounded-[18px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4 sm:p-5 lg:col-span-5">
              <div className="mb-4 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[var(--iqc-accent-text)]" />
                <h3 className="font-iqc-display text-[15px] font-semibold text-[var(--iqc-text)]">
                  Conversion Funnel
                </h3>
              </div>
              <div className="space-y-2.5">
                {summary.funnel.map((step) => (
                  <div key={step.id} className="space-y-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-medium text-[var(--iqc-text)]">
                        {step.label}
                      </span>
                      <span className="font-semibold text-[var(--iqc-text-muted)]">
                        {step.count.toLocaleString()}{' '}
                        <span className="text-[11px] text-[var(--iqc-accent-text)]">
                          ({step.percentOfTop}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--iqc-input-bg)]">
                      <div
                        className="h-full rounded-full bg-[var(--iqc-accent)] transition-all duration-300"
                        style={{
                          width: `${Math.max(step.count > 0 ? 4 : 0, step.percentOfTop)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 4. Popular Activity Breakdown (2-column grid) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Top Templates & Categories */}
            <div className="rounded-[18px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4 sm:p-5">
              <h3 className="mb-3 font-iqc-display text-[15px] font-semibold text-[var(--iqc-text)]">
                Top Templates &amp; Categories
              </h3>
              {summary.topTemplates.length === 0 ? (
                <p className="text-[12.5px] text-[var(--iqc-text-muted)]">
                  No template selections recorded yet in this timeframe.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {summary.topTemplates.map((item) => (
                    <div key={item.name} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="truncate font-medium text-[var(--iqc-text)]">
                          {item.name}
                          {item.sublabel && (
                            <span className="ml-1.5 text-[11px] text-[var(--iqc-text-muted)]">
                              · {item.sublabel}
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 font-semibold text-[var(--iqc-accent-text)]">
                          {item.count}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--iqc-input-bg)]">
                        <div
                          className="h-full rounded-full bg-[var(--iqc-accent)]/80"
                          style={{ width: `${Math.max(6, item.percent)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* AI Feature Usage */}
            <div className="rounded-[18px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[var(--iqc-accent-text)]" />
                <h3 className="font-iqc-display text-[15px] font-semibold text-[var(--iqc-text)]">
                  AI Feature Usage
                </h3>
              </div>
              {summary.aiBreakdown.length === 0 ? (
                <p className="text-[12.5px] text-[var(--iqc-text-muted)]">
                  No AI generations recorded yet in this timeframe.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {summary.aiBreakdown.map((item) => (
                    <div key={item.name} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="truncate font-medium text-[var(--iqc-text)]">
                          {item.name}
                        </span>
                        <span className="shrink-0 font-semibold text-[var(--iqc-accent-text)]">
                          {item.count} ({item.percent}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--iqc-input-bg)]">
                        <div
                          className="h-full rounded-full bg-[var(--iqc-accent)]"
                          style={{ width: `${Math.max(6, item.percent)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 5. Audience Snapshot (Device Breakdown + Top Traffic Sources) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-[18px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4 sm:p-5">
              <h3 className="mb-3 font-iqc-display text-[15px] font-semibold text-[var(--iqc-text)]">
                Device Breakdown
              </h3>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-3 text-center">
                  <Smartphone className="mx-auto h-4 w-4 text-[var(--iqc-accent-text)]" />
                  <p className="mt-1.5 text-[18px] font-bold text-[var(--iqc-text)]">
                    {summary.devices.mobilePct}%
                  </p>
                  <p className="text-[11px] text-[var(--iqc-text-muted)]">
                    Mobile ({summary.devices.mobile})
                  </p>
                </div>
                <div className="rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-3 text-center">
                  <Tablet className="mx-auto h-4 w-4 text-[var(--iqc-accent-text)]" />
                  <p className="mt-1.5 text-[18px] font-bold text-[var(--iqc-text)]">
                    {summary.devices.tabletPct}%
                  </p>
                  <p className="text-[11px] text-[var(--iqc-text-muted)]">
                    Tablet ({summary.devices.tablet})
                  </p>
                </div>
                <div className="rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-3 text-center">
                  <Monitor className="mx-auto h-4 w-4 text-[var(--iqc-accent-text)]" />
                  <p className="mt-1.5 text-[18px] font-bold text-[var(--iqc-text)]">
                    {summary.devices.desktopPct}%
                  </p>
                  <p className="text-[11px] text-[var(--iqc-text-muted)]">
                    Desktop ({summary.devices.desktop})
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-[18px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2">
                <Globe className="h-4 w-4 text-[var(--iqc-accent-text)]" />
                <h3 className="font-iqc-display text-[15px] font-semibold text-[var(--iqc-text)]">
                  Top Traffic Sources
                </h3>
              </div>
              {summary.topReferrers.length === 0 ? (
                <p className="text-[12.5px] text-[var(--iqc-text-muted)]">
                  No traffic sources recorded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {summary.topReferrers.map((ref) => (
                    <div
                      key={ref.name}
                      className="flex items-center justify-between rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[12px]"
                    >
                      <span className="truncate font-medium text-[var(--iqc-text)]">
                        {ref.name === 'direct' ? 'Direct / Bookmark' : ref.name}
                      </span>
                      <span className="font-semibold text-[var(--iqc-accent-text)]">
                        {ref.count} ({ref.percent}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 6. Recent Activity Feed (Latest 30 Events) */}
          <div className="rounded-[18px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[var(--iqc-accent-text)]" />
                <h3 className="font-iqc-display text-[15px] font-semibold text-[var(--iqc-text)]">
                  Recent Activity Feed
                </h3>
              </div>
              <span className="text-[11.5px] text-[var(--iqc-text-muted)]">
                Latest {summary.recentEvents.length} events
              </span>
            </div>

            {summary.recentEvents.length === 0 ? (
              <p className="rounded-[12px] border border-dashed border-[var(--iqc-border)] px-4 py-6 text-center text-[12.5px] text-[var(--iqc-text-muted)]">
                No recent events match this filter. Try unchecking &ldquo;Exclude Admin Activity&rdquo; or switching to &ldquo;All Time&rdquo;.
              </p>
            ) : (
              <div className="max-h-[340px] divide-y divide-[var(--iqc-divider)] overflow-y-auto pr-1">
                {summary.recentEvents.map((ev) => {
                  const meta = EVENT_LABELS[ev.event_type] ?? {
                    label: ev.event_type,
                    tone: 'border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)]',
                  };
                  const DevIcon =
                    ev.device_type === 'mobile'
                      ? Smartphone
                      : ev.device_type === 'tablet'
                        ? Tablet
                        : Monitor;
                  return (
                    <div
                      key={ev.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[12px]"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${meta.tone}`}
                        >
                          {meta.label}
                        </span>
                        {(ev.category || ev.label) && (
                          <span className="truncate font-medium text-[var(--iqc-text)]">
                            {[ev.category, ev.label].filter(Boolean).join(' · ')}
                          </span>
                        )}
                        {ev.is_admin && (
                          <span className="rounded-full border border-[var(--iqc-teal-border)] bg-[var(--iqc-teal-bg)] px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-[var(--iqc-teal-text)]">
                            Admin
                          </span>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2 text-[11px] text-[var(--iqc-text-muted)]">
                        <DevIcon className="h-3.5 w-3.5" />
                        <span>{formatRelativeTime(ev.created_at)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
