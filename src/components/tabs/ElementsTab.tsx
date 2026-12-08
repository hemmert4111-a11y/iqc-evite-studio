import { useMemo, useRef, useState } from 'react';
import { Move, Sparkles, Trash2, Type, Upload, Wand2, X } from 'lucide-react';
import type {
  CustomParticleConfig,
  CustomParticleMotionPattern,
  ElementAnimationPreset,
  ElementFinish,
  ElementMainCategory,
  HolidaySubcategory,
  MotionEffectDensity,
  MotionEffectPreset,
  PlacedElement,
  SavedCustomElement,
  SavedCustomParticleOverlay,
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
import {
  CUSTOM_PARTICLE_MOTION_OPTIONS,
  getCustomParticleMotionLabel,
} from '../../utils/motionEngine';
import { processCustomFrameImage } from '../../utils/frameTransparency';
import { SpectrumColorPicker } from '../SpectrumColorPicker';
import { TouchSlider } from '../TouchSlider';

type ElementCategoryFilter = 'featured' | 'animated-effects' | ElementMainCategory;

interface AnimatedOverlayTile {
  id: Exclude<MotionEffectPreset, 'none' | 'champagne-bokeh' | 'foil-shimmer'>;
  name: string;
  shortName: string;
  category: ElementMainCategory;
  subcategory: HolidaySubcategory | null;
  categories: ElementMainCategory[];
  svgPreview: string;
}

const BUILTIN_ANIMATED_OVERLAYS: AnimatedOverlayTile[] = [
  {
    id: 'winter-snow',
    name: 'Falling Snowflakes & Sparkles',
    shortName: 'Snowflakes & Sparkles',
    category: 'Holidays',
    subcategory: 'Christmas',
    categories: ['Holidays', 'General / Accents'],
    svgPreview: `
      <g stroke="#E0F2FE" stroke-width="2.2" stroke-linecap="round">
        <line x1="36" y1="10" x2="36" y2="54"/><line x1="17" y1="21" x2="55" y2="43"/><line x1="55" y1="21" x2="17" y2="43"/>
        <path d="M31 15 L36 20 L41 15 M31 49 L36 44 L41 49" fill="none"/>
        <path d="M21 26 L26 26 L24 21 M51 38 L46 38 L48 43" fill="none"/>
      </g>
      <path d="M68 12 L70 18 L76 20 L70 22 L68 28 L66 22 L60 20 L66 18 Z" fill="#FDE68A"/>
      <path d="M16 44 L17.5 48 L21.5 49.5 L17.5 51 L16 55 L14.5 51 L10.5 49.5 L14.5 48 Z" fill="#FFFDF5"/>
    `,
  },
  {
    id: 'golden-confetti',
    name: 'Falling Confetti & Sparkles',
    shortName: 'Confetti & Sparkles',
    category: 'Birthdays',
    subcategory: "New Year's Eve",
    categories: ['Birthdays', 'Holidays', 'Graduation'],
    svgPreview: `
      <rect x="16" y="14" width="11" height="6" rx="1.5" transform="rotate(-24 21 17)" fill="#E5C567"/>
      <rect x="44" y="12" width="10" height="6" rx="1.5" transform="rotate(28 49 15)" fill="#F9A8D4"/>
      <rect x="28" y="34" width="12" height="6" rx="1.5" transform="rotate(18 34 37)" fill="#FDE047"/>
      <rect x="54" y="32" width="10" height="6" rx="1.5" transform="rotate(-35 59 35)" fill="#6EE7B7"/>
      <polygon points="20,46 25,52 20,58 15,52" fill="#D4AF37"/>
      <path d="M64 14 L66 19 L71 21 L66 23 L64 28 L62 23 L57 21 L62 19 Z" fill="#FFF6D1"/>
      <path d="M44 42 L45.5 46 L49.5 47.5 L45.5 49 L44 53 L42.5 49 L38.5 47.5 L42.5 46 Z" fill="#FDE68A"/>
    `,
  },
  {
    id: 'blowing-ribbons',
    name: 'Blowing Ribbons',
    shortName: 'Blowing Ribbons',
    category: 'Graduation',
    subcategory: null,
    categories: ['Graduation', 'Birthdays', 'General / Accents'],
    svgPreview: `
      <path d="M12 24 C24 10, 34 34, 48 18 C56 10, 64 18, 70 14" fill="none" stroke="#E5C567" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M14 42 C26 28, 38 52, 54 36 C60 30, 66 36, 72 32" fill="none" stroke="#F472B6" stroke-width="4" stroke-linecap="round"/>
      <path d="M22 54 C32 46, 44 58, 60 48" fill="none" stroke="#63A8A3" stroke-width="3.5" stroke-linecap="round"/>
    `,
  },
  {
    id: 'rose-petals',
    name: 'Falling Rose Petals',
    shortName: 'Rose Petals',
    category: 'Weddings',
    subcategory: "Valentine's Day",
    categories: ['Weddings', 'Holidays', 'Baby Shower'],
    svgPreview: `
      <path d="M26 14 C36 16, 38 28, 26 36 C16 30, 16 18, 26 14 Z" transform="rotate(-18 26 25)" fill="#F9A8B8"/>
      <path d="M54 16 C64 18, 65 30, 54 37 C44 31, 45 20, 54 16 Z" transform="rotate(24 54 26)" fill="#E11D48" opacity="0.88"/>
      <path d="M38 36 C47 38, 48 48, 38 55 C29 50, 29 40, 38 36 Z" transform="rotate(10 38 45)" fill="#FBCFE8"/>
    `,
  },
  {
    id: 'falling-stars',
    name: 'Falling Stars & Sparkles',
    shortName: 'Stars & Sparkles',
    category: 'Baby Shower',
    subcategory: "New Year's Eve",
    categories: ['Baby Shower', 'Holidays', 'Graduation', 'General / Accents'],
    svgPreview: `
      <polygon points="34,12 38,22 49,22 40,29 43,39 34,33 25,39 28,29 19,22 30,22" fill="#F5D061"/>
      <polygon points="60,28 62.5,34 69,34 64,38 66,44 60,40.5 54,44 56,38 51,34 57.5,34" fill="#FFF3C4"/>
      <path d="M20 40 L21.5 44 L25.5 45.5 L21.5 47 L20 51 L18.5 47 L14.5 45.5 L18.5 44 Z" fill="#FDE68A"/>
      <circle cx="54" cy="15" r="2.2" fill="#FFFDF5"/>
    `,
  },
];

const DENSITY_OPTIONS: { id: MotionEffectDensity; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'medium', label: 'Medium' },
  { id: 'festive', label: 'Festive' },
];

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
  savedCustomParticles: SavedCustomParticleOverlay[];
  activeMotionEffect: MotionEffectPreset;
  motionDensity: MotionEffectDensity;
  activeCustomParticle: CustomParticleConfig | null;
  onSelectMotionEffect: (preset: MotionEffectPreset) => void;
  onChangeMotionDensity: (density: MotionEffectDensity) => void;
  onSelectCustomParticle: (config: CustomParticleConfig | null) => void;
  onUpdateCustomParticle: (patch: Partial<CustomParticleConfig>) => void;
  onSaveBuyerCustomParticle: (overlay: Omit<SavedCustomParticleOverlay, 'id'>) => void;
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
  savedCustomParticles,
  activeMotionEffect,
  motionDensity,
  activeCustomParticle,
  onSelectMotionEffect,
  onChangeMotionDensity,
  onSelectCustomParticle,
  onUpdateCustomParticle,
  onSaveBuyerCustomParticle,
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
  const [particleAutoRemoveBg, setParticleAutoRemoveBg] = useState(true);
  const [uploadingParticleSprite, setUploadingParticleSprite] = useState(false);
  const [showParticleBuilder, setShowParticleBuilder] = useState(false);
  const buyerUploadInputRef = useRef<HTMLInputElement>(null);
  const buyerParticleInputRef = useRef<HTMLInputElement>(null);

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
    if (selectedCategory === 'animated-effects') return [];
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

  const handleBuyerUploadParticleSprite = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setUploadingParticleSprite(true);

    const cleanName =
      file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
      'Custom Particles';
    const isSvg =
      file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');

    try {
      let spriteUrl: string;
      if (!isSvg && particleAutoRemoveBg) {
        const processed = await processCustomFrameImage(file, true);
        spriteUrl = processed.dataUrl;
      } else {
        spriteUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            typeof reader.result === 'string'
              ? resolve(reader.result)
              : reject(new Error('Could not read sprite file'));
          reader.onerror = () => reject(new Error('Could not read sprite file'));
          reader.readAsDataURL(file);
        });
      }

      const nextConfig: CustomParticleConfig = {
        name: cleanName,
        spriteUrl,
        motionPattern: activeCustomParticle?.motionPattern ?? 'gentle-fall',
        includeSparkles: activeCustomParticle?.includeSparkles ?? true,
        particleSize: activeCustomParticle?.particleSize ?? 26,
        particleDensity: activeCustomParticle?.particleDensity ?? 28,
        particleSpeed: activeCustomParticle?.particleSpeed ?? 1,
      };

      onSaveBuyerCustomParticle({
        ...nextConfig,
        category: 'Custom',
        subcategory: null,
        isFeatured: false,
        fromSupabase: false,
      });
      onSelectCustomParticle(nextConfig);
    } catch {
      // Ignore failed local read
    } finally {
      setUploadingParticleSprite(false);
    }
  };

  const matchingCustomParticles = useMemo<SavedCustomParticleOverlay[]>(() => {
    if (selectedCategory === 'featured') {
      // Include featured or newest Supabase custom particle overlays
      return savedCustomParticles.filter((p) => p.fromSupabase).slice(0, 4);
    }
    if (selectedCategory === 'animated-effects') {
      return savedCustomParticles;
    }
    if (selectedCategory === 'Custom') {
      return savedCustomParticles.filter((p) => !p.fromSupabase);
    }
    if (selectedCategory === 'Holidays') {
      return savedCustomParticles.filter((p) => {
        if (p.category !== 'Holidays') return false;
        if (selectedHoliday === 'all') return true;
        return p.subcategory === selectedHoliday;
      });
    }
    return savedCustomParticles.filter((p) => p.category === selectedCategory);
  }, [savedCustomParticles, selectedCategory, selectedHoliday]);

  const matchingAnimatedOverlays = useMemo<AnimatedOverlayTile[]>(() => {
    if (selectedCategory === 'featured' || selectedCategory === 'animated-effects') {
      return BUILTIN_ANIMATED_OVERLAYS;
    }
    if (selectedCategory === 'Custom') return [];
    if (selectedCategory === 'Holidays') {
      return BUILTIN_ANIMATED_OVERLAYS.filter((ov) => {
        if (!ov.categories.includes('Holidays')) return false;
        if (selectedHoliday === 'all') return true;
        return ov.subcategory === selectedHoliday;
      });
    }
    return BUILTIN_ANIMATED_OVERLAYS.filter((ov) =>
      ov.categories.includes(selectedCategory)
    );
  }, [selectedCategory, selectedHoliday]);

  const activeOverlayTile = BUILTIN_ANIMATED_OVERLAYS.find(
    (ov) => ov.id === activeMotionEffect
  );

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
              : selectedCategory === 'animated-effects'
                ? `${matchingAnimatedOverlays.length} effects`
                : `${displayedItems.length + matchingAnimatedOverlays.length} item${
                    displayedItems.length + matchingAnimatedOverlays.length === 1 ? '' : 's'
                  }`}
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
          <option value="animated-effects">
            ✨ Animated Falling Effects ({BUILTIN_ANIMATED_OVERLAYS.length + savedCustomParticles.length})
          </option>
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

      {/* Buyer Custom Sticker & Custom Particle Overlay Builders (under Custom category) */}
      {selectedCategory === 'Custom' && (
        <div className="space-y-3">
          {/* Create Custom Animated Particle Overlay Builder */}
          <div className="space-y-2.5 rounded-[12px] border border-[var(--iqc-gold-border)]/60 bg-[var(--iqc-gold-bg)]/30 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--iqc-accent-text)]">
                <Sparkles className="h-3.5 w-3.5" />
                Custom Animated Particle Overlay
              </span>
              <button
                type="button"
                onClick={() => setShowParticleBuilder((prev) => !prev)}
                className="inline-flex min-h-[36px] items-center rounded-full border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[11px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)]"
              >
                {showParticleBuilder ? 'Hide Builder' : 'Create Custom Animated Particle Overlay'}
              </button>
            </div>

            {(showParticleBuilder ||
              (activeMotionEffect === 'custom-sprite' && Boolean(activeCustomParticle))) && (
              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  disabled={uploadingParticleSprite}
                  onClick={() => buyerParticleInputRef.current?.click()}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-3.5 py-2 text-[13px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-60"
                >
                  <Upload className="h-4 w-4" />
                  {uploadingParticleSprite
                    ? 'Processing Particle Sprite...'
                    : activeCustomParticle
                      ? `Change Sprite (${activeCustomParticle.name})`
                      : 'Upload Particle Sprite (.png, .svg, .webp)'}
                </button>
                <input
                  ref={buyerParticleInputRef}
                  type="file"
                  accept=".png,.svg,.webp,.jpg,.jpeg,image/png,image/svg+xml,image/webp,image/jpeg"
                  onChange={(e) => void handleBuyerUploadParticleSprite(e)}
                  className="sr-only"
                  aria-label="Upload custom animated particle sprite"
                />

                <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--iqc-text-muted)]">
                  <input
                    type="checkbox"
                    checked={particleAutoRemoveBg}
                    onChange={(e) => setParticleAutoRemoveBg(e.target.checked)}
                    className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                  />
                  <span>Auto-remove solid background on PNG/JPG sprites</span>
                </label>
              </div>
            )}
          </div>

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
        </div>
      )}

      {/* Built-In + Published Custom Animated Falling & Particle Overlays (Borderless Preview Tiles) */}
      {(matchingAnimatedOverlays.length > 0 || matchingCustomParticles.length > 0) && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--iqc-accent-text)]">
              <Sparkles className="h-3.5 w-3.5" />
              Animated Falling Overlays
            </span>
            {activeMotionEffect !== 'none' && (
              <button
                type="button"
                onClick={() => onSelectMotionEffect('none')}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[11px] font-semibold text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)] active:scale-95"
              >
                <X className="h-3 w-3" />
                Turn Off
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {matchingAnimatedOverlays.map((ov) => {
              const isActive = activeMotionEffect === ov.id;
              return (
                <button
                  key={ov.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() =>
                    onSelectMotionEffect(isActive ? 'none' : ov.id)
                  }
                  className={`flex min-h-[90px] flex-col items-center justify-center gap-1 rounded-[12px] border-0 bg-transparent p-2 text-center shadow-none outline-none transition-all duration-150 hover:scale-105 hover:bg-[var(--iqc-gold-bg)]/35 active:scale-95 ${
                    isActive
                      ? 'bg-[var(--iqc-gold-bg)]/45 ring-2 ring-[var(--iqc-accent)]'
                      : ''
                  }`}
                >
                  <svg
                    viewBox="0 0 84 64"
                    className="h-12 w-16 overflow-visible"
                    dangerouslySetInnerHTML={{ __html: ov.svgPreview }}
                  />
                  <span className="w-full truncate text-[11.5px] font-semibold text-[var(--iqc-text)]">
                    {ov.shortName}
                  </span>
                  <span className="text-[10px] text-[var(--iqc-accent-text)]">
                    {isActive ? 'Active • Tap to turn off' : ov.category}
                  </span>
                </button>
              );
            })}

            {matchingCustomParticles.map((cp) => {
              const isActive =
                activeMotionEffect === 'custom-sprite' &&
                activeCustomParticle?.spriteUrl === cp.spriteUrl;
              return (
                <button
                  key={`cp-${cp.id}`}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    if (isActive) {
                      onSelectMotionEffect('none');
                    } else {
                      onSelectCustomParticle({
                        id: cp.id,
                        name: cp.name,
                        spriteUrl: cp.spriteUrl,
                        motionPattern: cp.motionPattern,
                        includeSparkles: cp.includeSparkles,
                        particleSize: cp.particleSize,
                        particleDensity: cp.particleDensity,
                        particleSpeed: cp.particleSpeed,
                      });
                    }
                  }}
                  className={`flex min-h-[90px] flex-col items-center justify-center gap-1 rounded-[12px] border-0 bg-transparent p-2 text-center shadow-none outline-none transition-all duration-150 hover:scale-105 hover:bg-[var(--iqc-gold-bg)]/35 active:scale-95 ${
                    isActive
                      ? 'bg-[var(--iqc-gold-bg)]/45 ring-2 ring-[var(--iqc-accent)]'
                      : ''
                  }`}
                >
                  <div className="flex h-12 w-16 items-center justify-center">
                    <img
                      src={cp.spriteUrl}
                      alt={cp.name}
                      crossOrigin="anonymous"
                      draggable={false}
                      className="max-h-11 max-w-14 object-contain"
                    />
                  </div>
                  <span className="w-full truncate text-[11.5px] font-semibold text-[var(--iqc-text)]">
                    {cp.name}
                  </span>
                  <span className="w-full truncate text-[10px] text-[var(--iqc-accent-text)]">
                    {isActive
                      ? 'Active • Tap to turn off'
                      : getCustomParticleMotionLabel(cp.motionPattern)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Compact Density / Intensity Selector for Built-In Overlays */}
          {activeOverlayTile && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--iqc-gold-border)]/50 bg-[var(--iqc-gold-bg)]/35 px-3 py-2">
              <span className="text-[12px] font-semibold text-[var(--iqc-text)]">
                Density
              </span>
              <div
                role="radiogroup"
                aria-label="Animated overlay density"
                className="inline-flex rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] p-0.5"
              >
                {DENSITY_OPTIONS.map((opt) => {
                  const selected = motionDensity === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onChangeMotionDensity(opt.id)}
                      className={`min-h-[36px] rounded-[8px] px-2.5 text-[11.5px] font-semibold transition-colors active:scale-95 ${
                        selected
                          ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                          : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live Tuning Controls for Active Custom Sprite Particle Overlay */}
          {activeMotionEffect === 'custom-sprite' && activeCustomParticle && (
            <div className="space-y-3 rounded-[12px] border border-[var(--iqc-gold-border)]/60 bg-[var(--iqc-gold-bg)]/35 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[var(--iqc-text)]">
                  Tuning: {activeCustomParticle.name}
                </span>
                <label className="flex cursor-pointer items-center gap-2 text-[12px] font-medium text-[var(--iqc-text)]">
                  <input
                    type="checkbox"
                    checked={activeCustomParticle.includeSparkles}
                    onChange={(e) =>
                      onUpdateCustomParticle({ includeSparkles: e.target.checked })
                    }
                    className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                  />
                  <span>Add Twinkling Sparkles</span>
                </label>
              </div>

              <div>
                <label
                  htmlFor="buyer-particle-motion"
                  className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
                >
                  Motion Pattern
                </label>
                <select
                  id="buyer-particle-motion"
                  value={activeCustomParticle.motionPattern}
                  onChange={(e) =>
                    onUpdateCustomParticle({
                      motionPattern: e.target.value as CustomParticleMotionPattern,
                    })
                  }
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] font-medium text-[var(--iqc-text)]"
                >
                  {CUSTOM_PARTICLE_MOTION_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <TouchSlider
                id="buyer-particle-size"
                label="Particle Size"
                value={activeCustomParticle.particleSize}
                min={12}
                max={56}
                step={2}
                valueLabel={`${activeCustomParticle.particleSize}px`}
                onChange={(v) => onUpdateCustomParticle({ particleSize: v })}
              />

              <TouchSlider
                id="buyer-particle-density"
                label="Density / Amount"
                value={activeCustomParticle.particleDensity}
                min={10}
                max={65}
                step={1}
                buttonStep={5}
                valueLabel={`${activeCustomParticle.particleDensity}`}
                onChange={(v) => onUpdateCustomParticle({ particleDensity: v })}
              />

              <TouchSlider
                id="buyer-particle-speed"
                label="Speed"
                value={activeCustomParticle.particleSpeed}
                min={0.5}
                max={2}
                step={0.1}
                buttonStep={0.2}
                valueLabel={`${activeCustomParticle.particleSpeed.toFixed(1)}x`}
                onChange={(v) => onUpdateCustomParticle({ particleSpeed: v })}
              />
            </div>
          )}
        </div>
      )}

      {/* 100% Borderless Element & Sticker Display Grid */}
      {selectedCategory === 'animated-effects' ? null : displayedItems.length === 0 ? (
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
