import { useEffect, useRef, useState } from 'react';
import { Check, Pipette } from 'lucide-react';

export interface QuickSwatch {
  label: string;
  hex: string;
}

export const SPECTRUM_QUICK_SWATCHES: QuickSwatch[] = [
  { label: 'Gold Foil', hex: '#D4AF37' },
  { label: 'Champagne', hex: '#F3D89B' },
  { label: 'Charcoal', hex: '#18181B' },
  { label: 'Ivory', hex: '#FFFDF8' },
  { label: 'Emerald', hex: '#1B4D3E' },
  { label: 'Burgundy', hex: '#782230' },
  { label: 'Navy', hex: '#0F1C2E' },
  { label: 'Blush', hex: '#E8B4B8' },
];

interface SpectrumColorPickerProps {
  value: string;
  onChange: (hex: string, options?: { coalesce?: boolean }) => void;
  recentColors: string[];
  onRecordRecent: (hex: string) => void;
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
  label,
  compact = false,
}: SpectrumColorPickerProps) {
  const normalizedValue = normalizeHex(value) ?? '#D4AF37';
  const [hsv, setHsv] = useState<HsvColor>(() => hexToHsv(normalizedValue));
  const [hexDraft, setHexDraft] = useState<string>(normalizedValue.toUpperCase());

  const svBoxRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const latestHexRef = useRef(normalizedValue);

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

      {/* Quick-Pick Swatches */}
      <div>
        <span className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]">
          Quick swatches
        </span>
        <div className="grid grid-cols-8 gap-1">
          {SPECTRUM_QUICK_SWATCHES.map((swatch) => {
            const selected =
              normalizedValue.toLowerCase() === swatch.hex.toLowerCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                title={`${swatch.label} (${swatch.hex})`}
                aria-label={`${swatch.label} (${swatch.hex})`}
                onClick={() => handleDirectPick(swatch.hex, false)}
                className="flex h-11 w-full items-center justify-center rounded-full transition-transform duration-150 hover:scale-110"
              >
                <span
                  className={`flex h-6.5 w-6.5 items-center justify-center rounded-full border ${
                    selected
                      ? 'border-[var(--iqc-accent)] ring-2 ring-[var(--iqc-accent)] ring-offset-2 ring-offset-[var(--iqc-surface)]'
                      : 'border-[var(--iqc-border-strong)]'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                >
                  {selected && (
                    <Check
                      className="h-3 w-3 stroke-[2.75]"
                      style={{
                        color: isLightHex(swatch.hex) ? '#0F1C2E' : '#FBF4E8',
                      }}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Colors Row (Last 5 picked in session) */}
      {recentColors.length > 0 && (
        <div className="flex items-center justify-between gap-2 border-t border-[var(--iqc-divider)] pt-2">
          <span className="text-[12px] font-medium text-[var(--iqc-text-muted)]">
            Recent
          </span>
          <div className="flex items-center gap-1">
            {recentColors.map((hex) => {
              const selected = normalizedValue.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  title={`Recent color ${hex.toUpperCase()}`}
                  aria-label={`Use recent color ${hex.toUpperCase()}`}
                  onClick={() => handleDirectPick(hex, false)}
                  className="flex h-10 w-10 items-center justify-center rounded-full transition-transform duration-150 hover:scale-110"
                >
                  <span
                    className={`h-6 w-6 rounded-full border ${
                      selected
                        ? 'border-[var(--iqc-accent)] ring-2 ring-[var(--iqc-accent)] ring-offset-1 ring-offset-[var(--iqc-surface)]'
                        : 'border-[var(--iqc-border-strong)]'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                </button>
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
