import type { CSSProperties } from 'react';
import type { ArtistTextItem, ArtistTextStyleId } from '../types/artistPad';

export interface ArtistTextStyleOption {
  id: ArtistTextStyleId;
  label: string;
  swatchBg: string;
}

export const ARTIST_TEXT_STYLE_OPTIONS: ArtistTextStyleOption[] = [
  {
    id: 'solid',
    label: 'Standard Solid',
    swatchBg: 'linear-gradient(135deg, #1E293B, #0F172A)',
  },
  {
    id: 'gold-foil',
    label: 'Liquid Gold Foil',
    swatchBg:
      'linear-gradient(135deg, #FFF5C8 0%, #E5C158 32%, #9A6E14 58%, #F8E296 82%, #C89B30 100%)',
  },
  {
    id: 'rose-gold',
    label: 'Rose Gold & Champagne Foil',
    swatchBg:
      'linear-gradient(135deg, #FFF0E8 0%, #EAB3A8 34%, #A55E56 60%, #F9D7CC 84%, #C98178 100%)',
  },
  {
    id: 'chrome-silver',
    label: 'Chrome / Liquid Silver',
    swatchBg:
      'linear-gradient(135deg, #FFFFFF 0%, #CBD5E1 30%, #64748B 54%, #F8FAFC 78%, #94A3B8 100%)',
  },
  {
    id: 'watercolor-wash',
    label: 'Watercolor Pigment Wash',
    swatchBg:
      'linear-gradient(125deg, #EC4899 0%, #A855F7 38%, #38BDF8 74%, #34D399 100%)',
  },
  {
    id: 'neon-glow',
    label: 'Neon Glow Sign',
    swatchBg: 'radial-gradient(circle, #FFFFFF 15%, #38BDF8 55%, #0F172A 100%)',
  },
  {
    id: 'embossed-3d',
    label: '3D Letterpress / Embossed',
    swatchBg: 'linear-gradient(180deg, #E2E8F0 0%, #94A3B8 55%, #475569 100%)',
  },
  {
    id: 'comic-pop',
    label: 'Comic Pop-Art Ink',
    swatchBg: 'linear-gradient(135deg, #FACC15 0%, #F97316 70%, #111827 100%)',
  },
  {
    id: 'glitter-stardust',
    label: 'Glitter & Stardust',
    swatchBg:
      'radial-gradient(circle at 25% 30%, #FFFFFF 4%, transparent 18%), radial-gradient(circle at 70% 65%, #FEF08A 6%, transparent 20%), linear-gradient(135deg, #D4AF37 0%, #FDE047 50%, #B45309 100%)',
  },
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(200, 162, 58, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Computes rich live CSS styles for a typed text block on the Artist Pad.
 */
export function getArtistTextCssStyle(
  styleId: ArtistTextStyleId | undefined,
  baseColor: string
): CSSProperties {
  const active = styleId ?? 'solid';

  switch (active) {
    case 'gold-foil':
      return {
        backgroundImage:
          'linear-gradient(135deg, #FFF7D1 0%, #E6C35A 28%, #9A6D14 52%, #FCE89C 76%, #C89B2B 100%)',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        color: '#D4AF37',
        filter:
          'drop-shadow(0 1px 0 rgba(255,250,220,0.45)) drop-shadow(0 2px 4px rgba(15,28,46,0.42))',
      };

    case 'rose-gold':
      return {
        backgroundImage:
          'linear-gradient(135deg, #FFF1EA 0%, #EEB7AC 30%, #A15A52 55%, #FADAD0 80%, #CA8278 100%)',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        color: '#E5A79C',
        filter:
          'drop-shadow(0 1px 0 rgba(255,244,238,0.45)) drop-shadow(0 2px 4px rgba(15,28,46,0.38))',
      };

    case 'chrome-silver':
      return {
        backgroundImage:
          'linear-gradient(180deg, #FFFFFF 0%, #E2E8F0 28%, #64748B 50%, #F8FAFC 72%, #94A3B8 100%)',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        color: '#CBD5E1',
        filter:
          'drop-shadow(0 1px 0 rgba(255,255,255,0.65)) drop-shadow(0 2.5px 4px rgba(15,23,42,0.45))',
      };

    case 'watercolor-wash':
      return {
        backgroundImage: `radial-gradient(circle at 18% 35%, ${hexToRgba(
          baseColor,
          0.95
        )} 0%, transparent 55%), radial-gradient(circle at 80% 65%, rgba(236,72,153,0.85) 0%, transparent 58%), linear-gradient(125deg, ${baseColor} 0%, #A855F7 48%, #38BDF8 100%)`,
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        color: baseColor,
        filter: 'drop-shadow(0 2px 5px rgba(15,28,46,0.22))',
      };

    case 'neon-glow':
      return {
        color: '#FFFFFF',
        textShadow: `0 0 4px #FFFFFF, 0 0 10px ${baseColor}, 0 0 22px ${baseColor}, 0 0 38px ${hexToRgba(
          baseColor,
          0.8
        )}`,
      };

    case 'embossed-3d':
      return {
        color: baseColor,
        textShadow:
          '-1px -1px 0 rgba(255,255,255,0.72), 1px 1px 0 rgba(0,0,0,0.42), 2px 3px 5px rgba(0,0,0,0.35)',
      };

    case 'comic-pop':
      return {
        color: baseColor,
        WebkitTextStroke: '1.6px #111827',
        paintOrder: 'stroke fill',
        textShadow: '3px 3px 0 #111827, 4.5px 4.5px 0 rgba(17,24,39,0.35)',
      };

    case 'glitter-stardust':
      return {
        backgroundImage:
          'radial-gradient(circle at 14% 28%, #FFFFFF 0 2px, transparent 3px), radial-gradient(circle at 46% 62%, #FEF9C3 0 2px, transparent 3px), radial-gradient(circle at 78% 32%, #FFFFFF 0 2.5px, transparent 3.5px), radial-gradient(circle at 64% 78%, #FDE047 0 2px, transparent 3px), linear-gradient(135deg, #B45309 0%, #FDE047 30%, #FFFBEB 50%, #D4AF37 72%, #92400E 100%)',
        backgroundSize: '36px 36px, 42px 42px, 32px 32px, 40px 40px, 100% 100%',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        color: '#E5C567',
        filter: 'drop-shadow(0 0 6px rgba(250,204,21,0.55)) drop-shadow(0 2px 3px rgba(0,0,0,0.35))',
      };

    case 'custom':
      return {
        backgroundImage: `linear-gradient(135deg, #FFFFFF 0%, ${baseColor} 45%, ${hexToRgba(
          baseColor,
          0.75
        )} 78%, #FDE68A 100%)`,
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        color: baseColor,
        filter: `drop-shadow(0 2px 6px ${hexToRgba(baseColor, 0.4)})`,
      };

    case 'solid':
    default:
      return {
        color: baseColor,
      };
  }
}

/**
 * Draws a styled typed text item onto a 2D export canvas with matching gradients,
 * strokes, neon halos, 3D letterpress bevels, and glitter sparkles.
 */
export function drawStyledArtistTextOnCanvas(
  ctx: CanvasRenderingContext2D,
  item: ArtistTextItem,
  tx: number,
  ty: number,
  scaledFontPx: number
): void {
  const styleId: ArtistTextStyleId = item.textStyle ?? 'solid';
  const lines = item.text.split('\n');
  const lineH = scaledFontPx * 1.18;

  ctx.save();
  ctx.font = `${item.fontWeight} ${Math.round(scaledFontPx)}px ${item.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Compute bounding width for gradient fills
  let maxW = scaledFontPx * 2;
  for (const line of lines) {
    maxW = Math.max(maxW, ctx.measureText(line).width);
  }
  const totalH = Math.max(scaledFontPx, lines.length * lineH);
  const x0 = tx - maxW / 2;
  const y0 = ty - totalH / 2;
  const x1 = tx + maxW / 2;
  const y1 = ty + totalH / 2;

  const drawLines = (mode: 'fill' | 'stroke', ox = 0, oy = 0) => {
    lines.forEach((line, idx) => {
      const ly = ty + (idx - (lines.length - 1) / 2) * lineH + oy;
      if (mode === 'stroke') {
        ctx.strokeText(line, tx + ox, ly);
      } else {
        ctx.fillText(line, tx + ox, ly);
      }
    });
  };

  if (styleId === 'gold-foil') {
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, '#FFF7D1');
    grad.addColorStop(0.28, '#E6C35A');
    grad.addColorStop(0.52, '#9A6D14');
    grad.addColorStop(0.76, '#FCE89C');
    grad.addColorStop(1, '#C89B2B');
    ctx.shadowColor = 'rgba(15, 28, 46, 0.42)';
    ctx.shadowBlur = scaledFontPx * 0.12;
    ctx.shadowOffsetY = scaledFontPx * 0.06;
    ctx.fillStyle = grad;
    drawLines('fill');
  } else if (styleId === 'rose-gold') {
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, '#FFF1EA');
    grad.addColorStop(0.3, '#EEB7AC');
    grad.addColorStop(0.55, '#A15A52');
    grad.addColorStop(0.8, '#FADAD0');
    grad.addColorStop(1, '#CA8278');
    ctx.shadowColor = 'rgba(15, 28, 46, 0.38)';
    ctx.shadowBlur = scaledFontPx * 0.12;
    ctx.shadowOffsetY = scaledFontPx * 0.06;
    ctx.fillStyle = grad;
    drawLines('fill');
  } else if (styleId === 'chrome-silver') {
    const grad = ctx.createLinearGradient(tx, y0, tx, y1);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.28, '#E2E8F0');
    grad.addColorStop(0.5, '#64748B');
    grad.addColorStop(0.72, '#F8FAFC');
    grad.addColorStop(1, '#94A3B8');
    ctx.shadowColor = 'rgba(15, 23, 42, 0.45)';
    ctx.shadowBlur = scaledFontPx * 0.12;
    ctx.shadowOffsetY = scaledFontPx * 0.07;
    ctx.fillStyle = grad;
    drawLines('fill');
  } else if (styleId === 'watercolor-wash') {
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, item.color);
    grad.addColorStop(0.5, '#A855F7');
    grad.addColorStop(1, '#38BDF8');
    ctx.shadowColor = 'rgba(15, 28, 46, 0.22)';
    ctx.shadowBlur = scaledFontPx * 0.14;
    ctx.fillStyle = grad;
    drawLines('fill');
  } else if (styleId === 'neon-glow') {
    // Outer neon halo pass
    ctx.shadowColor = item.color;
    ctx.shadowBlur = scaledFontPx * 0.55;
    ctx.fillStyle = item.color;
    drawLines('fill');
    // Inner luminous white core
    ctx.shadowBlur = scaledFontPx * 0.2;
    ctx.fillStyle = '#FFFFFF';
    drawLines('fill');
  } else if (styleId === 'embossed-3d') {
    const d = Math.max(1.5, scaledFontPx * 0.04);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    drawLines('fill', -d, -d);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    drawLines('fill', d, d);
    ctx.fillStyle = item.color;
    drawLines('fill');
  } else if (styleId === 'comic-pop') {
    const off = Math.max(3, scaledFontPx * 0.1);
    ctx.fillStyle = '#111827';
    drawLines('fill', off, off);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = Math.max(3, scaledFontPx * 0.12);
    drawLines('stroke');
    ctx.fillStyle = item.color;
    drawLines('fill');
  } else if (styleId === 'glitter-stardust') {
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, '#B45309');
    grad.addColorStop(0.3, '#FDE047');
    grad.addColorStop(0.5, '#FFFBEB');
    grad.addColorStop(0.72, '#D4AF37');
    grad.addColorStop(1, '#92400E');
    ctx.shadowColor = 'rgba(250, 204, 21, 0.55)';
    ctx.shadowBlur = scaledFontPx * 0.18;
    ctx.fillStyle = grad;
    drawLines('fill');
  } else if (styleId === 'custom') {
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.45, item.color);
    grad.addColorStop(1, '#FDE68A');
    ctx.shadowColor = hexToRgba(item.color, 0.4);
    ctx.shadowBlur = scaledFontPx * 0.16;
    ctx.fillStyle = grad;
    drawLines('fill');
  } else {
    ctx.fillStyle = item.color;
    drawLines('fill');
  }

  ctx.restore();
}
