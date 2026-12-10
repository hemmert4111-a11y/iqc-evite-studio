import { Brush, Compass, Layers, Sliders, Sparkles, Type } from 'lucide-react';
import type { ArtistPadSubTab } from '../../types/artistPad';

interface ArtistPadSubTabsProps {
  activeTab: ArtistPadSubTab;
  onChangeTab: (tab: ArtistPadSubTab) => void;
  layerCount: number;
  textCount: number;
  hasActiveGuides?: boolean;
  hasActiveFx?: boolean;
}

const SUB_TABS: {
  id: ArtistPadSubTab;
  label: string;
  icon: typeof Brush;
}[] = [
  { id: 'draw', label: 'Draw', icon: Brush },
  { id: 'layers', label: 'Layers', icon: Layers },
  { id: 'guides', label: 'Guides', icon: Compass },
  { id: 'fx', label: 'FX', icon: Sliders },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'ai', label: 'AI & Trace', icon: Sparkles },
];

export function ArtistPadSubTabs({
  activeTab,
  onChangeTab,
  layerCount,
  textCount,
  hasActiveGuides = false,
  hasActiveFx = false,
}: ArtistPadSubTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="AI Artist Pad studio sections"
      className="grid grid-cols-3 gap-1 border-b border-[var(--iqc-divider)] bg-[var(--iqc-input-bg)]/45 p-1.5 sm:grid-cols-6"
    >
      {SUB_TABS.map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        const badge =
          tab.id === 'layers'
            ? layerCount
            : tab.id === 'text' && textCount > 0
              ? textCount
              : null;
        const showDot =
          (tab.id === 'guides' && hasActiveGuides) ||
          (tab.id === 'fx' && hasActiveFx);

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`artist-subtab-${tab.id}`}
            aria-selected={active}
            aria-controls={`artist-subpanel-${tab.id}`}
            onClick={() => onChangeTab(tab.id)}
            className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[12px] px-1 py-1.5 text-[11px] font-semibold transition-[background-color,color] duration-150 ${
              active
                ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-xs'
                : 'text-[var(--iqc-text-muted)] hover:bg-[var(--iqc-surface-elevated)] hover:text-[var(--iqc-text)]'
            }`}
          >
            <span className="inline-flex items-center gap-1">
              <Icon className="h-4 w-4 shrink-0" />
              {badge !== null && (
                <span
                  className={`rounded-full px-1.5 py-0.25 text-[10px] font-bold tabular-nums ${
                    active
                      ? 'bg-black/20 text-[var(--iqc-on-accent)]'
                      : 'bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
                  }`}
                >
                  {badge}
                </span>
              )}
              {showDot && (
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    active ? 'bg-[var(--iqc-on-accent)]' : 'bg-[var(--iqc-accent)]'
                  }`}
                />
              )}
            </span>
            <span className="truncate">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
