import {
  BarChart3,
  FlaskConical,
  Frame,
  LayoutGrid,
  LogOut,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Wind,
  X,
} from 'lucide-react';

export type AdminStudioTab =
  | 'templates'
  | 'frames'
  | 'elements'
  | 'particles'
  | 'analytics';

export const ADMIN_STUDIO_TABS: {
  id: AdminStudioTab;
  label: string;
  shortLabel: string;
  Icon: typeof LayoutGrid;
}[] = [
  { id: 'templates', label: 'Templates', shortLabel: 'Templates', Icon: LayoutGrid },
  { id: 'frames', label: 'Frames', shortLabel: 'Frames', Icon: Frame },
  {
    id: 'elements',
    label: 'Elements & Stickers',
    shortLabel: 'Elements',
    Icon: Sparkles,
  },
  {
    id: 'particles',
    label: 'Particle Overlays',
    shortLabel: 'Particles',
    Icon: Wind,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    shortLabel: 'Analytics',
    Icon: BarChart3,
  },
];

interface AdminStudioHeaderProps {
  isAuthenticated: boolean;
  userEmail?: string | null;
  activeTab: AdminStudioTab;
  onSelectTab: (tab: AdminStudioTab) => void;
  tabCounts?: Partial<Record<AdminStudioTab, number>>;
  isAdminSandboxEnabled?: boolean;
  onToggleAdminSandbox?: () => void;
  theme?: 'night' | 'paper';
  onToggleTheme?: () => void;
  onSignOut: () => void;
  onClose: () => void;
}

export function AdminStudioHeader({
  isAuthenticated,
  userEmail,
  activeTab,
  onSelectTab,
  tabCounts,
  isAdminSandboxEnabled = true,
  onToggleAdminSandbox,
  theme = 'night',
  onToggleTheme,
  onSignOut,
  onClose,
}: AdminStudioHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex flex-col gap-3 border-b border-[var(--iqc-divider)] bg-[var(--iqc-surface)]/95 px-4 py-3.5 backdrop-blur-md sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: IQC Mark + Admin Studio Title */}
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] font-iqc-display text-[15px] font-bold tracking-tight text-[var(--iqc-accent-text)]">
            IQC
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2
                id="admin-uploader-title"
                className="font-iqc-display text-[18px] font-semibold leading-tight text-[var(--iqc-text)] sm:text-[20px]"
              >
                Admin Studio
              </h2>
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--iqc-accent-text)]" />
            </div>
            <p className="truncate text-[11.5px] text-[var(--iqc-text-muted)]">
              {isAuthenticated && userEmail
                ? userEmail
                : 'Sign in with your Supabase owner account'}
            </p>
          </div>
        </div>

        {/* Right: Sandbox Toggle + Theme Toggle + Sign Out + Close */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {isAuthenticated && onToggleAdminSandbox && (
            <button
              type="button"
              data-admin-header-sandbox-toggle="true"
              aria-pressed={isAdminSandboxEnabled}
              onClick={onToggleAdminSandbox}
              title="Toggle Admin Sandbox Mode (watermark-free previews & direct exports)"
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition-colors ${
                isAdminSandboxEnabled
                  ? 'border-[var(--iqc-teal-border)] bg-[var(--iqc-teal-bg)] text-[var(--iqc-teal-text)]'
                  : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>Sandbox: {isAdminSandboxEnabled ? 'ON' : 'OFF'}</span>
            </button>
          )}

          {onToggleTheme && (
            <button
              type="button"
              data-admin-header-theme-toggle="true"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'night' ? 'Paper' : 'Night'} theme`}
              title={`Switch to ${theme === 'night' ? 'Paper' : 'Night'} theme`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)]"
            >
              {theme === 'night' ? (
                <>
                  <Moon className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                  <span className="hidden sm:inline">Night</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                  <span className="hidden sm:inline">Paper</span>
                </>
              )}
            </button>
          )}

          {isAuthenticated && (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin studio"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* Center / Bottom Row: 5-Tab Segmented Asset & Analytics Switcher */}
      {isAuthenticated && (
        <div
          role="tablist"
          aria-label="Admin Studio asset sections"
          className="grid grid-cols-2 gap-1.5 rounded-[14px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1 sm:grid-cols-5"
        >
          {ADMIN_STUDIO_TABS.map(({ id, label, shortLabel, Icon }) => {
            const active = activeTab === id;
            const count = tabCounts?.[id];
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                data-admin-studio-tab={id}
                onClick={() => onSelectTab(id)}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-[10px] px-2.5 text-[12.5px] font-semibold transition-[background-color,color,box-shadow] duration-150 ${
                  active
                    ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-sm'
                    : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden md:inline truncate">{label}</span>
                <span className="md:hidden truncate">{shortLabel}</span>
                {typeof count === 'number' && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active
                        ? 'bg-black/20 text-current'
                        : 'bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}
