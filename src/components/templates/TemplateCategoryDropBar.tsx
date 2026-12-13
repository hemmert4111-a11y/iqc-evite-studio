import { useState } from 'react';
import { FolderOpen, Globe, HardDrive, Trash2, X } from 'lucide-react';
import type {
  AspectRatioMode,
  BackgroundMediaType,
  HolidaySubcategory,
  StudioMainCategory,
} from '../../types/evite';
import {
  MAJOR_HOLIDAY_SUBCATEGORIES,
  MINOR_HOLIDAY_SUBCATEGORIES,
} from '../../data/categories';
import { TEMPLATE_DROP_CATEGORIES } from '../../utils/savedTemplatesStorage';

export const TEMPLATE_DRAG_MIME = 'application/x-iqc-template-drag';

export interface DraggedTemplatePayload {
  source: 'draft' | 'saved';
  id?: string;
  name: string;
  imageUrl: string;
  mediaType: BackgroundMediaType;
  aspectRatio: AspectRatioMode;
  currentCategory?: StudioMainCategory;
}

interface TemplateCategoryDropBarProps {
  selectedCategory: string;
  isDraggingTemplate: boolean;
  isDraggingSavedTemplate: boolean;
  categoryCounts: Record<string, number>;
  isAdminSignedIn?: boolean;
  adminPublishMode?: boolean;
  onToggleAdminPublishMode?: (publishLive: boolean) => void;
  pendingHolidayDropPayload: DraggedTemplatePayload | null;
  onConfirmHolidaySubcategory: (sub: HolidaySubcategory) => void;
  onCancelHolidaySubcategory: () => void;
  onSelectCategory: (category: StudioMainCategory) => void;
  onDropToCategory: (
    category: StudioMainCategory,
    payload: DraggedTemplatePayload | null
  ) => void;
  onDropToDelete: (payload: DraggedTemplatePayload | null) => void;
}

function parseTemplateDragPayload(
  e: React.DragEvent
): DraggedTemplatePayload | null {
  try {
    const raw =
      e.dataTransfer.getData(TEMPLATE_DRAG_MIME) ||
      e.dataTransfer.getData('text/plain');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DraggedTemplatePayload;
    if (
      parsed &&
      typeof parsed.name === 'string' &&
      typeof parsed.imageUrl === 'string'
    ) {
      return parsed;
    }
  } catch {
    // Fall back to parent activeDrag ref
  }
  return null;
}

export function TemplateCategoryDropBar({
  selectedCategory,
  isDraggingTemplate,
  isDraggingSavedTemplate,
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
}: TemplateCategoryDropBarProps) {
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const [hoveredTrash, setHoveredTrash] = useState(false);

  const dropVerb =
    isAdminSignedIn && adminPublishMode ? 'publish live in' : 'save in';

  return (
    <div
      data-template-category-drop-bar="true"
      className={`space-y-2 rounded-[12px] border p-2.5 transition-all duration-150 ${
        isDraggingTemplate
          ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)]/45 shadow-[0_0_0_2px_rgba(200,162,58,0.22)]'
          : 'border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/45'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--iqc-text-muted)]">
          <FolderOpen className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
          {isDraggingTemplate
            ? `Drop onto a category to ${
                isAdminSignedIn && adminPublishMode ? 'publish live' : 'save'
              }`
            : 'Quick Categories (Drag & Drop)'}
        </span>

        {hoveredCat ? (
          <span className="text-[11px] font-semibold text-[var(--iqc-accent-text)]">
            Drop to {dropVerb} {hoveredCat}
          </span>
        ) : isAdminSignedIn && onToggleAdminPublishMode ? (
          <div
            role="radiogroup"
            aria-label="Admin drop save destination"
            data-admin-drop-mode-toggle="true"
            className="inline-flex items-center rounded-full border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] p-0.5"
          >
            <button
              type="button"
              role="radio"
              aria-checked={!adminPublishMode}
              onClick={() => onToggleAdminPublishMode(false)}
              className={`inline-flex min-h-[26px] items-center gap-1 rounded-full px-2 text-[10.5px] font-semibold transition-colors ${
                !adminPublishMode
                  ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
              }`}
            >
              <HardDrive className="h-3 w-3" />
              Save Locally
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={adminPublishMode}
              onClick={() => onToggleAdminPublishMode(true)}
              className={`inline-flex min-h-[26px] items-center gap-1 rounded-full px-2 text-[10.5px] font-semibold transition-colors ${
                adminPublishMode
                  ? 'bg-emerald-600 text-white'
                  : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
              }`}
            >
              <Globe className="h-3 w-3" />
              Publish Live
            </button>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TEMPLATE_DROP_CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat;
          const isDropTarget = hoveredCat === cat;
          const count = categoryCounts[cat] ?? 0;

          return (
            <button
              key={cat}
              type="button"
              data-template-drop-pill={cat}
              aria-pressed={isActive}
              onClick={() => onSelectCategory(cat)}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (hoveredCat !== cat) setHoveredCat(cat);
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                setHoveredCat(cat);
              }}
              onDragLeave={() => {
                setHoveredCat((prev) => (prev === cat ? null : prev));
              }}
              onDrop={(e) => {
                e.preventDefault();
                setHoveredCat(null);
                onDropToCategory(cat, parseTemplateDragPayload(e));
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-semibold transition-all duration-150 ${
                isDropTarget
                  ? 'scale-105 border-dashed border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-[0_0_12px_rgba(200,162,58,0.5)]'
                  : isActive
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
                    : isDraggingTemplate
                      ? 'border-dashed border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)] text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]'
                      : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
              }`}
            >
              <span>{cat}</span>
              {count > 0 && (
                <span
                  data-template-pill-count={cat}
                  className={`inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                    isDropTarget
                      ? 'bg-black/20 text-current'
                      : isActive
                        ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                        : 'bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}

        {/* Red Trash Drop Zone — visible ONLY while dragging an already-saved local template */}
        {isDraggingSavedTemplate && (
          <div
            data-template-trash-drop-zone="true"
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (!hoveredTrash) setHoveredTrash(true);
            }}
            onDragEnter={(e) => {
              e.preventDefault();
              setHoveredTrash(true);
            }}
            onDragLeave={() => setHoveredTrash(false)}
            onDrop={(e) => {
              e.preventDefault();
              setHoveredTrash(false);
              onDropToDelete(parseTemplateDragPayload(e));
            }}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-dashed px-3 py-1 text-[11.5px] font-semibold transition-all duration-150 ${
              hoveredTrash
                ? 'scale-105 border-red-400 bg-red-600 text-white shadow-[0_0_12px_rgba(239,68,68,0.55)]'
                : 'border-red-400/70 bg-red-500/15 text-red-400'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Drop here to delete
          </div>
        )}
      </div>

      {/* Inline Holiday Sub-Category Picker when dropped onto Holidays */}
      {pendingHolidayDropPayload && (
        <div
          data-holiday-drop-picker="true"
          className="space-y-2 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)] p-2.5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-semibold text-[var(--iqc-text)]">
              Pick a Holiday for &ldquo;{pendingHolidayDropPayload.name}&rdquo;:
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
          <div className="flex flex-wrap gap-1">
            {[...MAJOR_HOLIDAY_SUBCATEGORIES, ...MINOR_HOLIDAY_SUBCATEGORIES].map(
              (sub) => (
                <button
                  key={sub}
                  type="button"
                  data-holiday-drop-option={sub}
                  onClick={() => onConfirmHolidaySubcategory(sub)}
                  className="min-h-[30px] rounded-full border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[11px] font-medium text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-gold-bg)] hover:text-[var(--iqc-accent-text)]"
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
