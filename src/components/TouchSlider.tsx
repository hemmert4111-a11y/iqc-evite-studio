import { useState, type CSSProperties, type ReactNode } from 'react';
import { Minus, Plus } from 'lucide-react';

interface TouchSliderProps {
  id?: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  buttonStep?: number;
  valueLabel: string;
  onChange: (nextValue: number, options?: { coalesce?: boolean }) => void;
  onCommit?: (finalValue: number) => void;
  headerRight?: ReactNode;
  ariaLabel?: string;
  className?: string;
}

function roundToPrecision(val: number, step: number): number {
  const decimals = (step.toString().split('.')[1] ?? '').length;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export function TouchSlider({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  buttonStep,
  valueLabel,
  onChange,
  onCommit,
  headerRight,
  ariaLabel,
  className = '',
}: TouchSliderProps) {
  const [isDragging, setIsDragging] = useState(false);

  const clampedValue = Math.max(min, Math.min(max, value));
  const pct = max > min ? ((clampedValue - min) / (max - min)) * 100 : 0;
  const effectiveButtonStep = buttonStep ?? step;

  const handleStep = (direction: -1 | 1) => {
    const raw = clampedValue + direction * effectiveButtonStep;
    const next = Math.max(min, Math.min(max, roundToPrecision(raw, effectiveButtonStep)));
    if (next === clampedValue) return;
    onChange(next, { coalesce: false });
    onCommit?.(next);
  };

  return (
    <div className={className}>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label
            htmlFor={id}
            className="text-[12px] font-medium text-[var(--iqc-text)]"
          >
            {label}
          </label>
          <span className="inline-flex items-center rounded-full border border-[var(--iqc-gold-border)]/50 bg-[var(--iqc-gold-bg)] px-2 py-0.5 tabular-nums text-[11px] font-semibold text-[var(--iqc-accent-text)]">
            {valueLabel}
          </span>
        </div>
        {headerRight}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`Decrease ${ariaLabel ?? label}`}
          disabled={clampedValue <= min}
          onClick={() => handleStep(-1)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text)] transition-all duration-150 hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)] active:scale-95 disabled:opacity-40"
        >
          <Minus className="h-4 w-4" />
        </button>

        <div className="relative flex h-11 min-w-0 flex-1 items-center touch-none">
          <input
            id={id}
            type="range"
            min={min}
            max={max}
            step={step}
            value={clampedValue}
            aria-label={ariaLabel ?? label}
            onPointerDown={() => setIsDragging(true)}
            onPointerUp={(e) => {
              setIsDragging(false);
              onCommit?.(Number(e.currentTarget.value));
            }}
            onPointerCancel={() => setIsDragging(false)}
            onBlur={() => setIsDragging(false)}
            onChange={(e) => onChange(Number(e.target.value), { coalesce: true })}
            style={{ '--iqc-slider-pct': `${pct}%` } as CSSProperties}
            className={`iqc-range-slider ${isDragging ? 'is-dragging' : ''}`}
          />
        </div>

        <button
          type="button"
          aria-label={`Increase ${ariaLabel ?? label}`}
          disabled={clampedValue >= max}
          onClick={() => handleStep(1)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text)] transition-all duration-150 hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)] active:scale-95 disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
