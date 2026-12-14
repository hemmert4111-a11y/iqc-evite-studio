import { useState } from 'react';
import { FolderInput, Globe, HardDrive, Trash2, X } from 'lucide-react';
import type {
  CustomFramePhotoShape,
  HolidaySubcategory,
  SavedCustomFrame,
  StudioMainCategory,
} from '../../types/evite';
import {
  MAJOR_HOLIDAY_SUBCATEGORIES,
  MINOR_HOLIDAY_SUBCATEGORIES,
} from '../../data/categories';
import { FRAME_DROP_CATEGORIES } from '../../utils/savedFramesStorage';

export const FRAME_DRAG_MIME = 'application/x-iqc-frame';

export interface DraggedFramePayload {
  source: 'draft' | 'saved' | 'ai';
  id?: string;
  name: string;
  imageUrl: string;
  silhouetteMaskUrl?: string;
  defaultShape: CustomFramePhotoShape;
  photoMaskScale: number;
  currentCategory?: StudioMainCategory;
}

interface FrameCategoryDropBarProps {
  selectedCategory: 'featured' | StudioMainCategory;
  isDraggingFrame: boolean;
  isDraggingSavedFrame: boolean;
  categoryCounts: Partial<Record<StudioMainCategory, number>>;
  isAdminSignedIn?: boolean;
  adminPublishMode?: boolean;
  onToggleAdminPublishMode?: (publishLive: boolean) => void;
  pendingHolidayDropPayload: DraggedFramePayload | null;
  onConfirmHolidaySubcategory: (sub: HolidaySubcategory) => void;
  onCancelHolidaySubcategory: () => void;
  onSelectCategory: (cat: StudioMainCategory) => void;
  onDropToCategory: (
    payload: DraggedFramePayload,
    category: StudioMainCategory
  ) => void;
  onDropToDelete: (payload: DraggedFramePayload) => void;
}

function parseDragPayload(e: React.DragEvent): DraggedFramePayload | null {
  try {
    const raw =
      e.dataTransfer.getData(FRAME_DRAG_MIME) ||
      e.dataTransfer.getData('text/plain');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DraggedFramePayload;
    if (parsed && typeof parsed.imageUrl === 'string' && parsed.imageUrl) {
      return parsed;
    }
  } catch {
    // Ignore unrelated drags
  }
  return null;
}

export function FrameCategoryDropBar({
  selectedCategory,
  isDraggingFrame,
  isDraggingSavedFrame,
  categoryCounts,
  isAdminSignedIn = false,
  adminPublishMode = false,
  onToggleAdminPublishMode,
  pendingHolidayDropPayload,
  onConfirmHolidaySubcategory,
  onCancelHolidaySubcategory,
  onSelectCategory,
  onDropToCategory,
  onDropToDelete,
}: FrameCategoryDropBarProps) {
  const [hoveredCat, setHoveredCat] = useState<StudioMainCategory | null>(null);
  const [hoveredDelete, setHoveredDelete] = useState(false);

  return (
    <div
      data-frame-drop-bar="true"
      className={`space-y-2 rounded-[12px] border p-2.5 transition-colors ${
        isDraggingFrame
          ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)]/45'
          : 'border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/55'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--iqc-text-muted)]">
          <FolderInput className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
          {isDraggingFrame
            ? adminPublishMode && isAdminSignedIn
              ? 'Drop onto a category to publish live to Studio'
              : 'Drop onto a category pill to save locally'
            : 'Quick categories (drag a frame here to file or sort)'}
        </span>

        {isAdminSignedIn && onToggleAdminPublishMode && (
          <div
            role="radiogroup"
            aria-label="Frame drop destination"
            className="inline-flex rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] p-0.5 text-[10.5px] font-semibold"
          >
            <button
              type="button"
              role="radio"
              aria-checked={!adminPublishMode}
              onClick={() => onToggleAdminPublishMode(false)}
              className={`inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 transition-colors ${
                !adminPublishMode
                  ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
              }`}
            >
              <HardDrive className="h-3 w-3" />
              Local
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={adminPublishMode}
              onClick={() => onToggleAdminPublishMode(true)}
              className={`inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 transition-colors ${
                adminPublishMode
                  ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
              }`}
            >
              <Globe className="h-3 w-3" />
              Publish Live
            </button>
          </div>
        )}
      </div>

      {/* Category Drop Pills */}
      <div className="flex flex-wrap gap-1.5">
        {FRAME_DROP_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat;
          const isDropTarget = hoveredCat === cat;
          const count = categoryCounts[cat] ?? 0;

          return (
            <button
              key={cat}
              type="button"
              data-frame-drop-cat={cat}
              onClick={() => onSelectCategory(cat)}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (hoveredCat !== cat) setHoveredCat(cat);
              }}
              onDragLeave={() => {
                if (hoveredCat === cat) setHoveredCat(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setHoveredCat(null);
                const payload = parseDragPayload(e);
                if (payload) {
                  onDropToCategory(payload, cat);
                }
              }}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-semibold transition-all ${
                isDropTarget
                  ? 'scale-105 border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] ring-2 ring-[var(--iqc-accent)]/40'
                  : isSelected
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
                    : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
              }`}
            >
              <span>{cat}</span>
              {count > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    isDropTarget
                      ? 'bg-black/20 text-current'
                      : 'bg-[var(--iqc-input-bg)] text-[var(--iqc-text)]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}

        {/* Red Drop-to-Delete Zone (shown while dragging a saved local frame) */}
        {isDraggingSavedFrame && (
          <div
            data-frame-drop-delete="true"
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (!hoveredDelete) setHoveredDelete(true);
            }}
            onDragLeave={() => setHoveredDelete(false)}
            onDrop={(e) => {
              e.preventDefault();
              setHoveredDelete(false);
              const payload = parseDragPayload(e);
              if (payload) {
                onDropToDelete(payload);
              }
            }}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-dashed px-3 py-1 text-[11.5px] font-semibold transition-all ${
              hoveredDelete
                ? 'scale-105 border-red-400 bg-red-600 text-white'
                : 'border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] text-[var(--iqc-oxblood-text)]'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Drop here to delete
          </div>
        )}
      </div>

      {/* Conditional Holiday Sub-Category Picker after dropping onto Holidays */}
      {pendingHolidayDropPayload && (
        <div
          data-frame-holiday-picker="true"
          className="space-y-2 rounded-[10px] border border-[var(--iqc-accent)] bg-[var(--iqc-surface)] p-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-semibold text-[var(--iqc-text)]">
              Pick a Holiday sub-category for "{pendingHolidayDropPayload.name}":
            </span>
            <button
              type="button"
              onClick={onCancelHolidaySubcategory}
              aria-label="Cancel holiday selection"
              className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--iqc-text-muted)] hover:bg-[var(--iqc-input-bg)] hover:text-[var(--iqc-text)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex max-h-[120px] flex-wrap gap-1 overflow-y-auto">
            {[...MAJOR_HOLIDAY_SUBCATEGORIES, ...MINOR_HOLIDAY_SUBCATEGORIES].map(
              (sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => onConfirmHolidaySubcategory(sub)}
                  className="rounded-full border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]"
                >
                  {sub}
                </button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface FrameDeleteConfirmModalProps {
  frame: SavedCustomFrame | null;
  isDeleting?: boolean;
  onConfirm: (frame: SavedCustomFrame) => void;
  onCancel: () => void;
}

export function FrameDeleteConfirmModal({
  frame,
  isDeleting = false,
  onConfirm,
  onCancel,
}: FrameDeleteConfirmModalProps) {
  if (!frame) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-frame-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm space-y-4 rounded-[18px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--iqc-oxblood-bg)] text-[var(--iqc-oxblood-text)]">
              <Trash2 className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="delete-frame-modal-title"
                className="text-[15px] font-semibold text-[var(--iqc-text)]"
              >
                {frame.fromSupabase
                  ? 'Delete Published Frame?'
                  : 'Delete Saved Frame?'}
              </h2>
              <p className="text-[12px] text-[var(--iqc-text-muted)]">
                {frame.fromSupabase
                  ? 'This permanently removes the frame from Supabase for all visitors.'
                  : 'This removes the frame from your local saved library.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close delete confirmation"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--iqc-text-muted)] hover:bg-[var(--iqc-input-bg)] hover:text-[var(--iqc-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-3 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-2.5">
          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--iqc-border)] p-1"
            style={{
              backgroundImage:
                'conic-gradient(#24344c 90deg, #1b2a40 90deg 180deg, #24344c 180deg 270deg, #1b2a40 270deg)',
              backgroundSize: '12px 12px',
            }}
          >
            <img
              src={frame.imageUrl}
              alt={frame.name}
              className="max-h-full max-w-full object-contain"
              draggable={false}
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-[var(--iqc-text)]">
              {frame.name}
            </p>
            <p className="text-[11.5px] text-[var(--iqc-text-muted)]">
              {frame.category || 'Custom'}
              {frame.category === 'Holidays' && frame.subcategory
                ? ` • ${frame.subcategory}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            className="min-h-[42px] rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-4 text-[13px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => onConfirm(frame)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[10px] bg-red-600 px-4 text-[13px] font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" />
            {isDeleting ? 'Deleting...' : 'Delete Frame'}
          </button>
        </div>
      </div>
    </div>
  );
}
