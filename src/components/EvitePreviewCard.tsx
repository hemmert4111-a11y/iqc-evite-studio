import { forwardRef } from 'react';
import type { EviteDesign, EviteTemplate, TextBackdropMode } from '../types/evite';
import { getFontStyleOption } from '../data/templates';

interface EvitePreviewCardProps {
  design: EviteDesign;
  template: EviteTemplate;
  backdropMode: TextBackdropMode;
}

const WATERMARK_ROWS = Array.from({ length: 9 }, (_, i) => i);

export const EvitePreviewCard = forwardRef<HTMLDivElement, EvitePreviewCardProps>(
  function EvitePreviewCard({ design, template, backdropMode }, ref) {
    const fontOption = getFontStyleOption(design.fontStyle);

    const effectiveBackdrop =
      backdropMode === 'auto' ? template.recommendedBackdrop : backdropMode;

    const lightText = isLightColor(design.textColor);
    const showSoftPanel = effectiveBackdrop === 'soft';

    const titleSizeClass = fontOption.isScript
      ? 'text-[42px] sm:text-[48px] leading-[1.08]'
      : 'text-[28px] sm:text-[34px] leading-[1.15] font-semibold';

    return (
      <div
        ref={ref}
        onContextMenu={!design.isPaid ? (e) => e.preventDefault() : undefined}
        className={`relative aspect-[5/7] w-full max-w-[356px] overflow-hidden rounded-2xl bg-[#1F2937] shadow-[0_24px_60px_-15px_rgba(17,24,39,0.28)] ring-1 ring-black/10 ${
          !design.isPaid ? 'select-none' : ''
        }`}
      >
        {/* Background Canva Template */}
        <img
          src={template.imageUrl}
          alt={template.name}
          crossOrigin="anonymous"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Centered Custom Text Layer */}
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center p-7 sm:p-9">
          <div
            className={`flex w-full flex-col items-center text-center transition-[background-color,border-color] duration-200 ${
              showSoftPanel
                ? lightText
                  ? 'rounded-2xl border border-white/20 bg-black/52 px-6 py-8 backdrop-blur-[4px]'
                  : 'rounded-2xl border border-black/10 bg-white/80 px-6 py-8 backdrop-blur-[4px]'
                : 'px-3 py-4'
            }`}
            style={{
              color: design.textColor,
              textShadow: showSoftPanel
                ? 'none'
                : lightText
                  ? '0 2px 12px rgba(0,0,0,0.35)'
                  : '0 1px 8px rgba(255,255,255,0.45)',
            }}
          >
            {/* Event Title */}
            <h1
              className={`w-full break-words ${fontOption.titleTrackingClass ?? ''} ${titleSizeClass}`}
              style={{ fontFamily: fontOption.titleFontFamily }}
            >
              {design.title.trim() || 'Your Event Title'}
            </h1>

            {/* Subtle Decorative Divider */}
            <div
              className="my-5 h-px w-16 opacity-45"
              style={{ backgroundColor: design.textColor }}
            />

            {/* Date & Time */}
            {design.dateTime.trim() && (
              <p
                className="w-full break-words text-[15px] sm:text-[16px] font-medium leading-snug"
                style={{ fontFamily: fontOption.bodyFontFamily }}
              >
                {design.dateTime}
              </p>
            )}

            {/* Location / Address */}
            {design.location.trim() && (
              <p
                className="mt-2.5 w-full break-words text-[14px] sm:text-[15px] leading-relaxed opacity-90"
                style={{ fontFamily: fontOption.bodyFontFamily }}
              >
                {design.location}
              </p>
            )}

            {/* Additional Details / RSVP Note */}
            {design.details.trim() && (
              <p
                className="mt-5 w-full max-w-[28ch] break-words text-[13px] sm:text-[14px] leading-relaxed opacity-85"
                style={{ fontFamily: fontOption.bodyFontFamily }}
              >
                {design.details}
              </p>
            )}
          </div>
        </div>

        {/* Locked State: Repeating Diagonal Watermark Overlay */}
        {!design.isPaid && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 select-none overflow-hidden"
          >
            <div className="absolute -inset-[45%] flex flex-col justify-center gap-9 -rotate-[32deg]">
              {WATERMARK_ROWS.map((row) => (
                <div
                  key={row}
                  className="flex shrink-0 items-center justify-center gap-8 whitespace-nowrap"
                  style={{
                    transform: row % 2 === 0 ? 'translateX(-28px)' : 'translateX(28px)',
                  }}
                >
                  {Array.from({ length: 4 }, (_, col) => (
                    <span
                      key={col}
                      className="text-[12px] font-bold tracking-[0.22em] text-white/55 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]"
                    >
                      PREVIEW ONLY • UNLOCK TO DOWNLOAD
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }
);

function isLightColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55;
}
