import type { StudioStyleConfig } from '../types/evite';

/**
 * Full edge-to-edge percentage range for 2D text positioning.
 * Translating the full-card text container by -45%..+45% lets the text reach
 * the top, bottom, left, and right edges across 5:7, 7:5, and 9:16 cards
 * without disappearing completely off-canvas.
 */
export const TEXT_OFFSET_MIN = -45;
export const TEXT_OFFSET_MAX = 45;

/** Magnetic center-alignment snap threshold (in percentage points). */
export const TEXT_CENTER_SNAP_THRESHOLD = 2.5;

export interface TextOffset2D {
  x: number;
  y: number;
}

export interface SnappedTextOffset2D extends TextOffset2D {
  snappedX: boolean;
  snappedY: boolean;
}

/**
 * Clamp a horizontal or vertical text offset percentage within edge-to-edge bounds.
 */
export function clampTextOffset(
  value: number,
  min: number = TEXT_OFFSET_MIN,
  max: number = TEXT_OFFSET_MAX
): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(Math.max(min, Math.min(max, value)));
}

/**
 * Compute dynamic edge-to-edge percentage bounds from the live card & text
 * block dimensions so the text can travel all the way to each edge without
 * leaving the card completely. Falls back to [-45, +45] when measurements are
 * unavailable.
 */
export function computeDynamicTextBounds(
  cardWidth: number,
  cardHeight: number,
  contentWidth?: number,
  contentHeight?: number
): { minX: number; maxX: number; minY: number; maxY: number } {
  if (cardWidth <= 0 || cardHeight <= 0) {
    return {
      minX: TEXT_OFFSET_MIN,
      maxX: TEXT_OFFSET_MAX,
      minY: TEXT_OFFSET_MIN,
      maxY: TEXT_OFFSET_MAX,
    };
  }

  // Keep at least a comfortable edge margin (~6% of card) while allowing full edge travel
  const halfWFrac =
    contentWidth && contentWidth > 0
      ? Math.min(0.45, Math.max(0.1, (contentWidth / cardWidth) * 0.5))
      : 0.2;
  const halfHFrac =
    contentHeight && contentHeight > 0
      ? Math.min(0.45, Math.max(0.08, (contentHeight / cardHeight) * 0.5))
      : 0.16;

  // Max travel keeps the text block reachable at the edges without going completely off-canvas
  const maxX = Math.max(TEXT_OFFSET_MAX, Math.min(50, Math.round((0.5 - halfWFrac + 0.15) * 100)));
  const maxY = Math.max(TEXT_OFFSET_MAX, Math.min(50, Math.round((0.5 - halfHFrac + 0.12) * 100)));

  return {
    minX: -Math.min(TEXT_OFFSET_MAX, maxX),
    maxX: Math.min(TEXT_OFFSET_MAX, maxX),
    minY: -Math.min(TEXT_OFFSET_MAX, maxY),
    maxY: Math.min(TEXT_OFFSET_MAX, maxY),
  };
}

/**
 * Apply gentle magnetic snapping to X = 0 and/or Y = 0 while dragging.
 */
export function applyMagneticCenterSnap(
  rawX: number,
  rawY: number,
  threshold: number = TEXT_CENTER_SNAP_THRESHOLD
): SnappedTextOffset2D {
  const clampedX = clampTextOffset(rawX);
  const clampedY = clampTextOffset(rawY);
  const snappedX = Math.abs(rawX) <= threshold;
  const snappedY = Math.abs(rawY) <= threshold;
  return {
    x: snappedX ? 0 : clampedX,
    y: snappedY ? 0 : clampedY,
    snappedX,
    snappedY,
  };
}

/**
 * Resolve (textOffsetX, textOffsetY) from StudioStyleConfig with full backward
 * compatibility for legacy drafts that only stored `verticalOffset` (in px).
 */
export function resolveTextOffsets(
  styleConfig?: Partial<StudioStyleConfig> | null
): TextOffset2D {
  if (!styleConfig) return { x: 0, y: 0 };

  const x =
    typeof styleConfig.textOffsetX === 'number'
      ? clampTextOffset(styleConfig.textOffsetX)
      : 0;

  let y = 0;
  if (typeof styleConfig.textOffsetY === 'number') {
    y = clampTextOffset(styleConfig.textOffsetY);
  } else if (
    typeof styleConfig.verticalOffset === 'number' &&
    styleConfig.verticalOffset !== 0
  ) {
    // Convert legacy px offset (relative to 526px 5:7 preview height) into percentage
    y = clampTextOffset((styleConfig.verticalOffset / 526) * 100);
  }

  return { x, y };
}

/**
 * Format an offset percentage for compact UI labels (e.g., "0%", "+14%", "-22%").
 */
export function formatTextOffsetPercent(value: number): string {
  const rounded = clampTextOffset(value);
  if (rounded > 0) return `+${rounded}%`;
  return `${rounded}%`;
}
