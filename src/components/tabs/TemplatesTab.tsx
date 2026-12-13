import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  Film,
  FolderInput,
  Frame,
  GripVertical,
  Image,
  ImagePlus,
  Loader2,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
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
import { TouchSlider } from '../TouchSlider';
import { AiBackgroundGenerator } from '../AiBackgroundGenerator';
import {
  TEMPLATE_DRAG_MIME,
  TemplateCategoryDropBar,
  type DraggedTemplatePayload,
} from '../templates/TemplateCategoryDropBar';
import { SavedTemplateDeleteModal } from '../templates/SavedTemplateDeleteModal';
import {
  TEMPLATE_DROP_CATEGORIES,
  type SavedLocalTemplate,
  type SaveTemplateInput,
} from '../../utils/savedTemplatesStorage';

const LazyTemplateCategoryMoveModal = lazy(() =>
  import('../admin/TemplateManageModals').then((m) => ({
    default: m.TemplateCategoryMoveModal,
  }))
);
const LazyTemplateDeleteConfirmModal = lazy(() =>
  import('../admin/TemplateManageModals').then((m) => ({
    default: m.TemplateDeleteConfirmModal,
  }))
);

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
  isAdminSignedIn?: boolean;
  isAdminSandboxActive?: boolean;
  onSelectTemplate: (templateId: string) => void;
  onUploadTemplate: (file: File) => void;
  onApplyGeneratedBackground: (imageUrl: string, suggestedName: string) => void;
  onRemoveCustomTemplate: (templateId: string) => void;
  onSaveLocalTemplateToCategory?: (
    input: SaveTemplateInput,
    category: StudioMainCategory,
    subcategory?: HolidaySubcategory | null
  ) => Promise<{ ok: boolean; item?: SavedLocalTemplate; error?: string }>;
  onMoveLocalTemplateCategory?: (
    id: string,
    newCategory: StudioMainCategory,
    newSubcategory?: HolidaySubcategory | null
  ) => Promise<{ ok: boolean; item?: SavedLocalTemplate; error?: string }>;
  onDeleteLocalTemplate?: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onAdminQuickPublishTemplate?: (input: {
    name: string;
    imageUrl: string;
    category: StudioMainCategory;
    subcategory?: HolidaySubcategory | null;
    aspectRatio: StudioStyleConfig['aspectRatio'];
    draftId?: string;
  }) => Promise<EviteTemplate>;
  onAdminMoveTemplate?: (
    template: EviteTemplate,
    nextCategory: StudioMainCategory,
    nextSubcategory: HolidaySubcategory | null
  ) => Promise<void>;
  onAdminDeleteTemplate?: (template: EviteTemplate) => Promise<void>;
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
  isAdminSignedIn = false,
  isAdminSandboxActive = false,
  onSelectTemplate,
  onUploadTemplate,
  onApplyGeneratedBackground,
  onRemoveCustomTemplate,
  onSaveLocalTemplateToCategory,
  onMoveLocalTemplateCategory,
  onDeleteLocalTemplate,
  onAdminQuickPublishTemplate,
  onAdminMoveTemplate,
  onAdminDeleteTemplate,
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
  const [landscapeTemplateIds, setLandscapeTemplateIds] = useState<
    Record<string, boolean>
  >({});
  const [movingTemplate, setMovingTemplate] = useState<EviteTemplate | null>(null);
  const [deletingTemplate, setDeletingTemplate] = useState<EviteTemplate | null>(null);
  const [deletingSavedTemplate, setDeletingSavedTemplate] =
    useState<EviteTemplate | null>(null);
  const [adminToast, setAdminToast] = useState<string | null>(null);
  const [activeDragTemplate, setActiveDragTemplate] =
    useState<DraggedTemplatePayload | null>(null);
  const [pendingHolidayDrop, setPendingHolidayDrop] =
    useState<DraggedTemplatePayload | null>(null);
  const [adminDropPublishMode, setAdminDropPublishMode] = useState(false);
  const [isPublishingDrop, setIsPublishingDrop] = useState(false);
  const [draftNameInput, setDraftNameInput] = useState('');
  const [mobileSaveCat, setMobileSaveCat] = useState<StudioMainCategory>('Birthdays');
  const [mobileSaveHoliday, setMobileSaveHoliday] =
    useState<HolidaySubcategory>('Christmas');

  const latestUploadedDraft = useMemo(
    () => templates.find((t) => t.isCustom && !t.isLocalSaved) ?? null,
    [templates]
  );

  useEffect(() => {
    if (latestUploadedDraft) {
      setDraftNameInput(latestUploadedDraft.name);
    }
  }, [latestUploadedDraft?.id]);

  const showAdminToast = (msg: string) => {
    setAdminToast(msg);
    window.setTimeout(() => {
      setAdminToast((curr) => (curr === msg ? null : curr));
    }, 4000);
  };

  const markTemplateOrientation = (id: string, width: number, height: number) => {
    if (width <= 0 || height <= 0) return;
    const isLandscape = width > height;
    setLandscapeTemplateIds((prev) =>
      prev[id] === isLandscape ? prev : { ...prev, [id]: isLandscape }
    );
  };
  const [autoRemoveFrameBg, setAutoRemoveFrameBg] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const customFrameInputRef = useRef<HTMLInputElement>(null);

  const photoFrames = design.styleConfig.photoFrames ?? [];
  const activeFrame =
    photoFrames.find((f) => f.uid === selectedFrameUid) ??
    photoFrames[photoFrames.length - 1] ??
    null;

  // Normalize all background templates into unified categories + holiday sub-categories
  // Locally saved custom templates (isLocalSaved) keep their saved category & holiday subcategory!
  const normalizedTemplates = useMemo(
    () =>
      templates.map((tpl) => {
        const cat: StudioMainCategory =
          tpl.isCustom && !tpl.isLocalSaved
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

  // Live badge counts for locally saved custom templates per category pill
  const savedTemplateCategoryCounts = useMemo<Record<string, number>>(() => {
    const counts: Record<string, number> = {};
    for (const cat of TEMPLATE_DROP_CATEGORIES) {
      counts[cat] = 0;
    }
    for (const item of normalizedTemplates) {
      if (item.tpl.isLocalSaved) {
        counts[item.cat] = (counts[item.cat] ?? 0) + 1;
      }
    }
    return counts;
  }, [normalizedTemplates]);

  const executeTemplateCategoryDrop = async (
    payload: DraggedTemplatePayload,
    targetCat: StudioMainCategory,
    holidaySub?: HolidaySubcategory | null
  ) => {
    const effectiveSub =
      targetCat === 'Holidays' ? (holidaySub ?? 'Christmas') : null;
    const catDisplay = effectiveSub ? `${targetCat} › ${effectiveSub}` : targetCat;

    // Admin-only: Publish directly to Supabase Live Studio when Publish Live toggle is ON
    if (isAdminSignedIn && adminDropPublishMode && onAdminQuickPublishTemplate) {
      setIsPublishingDrop(true);
      try {
        await onAdminQuickPublishTemplate({
          name: payload.name,
          imageUrl: payload.imageUrl,
          category: targetCat,
          subcategory: effectiveSub,
          aspectRatio: payload.aspectRatio,
          draftId: payload.source === 'draft' ? payload.id : undefined,
        });
        showAdminToast(`Published "${payload.name}" live to ${catDisplay}`);
      } catch (err) {
        showAdminToast(
          err instanceof Error ? err.message : 'Could not publish template live.'
        );
      } finally {
        setIsPublishingDrop(false);
      }
      return;
    }

    if (payload.source === 'saved' && payload.id && onMoveLocalTemplateCategory) {
      const res = await onMoveLocalTemplateCategory(
        payload.id,
        targetCat,
        effectiveSub
      );
      if (res.ok) {
        showAdminToast(`Moved "${payload.name}" to ${catDisplay}`);
      } else if (res.error) {
        showAdminToast(res.error);
      }
      return;
    }

    if (onSaveLocalTemplateToCategory) {
      const res = await onSaveLocalTemplateToCategory(
        {
          id: payload.id,
          name: payload.name,
          aspectRatio: payload.aspectRatio,
          mediaDataUrl: payload.imageUrl,
          mediaType: payload.mediaType,
        },
        targetCat,
        effectiveSub
      );
      if (res.ok) {
        showAdminToast(`Saved "${payload.name}" to ${catDisplay}`);
      } else if (res.error) {
        showAdminToast(res.error);
      }
    }
  };

  const handleDropTemplateToCategory = (
    targetCat: StudioMainCategory,
    dropped: DraggedTemplatePayload | null
  ) => {
    const payload = dropped ?? activeDragTemplate;
    setActiveDragTemplate(null);
    if (!payload) return;

    if (targetCat === 'Holidays') {
      if (bgCategory === 'Holidays' && bgHolidaySub !== 'All') {
        void executeTemplateCategoryDrop(payload, 'Holidays', bgHolidaySub);
      } else {
        setPendingHolidayDrop(payload);
      }
      return;
    }

    setPendingHolidayDrop(null);
    void executeTemplateCategoryDrop(payload, targetCat, null);
  };

  const handleDropTemplateToDelete = (dropped: DraggedTemplatePayload | null) => {
    const payload = dropped ?? activeDragTemplate;
    setActiveDragTemplate(null);
    if (!payload?.id) return;
    const match = templates.find((t) => t.id === payload.id && t.isLocalSaved);
    if (match) {
      setDeletingSavedTemplate(match);
    }
  };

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
    const isLocalSaved = tpl.isLocalSaved === true;
    const cardCategory = normalizeStudioCategory(tpl.category);

    return (
      <div
        key={`${badgeLabel ?? 'cat'}-${tpl.id}`}
        draggable={isLocalSaved}
        data-saved-template-card={isLocalSaved ? tpl.id : undefined}
        onDragStart={(e) => {
          if (!isLocalSaved) return;
          const payload: DraggedTemplatePayload = {
            source: 'saved',
            id: tpl.id,
            name: tpl.name,
            imageUrl: tpl.imageUrl,
            mediaType,
            aspectRatio: tpl.aspectRatio ?? '5:7',
            currentCategory: cardCategory,
          };
          setActiveDragTemplate(payload);
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData(TEMPLATE_DRAG_MIME, JSON.stringify(payload));
          e.dataTransfer.setData('text/plain', JSON.stringify(payload));
        }}
        onDragEnd={() => setActiveDragTemplate(null)}
        className={`group relative flex flex-col items-start rounded-[12px] p-1.5 text-left transition-[border-color,box-shadow,background-color] duration-200 ${
          isLocalSaved ? 'cursor-grab active:cursor-grabbing' : ''
        } ${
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
                onLoadedMetadata={(e) => {
                  markTemplateOrientation(
                    tpl.id,
                    e.currentTarget.videoWidth,
                    e.currentTarget.videoHeight
                  );
                }}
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
                onLoad={(e) => {
                  markTemplateOrientation(
                    tpl.id,
                    e.currentTarget.naturalWidth,
                    e.currentTarget.naturalHeight
                  );
                }}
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
            <div className="pointer-events-none absolute bottom-1.5 left-1.5 flex flex-wrap items-center gap-1">
              {isLocalSaved && (
                <span className="inline-flex items-center gap-1 rounded bg-[#0F1C2E]/85 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-[#F3D89B] backdrop-blur-xs">
                  <Bookmark className="h-2.5 w-2.5" />
                  Saved
                </span>
              )}
              {mediaType !== 'image' && (
                <span className="inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-xs">
                  <Film className="h-2.5 w-2.5 text-[#F3D89B]" />
                  {mediaType === 'video' ? 'Video' : 'GIF'}
                </span>
              )}
              {landscapeTemplateIds[tpl.id] && (
                <span className="inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-[#F3D89B] backdrop-blur-xs">
                  <RectangleHorizontal className="h-2.5 w-2.5" />
                  Landscape
                </span>
              )}
            </div>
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

        {isLocalSaved ? (
          <button
            type="button"
            data-delete-saved-template={tpl.id}
            aria-label={`Delete saved background ${tpl.name}`}
            title="Delete saved background"
            onClick={(e) => {
              e.stopPropagation();
              setDeletingSavedTemplate(tpl);
            }}
            className="absolute left-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-red-400/50 bg-[#0F1C2E]/90 text-red-300 shadow-sm backdrop-blur-xs transition-colors hover:bg-red-600 hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        ) : tpl.isCustom ? (
          <button
            type="button"
            aria-label={`Remove ${tpl.name}`}
            title="Remove uploaded background"
            onClick={() => onRemoveCustomTemplate(tpl.id)}
            className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--iqc-navy)]/85 text-[var(--iqc-cream)] transition-colors duration-150 hover:bg-[var(--iqc-oxblood)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}

        {/* Admin-Only Quick Move & Delete Controls (strictly hidden for public visitors and built-in starters) */}
        {isAdminSignedIn && tpl.fromSupabase && !tpl.isCustom && (
          <div className="absolute right-2 top-2 z-10 flex items-center gap-1 opacity-95 transition-opacity sm:opacity-85 sm:group-hover:opacity-100">
            {onAdminMoveTemplate && (
              <button
                type="button"
                data-admin-move-template={tpl.id}
                aria-label={`Move ${tpl.name} category`}
                title="Move template category"
                onClick={(e) => {
                  e.stopPropagation();
                  setMovingTemplate(tpl);
                }}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#F3D89B]/45 bg-[#0F1C2E]/90 text-[#F3D89B] shadow-sm backdrop-blur-xs transition-colors hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]"
              >
                <FolderInput className="h-3.5 w-3.5" />
              </button>
            )}
            {onAdminDeleteTemplate && (
              <button
                type="button"
                data-admin-delete-template={tpl.id}
                aria-label={`Delete ${tpl.name}`}
                title="Delete template permanently"
                onClick={(e) => {
                  e.stopPropagation();
                  setDeletingTemplate(tpl);
                }}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-red-400/50 bg-[#0F1C2E]/90 text-red-300 shadow-sm backdrop-blur-xs transition-colors hover:bg-red-600 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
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
      {adminToast && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-[12px] border border-[var(--iqc-teal-border)] bg-[var(--iqc-teal-bg)] px-3.5 py-2.5 text-[12.5px] font-medium text-[var(--iqc-teal-text)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="truncate">{adminToast}</span>
        </div>
      )}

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

          {/* Quick Category Drop Bar (synced with dropdown + drag-and-drop save/move/delete) */}
          <TemplateCategoryDropBar
            selectedCategory={bgCategory}
            isDraggingTemplate={Boolean(activeDragTemplate)}
            isDraggingSavedTemplate={activeDragTemplate?.source === 'saved'}
            categoryCounts={savedTemplateCategoryCounts}
            isAdminSignedIn={isAdminSignedIn}
            adminPublishMode={adminDropPublishMode}
            onToggleAdminPublishMode={setAdminDropPublishMode}
            pendingHolidayDropPayload={pendingHolidayDrop}
            onConfirmHolidaySubcategory={(sub) => {
              if (!pendingHolidayDrop) return;
              const p = pendingHolidayDrop;
              setPendingHolidayDrop(null);
              void executeTemplateCategoryDrop(p, 'Holidays', sub);
            }}
            onCancelHolidaySubcategory={() => setPendingHolidayDrop(null)}
            onSelectCategory={(cat) => {
              setBgCategory(cat);
              if (cat !== 'Holidays') setBgHolidaySub('All');
            }}
            onDropToCategory={handleDropTemplateToCategory}
            onDropToDelete={handleDropTemplateToDelete}
          />

          {/* Draggable "My Uploaded Background" Tray (shown whenever a new upload or AI bg is ready to file) */}
          {latestUploadedDraft && (
            <div
              draggable
              data-uploaded-template-tray="true"
              onDragStart={(e) => {
                const payload: DraggedTemplatePayload = {
                  source: 'draft',
                  id: latestUploadedDraft.id,
                  name: draftNameInput.trim() || latestUploadedDraft.name,
                  imageUrl: latestUploadedDraft.imageUrl,
                  mediaType: detectMediaTypeFromUrl(
                    latestUploadedDraft.imageUrl,
                    latestUploadedDraft.mediaType
                  ),
                  aspectRatio:
                    latestUploadedDraft.aspectRatio ??
                    design.styleConfig.aspectRatio,
                };
                setActiveDragTemplate(payload);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData(TEMPLATE_DRAG_MIME, JSON.stringify(payload));
                e.dataTransfer.setData('text/plain', JSON.stringify(payload));
              }}
              onDragEnd={() => setActiveDragTemplate(null)}
              className="cursor-grab space-y-2.5 rounded-[14px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)]/35 p-3 transition-colors active:cursor-grabbing hover:border-[var(--iqc-accent)]"
            >
              <div className="flex items-center gap-2.5">
                <span
                  title="Drag onto a category pill above to save"
                  className="flex h-8 w-5 shrink-0 items-center justify-center text-[var(--iqc-accent-text)]"
                >
                  <GripVertical className="h-4 w-4" />
                </span>
                <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-[8px] border border-[var(--iqc-border)] bg-black/20">
                  {detectMediaTypeFromUrl(
                    latestUploadedDraft.imageUrl,
                    latestUploadedDraft.mediaType
                  ) === 'video' ? (
                    <video
                      src={latestUploadedDraft.imageUrl}
                      muted
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src={latestUploadedDraft.imageUrl}
                      alt={latestUploadedDraft.name}
                      draggable={false}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--iqc-accent-text)]">
                      My Uploaded Background
                    </span>
                    <span className="rounded bg-[var(--iqc-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--iqc-text-muted)]">
                      {latestUploadedDraft.aspectRatio ??
                        design.styleConfig.aspectRatio}
                    </span>
                  </div>
                  <input
                    type="text"
                    aria-label="Uploaded background name"
                    value={draftNameInput}
                    onChange={(e) => setDraftNameInput(e.target.value)}
                    onMouseDown={(e) => e.stopPropagation()}
                    className="min-h-[34px] w-full rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[12.5px] font-medium text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none"
                  />
                  <p className="text-[11px] text-[var(--iqc-text-muted)]">
                    Drag onto a category pill above to save, or pick below
                  </p>
                </div>
              </div>

              {/* Mobile / Touch Tap-to-Save Fallback */}
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  aria-label="Save uploaded background to category"
                  data-mobile-save-template-cat="true"
                  value={mobileSaveCat}
                  onChange={(e) =>
                    setMobileSaveCat(e.target.value as StudioMainCategory)
                  }
                  className="min-h-[38px] flex-1 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[12px] font-medium text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none"
                >
                  {TEMPLATE_DROP_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      Save to: {cat}
                    </option>
                  ))}
                </select>
                {mobileSaveCat === 'Holidays' && (
                  <select
                    aria-label="Holiday sub-category for saved background"
                    value={mobileSaveHoliday}
                    onChange={(e) =>
                      setMobileSaveHoliday(e.target.value as HolidaySubcategory)
                    }
                    className="min-h-[38px] rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2 text-[12px] font-medium text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none"
                  >
                    {[...MAJOR_HOLIDAY_SUBCATEGORIES, ...MINOR_HOLIDAY_SUBCATEGORIES].map(
                      (sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      )
                    )}
                  </select>
                )}
                <button
                  type="button"
                  data-mobile-save-template-btn="true"
                  disabled={isPublishingDrop}
                  onClick={() => {
                    const payload: DraggedTemplatePayload = {
                      source: 'draft',
                      id: latestUploadedDraft.id,
                      name: draftNameInput.trim() || latestUploadedDraft.name,
                      imageUrl: latestUploadedDraft.imageUrl,
                      mediaType: detectMediaTypeFromUrl(
                        latestUploadedDraft.imageUrl,
                        latestUploadedDraft.mediaType
                      ),
                      aspectRatio:
                        latestUploadedDraft.aspectRatio ??
                        design.styleConfig.aspectRatio,
                    };
                    void executeTemplateCategoryDrop(
                      payload,
                      mobileSaveCat,
                      mobileSaveCat === 'Holidays' ? mobileSaveHoliday : null
                    );
                  }}
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-[8px] bg-[var(--iqc-accent)] px-3 text-[12px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-60"
                >
                  {isPublishingDrop ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Bookmark className="h-3.5 w-3.5" />
                  )}
                  {isAdminSignedIn && adminDropPublishMode ? 'Publish' : 'Save'}
                </button>
              </div>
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
              unlimited={isAdminSandboxActive}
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
            className="grid grid-cols-1 gap-2 sm:grid-cols-3"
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
                  id: '7:5',
                  label: '7:5 Landscape',
                  sub: 'Postcard / Wide',
                  icon: RectangleHorizontal,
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
                  className={`flex min-h-[48px] items-center gap-2 rounded-[10px] border px-2.5 py-2 text-left transition-[background-color,border-color] duration-150 ${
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
                    <div className="truncate text-[12.5px] font-semibold leading-tight text-[var(--iqc-text)]">
                      {opt.label}
                    </div>
                    <div className="truncate text-[11px] text-[var(--iqc-text-muted)]">
                      {opt.sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <TouchSlider
            id="bg-dimmer-slider"
            label="Background dimmer / overlay"
            value={design.styleConfig.bgDimmer}
            min={0}
            max={50}
            step={1}
            buttonStep={5}
            valueLabel={`${design.styleConfig.bgDimmer}%`}
            onChange={(v, opts) => onUpdateStyle('bgDimmer', v, opts)}
          />
          <p className="mt-1 text-[12px] text-[var(--iqc-text-muted)]">
            Softly darkens busy photos or videos so light invitation typography stands out.
          </p>
        </div>

        {/* Background Zoom & Pan Controls */}
        <div className="space-y-3 border-t border-[var(--iqc-divider)] pt-3.5">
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
                className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] px-2.5 text-[12px] font-medium text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)] active:scale-95"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>

          <TouchSlider
            id="bg-zoom-slider"
            label="Zoom"
            value={design.styleConfig.bgZoom}
            min={100}
            max={200}
            step={2}
            buttonStep={10}
            valueLabel={`${design.styleConfig.bgZoom}%`}
            onChange={(v, opts) => onUpdateStyle('bgZoom', v, opts)}
          />

          <TouchSlider
            id="bg-pan-x-slider"
            label="Pan X"
            value={design.styleConfig.bgPanX}
            min={-50}
            max={50}
            step={1}
            buttonStep={5}
            valueLabel={
              design.styleConfig.bgPanX > 0
                ? `+${design.styleConfig.bgPanX}%`
                : `${design.styleConfig.bgPanX}%`
            }
            onChange={(v, opts) => onUpdateStyle('bgPanX', v, opts)}
          />

          <TouchSlider
            id="bg-pan-y-slider"
            label="Pan Y"
            value={design.styleConfig.bgPanY}
            min={-50}
            max={50}
            step={1}
            buttonStep={5}
            valueLabel={
              design.styleConfig.bgPanY > 0
                ? `+${design.styleConfig.bgPanY}%`
                : `${design.styleConfig.bgPanY}%`
            }
            onChange={(v, opts) => onUpdateStyle('bgPanY', v, opts)}
          />
        </div>
      </div>

      {/* Admin-Only Quick Move & Delete Modals (lazy-loaded only when triggered by an Admin) */}
      {isAdminSignedIn && onAdminMoveTemplate && movingTemplate && (
        <Suspense fallback={null}>
          <LazyTemplateCategoryMoveModal
            template={movingTemplate}
            onClose={() => setMovingTemplate(null)}
            onConfirmMove={async (tpl, nextCat, nextSub) => {
              await onAdminMoveTemplate(tpl, nextCat, nextSub);
              showAdminToast(
                nextSub
                  ? `Moved "${tpl.name}" to ${nextCat} › ${nextSub}`
                  : `Moved "${tpl.name}" to ${nextCat}`
              );
            }}
          />
        </Suspense>
      )}
      {isAdminSignedIn && onAdminDeleteTemplate && deletingTemplate && (
        <Suspense fallback={null}>
          <LazyTemplateDeleteConfirmModal
            template={deletingTemplate}
            onClose={() => setDeletingTemplate(null)}
            onConfirmDelete={async (tpl) => {
              await onAdminDeleteTemplate(tpl);
              showAdminToast(`Deleted "${tpl.name}" permanently`);
            }}
          />
        </Suspense>
      )}
      {/* Confirmed Delete Modal for Locally Saved Custom Background Templates */}
      <SavedTemplateDeleteModal
        template={deletingSavedTemplate}
        onClose={() => setDeletingSavedTemplate(null)}
        onConfirmDelete={(tpl) => {
          setDeletingSavedTemplate(null);
          if (onDeleteLocalTemplate) {
            void onDeleteLocalTemplate(tpl.id).then((res) => {
              if (res.ok) {
                showAdminToast(`Deleted "${tpl.name}" from ${tpl.category}`);
              } else if (res.error) {
                showAdminToast(res.error);
              }
            });
          }
        }}
      />
    </div>
  );
}
