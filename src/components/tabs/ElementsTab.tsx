import { useMemo, useState } from 'react';
import { Move, Trash2, Type, Wand2 } from 'lucide-react';
import type {
  ElementArtStyle,
  ElementFinish,
  PlacedElement,
  StickerCategory,
} from '../../types/evite';
import {
  ELEMENT_ART_STYLES,
  getStickerById,
  renderStickerSvgMarkup,
  STICKER_CATEGORIES,
  STICKER_LIBRARY,
} from '../../data/stickers';
import { SpectrumColorPicker } from '../SpectrumColorPicker';

interface ElementsTabProps {
  elements: PlacedElement[];
  selectedElementUid: string | null;
  recentColors: string[];
  onRecordRecentColor: (hex: string) => void;
  onRemoveRecentColor: (hex: string) => void;
  onClearRecentColors: () => void;
  onAddElement: (stickerId: string) => void;
  onSelectElement: (uid: string | null) => void;
  onUpdateElement: (
    uid: string,
    patch: Partial<PlacedElement>,
    options?: { coalesce?: boolean }
  ) => void;
  onMatchElementToTheme: (uid: string) => void;
  onDeleteElement: (uid: string) => void;
}

const ELEMENT_FINISH_OPTIONS: { id: ElementFinish; label: string }[] = [
  { id: 'solid', label: 'Solid Color' },
  { id: 'gold-foil', label: 'Liquid Gold Foil' },
  { id: 'rose-gold-foil', label: 'Rose Gold Foil' },
  { id: 'silver-foil', label: 'Silver Foil' },
  { id: 'emboss', label: '3D Emboss / Wax' },
  { id: 'soft-glow', label: 'Soft Glow' },
  { id: 'paper-blend', label: 'Paper Blend' },
];

export function ElementsTab({
  elements,
  selectedElementUid,
  recentColors,
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
  onAddElement,
  onSelectElement,
  onUpdateElement,
  onMatchElementToTheme,
  onDeleteElement,
}: ElementsTabProps) {
  const [selectedStyle, setSelectedStyle] = useState<'All Styles' | ElementArtStyle>(
    'All Styles'
  );
  const [selectedCategory, setSelectedCategory] = useState<'All' | StickerCategory>('All');

  const filteredStickers = useMemo(() => {
    return STICKER_LIBRARY.filter((s) => {
      const styleMatch =
        selectedStyle === 'All Styles' || s.artStyle === selectedStyle;
      const catMatch =
        selectedCategory === 'All' || s.category === selectedCategory;
      return styleMatch && catMatch;
    });
  }, [selectedCategory, selectedStyle]);

  const selectedElement =
    elements.find((el) => el.uid === selectedElementUid) ?? null;
  const selectedDef = selectedElement
    ? getStickerById(selectedElement.stickerId)
    : undefined;

  return (
    <div className="space-y-4">
      {/* Dual Filter Dropdowns: Art Style & Category */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[14px] font-semibold text-[var(--iqc-text)]">
            Click to add SVG element
          </span>
          <span className="text-[12px] text-[var(--iqc-text-muted)]">
            {filteredStickers.length} of {STICKER_LIBRARY.length}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label
              htmlFor="element-style-filter"
              className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
            >
              Art style
            </label>
            <select
              id="element-style-filter"
              value={selectedStyle}
              onChange={(e) =>
                setSelectedStyle(e.target.value as 'All Styles' | ElementArtStyle)
              }
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[13px] font-medium text-[var(--iqc-text)] transition-[border-color] duration-150 hover:border-[var(--iqc-accent)]"
            >
              <option value="All Styles">All Styles</option>
              {ELEMENT_ART_STYLES.map((style) => (
                <option key={style} value={style}>
                  {style}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="element-category-filter"
              className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
            >
              Category
            </label>
            <select
              id="element-category-filter"
              value={selectedCategory}
              onChange={(e) =>
                setSelectedCategory(e.target.value as 'All' | StickerCategory)
              }
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[13px] font-medium text-[var(--iqc-text)] transition-[border-color] duration-150 hover:border-[var(--iqc-accent)]"
            >
              <option value="All">All Categories</option>
              {STICKER_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Global 100% Borderless Sticker Picker Grid */}
      {filteredStickers.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/50 px-4 py-6 text-center text-[13px] text-[var(--iqc-text-muted)]">
          No elements match {selectedStyle} + {selectedCategory}. Switch either dropdown to "All".
        </div>
      ) : (
        <div className="grid max-h-[260px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
          {filteredStickers.map((sticker) => (
            <button
              key={sticker.id}
              type="button"
              onClick={() => onAddElement(sticker.id)}
              className="flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-[12px] border-0 bg-transparent p-2 text-[var(--iqc-text)] shadow-none outline-none transition-[transform,opacity,background-color] duration-150 hover:scale-105 hover:bg-[var(--iqc-gold-bg)]/35 hover:opacity-85"
            >
              <svg
                viewBox={sticker.viewBox}
                className="h-10 max-w-[125px] text-[var(--iqc-accent-text)]"
                dangerouslySetInnerHTML={{
                  __html: renderStickerSvgMarkup(sticker, {
                    uid: `picker-${sticker.id}`,
                  }),
                }}
              />
              <span className="w-full truncate text-center text-[11.5px] font-medium text-[var(--iqc-text-muted)]">
                {sticker.label}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Placed Elements Inspector */}
      <div className="border-t border-[var(--iqc-divider)] pt-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[14px] font-semibold text-[var(--iqc-text)]">
            Selected element ({elements.length} on canvas)
          </span>
          {elements.length > 0 && (
            <span className="inline-flex items-center gap-1 text-[12px] text-[var(--iqc-text-muted)]">
              <Move className="h-3.5 w-3.5" />
              Drag on canvas
            </span>
          )}
        </div>

        {elements.length === 0 ? (
          <p className="rounded-[12px] border border-dashed border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/50 px-3.5 py-4 text-center text-[13px] text-[var(--iqc-text-muted)]">
            Click any element above to place it—badges &amp; speech bubbles support custom editable text.
          </p>
        ) : !selectedElement ? (
          <div className="space-y-2">
            <p className="text-[12px] text-[var(--iqc-text-muted)]">
              Click an element on the canvas or choose one below to edit:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {elements.map((el, idx) => {
                const def = getStickerById(el.stickerId);
                return (
                  <button
                    key={el.uid}
                    type="button"
                    onClick={() => onSelectElement(el.uid)}
                    className="min-h-[44px] rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-1.5 text-[12px] font-medium text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
                  >
                    {def?.label || `Element ${idx + 1}`}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5 rounded-[14px] border border-[var(--iqc-accent)]/70 bg-[var(--iqc-input-bg)]/80 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[var(--iqc-text)]">
                {selectedDef?.label || 'Sticker'}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onMatchElementToTheme(selectedElement.uid)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors duration-150 hover:border-[var(--iqc-accent)]"
                >
                  <Wand2 className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                  Match Theme Style
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteElement(selectedElement.uid)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--iqc-oxblood-text)] transition-opacity duration-150 hover:opacity-90"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>

            {/* Editable Badge / Speech Bubble Text Input */}
            {selectedDef?.editableText && (
              <div>
                <label
                  htmlFor="el-custom-text-input"
                  className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold text-[var(--iqc-accent-text)]"
                >
                  <Type className="h-3.5 w-3.5" />
                  Badge / Bubble Text
                </label>
                <input
                  id="el-custom-text-input"
                  type="text"
                  maxLength={24}
                  value={selectedElement.customText ?? selectedDef.defaultLabel ?? ''}
                  onChange={(e) =>
                    onUpdateElement(
                      selectedElement.uid,
                      { customText: e.target.value },
                      { coalesce: true }
                    )
                  }
                  placeholder={selectedDef.defaultLabel || 'PARTY!'}
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[14px] font-semibold text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)]"
                />
              </div>
            )}

            {/* Style Finish Selector */}
            <div>
              <span className="mb-1.5 block text-[12px] font-medium text-[var(--iqc-text-muted)]">
                Style finish
              </span>
              <div
                role="radiogroup"
                aria-label="Element style finish"
                className="flex flex-wrap gap-1.5"
              >
                {ELEMENT_FINISH_OPTIONS.map((opt) => {
                  const active = (selectedElement.finish ?? 'solid') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() =>
                        onUpdateElement(selectedElement.uid, { finish: opt.id })
                      }
                      className={`min-h-[38px] rounded-[8px] border px-2.5 py-1 text-[12px] font-medium transition-[background-color,border-color,color] duration-150 ${
                        active
                          ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                          : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="el-scale-slider"
                    className="text-[12px] font-medium text-[var(--iqc-text)]"
                  >
                    Size
                  </label>
                  <span className="tabular-nums text-[12px] text-[var(--iqc-accent-text)]">
                    {Math.round(selectedElement.scale * 100)}%
                  </span>
                </div>
                <input
                  id="el-scale-slider"
                  type="range"
                  min={0.4}
                  max={2.2}
                  step={0.05}
                  value={selectedElement.scale}
                  onChange={(e) =>
                    onUpdateElement(
                      selectedElement.uid,
                      { scale: Number(e.target.value) },
                      { coalesce: true }
                    )
                  }
                  className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="el-rotation-slider"
                    className="text-[12px] font-medium text-[var(--iqc-text)]"
                  >
                    Rotate
                  </label>
                  <span className="tabular-nums text-[12px] text-[var(--iqc-accent-text)]">
                    {selectedElement.rotation}°
                  </span>
                </div>
                <input
                  id="el-rotation-slider"
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={selectedElement.rotation}
                  onChange={(e) =>
                    onUpdateElement(
                      selectedElement.uid,
                      { rotation: Number(e.target.value) },
                      { coalesce: true }
                    )
                  }
                  className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="el-opacity-slider"
                    className="text-[12px] font-medium text-[var(--iqc-text)]"
                  >
                    Opacity
                  </label>
                  <span className="tabular-nums text-[12px] text-[var(--iqc-accent-text)]">
                    {Math.round(selectedElement.opacity * 100)}%
                  </span>
                </div>
                <input
                  id="el-opacity-slider"
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={selectedElement.opacity}
                  onChange={(e) =>
                    onUpdateElement(
                      selectedElement.uid,
                      { opacity: Number(e.target.value) },
                      { coalesce: true }
                    )
                  }
                  className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
                />
              </div>
            </div>

            {/* Full-Spectrum Element Color Picker */}
            <SpectrumColorPicker
              compact
              value={selectedElement.color}
              onChange={(hex, opts) =>
                onUpdateElement(selectedElement.uid, { color: hex }, opts)
              }
              recentColors={recentColors}
              onRecordRecent={onRecordRecentColor}
              onRemoveRecent={onRemoveRecentColor}
              onClearRecent={onClearRecentColors}
              label="Element Color"
            />
          </div>
        )}
      </div>
    </div>
  );
}
