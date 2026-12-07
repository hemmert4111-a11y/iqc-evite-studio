import { useEffect, useRef, useState } from 'react';
import { Check, Pencil, Pipette, RotateCcw, X } from 'lucide-react';

export interface QuickSwatch {
  label: string;
  hex: string;
}

export const DEFAULT_QUICK_SWATCH_HEXES: readonly string[] = [
  '#D4AF37',
  '#F5DEB3',
  '#1A1A1A',
  '#FFFFFF',
  '#1B5E3A',
  '#8B2635',
  '#1E242B',
  '#F4C2C2',
] as const;

export const SPECTRUM_QUICK_SWATCHES: QuickSwatch[] = [
  { label: 'Gold Foil', hex: '#D4AF37' },
  { label: 'Warm Wheat', hex: '#F5DEB3' },
  { label: 'Charcoal', hex: '#1A1A1A' },
  { label: 'Pure White', hex: '#FFFFFF' },
  { label: 'Emerald', hex: '#1B5E3A' },
  { label: 'Burgundy', hex: '#8B2635' },
  { label: 'Slate Navy', hex: '#1E242B' },
  { label: 'Blush Rose', hex: '#F4C2C2' },
];

const QUICK_SWATCHES_STORAGE_KEY = 'iqc_evite_quick_swatches';
const QUICK_SWATCHES_SYNC_EVENT = 'iqc-quick-swatches-updated';
const SWATCH_DRAG_MIME = 'application/x-iqc-swatch';

type SwatchDragPayload =
  | { source: 'recent'; hex: string }
  | { source: 'quick'; index: number; hex: string };

// Module-level fallback so drag-over highlights and drops work consistently
// across browsers and multiple SpectrumColorPicker instances.
let activeDragPayload: SwatchDragPayload | null = null;

function readStoredQuickSwatches(): string[] {
  try {
    const raw = window.localStorage.getItem(QUICK_SWATCHES_STORAGE_KEY);
    if (!raw) return [...DEFAULT_QUICK_SWATCH_HEXES];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length !== 8) {
      return [...DEFAULT_QUICK_SWATCH_HEXES];
    }
    const sanitized = parsed.map((item, idx) => {
      const valid = typeof item === 'string' ? normalizeHex(item) : null;
      return valid ? valid.toUpperCase() : DEFAULT_QUICK_SWATCH_HEXES[idx];
    });
    return sanitized;
  } catch {
    return [...DEFAULT_QUICK_SWATCH_HEXES];
  }
}

function writeStoredQuickSwatches(swatches: string[]): void {
  try {
    window.localStorage.setItem(QUICK_SWATCHES_STORAGE_KEY, JSON.stringify(swatches));
  } catch {
    // Ignore storage quota / private-mode errors
  }
  window.dispatchEvent(new CustomEvent(QUICK_SWATCHES_SYNC_EVENT, { detail: swatches }));
}

function getSwatchLabel(hex: string): string {
  const match = SPECTRUM_QUICK_SWATCHES.find(
    (s) => s.hex.toLowerCase() === hex.toLowerCase()
  );
  return match ? match.label : `Custom ${hex.toUpperCase()}`;
}

interface SpectrumColorPickerProps {
  value: string;
  onChange: (hex: string, options?: { coalesce?: boolean }) => void;
  recentColors: string[];
  onRecordRecent: (hex: string) => void;
  onRemoveRecent?: (hex: string) => void;
  onClearRecent?: () => void;
  label?: string;
  compact?: boolean;
}

interface HsvColor {
  h: number; // 0 - 360
  s: number; // 0 - 100
  v: number; // 0 - 100
}

export function SpectrumColorPicker({
  value,
  onChange,
  recentColors,
  onRecordRecent,
  onRemoveRecent,
  onClearRecent,
  label,
  compact = false,
}: SpectrumColorPickerProps) {
  const normalizedValue = normalizeHex(value) ?? '#d4af37';
  const [hsv, setHsv] = useState<HsvColor>(() => hexToHsv(normalizedValue));
  const [hexDraft, setHexDraft] = useState<string>(normalizedValue.toUpperCase());

  // Editable & persistent 8 quick swatches
  const [quickSwatches, setQuickSwatches] = useState<string[]>(() =>
    readStoredQuickSwatches()
  );
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [pendingPinColor, setPendingPinColor] = useState<string | null>(null);
  const [swatchFeedback, setSwatchFeedback] = useState<string | null>(null);

  const svBoxRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const latestHexRef = useRef(normalizedValue);
  const feedbackTimerRef = useRef<number | null>(null);

  // Sync external color changes (e.g. switching targets, presets, or Undo/Redo)
  useEffect(() => {
    const ext = normalizeHex(value);
    if (!ext) return;
    if (ext.toLowerCase() !== latestHexRef.current.toLowerCase()) {
      latestHexRef.current = ext;
      setHsv(hexToHsv(ext));
      setHexDraft(ext.toUpperCase());
    }
  }, [value]);

  // Keep multiple mounted SpectrumColorPicker instances in sync when swatches change
  useEffect(() => {
    const handleSync = (e: Event) => {
      const detail = (e as CustomEvent<string[]>).detail;
      if (Array.isArray(detail) && detail.length === 8) {
        setQuickSwatches(detail);
      } else {
        setQuickSwatches(readStoredQuickSwatches());
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === QUICK_SWATCHES_STORAGE_KEY) {
        setQuickSwatches(readStoredQuickSwatches());
      }
    };
    window.addEventListener(QUICK_SWATCHES_SYNC_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(QUICK_SWATCHES_SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const flashFeedback = (message: string) => {
    setSwatchFeedback(message);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setSwatchFeedback(null);
      feedbackTimerRef.current = null;
    }, 2200);
  };

  const commitQuickSwatches = (next: string[], message?: string) => {
    setQuickSwatches(next);
    writeStoredQuickSwatches(next);
    if (message) {
      flashFeedback(message);
    }
  };

  const handleAssignQuickSwatch = (index: number, hex: string) => {
    const valid = normalizeHex(hex);
    if (!valid) return;
    const upper = valid.toUpperCase();
    const next = [...quickSwatches];
    next[index] = upper;
    commitQuickSwatches(next, `Saved ${upper} to slot ${index + 1}`);
  };

  const handleReorderQuickSwatches = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= quickSwatches.length ||
      toIndex >= quickSwatches.length
    ) {
      return;
    }
    const next = [...quickSwatches];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    commitQuickSwatches(next, 'Reordered quick swatches');
  };

  const handleResetQuickSwatches = () => {
    commitQuickSwatches([...DEFAULT_QUICK_SWATCH_HEXES], 'Quick swatches reset to defaults');
    setPendingPinColor(null);
  };

  const parseDragPayload = (e: React.DragEvent): SwatchDragPayload | null => {
    try {
      const raw = e.dataTransfer.getData(SWATCH_DRAG_MIME);
      if (raw) {
        const parsed = JSON.parse(raw) as SwatchDragPayload;
        if (parsed && (parsed.source === 'recent' || parsed.source === 'quick')) {
          return parsed;
        }
      }
    } catch {
      // Fall back to module-level payload or text/plain
    }
    if (activeDragPayload) return activeDragPayload;
    const plain = normalizeHex(e.dataTransfer.getData('text/plain') || '');
    if (plain) return { source: 'recent', hex: plain.toUpperCase() };
    return null;
  };

  const emitColor = (nextHsv: HsvColor, coalesce: boolean, recordRecent = false) => {
    const nextHex = hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v);
    latestHexRef.current = nextHex;
    setHsv(nextHsv);
    setHexDraft(nextHex.toUpperCase());
    onChange(nextHex, { coalesce });
    if (recordRecent) {
      onRecordRecent(nextHex);
    }
  };

  const updateSvFromPointer = (clientX: number, clientY: number) => {
    const box = svBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const s = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const v = Math.max(0, Math.min(100, (1 - (clientY - rect.top) / rect.height) * 100));
    emitColor({ h: hsv.h, s, v }, true, false);
  };

  const handleSvPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSvFromPointer(e.clientX, e.clientY);
  };

  const handleSvPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateSvFromPointer(e.clientX, e.clientY);
  };

  const handleSvPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    onRecordRecent(latestHexRef.current);
  };

  const handleHueChange = (nextHue: number) => {
    emitColor({ h: nextHue, s: hsv.s, v: hsv.v }, true, false);
  };

  const handleHexInputChange = (raw: string) => {
    const cleaned = raw.startsWith('#') ? raw : `#${raw}`;
    setHexDraft(cleaned.toUpperCase());
    const valid = normalizeHex(cleaned);
    if (valid) {
      latestHexRef.current = valid;
      setHsv(hexToHsv(valid));
      onChange(valid, { coalesce: false });
      onRecordRecent(valid);
    }
  };

  const handleHexBlur = () => {
    setHexDraft(latestHexRef.current.toUpperCase());
  };

  const handleDirectPick = (hex: string, coalesce = false) => {
    const valid = normalizeHex(hex);
    if (!valid) return;
    latestHexRef.current = valid;
    setHsv(hexToHsv(valid));
    setHexDraft(valid.toUpperCase());
    onChange(valid, { coalesce });
    if (!coalesce) {
      onRecordRecent(valid);
    }
  };

  const pureHueHex = hsvToHex(hsv.h, 100, 100);
  const activeAssignHex = (pendingPinColor ?? normalizedValue).toUpperCase();
  const isCustomSwatches = quickSwatches.some(
    (hex, idx) => hex.toLowerCase() !== DEFAULT_QUICK_SWATCH_HEXES[idx].toLowerCase()
  );

  return (
    <div className="space-y-3 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/70 p-3">
      {label && (
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold text-[var(--iqc-text)]">
            {label}
          </span>
          <span className="font-mono text-[12px] text-[var(--iqc-accent-text)]">
            {normalizedValue.toUpperCase()}
          </span>
        </div>
      )}

      {/* 2D Saturation / Brightness Gradient Box */}
      <div
        ref={svBoxRef}
        role="slider"
        tabIndex={0}
        aria-label={label ? `${label} saturation and brightness` : 'Saturation and brightness'}
        aria-valuetext={normalizedValue.toUpperCase()}
        onPointerDown={handleSvPointerDown}
        onPointerMove={handleSvPointerMove}
        onPointerUp={handleSvPointerUp}
        className={`relative w-full cursor-crosshair touch-none select-none overflow-hidden rounded-[10px] border border-[var(--iqc-border-strong)] ${
          compact ? 'h-[96px]' : 'h-[118px]'
        }`}
        style={{
          backgroundColor: pureHueHex,
          backgroundImage:
            'linear-gradient(to top, #000000, transparent), linear-gradient(to right, #FFFFFF, transparent)',
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(15,28,46,0.85)]"
          style={{
            left: `${hsv.s}%`,
            top: `${100 - hsv.v}%`,
            backgroundColor: normalizedValue,
          }}
        />
      </div>

      {/* 360° Full-Spectrum Hue Slider Bar */}
      <div className="space-y-1">
        <div className="relative flex h-6 items-center">
          <div
            aria-hidden="true"
            className="pointer-events-none h-3.5 w-full rounded-full border border-black/20"
            style={{
              background:
                'linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)',
            }}
          />
          <input
            type="range"
            min={0}
            max={360}
            step={1}
            value={Math.round(hsv.h)}
            aria-label={label ? `${label} hue spectrum` : 'Hue spectrum'}
            onChange={(e) => handleHueChange(Number(e.target.value))}
            onPointerUp={() => onRecordRecent(latestHexRef.current)}
            onKeyUp={() => onRecordRecent(latestHexRef.current)}
            className="iqc-hue-slider absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent"
          />
        </div>
      </div>

      {/* Live Hex Code Input + Native Eyedropper / Color Input */}
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="h-11 w-11 shrink-0 rounded-[10px] border border-[var(--iqc-border-strong)] shadow-xs"
          style={{ backgroundColor: normalizedValue }}
        />

        <input
          type="text"
          value={hexDraft}
          onChange={(e) => handleHexInputChange(e.target.value)}
          onBlur={handleHexBlur}
          maxLength={7}
          placeholder="#D4AF37"
          aria-label={label ? `${label} hex color` : 'Hex color code'}
          className="min-h-[44px] min-w-0 flex-1 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 font-mono text-[14px] uppercase text-[var(--iqc-text)]"
        />

        <label
          title="Open system color picker"
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[var(--iqc-accent-text)] transition-colors duration-150 hover:border-[var(--iqc-accent)]"
        >
          <Pipette className="h-4 w-4" />
          <input
            type="color"
            value={normalizedValue}
            aria-label="System color picker"
            onChange={(e) => handleDirectPick(e.target.value, true)}
            onBlur={(e) => onRecordRecent(e.target.value)}
            className="sr-only"
          />
        </label>
      </div>

      {/* Editable & Droppable Quick-Pick Swatches (8 Slots) */}
      <div>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] font-medium text-[var(--iqc-text-muted)]">
            Quick swatches
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsEditMode((prev) => {
                  const next = !prev;
                  if (!next) setPendingPinColor(null);
                  return next;
                });
              }}
              aria-pressed={isEditMode}
              title="Toggle tap-to-assign swatch editing mode (great for touchscreens)"
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                isEditMode
                  ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
              }`}
            >
              <Pencil className="h-2.5 w-2.5" />
              {isEditMode ? 'Done Editing' : 'Edit Swatches'}
            </button>
            <button
              type="button"
              onClick={handleResetQuickSwatches}
              aria-label="Reset quick swatches to defaults"
              title="Restore default 8 quick swatches"
              className={`inline-flex items-center gap-1 text-[11px] font-medium underline-offset-2 transition-colors hover:text-[var(--iqc-accent-text)] hover:underline ${
                isCustomSwatches
                  ? 'text-[var(--iqc-accent-text)]'
                  : 'text-[var(--iqc-text-muted)]'
              }`}
            >
              <RotateCcw className="h-2.5 w-2.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Mobile / Touch Edit Swatches Helper Banner */}
        {isEditMode && (
          <div className="mb-1.5 flex items-center justify-between gap-2 rounded-[8px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2.5 py-1.5 text-[11px] text-[var(--iqc-text)]">
            <span className="flex min-w-0 items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/30"
                style={{ backgroundColor: activeAssignHex }}
              />
              <span className="truncate">
                Tap any slot below to save{' '}
                <strong className="font-mono text-[var(--iqc-accent-text)]">
                  {activeAssignHex}
                </strong>
                {recentColors.length > 0 && !pendingPinColor
                  ? ' (or tap a Recent color first)'
                  : ''}
              </span>
            </span>
          </div>
        )}

        <div className="grid grid-cols-8 gap-1">
          {quickSwatches.map((hex, idx) => {
            const selected = normalizedValue.toLowerCase() === hex.toLowerCase();
            const isDropTarget = dragOverIndex === idx;
            const swatchLabel = getSwatchLabel(hex);
            return (
              <button
                key={`quick-slot-${idx}`}
                type="button"
                draggable={!isEditMode}
                title={
                  isEditMode
                    ? `Tap to save ${activeAssignHex} into Quick Swatch ${idx + 1}`
                    : `${swatchLabel} (${hex.toUpperCase()}) — Right-click or double-click to save current color, or drag to reorder`
                }
                aria-label={
                  isEditMode
                    ? `Assign ${activeAssignHex} to quick swatch slot ${idx + 1}`
                    : `${swatchLabel} (${hex.toUpperCase()})`
                }
                onClick={() => {
                  if (isEditMode) {
                    handleAssignQuickSwatch(idx, activeAssignHex);
                    setPendingPinColor(null);
                    return;
                  }
                  handleDirectPick(hex, false);
                }}
                onDoubleClick={(e) => {
                  e.preventDefault();
                  handleAssignQuickSwatch(idx, normalizedValue);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  handleAssignQuickSwatch(idx, normalizedValue);
                }}
                onDragStart={(e) => {
                  if (isEditMode) {
                    e.preventDefault();
                    return;
                  }
                  const payload: SwatchDragPayload = {
                    source: 'quick',
                    index: idx,
                    hex: hex.toUpperCase(),
                  };
                  activeDragPayload = payload;
                  e.dataTransfer.effectAllowed = 'move';
                  try {
                    e.dataTransfer.setData(SWATCH_DRAG_MIME, JSON.stringify(payload));
                    e.dataTransfer.setData('text/plain', hex.toUpperCase());
                  } catch {
                    // Ignore synthetic drag errors
                  }
                }}
                onDragEnd={() => {
                  activeDragPayload = null;
                  setDragOverIndex(null);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect =
                    activeDragPayload?.source === 'quick' ? 'move' : 'copy';
                  if (dragOverIndex !== idx) {
                    setDragOverIndex(idx);
                  }
                }}
                onDragLeave={() => {
                  if (dragOverIndex === idx) {
                    setDragOverIndex(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const payload = parseDragPayload(e);
                  setDragOverIndex(null);
                  activeDragPayload = null;
                  if (!payload) return;
                  if (payload.source === 'quick') {
                    handleReorderQuickSwatches(payload.index, idx);
                  } else if (payload.source === 'recent') {
                    handleAssignQuickSwatch(idx, payload.hex);
                  }
                }}
                className={`flex h-11 w-full items-center justify-center rounded-full transition-transform duration-150 ${
                  isDropTarget
                    ? 'scale-115'
                    : isEditMode
                      ? 'cursor-pointer hover:scale-110'
                      : 'cursor-grab hover:scale-110 active:cursor-grabbing'
                }`}
              >
                <span
                  className={`flex h-6.5 w-6.5 items-center justify-center rounded-full border transition-all duration-150 ${
                    isDropTarget
                      ? 'border-[#F5C542] ring-2 ring-[#F5C542] ring-offset-2 ring-offset-[var(--iqc-surface)] shadow-[0_0_12px_rgba(245,197,66,0.65)]'
                      : isEditMode
                        ? 'border-dashed border-[var(--iqc-accent)] ring-1 ring-[var(--iqc-accent)]/70 ring-offset-1 ring-offset-[var(--iqc-surface)]'
                        : selected
                          ? 'border-[var(--iqc-accent)] ring-2 ring-[var(--iqc-accent)] ring-offset-2 ring-offset-[var(--iqc-surface)]'
                          : 'border-[var(--iqc-border-strong)]'
                  }`}
                  style={{ backgroundColor: hex }}
                >
                  {selected && !isEditMode && !isDropTarget && (
                    <Check
                      className="h-3 w-3 stroke-[2.75]"
                      style={{
                        color: isLightHex(hex) ? '#0F1C2E' : '#FBF4E8',
                      }}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Subtle status / hint line */}
        <p className="mt-1 text-[10px] leading-snug text-[var(--iqc-text-muted)]">
          {swatchFeedback ? (
            <span className="font-medium text-[var(--iqc-accent-text)]">
              {swatchFeedback}
            </span>
          ) : (
            'Drag Recent colors onto any swatch, drag to reorder, or right-click / double-click to save current color.'
          )}
        </p>
      </div>

      {/* Recent Colors Row (Draggable + Individually Removable + Clear All) */}
      {recentColors.length > 0 && (
        <div className="flex items-center justify-between gap-2 border-t border-[var(--iqc-divider)] pt-2">
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-medium text-[var(--iqc-text-muted)]">
              Recent
            </span>
            {onClearRecent && (
              <button
                type="button"
                onClick={() => {
                  setPendingPinColor(null);
                  onClearRecent();
                }}
                aria-label="Clear all recent colors"
                className="text-[11px] font-medium text-[var(--iqc-text-muted)] underline-offset-2 transition-colors hover:text-[var(--iqc-accent-text)] hover:underline"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-1">
            {recentColors.map((hex) => {
              const upper = hex.toUpperCase();
              const selected = normalizedValue.toLowerCase() === hex.toLowerCase();
              const isQueuedToPin =
                isEditMode &&
                pendingPinColor?.toLowerCase() === hex.toLowerCase();
              return (
                <div
                  key={hex}
                  className="group relative flex h-10 w-10 items-center justify-center"
                >
                  <button
                    type="button"
                    draggable
                    title={
                      isEditMode
                        ? `Tap to select ${upper}, then tap any Quick swatch to save`
                        : `Recent color ${upper} — Click to use or drag onto a Quick swatch to save`
                    }
                    aria-label={
                      isEditMode
                        ? `Select recent color ${upper} to pin to a quick swatch`
                        : `Use recent color ${upper}`
                    }
                    onClick={() => {
                      if (isEditMode) {
                        setPendingPinColor(upper);
                        flashFeedback(`Selected ${upper} — now tap any Quick swatch slot`);
                        return;
                      }
                      handleDirectPick(hex, false);
                    }}
                    onDragStart={(e) => {
                      const payload: SwatchDragPayload = {
                        source: 'recent',
                        hex: upper,
                      };
                      activeDragPayload = payload;
                      e.dataTransfer.effectAllowed = 'copy';
                      try {
                        e.dataTransfer.setData(SWATCH_DRAG_MIME, JSON.stringify(payload));
                        e.dataTransfer.setData('text/plain', upper);
                      } catch {
                        // Ignore synthetic drag errors
                      }
                    }}
                    onDragEnd={() => {
                      activeDragPayload = null;
                      setDragOverIndex(null);
                    }}
                    className="flex h-10 w-10 cursor-grab items-center justify-center rounded-full transition-transform duration-150 hover:scale-110 active:cursor-grabbing"
                  >
                    <span
                      className={`h-6 w-6 rounded-full border transition-all duration-150 ${
                        isQueuedToPin
                          ? 'border-[#F5C542] ring-2 ring-[#F5C542] ring-offset-2 ring-offset-[var(--iqc-surface)] scale-110'
                          : selected
                            ? 'border-[var(--iqc-accent)] ring-2 ring-[var(--iqc-accent)] ring-offset-1 ring-offset-[var(--iqc-surface)]'
                            : 'border-[var(--iqc-border-strong)]'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  </button>

                  {onRemoveRecent && (
                    <button
                      type="button"
                      aria-label={`Remove recent color ${upper}`}
                      title={`Remove ${upper} from Recent`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (pendingPinColor?.toLowerCase() === hex.toLowerCase()) {
                          setPendingPinColor(null);
                        }
                        onRemoveRecent(hex);
                      }}
                      className={`absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface-elevated)] text-[var(--iqc-text)] shadow-xs transition-opacity duration-150 hover:border-[var(--iqc-oxblood-border)] hover:bg-[var(--iqc-oxblood)] hover:text-white ${
                        isEditMode
                          ? 'opacity-100'
                          : 'opacity-0 focus:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100'
                      }`}
                    >
                      <X className="h-2.5 w-2.5 stroke-[2.75]" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function normalizeHex(input: string): string | null {
  const trimmed = input.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  if (/^#[0-9A-Fa-f]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return null;
}

function hexToHsv(hex: string): HsvColor {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === r) {
      h = 60 * (((g - b) / delta) % 6);
    } else if (max === g) {
      h = 60 * ((b - r) / delta + 2);
    } else {
      h = 60 * ((r - g) / delta + 4);
    }
  }
  if (h < 0) h += 360;

  const s = max === 0 ? 0 : (delta / max) * 100;
  const v = max * 100;
  return { h, s, v };
}

function hsvToHex(h: number, s: number, v: number): string {
  const sat = s / 100;
  const val = v / 100;
  const c = val * sat;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = val - c;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (h >= 0 && h < 60) {
    [r1, g1, b1] = [c, x, 0];
  } else if (h >= 60 && h < 120) {
    [r1, g1, b1] = [x, c, 0];
  } else if (h >= 120 && h < 180) {
    [r1, g1, b1] = [0, c, x];
  } else if (h >= 180 && h < 240) {
    [r1, g1, b1] = [0, x, c];
  } else if (h >= 240 && h < 300) {
    [r1, g1, b1] = [x, 0, c];
  } else {
    [r1, g1, b1] = [c, 0, x];
  }

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');

  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.65;
}
