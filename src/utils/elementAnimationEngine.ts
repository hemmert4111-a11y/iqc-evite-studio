import type {
  ElementAnimationPreset,
  ElementMediaType,
  PlacedElement,
} from '../types/evite';

export interface ElementAnimationOption {
  id: ElementAnimationPreset;
  label: string;
  shortLabel: string;
}

export const ELEMENT_ANIMATION_OPTIONS: ElementAnimationOption[] = [
  { id: 'none', label: 'None (Static)', shortLabel: 'None' },
  { id: 'float', label: 'Gentle Float', shortLabel: 'Float' },
  { id: 'twinkle', label: 'Sparkle Twinkle', shortLabel: 'Twinkle' },
  { id: 'pulse', label: 'Heart / Star Pulse', shortLabel: 'Pulse' },
  { id: 'sway', label: 'Festive Sway', shortLabel: 'Sway' },
  { id: 'spin', label: 'Slow Spin', shortLabel: 'Spin' },
  { id: 'bounce', label: 'Playful Bounce', shortLabel: 'Bounce' },
];

export const ELEMENT_ANIMATION_BASE_PERIOD_MS: Record<ElementAnimationPreset, number> = {
  none: 2000,
  float: 2600,
  twinkle: 1800,
  pulse: 1600,
  sway: 2400,
  spin: 4000,
  bounce: 1500,
};

export function normalizeElementAnimationPreset(
  raw?: string | null
): ElementAnimationPreset {
  const valid: ElementAnimationPreset[] = [
    'none',
    'float',
    'twinkle',
    'pulse',
    'sway',
    'spin',
    'bounce',
  ];
  return valid.includes(raw as ElementAnimationPreset)
    ? (raw as ElementAnimationPreset)
    : 'none';
}

export function getElementAnimationLabel(preset?: ElementAnimationPreset): string {
  const found = ELEMENT_ANIMATION_OPTIONS.find((o) => o.id === (preset ?? 'none'));
  return found ? found.label : 'None (Static)';
}

export function detectElementMediaType(
  fileOrUrl: File | string,
  explicit?: ElementMediaType
): ElementMediaType {
  if (explicit) return explicit;
  if (typeof fileOrUrl !== 'string') {
    const mime = fileOrUrl.type.toLowerCase();
    const name = fileOrUrl.name.toLowerCase();
    if (mime === 'image/svg+xml' || name.endsWith('.svg')) return 'svg';
    if (mime === 'image/gif' || name.endsWith('.gif')) return 'gif';
    if (
      mime.startsWith('video/') ||
      name.endsWith('.webm') ||
      name.endsWith('.mp4') ||
      name.endsWith('.mov')
    ) {
      return 'video';
    }
    return 'image';
  }

  const lower = fileOrUrl.toLowerCase();
  if (lower.startsWith('data:image/svg+xml') || /\.svg(\?|$)/i.test(lower)) {
    return 'svg';
  }
  if (lower.startsWith('data:image/gif') || /\.gif(\?|$)/i.test(lower)) {
    return 'gif';
  }
  if (
    lower.startsWith('data:video/') ||
    /\.(webm|mp4|mov)(\?|$)/i.test(lower)
  ) {
    return 'video';
  }
  return 'image';
}

export function isElementAnimated(el: PlacedElement): boolean {
  if (el.animation && el.animation !== 'none') return true;
  if (el.mediaType === 'gif' || el.mediaType === 'video') return true;
  if (el.customUrl) {
    const detected = detectElementMediaType(el.customUrl);
    if (detected === 'gif' || detected === 'video') return true;
  }
  return false;
}

export interface ElementAnimationTransform {
  /** Horizontal translation in base preview px (scaled by canvasScale in export) */
  txPx: number;
  /** Vertical translation in base preview px */
  tyPx: number;
  /** Multiplicative scale factor */
  scaleMult: number;
  /** Additive rotation in degrees */
  rotateDeg: number;
  /** Multiplicative opacity factor */
  opacityMult: number;
}

/**
 * Pure deterministic keyframe math for 30fps video export parity with live CSS animations.
 */
export function computeElementAnimationFrame(
  preset: ElementAnimationPreset | undefined,
  elapsedMs: number,
  speed = 1,
  intensityPct = 100
): ElementAnimationTransform {
  const active = preset ?? 'none';
  if (active === 'none') {
    return { txPx: 0, tyPx: 0, scaleMult: 1, rotateDeg: 0, opacityMult: 1 };
  }

  const clampedSpeed = Math.max(0.5, Math.min(2, speed || 1));
  const amp = Math.max(0.25, Math.min(1.5, (intensityPct || 100) / 100));
  const periodMs = ELEMENT_ANIMATION_BASE_PERIOD_MS[active] / clampedSpeed;
  const phase = ((elapsedMs % periodMs) / periodMs) * Math.PI * 2;

  switch (active) {
    case 'float':
      return {
        txPx: 0,
        tyPx: -Math.sin(phase) * 9 * amp,
        scaleMult: 1,
        rotateDeg: Math.sin(phase) * 2.5 * amp,
        opacityMult: 1,
      };
    case 'twinkle': {
      const wave = 0.5 + 0.5 * Math.sin(phase);
      return {
        txPx: 0,
        tyPx: 0,
        scaleMult: 1 + (wave - 0.5) * 0.14 * amp,
        rotateDeg: Math.sin(phase) * 3 * amp,
        opacityMult: Math.max(0.25, 1 - 0.55 * amp * (1 - wave)),
      };
    }
    case 'pulse':
      return {
        txPx: 0,
        tyPx: 0,
        scaleMult: 1 + Math.sin(phase) * 0.12 * amp,
        rotateDeg: 0,
        opacityMult: 1,
      };
    case 'sway':
      return {
        txPx: 0,
        tyPx: 0,
        scaleMult: 1,
        rotateDeg: Math.sin(phase) * 11 * amp,
        opacityMult: 1,
      };
    case 'spin':
      return {
        txPx: 0,
        tyPx: 0,
        scaleMult: 1,
        rotateDeg: ((elapsedMs % periodMs) / periodMs) * 360,
        opacityMult: 1,
      };
    case 'bounce': {
      const lift = Math.abs(Math.sin(phase));
      return {
        txPx: 0,
        tyPx: -lift * 13 * amp,
        scaleMult: 1 + (1 - lift) * 0.05 * amp,
        rotateDeg: 0,
        opacityMult: 1,
      };
    }
    default:
      return { txPx: 0, tyPx: 0, scaleMult: 1, rotateDeg: 0, opacityMult: 1 };
  }
}

export function getElementAnimationCssProps(
  preset: ElementAnimationPreset | undefined,
  speed = 1,
  intensityPct = 100
): { className: string; style: Record<string, string> } {
  const active = preset ?? 'none';
  if (active === 'none') {
    return { className: '', style: {} };
  }
  const clampedSpeed = Math.max(0.5, Math.min(2, speed || 1));
  const amp = Math.max(0.25, Math.min(1.5, (intensityPct || 100) / 100));
  const durationSec = (ELEMENT_ANIMATION_BASE_PERIOD_MS[active] / clampedSpeed) / 1000;

  return {
    className: `iqc-el-anim-${active}`,
    style: {
      '--iqc-el-dur': `${durationSec.toFixed(2)}s`,
      '--iqc-el-amp': amp.toFixed(2),
    },
  };
}
