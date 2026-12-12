import { useMemo, useState } from 'react';
import { CheckCircle2, Loader2, RefreshCw, Search } from 'lucide-react';
import { AdminLibraryCard, type AdminLibraryCardItem } from './AdminLibraryCard';

export type AdminLibrarySort =
  | 'newest'
  | 'oldest'
  | 'alpha'
  | 'featured';

interface AdminPublishedLibraryProps {
  title: string;
  subtitle: string;
  items: AdminLibraryCardItem[];
  categories: string[];
  showSourceFilter?: boolean;
  loading: boolean;
  toastMessage: string | null;
  errorMessage: string | null;
  featuringId: string | null;
  deletingId: string | null;
  onRefresh: () => void;
  onToggleFeature: (id: string) => void;
  onMove?: (id: string) => void;
  onDelete: (id: string) => void;
  emptyMessage: string;
}

export function AdminPublishedLibrary({
  title,
  subtitle,
  items,
  categories,
  showSourceFilter = false,
  loading,
  toastMessage,
  errorMessage,
  featuringId,
  deletingId,
  onRefresh,
  onToggleFeature,
  onMove,
  onDelete,
  emptyMessage,
}: AdminPublishedLibraryProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'builtin' | 'custom'>('all');
  const [sortBy, setSortBy] = useState<AdminLibrarySort>('newest');

  const builtInCount = useMemo(
    () => items.filter((item) => item.isBuiltIn).length,
    [items]
  );
  const customCount = useMemo(
    () => items.filter((item) => !item.isBuiltIn).length,
    [items]
  );

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = items.filter((item) => {
      if (showSourceFilter && sourceFilter === 'builtin' && !item.isBuiltIn) {
        return false;
      }
      if (showSourceFilter && sourceFilter === 'custom' && item.isBuiltIn) {
        return false;
      }
      if (categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.subcategory ?? '').toLowerCase().includes(q) ||
        (item.badgeText ?? '').toLowerCase().includes(q)
      );
    });

    if (sortBy === 'oldest') {
      return [...filtered].reverse();
    }
    if (sortBy === 'alpha') {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === 'featured') {
      return [...filtered].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    }
    return filtered;
  }, [items, search, categoryFilter, sourceFilter, showSourceFilter, sortBy]);

  return (
    <section
      aria-label="Published Library"
      className="flex flex-col space-y-4 rounded-[20px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4 sm:p-5"
    >
      {/* Header Row: Published Library + Item Count + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h3 className="font-iqc-display text-[18px] font-semibold text-[var(--iqc-text)]">
            {title}
          </h3>
          <span
            data-admin-library-count="true"
            className="rounded-full border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2.5 py-0.5 text-[11.5px] font-bold text-[var(--iqc-accent-text)]"
          >
            {filteredAndSorted.length}{' '}
            {filteredAndSorted.length === 1 ? 'Item' : 'Items'}
          </span>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Refresh published library"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <p className="-mt-2 text-[12px] text-[var(--iqc-text-muted)]">{subtitle}</p>

      {/* Optional Source Filter Pills: All | Built-in | Custom Published */}
      {showSourceFilter && (
        <div
          role="radiogroup"
          aria-label="Filter by overlay source"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              { id: 'all', label: `All (${items.length})` },
              { id: 'builtin', label: `Built-in (${builtInCount})` },
              { id: 'custom', label: `Custom Published (${customCount})` },
            ] as const
          ).map((pill) => {
            const active = sourceFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                role="radio"
                aria-checked={active}
                data-admin-source-filter={pill.id}
                onClick={() => setSourceFilter(pill.id)}
                className={`min-h-[34px] rounded-full border px-3 text-[11.5px] font-semibold transition-colors ${
                  active
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Single Clean Toolbar: Search | Category Filter | Sort */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
        <div className="relative sm:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--iqc-text-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search library..."
            aria-label="Search published library"
            className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] pl-9 pr-3 text-[13px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] focus:border-[var(--iqc-accent)] focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter library by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="min-h-[42px] rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12.5px] font-medium text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none sm:col-span-4"
        >
          <option value="All">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort published library"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as AdminLibrarySort)}
          className="min-h-[42px] rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12.5px] font-medium text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none sm:col-span-3"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="alpha">A–Z</option>
          <option value="featured">Featured First</option>
        </select>
      </div>

      {/* Status Toast & Error Banner */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-[12px] border border-[var(--iqc-teal-border)] bg-[var(--iqc-teal-bg)] px-3.5 py-2.5 text-[12.5px] font-medium text-[var(--iqc-teal-text)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-[12px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3.5 py-2.5 text-[12.5px] text-[var(--iqc-oxblood-text)]"
        >
          {errorMessage}
        </div>
      )}

      {/* Responsive Airy Grid (3 columns on desktop, 2 on smaller screens) */}
      {loading && items.length === 0 ? (
        <div className="flex items-center justify-center gap-2 py-12 text-[13px] text-[var(--iqc-text-muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--iqc-accent-text)]" />
          Loading library...
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/45 px-4 py-10 text-center text-[13px] text-[var(--iqc-text-muted)]">
          {items.length === 0
            ? emptyMessage
            : 'No published items match your search or category filter.'}
        </div>
      ) : (
        <div className="grid max-h-[68vh] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 xl:grid-cols-3">
          {filteredAndSorted.map((item) => (
            <AdminLibraryCard
              key={item.id}
              item={item}
              isFeaturing={featuringId === item.id}
              isDeleting={deletingId === item.id}
              onToggleFeature={() => onToggleFeature(item.id)}
              onMove={onMove ? () => onMove(item.id) : undefined}
              onDelete={() => onDelete(item.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
