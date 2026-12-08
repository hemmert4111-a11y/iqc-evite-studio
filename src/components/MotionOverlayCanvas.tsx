import { useEffect, useRef } from 'react';
import type { MotionEffectDensity, MotionEffectPreset } from '../types/evite';
import {
  drawMotionOverlay,
  MOTION_LOOP_DURATION_MS,
} from '../utils/motionEngine';

interface MotionOverlayCanvasProps {
  preset: MotionEffectPreset;
  density?: MotionEffectDensity;
  replayKey: number;
  hidden?: boolean;
}

export function MotionOverlayCanvas({
  preset,
  density = 'medium',
  replayKey,
  hidden = false,
}: MotionOverlayCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (preset === 'none' || hidden) return;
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
      drawMotionOverlay(ctx, cssWidth, cssHeight, preset, progress, density);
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
  }, [preset, density, replayKey, hidden]);

  if (preset === 'none' || hidden) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-motion-overlay="true"
      className="pointer-events-none absolute inset-0 z-[18] h-full w-full"
    />
  );
}
