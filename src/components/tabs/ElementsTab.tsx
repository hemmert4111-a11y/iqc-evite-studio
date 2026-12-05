import { useState } from 'react';
import { Move, Trash2 } from 'lucide-react';
import type { PlacedElement, StickerCategory } from '../../types/evite';
import {
  getStickerById,
  STICKER_CATEGORIES,
  STICKER_LIBRARY,
} from '../../data/stickers';

interface ElementsTabProps {
  elements: PlacedElement[];
  selectedElementUid: string | null;
  onAddElement: (stickerId: string) => void;
  onSelectElement: (uid: string | null) => void;
  onUpdateElement: (
    uid: string,
    patch: Partial<PlacedElement>,
    options?: { coalesce?: boolean }
  ) => void;
  onDeleteElement: (uid: string) => void;
}

export function ElementsTab({
  elements,
  selectedElementUid,
  onAddElement,
  onSelectElement,
  onUpdateElement,
  onDeleteElement,
}: ElementsTabProps) {
  const [category, setCategory] = useState<StickerCategory>('Dividers');

  const stickersInCategory = STICKER_LIBRARY.filter((s) => s.category === category);
  const selectedElement =
    elements.find((el) => el.uid === selectedElementUid) ?? null;
  const selectedDef = selectedElement
    ? getStickerById(selectedElement.stickerId)
    : undefined;

  return (
    <div className="space-y-4">
      {/* Sticker Category Tabs */}
      <div>
        <span className="mb-1.5 block text-[14px] font-semibold text-[var(--iqc-text)]">
          Click to add SVG element
        </span>
        <div
          role="radiogroup"
          aria-label="Sticker category"
          className="grid grid-cols-2 gap-1.5"
        >
          {STICKER_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setCategory(cat)}
                className={`min-h-[44px] rounded-[10px] border px-2.5 py-2 text-[12px] font-semibold transition-[background-color,border-color,color] duration-150 ${
                  active
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sticker Picker Grid */}
      <div className="grid grid-cols-2 gap-2">
        {stickersInCategory.map((sticker) => (
          <button
            key={sticker.id}
            type="button"
            onClick={() => onAddElement(sticker.id)}
            className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-2.5 text-[var(--iqc-text)] transition-[border-color,background-color] duration-150 hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-gold-bg)]"
          >
            <svg
              viewBox={sticker.viewBox}
              className="h-9 max-w-[110px] text-[var(--iqc-accent-text)]"
              dangerouslySetInnerHTML={{ __html: sticker.svgMarkup }}
            />
            <span className="text-[12px] font-medium text-[var(--iqc-text-muted)]">
              {sticker.label}
            </span>
          </button>
        ))}
      </div>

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
            Click any sticker above to place it on your invitation. Drag to reposition.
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
          <div className="space-y-3 rounded-[14px] border border-[var(--iqc-accent)]/70 bg-[var(--iqc-input-bg)]/80 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[var(--iqc-text)]">
                {selectedDef?.label || 'Sticker'}
              </span>
              <button
                type="button"
                onClick={() => onDeleteElement(selectedElement.uid)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 py-1.5 text-[12px] font-semibold text-[var(--iqc-oxblood-text)] transition-opacity duration-150 hover:opacity-90"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="el-scale-slider"
                    className="text-[12px] font-medium text-[var(--iqc-text)]"
                  >
                    Size / scale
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
                    Rotation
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

              <div>
                <label
                  htmlFor="el-color-picker"
                  className="mb-1 block text-[12px] font-medium text-[var(--iqc-text)]"
                >
                  Element color
                </label>
                <div className="flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5">
                  <input
                    id="el-color-picker"
                    type="color"
                    value={selectedElement.color}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.uid,
                        { color: e.target.value },
                        { coalesce: true }
                      )
                    }
                    className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  <span className="font-mono text-[12px] uppercase text-[var(--iqc-text)]">
                    {selectedElement.color}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
