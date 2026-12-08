import { useMemo, useRef, useState } from 'react';
import { Move, Sparkles, Trash2, Type, Upload, Wand2, X } from 'lucide-react';
import type {
  ElementAnimationPreset,
  ElementFinish,
  ElementMainCategory,
  HolidaySubcategory,
  PlacedElement,
  SavedCustomElement,
} from '../../types/evite';
import {
  ELEMENT_SPOTLIGHT_CATEGORIES,
  inferHolidaySubcategory,
  MAJOR_HOLIDAY_SUBCATEGORIES,
  MINOR_HOLIDAY_SUBCATEGORIES,
  normalizeElementCategory,
} from '../../data/categories';
import {
  getStickerById,
  renderStickerSvgMarkup,
  STICKER_LIBRARY,
  type StickerDefinition,
} from '../../data/stickers';
import {
  detectElementMediaType,
  ELEMENT_ANIMATION_OPTIONS,
  getElementAnimationLabel,
} from '../../utils/elementAnimationEngine';
import { processCustomFrameImage } from '../../utils/frameTransparency';
import { SpectrumColorPicker } from '../SpectrumColorPicker';
import { TouchSlider } from '../TouchSlider';

type ElementCategoryFilter = 'featured' | ElementMainCategory;

interface UnifiedElementItem {
  key: string;
  kind: 'builtin' | 'custom';
  name: string;
  category: ElementMainCategory;
  subcategory: HolidaySubcategory | null;
  isFeatured: boolean;
  defaultAnimation: ElementAnimationPreset;
  sticker?: StickerDefinition;
  customElement?: SavedCustomElement;
}

interface ElementsTabProps {
  elements: PlacedElement[];
  selectedElementUid: string | null;
  savedCustomElements: SavedCustomElement[];
  recentColors: string[];
  onRecordRecentColor: (hex: string) => void;
  onRemoveRecentColor: (hex: string) => void;
  onClearRecentColors: () => void;
  onAddElement: (
    stickerId: string,
    customOptions?: {
      customUrl: string;
      customLabel: string;
      mediaType: SavedCustomElement['mediaType'];
      defaultAnimation?: ElementAnimationPreset;
    }
  ) => void;
  onSaveBuyerCustomElement: (el: Omit<SavedCustomElement, 'id'>) => void;
  onRemoveBuyerCustomElement: (id: string) => void;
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

function mapBuiltinStickerCategory(s: StickerDefinition): ElementMainCategory {
  if (/laurel|wreath|crest|seal|starburst|ribbon/.test(`${s.id} ${s.label}`.toLowerCase()) && s.category === 'Badges & Stamps') {
    return 'Graduation';
  }
  return normalizeElementCategory(s.category);
}

export function ElementsTab({
  elements,
  selectedElementUid,
  savedCustomElements,
  recentColors,
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
  onAddElement,
  onSaveBuyerCustomElement,
  onRemoveBuyerCustomElement,
  onSelectElement,
  onUpdateElement,
  onMatchElementToTheme,
  onDeleteElement,
}: ElementsTabProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<ElementCategoryFilter>('featured');
  const [selectedHoliday, setSelectedHoliday] = useState<'all' | HolidaySubcategory>('all');
  const [autoRemoveBg, setAutoRemoveBg] = useState(true);
  const [uploadingCustom, setUploadingCustom] = useState(false);
  const buyerUploadInputRef = useRef<HTMLInputElement>(null);

  // Merge Supabase/buyer custom elements (newest first) + built-in SVG stickers
  const allUnifiedItems = useMemo<UnifiedElementItem[]>(() => {
    const customItems: UnifiedElementItem[] = savedCustomElements.map((ce) => ({
      key: `custom-${ce.id}`,
      kind: 'custom',
      name: ce.name,
      category: normalizeElementCategory(ce.category),
      subcategory: ce.subcategory ?? null,
      isFeatured: Boolean(ce.isFeatured),
      defaultAnimation: ce.defaultAnimation ?? 'none',
      customElement: ce,
    }));

    const builtinItems: UnifiedElementItem[] = STICKER_LIBRARY.map((s) => {
      const cat = mapBuiltinStickerCategory(s);
      return {
        key: `builtin-${s.id}`,
        kind: 'builtin',
        name: s.label,
        category: cat,
        subcategory:
          cat === 'Holidays' ? inferHolidaySubcategory(s.label, s.id) ?? 'Christmas' : null,
        isFeatured: false,
        defaultAnimation: 'none',
        sticker: s,
      };
    });

    return [...customItems, ...builtinItems];
  }, [savedCustomElements]);

  // Featured Spotlight: 1 item per curated category (preferring isFeatured, falling back to newest)
  const spotlightItems = useMemo<UnifiedElementItem[]>(() => {
    const picks: UnifiedElementItem[] = [];
    for (const cat of ELEMENT_SPOTLIGHT_CATEGORIES) {
      const inCat = allUnifiedItems.filter((item) => item.category === cat);
      if (inCat.length === 0) continue;
      const featured = inCat.find((item) => item.isFeatured) ?? inCat[0];
      picks.push(featured);
    }
    return picks;
  }, [allUnifiedItems]);

  const displayedItems = useMemo<UnifiedElementItem[]>(() => {
    if (selectedCategory === 'featured') return spotlightItems;
    if (selectedCategory === 'Custom') {
      return allUnifiedItems.filter(
        (item) => item.kind === 'custom' && !item.customElement?.fromSupabase
      );
    }
    if (selectedCategory === 'Holidays') {
      return allUnifiedItems.filter((item) => {
        if (item.category !== 'Holidays') return false;
        if (selectedHoliday === 'all') return true;
        return item.subcategory === selectedHoliday;
      });
    }
    return allUnifiedItems.filter((item) => item.category === selectedCategory);
  }, [allUnifiedItems, selectedCategory, selectedHoliday, spotlightItems]);

  const handlePlaceItem = (item: UnifiedElementItem) => {
    if (item.kind === 'builtin' && item.sticker) {
      onAddElement(item.sticker.id);
    } else if (item.kind === 'custom' && item.customElement) {
      onAddElement('custom', {
        customUrl: item.customElement.elementUrl,
        customLabel: item.customElement.name,
        mediaType: item.customElement.mediaType,
        defaultAnimation: item.customElement.defaultAnimation,
      });
    }
  };

  const handleBuyerUploadSticker = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setUploadingCustom(true);

    const cleanName =
      file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
      'Custom Sticker';
    const mediaType = detectElementMediaType(file);

    try {
      let elementUrl: string;
      if (mediaType === 'image' && autoRemoveBg) {
        const processed = await processCustomFrameImage(file, true);
        elementUrl = processed.dataUrl;
      } else {
        elementUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            typeof reader.result === 'string'
              ? resolve(reader.result)
              : reject(new Error('Could not read file'));
          reader.onerror = () => reject(new Error('Could not read file'));
          reader.readAsDataURL(file);
        });
      }

      onSaveBuyerCustomElement({
        name: cleanName,
        elementUrl,
        mediaType,
        category: 'Custom',
        subcategory: null,
        defaultAnimation: 'none',
        isFeatured: false,
        fromSupabase: false,
      });

      onAddElement('custom', {
        customUrl: elementUrl,
        customLabel: cleanName,
        mediaType,
        defaultAnimation: 'none',
      });
    } catch {
      // Ignore failed local read
    } finally {
      setUploadingCustom(false);
    }
  };

  const selectedElement =
    elements.find((el) => el.uid === selectedElementUid) ?? null;
  const selectedDef =
    selectedElement && !selectedElement.customUrl
      ? getStickerById(selectedElement.stickerId)
      : undefined;
  const isSelectedCustomMedia = Boolean(selectedElement?.customUrl);
  const activeAnimation: ElementAnimationPreset =
    selectedElement?.animation ?? 'none';

  return (
    <div className="space-y-4">
      {/* Unified Category Dropdown + Conditional Holiday Sub-Category */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="element-category-dropdown"
            className="text-[13px] font-semibold text-[var(--iqc-text)]"
          >
            Element &amp; sticker category
          </label>
          <span className="text-[12px] text-[var(--iqc-text-muted)]">
            {selectedCategory === 'featured'
              ? 'Featured spotlight'
              : `${displayedItems.length} item${displayedItems.length === 1 ? '' : 's'}`}
          </span>
        </div>

        <select
          id="element-category-dropdown"
          value={selectedCategory}
          onChange={(e) => {
            const next = e.target.value as ElementCategoryFilter;
            setSelectedCategory(next);
            if (next !== 'Holidays') setSelectedHoliday('all');
          }}
          className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[13px] font-semibold text-[var(--iqc-text)] transition-[border-color] duration-150 hover:border-[var(--iqc-accent)]"
        >
          <option value="featured">★ Featured Spotlight</option>
          <option value="Holidays">Holidays ▾</option>
          <option value="Weddings">Weddings</option>
          <option value="Birthdays">Birthdays</option>
          <option value="Baby Shower">Baby Shower</option>
          <option value="Graduation">Graduation</option>
          <option value="General / Accents">General / Accents</option>
          <option value="Custom">Custom (Upload Your Own)</option>
        </select>

        {selectedCategory === 'Holidays' && (
          <div>
            <label
              htmlFor="element-holiday-subcategory"
              className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
            >
              Holiday sub-category
            </label>
            <select
              id="element-holiday-subcategory"
              value={selectedHoliday}
              onChange={(e) =>
                setSelectedHoliday(e.target.value as 'all' | HolidaySubcategory)
              }
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[13px] font-medium text-[var(--iqc-text)] transition-[border-color] duration-150 hover:border-[var(--iqc-accent)]"
            >
              <option value="all">All Holidays</option>
              <optgroup label="Major Holidays">
                {MAJOR_HOLIDAY_SUBCATEGORIES.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Minor & Seasonal">
                {MINOR_HOLIDAY_SUBCATEGORIES.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
        )}
      </div>

      {/* Buyer Custom Sticker Uploader (visible when Custom category is selected) */}
      {selectedCategory === 'Custom' && (
        <div className="space-y-2.5 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 p-3">
          <button
            type="button"
            disabled={uploadingCustom}
            onClick={() => buyerUploadInputRef.current?.click()}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-3.5 py-2 text-[13px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-60"
          >
            <Upload className="h-4 w-4" />
            {uploadingCustom
              ? 'Processing Sticker...'
              : '+ Upload Your Own Custom Sticker'}
          </button>
          <input
            ref={buyerUploadInputRef}
            type="file"
            accept=".svg,.png,.webp,.gif,.webm,.mp4,.jpg,.jpeg,image/svg+xml,image/png,image/webp,image/gif,image/jpeg,video/webm,video/mp4"
            onChange={(e) => void handleBuyerUploadSticker(e)}
            className="sr-only"
            aria-label="Upload custom sticker or animated element"
          />
          <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--iqc-text-muted)]">
            <input
              type="checkbox"
              checked={autoRemoveBg}
              onChange={(e) => setAutoRemoveBg(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
            />
            <span>Auto-remove solid background on PNG/JPG uploads</span>
          </label>
          <p className="text-[11px] text-[var(--iqc-text-muted)]">
            Supports borderless .svg, .png, .webp, animated .gif, and looping .webm/.mp4 stickers.
          </p>
        </div>
      )}

      {/* 100% Borderless Element & Sticker Display Grid */}
      {displayedItems.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/40 px-4 py-6 text-center text-[13px] text-[var(--iqc-text-muted)]">
          {selectedCategory === 'Custom'
            ? 'Upload your own custom sticker above to place it on your invitation.'
            : 'No elements in this category yet. Choose another category or upload your own under Custom.'}
        </div>
      ) : (
        <div>
          {selectedCategory === 'featured' && (
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-[var(--iqc-text-muted)]">
              <span>Featured spotlight — 1 element per category</span>
              <span>Select a category above to browse all</span>
            </div>
          )}

          <div className="grid max-h-[280px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
            {displayedItems.map((item) => {
              const isBuyerLocal =
                item.kind === 'custom' && !item.customElement?.fromSupabase;
              return (
                <div key={item.key} className="group relative">
                  <button
                    type="button"
                    onClick={() => handlePlaceItem(item)}
                    className="flex min-h-[92px] w-full flex-col items-center justify-center gap-1.5 rounded-[12px] border-0 bg-transparent p-2 text-[var(--iqc-text)] shadow-none outline-none transition-[transform,opacity,background-color] duration-150 hover:scale-105 hover:bg-[var(--iqc-gold-bg)]/35 active:scale-95"
                  >
                    {selectedCategory === 'featured' && (
                      <span className="rounded-full bg-[var(--iqc-surface-elevated)]/90 px-2 py-0.5 text-[10px] font-semibold text-[var(--iqc-accent-text)]">
                        {item.category}
                      </span>
                    )}

                    <div className="flex h-12 w-full items-center justify-center">
                      {item.kind === 'builtin' && item.sticker ? (
                        <svg
                          viewBox={item.sticker.viewBox}
                          className="h-11 max-w-[125px] text-[var(--iqc-accent-text)]"
                          dangerouslySetInnerHTML={{
                            __html: renderStickerSvgMarkup(item.sticker, {
                              uid: `picker-${item.sticker.id}`,
                            }),
                          }}
                        />
                      ) : item.customElement?.mediaType === 'video' ? (
                        <video
                          src={item.customElement.elementUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="max-h-12 max-w-[125px] object-contain"
                        />
                      ) : item.customElement ? (
                        <img
                          src={item.customElement.elementUrl}
                          alt={item.name}
                          crossOrigin="anonymous"
                          draggable={false}
                          className="max-h-12 max-w-[125px] object-contain"
                        />
                      ) : null}
                    </div>

                    <span className="w-full truncate text-center text-[11.5px] font-medium text-[var(--iqc-text)]">
                      {item.name}
                    </span>

                    {(item.subcategory || item.defaultAnimation !== 'none') && (
                      <span className="w-full truncate text-center text-[10px] text-[var(--iqc-text-muted)]">
                        {item.subcategory
                          ? item.subcategory
                          : getElementAnimationLabel(item.defaultAnimation)}
                      </span>
                    )}
                  </button>

                  {isBuyerLocal && item.customElement && (
                    <button
                      type="button"
                      aria-label={`Remove saved custom sticker ${item.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveBuyerCustomElement(item.customElement!.id);
                      }}
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--iqc-navy)]/85 text-[var(--iqc-cream)] opacity-85 transition-colors hover:bg-[var(--iqc-oxblood)] hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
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
            Click any element above to place it—then animate, resize, or drag it anywhere on your invite.
          </p>
        ) : !selectedElement ? (
          <div className="space-y-2">
            <p className="text-[12px] text-[var(--iqc-text-muted)]">
              Click an element on the canvas or choose one below to edit:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {elements.map((el, idx) => {
                const def = !el.customUrl ? getStickerById(el.stickerId) : undefined;
                return (
                  <button
                    key={el.uid}
                    type="button"
                    onClick={() => onSelectElement(el.uid)}
                    className="min-h-[44px] rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-1.5 text-[12px] font-medium text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
                  >
                    {el.customLabel || def?.label || `Element ${idx + 1}`}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5 rounded-[14px] border border-[var(--iqc-accent)]/70 bg-[var(--iqc-input-bg)]/80 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[var(--iqc-text)]">
                {selectedElement.customLabel || selectedDef?.label || 'Sticker'}
              </span>
              <div className="flex items-center gap-1.5">
                {!isSelectedCustomMedia && (
                  <button
                    type="button"
                    onClick={() => onMatchElementToTheme(selectedElement.uid)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors duration-150 hover:border-[var(--iqc-accent)]"
                  >
                    <Wand2 className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                    Match Theme
                  </button>
                )}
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

            {/* Per-Element Animation Effect Selector + Speed & Intensity Sliders */}
            <div className="space-y-3 rounded-[12px] border border-[var(--iqc-gold-border)]/45 bg-[var(--iqc-gold-bg)]/35 p-3">
              <div>
                <label
                  htmlFor="el-animation-preset"
                  className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold text-[var(--iqc-accent-text)]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Animation effect
                </label>
                <select
                  id="el-animation-preset"
                  value={activeAnimation}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.uid, {
                      animation: e.target.value as ElementAnimationPreset,
                    })
                  }
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] font-medium text-[var(--iqc-text)]"
                >
                  {ELEMENT_ANIMATION_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {activeAnimation !== 'none' && (
                <div className="space-y-2.5">
                  <TouchSlider
                    id="el-animation-speed"
                    label="Animation speed"
                    value={selectedElement.animationSpeed ?? 1}
                    min={0.5}
                    max={2}
                    step={0.1}
                    buttonStep={0.25}
                    valueLabel={`${(selectedElement.animationSpeed ?? 1).toFixed(2)}x`}
                    onChange={(val, opts) =>
                      onUpdateElement(
                        selectedElement.uid,
                        { animationSpeed: val },
                        opts
                      )
                    }
                  />

                  <TouchSlider
                    id="el-animation-intensity"
                    label="Animation intensity"
                    value={selectedElement.animationIntensity ?? 100}
                    min={25}
                    max={150}
                    step={5}
                    buttonStep={15}
                    valueLabel={`${selectedElement.animationIntensity ?? 100}%`}
                    onChange={(val, opts) =>
                      onUpdateElement(
                        selectedElement.uid,
                        { animationIntensity: val },
                        opts
                      )
                    }
                  />
                </div>
              )}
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
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[14px] font-semibold text-[var(--iqc-text)]"
                />
              </div>
            )}

            {/* Element Finish & Texture Selector (built-in SVG elements) */}
            {!isSelectedCustomMedia && (
              <div>
                <label
                  htmlFor="el-finish-select"
                  className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
                >
                  Element finish &amp; texture
                </label>
                <select
                  id="el-finish-select"
                  value={selectedElement.finish ?? 'solid'}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.uid, {
                      finish: e.target.value as ElementFinish,
                    })
                  }
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] font-medium text-[var(--iqc-text)]"
                >
                  {ELEMENT_FINISH_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-3">
              <TouchSlider
                id="el-scale-slider"
                label="Size"
                value={selectedElement.scale}
                min={0.4}
                max={2.2}
                step={0.05}
                buttonStep={0.1}
                valueLabel={`${Math.round(selectedElement.scale * 100)}%`}
                onChange={(val, opts) =>
                  onUpdateElement(selectedElement.uid, { scale: val }, opts)
                }
              />

              <TouchSlider
                id="el-rotation-slider"
                label="Rotate"
                value={selectedElement.rotation}
                min={-180}
                max={180}
                step={1}
                buttonStep={15}
                valueLabel={`${selectedElement.rotation}°`}
                onChange={(val, opts) =>
                  onUpdateElement(selectedElement.uid, { rotation: val }, opts)
                }
              />

              <TouchSlider
                id="el-opacity-slider"
                label="Opacity"
                value={selectedElement.opacity}
                min={0.1}
                max={1}
                step={0.05}
                buttonStep={0.1}
                valueLabel={`${Math.round(selectedElement.opacity * 100)}%`}
                onChange={(val, opts) =>
                  onUpdateElement(selectedElement.uid, { opacity: val }, opts)
                }
              />
            </div>

            {/* Full-Spectrum Element Color Picker (built-in SVG elements) */}
            {!isSelectedCustomMedia && (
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
            )}
          </div>
        )}
      </div>
    </div>
  );
}
