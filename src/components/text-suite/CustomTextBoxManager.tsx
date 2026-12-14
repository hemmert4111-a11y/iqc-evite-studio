import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Copy,
  Crosshair,
  Plus,
  Trash2,
  Type,
} from 'lucide-react';
import type { CustomTextBox, FontStyle } from '../../types/evite';
import {
  CUSTOM_TEXT_BOX_FONT_MAX,
  CUSTOM_TEXT_BOX_FONT_MIN,
} from '../../utils/textSuitePresets';
import { FontStyleDropdown } from '../FontStyleDropdown';
import { SpectrumColorPicker } from '../SpectrumColorPicker';
import { TouchSlider } from '../TouchSlider';

interface CustomTextBoxManagerProps {
  boxes: CustomTextBox[];
  selectedBoxId: string | null;
  onSelectBox: (id: string | null) => void;
  onAddBox: () => void;
  onUpdateBox: (
    id: string,
    patch: Partial<CustomTextBox>,
    options?: { coalesce?: boolean }
  ) => void;
  onDuplicateBox: (id: string) => void;
  onDeleteBox: (id: string) => void;
  recentColors: string[];
  onRecordRecentColor: (hex: string) => void;
  onRemoveRecentColor: (hex: string) => void;
  onClearRecentColors: () => void;
}

export function CustomTextBoxManager({
  boxes,
  selectedBoxId,
  onSelectBox,
  onAddBox,
  onUpdateBox,
  onDuplicateBox,
  onDeleteBox,
  recentColors,
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
}: CustomTextBoxManagerProps) {
  const selectedBox = boxes.find((b) => b.id === selectedBoxId) ?? null;

  return (
    <div
      data-custom-text-manager="true"
      className="space-y-3 border-t border-[var(--iqc-divider)] pt-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--iqc-text)]">
            <Type className="h-4 w-4 text-[var(--iqc-accent-text)]" />
            Custom Text Boxes
          </span>
          <p className="text-[11.5px] text-[var(--iqc-text-muted)]">
            Add extra notes, dress codes, or registry lines and drag anywhere
          </p>
        </div>
        <button
          type="button"
          data-add-custom-text-box="true"
          onClick={onAddBox}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-[10px] bg-[var(--iqc-accent)] px-3 text-[12px] font-semibold text-[var(--iqc-on-accent)] shadow-xs transition-colors hover:bg-[var(--iqc-accent-hover)]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Text Box
        </button>
      </div>

      {boxes.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/40 px-3 py-4 text-center text-[12px] text-[var(--iqc-text-muted)]">
          No extra text boxes yet. Tap <strong>+ Add Text Box</strong> to place a draggable note on your invite.
        </div>
      ) : (
        <div className="space-y-2">
          {boxes.map((box, idx) => {
            const isSelected = box.id === selectedBoxId;
            return (
              <div
                key={box.id}
                data-custom-text-item={box.id}
                onClick={() => onSelectBox(box.id)}
                className={`space-y-2 rounded-[12px] border p-2.5 transition-colors ${
                  isSelected
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)]/35'
                    : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] hover:border-[var(--iqc-gold-border)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-semibold text-[var(--iqc-accent-text)]">
                    Text Box #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Center on card"
                      aria-label={`Center Text Box ${idx + 1} on card`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateBox(box.id, { x: 50, y: 50 });
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
                    >
                      <Crosshair className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Duplicate text box"
                      aria-label={`Duplicate Text Box ${idx + 1}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDuplicateBox(box.id);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Delete text box"
                      aria-label={`Delete Text Box ${idx + 1}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteBox(box.id);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-600 hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={box.text}
                  onFocus={() => onSelectBox(box.id)}
                  onChange={(e) =>
                    onUpdateBox(box.id, { text: e.target.value }, { coalesce: true })
                  }
                  placeholder="Enter custom note..."
                  className="w-full resize-none rounded-[9px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13.5px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] focus:border-[var(--iqc-accent)] focus:outline-none"
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Style Inspector for the Selected Custom Text Box */}
      {selectedBox && (
        <div
          data-custom-text-inspector="true"
          className="space-y-3 rounded-[14px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)] p-3"
        >
          <span className="block text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--iqc-accent-text)]">
            Selected Text Box Style
          </span>

          <FontStyleDropdown
            id={`ctb-font-${selectedBox.id}`}
            value={selectedBox.fontFamily}
            onChange={(fontFamily: FontStyle) =>
              onUpdateBox(selectedBox.id, { fontFamily })
            }
            openDirection="down"
          />

          <TouchSlider
            id={`ctb-size-${selectedBox.id}`}
            label="Font size"
            value={selectedBox.fontSize}
            min={CUSTOM_TEXT_BOX_FONT_MIN}
            max={CUSTOM_TEXT_BOX_FONT_MAX}
            step={1}
            valueLabel={`${selectedBox.fontSize}px`}
            onChange={(fontSize, opts) =>
              onUpdateBox(selectedBox.id, { fontSize }, opts)
            }
          />

          <TouchSlider
            id={`ctb-weight-${selectedBox.id}`}
            label="Boldness"
            value={selectedBox.fontWeight}
            min={100}
            max={900}
            step={50}
            valueLabel={`${selectedBox.fontWeight}`}
            onChange={(fontWeight, opts) =>
              onUpdateBox(selectedBox.id, { fontWeight }, opts)
            }
          />

          <div className="grid grid-cols-3 gap-1 rounded-[9px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1">
            {(
              [
                { id: 'left', Icon: AlignLeft, label: 'Left' },
                { id: 'center', Icon: AlignCenter, label: 'Center' },
                { id: 'right', Icon: AlignRight, label: 'Right' },
              ] as const
            ).map(({ id, Icon, label }) => {
              const active = selectedBox.textAlign === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateBox(selectedBox.id, { textAlign: id })}
                  className={`flex min-h-[36px] items-center justify-center gap-1 rounded-[7px] text-[11.5px] font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                      : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>

          <SpectrumColorPicker
            compact
            allowGradient
            value={selectedBox.color}
            onChange={(color, opts) =>
              onUpdateBox(selectedBox.id, { color }, opts)
            }
            recentColors={recentColors}
            onRecordRecent={onRecordRecentColor}
            onRemoveRecent={onRemoveRecentColor}
            onClearRecent={onClearRecentColors}
            label="Text Box Color"
          />

          <div className="flex flex-wrap gap-2 pt-1">
            <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-[9px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] px-2.5 text-[12px] font-medium text-[var(--iqc-text)]">
              <input
                type="checkbox"
                checked={selectedBox.outlineEnabled}
                onChange={(e) =>
                  onUpdateBox(selectedBox.id, { outlineEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-[var(--iqc-accent)]"
              />
              <span>Outline</span>
            </label>
            <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-[9px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] px-2.5 text-[12px] font-medium text-[var(--iqc-text)]">
              <input
                type="checkbox"
                checked={selectedBox.shadowEnabled}
                onChange={(e) =>
                  onUpdateBox(selectedBox.id, { shadowEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-[var(--iqc-accent)]"
              />
              <span>Drop Shadow</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
