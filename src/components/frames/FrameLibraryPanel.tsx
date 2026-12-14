import { useMemo, useRef, useState } from 'react';
import {
  Ban,
  Bookmark,
  Check,
  FolderInput,
  Globe,
  GripVertical,
  Loader2,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  CustomFramePhotoShape,
  HolidaySubcategory,
  PictureFramePresetId,
  PlacedPhotoFrame,
  SavedCustomFrame,
  StudioMainCategory,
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
import {
  isSvgFrameFile,
  processCustomFrameImage,
} from '../../utils/frameTransparency';
import {
  FRAME_DROP_CATEGORIES,
  type SaveLocalFrameInput,
} from '../../utils/savedFramesStorage';
import type { DownloadAccessState } from '../../utils/downloadGate';
import { InfoTooltip } from '../shared/InfoTooltip';
import {
  FRAME_DRAG_MIME,
  FrameCategoryDropBar,
  FrameDeleteConfirmModal,
  type DraggedFramePayload,
} from './FrameCategoryDropBar';
import { AiFrameAgentPanel } from './AiFrameAgentPanel';

type CategoryFilterValue = 'featured' | StudioMainCategory;

interface UnifiedFrameItem {
  key: string;
  kind: 'custom' | 'builtin';
  name: string;
  category: StudioMainCategory;
  subcategory: HolidaySubcategory | null;
  isFeatured: boolean;
  fromSupabase?: boolean;
  isLocalSaved?: boolean;
  customFrame?: SavedCustomFrame;
  builtinDef?: PictureFrameDef;
}

interface UploadedDraftFrame {
  name: string;
  imageUrl: string;
  silhouetteMaskUrl?: string;
  defaultShape: CustomFramePhotoShape;
  photoMaskScale: number;
}

const CHECKERED_PREVIEW_STYLE: React.CSSProperties = {
  backgroundImage:
    'conic-gradient(#24344c 90deg, #1b2a40 90deg 180deg, #24344c 180deg 270deg, #1b2a40 270deg)',
  backgroundSize: '14px 14px',
};

interface FrameLibraryPanelProps {
  activeFrame: PlacedPhotoFrame | null;
  savedCustomFrames: SavedCustomFrame[];
  isAdminSignedIn: boolean;
  isAdminSandboxActive: boolean;
  downloadAccess: DownloadAccessState;
  onRequestUnlockCheckout: () => void;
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
  onSaveLocalFrameToCategory: (
    input: SaveLocalFrameInput,
    category: StudioMainCategory,
    subcategory?: HolidaySubcategory | null
  ) => Promise<{ ok: boolean; error?: string }>;
  onMoveLocalFrameCategory: (
    id: string,
    newCategory: StudioMainCategory,
    newSubcategory?: HolidaySubcategory | null
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteLocalFrame: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onAdminPublishFrame?: (input: {
    name: string;
    imageUrl: string;
    defaultShape: CustomFramePhotoShape;
    photoMaskScale: number;
    category: StudioMainCategory;
    subcategory: HolidaySubcategory | null;
  }) => Promise<void>;
  onAdminMoveFrameCategory?: (
    frame: SavedCustomFrame,
    nextCategory: StudioMainCategory,
    nextSubcategory: HolidaySubcategory | null
  ) => Promise<void>;
  onAdminDeletePublishedFrame?: (frame: SavedCustomFrame) => Promise<void>;
}

export function FrameLibraryPanel({
  activeFrame,
  savedCustomFrames,
  isAdminSignedIn,
  isAdminSandboxActive,
  downloadAccess,
  onRequestUnlockCheckout,
  onSelectGalleryFrame,
  onSaveLocalFrameToCategory,
  onMoveLocalFrameCategory,
  onDeleteLocalFrame,
  onAdminPublishFrame,
  onAdminMoveFrameCategory,
  onAdminDeletePublishedFrame,
}: FrameLibraryPanelProps) {
  const [frameCategory, setFrameCategory] =
    useState<CategoryFilterValue>('featured');
  const [frameHolidaySub, setFrameHolidaySub] = useState<
    'All' | HolidaySubcategory
  >('All');

  const [autoRemoveWhiteBg, setAutoRemoveWhiteBg] = useState(true);
  const [isUploadDragOver, setIsUploadDragOver] = useState(false);
  const [uploadedDraft, setUploadedDraft] = useState<UploadedDraftFrame | null>(
    null
  );
  const [saveCat, setSaveCat] = useState<StudioMainCategory>('Holidays');
  const [saveHolidaySub, setSaveHolidaySub] =
    useState<HolidaySubcategory>('Christmas');
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isPublishingDraft, setIsPublishingDraft] = useState(false);

  const [activeDragFrame, setActiveDragFrame] =
    useState<DraggedFramePayload | null>(null);
  const [pendingHolidayDrop, setPendingHolidayDrop] =
    useState<DraggedFramePayload | null>(null);
  const [adminPublishOnDrop, setAdminPublishOnDrop] = useState(false);

  const [deletingFrame, setDeletingFrame] = useState<SavedCustomFrame | null>(
    null
  );
  const [isDeletingFrame, setIsDeletingFrame] = useState(false);

  const [movingFrame, setMovingFrame] = useState<SavedCustomFrame | null>(null);
  const [moveTargetCat, setMoveTargetCat] =
    useState<StudioMainCategory>('Weddings');
  const [moveTargetHoliday, setMoveTargetHoliday] =
    useState<HolidaySubcategory>('Christmas');
  const [isMovingFrame, setIsMovingFrame] = useState(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3600);
  };

  // Combine saved custom frames (local + Supabase) and built-in SVG frames
  const unifiedFrames = useMemo<UnifiedFrameItem[]>(() => {
    const customItems: UnifiedFrameItem[] = savedCustomFrames.map((cf) => {
      const cat = normalizeStudioCategory(cf.category || 'Custom');
      const sub =
        cf.subcategory ??
        (cat === 'Holidays' ? inferHolidaySubcategory(cf.name, cf.id) : null);
      return {
        key: `custom-${cf.id}`,
        kind: 'custom',
        name: cf.name,
        category: cat,
        subcategory: sub,
        isFeatured: Boolean(cf.isFeatured),
        fromSupabase: cf.fromSupabase,
        isLocalSaved: cf.isLocalSaved,
        customFrame: cf,
      };
    });

    const builtinItems: UnifiedFrameItem[] = BUILTIN_PICTURE_FRAMES.map(
      (def) => {
        const cat = normalizeStudioCategory(def.studioCategory);
        const sub =
          def.holidaySubcategory ??
          (cat === 'Holidays'
            ? inferHolidaySubcategory(def.label, def.id)
            : null);
        return {
          key: `builtin-${def.id}`,
          kind: 'builtin',
          name: def.label,
          category: cat,
          subcategory: sub,
          isFeatured: false,
          builtinDef: def,
        };
      }
    );

    return [...customItems, ...builtinItems];
  }, [savedCustomFrames]);

  // Count saved local frames per category for drop-bar badges
  const savedCategoryCounts = useMemo(() => {
    const counts: Partial<Record<StudioMainCategory, number>> = {};
    for (const cf of savedCustomFrames) {
      if (cf.isLocalSaved) {
        const cat = normalizeStudioCategory(cf.category || 'Custom');
        counts[cat] = (counts[cat] ?? 0) + 1;
      }
    }
    return counts;
  }, [savedCustomFrames]);

  // Featured Spotlight: 1 frame per spotlight main category
  const featuredFrames = useMemo(() => {
    const result: {
      category: StudioMainCategory;
      item: UnifiedFrameItem;
      isExplicitFeatured: boolean;
    }[] = [];

    for (const cat of SPOTLIGHT_MAIN_CATEGORIES) {
      const inCat = unifiedFrames.filter((f) => f.category === cat);
      if (inCat.length === 0) continue;
      const explicit = inCat.find((f) => f.isFeatured);
      const chosen = explicit ?? inCat[0];
      result.push({
        category: cat,
        item: chosen,
        isExplicitFeatured: Boolean(explicit),
      });
    }
    return result;
  }, [unifiedFrames]);

  // Filtered frames for selected category / holiday sub-category
  const filteredFrames = useMemo(() => {
    if (frameCategory === 'featured') return [];
    return unifiedFrames.filter((item) => {
      if (item.category !== frameCategory) return false;
      if (frameCategory === 'Holidays' && frameHolidaySub !== 'All') {
        return item.subcategory === frameHolidaySub;
      }
      return true;
    });
  }, [unifiedFrames, frameCategory, frameHolidaySub]);

  const processUploadFile = async (file: File) => {
    const cleanName =
      file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
      'Custom Frame';
    try {
      const shouldRemoveWhite = !isSvgFrameFile(file) && autoRemoveWhiteBg;
      const processed = await processCustomFrameImage(file, shouldRemoveWhite);
      const appliedShape: CustomFramePhotoShape =
        processed.detectedShape === 'none' ? 'circle' : processed.detectedShape;
      setUploadedDraft({
        name: cleanName,
        imageUrl: processed.dataUrl,
        silhouetteMaskUrl: processed.silhouetteMaskDataUrl,
        defaultShape: appliedShape,
        photoMaskScale: 82,
      });
      onSelectGalleryFrame({
        kind: 'frame',
        presetId: 'custom',
        customFrameUrl: processed.dataUrl,
        customShape: appliedShape,
        silhouetteMaskUrl: processed.silhouetteMaskDataUrl,
        photoMaskScale: 82,
      });
      showToast('Frame uploaded & applied! Drag onto a category pill or click Save.');
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setUploadedDraft({
            name: cleanName,
            imageUrl: reader.result,
            defaultShape: 'circle',
            photoMaskScale: 82,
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

  const executeFrameDrop = async (
    payload: DraggedFramePayload,
    category: StudioMainCategory,
    subcategory: HolidaySubcategory | null
  ) => {
    if (isAdminSignedIn && adminPublishOnDrop && onAdminPublishFrame) {
      try {
        await onAdminPublishFrame({
          name: payload.name,
          imageUrl: payload.imageUrl,
          defaultShape: payload.defaultShape,
          photoMaskScale: payload.photoMaskScale,
          category,
          subcategory,
        });
        setFrameCategory(category);
        if (category === 'Holidays' && subcategory) {
          setFrameHolidaySub(subcategory);
        }
        if (payload.source === 'draft') setUploadedDraft(null);
        showToast(
          `Published "${payload.name}" live to ${category}${
            subcategory ? ` • ${subcategory}` : ''
          }!`
        );
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Failed to publish frame live.'
        );
      }
      return;
    }

    if (payload.source === 'saved' && payload.id) {
      const res = await onMoveLocalFrameCategory(
        payload.id,
        category,
        subcategory
      );
      if (res.ok) {
        setFrameCategory(category);
        if (category === 'Holidays' && subcategory) {
          setFrameHolidaySub(subcategory);
        }
        showToast(
          `Moved "${payload.name}" to ${category}${
            subcategory ? ` • ${subcategory}` : ''
          }.`
        );
      }
      return;
    }

    const res = await onSaveLocalFrameToCategory(
      {
        name: payload.name,
        imageUrl: payload.imageUrl,
        silhouetteMaskUrl: payload.silhouetteMaskUrl,
        defaultShape: payload.defaultShape,
        photoMaskScale: payload.photoMaskScale,
      },
      category,
      subcategory
    );
    if (res.ok) {
      setFrameCategory(category);
      if (category === 'Holidays' && subcategory) {
        setFrameHolidaySub(subcategory);
      }
      if (payload.source === 'draft') setUploadedDraft(null);
      showToast(
        `Saved "${payload.name}" to ${category}${
          subcategory ? ` • ${subcategory}` : ''
        }!`
      );
    } else if (res.error) {
      showToast(res.error);
    }
  };

  const handleDropToCategory = (
    payload: DraggedFramePayload,
    category: StudioMainCategory
  ) => {
    if (category === 'Holidays') {
      setPendingHolidayDrop(payload);
      return;
    }
    void executeFrameDrop(payload, category, null);
  };

  const handleDropToDelete = (payload: DraggedFramePayload) => {
    if (payload.source !== 'saved' || !payload.id) return;
    const match = savedCustomFrames.find((f) => f.id === payload.id);
    if (match) {
      setDeletingFrame(match);
    }
  };

  const renderFrameCard = (
    item: UnifiedFrameItem,
    spotlightCategory?: StudioMainCategory,
    isExplicitFeatured?: boolean
  ) => {
    const isActive =
      item.kind === 'builtin'
        ? activeFrame?.presetId === item.builtinDef?.id
        : activeFrame?.presetId === 'custom' &&
          activeFrame?.customFrameUrl === item.customFrame?.imageUrl;

    const canAdminManage =
      isAdminSignedIn && item.kind === 'custom' && item.fromSupabase && item.customFrame;
    const canDeleteLocal =
      item.kind === 'custom' && !item.fromSupabase && item.customFrame;

    return (
      <div
        key={spotlightCategory ? `spot-${spotlightCategory}-${item.key}` : item.key}
        draggable={Boolean(canDeleteLocal)}
        onDragStart={(e) => {
          if (!canDeleteLocal || !item.customFrame) return;
          const payload: DraggedFramePayload = {
            source: 'saved',
            id: item.customFrame.id,
            name: item.customFrame.name,
            imageUrl: item.customFrame.imageUrl,
            silhouetteMaskUrl: item.customFrame.silhouetteMaskUrl,
            defaultShape: item.customFrame.defaultShape,
            photoMaskScale: item.customFrame.photoMaskScale ?? 82,
            currentCategory: item.category,
          };
          setActiveDragFrame(payload);
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData(FRAME_DRAG_MIME, JSON.stringify(payload));
          e.dataTransfer.setData('text/plain', JSON.stringify(payload));
        }}
        onDragEnd={() => setActiveDragFrame(null)}
        className={`group relative overflow-hidden rounded-[12px] border transition-all duration-150 ${
          isActive
            ? 'border-[var(--iqc-accent)] ring-2 ring-[var(--iqc-accent)]/40'
            : 'border-[var(--iqc-border-strong)] hover:border-[var(--iqc-accent)]'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            if (item.kind === 'builtin' && item.builtinDef) {
              onSelectGalleryFrame({
                kind: 'frame',
                presetId: item.builtinDef.id,
              });
            } else if (item.customFrame) {
              onSelectGalleryFrame({
                kind: 'frame',
                presetId: 'custom',
                customFrameUrl: item.customFrame.imageUrl,
                customShape: item.customFrame.defaultShape,
                silhouetteMaskUrl: item.customFrame.silhouetteMaskUrl,
                photoMaskScale: item.customFrame.photoMaskScale ?? 82,
              });
            }
          }}
          className="flex w-full flex-col text-left"
        >
          <div
            className="relative flex aspect-square w-full items-center justify-center p-2.5"
            style={CHECKERED_PREVIEW_STYLE}
          >
            {item.kind === 'builtin' && item.builtinDef ? (
              <svg
                viewBox={item.builtinDef.viewBox}
                className="h-full w-full overflow-visible"
                dangerouslySetInnerHTML={{ __html: item.builtinDef.svgOverlay }}
              />
            ) : item.customFrame ? (
              <img
                src={item.customFrame.imageUrl}
                alt={item.name}
                crossOrigin="anonymous"
                draggable={false}
                className="max-h-full max-w-full object-contain"
              />
            ) : null}

            {spotlightCategory && (
              <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full bg-black/75 px-2 py-0.5 text-[9.5px] font-semibold text-[#F3D77D]">
                {isExplicitFeatured && <Star className="h-2.5 w-2.5 fill-current" />}
                {spotlightCategory}
              </span>
            )}

            {item.isLocalSaved && (
              <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-[#E5C567]">
                Saved
              </span>
            )}

            {isActive && (
              <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-xs">
                <Check className="h-3 w-3" />
              </span>
            )}
          </div>

          <div className="bg-[var(--iqc-surface)] px-2 py-1.5">
            <span className="block truncate text-[11.5px] font-semibold text-[var(--iqc-text)]">
              {item.name}
            </span>
            {item.category === 'Holidays' && item.subcategory && (
              <span className="block truncate text-[10px] text-[var(--iqc-text-muted)]">
                {item.subcategory}
              </span>
            )}
          </div>
        </button>

        {/* Admin-Only Move & Delete Corner Controls for Supabase Frames */}
        {canAdminManage && item.customFrame && (
          <div className="absolute right-1.5 bottom-9 flex items-center gap-1 opacity-90 transition-opacity group-hover:opacity-100">
            {onAdminMoveFrameCategory && !item.customFrame.id.startsWith('frames/') && (
              <button
                type="button"
                title="Move frame category (Admin)"
                aria-label={`Move ${item.name} category`}
                onClick={(e) => {
                  e.stopPropagation();
                  const cf = item.customFrame!;
                  setMovingFrame(cf);
                  setMoveTargetCat(normalizeStudioCategory(cf.category || 'Custom'));
                  setMoveTargetHoliday(cf.subcategory ?? 'Christmas');
                }}
                className="flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-[#0F1C2E]/90 text-[#F3D77D] hover:bg-[var(--iqc-accent)] hover:text-[#0F1C2E]"
              >
                <FolderInput className="h-3 w-3" />
              </button>
            )}
            {onAdminDeletePublishedFrame && (
              <button
                type="button"
                title="Delete published frame (Admin)"
                aria-label={`Delete published frame ${item.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setDeletingFrame(item.customFrame!);
                }}
                className="flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-red-900/90 text-white hover:bg-red-600"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>
        )}

        {/* Delete Button for Locally Saved Frames */}
        {canDeleteLocal && item.customFrame && (
          <button
            type="button"
            title="Delete saved frame"
            aria-label={`Delete saved frame ${item.name}`}
            onClick={(e) => {
              e.stopPropagation();
              setDeletingFrame(item.customFrame!);
            }}
            className="absolute right-1.5 bottom-9 flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-[#0F1C2E]/85 text-[#FBF4E8] opacity-85 transition-colors hover:bg-red-600 hover:opacity-100"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Status Toast */}
      {toastMsg && (
        <div
          role="status"
          className="rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3 py-2 text-[12px] font-medium text-[var(--iqc-text)]"
        >
          {toastMsg}
        </div>
      )}

      {/* Category Filter + Always-Accessible No Frame Button */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="frame-suite-category-filter"
            className="mb-1 block text-[12.5px] font-medium text-[var(--iqc-text-muted)]"
          >
            Picture frame category
          </label>
          <select
            id="frame-suite-category-filter"
            value={frameCategory}
            onChange={(e) => {
              const next = e.target.value as CategoryFilterValue;
              setFrameCategory(next);
              if (next !== 'Holidays') setFrameHolidaySub('All');
            }}
            className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[14px] font-medium text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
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

      {/* Conditional Holiday Sub-Category Dropdown */}
      {frameCategory === 'Holidays' && (
        <div>
          <label
            htmlFor="frame-suite-holiday-subcategory"
            className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
          >
            Holiday sub-category
          </label>
          <select
            id="frame-suite-holiday-subcategory"
            value={frameHolidaySub}
            onChange={(e) =>
              setFrameHolidaySub(e.target.value as 'All' | HolidaySubcategory)
            }
            className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[13px] font-medium text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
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

      {/* Drag-and-Drop Category Bar */}
      <FrameCategoryDropBar
        selectedCategory={frameCategory}
        isDraggingFrame={Boolean(activeDragFrame)}
        isDraggingSavedFrame={activeDragFrame?.source === 'saved'}
        categoryCounts={savedCategoryCounts}
        isAdminSignedIn={isAdminSignedIn}
        adminPublishMode={adminPublishOnDrop}
        onToggleAdminPublishMode={setAdminPublishOnDrop}
        pendingHolidayDropPayload={pendingHolidayDrop}
        onConfirmHolidaySubcategory={(sub) => {
          if (!pendingHolidayDrop) return;
          const p = pendingHolidayDrop;
          setPendingHolidayDrop(null);
          void executeFrameDrop(p, 'Holidays', sub);
        }}
        onCancelHolidaySubcategory={() => setPendingHolidayDrop(null)}
        onSelectCategory={(cat) => {
          setFrameCategory(cat);
          if (cat !== 'Holidays') setFrameHolidaySub('All');
        }}
        onDropToCategory={handleDropToCategory}
        onDropToDelete={handleDropToDelete}
      />

      {/* Upload My Own Frame Box */}
      <div
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('Files')) {
            e.preventDefault();
            setIsUploadDragOver(true);
          }
        }}
        onDragLeave={() => setIsUploadDragOver(false)}
        onDrop={(e) => {
          if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            e.preventDefault();
            setIsUploadDragOver(false);
            const file = e.dataTransfer.files[0];
            if (file) void processUploadFile(file);
          }
        }}
        className={`space-y-2.5 rounded-[12px] border p-3 transition-colors ${
          isUploadDragOver
            ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)]/50'
            : 'border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5">
            <span className="text-[12.5px] font-semibold text-[var(--iqc-text)]">
              Upload My Own Frame
            </span>
            <InfoTooltip
              ariaLabel="How Custom Frame Overlays Work"
              dataTestId="custom-frame-overlay-info"
              title="How Custom Frame Overlays Work"
              description="Layer a decorative frame on top of your photo so it fits neatly inside the opening."
              bullets={[
                {
                  label: 'Upload / Pick a Frame',
                  text: 'Choose a gallery frame below, generate one with AI, or upload your own PNG/JPG/WebP/SVG border.',
                },
                {
                  label: 'Auto-remove white background',
                  text: 'Keep checked if your frame has a solid white center or edges so it turns transparent automatically.',
                },
                {
                  label: 'Photo Cutout Shape & Mask Scale',
                  text: 'Switch to the Photo & Frame FX sub-tab to match the inner cutout shape and fine-tune mask scale.',
                },
              ]}
            />
          </div>
          <button
            type="button"
            data-upload-custom-frame-btn="true"
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[9px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 text-[12px] font-semibold text-[var(--iqc-text)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)]"
          >
            <Upload className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
            Choose / Drop Frame
          </button>
          <input
            ref={uploadInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void processUploadFile(f);
            }}
            className="sr-only"
            aria-label="Upload custom PNG, JPG, WebP, or SVG picture frame"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-[11.5px] text-[var(--iqc-text-muted)]">
          <input
            type="checkbox"
            checked={autoRemoveWhiteBg}
            onChange={(e) => setAutoRemoveWhiteBg(e.target.checked)}
            className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
          />
          <span>Auto-remove white background (make white center & edges transparent)</span>
        </label>

        {/* Draggable Uploaded Draft Tray */}
        {uploadedDraft && (
          <div
            draggable
            data-uploaded-frame-tray="true"
            onDragStart={(e) => {
              const payload: DraggedFramePayload = {
                source: 'draft',
                name: uploadedDraft.name,
                imageUrl: uploadedDraft.imageUrl,
                silhouetteMaskUrl: uploadedDraft.silhouetteMaskUrl,
                defaultShape: uploadedDraft.defaultShape,
                photoMaskScale: uploadedDraft.photoMaskScale,
              };
              setActiveDragFrame(payload);
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData(FRAME_DRAG_MIME, JSON.stringify(payload));
              e.dataTransfer.setData('text/plain', JSON.stringify(payload));
            }}
            onDragEnd={() => setActiveDragFrame(null)}
            className="cursor-grab space-y-2 rounded-[10px] border border-[var(--iqc-accent)] bg-[var(--iqc-surface)] p-2.5 active:cursor-grabbing"
          >
            <div className="flex items-center gap-2.5">
              <GripVertical className="h-4 w-4 shrink-0 text-[var(--iqc-accent-text)]" />
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--iqc-border)] p-1"
                style={CHECKERED_PREVIEW_STYLE}
              >
                <img
                  src={uploadedDraft.imageUrl}
                  alt={uploadedDraft.name}
                  className="max-h-full max-w-full object-contain"
                  draggable={false}
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <input
                  type="text"
                  aria-label="Uploaded frame name"
                  value={uploadedDraft.name}
                  onChange={(e) =>
                    setUploadedDraft((prev) =>
                      prev ? { ...prev, name: e.target.value } : null
                    )
                  }
                  onMouseDown={(e) => e.stopPropagation()}
                  className="min-h-[34px] w-full rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[12px] font-semibold text-[var(--iqc-text)]"
                />
                <p className="text-[10.5px] text-[var(--iqc-text-muted)]">
                  Drag onto a category pill above, or save below
                </p>
              </div>
              <button
                type="button"
                aria-label="Dismiss uploaded draft"
                onClick={() => setUploadedDraft(null)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--iqc-text-muted)] hover:bg-[var(--iqc-input-bg)] hover:text-[var(--iqc-text)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <select
                aria-label="Save uploaded frame to category"
                value={saveCat}
                onChange={(e) =>
                  setSaveCat(e.target.value as StudioMainCategory)
                }
                className="min-h-[36px] flex-1 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2 text-[12px] font-medium text-[var(--iqc-text)]"
              >
                {FRAME_DROP_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    Save to: {cat}
                  </option>
                ))}
              </select>
              {saveCat === 'Holidays' && (
                <select
                  aria-label="Save uploaded frame holiday sub-category"
                  value={saveHolidaySub}
                  onChange={(e) =>
                    setSaveHolidaySub(e.target.value as HolidaySubcategory)
                  }
                  className="min-h-[36px] rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2 text-[12px] font-medium text-[var(--iqc-text)]"
                >
                  {[
                    ...MAJOR_HOLIDAY_SUBCATEGORIES,
                    ...MINOR_HOLIDAY_SUBCATEGORIES,
                  ].map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                disabled={isSavingDraft}
                data-save-uploaded-frame-btn="true"
                onClick={async () => {
                  setIsSavingDraft(true);
                  try {
                    await executeFrameDrop(
                      {
                        source: 'draft',
                        name: uploadedDraft.name,
                        imageUrl: uploadedDraft.imageUrl,
                        silhouetteMaskUrl: uploadedDraft.silhouetteMaskUrl,
                        defaultShape: uploadedDraft.defaultShape,
                        photoMaskScale: uploadedDraft.photoMaskScale,
                      },
                      saveCat,
                      saveCat === 'Holidays' ? saveHolidaySub : null
                    );
                  } finally {
                    setIsSavingDraft(false);
                  }
                }}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] bg-[var(--iqc-accent)] px-3 text-[12px] font-semibold text-[var(--iqc-on-accent)] hover:bg-[var(--iqc-accent-hover)] disabled:opacity-60"
              >
                {isSavingDraft ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Bookmark className="h-3.5 w-3.5" />
                )}
                Save
              </button>

              {isAdminSignedIn && onAdminPublishFrame && (
                <button
                  type="button"
                  disabled={isPublishingDraft}
                  onClick={async () => {
                    setIsPublishingDraft(true);
                    try {
                      await onAdminPublishFrame({
                        name: uploadedDraft.name,
                        imageUrl: uploadedDraft.imageUrl,
                        defaultShape: uploadedDraft.defaultShape,
                        photoMaskScale: uploadedDraft.photoMaskScale,
                        category: saveCat,
                        subcategory:
                          saveCat === 'Holidays' ? saveHolidaySub : null,
                      });
                      setUploadedDraft(null);
                      setFrameCategory(saveCat);
                      if (saveCat === 'Holidays') {
                        setFrameHolidaySub(saveHolidaySub);
                      }
                      showToast('Published live to Studio Frames!');
                    } catch (err) {
                      showToast(
                        err instanceof Error
                          ? err.message
                          : 'Failed to publish frame.'
                      );
                    } finally {
                      setIsPublishingDraft(false);
                    }
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2.5 text-[11.5px] font-semibold text-[var(--iqc-accent-text)] hover:border-[var(--iqc-accent)] disabled:opacity-60"
                >
                  <Globe className="h-3.5 w-3.5" />
                  Publish Live
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Dedicated AI Frame Designer Agent */}
      <AiFrameAgentPanel
        isAdminSignedIn={isAdminSignedIn}
        isAdminSandboxActive={isAdminSandboxActive}
        downloadAccess={downloadAccess}
        onRequestUnlockCheckout={onRequestUnlockCheckout}
        onApplyFrameToCard={(input) => {
          onSelectGalleryFrame({
            kind: 'frame',
            presetId: 'custom',
            customFrameUrl: input.imageUrl,
            customShape: input.customShape,
            silhouetteMaskUrl: input.silhouetteMaskUrl,
            photoMaskScale: input.photoMaskScale,
          });
        }}
        onSaveFrameToCategory={async (input, category, subcategory) => {
          const res = await onSaveLocalFrameToCategory(
            input,
            category,
            subcategory
          );
          if (res.ok) {
            setFrameCategory(category);
            if (category === 'Holidays' && subcategory) {
              setFrameHolidaySub(subcategory);
            }
          }
        }}
        onAdminPublishFrame={onAdminPublishFrame}
        onStartDragFrame={setActiveDragFrame}
      />

      {/* Frames Grid: Featured Spotlight OR Category Filter */}
      {frameCategory === 'featured' ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11.5px] text-[var(--iqc-text-muted)]">
            <span>Featured spotlight — 1 frame per category</span>
            <span>Pick a category to browse all</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {featuredFrames.map(({ category, item, isExplicitFeatured }) =>
              renderFrameCard(item, category, isExplicitFeatured)
            )}
          </div>
        </div>
      ) : filteredFrames.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/50 px-4 py-6 text-center text-[12.5px] text-[var(--iqc-text-muted)]">
          No picture frames in{' '}
          {frameCategory === 'Holidays' && frameHolidaySub !== 'All'
            ? frameHolidaySub
            : frameCategory}{' '}
          yet. Upload your own frame or design one with the AI Frame Designer Agent above.
        </div>
      ) : (
        <div className="grid max-h-[380px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
          {filteredFrames.map((item) => renderFrameCard(item))}
        </div>
      )}

      {/* Confirmed Delete Modal (Local & Admin Supabase Frames) */}
      <FrameDeleteConfirmModal
        frame={deletingFrame}
        isDeleting={isDeletingFrame}
        onCancel={() => setDeletingFrame(null)}
        onConfirm={async (frame) => {
          setIsDeletingFrame(true);
          try {
            if (frame.fromSupabase && onAdminDeletePublishedFrame) {
              await onAdminDeletePublishedFrame(frame);
              showToast(`Deleted published frame "${frame.name}".`);
            } else {
              await onDeleteLocalFrame(frame.id);
              showToast(`Deleted saved frame "${frame.name}".`);
            }
            setDeletingFrame(null);
          } catch (err) {
            showToast(
              err instanceof Error ? err.message : 'Failed to delete frame.'
            );
          } finally {
            setIsDeletingFrame(false);
          }
        }}
      />

      {/* Admin Move Category Modal for Supabase Frames */}
      {movingFrame && onAdminMoveFrameCategory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="move-frame-cat-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => setMovingFrame(null)}
        >
          <div
            className="w-full max-w-sm space-y-4 rounded-[18px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2
                id="move-frame-cat-title"
                className="text-[15px] font-semibold text-[var(--iqc-text)]"
              >
                Move "{movingFrame.name}"
              </h2>
              <button
                type="button"
                onClick={() => setMovingFrame(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--iqc-text-muted)] hover:bg-[var(--iqc-input-bg)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]">
                  Category
                </label>
                <select
                  value={moveTargetCat}
                  onChange={(e) =>
                    setMoveTargetCat(e.target.value as StudioMainCategory)
                  }
                  className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[13px] font-medium text-[var(--iqc-text)]"
                >
                  {STUDIO_MAIN_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {moveTargetCat === 'Holidays' && (
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]">
                    Holiday Sub-Category
                  </label>
                  <select
                    value={moveTargetHoliday}
                    onChange={(e) =>
                      setMoveTargetHoliday(e.target.value as HolidaySubcategory)
                    }
                    className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[13px] font-medium text-[var(--iqc-text)]"
                  >
                    {[
                      ...MAJOR_HOLIDAY_SUBCATEGORIES,
                      ...MINOR_HOLIDAY_SUBCATEGORIES,
                    ].map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setMovingFrame(null)}
                className="min-h-[40px] rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-4 text-[13px] font-semibold text-[var(--iqc-text)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isMovingFrame}
                onClick={async () => {
                  setIsMovingFrame(true);
                  try {
                    await onAdminMoveFrameCategory(
                      movingFrame,
                      moveTargetCat,
                      moveTargetCat === 'Holidays' ? moveTargetHoliday : null
                    );
                    setMovingFrame(null);
                    showToast(`Moved "${movingFrame.name}" to ${moveTargetCat}.`);
                  } catch (err) {
                    showToast(
                      err instanceof Error
                        ? err.message
                        : 'Failed to move frame.'
                    );
                  } finally {
                    setIsMovingFrame(false);
                  }
                }}
                className="min-h-[40px] rounded-[10px] bg-[var(--iqc-accent)] px-4 text-[13px] font-semibold text-[var(--iqc-on-accent)] disabled:opacity-60"
              >
                {isMovingFrame ? 'Moving...' : 'Save Move'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
