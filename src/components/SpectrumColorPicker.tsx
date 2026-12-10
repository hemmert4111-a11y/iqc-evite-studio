import { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Check, Minus, Pencil, Pipette, Plus, RotateCcw, X } from 'lucide-react';
import {
  getFallbackSolidColor,
  isGradientValue,
  parseColorGradient,
  PRESET_GRADIENT_SWATCHES,
  toCssLinearGradient,
} from '../utils/colorGradients';
import { TouchSlider } from './TouchSlider';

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
const DRAG_THRESHOLD_PX = 6;
const LONG_PRESS_MS = 480;
const DOUBLE_TAP_MS = 320;

interface ActivePointerDrag {
  pointerId: number;
  pointerType: string;
  source: 'recent' | 'quick';
  hex: string;
  fromIndex?: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  isDragging: boolean;
}

function triggerHaptic(durationMs = 12): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(durationMs);
    }
  } catch {
    // Ignore on browsers that restrict vibration (e.g. iOS Safari)
  }
}

function readStoredQuickSwatches(): string[] {
  try {
    const raw = window.localStorage.getItem(QUICK_SWATCHES_STORAGE_KEY);
    if (!raw) return [...DEFAULT_QUICK_SWATCH_HEXES];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length !== 8) {
      return [...DEFAULT_QUICK_SWATCH_HEXES];
    }
    return parsed.map((item, idx) => {
      const valid = typeof item === 'string' ? normalizeHex(item) : null;
      return valid ? valid.toUpperCase() : DEFAULT_QUICK_SWATCH_HEXES[idx];
    });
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
  /** Enable Solid | Gradient mode with 2-3 stops, angle slider & preset gradients */
  allowGradient?: boolean;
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
  allowGradient = false,
}: SpectrumColorPickerProps) {
  const parsedGrad = parseColorGradient(value);
  const isGradientMode = allowGradient && isGradientValue(value);
  const [activeStopIndex, setActiveStopIndex] = useState(0);
  const safeStopIndex = Math.min(activeStopIndex, Math.max(0, parsedGrad.colors.length - 1));
  const activeStopHex = isGradientMode
    ? parsedGrad.colors[safeStopIndex] ?? '#D4AF37'
    : getFallbackSolidColor(value, '#D4AF37');
  const normalizedValue = normalizeHex(activeStopHex) ?? '#d4af37';
  const [hsv, setHsv] = useState<HsvColor>(() => hexToHsv(normalizedValue));
  const [hexDraft, setHexDraft] = useState<string>(normalizedValue.toUpperCase());

  // Editable & persistent 8 quick swatches
  const [quickSwatches, setQuickSwatches] = useState<string[]>(() =>
    readStoredQuickSwatches()
  );
  const [pointerDrag, setPointerDrag] = useState<ActivePointerDrag | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [pendingPinColor, setPendingPinColor] = useState<string | null>(null);
  const [swatchFeedback, setSwatchFeedback] = useState<string | null>(null);

  const svBoxRef = useRef<HTMLDivElement>(null);
  const quickSwatchRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const draggingRef = useRef(false);
  const latestHexRef = useRef(normalizedValue);
  const feedbackTimerRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const lastTapRef = useRef<{ index: number; time: number; colorBeforeTap: string } | null>(
    null
  );
  const activePointerDragRef = useRef<ActivePointerDrag | null>(null);
  const dragOverIndexRef = useRef<number | null>(null);

  // Sync external color changes or active gradient stop changes
  useEffect(() => {
    const ext = normalizeHex(activeStopHex);
    if (!ext) return;
    if (ext.toLowerCase() !== latestHexRef.current.toLowerCase()) {
      latestHexRef.current = ext;
      setHsv(hexToHsv(ext));
      setHexDraft(ext.toUpperCase());
    }
  }, [activeStopHex]);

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
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const flashFeedback = (message: string) => {
    setSwatchFeedback(message);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setSwatchFeedback(null);
      feedbackTimerRef.current = null;
    }, 2400);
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
    triggerHaptic(15);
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
    triggerHaptic(15);
    commitQuickSwatches(next, 'Reordered quick swatches');
  };

  const handleResetQuickSwatches = () => {
    triggerHaptic(10);
    commitQuickSwatches([...DEFAULT_QUICK_SWATCH_HEXES], 'Quick swatches reset to defaults');
    setPendingPinColor(null);
  };

  // Hit-test the 8 Quick Swatch slots with a generous touch cushion
  const findQuickSwatchAtPoint = (clientX: number, clientY: number): number | null => {
    const pad = 6;
    for (let i = 0; i < quickSwatchRefs.current.length; i += 1) {
      const el = quickSwatchRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad
      ) {
        return i;
      }
    }
    return null;
  };

  // Unified Pointer Drag Handlers (Touch + Mouse)
  const startSwatchPointerDrag = (
    e: React.PointerEvent<HTMLButtonElement>,
    source: 'recent' | 'quick',
    hex: string,
    fromIndex?: number
  ) => {
    // Only initiate on primary mouse button or touch/pen
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (isEditMode) return;

    suppressClickRef.current = false;
    clearLongPressTimer();

    const upper = hex.toUpperCase();
    const nextDrag: ActivePointerDrag = {
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      source,
      hex: upper,
      fromIndex,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      isDragging: false,
    };
    activePointerDragRef.current = nextDrag;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable in synthetic tests
    }

    // Long-press on a Quick swatch overwrites that slot with the active color
    if (source === 'quick' && typeof fromIndex === 'number') {
      const activeAtPress = latestHexRef.current;
      longPressTimerRef.current = window.setTimeout(() => {
        const current = activePointerDragRef.current;
        if (!current || current.isDragging) return;
        suppressClickRef.current = true;
        activePointerDragRef.current = null;
        setPointerDrag(null);
        setDragOverIndex(null);
        dragOverIndexRef.current = null;
        handleAssignQuickSwatch(fromIndex, activeAtPress);
      }, LONG_PRESS_MS);
    }
  };

  const handleSwatchPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const current = activePointerDragRef.current;
    if (!current || current.pointerId !== e.pointerId) return;

    const dx = e.clientX - current.startX;
    const dy = e.clientY - current.startY;
    const distance = Math.hypot(dx, dy);

    if (!current.isDragging && distance >= DRAG_THRESHOLD_PX) {
      clearLongPressTimer();
      current.isDragging = true;
      suppressClickRef.current = true;
      triggerHaptic(10);
    }

    if (current.isDragging) {
      current.currentX = e.clientX;
      current.currentY = e.clientY;
      setPointerDrag({ ...current });

      const hovered = findQuickSwatchAtPoint(e.clientX, e.clientY);
      if (hovered !== dragOverIndexRef.current) {
        dragOverIndexRef.current = hovered;
        setDragOverIndex(hovered);
        if (hovered !== null) {
          triggerHaptic(6);
        }
      }
    }
  };

  const finishSwatchPointerDrag = (
    e: React.PointerEvent<HTMLButtonElement>,
    cancelled = false
  ) => {
    clearLongPressTimer();
    const current = activePointerDragRef.current;
    if (!current || current.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }

    const wasDragging = current.isDragging;
    const targetIdx = cancelled
      ? null
      : findQuickSwatchAtPoint(e.clientX, e.clientY) ?? dragOverIndexRef.current;

    activePointerDragRef.current = null;
    dragOverIndexRef.current = null;
    setPointerDrag(null);
    setDragOverIndex(null);

    if (wasDragging && !cancelled && targetIdx !== null) {
      if (current.source === 'recent') {
        handleAssignQuickSwatch(targetIdx, current.hex);
      } else if (
        current.source === 'quick' &&
        typeof current.fromIndex === 'number'
      ) {
        handleReorderQuickSwatches(current.fromIndex, targetIdx);
      }
    }
  };

  const emitOut = (nextHex: string, coalesce: boolean) => {
    if (isGradientMode) {
      const nextColors = [...parsedGrad.colors];
      nextColors[safeStopIndex] = nextHex.toUpperCase();
      onChange(
        toCssLinearGradient({ colors: nextColors, angle: parsedGrad.angle }),
        { coalesce }
      );
    } else {
      onChange(nextHex, { coalesce });
    }
  };

  const emitColor = (nextHsv: HsvColor, coalesce: boolean, recordRecent = false) => {
    const nextHex = hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v);
    latestHexRef.current = nextHex;
    setHsv(nextHsv);
    setHexDraft(nextHex.toUpperCase());
    emitOut(nextHex, coalesce);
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
      emitOut(valid, false);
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
    emitOut(valid, coalesce);
    if (!coalesce) {
      onRecordRecent(valid);
    }
  };

  const handleSwitchMode = (nextMode: 'solid' | 'gradient') => {
    if (nextMode === 'solid') {
      if (!isGradientMode) return;
      const fallback = getFallbackSolidColor(value, '#D4AF37');
      setActiveStopIndex(0);
      onChange(fallback, { coalesce: false });
    } else {
      if (isGradientMode) return;
      const base = getFallbackSolidColor(value, '#D4AF37');
      const second = base === '#F3D89B' || base === '#FFFFFF' ? '#C8A23A' : '#F3D89B';
      setActiveStopIndex(0);
      onChange(toCssLinearGradient({ colors: [base, second], angle: 135 }), {
        coalesce: false,
      });
    }
  };

  const handleGradientAngleChange = (angle: number, opts?: { coalesce?: boolean }) => {
    onChange(
      toCssLinearGradient({ colors: parsedGrad.colors, angle }),
      opts
    );
  };

  const handleSwapGradientStops = () => {
    const reversed = [...parsedGrad.colors].reverse();
    onChange(
      toCssLinearGradient({ colors: reversed, angle: parsedGrad.angle }),
      { coalesce: false }
    );
  };

  const handleAddThirdStop = () => {
    if (parsedGrad.colors.length >= 3) return;
    const nextColors = [parsedGrad.colors[0], '#F3D89B', parsedGrad.colors[1]];
    setActiveStopIndex(1);
    onChange(
      toCssLinearGradient({ colors: nextColors, angle: parsedGrad.angle }),
      { coalesce: false }
    );
  };

  const handleRemoveThirdStop = () => {
    if (parsedGrad.colors.length <= 2) return;
    const nextColors = [parsedGrad.colors[0], parsedGrad.colors[parsedGrad.colors.length - 1]];
    setActiveStopIndex(0);
    onChange(
      toCssLinearGradient({ colors: nextColors, angle: parsedGrad.angle }),
      { coalesce: false }
    );
  };

  const pureHueHex = hsvToHex(hsv.h, 100, 100);
  const activeAssignHex = (pendingPinColor ?? normalizedValue).toUpperCase();
  const isCustomSwatches = quickSwatches.some(
    (hex, idx) => hex.toLowerCase() !== DEFAULT_QUICK_SWATCH_HEXES[idx].toLowerCase()
  );

  return (
    <div className="space-y-3 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/70 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      {label && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[var(--iqc-text)]">
            {label}
          </span>
          <span className="font-mono text-[11.5px] text-[var(--iqc-accent-text)]">
            {isGradientMode
              ? `Gradient ${parsedGrad.angle}° • Stop ${safeStopIndex + 1}`
              : normalizedValue.toUpperCase()}
          </span>
        </div>
      )}

      {/* Optional Solid | Gradient Mode Toggle */}
      {allowGradient && (
        <div
          role="radiogroup"
          aria-label={label ? `${label} color mode` : 'Color mode'}
          className="grid grid-cols-2 gap-1 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] p-0.5"
        >
          <button
            type="button"
            role="radio"
            aria-checked={!isGradientMode}
            onClick={() => handleSwitchMode('solid')}
            className={`min-h-[40px] rounded-[8px] text-[12px] font-semibold transition-colors ${
              !isGradientMode
                ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
            }`}
          >
            Solid
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={isGradientMode}
            onClick={() => handleSwitchMode('gradient')}
            className={`min-h-[40px] rounded-[8px] text-[12px] font-semibold transition-colors ${
              isGradientMode
                ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
            }`}
          >
            Gradient
          </button>
        </div>
      )}

      {/* Gradient Builder Controls (Stops, Swap, Angle & Preset Gradient Swatches) */}
      {isGradientMode && (
        <div className="space-y-2.5 rounded-[12px] border border-[var(--iqc-gold-border)]/65 bg-[var(--iqc-surface)]/75 p-2.5">
          {/* Live Gradient Preview + Swap Button */}
          <div className="flex items-center gap-2">
            <div
              aria-label="Active gradient preview"
              className="h-9 flex-1 rounded-[8px] border border-white/25 shadow-inner"
              style={{ background: toCssLinearGradient(parsedGrad) }}
            />
            <button
              type="button"
              onClick={handleSwapGradientStops}
              title="Swap gradient color stops"
              aria-label="Swap gradient stops"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[11.5px] font-semibold text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
              Swap
            </button>
          </div>

          {/* Color Stop Selector Row */}
          <div className="flex flex-wrap items-center gap-1.5">
            {parsedGrad.colors.map((stopHex, idx) => {
              const isSelectedStop = idx === safeStopIndex;
              return (
                <div key={`stop-${idx}`} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveStopIndex(idx)}
                    aria-pressed={isSelectedStop}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border px-2.5 text-[11.5px] font-semibold transition-colors ${
                      isSelectedStop
                        ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
                        : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                    }`}
                  >
                    <span
                      className="h-4 w-4 rounded-full border border-white/40"
                      style={{ backgroundColor: stopHex }}
                    />
                    Stop {idx + 1}
                  </button>
                  {parsedGrad.colors.length === 3 && idx === 1 && (
                    <button
                      type="button"
                      onClick={handleRemoveThirdStop}
                      aria-label="Remove 3rd gradient stop"
                      title="Remove middle stop"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] text-[var(--iqc-oxblood-text)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}

            {parsedGrad.colors.length < 3 && (
              <button
                type="button"
                onClick={handleAddThirdStop}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-[8px] border border-dashed border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)]/40 px-2.5 text-[11px] font-semibold text-[var(--iqc-accent-text)] hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]"
              >
                <Plus className="h-3.5 w-3.5" />
                3rd Stop
              </button>
            )}
          </div>

          {/* Gradient Angle TouchSlider + Quick Angle Chips */}
          <div className="space-y-1.5">
            <TouchSlider
              id={`grad-angle-${label || 'color'}`}
              label="Gradient Angle"
              value={parsedGrad.angle}
              min={0}
              max={360}
              step={5}
              buttonStep={15}
              valueLabel={`${parsedGrad.angle}°`}
              onChange={(v, opts) => handleGradientAngleChange(v, opts)}
            />
            <div className="grid grid-cols-4 gap-1">
              {[0, 45, 90, 135].map((ang) => (
                <button
                  key={ang}
                  type="button"
                  onClick={() => handleGradientAngleChange(ang, { coalesce: false })}
                  className={`min-h-[36px] rounded-[8px] border text-[11px] font-semibold transition-colors ${
                    parsedGrad.angle === ang
                      ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                      : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)]'
                  }`}
                >
                  {ang}°
                </button>
              ))}
            </div>
          </div>

          {/* Preset Gradient Swatches */}
          <div className="space-y-1">
            <span className="block text-[11px] font-medium text-[var(--iqc-text-muted)]">
              Preset gradients
            </span>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
              {PRESET_GRADIENT_SWATCHES.map((preset) => {
                const css = toCssLinearGradient(preset);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    title={preset.label}
                    aria-label={`Apply ${preset.label} gradient`}
                    onClick={() => {
                      setActiveStopIndex(0);
                      onChange(css, { coalesce: false });
                    }}
                    className="h-9 w-full rounded-[8px] border border-white/30 shadow-xs transition-transform hover:scale-105 active:scale-95"
                    style={{ background: css }}
                  />
                );
              })}
            </div>
          </div>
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

      {/* 360° Full-Spectrum Hue Slider Bar (44px touch zone + -/+ step buttons + live degree pill) */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-[var(--iqc-text-muted)]">
            Hue spectrum
          </span>
          <span className="inline-flex items-center rounded-full border border-[var(--iqc-gold-border)]/50 bg-[var(--iqc-gold-bg)] px-2 py-0.5 tabular-nums text-[11px] font-semibold text-[var(--iqc-accent-text)]">
            {Math.round(hsv.h)}°
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={`Decrease ${label ? `${label} hue` : 'hue'}`}
            onClick={() => {
              const nextHue = (Math.round(hsv.h) - 5 + 360) % 360;
              emitColor({ h: nextHue, s: hsv.s, v: hsv.v }, false, true);
            }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text)] transition-all duration-150 hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)] active:scale-95"
          >
            <Minus className="h-4 w-4" />
          </button>

          <div className="relative flex h-11 min-w-0 flex-1 items-center touch-none">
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
              className="iqc-hue-slider absolute inset-0 h-11 w-full cursor-pointer appearance-none bg-transparent"
            />
          </div>

          <button
            type="button"
            aria-label={`Increase ${label ? `${label} hue` : 'hue'}`}
            onClick={() => {
              const nextHue = (Math.round(hsv.h) + 5) % 360;
              emitColor({ h: nextHue, s: hsv.s, v: hsv.v }, false, true);
            }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text)] transition-all duration-150 hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)] active:scale-95"
          >
            <Plus className="h-4 w-4" />
          </button>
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
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[var(--iqc-accent-text)] transition-all duration-150 hover:border-[var(--iqc-accent)] active:scale-95"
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

      {/* Editable & Pointer-Droppable Quick-Pick Swatches (8 Slots) */}
      <div>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] font-medium text-[var(--iqc-text-muted)]">
            Quick swatches
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                setIsEditMode((prev) => {
                  const next = !prev;
                  if (!next) setPendingPinColor(null);
                  return next;
                });
              }}
              aria-pressed={isEditMode}
              title="Toggle tap-to-assign swatch editing mode"
              className={`inline-flex min-h-[44px] items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition-all active:scale-95 ${
                isEditMode
                  ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
              }`}
            >
              <Pencil className="h-3 w-3" />
              {isEditMode ? 'Done Editing' : 'Edit Swatches'}
            </button>
            <button
              type="button"
              onClick={handleResetQuickSwatches}
              aria-label="Reset quick swatches to defaults"
              title="Restore default 8 quick swatches"
              className={`inline-flex min-h-[44px] items-center gap-1 rounded-full px-2.5 text-[11px] font-medium underline-offset-2 transition-all hover:text-[var(--iqc-accent-text)] hover:underline active:scale-95 ${
                isCustomSwatches
                  ? 'text-[var(--iqc-accent-text)]'
                  : 'text-[var(--iqc-text-muted)]'
              }`}
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>
        </div>

        {/* Tap-to-Pin Edit Swatches Helper Banner */}
        {isEditMode && (
          <div className="mb-1.5 flex items-center justify-between gap-2 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2.5 py-1.5 text-[11px] text-[var(--iqc-text)]">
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

        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8 sm:gap-1">
          {quickSwatches.map((hex, idx) => {
            const selected = normalizedValue.toLowerCase() === hex.toLowerCase();
            const isDropTarget = dragOverIndex === idx && pointerDrag?.isDragging;
            const isBeingDragged =
              pointerDrag?.isDragging &&
              pointerDrag.source === 'quick' &&
              pointerDrag.fromIndex === idx;
            const swatchLabel = getSwatchLabel(hex);

            return (
              <button
                key={`quick-slot-${idx}`}
                ref={(el) => {
                  quickSwatchRefs.current[idx] = el;
                }}
                type="button"
                title={
                  isEditMode
                    ? `Tap to save ${activeAssignHex} into Quick Swatch ${idx + 1}`
                    : `${swatchLabel} (${hex.toUpperCase()}) — Press & drag to reorder, or long-press / double-tap / right-click to save active color`
                }
                aria-label={
                  isEditMode
                    ? `Assign ${activeAssignHex} to quick swatch slot ${idx + 1}`
                    : `${swatchLabel} (${hex.toUpperCase()})`
                }
                onPointerDown={(e) => startSwatchPointerDrag(e, 'quick', hex, idx)}
                onPointerMove={handleSwatchPointerMove}
                onPointerUp={(e) => finishSwatchPointerDrag(e, false)}
                onPointerCancel={(e) => finishSwatchPointerDrag(e, true)}
                onClick={() => {
                  if (suppressClickRef.current) {
                    suppressClickRef.current = false;
                    return;
                  }
                  if (isEditMode) {
                    handleAssignQuickSwatch(idx, activeAssignHex);
                    setPendingPinColor(null);
                    return;
                  }
                  const now = Date.now();
                  const prevTap = lastTapRef.current;
                  if (
                    prevTap &&
                    prevTap.index === idx &&
                    now - prevTap.time <= DOUBLE_TAP_MS
                  ) {
                    lastTapRef.current = null;
                    handleAssignQuickSwatch(idx, prevTap.colorBeforeTap);
                    handleDirectPick(prevTap.colorBeforeTap, false);
                    return;
                  }
                  lastTapRef.current = {
                    index: idx,
                    time: now,
                    colorBeforeTap: latestHexRef.current,
                  };
                  triggerHaptic(6);
                  handleDirectPick(hex, false);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  clearLongPressTimer();
                  handleAssignQuickSwatch(idx, latestHexRef.current);
                }}
                className={`flex min-h-[44px] min-w-[44px] w-full touch-none select-none items-center justify-center rounded-full transition-transform duration-150 ${
                  isDropTarget
                    ? 'scale-115'
                    : isBeingDragged
                      ? 'scale-90 opacity-45'
                      : isEditMode
                        ? 'cursor-pointer hover:scale-110 active:scale-95'
                        : 'cursor-grab hover:scale-110 active:scale-95 active:cursor-grabbing'
                }`}
              >
                <span
                  className={`flex h-7 w-7 sm:h-6.5 sm:w-6.5 items-center justify-center rounded-full border transition-all duration-150 ${
                    isDropTarget
                      ? 'border-[#F5C542] ring-2 ring-[#F5C542] ring-offset-2 ring-offset-[var(--iqc-surface)] shadow-[0_0_16px_rgba(245,197,66,0.8)]'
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
                      className="h-3.5 w-3.5 stroke-[2.75]"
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
            'Drag Recent colors onto any swatch, drag to reorder, or long-press / double-tap to save current color.'
          )}
        </p>
      </div>

      {/* Recent Colors Row (Pointer-Draggable + 44px Touch Targets + Removable + Clear) */}
      {recentColors.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--iqc-divider)] pt-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[12px] font-medium text-[var(--iqc-text-muted)]">
              Recent
            </span>
            {onClearRecent && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  setPendingPinColor(null);
                  onClearRecent();
                }}
                aria-label="Clear all recent colors"
                className="inline-flex min-h-[44px] items-center rounded-full px-2.5 text-[11px] font-medium text-[var(--iqc-text-muted)] underline-offset-2 transition-all hover:text-[var(--iqc-accent-text)] hover:underline active:scale-95"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {recentColors.map((hex) => {
              const upper = hex.toUpperCase();
              const selected = normalizedValue.toLowerCase() === hex.toLowerCase();
              const isQueuedToPin =
                isEditMode &&
                pendingPinColor?.toLowerCase() === hex.toLowerCase();
              const isBeingDragged =
                pointerDrag?.isDragging &&
                pointerDrag.source === 'recent' &&
                pointerDrag.hex.toLowerCase() === hex.toLowerCase();

              return (
                <div
                  key={hex}
                  className="group relative flex h-11 w-11 items-center justify-center"
                >
                  <button
                    type="button"
                    title={
                      isEditMode
                        ? `Tap to select ${upper}, then tap any Quick swatch to save`
                        : `Recent color ${upper} — Tap to use or press & drag onto a Quick swatch to save`
                    }
                    aria-label={
                      isEditMode
                        ? `Select recent color ${upper} to pin to a quick swatch`
                        : `Use recent color ${upper}`
                    }
                    onPointerDown={(e) => startSwatchPointerDrag(e, 'recent', upper)}
                    onPointerMove={handleSwatchPointerMove}
                    onPointerUp={(e) => finishSwatchPointerDrag(e, false)}
                    onPointerCancel={(e) => finishSwatchPointerDrag(e, true)}
                    onClick={() => {
                      if (suppressClickRef.current) {
                        suppressClickRef.current = false;
                        return;
                      }
                      if (isEditMode) {
                        triggerHaptic(8);
                        setPendingPinColor(upper);
                        flashFeedback(`Selected ${upper} — now tap any Quick swatch slot`);
                        return;
                      }
                      triggerHaptic(6);
                      handleDirectPick(hex, false);
                    }}
                    className={`flex h-11 w-11 touch-none select-none cursor-grab items-center justify-center rounded-full transition-transform duration-150 hover:scale-110 active:scale-95 active:cursor-grabbing ${
                      isBeingDragged ? 'scale-90 opacity-45' : ''
                    }`}
                  >
                    <span
                      className={`h-6.5 w-6.5 rounded-full border transition-all duration-150 ${
                        isQueuedToPin
                          ? 'scale-110 border-[#F5C542] ring-2 ring-[#F5C542] ring-offset-2 ring-offset-[var(--iqc-surface)]'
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
                        triggerHaptic(8);
                        if (pendingPinColor?.toLowerCase() === hex.toLowerCase()) {
                          setPendingPinColor(null);
                        }
                        onRemoveRecent(hex);
                      }}
                      className={`absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface-elevated)] text-[var(--iqc-text)] shadow-xs transition-all duration-150 hover:border-[var(--iqc-oxblood-border)] hover:bg-[var(--iqc-oxblood)] hover:text-white active:scale-90 ${
                        isEditMode
                          ? 'opacity-100'
                          : 'opacity-0 focus:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100 [@media(pointer:coarse)]:opacity-100'
                      }`}
                    >
                      <X className="h-3 w-3 stroke-[2.75]" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Floating Color Pill Following Finger / Cursor During Pointer Drag */}
      {pointerDrag?.isDragging && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-[100] flex items-center gap-2 rounded-full border border-[#F5C542] bg-[#0F1C2E]/95 px-2.5 py-1.5 text-[11px] font-semibold text-[#FBF4E8] shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md"
          style={{
            transform: `translate3d(${pointerDrag.currentX}px, ${
              pointerDrag.currentY - (pointerDrag.pointerType === 'touch' ? 52 : 34)
            }px, 0) translateX(-50%)`,
          }}
        >
          <span
            className="h-4 w-4 shrink-0 rounded-full border border-white/50 shadow-xs"
            style={{ backgroundColor: pointerDrag.hex }}
          />
          <span className="font-mono tracking-wide">{pointerDrag.hex}</span>
          {dragOverIndex !== null && (
            <span className="rounded-full bg-[#F5C542]/20 px-1.5 py-0.5 text-[10px] text-[#F5C542]">
              Slot {dragOverIndex + 1}
            </span>
          )}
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
