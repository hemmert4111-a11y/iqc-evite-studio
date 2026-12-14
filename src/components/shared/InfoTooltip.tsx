import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info } from 'lucide-react';

export interface InfoTooltipBullet {
  label: string;
  text: string;
}

interface InfoTooltipProps {
  ariaLabel: string;
  title?: string;
  description: string;
  bullets?: InfoTooltipBullet[];
  dataTestId?: string;
}

export function InfoTooltip({
  ariaLabel,
  title,
  description,
  bullets,
  dataTestId,
}: InfoTooltipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    placement: 'top' | 'bottom';
  }>({ top: 0, left: 0, placement: 'top' });

  const buttonRef = useRef<HTMLButtonElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const tooltipId = useId();

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const tooltipW = Math.min(300, window.innerWidth - 24);
    const estH = tooltipRef.current?.offsetHeight || (bullets?.length ? 210 : 88);
    const gap = 8;

    const spaceAbove = rect.top;
    const spaceBelow = window.innerHeight - rect.bottom;
    const placement: 'top' | 'bottom' =
      spaceAbove >= estH + gap || spaceAbove >= spaceBelow ? 'top' : 'bottom';

    const top =
      placement === 'top'
        ? Math.max(12, rect.top - estH - gap)
        : Math.min(window.innerHeight - estH - 12, rect.bottom + gap);

    const idealLeft = rect.left + rect.width / 2 - tooltipW / 2;
    const left = Math.max(12, Math.min(window.innerWidth - tooltipW - 12, idealLeft));

    setCoords({ top, left, placement });
  }, [bullets?.length]);

  const openNow = useCallback(() => {
    clearCloseTimer();
    setIsOpen(true);
  }, [clearCloseTimer]);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setIsOpen(false);
    }, 130);
  }, [clearCloseTimer]);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();
    // Re-measure once portal mounts so height is exact
    const raf = window.requestAnimationFrame(updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        buttonRef.current?.blur();
      }
    };

    const handleOutsidePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        !buttonRef.current?.contains(target) &&
        !tooltipRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handleOutsidePointerDown);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => clearCloseTimer, [clearCloseTimer]);

  return (
    <span className="relative inline-flex shrink-0 items-center">
      <button
        ref={buttonRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-describedby={isOpen ? tooltipId : undefined}
        data-info-tooltip-trigger={dataTestId || ariaLabel}
        onMouseEnter={openNow}
        onMouseLeave={scheduleClose}
        onFocus={openNow}
        onBlur={scheduleClose}
        onClick={(e) => {
          e.stopPropagation();
          clearCloseTimer();
          setIsOpen((prev) => !prev);
        }}
        className={`inline-flex h-6 w-6 items-center justify-center rounded-full border transition-colors duration-150 focus:outline-none ${
          isOpen
            ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
            : 'border-[var(--iqc-border)] bg-[var(--iqc-surface)]/80 text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-gold-bg)] hover:text-[var(--iqc-accent-text)]'
        }`}
      >
        <Info className="h-3.5 w-3.5" />
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={tooltipRef}
            id={tooltipId}
            role="tooltip"
            data-info-tooltip-popover={dataTestId || ariaLabel}
            onMouseEnter={openNow}
            onMouseLeave={scheduleClose}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: 'min(300px, calc(100vw - 24px))',
            }}
            className="z-[95] rounded-[14px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)] p-3.5 text-left shadow-[0_18px_40px_-14px_rgba(0,0,0,0.55)] ring-1 ring-black/10 transition-opacity duration-150"
          >
            {title && (
              <p className="mb-1 text-[12.5px] font-semibold leading-snug text-[var(--iqc-accent-text)]">
                {title}
              </p>
            )}
            <p className="text-[12px] leading-relaxed text-[var(--iqc-text)]">
              {description}
            </p>
            {bullets && bullets.length > 0 && (
              <ul className="mt-2 space-y-1.5 border-t border-[var(--iqc-divider)] pt-2 text-[11.5px] leading-snug text-[var(--iqc-text-muted)]">
                {bullets.map((item) => (
                  <li key={item.label} className="flex items-start gap-1.5">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--iqc-accent)]"
                    />
                    <span>
                      <strong className="font-semibold text-[var(--iqc-text)]">
                        {item.label}:
                      </strong>{' '}
                      {item.text}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>,
          document.body
        )}
    </span>
  );
}
