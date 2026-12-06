import { toCanvas } from 'html-to-image';
import type {
  AspectRatioMode,
  BackgroundMediaType,
  MotionEffectPreset,
} from '../types/evite';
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

export interface AnimatedExportOptions {
  cardElement: HTMLElement;
  aspectRatio: AspectRatioMode;
  preset: MotionEffectPreset;
  mediaType: BackgroundMediaType;
  backgroundUrl: string;
  bgZoom?: number;
  bgPanX?: number;
  bgPanY?: number;
  onOverlayCaptured?: () => void;
  onProgress?: (percent: number) => void;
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

export function getExportDimensions(aspectRatio: AspectRatioMode): {
  width: number;
  height: number;
} {
  return aspectRatio === '9:16'
    ? { width: 1080, height: 1920 }
    : { width: 1080, height: 1512 };
}

function drawCoverWithTransform(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  bgZoom: number,
  bgPanX: number,
  bgPanY: number
): void {
  if (srcW <= 0 || srcH <= 0) return;
  const coverScale = Math.max(dstW / srcW, dstH / srcH);
  const drawW = srcW * coverScale;
  const drawH = srcH * coverScale;
  const zoom = Math.max(1, bgZoom / 100);

  ctx.save();
  ctx.translate(dstW / 2, dstH / 2);
  ctx.scale(zoom, zoom);
  ctx.translate((bgPanX / 100) * dstW, (bgPanY / 100) * dstH);
  ctx.drawImage(source, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

async function loadOffscreenVideo(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;
    video.preload = 'auto';
    video.src = url;

    const cleanup = () => {
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('error', onError);
    };

    const onReady = () => {
      cleanup();
      resolve(video);
    };

    const onError = () => {
      cleanup();
      reject(
        new Error(
          'Could not load the background video for export. Please verify the video URL allows CORS or re-upload the file.'
        )
      );
    };

    video.addEventListener('loadeddata', onReady);
    video.addEventListener('error', onError);
    video.load();
  });
}

async function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(
        new Error(
          'Could not load the animated GIF for export. Please verify the file allows CORS and try again.'
        )
      );
    img.src = url;
  });
}

interface DecodedGifFrame {
  canvas: HTMLCanvasElement;
  durationMs: number;
}

interface ImageDecoderLike {
  tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null };
  decode(options?: { frameIndex?: number }): Promise<{
    image: CanvasImageSource & {
      displayWidth?: number;
      displayHeight?: number;
      codedWidth?: number;
      codedHeight?: number;
      duration?: number | null;
      close?: () => void;
    };
  }>;
  close?: () => void;
}

async function tryDecodeGifFrames(url: string): Promise<DecodedGifFrame[] | null> {
  const GlobalImageDecoder = (
    window as unknown as {
      ImageDecoder?: new (init: {
        data: BufferSource;
        type: string;
      }) => ImageDecoderLike;
    }
  ).ImageDecoder;

  if (!GlobalImageDecoder) return null;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    const decoder = new GlobalImageDecoder({ data: buffer, type: 'image/gif' });
    await decoder.tracks.ready;
    const frameCount = decoder.tracks.selectedTrack?.frameCount ?? 0;
    if (frameCount <= 1) {
      decoder.close?.();
      return null;
    }

    const maxFrames = Math.min(frameCount, 150);
    const frames: DecodedGifFrame[] = [];

    for (let i = 0; i < maxFrames; i++) {
      const { image } = await decoder.decode({ frameIndex: i });
      const w = image.displayWidth || image.codedWidth || 540;
      const h = image.displayHeight || image.codedHeight || 756;
      const frameCanvas = document.createElement('canvas');
      frameCanvas.width = w;
      frameCanvas.height = h;
      const fctx = frameCanvas.getContext('2d');
      if (fctx) {
        fctx.drawImage(image, 0, 0, w, h);
      }
      // VideoFrame.duration is in microseconds
      const rawDurationUs = typeof image.duration === 'number' ? image.duration : 66_000;
      const durationMs = Math.max(20, Math.round(rawDurationUs / 1000));
      image.close?.();
      frames.push({ canvas: frameCanvas, durationMs });
    }

    decoder.close?.();
    return frames.length > 1 ? frames : null;
  } catch {
    return null;
  }
}

function getGifFrameAtTime(
  frames: DecodedGifFrame[],
  elapsedMs: number
): HTMLCanvasElement {
  const totalDuration = frames.reduce((acc, f) => acc + f.durationMs, 0);
  if (totalDuration <= 0) return frames[0].canvas;
  let t = elapsedMs % totalDuration;
  for (const frame of frames) {
    if (t < frame.durationMs) return frame.canvas;
    t -= frame.durationMs;
  }
  return frames[frames.length - 1].canvas;
}

/**
 * Dual-mode animated invite exporter:
 * - Static image + Motion Overlay: captures the full card once and composites the 4s motion overlay.
 * - Animated Video (.mp4/.webm) or .gif background: captures the transparent high-res overlay
 *   (1080x1512 for 5:7 or 1080x1920 for 9:16), composites the looping video/GIF background frames
 *   with exact cover + zoom/pan framing + transparent overlay + optional motion overlay at 30fps,
 *   and encodes a share-ready .mp4 or .webm via MediaRecorder.
 */
export async function exportAnimatedInvite(
  options: AnimatedExportOptions
): Promise<AnimatedExportResult> {
  const {
    cardElement,
    aspectRatio,
    preset,
    mediaType,
    backgroundUrl,
    bgZoom = 100,
    bgPanX = 0,
    bgPanY = 0,
    onOverlayCaptured,
    onProgress,
  } = options;

  const format = detectAnimatedVideoFormat();
  if (!format) {
    throw new Error(
      'Your browser does not support in-browser video recording. Please try Chrome, Safari, or Edge.'
    );
  }

  onProgress?.(4);

  const { width, height } = getExportDimensions(aspectRatio);
  const cardRect = cardElement.getBoundingClientRect();
  const capturePixelRatio = Math.max(
    2,
    Math.min(4, width / Math.max(1, cardRect.width))
  );

  // When mediaType is video/gif, the caller hides the background layer so this capture
  // produces a 100% transparent high-res overlay (text, foil, backdrops, border, stickers).
  const overlayOrBaseCanvas = await toCanvas(cardElement, {
    pixelRatio: capturePixelRatio,
    cacheBust: true,
    backgroundColor: mediaType === 'image' ? '#1F2937' : 'rgba(0, 0, 0, 0)',
  });

  onOverlayCaptured?.();
  onProgress?.(10);

  let offscreenVideo: HTMLVideoElement | null = null;
  let gifFrames: DecodedGifFrame[] | null = null;
  let fallbackGifImg: HTMLImageElement | null = null;
  let loopDurationMs = MOTION_LOOP_DURATION_MS;

  if (mediaType === 'video') {
    offscreenVideo = await loadOffscreenVideo(backgroundUrl);
    if (
      Number.isFinite(offscreenVideo.duration) &&
      offscreenVideo.duration >= 2 &&
      offscreenVideo.duration <= 6
    ) {
      loopDurationMs = Math.round(offscreenVideo.duration * 1000);
    } else {
      loopDurationMs = 4500;
    }
    try {
      offscreenVideo.currentTime = 0;
    } catch {
      // Ignore if seek is not ready yet
    }
    await offscreenVideo.play();
  } else if (mediaType === 'gif') {
    gifFrames = await tryDecodeGifFrames(backgroundUrl);
    if (gifFrames) {
      const totalGifMs = gifFrames.reduce((acc, f) => acc + f.durationMs, 0);
      loopDurationMs =
        totalGifMs >= 3000 && totalGifMs <= 5500 ? totalGifMs : 4000;
    } else {
      fallbackGifImg = await loadImageElement(backgroundUrl);
      loopDurationMs = 4000;
    }
  }

  const recordCanvas = document.createElement('canvas');
  recordCanvas.width = width;
  recordCanvas.height = height;

  const ctx = recordCanvas.getContext('2d');
  if (!ctx) {
    offscreenVideo?.pause();
    throw new Error('Could not initialize 2D canvas context for video export.');
  }

  if (typeof recordCanvas.captureStream !== 'function') {
    offscreenVideo?.pause();
    throw new Error(
      'Canvas video capture is not supported in this browser. Please try Chrome, Safari, or Edge.'
    );
  }

  const drawFrame = (elapsedMs: number, progress: number) => {
    ctx.clearRect(0, 0, width, height);

    if (mediaType === 'video' && offscreenVideo) {
      ctx.fillStyle = '#0F1C2E';
      ctx.fillRect(0, 0, width, height);
      drawCoverWithTransform(
        ctx,
        offscreenVideo,
        offscreenVideo.videoWidth || width,
        offscreenVideo.videoHeight || height,
        width,
        height,
        bgZoom,
        bgPanX,
        bgPanY
      );
      ctx.drawImage(overlayOrBaseCanvas, 0, 0, width, height);
    } else if (mediaType === 'gif') {
      ctx.fillStyle = '#0F1C2E';
      ctx.fillRect(0, 0, width, height);
      if (gifFrames) {
        const frame = getGifFrameAtTime(gifFrames, elapsedMs);
        drawCoverWithTransform(
          ctx,
          frame,
          frame.width,
          frame.height,
          width,
          height,
          bgZoom,
          bgPanX,
          bgPanY
        );
      } else if (fallbackGifImg) {
        drawCoverWithTransform(
          ctx,
          fallbackGifImg,
          fallbackGifImg.naturalWidth || width,
          fallbackGifImg.naturalHeight || height,
          width,
          height,
          bgZoom,
          bgPanX,
          bgPanY
        );
      }
      ctx.drawImage(overlayOrBaseCanvas, 0, 0, width, height);
    } else {
      ctx.drawImage(overlayOrBaseCanvas, 0, 0, width, height);
    }

    if (preset === 'foil-shimmer' && progress < 0.15) {
      const fadeAlpha = 0.22 * (1 - progress / 0.15);
      ctx.fillStyle = `rgba(15, 28, 46, ${fadeAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }

    if (preset !== 'none') {
      drawMotionOverlay(ctx, width, height, preset, progress);
    }
  };

  // Draw initial frame before starting MediaRecorder so frame 0 is never blank
  drawFrame(0, 0);

  const stream = recordCanvas.captureStream(30);
  const chunks: BlobPart[] = [];

  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: 6_000_000,
  };
  if (MediaRecorder.isTypeSupported(format.mimeType)) {
    recorderOptions.mimeType = format.mimeType;
  }

  const recorder = new MediaRecorder(stream, recorderOptions);

  const cleanupMedia = () => {
    stream.getTracks().forEach((track) => track.stop());
    if (offscreenVideo) {
      offscreenVideo.pause();
      offscreenVideo.src = '';
    }
  };

  const recordingPromise = new Promise<AnimatedExportResult>((resolve, reject) => {
    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onerror = () => {
      cleanupMedia();
      reject(new Error('Video encoding failed. Please try again.'));
    };

    recorder.onstop = () => {
      cleanupMedia();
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
      const clampedElapsed = Math.min(elapsed, loopDurationMs);
      const progress = clampedElapsed / loopDurationMs;

      drawFrame(clampedElapsed, progress);

      const pct = Math.min(96, Math.max(12, Math.round(12 + progress * 84)));
      onProgress?.(pct);

      if (elapsed < loopDurationMs) {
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
