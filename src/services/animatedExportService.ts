import { toCanvas } from 'html-to-image';
import type {
  AspectRatioMode,
  BackgroundMediaType,
  CustomParticleConfig,
  MotionEffectDensity,
  MotionEffectPreset,
  ParticleTuningConfig,
  PlacedElement,
} from '../types/evite';
import { getStickerById, renderStickerSvgMarkup } from '../data/stickers';
import {
  computeElementAnimationFrame,
  detectElementMediaType,
} from '../utils/elementAnimationEngine';
import {
  drawMotionOverlay,
  loadCorsSafeSpriteImage,
  MOTION_LOOP_DURATION_MS,
} from '../utils/motionEngine';
import { getAspectRatioConfig } from '../utils/aspectRatios';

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
  /** Hard paywall guard: must be true (verified paid order or Admin Sandbox Mode) */
  canDownload: boolean;
  aspectRatio: AspectRatioMode;
  preset: MotionEffectPreset;
  density?: MotionEffectDensity;
  tuning?: Partial<ParticleTuningConfig> | null;
  customParticle?: CustomParticleConfig | null;
  mediaType: BackgroundMediaType;
  backgroundUrl: string;
  bgZoom?: number;
  bgPanX?: number;
  bgPanY?: number;
  /** Animated elements (preset animations, GIFs, or WebM/MP4 stickers) composited at 30fps */
  animatedElements?: PlacedElement[];
  onOverlayCaptured?: () => void;
  onProgress?: (percent: number) => void;
}

const PREFERRED_AUDIO_VIDEO_MIME_TYPES: AnimatedVideoFormat[] = [
  { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', extension: 'mp4' },
  { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4' },
  { mimeType: 'video/mp4', extension: 'mp4' },
  { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
  { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
  { mimeType: 'video/webm', extension: 'webm' },
];

const PREFERRED_VIDEO_ONLY_MIME_TYPES: AnimatedVideoFormat[] = [
  { mimeType: 'video/mp4;codecs=avc1.42E01E', extension: 'mp4' },
  { mimeType: 'video/mp4;codecs=h264', extension: 'mp4' },
  { mimeType: 'video/mp4', extension: 'mp4' },
  { mimeType: 'video/webm;codecs=vp9', extension: 'webm' },
  { mimeType: 'video/webm;codecs=vp8', extension: 'webm' },
  { mimeType: 'video/webm', extension: 'webm' },
];

interface CaptureableVideoElement extends HTMLVideoElement {
  captureStream?: (frameRate?: number) => MediaStream;
  mozCaptureStream?: (frameRate?: number) => MediaStream;
}

let sharedAudioContext: AudioContext | null = null;

function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new AudioCtx();
  }
  return sharedAudioContext;
}

export function detectAnimatedVideoFormat(
  withAudio = false
): AnimatedVideoFormat | null {
  if (
    typeof window === 'undefined' ||
    typeof MediaRecorder === 'undefined' ||
    typeof HTMLCanvasElement === 'undefined'
  ) {
    return null;
  }

  const candidates = withAudio
    ? PREFERRED_AUDIO_VIDEO_MIME_TYPES
    : PREFERRED_VIDEO_ONLY_MIME_TYPES;

  for (const candidate of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
        return candidate;
      }
    } catch {
      // Continue trying next candidate
    }
  }

  return null;
}

export function getExportDimensions(aspectRatio: AspectRatioMode): {
  width: number;
  height: number;
} {
  return getAspectRatioConfig(aspectRatio).videoDimensions;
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

function isExternalVideoUrl(url: string): boolean {
  if (!url || url.startsWith('blob:') || url.startsWith('data:')) return false;
  try {
    const parsed = new URL(url, window.location.origin);
    if (/\.supabase\.co$/i.test(parsed.hostname)) return true;
    return parsed.origin !== window.location.origin;
  } catch {
    return false;
  }
}

function isSecurityError(err: unknown): boolean {
  if (err instanceof DOMException && err.name === 'SecurityError') return true;
  if (err instanceof Error && /SecurityError|tainted|cross-origin/i.test(err.message)) {
    return true;
  }
  return false;
}

async function fetchVideoAsSameOriginBlobUrl(videoUrl: string): Promise<string> {
  const res = await fetch(videoUrl, { mode: 'cors' });
  if (!res.ok) {
    throw new Error(`Could not fetch background video (${res.status}).`);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

async function loadOffscreenVideo(url: string): Promise<CaptureableVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video') as CaptureableVideoElement;
    // Set crossOrigin BEFORE src so CORS headers are negotiated cleanly for canvas + WebAudio
    video.crossOrigin = 'anonymous';
    video.playsInline = true;
    video.loop = false;
    video.muted = false;
    video.defaultMuted = false;
    video.volume = 1;
    video.preload = 'auto';

    // Attach offscreen to DOM so Chrome/Safari reliably expose media audio tracks
    video.style.position = 'fixed';
    video.style.left = '-9999px';
    video.style.top = '-9999px';
    video.style.width = '1px';
    video.style.height = '1px';
    video.style.opacity = '0.001';
    video.style.pointerEvents = 'none';
    document.body.appendChild(video);

    const cleanupListeners = () => {
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('error', onError);
    };

    const onReady = () => {
      cleanupListeners();
      resolve(video);
    };

    const onError = () => {
      cleanupListeners();
      video.remove();
      reject(
        new Error(
          'Could not load the background video for export. Please verify the video URL allows CORS or re-upload the file.'
        )
      );
    };

    video.addEventListener('loadeddata', onReady);
    video.addEventListener('error', onError);
    video.src = url;
    video.load();
  });
}

/**
 * Extracts audio tracks from the source `<video>` element using `captureStream()` /
 * `mozCaptureStream()`, with a singleton `AudioContext` + `createMediaStreamDestination()`
 * fallback for browsers (like Safari) where `video.captureStream` is unavailable.
 */
async function extractVideoAudioTracks(video: CaptureableVideoElement): Promise<{
  audioTracks: MediaStreamTrack[];
  cleanupAudio: () => void;
}> {
  let sourceStream: MediaStream | null = null;
  let audioTracks: MediaStreamTrack[] = [];

  try {
    if (typeof video.captureStream === 'function') {
      sourceStream = video.captureStream();
      audioTracks = sourceStream.getAudioTracks();
    } else if (typeof video.mozCaptureStream === 'function') {
      sourceStream = video.mozCaptureStream();
      audioTracks = sourceStream.getAudioTracks();
    }
  } catch {
    audioTracks = [];
  }

  if (audioTracks.length > 0) {
    return {
      audioTracks,
      cleanupAudio: () => {
        sourceStream?.getTracks().forEach((t) => t.stop());
      },
    };
  }

  // Fallback for Safari / browsers without HTMLMediaElement.captureStream
  const hasNativeCapture =
    typeof video.captureStream === 'function' ||
    typeof video.mozCaptureStream === 'function';

  if (!hasNativeCapture) {
    try {
      const audioCtx = getSharedAudioContext();
      if (audioCtx) {
        if (audioCtx.state === 'suspended') {
          await audioCtx.resume();
        }
        const mediaSource = audioCtx.createMediaElementSource(video);
        const dest = audioCtx.createMediaStreamDestination();
        mediaSource.connect(dest);
        const ctxAudioTracks = dest.stream.getAudioTracks();
        if (ctxAudioTracks.length > 0) {
          return {
            audioTracks: ctxAudioTracks,
            cleanupAudio: () => {
              try {
                mediaSource.disconnect();
              } catch {
                // Ignore disconnect errors
              }
              ctxAudioTracks.forEach((t) => t.stop());
            },
          };
        }
        mediaSource.disconnect();
      }
    } catch {
      // Gracefully fall back to video-only if AudioContext source capture fails (e.g. CORS)
    }
  }

  return {
    audioTracks: [],
    cleanupAudio: () => {
      sourceStream?.getTracks().forEach((t) => t.stop());
    },
  };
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
 *   (1080x1512 for 5:7 or 1080x1920 for 9:16), composites looping background frames + transparent
 *   overlay + optional motion overlay at 30fps, merges the background video's audio track when
 *   present, and encodes a share-ready .mp4 or .webm via MediaRecorder.
 */
export async function exportAnimatedInvite(
  options: AnimatedExportOptions
): Promise<AnimatedExportResult> {
  if (!options.canDownload) {
    throw new Error('Download locked: payment verification required.');
  }
  const {
    cardElement,
    aspectRatio,
    preset,
    density = 'medium',
    tuning = null,
    customParticle = null,
    mediaType,
    backgroundUrl,
    bgZoom = 100,
    bgPanX = 0,
    bgPanY = 0,
    animatedElements = [],
    onOverlayCaptured,
    onProgress,
  } = options;

  if (
    typeof window === 'undefined' ||
    typeof MediaRecorder === 'undefined' ||
    typeof HTMLCanvasElement === 'undefined'
  ) {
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

  const exportState: {
    offscreenVideo: CaptureableVideoElement | null;
    tempVideoBlobUrl: string | null;
  } = {
    offscreenVideo: null,
    tempVideoBlobUrl: null,
  };
  let audioTracks: MediaStreamTrack[] = [];
  let cleanupAudio: () => void = () => {};
  let gifFrames: DecodedGifFrame[] | null = null;
  let fallbackGifImg: HTMLImageElement | null = null;
  let loopDurationMs = MOTION_LOOP_DURATION_MS;

  const disposeOffscreenVideo = () => {
    if (exportState.offscreenVideo) {
      exportState.offscreenVideo.pause();
      exportState.offscreenVideo.src = '';
      exportState.offscreenVideo.remove();
      exportState.offscreenVideo = null;
    }
  };

  const revokeTempBlob = () => {
    if (exportState.tempVideoBlobUrl) {
      URL.revokeObjectURL(exportState.tempVideoBlobUrl);
      exportState.tempVideoBlobUrl = null;
    }
  };

  // Preload animated elements (built-in SVG stickers, static PNG/SVG, GIFs, or WebM/MP4 videos)
  interface PreparedAnimatedElement {
    el: PlacedElement;
    baseWidthPx: number;
    img?: HTMLImageElement;
    gifFrames?: DecodedGifFrame[];
    video?: HTMLVideoElement;
    tempUrl?: string;
  }

  const preparedAnimatedElements: PreparedAnimatedElement[] = [];
  let customParticleSpriteImg: HTMLImageElement | null = null;
  let customParticleTempBlobUrl: string | undefined;

  if (preset === 'custom-sprite' && customParticle?.spriteUrl) {
    try {
      const loaded = await loadCorsSafeSpriteImage(customParticle.spriteUrl);
      customParticleSpriteImg = loaded.img;
      customParticleTempBlobUrl = loaded.tempBlobUrl;
    } catch (err) {
      console.warn('[animatedExportService] Could not load custom particle sprite:', err);
    }
  }

  const disposeAnimatedElements = () => {
    if (customParticleTempBlobUrl) {
      URL.revokeObjectURL(customParticleTempBlobUrl);
      customParticleTempBlobUrl = undefined;
    }
    for (const item of preparedAnimatedElements) {
      if (item.video) {
        item.video.pause();
        item.video.src = '';
        item.video.remove();
      }
      if (item.tempUrl) {
        URL.revokeObjectURL(item.tempUrl);
      }
    }
    preparedAnimatedElements.length = 0;
  };

  const previewToExportScale = width / Math.max(1, cardRect.width);

  for (const el of animatedElements) {
    try {
      if (el.customUrl) {
        const elMedia = detectElementMediaType(el.customUrl, el.mediaType);
        if (elMedia === 'gif') {
          const decoded = await tryDecodeGifFrames(el.customUrl);
          if (decoded && decoded.length > 0) {
            preparedAnimatedElements.push({
              el,
              baseWidthPx: 110,
              gifFrames: decoded,
            });
          } else {
            const img = await loadImageElement(el.customUrl);
            preparedAnimatedElements.push({ el, baseWidthPx: 110, img });
          }
        } else if (elMedia === 'video') {
          let srcUrl = el.customUrl;
          let tempUrl: string | undefined;
          if (isExternalVideoUrl(el.customUrl)) {
            try {
              tempUrl = await fetchVideoAsSameOriginBlobUrl(el.customUrl);
              srcUrl = tempUrl;
            } catch {
              // Fallback to direct CORS URL
            }
          }
          const vid = document.createElement('video');
          vid.crossOrigin = 'anonymous';
          vid.playsInline = true;
          vid.loop = true;
          vid.muted = true;
          vid.preload = 'auto';
          vid.style.position = 'fixed';
          vid.style.left = '-9999px';
          vid.style.top = '-9999px';
          vid.style.width = '1px';
          vid.style.height = '1px';
          vid.style.opacity = '0.001';
          document.body.appendChild(vid);
          await new Promise<void>((resolve, reject) => {
            const onReady = () => {
              vid.removeEventListener('loadeddata', onReady);
              vid.removeEventListener('error', onErr);
              resolve();
            };
            const onErr = () => {
              vid.removeEventListener('loadeddata', onReady);
              vid.removeEventListener('error', onErr);
              reject(new Error('Element video failed'));
            };
            vid.addEventListener('loadeddata', onReady);
            vid.addEventListener('error', onErr);
            vid.src = srcUrl;
            vid.load();
          });
          vid.currentTime = 0;
          await vid.play().catch(() => {});
          preparedAnimatedElements.push({
            el,
            baseWidthPx: 110,
            video: vid,
            tempUrl,
          });
        } else {
          const img = await loadImageElement(el.customUrl);
          preparedAnimatedElements.push({ el, baseWidthPx: 110, img });
        }
      } else {
        const def = getStickerById(el.stickerId);
        if (!def) continue;
        const inner = renderStickerSvgMarkup(def, {
          customText: el.customText,
          finish: el.finish ?? 'solid',
          uid: `export-${el.uid}`,
        });
        const svgDoc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${def.viewBox}" style="color:${el.color};overflow:visible;">${inner}</svg>`;
        const blob = new Blob([svgDoc], { type: 'image/svg+xml;charset=utf-8' });
        const tempUrl = URL.createObjectURL(blob);
        const img = await loadImageElement(tempUrl);
        preparedAnimatedElements.push({
          el,
          baseWidthPx: def.defaultWidth,
          img,
          tempUrl,
        });
      }
    } catch (err) {
      console.warn('[animatedExportService] Skipping animated element:', err);
    }
  }

  const prepareOffscreenVideoForExport = async (
    forceBlobFetch: boolean
  ): Promise<void> => {
    cleanupAudio();
    audioTracks = [];
    disposeOffscreenVideo();

    let sourceUrl = backgroundUrl;
    if (
      (forceBlobFetch || isExternalVideoUrl(backgroundUrl)) &&
      !backgroundUrl.startsWith('blob:') &&
      !backgroundUrl.startsWith('data:')
    ) {
      if (!exportState.tempVideoBlobUrl) {
        exportState.tempVideoBlobUrl = await fetchVideoAsSameOriginBlobUrl(backgroundUrl);
      }
      sourceUrl = exportState.tempVideoBlobUrl;
    }

    const loadedVideo = await loadOffscreenVideo(sourceUrl);
    exportState.offscreenVideo = loadedVideo;

    const rawDurationSec =
      Number.isFinite(loadedVideo.duration) && loadedVideo.duration > 0
        ? loadedVideo.duration
        : 5;
    loopDurationMs = Math.round(Math.min(rawDurationSec, 15) * 1000);

    loadedVideo.muted = false;
    loadedVideo.volume = 1;
    try {
      loadedVideo.currentTime = 0;
    } catch {
      // Ignore if seek is not ready yet
    }

    try {
      await loadedVideo.play();
    } catch {
      // If unmuted autoplay is blocked, fall back to muted playback so video still exports
      loadedVideo.muted = true;
      await loadedVideo.play();
    }

    if (!loadedVideo.muted) {
      const extracted = await extractVideoAudioTracks(loadedVideo);
      audioTracks = extracted.audioTracks;
      cleanupAudio = extracted.cleanupAudio;
    }
  };

  if (mediaType === 'video') {
    try {
      await prepareOffscreenVideoForExport(false);
    } catch (err) {
      if (isSecurityError(err) && !exportState.tempVideoBlobUrl) {
        await prepareOffscreenVideoForExport(true);
      } else {
        disposeOffscreenVideo();
        revokeTempBlob();
        throw err;
      }
    }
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
    cleanupAudio();
    disposeOffscreenVideo();
    revokeTempBlob();
    throw new Error('Could not initialize 2D canvas context for video export.');
  }

  if (typeof recordCanvas.captureStream !== 'function') {
    cleanupAudio();
    disposeOffscreenVideo();
    revokeTempBlob();
    throw new Error(
      'Canvas video capture is not supported in this browser. Please try Chrome, Safari, or Edge.'
    );
  }

  const drawFrame = (elapsedMs: number, progress: number) => {
    ctx.clearRect(0, 0, width, height);

    if (mediaType === 'video' && exportState.offscreenVideo) {
      ctx.fillStyle = '#0F1C2E';
      ctx.fillRect(0, 0, width, height);
      drawCoverWithTransform(
        ctx,
        exportState.offscreenVideo,
        exportState.offscreenVideo.videoWidth || width,
        exportState.offscreenVideo.videoHeight || height,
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
      drawMotionOverlay(
        ctx,
        width,
        height,
        preset,
        progress,
        density,
        customParticle,
        customParticleSpriteImg,
        tuning
      );
    }

    // Composite animated elements / stickers at 30fps with deterministic keyframe transforms
    for (const item of preparedAnimatedElements) {
      const { el, baseWidthPx } = item;
      let source: CanvasImageSource | null = null;
      let srcW = 0;
      let srcH = 0;

      if (item.gifFrames && item.gifFrames.length > 0) {
        const frame = getGifFrameAtTime(item.gifFrames, elapsedMs);
        source = frame;
        srcW = frame.width;
        srcH = frame.height;
      } else if (item.video && item.video.readyState >= 2) {
        source = item.video;
        srcW = item.video.videoWidth || 200;
        srcH = item.video.videoHeight || 200;
      } else if (item.img) {
        source = item.img;
        srcW = item.img.naturalWidth || baseWidthPx;
        srcH = item.img.naturalHeight || baseWidthPx;
      }

      if (!source || srcW <= 0 || srcH <= 0) continue;

      const anim = computeElementAnimationFrame(
        el.animation,
        elapsedMs,
        el.animationSpeed ?? 1,
        el.animationIntensity ?? 100
      );

      const drawW = baseWidthPx * previewToExportScale;
      const drawH = drawW * (srcH / srcW);
      const cx = (el.x / 100) * width + anim.txPx * previewToExportScale;
      const cy = (el.y / 100) * height + anim.tyPx * previewToExportScale;
      const totalScale = el.scale * anim.scaleMult;
      const totalRad = ((el.rotation + anim.rotateDeg) * Math.PI) / 180;
      const totalAlpha = Math.max(0, Math.min(1, el.opacity * anim.opacityMult));

      ctx.save();
      ctx.globalAlpha = totalAlpha;
      ctx.translate(cx, cy);
      ctx.rotate(totalRad);
      ctx.scale(totalScale, totalScale);
      ctx.drawImage(source, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    }
  };

  // Draw initial frame and open canvas stream (retrying with a same-origin blob URL
  // if any SecurityError is ever thrown on captureStream)
  let canvasStream: MediaStream;
  try {
    drawFrame(0, 0);
    canvasStream = recordCanvas.captureStream(30);
  } catch (err) {
    if (
      mediaType === 'video' &&
      isSecurityError(err) &&
      !exportState.tempVideoBlobUrl &&
      !backgroundUrl.startsWith('blob:')
    ) {
      await prepareOffscreenVideoForExport(true);
      drawFrame(0, 0);
      canvasStream = recordCanvas.captureStream(30);
    } else {
      cleanupAudio();
      disposeOffscreenVideo();
      revokeTempBlob();
      throw err;
    }
  }

  const combinedTracks: MediaStreamTrack[] = [
    ...canvasStream.getVideoTracks(),
    ...audioTracks,
  ];
  const combinedStream = new MediaStream(combinedTracks);

  const hasAudio = audioTracks.length > 0;
  const format = detectAnimatedVideoFormat(hasAudio);

  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: 6_000_000,
    ...(hasAudio ? { audioBitsPerSecond: 128_000 } : {}),
  };
  if (format && MediaRecorder.isTypeSupported(format.mimeType)) {
    recorderOptions.mimeType = format.mimeType;
  }

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(combinedStream, recorderOptions);
  } catch {
    // Graceful fallback to browser-default MediaRecorder codec if explicit options fail
    recorder = new MediaRecorder(combinedStream);
  }

  const chunks: BlobPart[] = [];

  const cleanupMedia = () => {
    canvasStream.getTracks().forEach((track) => track.stop());
    cleanupAudio();
    disposeOffscreenVideo();
    disposeAnimatedElements();
    revokeTempBlob();
    // Ensure the live preview <video> element keeps playing smoothly in its normal loop
    const livePreviewVideo = cardElement.querySelector<HTMLVideoElement>(
      'video[data-evite-bg-video="true"]'
    );
    if (livePreviewVideo) {
      livePreviewVideo.muted = true;
      livePreviewVideo.loop = true;
      void livePreviewVideo.play().catch(() => {});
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
      const finalMime = recorder.mimeType || format?.mimeType || 'video/webm';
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
