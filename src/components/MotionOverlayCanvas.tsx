import { useEffect, useRef, useState } from 'react';
import type {
  CustomParticleConfig,
  MotionEffectDensity,
  MotionEffectPreset,
  ParticleTuningConfig,
} from '../types/evite';
import {
  drawMotionOverlay,
  loadCorsSafeSpriteImage,
  MOTION_LOOP_DURATION_MS,
} from '../utils/motionEngine';

interface MotionOverlayCanvasProps {
  preset: MotionEffectPreset;
  density?: MotionEffectDensity;
  tuning?: Partial<ParticleTuningConfig> | null;
  customParticle?: CustomParticleConfig | null;
  replayKey: number;
  hidden?: boolean;
}

export function MotionOverlayCanvas({
  preset,
  density = 'medium',
  tuning = null,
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

    const getHostElement = () => canvas.parentElement ?? canvas;

    const syncSize = () => {
      const host = getHostElement();
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nextDpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 3);
      cssWidth = rect.width;
      cssHeight = rect.height;
      dpr = nextDpr;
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
      resizeObserver.observe(getHostElement());
      if (canvas.parentElement) {
        resizeObserver.observe(canvas);
      }
    }
    window.addEventListener('resize', syncSize);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderFrame = (progress: number) => {
      // Re-sync live host bounds & DPR every frame so aspect-ratio transitions
      // (5:7 <-> 7:5 <-> 9:16) and browser zoom (125%-200% DPI) never clip or stall
      syncSize();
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
        loadedSpriteImg,
        tuning
      );
    };

    if (prefersReducedMotion) {
      renderFrame(0.28);
      return () => {
        window.removeEventListener('resize', syncSize);
        resizeObserver?.disconnect();
      };
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - startTime);
      // Continuous progress (no modulo jump) so custom sprites & particles fall seamlessly
      const progress = elapsed / MOTION_LOOP_DURATION_MS;
      renderFrame(progress);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncSize);
      resizeObserver?.disconnect();
    };
  }, [preset, density, tuning, customParticle, loadedSpriteImg, replayKey, hidden]);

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
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
      className="pointer-events-none absolute inset-0 z-[18] block h-full w-full select-none"
    />
  );
}
