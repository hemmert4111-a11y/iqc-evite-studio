import { useEffect, useRef, useState } from 'react';
import {
  Check,
  CloudUpload,
  Download,
  Eraser,
  FolderPlus,
  GripVertical,
  Loader2,
  Lock,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type {
  CustomItemKind,
  ElementMainCategory,
  ElementMediaType,
  HolidaySubcategory,
} from '../../types/evite';
import {
  MAJOR_HOLIDAY_SUBCATEGORIES,
  MINOR_HOLIDAY_SUBCATEGORIES,
} from '../../data/categories';
import { processCustomFrameImage } from '../../utils/frameTransparency';
import {
  downscaleImageDataUrlForStorage,
  ELEMENT_DROP_CATEGORIES,
} from '../../utils/savedElementsStorage';
import {
  canDownloadFiles,
  LOCKED_DOWNLOAD_LABEL,
  type DownloadAccessState,
} from '../../utils/downloadGate';
import {
  ELEMENT_DRAG_MIME,
  type DraggedElementPayload,
} from './ElementCategoryDropBar';

interface UploadedDraftState {
  name: string;
  originalUrl: string;
  knockoutUrl: string | null;
  removeBg: boolean;
  mediaType: ElementMediaType;
  savedLocally: boolean;
  savedLabel?: string;
}

interface UploadCustomAssetCardProps {
  itemKind: CustomItemKind;
  defaultCategory: Exclude<ElementMainCategory, 'Custom'>;
  defaultSubcategory: HolidaySubcategory | null;
  isAdminSignedIn?: boolean;
  downloadAccess: DownloadAccessState;
  onRequestUnlockCheckout: () => void;
  onStartDrag: (payload: DraggedElementPayload) => void;
  onEndDrag: () => void;
  onSaveToCategory: (input: {
    name: string;
    elementUrl: string;
    mediaType: ElementMediaType;
    category: Exclude<ElementMainCategory, 'Custom'>;
    subcategory: HolidaySubcategory | null;
  }) => { ok: boolean; error?: string };
  onAddToCanvas: (input: {
    name: string;
    elementUrl: string;
    mediaType: ElementMediaType;
  }) => void;
  onDownloadAsset: (
    url: string,
    name: string,
    mediaType: ElementMediaType
  ) => void;
  onPublishToStudio?: (input: {
    name: string;
    elementUrl: string;
    mediaType: ElementMediaType;
    category: Exclude<ElementMainCategory, 'Custom'>;
    subcategory: HolidaySubcategory | null;
  }) => Promise<void>;
}

const CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundImage:
    'conic-gradient(#24344c 90deg, #1b2a40 90deg 180deg, #24344c 180deg 270deg, #1b2a40 270deg)',
  backgroundSize: '12px 12px',
};

function detectMediaType(file: File): ElementMediaType {
  const lower = file.name.toLowerCase();
  if (file.type === 'image/svg+xml' || lower.endsWith('.svg')) return 'svg';
  if (file.type === 'image/gif' || lower.endsWith('.gif')) return 'gif';
  if (file.type.startsWith('video/') || lower.endsWith('.webm') || lower.endsWith('.mp4')) {
    return 'video';
  }
  return 'image';
}

export function UploadCustomAssetCard({
  itemKind,
  defaultCategory,
  defaultSubcategory,
  isAdminSignedIn = false,
  downloadAccess,
  onRequestUnlockCheckout,
  onStartDrag,
  onEndDrag,
  onSaveToCategory,
  onAddToCanvas,
  onDownloadAsset,
  onPublishToStudio,
}: UploadCustomAssetCardProps) {
  const isSticker = itemKind === 'sticker';
  const singularLabel = isSticker ? 'Sticker' : 'Element';

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [draft, setDraft] = useState<UploadedDraftState | null>(null);
  const [saveCategory, setSaveCategory] =
    useState<Exclude<ElementMainCategory, 'Custom'>>(defaultCategory);
  const [saveSubcategory, setSaveSubcategory] = useState<
    'all' | HolidaySubcategory
  >(defaultSubcategory ?? 'all');

  useEffect(() => {
    setSaveCategory(defaultCategory);
  }, [defaultCategory]);

  useEffect(() => {
    setSaveSubcategory(defaultSubcategory ?? 'all');
  }, [defaultSubcategory]);

  const handleFile = async (file: File) => {
    setIsProcessing(true);
    const cleanName =
      file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
      `Custom ${singularLabel}`;
    const mediaType = detectMediaType(file);

    try {
      const rawDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === 'string'
            ? resolve(reader.result)
            : reject(new Error('Could not read file'));
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });

      const originalUrl =
        mediaType === 'image'
          ? await downscaleImageDataUrlForStorage(rawDataUrl, 1024)
          : rawDataUrl;

      let knockoutUrl: string | null = null;
      const shouldDefaultRemoveBg =
        mediaType === 'image' &&
        (file.type === 'image/jpeg' || file.name.toLowerCase().endsWith('.jpg') || file.name.toLowerCase().endsWith('.jpeg'));

      if (mediaType === 'image') {
        try {
          const processed = await processCustomFrameImage(file, true);
          knockoutUrl = await downscaleImageDataUrlForStorage(
            processed.dataUrl,
            1024
          );
        } catch {
          knockoutUrl = null;
        }
      }

      setDraft({
        name: cleanName,
        originalUrl,
        knockoutUrl,
        removeBg: shouldDefaultRemoveBg && Boolean(knockoutUrl),
        mediaType,
        savedLocally: false,
      });
    } catch {
      // Ignore unreadable file
    } finally {
      setIsProcessing(false);
    }
  };

  const activeUrl = draft
    ? draft.removeBg && draft.knockoutUrl
      ? draft.knockoutUrl
      : draft.originalUrl
    : '';

  const effectiveSub: HolidaySubcategory | null =
    saveCategory === 'Holidays' && saveSubcategory !== 'all'
      ? saveSubcategory
      : null;

  const handleSave = () => {
    if (!draft) return;
    const res = onSaveToCategory({
      name: draft.name.trim() || `Custom ${singularLabel}`,
      elementUrl: activeUrl,
      mediaType: draft.mediaType,
      category: saveCategory,
      subcategory: effectiveSub,
    });
    if (res.ok) {
      const label = effectiveSub
        ? `${saveCategory} • ${effectiveSub}`
        : saveCategory;
      setDraft((prev) =>
        prev ? { ...prev, savedLocally: true, savedLabel: label } : null
      );
    }
  };

  const handlePublish = async () => {
    if (!draft || !onPublishToStudio) return;
    setIsPublishing(true);
    try {
      await onPublishToStudio({
        name: draft.name.trim() || `Custom ${singularLabel}`,
        elementUrl: activeUrl,
        mediaType: draft.mediaType,
        category: saveCategory,
        subcategory: effectiveSub,
      });
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div
      data-upload-custom-asset-card={itemKind}
      className="space-y-2.5 rounded-[14px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)]/55 p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--iqc-text)]">
          <Upload className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
          Upload My Own {singularLabel}
        </span>
        <span className="text-[10.5px] text-[var(--iqc-text-muted)]">
          PNG, JPG, WebP, SVG, GIF
        </span>
      </div>

      {/* Click-or-Drop Upload Area */}
      <div
        role="button"
        tabIndex={0}
        data-upload-custom-dropzone={itemKind}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isDraggingFile) setIsDraggingFile(true);
        }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingFile(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void handleFile(f);
        }}
        className={`flex min-h-[54px] cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-dashed px-3 py-2.5 text-center transition-colors ${
          isDraggingFile
            ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-text)]'
            : 'border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)]/75 text-[var(--iqc-text)] hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-gold-bg)]/35'
        }`}
      >
        {isProcessing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-[var(--iqc-accent-text)]" />
            <span className="text-[12.5px] font-medium">Processing image...</span>
          </>
        ) : (
          <>
            <Upload className="h-4 w-4 text-[var(--iqc-accent-text)]" />
            <span className="text-[12.5px] font-semibold">
              {draft
                ? `Replace Uploaded ${singularLabel}`
                : `Upload My Own ${singularLabel}`}
            </span>
          </>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
        data-upload-custom-file-input={itemKind}
        aria-label={`Upload My Own ${singularLabel}`}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void handleFile(f);
        }}
        className="sr-only"
      />

      {/* Uploaded Preview & Category / Sub-Category Save Controls */}
      {draft && (
        <div
          draggable
          data-uploaded-asset-preview={itemKind}
          onDragStart={(e) => {
            const payload: DraggedElementPayload = {
              source: 'draft',
              name: draft.name.trim() || `Custom ${singularLabel}`,
              elementUrl: activeUrl,
              mediaType: draft.mediaType,
            };
            onStartDrag(payload);
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData(ELEMENT_DRAG_MIME, JSON.stringify(payload));
            e.dataTransfer.setData('text/plain', JSON.stringify(payload));
          }}
          onDragEnd={onEndDrag}
          className="cursor-grab space-y-2.5 rounded-[12px] border border-[var(--iqc-gold-border)]/70 bg-[var(--iqc-surface)] p-3 active:cursor-grabbing"
        >
          <div className="flex items-start gap-2.5">
            <span
              title="Drag onto a category pill above to save"
              className="mt-2 flex h-7 w-4 shrink-0 items-center justify-center text-[var(--iqc-accent-text)]"
            >
              <GripVertical className="h-4 w-4" />
            </span>

            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[var(--iqc-border)] p-1.5"
              style={CHECKERBOARD_STYLE}
            >
              <img
                src={activeUrl}
                alt={draft.name}
                draggable={false}
                className="max-h-full max-w-full object-contain"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  aria-label={`Uploaded ${singularLabel.toLowerCase()} name`}
                  value={draft.name}
                  onChange={(e) =>
                    setDraft((prev) =>
                      prev
                        ? { ...prev, name: e.target.value, savedLocally: false }
                        : null
                    )
                  }
                  onMouseDown={(e) => e.stopPropagation()}
                  className="min-h-[34px] min-w-0 flex-1 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[12.5px] font-medium text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Clear uploaded asset"
                  onClick={() => setDraft(null)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--iqc-text-muted)] hover:bg-[var(--iqc-input-bg)] hover:text-[var(--iqc-text)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {draft.mediaType === 'image' && draft.knockoutUrl && (
                <button
                  type="button"
                  data-toggle-remove-bg="true"
                  aria-pressed={draft.removeBg}
                  onClick={() =>
                    setDraft((prev) =>
                      prev
                        ? { ...prev, removeBg: !prev.removeBg, savedLocally: false }
                        : null
                    )
                  }
                  className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold transition-colors ${
                    draft.removeBg
                      ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
                      : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                  }`}
                >
                  <Eraser className="h-3 w-3" />
                  Remove Background: {draft.removeBg ? 'ON' : 'OFF'}
                </button>
              )}
            </div>
          </div>

          {/* Inline "Save To" Category + Sub-Category Row */}
          <div className="space-y-1.5 border-t border-[var(--iqc-divider)] pt-2">
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              <select
                aria-label="Save uploaded asset to category"
                data-upload-save-category={itemKind}
                value={saveCategory}
                onChange={(e) => {
                  const nextCat = e.target.value as Exclude<
                    ElementMainCategory,
                    'Custom'
                  >;
                  setSaveCategory(nextCat);
                  if (nextCat !== 'Holidays') setSaveSubcategory('all');
                  setDraft((prev) =>
                    prev ? { ...prev, savedLocally: false } : null
                  );
                }}
                className="min-h-[38px] rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[12px] font-medium text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none"
              >
                {ELEMENT_DROP_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    Category: {cat === 'General / Accents' ? 'General' : cat}
                  </option>
                ))}
              </select>

              {saveCategory === 'Holidays' && (
                <select
                  aria-label="Save uploaded asset to holiday sub-category"
                  data-upload-save-subcategory={itemKind}
                  value={saveSubcategory}
                  onChange={(e) => {
                    setSaveSubcategory(
                      e.target.value as 'all' | HolidaySubcategory
                    );
                    setDraft((prev) =>
                      prev ? { ...prev, savedLocally: false } : null
                    );
                  }}
                  className="min-h-[38px] rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[12px] font-medium text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none"
                >
                  <option value="all">All Holidays / General</option>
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
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-upload-save-to-category={itemKind}
                onClick={handleSave}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[9px] bg-[var(--iqc-accent)] px-3 text-[12px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)]"
              >
                {draft.savedLocally ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Saved
                  </>
                ) : (
                  <>
                    <FolderPlus className="h-3.5 w-3.5" />
                    Save to Category
                  </>
                )}
              </button>

              <button
                type="button"
                data-upload-add-to-canvas={itemKind}
                onClick={() =>
                  onAddToCanvas({
                    name: draft.name.trim() || `Custom ${singularLabel}`,
                    elementUrl: activeUrl,
                    mediaType: draft.mediaType,
                  })
                }
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[9px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                Add to Canvas
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!canDownloadFiles(downloadAccess)) {
                    onRequestUnlockCheckout();
                    return;
                  }
                  onDownloadAsset(activeUrl, draft.name, draft.mediaType);
                }}
                className={`${
                  isAdminSignedIn && onPublishToStudio ? '' : 'col-span-2'
                } inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[9px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[11.5px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)]`}
              >
                {canDownloadFiles(downloadAccess) ? (
                  <>
                    <Download className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                    Download
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                    {LOCKED_DOWNLOAD_LABEL}
                  </>
                )}
              </button>

              {isAdminSignedIn && onPublishToStudio && (
                <button
                  type="button"
                  disabled={isPublishing}
                  onClick={() => void handlePublish()}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[9px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2.5 text-[11.5px] font-semibold text-[var(--iqc-accent-text)] transition-colors hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)] disabled:opacity-60"
                >
                  {isPublishing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CloudUpload className="h-3.5 w-3.5" />
                  )}
                  Publish to Studio
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
