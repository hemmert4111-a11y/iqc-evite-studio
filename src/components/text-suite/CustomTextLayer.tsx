import { useRef, useState } from 'react';
import { Copy, Trash2 } from 'lucide-react';
import type { CustomTextBox } from '../../types/evite';
import { getFontStyleOption } from '../../data/templates';
import { isGradientValue } from '../../utils/colorGradients';
import {
  getEviteTextFinishStyle,
  isClippedFinishEffect,
} from '../../utils/artistTextStyles';
import { buildTextSuiteCss } from '../../utils/textSuitePresets';
import { CurvedTextRenderer } from './CurvedTextRenderer';
import { InlineCardTextEditor } from './InlineCardTextEditor';

interface CustomTextLayerProps {
  boxes: CustomTextBox[];
  selectedBoxId: string | null;
  isExporting: boolean;
  hideBackgroundForOverlayCapture: boolean;
  onSelectBox?: (id: string | null) => void;
  onUpdateBox?: (
    id: string,
    patch: Partial<CustomTextBox>,
    options?: { record?: boolean }
  ) => void;
  onDuplicateBox?: (id: string) => void;
  onDeleteBox?: (id: string) => void;
}

export function CustomTextLayer({
  boxes,
  selectedBoxId,
  isExporting,
  hideBackgroundForOverlayCapture,
  onSelectBox,
  onUpdateBox,
  onDuplicateBox,
  onDeleteBox,
}: CustomTextLayerProps) {
  const canInteract =
    !isExporting && !hideBackgroundForOverlayCapture && Boolean(onUpdateBox);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const dragRef = useRef<{
    mode: 'move' | 'resize';
    id: string;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    startWidth: number;
    cardRect: DOMRect;
    hasMoved: boolean;
    recordedHistory: boolean;
  } | null>(null);

  if (!boxes || boxes.length === 0) return null;

  const startGesture = (
    mode: 'move' | 'resize',
    box: CustomTextBox,
    e: React.PointerEvent<HTMLElement>
  ) => {
    if (!canInteract || !onUpdateBox) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    onSelectBox?.(box.id);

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
      mode,
      id: box.id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: box.x,
      startY: box.y,
      startWidth: box.width,
      cardRect,
      hasMoved: false,
      recordedHistory: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || e.pointerId !== drag.pointerId || !onUpdateBox) return;
    e.stopPropagation();

    const dxPx = e.clientX - drag.startClientX;
    const dyPx = e.clientY - drag.startClientY;
    if (!drag.hasMoved && Math.hypot(dxPx, dyPx) < 2) return;
    drag.hasMoved = true;
    setDraggingId(drag.id);

    const shouldRecord = !drag.recordedHistory;
    drag.recordedHistory = true;

    if (drag.mode === 'resize') {
      const deltaWPct = ((dxPx * 2) / drag.cardRect.width) * 100;
      const nextWidth = Math.round(
        Math.max(20, Math.min(95, drag.startWidth + deltaWPct))
      );
      onUpdateBox(drag.id, { width: nextWidth }, { record: shouldRecord });
      return;
    }

    const nextX = Math.round(
      Math.max(6, Math.min(94, drag.startX + (dxPx / drag.cardRect.width) * 100))
    );
    const nextY = Math.round(
      Math.max(6, Math.min(94, drag.startY + (dyPx / drag.cardRect.height) * 100))
    );
    onUpdateBox(drag.id, { x: nextX, y: nextY }, { record: shouldRecord });
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLElement>) => {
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
    setDraggingId(null);
  };

  return (
    <div
      data-custom-text-layer="true"
      className="pointer-events-none absolute inset-0 z-[16]"
    >
      {boxes.map((box) => {
        const isSelected = canInteract && selectedBoxId === box.id;
        const isDragging = draggingId === box.id;
        const isEditing = canInteract && editingId === box.id;
        const fontOpt = getFontStyleOption(box.fontFamily);
        const isGrad = isGradientValue(box.color);
        const boxEffect = box.textEffect ?? 'none';
        const isClipped = isClippedFinishEffect(boxEffect) || isGrad;
        const finishStyle = getEviteTextFinishStyle(boxEffect, box.color, 80, {
          hasBackdrop: true,
        });

        const suiteCss = buildTextSuiteCss(
          {
            letterSpacing: box.letterSpacing,
            lineHeight: box.lineHeight,
            textAlign: box.textAlign,
            textTransform: box.textTransform,
            outlineEnabled: box.outlineEnabled,
            outlineWidth: box.outlineWidth,
            outlineColor: box.outlineColor,
            shadowEnabled: box.shadowEnabled,
            shadowBlur: box.shadowBlur,
            shadowOffsetX: box.shadowOffsetX,
            shadowOffsetY: box.shadowOffsetY,
            shadowOpacity: box.shadowOpacity,
            shadowColor: box.shadowColor,
          },
          {
            isClippedText: isClipped,
            existingFilter:
              typeof finishStyle.filter === 'string' ? finishStyle.filter : undefined,
            existingTextShadow:
              typeof finishStyle.textShadow === 'string'
                ? finishStyle.textShadow
                : undefined,
          }
        );

        return (
          <div
            key={box.id}
            data-custom-text-box={box.id}
            onPointerDown={(e) => {
              if (isEditing) return;
              startGesture('move', box, e);
            }}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onClick={(e) => {
              if (canInteract) {
                e.stopPropagation();
                onSelectBox?.(box.id);
              }
            }}
            onDoubleClick={(e) => {
              if (!canInteract) return;
              e.stopPropagation();
              onSelectBox?.(box.id);
              setEditingId(box.id);
            }}
            title={
              canInteract && !isEditing
                ? 'Drag to move • Double-click to edit'
                : undefined
            }
            style={{
              left: `${box.x}%`,
              top: `${box.y}%`,
              width: `${box.width}%`,
              transform: `translate(-50%, -50%)${box.rotation ? ` rotate(${box.rotation}deg)` : ''}`,
            }}
            className={`absolute rounded-lg px-2 py-1 ${
              canInteract && !isEditing
                ? `pointer-events-auto touch-none select-none ${
                    isDragging
                      ? 'cursor-grabbing outline outline-2 outline-dashed outline-[#C8A23A] outline-offset-2'
                      : isSelected
                        ? 'cursor-grab outline outline-1 outline-dashed outline-[#C8A23A] outline-offset-2'
                        : 'cursor-grab hover:outline hover:outline-1 hover:outline-dashed hover:outline-[#C8A23A]/55 hover:outline-offset-2'
                  }`
                : isEditing
                  ? 'pointer-events-auto'
                  : ''
            }`}
          >
            {/* Floating Quick Duplicate / Delete Badge (Editor Only — Never Exported) */}
            {isSelected && !isEditing && !isExporting && !hideBackgroundForOverlayCapture && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute -top-8 right-0 z-20 flex items-center gap-1 rounded-full border border-[#C8A23A]/60 bg-[#0B1220]/92 px-1.5 py-0.5 shadow-md backdrop-blur-sm"
              >
                {onDuplicateBox && (
                  <button
                    type="button"
                    aria-label="Duplicate custom text box"
                    title="Duplicate"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicateBox(box.id);
                    }}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[#F3D77D] hover:bg-white/15"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                )}
                {onDeleteBox && (
                  <button
                    type="button"
                    aria-label="Delete custom text box"
                    title="Delete"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteBox(box.id);
                    }}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-red-300 hover:bg-red-600 hover:text-white"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}

            {/* Side Width Resize Handle (Editor Only — Never Exported) */}
            {isSelected && !isEditing && !isExporting && !hideBackgroundForOverlayCapture && (
              <div
                aria-label="Resize custom text box width"
                title="Drag to resize width"
                onPointerDown={(e) => startGesture('resize', box, e)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                className="absolute -right-2 top-1/2 h-5 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full border border-[#0B1220] bg-[#C8A23A] shadow-sm"
              />
            )}

            {isEditing ? (
              <InlineCardTextEditor
                initialValue={box.text}
                multiline
                maxLength={220}
                placeholder="Type your note..."
                fontFamily={fontOpt.bodyFontFamily}
                fontSize={box.fontSize}
                fontWeight={box.fontWeight}
                letterSpacing={box.letterSpacing}
                lineHeight={box.lineHeight}
                textAlign={box.textAlign}
                color={box.color}
                onCommit={(nextText) => {
                  setEditingId(null);
                  if (nextText !== box.text) {
                    onUpdateBox?.(box.id, { text: nextText }, { record: true });
                  }
                }}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <CurvedTextRenderer
                as="p"
                text={box.text || 'Custom Text'}
                curveAmount={box.curveAmount ?? 0}
                fontFamily={fontOpt.bodyFontFamily}
                fontSize={box.fontSize}
                fontWeight={box.fontWeight}
                letterSpacing={box.letterSpacing}
                textTransform={box.textTransform}
                color={box.color}
                textEffect={boxEffect}
                effectIntensity={80}
                outlineEnabled={box.outlineEnabled}
                outlineWidth={box.outlineWidth}
                outlineColor={box.outlineColor}
                shadowEnabled={box.shadowEnabled}
                shadowBlur={box.shadowBlur}
                shadowOffsetX={box.shadowOffsetX}
                shadowOffsetY={box.shadowOffsetY}
                shadowOpacity={box.shadowOpacity}
                shadowColor={box.shadowColor}
                className="w-full whitespace-pre-wrap break-words"
                style={{
                  fontFamily: fontOpt.bodyFontFamily,
                  fontSize: `${box.fontSize}px`,
                  fontWeight: box.fontWeight,
                  overflowWrap: 'break-word',
                  wordBreak: 'break-word',
                  ...finishStyle,
                  ...suiteCss,
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
