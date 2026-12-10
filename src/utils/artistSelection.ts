import type { Point2D } from './artistSymmetry';

export interface ActiveSelection {
  layerId: string;
  cutout: HTMLCanvasElement;
  /** Center position in canvas coordinates */
  cx: number;
  cy: number;
  width: number;
  height: number;
  flipX: boolean;
  flipY: boolean;
  /** Rotation in radians */
  rotation: number;
}

export type SelectionHandleKind = 'move' | 'rotate' | 'nw' | 'ne' | 'sw' | 'se' | null;

function trimCanvasToOpaqueBounds(
  canvas: HTMLCanvasElement
): { trimmed: HTMLCanvasElement; offsetX: number; offsetY: number } | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const tw = maxX - minX + 1;
  const th = maxY - minY + 1;
  const trimmed = document.createElement('canvas');
  trimmed.width = tw;
  trimmed.height = th;
  trimmed.getContext('2d')?.drawImage(canvas, minX, minY, tw, th, 0, 0, tw, th);
  return { trimmed, offsetX: minX, offsetY: minY };
}

/**
 * Extracts pixels inside a rectangular box from `layerCanvas` and clears them from the layer.
 */
export function extractBoxSelection(
  layerId: string,
  layerCanvas: HTMLCanvasElement,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): ActiveSelection | null {
  const rx = Math.max(0, Math.floor(Math.min(x0, x1)));
  const ry = Math.max(0, Math.floor(Math.min(y0, y1)));
  const rw = Math.min(layerCanvas.width - rx, Math.ceil(Math.abs(x1 - x0)));
  const rh = Math.min(layerCanvas.height - ry, Math.ceil(Math.abs(y1 - y0)));
  if (rw < 6 || rh < 6) return null;

  const temp = document.createElement('canvas');
  temp.width = rw;
  temp.height = rh;
  temp.getContext('2d')?.drawImage(layerCanvas, rx, ry, rw, rh, 0, 0, rw, rh);

  const trimmed = trimCanvasToOpaqueBounds(temp);
  if (!trimmed) return null;

  // Clear extracted region from source layer
  const lCtx = layerCanvas.getContext('2d');
  lCtx?.clearRect(rx, ry, rw, rh);

  return {
    layerId,
    cutout: trimmed.trimmed,
    cx: rx + trimmed.offsetX + trimmed.trimmed.width / 2,
    cy: ry + trimmed.offsetY + trimmed.trimmed.height / 2,
    width: trimmed.trimmed.width,
    height: trimmed.trimmed.height,
    flipX: false,
    flipY: false,
    rotation: 0,
  };
}

/**
 * Extracts pixels inside a freehand lasso polygon from `layerCanvas` and clears them from the layer.
 */
export function extractLassoSelection(
  layerId: string,
  layerCanvas: HTMLCanvasElement,
  polygon: Point2D[]
): ActiveSelection | null {
  if (polygon.length < 3) return null;

  let minX = layerCanvas.width;
  let minY = layerCanvas.height;
  let maxX = 0;
  let maxY = 0;
  for (const pt of polygon) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }

  const rx = Math.max(0, Math.floor(minX));
  const ry = Math.max(0, Math.floor(minY));
  const rw = Math.min(layerCanvas.width - rx, Math.ceil(maxX - rx));
  const rh = Math.min(layerCanvas.height - ry, Math.ceil(maxY - ry));
  if (rw < 6 || rh < 6) return null;

  // Clip source layer pixels inside polygon
  const temp = document.createElement('canvas');
  temp.width = rw;
  temp.height = rh;
  const tCtx = temp.getContext('2d');
  if (!tCtx) return null;

  tCtx.save();
  tCtx.beginPath();
  polygon.forEach((pt, idx) => {
    const lx = pt.x - rx;
    const ly = pt.y - ry;
    if (idx === 0) tCtx.moveTo(lx, ly);
    else tCtx.lineTo(lx, ly);
  });
  tCtx.closePath();
  tCtx.clip();
  tCtx.drawImage(layerCanvas, -rx, -ry);
  tCtx.restore();

  const trimmed = trimCanvasToOpaqueBounds(temp);
  if (!trimmed) return null;

  // Clear polygon area from source layer
  const lCtx = layerCanvas.getContext('2d');
  if (lCtx) {
    lCtx.save();
    lCtx.globalCompositeOperation = 'destination-out';
    lCtx.beginPath();
    polygon.forEach((pt, idx) => {
      if (idx === 0) lCtx.moveTo(pt.x, pt.y);
      else lCtx.lineTo(pt.x, pt.y);
    });
    lCtx.closePath();
    lCtx.fill();
    lCtx.restore();
  }

  return {
    layerId,
    cutout: trimmed.trimmed,
    cx: rx + trimmed.offsetX + trimmed.trimmed.width / 2,
    cy: ry + trimmed.offsetY + trimmed.trimmed.height / 2,
    width: trimmed.trimmed.width,
    height: trimmed.trimmed.height,
    flipX: false,
    flipY: false,
    rotation: 0,
  };
}

/**
 * Draws the floating selection cutout with its current transform onto `ctx`.
 */
export function drawActiveSelectionOnContext(
  ctx: CanvasRenderingContext2D,
  sel: ActiveSelection
) {
  ctx.save();
  ctx.translate(sel.cx, sel.cy);
  ctx.rotate(sel.rotation);
  ctx.scale(sel.flipX ? -1 : 1, sel.flipY ? -1 : 1);
  ctx.drawImage(sel.cutout, -sel.width / 2, -sel.height / 2, sel.width, sel.height);
  ctx.restore();
}

/**
 * Transforms a canvas point into the selection's unrotated local coordinate space.
 */
function toSelectionLocal(pt: Point2D, sel: ActiveSelection): Point2D {
  const dx = pt.x - sel.cx;
  const dy = pt.y - sel.cy;
  const cos = Math.cos(-sel.rotation);
  const sin = Math.sin(-sel.rotation);
  return {
    x: dx * cos - dy * sin,
    y: dx * sin + dy * cos,
  };
}

export const ROTATE_HANDLE_OFFSET = 46;

/**
 * Hit-tests the rotate handle, 4 corner resize handles, or interior move area.
 */
export function hitTestSelectionHandle(
  pt: Point2D,
  sel: ActiveSelection,
  hitRadius = 26
): SelectionHandleKind {
  const local = toSelectionLocal(pt, sel);
  const hw = sel.width / 2;
  const hh = sel.height / 2;

  // Top rotate handle
  if (Math.hypot(local.x, local.y - (-hh - ROTATE_HANDLE_OFFSET)) <= hitRadius * 1.15) {
    return 'rotate';
  }
  if (Math.hypot(local.x - -hw, local.y - -hh) <= hitRadius) return 'nw';
  if (Math.hypot(local.x - hw, local.y - -hh) <= hitRadius) return 'ne';
  if (Math.hypot(local.x - -hw, local.y - hh) <= hitRadius) return 'sw';
  if (Math.hypot(local.x - hw, local.y - hh) <= hitRadius) return 'se';

  if (Math.abs(local.x) <= hw + 10 && Math.abs(local.y) <= hh + 10) {
    return 'move';
  }
  return null;
}

/**
 * Draws the non-exporting marching-ants outline, transform box, corner handles,
 * and rotate handle onto the selection overlay canvas.
 */
export function drawSelectionOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: {
    activeSelection: ActiveSelection | null;
    draftBox: { x0: number; y0: number; x1: number; y1: number } | null;
    draftLasso: Point2D[] | null;
    dashOffset: number;
  }
) {
  ctx.clearRect(0, 0, width, height);

  // 1. Draft Box Outline
  if (options.draftBox) {
    const { x0, y0, x1, y1 } = options.draftBox;
    const rx = Math.min(x0, x1);
    const ry = Math.min(y0, y1);
    const rw = Math.abs(x1 - x0);
    const rh = Math.abs(y1 - y0);

    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#0F1C2E';
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -options.dashOffset;
    ctx.strokeRect(rx, ry, rw, rh);

    ctx.strokeStyle = '#F3D89B';
    ctx.lineDashOffset = -(options.dashOffset + 9);
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.restore();
  }

  // 2. Draft Freehand Lasso Outline
  if (options.draftLasso && options.draftLasso.length > 1) {
    ctx.save();
    ctx.beginPath();
    options.draftLasso.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#0F1C2E';
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -options.dashOffset;
    ctx.stroke();

    ctx.strokeStyle = '#F3D89B';
    ctx.lineDashOffset = -(options.dashOffset + 9);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Active Floating Selection Transform Box + Handles
  const sel = options.activeSelection;
  if (sel) {
    const hw = sel.width / 2;
    const hh = sel.height / 2;

    ctx.save();
    ctx.translate(sel.cx, sel.cy);
    ctx.rotate(sel.rotation);

    // Marching ants bounding box
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#0F1C2E';
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -options.dashOffset;
    ctx.strokeRect(-hw, -hh, sel.width, sel.height);

    ctx.strokeStyle = '#E5C567';
    ctx.lineDashOffset = -(options.dashOffset + 9);
    ctx.strokeRect(-hw, -hh, sel.width, sel.height);

    // Stem to Rotate handle
    ctx.setLineDash([]);
    ctx.strokeStyle = '#E5C567';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -hh);
    ctx.lineTo(0, -hh - ROTATE_HANDLE_OFFSET);
    ctx.stroke();

    // Rotate circular handle
    ctx.fillStyle = '#E5C567';
    ctx.strokeStyle = '#0F1C2E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -hh - ROTATE_HANDLE_OFFSET, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4 Corner resize handles
    const corners: [number, number][] = [
      [-hw, -hh],
      [hw, -hh],
      [-hw, hh],
      [hw, hh],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#0F1C2E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}
