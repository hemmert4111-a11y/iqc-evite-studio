import { useRef, useState } from 'react';
import type { EviteDesign } from '../types/evite';
import { getFontStyleOption } from '../data/templates';
import {
  getFallbackSolidColor,
  isGradientValue,
  parseColorGradient,
  toCssLinearGradient,
} from '../utils/colorGradients';
import {
  applyMagneticCenterSnap,
  clampTextOffset,
  formatTextOffsetPercent,
} from '../utils/textPositioning';
import {
  computeElementBackdropCss,
  computeElementTextCss,
  isMetallicFoilFinish,
  resolveTextElementStyle,
  TEXT_ELEMENT_ROLES,
  UNLINKED_FOIL_GRADIENTS,
  type TextElementRole,
  type TextElementStyle,
} from '../utils/textElements';
import {
  buildTextSuiteCss,
  resolveHiddenFields,
  resolveTextTargetStyle,
} from '../utils/textSuitePresets';

interface UnlinkedTextLayerProps {
  design: EviteDesign;
  activeRole: TextElementRole;
  isExporting: boolean;
  hideBackgroundForOverlayCapture: boolean;
  isStoryAspect: boolean;
  onSelectRole?: (role: TextElementRole) => void;
  onUpdateElementStyle?: (
    role: TextElementRole,
    patch: Partial<TextElementStyle>,
    options?: { coalesce?: boolean; record?: boolean }
  ) => void;
}

export function UnlinkedTextLayer({
  design,
  activeRole,
  isExporting,
  hideBackgroundForOverlayCapture,
  isStoryAspect,
  onSelectRole,
  onUpdateElementStyle,
}: UnlinkedTextLayerProps) {
  const canInteract =
    !isExporting &&
    !hideBackgroundForOverlayCapture &&
    Boolean(onUpdateElementStyle);

  const [dragUi, setDragUi] = useState<{
    active: boolean;
    role: TextElementRole | null;
    snappedX: boolean;
    snappedY: boolean;
    x: number;
    y: number;
  }>({
    active: false,
    role: null,
    snappedX: false,
    snappedY: false,
    x: 0,
    y: 0,
  });

  const dragRef = useRef<{
    role: TextElementRole;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startOffsetX: number;
    startOffsetY: number;
    cardRect: DOMRect;
    hasMoved: boolean;
    recordedHistory: boolean;
  } | null>(null);

  const handlePointerDown = (
    role: TextElementRole,
    style: TextElementStyle,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!canInteract || !onUpdateElementStyle) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();

    onSelectRole?.(role);

    const canvasEl = e.currentTarget.closest('[data-evite-canvas="true"]');
    if (!canvasEl) return;
    const cardRect = canvasEl.getBoundingClientRect();
    if (cardRect.width <= 0 || cardRect.height <= 0) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if unsupported
    }

    dragRef.current = {
      role,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startOffsetX: style.offsetX,
      startOffsetY: style.offsetY,
      cardRect,
      hasMoved: false,
      recordedHistory: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || e.pointerId !== drag.pointerId || !onUpdateElementStyle) return;
    e.stopPropagation();

    const dxPx = e.clientX - drag.startClientX;
    const dyPx = e.clientY - drag.startClientY;
    if (!drag.hasMoved && Math.hypot(dxPx, dyPx) < 2.5) return;
    drag.hasMoved = true;

    const rawX = clampTextOffset(
      drag.startOffsetX + (dxPx / drag.cardRect.width) * 100
    );
    const rawY = clampTextOffset(
      drag.startOffsetY + (dyPx / drag.cardRect.height) * 100
    );
    const snapped = applyMagneticCenterSnap(rawX, rawY);

    setDragUi({
      active: true,
      role: drag.role,
      snappedX: snapped.snappedX,
      snappedY: snapped.snappedY,
      x: snapped.x,
      y: snapped.y,
    });

    const shouldRecord = !drag.recordedHistory;
    drag.recordedHistory = true;
    onUpdateElementStyle(
      drag.role,
      { offsetX: snapped.x, offsetY: snapped.y },
      { record: shouldRecord }
    );
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || e.pointerId !== drag.pointerId) return;
    e.stopPropagation();

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    dragRef.current = null;
    setDragUi((prev) =>
      prev.active
        ? { ...prev, active: false, role: null, snappedX: false, snappedY: false }
        : prev
    );
  };

  const hiddenFields = resolveHiddenFields(design.styleConfig);
  const titleText = hiddenFields.title ? '' : (design.title.trim() || 'Your Event Title');
  const dateText = hiddenFields.dateTime ? '' : design.dateTime.trim();
  const locationText = hiddenFields.location ? '' : design.location.trim();
  const detailsText = hiddenFields.details ? '' : design.details.trim();
  const activeDragMeta = dragUi.role
    ? TEXT_ELEMENT_ROLES.find((r) => r.id === dragUi.role)
    : null;

  const getAccentRuleStyle = (accentStyle: TextElementStyle): React.CSSProperties => {
    if (isMetallicFoilFinish(accentStyle.textFinish)) {
      const foilKey = accentStyle.textFinish as 'gold' | 'rose-gold' | 'silver';
      return { backgroundImage: UNLINKED_FOIL_GRADIENTS[foilKey] };
    }
    if (isGradientValue(accentStyle.color)) {
      const parsed = parseColorGradient(accentStyle.color);
      if (parsed) return { backgroundImage: toCssLinearGradient(parsed) };
    }
    return {
      backgroundColor: getFallbackSolidColor(accentStyle.color, '#9E7B2F'),
    };
  };

  const renderLayerContent = (
    role: TextElementRole,
    style: TextElementStyle
  ) => {
    const fontOption = getFontStyleOption(style.fontFamily);
    const baseTextCss = computeElementTextCss(style, role, fontOption, isStoryAspect);
    const suiteTarget = resolveTextTargetStyle(design.styleConfig, role);
    const suiteCss = buildTextSuiteCss(suiteTarget, {
      isClippedText: isMetallicFoilFinish(style.textFinish) || isGradientValue(style.color),
    });
    const textCss: React.CSSProperties = {
      ...baseTextCss,
      ...suiteCss,
      // Keep unlinked element's explicit letterSpacing & textAlign unless suite overrides alignment
      letterSpacing: baseTextCss.letterSpacing,
      textAlign: suiteTarget.textAlign !== 'auto' ? suiteTarget.textAlign : baseTextCss.textAlign,
    };

    if (role === 'headline') {
      if (!titleText) return null;
      return (
        <h1
          className={`w-full break-words ${fontOption.titleTrackingClass ?? ''}`}
          style={textCss}
        >
          {titleText}
        </h1>
      );
    }

    if (role === 'body') {
      if (!dateText && !locationText) {
        if (hiddenFields.dateTime && hiddenFields.location) return null;
        return (
          <p className="w-full break-words opacity-70" style={textCss}>
            Add date &amp; location in Details
          </p>
        );
      }
      return (
        <div className="w-full space-y-1.5">
          {dateText && (
            <p className="w-full break-words" style={textCss}>
              {dateText}
            </p>
          )}
          {locationText && (
            <p className="w-full break-words opacity-92" style={textCss}>
              {locationText}
            </p>
          )}
        </div>
      );
    }

    // Accent role: decorative divider rule + RSVP / additional details callout
    const justifyRule =
      style.textAlign === 'left'
        ? 'justify-start'
        : style.textAlign === 'right'
          ? 'justify-end'
          : 'justify-center';

    return (
      <div className="w-full space-y-2">
        <div className={`flex w-full ${justifyRule}`}>
          <span
            aria-hidden="true"
            className="block h-[2px] w-14 rounded-full opacity-85"
            style={getAccentRuleStyle(style)}
          />
        </div>
        {detailsText && (
          <p className="w-full break-words" style={textCss}>
            {detailsText}
          </p>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Non-exporting Center-Alignment Crosshairs & Live 2D Position Badge */}
      {canInteract && dragUi.active && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[25]"
        >
          {dragUi.snappedX && (
            <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 border-l border-dashed border-[#C8A23A]/85 shadow-[0_0_6px_rgba(200,162,58,0.5)]" />
          )}
          {dragUi.snappedY && (
            <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-[#C8A23A]/85 shadow-[0_0_6px_rgba(200,162,58,0.5)]" />
          )}
          <div className="absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#C8A23A]/60 bg-[#0B1220]/90 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#F3D77D] shadow-lg backdrop-blur-md">
            {activeDragMeta ? `${activeDragMeta.label} · ` : ''}
            {dragUi.x === 0 && dragUi.y === 0
              ? 'Centered (0%, 0%)'
              : `X: ${formatTextOffsetPercent(dragUi.x)} · Y: ${formatTextOffsetPercent(dragUi.y)}`}
          </div>
        </div>
      )}

      {/* Independent Unlinked Text Layers (Headline, Body, Accent) */}
      <div className="pointer-events-none absolute inset-0 z-10">
        {(['headline', 'body', 'accent'] as const).map((role) => {
          const style = resolveTextElementStyle(design, role);
          const roleMeta =
            TEXT_ELEMENT_ROLES.find((r) => r.id === role) ?? TEXT_ELEMENT_ROLES[0];
          const isSelected = canInteract && activeRole === role;
          const isBeingDragged = dragUi.active && dragUi.role === role;
          const backdropCss = computeElementBackdropCss(
            style.textBackdrop,
            getFallbackSolidColor(design.styleConfig.accentColor, '#9E7B2F')
          );

          return (
            <div
              key={role}
              data-unlinked-text-layer={role}
              onPointerDown={(e) => handlePointerDown(role, style, e)}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              onClick={(e) => {
                if (canInteract) {
                  e.stopPropagation();
                  onSelectRole?.(role);
                }
              }}
              title={
                canInteract
                  ? `Click to select or drag ${roleMeta.label} anywhere on the card`
                  : undefined
              }
              style={{
                left: `${50 + style.offsetX}%`,
                top: `${50 + style.offsetY}%`,
                transform: 'translate(-50%, -50%)',
                maxWidth: '88%',
                width: role === 'headline' ? '84%' : '80%',
                ...backdropCss,
              }}
              className={`group/ulayer absolute transition-[background-color,border-color,padding,border-radius] duration-150 ${
                canInteract
                  ? `pointer-events-auto touch-none select-none ${
                      isBeingDragged
                        ? 'z-20 cursor-grabbing outline outline-2 outline-dashed outline-[#C8A23A] outline-offset-2'
                        : isSelected
                          ? 'z-[15] cursor-grab outline outline-1 outline-dashed outline-[#C8A23A]/85 outline-offset-2'
                          : 'z-10 cursor-grab hover:outline hover:outline-1 hover:outline-dashed hover:outline-[#C8A23A]/55 hover:outline-offset-2'
                    }`
                  : ''
              }`}
            >
              {/* Subtle non-exporting layer label badge when selected or dragging */}
              {canInteract && (isSelected || isBeingDragged) && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0B1220]/85 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#F3D77D] shadow-sm ring-1 ring-[#C8A23A]/50"
                >
                  {roleMeta.label}
                </span>
              )}

              {renderLayerContent(role, style)}
            </div>
          );
        })}
      </div>
    </>
  );
}
