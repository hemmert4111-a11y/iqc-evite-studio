import type {
  ArtistGridSize,
  ArtistRadialSpokes,
  ArtistSymmetryMode,
} from '../types/artistPad';

export interface Point2D {
  x: number;
  y: number;
}

export interface SymmetrySegment {
  p0: Point2D;
  p1: Point2D;
  mid: Point2D;
}

export const SYMMETRY_MODE_OPTIONS: {
  id: ArtistSymmetryMode;
  label: string;
  description: string;
}[] = [
  { id: 'off', label: 'Off', description: 'Freehand drawing with no mirroring' },
  {
    id: 'vertical',
    label: 'Vertical Mirror',
    description: 'Left ↔ Right mirror (crests, hearts, monograms)',
  },
  {
    id: 'horizontal',
    label: 'Horizontal Mirror',
    description: 'Top ↕ Bottom mirror (reflections & dividers)',
  },
  {
    id: 'quadrant',
    label: '4-Way Quadrant',
    description: 'Mirrors all 4 corners (frames & ornate borders)',
  },
  {
    id: 'radial',
    label: 'Radial Mandala',
    description: 'Rotational spokes around center (wreaths & medallions)',
  },
];

function rotatePoint(pt: Point2D, cx: number, cy: number, rad: number): Point2D {
  const dx = pt.x - cx;
  const dy = pt.y - cy;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: cx + dx * cos - dy * sin,
    y: cy + dx * sin + dy * cos,
  };
}

/**
 * Returns all mirrored / rotated variants of a point for the active Symmetry Mode.
 */
export function getSymmetryPoints(
  pt: Point2D,
  mode: ArtistSymmetryMode,
  width: number,
  height: number,
  radialSpokes: ArtistRadialSpokes
): Point2D[] {
  if (mode === 'off') return [pt];
  if (mode === 'vertical') {
    return [pt, { x: width - pt.x, y: pt.y }];
  }
  if (mode === 'horizontal') {
    return [pt, { x: pt.x, y: height - pt.y }];
  }
  if (mode === 'quadrant') {
    return [
      pt,
      { x: width - pt.x, y: pt.y },
      { x: pt.x, y: height - pt.y },
      { x: width - pt.x, y: height - pt.y },
    ];
  }
  // Radial Mandala
  const cx = width / 2;
  const cy = height / 2;
  const results: Point2D[] = [];
  for (let i = 0; i < radialSpokes; i += 1) {
    const angle = (i * Math.PI * 2) / radialSpokes;
    results.push(rotatePoint(pt, cx, cy, angle));
  }
  return results;
}

/**
 * Returns all mirrored / rotated stroke segments for the active Symmetry Mode.
 */
export function getSymmetrySegments(
  p0: Point2D,
  p1: Point2D,
  mid: Point2D,
  mode: ArtistSymmetryMode,
  width: number,
  height: number,
  radialSpokes: ArtistRadialSpokes
): SymmetrySegment[] {
  const pts0 = getSymmetryPoints(p0, mode, width, height, radialSpokes);
  const pts1 = getSymmetryPoints(p1, mode, width, height, radialSpokes);
  const mids = getSymmetryPoints(mid, mode, width, height, radialSpokes);
  return pts0.map((a, i) => ({
    p0: a,
    p1: pts1[i] ?? a,
    mid: mids[i] ?? a,
  }));
}

/**
 * Draws strictly non-exporting visual guides (Grid, Safe Margin, Symmetry Axes)
 * onto the dedicated overlay <canvas>.
 */
export function drawGuidesOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: {
    symmetryMode: ArtistSymmetryMode;
    radialSpokes: ArtistRadialSpokes;
    showSymmetryLines: boolean;
    showGrid: boolean;
    gridSize: ArtistGridSize;
    showSafeMargin: boolean;
    isDarkCanvas: boolean;
  }
) {
  ctx.clearRect(0, 0, width, height);

  const gridStroke = options.isDarkCanvas
    ? 'rgba(255, 255, 255, 0.14)'
    : 'rgba(15, 28, 46, 0.13)';
  const safeStroke = options.isDarkCanvas
    ? 'rgba(229, 197, 103, 0.55)'
    : 'rgba(180, 128, 28, 0.55)';
  const symStroke = options.isDarkCanvas
    ? 'rgba(110, 231, 210, 0.72)'
    : 'rgba(14, 116, 144, 0.68)';

  // 1. Grid Overlay
  if (options.showGrid) {
    const step =
      options.gridSize === 'small' ? 45 : options.gridSize === 'large' ? 120 : 75;
    ctx.save();
    ctx.strokeStyle = gridStroke;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = step; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 2. Invite Safe-Margin Guide (inner safe-zone rectangle + subtle center crosshairs)
  if (options.showSafeMargin) {
    const padX = Math.round(width * 0.085);
    const padY = Math.round(height * 0.07);
    const cx = width / 2;
    const cy = height / 2;

    ctx.save();
    ctx.strokeStyle = safeStroke;
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 8]);
    ctx.strokeRect(padX, padY, width - padX * 2, height - padY * 2);

    // Subtle center crosshairs
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 48, cy);
    ctx.lineTo(cx + 48, cy);
    ctx.moveTo(cx, cy - 48);
    ctx.lineTo(cx, cy + 48);
    ctx.stroke();

    // Small label pill inside top margin
    ctx.setLineDash([]);
    ctx.fillStyle = safeStroke;
    ctx.font = '600 18px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SAFE MARGIN', cx, padY - 12);
    ctx.restore();
  }

  // 3. Symmetry Axis Lines
  if (options.showSymmetryLines && options.symmetryMode !== 'off') {
    const cx = width / 2;
    const cy = height / 2;

    ctx.save();
    ctx.strokeStyle = symStroke;
    ctx.lineWidth = 2.25;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();

    if (
      options.symmetryMode === 'vertical' ||
      options.symmetryMode === 'quadrant'
    ) {
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, height);
    }
    if (
      options.symmetryMode === 'horizontal' ||
      options.symmetryMode === 'quadrant'
    ) {
      ctx.moveTo(0, cy);
      ctx.lineTo(width, cy);
    }
    if (options.symmetryMode === 'radial') {
      const maxR = Math.hypot(width, height);
      for (let i = 0; i < options.radialSpokes; i += 1) {
        const angle = (i * Math.PI * 2) / options.radialSpokes - Math.PI / 2;
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
      }
    }

    ctx.stroke();

    // Center pivot dot
    ctx.setLineDash([]);
    ctx.fillStyle = symStroke;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
