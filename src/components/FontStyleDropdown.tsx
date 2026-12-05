import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import type { FontCategory, FontStyle, FontStyleOption } from '../types/evite';
import { FONT_STYLE_OPTIONS, getFontStyleOption } from '../data/templates';
import { loadFontOnDemand, loadFontsBatch } from '../services/fontLoader';

interface FontStyleDropdownProps {
  id?: string;
  value: FontStyle;
  onChange: (fontStyle: FontStyle) => void;
  openDirection?: 'up' | 'down';
}

const CATEGORY_ORDER: FontCategory[] = [
  'Serif',
  'Modern Sans',
  'Script',
  'Display',
];

export function FontStyleDropdown({
  id,
  value,
  onChange,
  openDirection = 'down',
}: FontStyleDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selected = getFontStyleOption(value);

  useEffect(() => {
    void loadFontOnDemand(selected);
  }, [selected]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleToggleOpen = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    if (nextOpen) {
      loadFontsBatch(FONT_STYLE_OPTIONS);
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  };

  const handleSelect = (option: FontStyleOption) => {
    void loadFontOnDemand(option);
    onChange(option.id);
    setIsOpen(false);
    setQuery('');
  };

  const filteredByCategory = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = q
      ? FONT_STYLE_OPTIONS.filter(
          (f) =>
            f.label.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)
        )
      : FONT_STYLE_OPTIONS;

    return CATEGORY_ORDER.map((category) => ({
      category,
      items: matches.filter((f) => f.category === category),
    })).filter((group) => group.items.length > 0);
  }, [query]);

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={handleToggleOpen}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3.5 py-2 text-left text-[var(--iqc-text)] transition-[border-color,background-color] duration-200 hover:border-[var(--iqc-accent)]"
      >
        <div className="flex min-w-0 items-baseline gap-2.5">
          <span
            className={`truncate text-[var(--iqc-text)] ${
              selected.isScript ? 'text-[22px] leading-none' : 'text-[15px] font-medium'
            }`}
            style={{ fontFamily: selected.titleFontFamily }}
          >
            {selected.label}
          </span>
          <span className="shrink-0 text-[12px] text-[var(--iqc-text-muted)]">
            {selected.category}
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--iqc-text-muted)] transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Choose e-vite font style"
          className={`absolute left-0 right-0 z-40 overflow-hidden rounded-[16px] border border-[var(--iqc-border)] bg-[var(--iqc-surface-elevated)] shadow-[var(--iqc-shadow-panel)] ${
            openDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
        >
          <div className="border-b border-[var(--iqc-divider)] p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--iqc-text-muted)]" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 18 curated fonts..."
                aria-label="Search e-vite fonts"
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] py-2 pl-9 pr-3 text-[14px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)]"
              />
            </div>
          </div>

          <div className="max-h-[260px] overflow-y-auto py-1.5">
            {filteredByCategory.length === 0 ? (
              <p className="px-4 py-6 text-center text-[13px] text-[var(--iqc-text-muted)]">
                No fonts match "{query}".
              </p>
            ) : (
              filteredByCategory.map((group) => (
                <div key={group.category} className="mb-1.5 last:mb-0">
                  <div className="px-3.5 py-1.5 text-[12px] font-semibold text-[var(--iqc-accent-text)]">
                    {group.category}
                  </div>
                  {group.items.map((opt) => {
                    const isSelected = opt.id === value;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelect(opt)}
                        className={`flex min-h-[44px] w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors duration-150 ${
                          isSelected
                            ? 'bg-[var(--iqc-gold-bg)] text-[var(--iqc-text)]'
                            : 'text-[var(--iqc-text)] hover:bg-[var(--iqc-surface)]'
                        }`}
                      >
                        <span
                          className={`truncate ${
                            opt.isScript
                              ? 'text-[24px] leading-tight'
                              : 'text-[17px] leading-snug'
                          }`}
                          style={{ fontFamily: opt.titleFontFamily }}
                        >
                          {opt.label}
                        </span>
                        {isSelected && (
                          <Check className="h-4 w-4 shrink-0 text-[var(--iqc-accent-text)] stroke-[2.5]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
