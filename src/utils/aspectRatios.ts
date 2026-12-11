import type { AspectRatioMode } from '../types/evite';

export type AspectRatio = AspectRatioMode;

export interface AspectRatioConfig {
  id: AspectRatioMode;
  label: string;
  subtitle: string;
  cssAspect: string;
  /** Responsive preview card class for right column without horizontal overflow */
  previewCardClass: string;
  /** Target High-Res PNG export dimensions */
  pngDimensions: { width: number; height: number };
  /** Target Animated Video (.mp4 / .webm) export dimensions */
  videoDimensions: { width: number; height: number };
  /** Internal pixel buffer dimensions for AI Artist Pad canvas */
  artistCanvasDimensions: { width: number; height: number };
  /** Native Gemini image generation aspect ratio */
  geminiAspectRatio: '3:4' | '4:3' | '9:16';
}

export const ASPECT_RATIO_CONFIGS: Record<AspectRatioMode, AspectRatioConfig> = {
  '5:7': {
    id: '5:7',
    label: '5:7 Invite',
    subtitle: 'Classic card',
    cssAspect: '5 / 7',
    previewCardClass: 'aspect-[5/7] max-w-[376px]',
    pngDimensions: { width: 1500, height: 2100 },
    videoDimensions: { width: 1000, height: 1400 },
    artistCanvasDimensions: { width: 900, height: 1260 },
    geminiAspectRatio: '3:4',
  },
  '7:5': {
    id: '7:5',
    label: '7:5 Landscape',
    subtitle: 'Postcard / Wide',
    cssAspect: '7 / 5',
    previewCardClass: 'aspect-[7/5] max-w-[520px]',
    pngDimensions: { width: 2100, height: 1500 },
    videoDimensions: { width: 1400, height: 1000 },
    artistCanvasDimensions: { width: 1260, height: 900 },
    geminiAspectRatio: '4:3',
  },
  '9:16': {
    id: '9:16',
    label: '9:16 Story',
    subtitle: 'Text / Social',
    cssAspect: '9 / 16',
    previewCardClass: 'aspect-[9/16] max-w-[310px]',
    pngDimensions: { width: 1350, height: 2400 },
    videoDimensions: { width: 900, height: 1600 },
    artistCanvasDimensions: { width: 900, height: 1600 },
    geminiAspectRatio: '9:16',
  },
};

export const ASPECT_RATIO_LIST: AspectRatioConfig[] = [
  ASPECT_RATIO_CONFIGS['5:7'],
  ASPECT_RATIO_CONFIGS['7:5'],
  ASPECT_RATIO_CONFIGS['9:16'],
];

export function getAspectRatioConfig(ratio: AspectRatioMode): AspectRatioConfig {
  return ASPECT_RATIO_CONFIGS[ratio] ?? ASPECT_RATIO_CONFIGS['5:7'];
}

/**
 * Automatically selects the best matching canvas aspect ratio from an asset's natural dimensions:
 * - Landscape asset (width > height) -> '7:5'
 * - Portrait or square asset (height >= width) -> keeps '9:16' if already in Story mode, else '5:7'
 */
export function detectOrientationFromDimensions(
  width: number,
  height: number,
  currentRatio: AspectRatioMode
): AspectRatioMode {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return currentRatio;
  }
  if (width > height) {
    return '7:5';
  }
  return currentRatio === '9:16' ? '9:16' : '5:7';
}

/**
 * Lightweight browser prober to read naturalWidth/naturalHeight (image/GIF)
 * or videoWidth/videoHeight (video) for automatic orientation switching.
 */
export function probeMediaDimensions(
  url: string,
  mediaType: 'image' | 'gif' | 'video'
): Promise<{ width: number; height: number } | null> {
  if (!url || typeof window === 'undefined') return Promise.resolve(null);

  if (mediaType === 'video') {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.muted = true;
      video.crossOrigin = 'anonymous';
      let settled = false;
      const done = (val: { width: number; height: number } | null) => {
        if (settled) return;
        settled = true;
        video.src = '';
        resolve(val);
      };
      const timer = window.setTimeout(() => done(null), 4000);
      video.onloadedmetadata = () => {
        window.clearTimeout(timer);
        if (video.videoWidth > 0 && video.videoHeight > 0) {
          done({ width: video.videoWidth, height: video.videoHeight });
        } else {
          done(null);
        }
      };
      video.onerror = () => {
        window.clearTimeout(timer);
        done(null);
      };
      video.src = url;
    });
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let settled = false;
    const done = (val: { width: number; height: number } | null) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const timer = window.setTimeout(() => done(null), 4000);
    img.onload = () => {
      window.clearTimeout(timer);
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        done({ width: img.naturalWidth, height: img.naturalHeight });
      } else {
        done(null);
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      done(null);
    };
    img.src = url;
  });
}
