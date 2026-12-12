import { useState } from 'react';
import { FolderOpen, Trash2 } from 'lucide-react';
import type { ElementMainCategory } from '../../types/evite';
import { ELEMENT_DROP_CATEGORIES } from '../../utils/savedElementsStorage';

export const ELEMENT_DRAG_MIME = 'application/x-iqc-element-drag';

export interface DraggedElementPayload {
  source: 'draft' | 'saved';
  id?: string;
  name: string;
  elementUrl: string;
  mediaType: 'svg' | 'image' | 'gif' | 'video';
  currentCategory?: ElementMainCategory;
}

interface ElementCategoryDropBarProps {
  selectedCategory: string;
  isDraggingItem: boolean;
  isDraggingSavedItem: boolean;
  categoryCounts: Record<string, number>;
  onSelectCategory: (category: Exclude<ElementMainCategory, 'Custom'>) => void;
  onDropToCategory: (
    category: Exclude<ElementMainCategory, 'Custom'>,
    payload: DraggedElementPayload | null
  ) => void;
  onDropToDelete: (payload: DraggedElementPayload | null) => void;
}

function parseDragPayload(e: React.DragEvent): DraggedElementPayload | null {
  try {
    const raw =
      e.dataTransfer.getData(ELEMENT_DRAG_MIME) ||
      e.dataTransfer.getData('text/plain');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DraggedElementPayload;
    if (parsed && typeof parsed.name === 'string' && typeof parsed.elementUrl === 'string') {
      return parsed;
    }
  } catch {
    // Fall back to component activeDrag ref in parent
  }
  return null;
}

export function ElementCategoryDropBar({
  selectedCategory,
  isDraggingItem,
  isDraggingSavedItem,
  categoryCounts,
  onSelectCategory,
  onDropToCategory,
  onDropToDelete,
}: ElementCategoryDropBarProps) {
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const [hoveredTrash, setHoveredTrash] = useState(false);

  return (
    <div
      data-element-category-drop-bar="true"
      className={`space-y-2 rounded-[12px] border p-2.5 transition-all duration-150 ${
        isDraggingItem
          ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)]/45 shadow-[0_0_0_2px_rgba(200,162,58,0.22)]'
          : 'border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/45'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--iqc-text-muted)]">
          <FolderOpen className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
          {isDraggingItem ? 'Drop onto a category to save' : 'Quick Categories (Drag & Drop)'}
        </span>
        {hoveredCat && (
          <span className="text-[11px] font-semibold text-[var(--iqc-accent-text)]">
            Drop to save in {hoveredCat}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {ELEMENT_DROP_CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat;
          const isDropTarget = hoveredCat === cat;
          const count = categoryCounts[cat] ?? 0;
          const shortLabel = cat === 'General / Accents' ? 'General' : cat;

          return (
            <button
              key={cat}
              type="button"
              data-category-drop-pill={cat}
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
                onDropToCategory(cat, parseDragPayload(e));
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-semibold transition-all duration-150 ${
                isDropTarget
                  ? 'scale-105 border-dashed border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-[0_0_12px_rgba(200,162,58,0.5)]'
                  : isActive
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
                    : isDraggingItem
                      ? 'border-dashed border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)] text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]'
                      : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
              }`}
            >
              <span>{shortLabel}</span>
              {count > 0 && (
                <span
                  data-category-pill-count={cat}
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

        {/* Red Trash Drop Zone — visible ONLY while dragging an already-saved item */}
        {isDraggingSavedItem && (
          <div
            data-trash-drop-zone="true"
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
              onDropToDelete(parseDragPayload(e));
            }}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-dashed px-3 py-1 text-[11.5px] font-semibold transition-all duration-150 ${
              hoveredTrash
                ? 'scale-105 border-red-400 bg-red-600 text-white shadow-[0_0_12px_rgba(239,68,68,0.55)]'
                : 'border-red-400/70 bg-red-500/15 text-red-300'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Drop here to delete
          </div>
        )}
      </div>
    </div>
  );
}
