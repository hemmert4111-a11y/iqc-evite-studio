import { useId } from 'react';
import type { CSSProperties, MouseEventHandler } from 'react';
import type { TextEffectMode, TextSuiteTransform } from '../../types/evite';
import { getSvgFinishConfig } from '../../utils/artistTextStyles';
import { getFallbackSolidColor } from '../../utils/colorGradients';
import { CURVED_TEXT_SVG_MAX_FONT_PX } from '../../utils/textSuitePresets';

interface CurvedTextRendererProps {
  text: string;
  curveAmount: number;
  fontFamily: string;
  fontSize: number;
  fontWeight?: number;
  letterSpacing?: number;
  textTransform?: TextSuiteTransform;
  color: string;
  textEffect?: TextEffectMode;
  effectIntensity?: number;
  outlineEnabled?: boolean;
  outlineWidth?: number;
  outlineColor?: string;
  shadowEnabled?: boolean;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  shadowOpacity?: number;
  shadowColor?: string;
  as?: 'h1' | 'p' | 'div' | 'span';
  className?: string;
  style?: CSSProperties;
  onDoubleClick?: MouseEventHandler<HTMLElement>;
  title?: string;
  dataEditableField?: string;
}

function hexToRgba(hex: string, alpha: number): string {
  const solid = getFallbackSolidColor(hex, '#000000').replace('#', '');
  if (solid.length !== 6) return `rgba(0,0,0,${alpha})`;
  const r = parseInt(solid.slice(0, 2), 16);
  const g = parseInt(solid.slice(2, 4), 16);
  const b = parseInt(solid.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function applyTransform(text: string, transform?: TextSuiteTransform): string {
  if (!transform || transform === 'none') return text;
  if (transform === 'uppercase') return text.toUpperCase();
  if (transform === 'capitalize') {
    return text.replace(/\b\w/g, (char) => char.toUpperCase());
  }
  return text;
}

export function CurvedTextRenderer({
  text,
  curveAmount,
  fontFamily,
  fontSize,
  fontWeight = 500,
  letterSpacing = 0,
  textTransform = 'none',
  color,
  textEffect = 'none',
  effectIntensity = 70,
  outlineEnabled = false,
  outlineWidth = 1.5,
  outlineColor = '#0F1C2E',
  shadowEnabled = false,
  shadowBlur = 8,
  shadowOffsetX = 0,
  shadowOffsetY = 3,
  shadowOpacity = 0.45,
  shadowColor = '#000000',
  as = 'div',
  className = '',
  style,
  onDoubleClick,
  title,
  dataEditableField,
}: CurvedTextRendererProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const pathId = `iqc-curve-path-${safeId}`;
  const gradId = `iqc-curve-grad-${safeId}`;

  const clampedCurve = Math.max(-100, Math.min(100, Math.round(curveAmount || 0)));

  // Straight / flat text renders as standard HTML with zero SVG overhead
  if (Math.abs(clampedCurve) < 1) {
    const Tag = as;
    return (
      <Tag
        className={className}
        style={style}
        onDoubleClick={onDoubleClick}
        title={title}
        data-editable-field={dataEditableField}
      >
        {text}
      </Tag>
    );
  }

  const singleLineText = applyTransform(text.replace(/\s*\n+\s*/g, ' '), textTransform);
  const charCount = Math.max(4, singleLineText.length);
  const svgFontSize = Math.max(
    12,
    Math.min(CURVED_TEXT_SVG_MAX_FONT_PX, Math.round(fontSize))
  );
  const estTextWidth =
    charCount * svgFontSize * (0.62 + Math.max(0, letterSpacing) * 0.9);
  const padX = Math.max(28, Math.round(svgFontSize * 0.55));
  const viewW = Math.max(
    300,
    Math.min(860, Math.round(estTextWidth + padX * 2 + 24))
  );

  // Smooth quadratic arc bend proportional to curveAmount (-100..+100)
  const maxBend = Math.min(150, viewW * 0.28);
  const bend = (clampedCurve / 100) * maxBend;
  const absBend = Math.abs(bend);

  // Generous vertical padding (including outline & shadow allowance) so tall 200% script ascenders/descenders never clip
  const fxAllowance = Math.round(
    (outlineEnabled ? Math.max(4, outlineWidth * 2) : 0) +
      (shadowEnabled ? Math.max(6, shadowBlur * 0.8 + Math.abs(shadowOffsetY)) : 0)
  );
  const topPad = Math.round(
    svgFontSize * 1.48 + (bend > 0 ? absBend : 10) + fxAllowance
  );
  const bottomPad = Math.round(
    svgFontSize * 0.86 + (bend < 0 ? absBend : 10) + fxAllowance
  );
  const baseY = topPad;
  const controlY = Math.round(baseY - bend * 2);
  const viewH = Math.max(Math.round(svgFontSize * 2.5), topPad + bottomPad);

  const pathD = `M ${padX} ${baseY} Q ${Math.round(viewW / 2)} ${controlY} ${
    viewW - padX
  } ${baseY}`;

  const svgFinish = getSvgFinishConfig(textEffect, color, effectIntensity);
  const fillValue = svgFinish.gradientStops ? `url(#${gradId})` : svgFinish.solidFill;

  // Explicit Text Suite outline overrides finish stroke; otherwise preserve finish stroke or bold faux-stroke
  const resolvedStroke = outlineEnabled
    ? getFallbackSolidColor(outlineColor, '#0F1C2E')
    : svgFinish.strokeColor
      ? svgFinish.strokeColor
      : fontWeight > 550
        ? fillValue
        : undefined;

  const resolvedStrokeWidth = outlineEnabled
    ? Math.max(0.5, Math.min(5, outlineWidth))
    : svgFinish.strokeWidth
      ? svgFinish.strokeWidth
      : fontWeight > 550
        ? ((fontWeight - 550) / 350) * 1.4
        : undefined;

  const filterParts: string[] = [];
  if (svgFinish.filter) filterParts.push(svgFinish.filter);
  if (shadowEnabled) {
    filterParts.push(
      `drop-shadow(${shadowOffsetX}px ${shadowOffsetY}px ${shadowBlur}px ${hexToRgba(
        shadowColor,
        shadowOpacity
      )})`
    );
  }
  const combinedFilter = filterParts.length > 0 ? filterParts.join(' ') : undefined;

  return (
    <div
      className={`w-full ${className}`}
      onDoubleClick={onDoubleClick}
      title={title}
      data-editable-field={dataEditableField}
      data-curved-text="true"
      data-curve-amount={clampedCurve}
    >
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        className="mx-auto block h-auto w-full overflow-visible"
        aria-label={singleLineText}
      >
        <defs>
          <path id={pathId} d={pathD} fill="none" />
          {svgFinish.gradientStops && (
            <linearGradient
              id={gradId}
              gradientTransform={`rotate(${svgFinish.gradientAngle - 90} 0.5 0.5)`}
            >
              {svgFinish.gradientStops.map((stop, idx) => (
                <stop
                  key={`${gradId}-stop-${idx}`}
                  offset={stop.offset}
                  stopColor={stop.color}
                />
              ))}
            </linearGradient>
          )}
        </defs>
        <text
          fill={fillValue}
          stroke={resolvedStroke}
          strokeWidth={resolvedStrokeWidth}
          style={{
            fontFamily,
            fontSize: `${svgFontSize}px`,
            fontWeight,
            letterSpacing: `${letterSpacing}em`,
            paintOrder: 'stroke fill',
            filter: combinedFilter,
          }}
        >
          <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
            {singleLineText}
          </textPath>
        </text>
      </svg>
    </div>
  );
}
