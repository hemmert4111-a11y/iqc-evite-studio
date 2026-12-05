import { forwardRef, useRef } from 'react';
import type {
  EviteDesign,
  EviteTemplate,
  PlacedElement,
  TextBackdropMode,
} from '../types/evite';
import { getFontStyleOption } from '../data/templates';
import { getStickerById } from '../data/stickers';

interface EvitePreviewCardProps {
  design: EviteDesign;
  template: EviteTemplate;
  backdropMode: TextBackdropMode;
  selectedElementUid: string | null;
  isExporting?: boolean;
  onSelectElement: (uid: string | null) => void;
  onMoveElement: (uid: string, x: number, y: number) => void;
}

const WATERMARK_ROWS = Array.from({ length: 11 }, (_, i) => i);

export const EvitePreviewCard = forwardRef<HTMLDivElement, EvitePreviewCardProps>(
  function EvitePreviewCard(
    {
      design,
      template,
      backdropMode,
      selectedElementUid,
      isExporting = false,
      onSelectElement,
      onMoveElement,
    },
    ref
  ) {
    const { styleConfig } = design;
    const headlineFont = getFontStyleOption(design.fontStyle);
    const bodyFont = getFontStyleOption(styleConfig.bodyFontStyle);

    const dragStateRef = useRef<{
      uid: string;
      containerRect: DOMRect;
      offsetX: number;
      offsetY: number;
    } | null>(null);

    const effectiveBackdrop =
      backdropMode === 'auto' ? template.recommendedBackdrop : backdropMode;

    const lightHeadline = isLightColor(styleConfig.headlineColor);
    const showSoftPanel = effectiveBackdrop === 'soft';

    const aspectClass =
      styleConfig.aspectRatio === '9:16'
        ? 'aspect-[9/16] max-w-[310px]'
        : 'aspect-[5/7] max-w-[376px]';

    const baseTitlePx = headlineFont.isScript ? 44 : 31;
    const computedTitlePx = Math.round((baseTitlePx * styleConfig.titleSize) / 100);
    const computedBodyPx = Math.round((15 * styleConfig.bodySize) / 100);
    const computedSubPx = Math.round((13.5 * styleConfig.bodySize) / 100);

    const getTitleEffectStyle = (): React.CSSProperties => {
      if (styleConfig.textEffect === 'gold') {
        return {
          backgroundImage:
            'linear-gradient(135deg, #FFF3C4 0%, #DFB94C 32%, #A67C1E 62%, #F6DF8C 100%)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
          filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.35))',
        };
      }
      if (styleConfig.textEffect === 'shadow') {
        return {
          color: styleConfig.headlineColor,
          textShadow: '0 4px 14px rgba(0,0,0,0.55), 0 1px 3px rgba(0,0,0,0.45)',
        };
      }
      return {
        color: styleConfig.headlineColor,
        textShadow: showSoftPanel
          ? 'none'
          : lightHeadline
            ? '0 2px 12px rgba(0,0,0,0.35)'
            : '0 1px 8px rgba(255,255,255,0.45)',
      };
    };

    const bodyEffectShadow =
      styleConfig.textEffect === 'shadow'
        ? '0 2px 8px rgba(0,0,0,0.5)'
        : showSoftPanel
          ? 'none'
          : isLightColor(styleConfig.bodyColor)
            ? '0 1px 8px rgba(0,0,0,0.35)'
            : '0 1px 6px rgba(255,255,255,0.4)';

    const handleStickerPointerDown = (
      e: React.PointerEvent<HTMLDivElement>,
      el: PlacedElement
    ) => {
      e.stopPropagation();
      const cardEl = e.currentTarget.closest('[data-evite-canvas="true"]') as HTMLElement | null;
      if (!cardEl) return;
      const rect = cardEl.getBoundingClientRect();
      const pointerX = ((e.clientX - rect.left) / rect.width) * 100;
      const pointerY = ((e.clientY - rect.top) / rect.height) * 100;

      onSelectElement(el.uid);
      dragStateRef.current = {
        uid: el.uid,
        containerRect: rect,
        offsetX: pointerX - el.x,
        offsetY: pointerY - el.y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handleStickerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag) return;
      const { containerRect, uid, offsetX, offsetY } = drag;
      const rawX = ((e.clientX - containerRect.left) / containerRect.width) * 100 - offsetX;
      const rawY = ((e.clientY - containerRect.top) / containerRect.height) * 100 - offsetY;
      const clampedX = Math.max(4, Math.min(96, Math.round(rawX * 10) / 10));
      const clampedY = Math.max(4, Math.min(96, Math.round(rawY * 10) / 10));
      onMoveElement(uid, clampedX, clampedY);
    };

    const handleStickerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragStateRef.current) {
        dragStateRef.current = null;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      }
    };

    const titleText = design.title.trim() || 'Your Event Title';

    return (
      <div
        ref={ref}
        data-evite-canvas="true"
        onClick={() => onSelectElement(null)}
        onContextMenu={!design.isPaid ? (e) => e.preventDefault() : undefined}
        className={`relative w-full overflow-hidden rounded-2xl bg-[#1F2937] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)] ring-1 ring-black/15 transition-[max-width] duration-200 ${aspectClass} ${
          !design.isPaid ? 'select-none' : ''
        }`}
      >
        {/* Background Template Image (crossOrigin="anonymous" for CORS-safe 3x PNG export) */}
        <img
          src={template.imageUrl}
          alt={template.name}
          crossOrigin="anonymous"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Background Dimmer / Overlay (0% - 50%) */}
        {styleConfig.bgDimmer > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[2]"
            style={{ backgroundColor: `rgba(0, 0, 0, ${styleConfig.bgDimmer / 100})` }}
          />
        )}

        {/* Decorative Border Frame Layer */}
        {styleConfig.borderFrame !== 'none' && (
          <DecorativeBorderFrame
            style={styleConfig.borderFrame}
            color={styleConfig.frameColor || styleConfig.accentColor}
          />
        )}

        {/* Custom Text Layer */}
        <div
          className="relative z-10 flex h-full w-full flex-col items-center justify-center p-6 sm:p-8"
          style={{
            transform: `translateY(${styleConfig.verticalOffset}px)`,
          }}
        >
          <div
            className={`w-full transition-[background-color,border-color] duration-200 ${
              showSoftPanel
                ? lightHeadline
                  ? 'rounded-2xl border border-white/20 bg-black/52 px-5 py-7 backdrop-blur-[4px]'
                  : 'rounded-2xl border border-black/10 bg-white/82 px-5 py-7 backdrop-blur-[4px]'
                : 'px-2 py-3'
            }`}
          >
            {/* Layout 1: Classic Centered */}
            {styleConfig.layoutPreset === 'classic' && (
              <div className="flex flex-col items-center text-center">
                <h1
                  className={`w-full break-words font-semibold ${headlineFont.titleTrackingClass ?? ''}`}
                  style={{
                    fontFamily: headlineFont.titleFontFamily,
                    fontSize: `${computedTitlePx}px`,
                    lineHeight: headlineFont.isScript ? 1.12 : 1.16,
                    letterSpacing: `${styleConfig.letterSpacing}em`,
                    ...getTitleEffectStyle(),
                  }}
                >
                  {titleText}
                </h1>

                <div
                  className="my-4 h-px w-16 opacity-65"
                  style={{ backgroundColor: styleConfig.accentColor }}
                />

                {design.dateTime.trim() && (
                  <p
                    className="w-full break-words font-medium"
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${computedBodyPx}px`,
                      lineHeight: styleConfig.lineHeight,
                      color: styleConfig.bodyColor,
                      textShadow: bodyEffectShadow,
                    }}
                  >
                    {design.dateTime}
                  </p>
                )}

                {design.location.trim() && (
                  <p
                    className="mt-2 w-full break-words opacity-92"
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${computedSubPx}px`,
                      lineHeight: styleConfig.lineHeight,
                      color: styleConfig.bodyColor,
                      textShadow: bodyEffectShadow,
                    }}
                  >
                    {design.location}
                  </p>
                )}

                {design.details.trim() && (
                  <p
                    className="mt-4 w-full max-w-[28ch] break-words opacity-85"
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                      lineHeight: styleConfig.lineHeight,
                      color: styleConfig.bodyColor,
                      textShadow: bodyEffectShadow,
                    }}
                  >
                    {design.details}
                  </p>
                )}
              </div>
            )}

            {/* Layout 2: Editorial Split (2-column date on left, location on right with vertical divider) */}
            {styleConfig.layoutPreset === 'editorial-split' && (
              <div className="flex flex-col items-center text-center">
                <h1
                  className={`w-full break-words font-semibold ${headlineFont.titleTrackingClass ?? ''}`}
                  style={{
                    fontFamily: headlineFont.titleFontFamily,
                    fontSize: `${computedTitlePx}px`,
                    lineHeight: headlineFont.isScript ? 1.12 : 1.15,
                    letterSpacing: `${styleConfig.letterSpacing}em`,
                    ...getTitleEffectStyle(),
                  }}
                >
                  {titleText}
                </h1>

                <div
                  className="my-4 h-px w-full opacity-45"
                  style={{ backgroundColor: styleConfig.accentColor }}
                />

                <div className="grid w-full grid-cols-[1fr_1px_1fr] items-center gap-3 text-center">
                  <div className="px-1">
                    <div
                      className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] opacity-80"
                      style={{ color: styleConfig.accentColor }}
                    >
                      When
                    </div>
                    <p
                      className="break-words font-medium"
                      style={{
                        fontFamily: bodyFont.bodyFontFamily,
                        fontSize: `${computedSubPx}px`,
                        lineHeight: styleConfig.lineHeight,
                        color: styleConfig.bodyColor,
                        textShadow: bodyEffectShadow,
                      }}
                    >
                      {design.dateTime || 'Date & Time'}
                    </p>
                  </div>

                  <div
                    className="h-14 w-px opacity-55"
                    style={{ backgroundColor: styleConfig.accentColor }}
                  />

                  <div className="px-1">
                    <div
                      className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] opacity-80"
                      style={{ color: styleConfig.accentColor }}
                    >
                      Where
                    </div>
                    <p
                      className="break-words font-medium"
                      style={{
                        fontFamily: bodyFont.bodyFontFamily,
                        fontSize: `${computedSubPx}px`,
                        lineHeight: styleConfig.lineHeight,
                        color: styleConfig.bodyColor,
                        textShadow: bodyEffectShadow,
                      }}
                    >
                      {design.location || 'Location'}
                    </p>
                  </div>
                </div>

                {design.details.trim() && (
                  <p
                    className="mt-4 w-full border-t pt-3 text-center opacity-88"
                    style={{
                      borderColor: `${styleConfig.accentColor}55`,
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                      lineHeight: styleConfig.lineHeight,
                      color: styleConfig.bodyColor,
                      textShadow: bodyEffectShadow,
                    }}
                  >
                    {design.details}
                  </p>
                )}
              </div>
            )}

            {/* Layout 3: Modern Left-Aligned */}
            {styleConfig.layoutPreset === 'modern-left' && (
              <div
                className="flex flex-col items-start border-l-2 pl-4 text-left"
                style={{ borderColor: styleConfig.accentColor }}
              >
                <h1
                  className={`w-full break-words font-semibold ${headlineFont.titleTrackingClass ?? ''}`}
                  style={{
                    fontFamily: headlineFont.titleFontFamily,
                    fontSize: `${computedTitlePx}px`,
                    lineHeight: headlineFont.isScript ? 1.12 : 1.12,
                    letterSpacing: `${styleConfig.letterSpacing}em`,
                    ...getTitleEffectStyle(),
                  }}
                >
                  {titleText}
                </h1>

                {design.dateTime.trim() && (
                  <p
                    className="mt-4 w-full break-words font-semibold"
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${computedBodyPx}px`,
                      lineHeight: styleConfig.lineHeight,
                      color: styleConfig.bodyColor,
                      textShadow: bodyEffectShadow,
                    }}
                  >
                    {design.dateTime}
                  </p>
                )}

                {design.location.trim() && (
                  <p
                    className="mt-1.5 w-full break-words opacity-90"
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${computedSubPx}px`,
                      lineHeight: styleConfig.lineHeight,
                      color: styleConfig.bodyColor,
                      textShadow: bodyEffectShadow,
                    }}
                  >
                    {design.location}
                  </p>
                )}

                {design.details.trim() && (
                  <p
                    className="mt-4 w-full break-words opacity-82"
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                      lineHeight: styleConfig.lineHeight,
                      color: styleConfig.bodyColor,
                      textShadow: bodyEffectShadow,
                    }}
                  >
                    {design.details}
                  </p>
                )}
              </div>
            )}

            {/* Layout 4: Arched Header (Curved SVG Title) */}
            {styleConfig.layoutPreset === 'arched-header' && (
              <div className="flex flex-col items-center text-center">
                <svg
                  viewBox="0 0 320 115"
                  className="mb-1 w-full max-w-[300px] overflow-visible"
                  aria-label={titleText}
                >
                  <defs>
                    <path
                      id="evite-title-arc"
                      d="M 22 98 A 145 110 0 0 1 298 98"
                      fill="none"
                    />
                    <linearGradient id="evite-gold-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#FFF3C4" />
                      <stop offset="40%" stopColor="#DFB94C" />
                      <stop offset="70%" stopColor="#A67C1E" />
                      <stop offset="100%" stopColor="#F6DF8C" />
                    </linearGradient>
                  </defs>
                  <text
                    fill={
                      styleConfig.textEffect === 'gold'
                        ? 'url(#evite-gold-grad)'
                        : styleConfig.headlineColor
                    }
                    style={{
                      fontFamily: headlineFont.titleFontFamily,
                      fontSize: `${Math.min(34, Math.max(18, Math.round(computedTitlePx * 0.82)))}px`,
                      fontWeight: 600,
                      letterSpacing: `${styleConfig.letterSpacing}em`,
                      filter:
                        styleConfig.textEffect === 'shadow'
                          ? 'drop-shadow(0 3px 6px rgba(0,0,0,0.55))'
                          : undefined,
                    }}
                  >
                    <textPath
                      href="#evite-title-arc"
                      startOffset="50%"
                      textAnchor="middle"
                    >
                      {titleText}
                    </textPath>
                  </text>
                </svg>

                <div
                  className="mb-3 h-px w-14 opacity-65"
                  style={{ backgroundColor: styleConfig.accentColor }}
                />

                {design.dateTime.trim() && (
                  <p
                    className="w-full break-words font-medium"
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${computedBodyPx}px`,
                      lineHeight: styleConfig.lineHeight,
                      color: styleConfig.bodyColor,
                      textShadow: bodyEffectShadow,
                    }}
                  >
                    {design.dateTime}
                  </p>
                )}

                {design.location.trim() && (
                  <p
                    className="mt-2 w-full break-words opacity-92"
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${computedSubPx}px`,
                      lineHeight: styleConfig.lineHeight,
                      color: styleConfig.bodyColor,
                      textShadow: bodyEffectShadow,
                    }}
                  >
                    {design.location}
                  </p>
                )}

                {design.details.trim() && (
                  <p
                    className="mt-4 w-full max-w-[26ch] break-words opacity-85"
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                      lineHeight: styleConfig.lineHeight,
                      color: styleConfig.bodyColor,
                      textShadow: bodyEffectShadow,
                    }}
                  >
                    {design.details}
                  </p>
                )}
              </div>
            )}

            {/* Layout 5: Ticket / Boarding Pass */}
            {styleConfig.layoutPreset === 'ticket' && (
              <div
                className="relative w-full rounded-xl border px-4 py-5 text-center"
                style={{
                  borderColor: styleConfig.accentColor,
                  backgroundColor: lightHeadline
                    ? 'rgba(15, 28, 46, 0.36)'
                    : 'rgba(255, 253, 248, 0.72)',
                }}
              >
                <div
                  className="mb-2 text-[10px] font-semibold uppercase tracking-[0.24em]"
                  style={{ color: styleConfig.accentColor }}
                >
                  Admit One • Official Invitation
                </div>

                <h1
                  className={`w-full break-words font-semibold ${headlineFont.titleTrackingClass ?? ''}`}
                  style={{
                    fontFamily: headlineFont.titleFontFamily,
                    fontSize: `${Math.round(computedTitlePx * 0.92)}px`,
                    lineHeight: headlineFont.isScript ? 1.12 : 1.15,
                    letterSpacing: `${styleConfig.letterSpacing}em`,
                    ...getTitleEffectStyle(),
                  }}
                >
                  {titleText}
                </h1>

                {/* Perforated Ticket Divider */}
                <div className="my-4 flex items-center gap-2">
                  <div
                    className="h-px flex-1 border-t border-dashed opacity-75"
                    style={{ borderColor: styleConfig.accentColor }}
                  />
                </div>

                <div className="space-y-1.5">
                  {design.dateTime.trim() && (
                    <p
                      className="break-words font-semibold"
                      style={{
                        fontFamily: bodyFont.bodyFontFamily,
                        fontSize: `${computedSubPx}px`,
                        lineHeight: styleConfig.lineHeight,
                        color: styleConfig.bodyColor,
                      }}
                    >
                      {design.dateTime}
                    </p>
                  )}
                  {design.location.trim() && (
                    <p
                      className="break-words opacity-90"
                      style={{
                        fontFamily: bodyFont.bodyFontFamily,
                        fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                        lineHeight: styleConfig.lineHeight,
                        color: styleConfig.bodyColor,
                      }}
                    >
                      {design.location}
                    </p>
                  )}
                  {design.details.trim() && (
                    <p
                      className="pt-2 text-[11px] uppercase tracking-[0.12em] opacity-80"
                      style={{
                        fontFamily: bodyFont.bodyFontFamily,
                        color: styleConfig.bodyColor,
                      }}
                    >
                      {design.details}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Interactive Placed SVG Elements / Stickers Layer */}
        <div className="pointer-events-none absolute inset-0 z-[15]">
          {styleConfig.elements.map((el) => {
            const def = getStickerById(el.stickerId);
            if (!def) return null;
            const isSelected = !isExporting && selectedElementUid === el.uid;
            return (
              <div
                key={el.uid}
                role="button"
                tabIndex={0}
                aria-label={`${def.label} element. Drag to move.`}
                onPointerDown={(e) => handleStickerPointerDown(e, el)}
                onPointerMove={handleStickerPointerMove}
                onPointerUp={handleStickerPointerUp}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectElement(el.uid);
                }}
                className={`pointer-events-auto absolute touch-none cursor-grab active:cursor-grabbing ${
                  isSelected
                    ? 'rounded-lg ring-2 ring-[#C8A23A] ring-offset-2 ring-offset-transparent'
                    : ''
                }`}
                style={{
                  left: `${el.x}%`,
                  top: `${el.y}%`,
                  width: `${def.defaultWidth}px`,
                  color: el.color,
                  opacity: el.opacity,
                  transform: `translate(-50%, -50%) scale(${el.scale}) rotate(${el.rotation}deg)`,
                }}
              >
                <svg
                  viewBox={def.viewBox}
                  className="block h-auto w-full overflow-visible"
                  dangerouslySetInnerHTML={{ __html: def.svgMarkup }}
                />
              </div>
            );
          })}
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

function DecorativeBorderFrame({
  style,
  color,
}: {
  style: 'solid' | 'double' | 'corners';
  color: string;
}) {
  if (style === 'solid') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3.5 z-[5] rounded-xl border-2"
        style={{ borderColor: color, opacity: 0.85 }}
      />
    );
  }

  if (style === 'double') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-3 z-[5]">
        <div
          className="h-full w-full rounded-xl border"
          style={{ borderColor: color, opacity: 0.85 }}
        />
        <div
          className="absolute inset-1.5 rounded-[9px] border"
          style={{ borderColor: color, opacity: 0.6 }}
        />
      </div>
    );
  }

  // Corner Brackets
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-4 z-[5]">
      <span
        className="absolute left-0 top-0 h-7 w-7 border-l-2 border-t-2"
        style={{ borderColor: color }}
      />
      <span
        className="absolute right-0 top-0 h-7 w-7 border-r-2 border-t-2"
        style={{ borderColor: color }}
      />
      <span
        className="absolute bottom-0 left-0 h-7 w-7 border-b-2 border-l-2"
        style={{ borderColor: color }}
      />
      <span
        className="absolute bottom-0 right-0 h-7 w-7 border-b-2 border-r-2"
        style={{ borderColor: color }}
      />
    </div>
  );
}

function isLightColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55;
}
