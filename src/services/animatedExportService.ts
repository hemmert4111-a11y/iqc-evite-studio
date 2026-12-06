import { toCanvas } from 'html-to-image';
import type { MotionEffectPreset } from '../types/evite';
import {
  drawMotionOverlay,
  MOTION_LOOP_DURATION_MS,
} from '../utils/motionEngine';

export interface AnimatedVideoFormat {
  mimeType: string;
  extension: 'mp4' | 'webm';
}

export interface AnimatedExportResult {
  blob: Blob;
  extension: 'mp4' | 'webm';
  mimeType: string;
}

const PREFERRED_MIME_TYPES: AnimatedVideoFormat[] = [
  { mimeType: 'video/mp4;codecs=avc1.42E01E', extension: 'mp4' },
  { mimeType: 'video/mp4;codecs=h264', extension: 'mp4' },
  { mimeType: 'video/mp4', extension: 'mp4' },
  { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
  { mimeType: 'video/webm;codecs=vp8', extension: 'webm' },
  { mimeType: 'video/webm', extension: 'webm' },
];

export function detectAnimatedVideoFormat(): AnimatedVideoFormat | null {
  if (
    typeof window === 'undefined' ||
    typeof MediaRecorder === 'undefined' ||
    typeof HTMLCanvasElement === 'undefined'
  ) {
    return null;
  }

  for (const candidate of PREFERRED_MIME_TYPES) {
    try {
      if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
        return candidate;
      }
    } catch {
      // Continue trying next candidate
    }
  }

  return { mimeType: 'video/webm', extension: 'webm' };
}

/**
 * Captures the static card once at 2x resolution, composites the deterministic
 * 4-second motion graphics overlay at 30fps, and encodes a share-ready
 * .mp4 or .webm video clip directly in the browser.
 */
export async function exportAnimatedInvite(options: {
  cardElement: HTMLElement;
  preset: MotionEffectPreset;
  onProgress?: (percent: number) => void;
}): Promise<AnimatedExportResult> {
  const { cardElement, preset, onProgress } = options;

  const format = detectAnimatedVideoFormat();
  if (!format) {
    throw new Error(
      'Your browser does not support in-browser video recording. Please try Chrome, Safari, or Edge.'
    );
  }

  onProgress?.(4);

  // Capture crisp 2x static base card (motion canvas is hidden while isExporting=true)
  const baseCanvas = await toCanvas(cardElement, {
    pixelRatio: 2,
    cacheBust: true,
  });

  // Ensure even pixel dimensions for H.264 / MP4 encoder compatibility
  const width = Math.max(2, Math.floor(baseCanvas.width / 2) * 2);
  const height = Math.max(2, Math.floor(baseCanvas.height / 2) * 2);

  const recordCanvas = document.createElement('canvas');
  recordCanvas.width = width;
  recordCanvas.height = height;

  const ctx = recordCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context for video export.');
  }

  if (typeof recordCanvas.captureStream !== 'function') {
    throw new Error(
      'Canvas video capture is not supported in this browser. Please use High-Res PNG or try Chrome/Safari.'
    );
  }

  // Draw initial frame before starting MediaRecorder so frame 0 is never blank
  ctx.drawImage(baseCanvas, 0, 0, width, height);
  drawMotionOverlay(ctx, width, height, preset, 0);

  const stream = recordCanvas.captureStream(30);
  const chunks: BlobPart[] = [];

  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: 4_500_000,
  };
  if (MediaRecorder.isTypeSupported(format.mimeType)) {
    recorderOptions.mimeType = format.mimeType;
  }

  const recorder = new MediaRecorder(stream, recorderOptions);

  const recordingPromise = new Promise<AnimatedExportResult>((resolve, reject) => {
    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onerror = () => {
      stream.getTracks().forEach((track) => track.stop());
      reject(new Error('Video encoding failed. Please try again.'));
    };

    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      const finalMime = recorder.mimeType || format.mimeType;
      const finalExt: 'mp4' | 'webm' = finalMime.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: finalMime });
      if (blob.size === 0) {
        reject(new Error('Recorded video was empty. Please try again.'));
        return;
      }
      onProgress?.(100);
      resolve({ blob, extension: finalExt, mimeType: finalMime });
    };
  });

  recorder.start(200);

  const startTime = performance.now();

  await new Promise<void>((resolve) => {
    const renderStep = (now: number) => {
      const elapsed = now - startTime;
      const clampedElapsed = Math.min(elapsed, MOTION_LOOP_DURATION_MS);
      const progress = clampedElapsed / MOTION_LOOP_DURATION_MS;

      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(baseCanvas, 0, 0, width, height);

      // Subtle editorial fade-in reveal on the first 0.6s for Foil Shimmer
      if (preset === 'foil-shimmer' && progress < 0.15) {
        const fadeAlpha = 0.22 * (1 - progress / 0.15);
        ctx.fillStyle = `rgba(15, 28, 46, ${fadeAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
      }

      drawMotionOverlay(ctx, width, height, preset, progress);

      const pct = Math.min(96, Math.max(6, Math.round(6 + progress * 90)));
      onProgress?.(pct);

      if (elapsed < MOTION_LOOP_DURATION_MS) {
        window.requestAnimationFrame(renderStep);
      } else {
        resolve();
      }
    };

    window.requestAnimationFrame(renderStep);
  });

  if (recorder.state !== 'inactive') {
    recorder.stop();
  }

  return recordingPromise;
}
