import { useEffect, useRef, useState } from 'react';
import type {
  CustomParticleConfig,
  MotionEffectDensity,
  MotionEffectPreset,
} from '../types/evite';
import {
  drawMotionOverlay,
  loadCorsSafeSpriteImage,
  MOTION_LOOP_DURATION_MS,
} from '../utils/motionEngine';

interface MotionOverlayCanvasProps {
  preset: MotionEffectPreset;
  density?: MotionEffectDensity;
  customParticle?: CustomParticleConfig | null;
  replayKey: number;
  hidden?: boolean;
}

export function MotionOverlayCanvas({
  preset,
  density = 'medium',
  customParticle = null,
  replayKey,
  hidden = false,
}: MotionOverlayCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loadedSpriteImg, setLoadedSpriteImg] = useState<HTMLImageElement | null>(null);

  const spriteUrl =
    preset === 'custom-sprite' ? customParticle?.spriteUrl ?? null : null;

  // Load CORS-safe sprite image whenever custom sprite URL changes
  useEffect(() => {
    if (!spriteUrl) {
      setLoadedSpriteImg(null);
      return;
    }

    let cancelled = false;
    let tempBlobUrl: string | undefined;

    void loadCorsSafeSpriteImage(spriteUrl)
      .then((res) => {
        tempBlobUrl = res.tempBlobUrl;
        if (!cancelled) {
          setLoadedSpriteImg(res.img);
        } else if (tempBlobUrl) {
          URL.revokeObjectURL(tempBlobUrl);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadedSpriteImg(null);
      });

    return () => {
      cancelled = true;
      if (tempBlobUrl) {
        URL.revokeObjectURL(tempBlobUrl);
      }
    };
  }, [spriteUrl]);

  useEffect(() => {
    if (preset === 'none' || hidden) return;
    if (preset === 'custom-sprite' && (!customParticle || !loadedSpriteImg)) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cssWidth = 0;
    let cssHeight = 0;
    let dpr = 1;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssWidth = rect.width;
      cssHeight = rect.height;
      const targetW = Math.max(2, Math.round(cssWidth * dpr));
      const targetH = Math.max(2, Math.round(cssHeight * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    syncSize();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(syncSize);
      resizeObserver.observe(canvas);
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderFrame = (progress: number) => {
      if (cssWidth <= 0 || cssHeight <= 0) syncSize();
      if (cssWidth <= 0 || cssHeight <= 0) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssWidth, cssHeight);
      drawMotionOverlay(
        ctx,
        cssWidth,
        cssHeight,
        preset,
        progress,
        density,
        customParticle,
        loadedSpriteImg
      );
    };

    if (prefersReducedMotion) {
      renderFrame(0.28);
      return () => {
        resizeObserver?.disconnect();
      };
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = (elapsed % MOTION_LOOP_DURATION_MS) / MOTION_LOOP_DURATION_MS;
      renderFrame(progress);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
    };
  }, [preset, density, customParticle, loadedSpriteImg, replayKey, hidden]);

  if (preset === 'none' || hidden) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-motion-overlay="true"
      draggable={false}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className="pointer-events-none absolute inset-0 z-[18] h-full w-full select-none"
    />
  );
}
