import { useMemo, useRef, useState } from 'react';
import {
  Ban,
  Check,
  ChevronDown,
  Film,
  Frame,
  Image,
  ImagePlus,
  RectangleVertical,
  RotateCcw,
  Smartphone,
  Sparkles,
  Star,
  Upload,
  X,
} from 'lucide-react';
import type {
  AspectRatioMode,
  CustomFramePhotoShape,
  EviteDesign,
  EviteTemplate,
  HolidaySubcategory,
  PictureFramePresetId,
  SavedCustomFrame,
  StudioMainCategory,
  StudioStyleConfig,
} from '../../types/evite';
import {
  inferHolidaySubcategory,
  MAJOR_HOLIDAY_SUBCATEGORIES,
  MINOR_HOLIDAY_SUBCATEGORIES,
  normalizeStudioCategory,
  SPOTLIGHT_MAIN_CATEGORIES,
  STUDIO_MAIN_CATEGORIES,
} from '../../data/categories';
import {
  BUILTIN_PICTURE_FRAMES,
  type PictureFrameDef,
} from '../../data/pictureFrames';
import { detectMediaTypeFromUrl } from '../../utils/mediaUtils';
import {
  isSvgFrameFile,
  processCustomFrameImage,
} from '../../utils/frameTransparency';
import { AiBackgroundGenerator } from '../AiBackgroundGenerator';

type CategoryFilterValue = 'featured' | StudioMainCategory;

interface UnifiedFrameItem {
  key: string;
  kind: 'custom' | 'builtin';
  name: string;
  category: StudioMainCategory;
  subcategory: HolidaySubcategory | null;
  isFeatured: boolean;
  fromSupabase?: boolean;
  customFrame?: SavedCustomFrame;
  builtinDef?: PictureFrameDef;
}

interface TemplatesTabProps {
  design: EviteDesign;
  templates: EviteTemplate[];
  savedCustomFrames: SavedCustomFrame[];
  selectedFrameUid: string | null;
  onSelectTemplate: (templateId: string) => void;
  onUploadTemplate: (file: File) => void;
  onApplyGeneratedBackground: (imageUrl: string, suggestedName: string) => void;
  onRemoveCustomTemplate: (templateId: string) => void;
  onSelectGalleryFrame: (
    selection:
      | { kind: 'none' }
      | {
          kind: 'frame';
          presetId: PictureFramePresetId;
          customFrameUrl?: string;
          customShape?: CustomFramePhotoShape;
          silhouetteMaskUrl?: string;
          photoMaskScale?: number;
        }
  ) => void;
  onSaveCustomFrame: (frame: Omit<SavedCustomFrame, 'id'>) => void;
  onRemoveSavedCustomFrame: (id: string) => void;
  onUpdateStyle: <K extends keyof StudioStyleConfig>(
    key: K,
    value: StudioStyleConfig[K],
    options?: { coalesce?: boolean }
  ) => void;
}

const CHECKERED_PREVIEW_STYLE: React.CSSProperties = {
  backgroundImage:
    'conic-gradient(#24344c 90deg, #1b2a40 90deg 180deg, #24344c 180deg 270deg, #1b2a40 270deg)',
  backgroundSize: '14px 14px',
};

export function TemplatesTab({
  design,
  templates,
  savedCustomFrames,
  selectedFrameUid,
  onSelectTemplate,
  onUploadTemplate,
  onApplyGeneratedBackground,
  onRemoveCustomTemplate,
  onSelectGalleryFrame,
  onSaveCustomFrame,
  onRemoveSavedCustomFrame,
  onUpdateStyle,
}: TemplatesTabProps) {
  const [galleryPanel, setGalleryPanel] = useState<'backgrounds' | 'frames'>(
    'backgrounds'
  );
  const [bgCategory, setBgCategory] = useState<CategoryFilterValue>('featured');
  const [bgHolidaySub, setBgHolidaySub] = useState<'All' | HolidaySubcategory>('All');

  const [frameCategory, setFrameCategory] =
    useState<CategoryFilterValue>('featured');
  const [frameHolidaySub, setFrameHolidaySub] = useState<
    'All' | HolidaySubcategory
  >('All');

  const [showAiGenerator, setShowAiGenerator] = useState(false);
  const [autoRemoveFrameBg, setAutoRemoveFrameBg] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const customFrameInputRef = useRef<HTMLInputElement>(null);

  const photoFrames = design.styleConfig.photoFrames ?? [];
  const activeFrame =
    photoFrames.find((f) => f.uid === selectedFrameUid) ??
    photoFrames[photoFrames.length - 1] ??
    null;

  // Normalize all background templates into unified categories + holiday sub-categories
  const normalizedTemplates = useMemo(
    () =>
      templates.map((tpl) => {
        const cat: StudioMainCategory = tpl.isCustom
          ? 'Custom'
          : normalizeStudioCategory(tpl.category);
        const sub =
          cat === 'Holidays'
            ? tpl.subcategory ?? inferHolidaySubcategory(tpl.name, tpl.id)
            : null;
        return { tpl, cat, sub };
      }),
    [templates]
  );

  // Featured Spotlight: exactly 1 featured background per main category
  const featuredBackgrounds = useMemo(() => {
    const picks: Array<{
      category: StudioMainCategory;
      tpl: EviteTemplate;
      isExplicitFeatured: boolean;
    }> = [];
    for (const cat of SPOTLIGHT_MAIN_CATEGORIES) {
      const inCat = normalizedTemplates.filter((item) => item.cat === cat);
      if (inCat.length === 0) continue;
      const explicit = inCat.find((item) => item.tpl.isFeatured === true);
      const chosen = explicit ?? inCat[0];
      picks.push({
        category: cat,
        tpl: chosen.tpl,
        isExplicitFeatured: Boolean(explicit),
      });
    }
    return picks;
  }, [normalizedTemplates]);

  const filteredBackgrounds = useMemo(() => {
    if (bgCategory === 'featured') return [];
    if (bgCategory === 'Custom') {
      return normalizedTemplates
        .filter((item) => item.cat === 'Custom' || item.tpl.isCustom)
        .map((item) => item.tpl);
    }
    return normalizedTemplates
      .filter((item) => {
        if (item.cat !== bgCategory) return false;
        if (bgCategory === 'Holidays' && bgHolidaySub !== 'All') {
          return item.sub === bgHolidaySub;
        }
        return true;
      })
      .map((item) => item.tpl);
  }, [bgCategory, bgHolidaySub, normalizedTemplates]);

  // Unified Picture Frames catalog (Supabase public.custom_frames + user uploads + 14 built-ins)
  const unifiedFrames = useMemo<UnifiedFrameItem[]>(() => {
    const customItems: UnifiedFrameItem[] = savedCustomFrames.map((cf) => {
      const cat: StudioMainCategory = cf.fromSupabase
        ? normalizeStudioCategory(cf.category || 'Custom')
        : 'Custom';
      const sub =
        cat === 'Holidays'
          ? cf.subcategory ?? inferHolidaySubcategory(cf.name, cf.id)
          : null;
      return {
        key: `custom-${cf.id}`,
        kind: 'custom',
        name: cf.name,
        category: cat,
        subcategory: sub,
        isFeatured: cf.isFeatured === true,
        fromSupabase: cf.fromSupabase,
        customFrame: cf,
      };
    });

    const builtinItems: UnifiedFrameItem[] = BUILTIN_PICTURE_FRAMES.map((def) => ({
      key: `builtin-${def.id}`,
      kind: 'builtin',
      name: def.label,
      category: def.studioCategory,
      subcategory: def.holidaySubcategory ?? null,
      isFeatured: false,
      builtinDef: def,
    }));

    return [...customItems, ...builtinItems];
  }, [savedCustomFrames]);

  // Featured Spotlight: exactly 1 featured picture frame per main category
  const featuredFrames = useMemo(() => {
    const picks: Array<{
      category: StudioMainCategory;
      item: UnifiedFrameItem;
      isExplicitFeatured: boolean;
    }> = [];
    for (const cat of SPOTLIGHT_MAIN_CATEGORIES) {
      const inCat = unifiedFrames.filter((item) => item.category === cat);
      if (inCat.length === 0) continue;
      const explicit = inCat.find((item) => item.isFeatured);
      const chosen = explicit ?? inCat[0];
      picks.push({
        category: cat,
        item: chosen,
        isExplicitFeatured: Boolean(explicit),
      });
    }
    return picks;
  }, [unifiedFrames]);

  const filteredFrames = useMemo(() => {
    if (frameCategory === 'featured') return [];
    if (frameCategory === 'Custom') {
      return unifiedFrames.filter(
        (item) =>
          item.category === 'Custom' ||
          (item.kind === 'custom' && !item.fromSupabase)
      );
    }
    return unifiedFrames.filter((item) => {
      if (item.category !== frameCategory) return false;
      if (frameCategory === 'Holidays' && frameHolidaySub !== 'All') {
        return item.subcategory === frameHolidaySub;
      }
      return true;
    });
  }, [frameCategory, frameHolidaySub, unifiedFrames]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadTemplate(file);
      e.target.value = '';
    }
  };

  const handleUploadCustomFrame = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const cleanName =
      file.name
        .replace(/\.[^.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .trim() || 'Custom Frame';

    try {
      const shouldRemoveBg = !isSvgFrameFile(file) && autoRemoveFrameBg;
      const processed = await processCustomFrameImage(file, shouldRemoveBg);
      const shape = processed.detectedShape ?? 'circle';
      onSaveCustomFrame({
        name: cleanName,
        imageUrl: processed.dataUrl,
        silhouetteMaskUrl: processed.silhouetteMaskDataUrl,
        defaultShape: shape,
        photoMaskScale: 82,
        category: 'Custom',
      });
      onSelectGalleryFrame({
        kind: 'frame',
        presetId: 'custom',
        customFrameUrl: processed.dataUrl,
        customShape: shape,
        silhouetteMaskUrl: processed.silhouetteMaskDataUrl,
        photoMaskScale: 82,
      });
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onSaveCustomFrame({
            name: cleanName,
            imageUrl: reader.result,
            defaultShape: 'circle',
            photoMaskScale: 82,
            category: 'Custom',
          });
          onSelectGalleryFrame({
            kind: 'frame',
            presetId: 'custom',
            customFrameUrl: reader.result,
            customShape: 'circle',
            photoMaskScale: 82,
          });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const renderBackgroundCard = (
    tpl: EviteTemplate,
    badgeLabel?: string,
    isSpotlightFeatured?: boolean
  ) => {
    const isSelected = design.templateId === tpl.id;
    const mediaType = detectMediaTypeFromUrl(tpl.imageUrl, tpl.mediaType);
    return (
      <div
        key={`${badgeLabel ?? 'cat'}-${tpl.id}`}
        className={`group relative flex flex-col items-start rounded-[12px] p-1.5 text-left transition-[border-color,box-shadow,background-color] duration-200 ${
          isSelected
            ? 'bg-[var(--iqc-gold-bg)] ring-2 ring-[var(--iqc-accent)]'
            : 'bg-[var(--iqc-input-bg)] ring-1 ring-[var(--iqc-border)] hover:ring-[var(--iqc-accent)]'
        }`}
      >
        <button
          type="button"
          onClick={() => onSelectTemplate(tpl.id)}
          className="flex min-h-[44px] w-full flex-col items-start rounded-[10px] text-left"
        >
          <div className="relative aspect-[5/7] w-full overflow-hidden rounded-[8px] bg-[var(--iqc-surface-stage)]">
            {mediaType === 'video' ? (
              <video
                crossOrigin="anonymous"
                src={tpl.imageUrl}
                preload="metadata"
                loop
                muted
                playsInline
                onMouseEnter={(e) => {
                  void e.currentTarget.play().catch(() => {});
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.pause();
                  e.currentTarget.currentTime = 0;
                }}
                className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
              />
            ) : (
              <img
                src={tpl.imageUrl}
                alt={tpl.name}
                crossOrigin="anonymous"
                className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
                draggable={false}
              />
            )}
            {badgeLabel && (
              <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-md bg-[#0F1C2E]/85 px-1.5 py-0.5 text-[10px] font-semibold text-[#FBF4E8] backdrop-blur-xs">
                {isSpotlightFeatured && (
                  <Star className="h-2.5 w-2.5 fill-[#E5C567] text-[#E5C567]" />
                )}
                {badgeLabel}
              </span>
            )}
            {mediaType !== 'image' && (
              <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-xs">
                <Film className="h-2.5 w-2.5 text-[#F3D89B]" />
                {mediaType === 'video' ? 'Video' : 'GIF'}
              </span>
            )}
            {isSelected && (
              <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-sm">
                <Check className="h-3 w-3 stroke-[2.75]" />
              </span>
            )}
          </div>
          <span className="mt-1.5 w-full truncate px-0.5 text-[13px] font-medium text-[var(--iqc-text)]">
            {tpl.name}
          </span>
          <span className="w-full truncate px-0.5 text-[11px] text-[var(--iqc-text-muted)]">
            {tpl.subcategory ? `${tpl.category} • ${tpl.subcategory}` : tpl.category}
          </span>
        </button>

        {tpl.isCustom && (
          <button
            type="button"
            aria-label={`Remove ${tpl.name}`}
            title="Remove uploaded background"
            onClick={() => onRemoveCustomTemplate(tpl.id)}
            className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--iqc-navy)]/85 text-[var(--iqc-cream)] transition-colors duration-150 hover:bg-[var(--iqc-oxblood)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  };

  const renderFrameCard = (
    item: UnifiedFrameItem,
    badgeLabel?: string,
    isSpotlightFeatured?: boolean
  ) => {
    const isSelected =
      item.kind === 'custom' && item.customFrame
        ? activeFrame?.presetId === 'custom' &&
          activeFrame.customFrameUrl === item.customFrame.imageUrl
        : item.builtinDef
          ? activeFrame?.presetId === item.builtinDef.id ||
            (activeFrame?.presetId === 'holiday-wreath' &&
              item.builtinDef.id === 'christmas-pine')
          : false;

    const handleClick = () => {
      if (item.kind === 'custom' && item.customFrame) {
        onSelectGalleryFrame({
          kind: 'frame',
          presetId: 'custom',
          customFrameUrl: item.customFrame.imageUrl,
          customShape: item.customFrame.defaultShape,
          silhouetteMaskUrl: item.customFrame.silhouetteMaskUrl,
          photoMaskScale: item.customFrame.photoMaskScale ?? 82,
        });
      } else if (item.builtinDef) {
        onSelectGalleryFrame({
          kind: 'frame',
          presetId: item.builtinDef.id,
        });
      }
    };

    return (
      <div
        key={`${badgeLabel ?? 'cat'}-${item.key}`}
        className={`group relative flex flex-col items-start rounded-[12px] p-1.5 text-left transition-[border-color,box-shadow,background-color] duration-200 ${
          isSelected
            ? 'bg-[var(--iqc-gold-bg)] ring-2 ring-[var(--iqc-accent)]'
            : 'bg-[var(--iqc-input-bg)] ring-1 ring-[var(--iqc-border)] hover:ring-[var(--iqc-accent)]'
        }`}
      >
        <button
          type="button"
          onClick={handleClick}
          title={item.builtinDef?.description ?? item.name}
          className="flex min-h-[44px] w-full flex-col items-start rounded-[10px] text-left"
        >
          <div
            className="relative flex aspect-[5/7] w-full items-center justify-center overflow-hidden rounded-[8px] p-3"
            style={CHECKERED_PREVIEW_STYLE}
          >
            {item.kind === 'custom' && item.customFrame ? (
              <img
                src={item.customFrame.imageUrl}
                alt={item.name}
                crossOrigin="anonymous"
                className="max-h-full max-w-full object-contain transition-transform duration-200 ease-out group-hover:scale-[1.04]"
                draggable={false}
              />
            ) : item.builtinDef ? (
              <svg
                viewBox={item.builtinDef.viewBox}
                className="max-h-full max-w-full overflow-visible transition-transform duration-200 ease-out group-hover:scale-[1.04]"
                dangerouslySetInnerHTML={{ __html: item.builtinDef.svgOverlay }}
              />
            ) : null}

            {badgeLabel && (
              <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-md bg-[#0F1C2E]/85 px-1.5 py-0.5 text-[10px] font-semibold text-[#FBF4E8] backdrop-blur-xs">
                {isSpotlightFeatured && (
                  <Star className="h-2.5 w-2.5 fill-[#E5C567] text-[#E5C567]" />
                )}
                {badgeLabel}
              </span>
            )}

            {isSelected && (
              <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-sm">
                <Check className="h-3 w-3 stroke-[2.75]" />
              </span>
            )}
          </div>
          <span className="mt-1.5 w-full truncate px-0.5 text-[13px] font-medium text-[var(--iqc-text)]">
            {item.name}
          </span>
          <span className="w-full truncate px-0.5 text-[11px] text-[var(--iqc-text-muted)]">
            {item.subcategory
              ? `${item.category} • ${item.subcategory}`
              : item.category}
          </span>
        </button>

        {item.kind === 'custom' && item.customFrame && !item.fromSupabase && (
          <button
            type="button"
            aria-label={`Remove ${item.name}`}
            title="Remove uploaded frame"
            onClick={() => onRemoveSavedCustomFrame(item.customFrame!.id)}
            className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--iqc-navy)]/85 text-[var(--iqc-cream)] transition-colors duration-150 hover:bg-[var(--iqc-oxblood)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Section Switcher: Background Templates | Picture Frames */}
      <div
        role="tablist"
        aria-label="Templates and Picture Frames gallery switcher"
        className="grid grid-cols-2 rounded-[12px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={galleryPanel === 'backgrounds'}
          onClick={() => setGalleryPanel('backgrounds')}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] px-2.5 text-[13px] font-semibold transition-[background-color,color] duration-150 ${
            galleryPanel === 'backgrounds'
              ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
              : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
          }`}
        >
          <Image className="h-4 w-4 shrink-0" />
          <span>Background Templates</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={galleryPanel === 'frames'}
          onClick={() => setGalleryPanel('frames')}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] px-2.5 text-[13px] font-semibold transition-[background-color,color] duration-150 ${
            galleryPanel === 'frames'
              ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
              : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
          }`}
        >
          <Frame className="h-4 w-4 shrink-0" />
          <span>Picture Frames ({unifiedFrames.length})</span>
        </button>
      </div>

      {galleryPanel === 'frames' ? (
        /* ── Picture Frames Panel (Category Dropdown + Featured Spotlight) ── */
        <div className="space-y-3.5">
          {/* Always-Accessible No Frame Bar + Category Dropdown */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="frame-category-filter"
                className="mb-1 block text-[13px] font-medium text-[var(--iqc-text-muted)]"
              >
                Picture frame category
              </label>
              <select
                id="frame-category-filter"
                value={frameCategory}
                onChange={(e) => {
                  const next = e.target.value as CategoryFilterValue;
                  setFrameCategory(next);
                  if (next !== 'Holidays') setFrameHolidaySub('All');
                }}
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[14px] font-medium text-[var(--iqc-text)] transition-[border-color] duration-200 hover:border-[var(--iqc-accent)]"
              >
                <option value="featured">★ Featured Spotlight</option>
                <option value="Holidays">Holidays ▾</option>
                {STUDIO_MAIN_CATEGORIES.filter((c) => c !== 'Holidays').map(
                  (cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  )
                )}
              </select>
            </div>

            <button
              type="button"
              onClick={() => onSelectGalleryFrame({ kind: 'none' })}
              aria-pressed={!activeFrame}
              className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[10px] border px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                !activeFrame
                  ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
                  : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
              }`}
            >
              <Ban className="h-4 w-4" />
              No Frame
            </button>
          </div>

          {/* Conditional Holiday Sub-Category Selector for Picture Frames */}
          {frameCategory === 'Holidays' && (
            <div>
              <label
                htmlFor="frame-holiday-subcategory"
                className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
              >
                Holiday sub-category
              </label>
              <select
                id="frame-holiday-subcategory"
                value={frameHolidaySub}
                onChange={(e) =>
                  setFrameHolidaySub(e.target.value as 'All' | HolidaySubcategory)
                }
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[13px] font-medium text-[var(--iqc-text)] transition-[border-color] hover:border-[var(--iqc-accent)]"
              >
                <option value="All">All Holidays</option>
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

          {/* Custom Frame Upload Interface when Custom category is selected */}
          {frameCategory === 'Custom' && (
            <div className="space-y-2 rounded-[12px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] p-3">
              <button
                type="button"
                onClick={() => customFrameInputRef.current?.click()}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-3.5 py-2 text-[13px] font-semibold text-[var(--iqc-on-accent)] transition-[background-color] hover:bg-[var(--iqc-accent-hover)]"
              >
                <Upload className="h-4 w-4" />
                + Upload Your Own Custom Frame
              </button>
              <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--iqc-text)]">
                <input
                  type="checkbox"
                  checked={autoRemoveFrameBg}
                  onChange={(e) => setAutoRemoveFrameBg(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                />
                <span>
                  Auto-remove solid background (make white/corner color transparent)
                </span>
              </label>
            </div>
          )}

          <input
            ref={customFrameInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={(e) => void handleUploadCustomFrame(e)}
            className="sr-only"
            aria-label="Upload your own custom picture frame"
          />

          {/* Frame Display Grid: Featured Spotlight (1 per category) OR Selected Category */}
          {frameCategory === 'featured' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[12px] text-[var(--iqc-text-muted)]">
                <span>Featured spotlight — 1 frame per category</span>
                <span>Select a category above to browse all</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {featuredFrames.map(({ category, item, isExplicitFeatured }) =>
                  renderFrameCard(item, category, isExplicitFeatured)
                )}
              </div>
            </div>
          ) : filteredFrames.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/50 px-4 py-6 text-center text-[13px] text-[var(--iqc-text-muted)]">
              No picture frames in{' '}
              {frameCategory === 'Holidays' && frameHolidaySub !== 'All'
                ? frameHolidaySub
                : frameCategory}{' '}
              yet. Choose another category or switch to Custom to upload your own.
            </div>
          ) : (
            <div className="grid max-h-[380px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
              {filteredFrames.map((item) => renderFrameCard(item))}
            </div>
          )}
        </div>
      ) : (
        /* ── Background Templates Panel (Category Dropdown + Featured Spotlight) ── */
        <div className="space-y-3.5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="template-category-filter"
                className="mb-1 block text-[13px] font-medium text-[var(--iqc-text-muted)]"
              >
                Template category
              </label>
              <select
                id="template-category-filter"
                value={bgCategory}
                onChange={(e) => {
                  const next = e.target.value as CategoryFilterValue;
                  setBgCategory(next);
                  if (next !== 'Holidays') setBgHolidaySub('All');
                }}
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[14px] font-medium text-[var(--iqc-text)] transition-[border-color] duration-200 hover:border-[var(--iqc-accent)]"
              >
                <option value="featured">★ Featured Spotlight</option>
                <option value="Holidays">Holidays ▾</option>
                {STUDIO_MAIN_CATEGORIES.filter((c) => c !== 'Holidays').map(
                  (cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="sm:self-end">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3.5 py-2 text-[13px] font-medium text-[var(--iqc-text)] transition-[border-color,background-color] duration-200 hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-surface-elevated)] sm:w-auto"
              >
                <ImagePlus className="h-4 w-4 text-[var(--iqc-accent-text)]" />
                Upload My Own Background
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/mp4,video/webm"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Upload my own background image or video"
              />
            </div>
          </div>

          {/* Conditional Holiday Sub-Category Selector for Background Templates */}
          {bgCategory === 'Holidays' && (
            <div>
              <label
                htmlFor="template-holiday-subcategory"
                className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
              >
                Holiday sub-category
              </label>
              <select
                id="template-holiday-subcategory"
                value={bgHolidaySub}
                onChange={(e) =>
                  setBgHolidaySub(e.target.value as 'All' | HolidaySubcategory)
                }
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[13px] font-medium text-[var(--iqc-text)] transition-[border-color] hover:border-[var(--iqc-accent)]"
              >
                <option value="All">All Holidays</option>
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

          {/* Background Display Grid: Featured Spotlight (1 per category) OR Selected Category */}
          {bgCategory === 'featured' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[12px] text-[var(--iqc-text-muted)]">
                <span>Featured spotlight — 1 design per category</span>
                <span>Pick a category above to browse all</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {featuredBackgrounds.map(
                  ({ category, tpl, isExplicitFeatured }) =>
                    renderBackgroundCard(tpl, category, isExplicitFeatured)
                )}
              </div>
            </div>
          ) : filteredBackgrounds.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/50 px-4 py-6 text-center text-[13px] text-[var(--iqc-text-muted)]">
              No background templates in{' '}
              {bgCategory === 'Holidays' && bgHolidaySub !== 'All'
                ? bgHolidaySub
                : bgCategory}{' '}
              yet. Upload your own background or pick another category.
            </div>
          ) : (
            <div className="grid max-h-[380px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
              {filteredBackgrounds.map((tpl) => renderBackgroundCard(tpl))}
            </div>
          )}
        </div>
      )}

      {/* Collapsible Customer AI Background Generator (capped at 2 free per session) */}
      <div className="border-t border-[var(--iqc-divider)] pt-4">
        <button
          type="button"
          aria-expanded={showAiGenerator}
          onClick={() => setShowAiGenerator((prev) => !prev)}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3.5 py-2 text-[13px] font-semibold text-[var(--iqc-text)] transition-colors duration-150 hover:border-[var(--iqc-accent)]"
        >
          <span className="inline-flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--iqc-accent-text)]" />
            Generate Custom AI Background
          </span>
          <ChevronDown
            className={`h-4 w-4 text-[var(--iqc-accent-text)] transition-transform duration-150 ${
              showAiGenerator ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showAiGenerator && (
          <div className="mt-3">
            <AiBackgroundGenerator
              mode="customer"
              aspectRatio={design.styleConfig.aspectRatio}
              onGenerated={onApplyGeneratedBackground}
            />
          </div>
        )}
      </div>

      {/* Canvas Controls: Aspect Ratio, Background Dimmer & Zoom/Pan */}
      <div className="space-y-4 border-t border-[var(--iqc-divider)] pt-4">
        <div>
          <span className="mb-1.5 block text-[14px] font-medium text-[var(--iqc-text)]">
            Canvas aspect ratio
          </span>
          <div
            role="radiogroup"
            aria-label="Canvas aspect ratio"
            className="grid grid-cols-2 gap-2"
          >
            {(
              [
                {
                  id: '5:7',
                  label: '5:7 Invite',
                  sub: 'Classic card',
                  icon: RectangleVertical,
                },
                {
                  id: '9:16',
                  label: '9:16 Story',
                  sub: 'Text / Social',
                  icon: Smartphone,
                },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = design.styleConfig.aspectRatio === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onUpdateStyle('aspectRatio', opt.id as AspectRatioMode)}
                  className={`flex min-h-[48px] items-center gap-2.5 rounded-[10px] border px-3 py-2 text-left transition-[background-color,border-color] duration-150 ${
                    active
                      ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-text)]'
                      : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                  }`}
                >
                  <Icon
                    className={`h-4.5 w-4.5 shrink-0 ${
                      active ? 'text-[var(--iqc-accent-text)]' : 'text-[var(--iqc-text-muted)]'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold leading-tight text-[var(--iqc-text)]">
                      {opt.label}
                    </div>
                    <div className="text-[12px] text-[var(--iqc-text-muted)]">{opt.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="bg-dimmer-slider"
              className="text-[14px] font-medium text-[var(--iqc-text)]"
            >
              Background dimmer / overlay
            </label>
            <span className="tabular-nums text-[13px] font-medium text-[var(--iqc-accent-text)]">
              {design.styleConfig.bgDimmer}%
            </span>
          </div>
          <input
            id="bg-dimmer-slider"
            type="range"
            min={0}
            max={50}
            step={1}
            value={design.styleConfig.bgDimmer}
            onChange={(e) =>
              onUpdateStyle('bgDimmer', Number(e.target.value), { coalesce: true })
            }
            className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
          />
          <p className="mt-1 text-[12px] text-[var(--iqc-text-muted)]">
            Softly darkens busy photos or videos so light invitation typography stands out.
          </p>
        </div>

        {/* Background Zoom & Pan Controls */}
        <div className="space-y-2.5 border-t border-[var(--iqc-divider)] pt-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14px] font-medium text-[var(--iqc-text)]">
              Background zoom &amp; pan
            </span>
            {(design.styleConfig.bgZoom !== 100 ||
              design.styleConfig.bgPanX !== 0 ||
              design.styleConfig.bgPanY !== 0) && (
              <button
                type="button"
                onClick={() => {
                  onUpdateStyle('bgZoom', 100);
                  onUpdateStyle('bgPanX', 0);
                  onUpdateStyle('bgPanY', 0);
                }}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] px-2.5 text-[12px] font-medium text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="bg-zoom-slider"
                className="text-[13px] font-medium text-[var(--iqc-text-muted)]"
              >
                Zoom
              </label>
              <span className="tabular-nums text-[12px] font-medium text-[var(--iqc-accent-text)]">
                {design.styleConfig.bgZoom}%
              </span>
            </div>
            <input
              id="bg-zoom-slider"
              type="range"
              min={100}
              max={200}
              step={2}
              value={design.styleConfig.bgZoom}
              onChange={(e) =>
                onUpdateStyle('bgZoom', Number(e.target.value), { coalesce: true })
              }
              className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label
                  htmlFor="bg-pan-x-slider"
                  className="text-[13px] font-medium text-[var(--iqc-text-muted)]"
                >
                  Pan X
                </label>
                <span className="tabular-nums text-[12px] font-medium text-[var(--iqc-accent-text)]">
                  {design.styleConfig.bgPanX > 0
                    ? `+${design.styleConfig.bgPanX}%`
                    : `${design.styleConfig.bgPanX}%`}
                </span>
              </div>
              <input
                id="bg-pan-x-slider"
                type="range"
                min={-50}
                max={50}
                step={1}
                value={design.styleConfig.bgPanX}
                onChange={(e) =>
                  onUpdateStyle('bgPanX', Number(e.target.value), { coalesce: true })
                }
                className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label
                  htmlFor="bg-pan-y-slider"
                  className="text-[13px] font-medium text-[var(--iqc-text-muted)]"
                >
                  Pan Y
                </label>
                <span className="tabular-nums text-[12px] font-medium text-[var(--iqc-accent-text)]">
                  {design.styleConfig.bgPanY > 0
                    ? `+${design.styleConfig.bgPanY}%`
                    : `${design.styleConfig.bgPanY}%`}
                </span>
              </div>
              <input
                id="bg-pan-y-slider"
                type="range"
                min={-50}
                max={50}
                step={1}
                value={design.styleConfig.bgPanY}
                onChange={(e) =>
                  onUpdateStyle('bgPanY', Number(e.target.value), { coalesce: true })
                }
                className="h-2 w-full cursor-pointer accent-[var(--iqc-accent)]"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
