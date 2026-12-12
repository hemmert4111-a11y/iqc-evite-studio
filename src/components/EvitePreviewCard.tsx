import { forwardRef, useEffect, useRef, useState } from 'react';
import {
  Hand,
  ImagePlus,
  Minus,
  Move,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  BackdropCornerRadius,
  CustomTextBox,
  ElementFinish,
  EviteDesign,
  EviteTemplate,
  PlacedElement,
  PlacedPhotoFrame,
  TextEffectMode,
} from '../types/evite';
import { getFontStyleOption } from '../data/templates';
import { getStickerById, renderStickerSvgMarkup } from '../data/stickers';
import {
  getElementAnimationCssProps,
  isElementAnimated,
} from '../utils/elementAnimationEngine';
import {
  getCustomFrameBorderRadius,
  getPictureFrameDef,
  HEART_CLIP_PATH_D,
} from '../data/pictureFrames';
import { detectMediaTypeFromUrl } from '../utils/mediaUtils';
import { computeSilhouetteMaskFromUrl } from '../utils/frameTransparency';
import {
  getBodyTextColorStyle,
  getFallbackSolidColor,
  getGradientTextCss,
  isGradientValue,
  parseColorGradient,
} from '../utils/colorGradients';
import { getAspectRatioConfig } from '../utils/aspectRatios';
import {
  applyMagneticCenterSnap,
  clampTextOffset,
  computeDynamicTextBounds,
  formatTextOffsetPercent,
  resolveTextOffsets,
} from '../utils/textPositioning';
import { MotionOverlayCanvas } from './MotionOverlayCanvas';
import { UnlinkedTextLayer } from './UnlinkedTextLayer';
import { CustomTextLayer } from './text-suite/CustomTextLayer';
import type { TextElementRole, TextElementStyle } from '../utils/textElements';
import {
  buildTextSuiteCss,
  resolveHiddenFields,
  resolveTextTargetStyle,
} from '../utils/textSuitePresets';

interface EvitePreviewCardProps {
  design: EviteDesign;
  template: EviteTemplate;
  selectedElementUid: string | null;
  selectedFrameUid?: string | null;
  isUnlocked?: boolean;
  isExporting?: boolean;
  hideBackgroundForOverlayCapture?: boolean;
  hideAnimatedElementsForVideoCapture?: boolean;
  motionReplayKey?: number;
  onSelectElement: (uid: string | null) => void;
  onMoveElement: (uid: string, x: number, y: number) => void;
  onSelectPhotoFrame?: (uid: string | null) => void;
  onMovePhotoFrame?: (uid: string, x: number, y: number) => void;
  onUpdatePhotoFrame?: (
    uid: string,
    patch: Partial<PlacedPhotoFrame>,
    options?: { coalesce?: boolean }
  ) => void;
  onUploadPhotoIntoFrame?: (uid: string, photoDataUrl: string) => void;
  onUpdateTextOffset?: (
    offsetX: number,
    offsetY: number,
    options?: { coalesce?: boolean; record?: boolean }
  ) => void;
  activeUnlinkedRole?: TextElementRole;
  onSelectUnlinkedRole?: (role: TextElementRole) => void;
  onUpdateUnlinkedTextElement?: (
    role: TextElementRole,
    patch: Partial<TextElementStyle>,
    options?: { coalesce?: boolean; record?: boolean }
  ) => void;
  selectedCustomTextId?: string | null;
  onSelectCustomText?: (id: string | null) => void;
  onUpdateCustomTextBox?: (
    id: string,
    patch: Partial<CustomTextBox>,
    options?: { coalesce?: boolean; record?: boolean }
  ) => void;
  onDuplicateCustomTextBox?: (id: string) => void;
  onDeleteCustomTextBox?: (id: string) => void;
}

const WATERMARK_ROWS = Array.from({ length: 11 }, (_, i) => i);

const FOIL_GRADIENTS: Record<'gold' | 'rose-gold' | 'silver', string> = {
  gold: 'linear-gradient(135deg, #FFF5C8 0%, #E5C158 28%, #A5781A 56%, #F6DF8E 82%, #C99C33 100%)',
  'rose-gold':
    'linear-gradient(135deg, #FDE8E1 0%, #E7ABA0 30%, #A9645B 58%, #F7CFC4 84%, #C98278 100%)',
  silver:
    'linear-gradient(135deg, #FFFFFF 0%, #D9E0E8 30%, #7C8897 58%, #F1F5F9 84%, #A8B3C2 100%)',
};

export const EvitePreviewCard = forwardRef<HTMLDivElement, EvitePreviewCardProps>(
  function EvitePreviewCard(
    {
      design,
      template,
      selectedElementUid,
      selectedFrameUid = null,
      isUnlocked,
      isExporting = false,
      hideBackgroundForOverlayCapture = false,
      hideAnimatedElementsForVideoCapture = false,
      motionReplayKey = 0,
      onSelectElement,
      onMoveElement,
      onSelectPhotoFrame,
      onMovePhotoFrame,
      onUpdatePhotoFrame,
      onUploadPhotoIntoFrame,
      onUpdateTextOffset,
      activeUnlinkedRole = 'headline',
      onSelectUnlinkedRole,
      onUpdateUnlinkedTextElement,
      selectedCustomTextId = null,
      onSelectCustomText,
      onUpdateCustomTextBox,
      onDuplicateCustomTextBox,
      onDeleteCustomTextBox,
    },
    ref
  ) {
    const { styleConfig } = design;
    const isEffectivePaid = isUnlocked ?? design.isPaid;
    const headlineFont = getFontStyleOption(design.fontStyle);
    const bodyFont = getFontStyleOption(styleConfig.bodyFontStyle);
    const resolvedTextOffsets = resolveTextOffsets(styleConfig);
    const [textDragUi, setTextDragUi] = useState<{
      active: boolean;
      snappedX: boolean;
      snappedY: boolean;
      x: number;
      y: number;
    }>({
      active: false,
      snappedX: false,
      snappedY: false,
      x: 0,
      y: 0,
    });
    const textDragRef = useRef<{
      pointerId: number;
      startClientX: number;
      startClientY: number;
      startOffsetX: number;
      startOffsetY: number;
      cardRect: DOMRect;
      bounds: { minX: number; maxX: number; minY: number; maxY: number };
      hasMoved: boolean;
      recordedHistory: boolean;
    } | null>(null);

    const canDragText =
      !isExporting && !hideBackgroundForOverlayCapture && Boolean(onUpdateTextOffset);

    const handleTextPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!canDragText || !onUpdateTextOffset) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.stopPropagation();

      const canvasEl = e.currentTarget.closest('[data-evite-canvas="true"]');
      if (!canvasEl) return;
      const cardRect = canvasEl.getBoundingClientRect();
      if (cardRect.width <= 0 || cardRect.height <= 0) return;

      const contentRect = e.currentTarget.getBoundingClientRect();
      const bounds = computeDynamicTextBounds(
        cardRect.width,
        cardRect.height,
        contentRect.width,
        contentRect.height
      );

      onSelectElement(null);
      onSelectPhotoFrame?.(null);

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }

      textDragRef.current = {
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startOffsetX: resolvedTextOffsets.x,
        startOffsetY: resolvedTextOffsets.y,
        cardRect,
        bounds,
        hasMoved: false,
        recordedHistory: false,
      };
    };

    const handleTextPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = textDragRef.current;
      if (!drag || e.pointerId !== drag.pointerId || !onUpdateTextOffset) return;
      e.stopPropagation();

      const dxPx = e.clientX - drag.startClientX;
      const dyPx = e.clientY - drag.startClientY;
      if (!drag.hasMoved && Math.hypot(dxPx, dyPx) < 2.5) return;
      drag.hasMoved = true;

      const rawX = clampTextOffset(
        drag.startOffsetX + (dxPx / drag.cardRect.width) * 100,
        drag.bounds.minX,
        drag.bounds.maxX
      );
      const rawY = clampTextOffset(
        drag.startOffsetY + (dyPx / drag.cardRect.height) * 100,
        drag.bounds.minY,
        drag.bounds.maxY
      );
      const snapped = applyMagneticCenterSnap(rawX, rawY);

      setTextDragUi({
        active: true,
        snappedX: snapped.snappedX,
        snappedY: snapped.snappedY,
        x: snapped.x,
        y: snapped.y,
      });

      // Record a single Undo/Redo snapshot on the first move of this drag gesture
      const shouldRecord = !drag.recordedHistory;
      drag.recordedHistory = true;
      onUpdateTextOffset(snapped.x, snapped.y, { record: shouldRecord });
    };

    const handleTextPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = textDragRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      e.stopPropagation();
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      textDragRef.current = null;
      setTextDragUi((prev) =>
        prev.active
          ? { ...prev, active: false, snappedX: false, snappedY: false }
          : prev
      );
    };
    const bgVideoRef = useRef<HTMLVideoElement>(null);
    const isVideoBackground =
      detectMediaTypeFromUrl(template.imageUrl, template.mediaType) === 'video';

    const [isVideoPlaying, setIsVideoPlaying] = useState(true);
    const [isVideoMuted, setIsVideoMuted] = useState(true);
    const [videoDecodeError, setVideoDecodeError] = useState(false);
    const [videoVolume, setVideoVolume] = useState(1);
    const [videoCurrentTime, setVideoCurrentTime] = useState(0);
    const [videoDuration, setVideoDuration] = useState(0);
    const [controlsVisibleOnTap, setControlsVisibleOnTap] = useState(false);
    const volumeRef = useRef(1);

    // Reset decode error flag whenever the background source changes
    useEffect(() => {
      setVideoDecodeError(false);
    }, [template.id, template.imageUrl]);

    // Reliable muted autoplay on mount or whenever a new video template is selected
    useEffect(() => {
      if (!isVideoBackground || hideBackgroundForOverlayCapture || videoDecodeError) return;
      const videoEl = bgVideoRef.current;
      if (!videoEl) return;

      let cancelled = false;
      setVideoCurrentTime(0);
      setVideoDuration(0);

      videoEl.style.opacity = '1';
      videoEl.style.display = 'block';
      videoEl.muted = true;
      videoEl.defaultMuted = true;
      videoEl.playsInline = true;
      videoEl.loop = true;

      try {
        videoEl.currentTime = 0;
      } catch {
        // Ignore if metadata has not loaded yet
      }

      // Reload & start playback cleanly when switching video URLs
      try {
        videoEl.load();
      } catch {
        // Ignore load errors if browser already started loading
      }

      const startPlayback = async () => {
        try {
          videoEl.muted = true;
          videoEl.defaultMuted = true;
          await videoEl.play();
          if (!cancelled) {
            setIsVideoMuted(true);
            setIsVideoPlaying(true);
          }
        } catch {
          if (!cancelled) {
            setIsVideoMuted(true);
            setIsVideoPlaying(false);
          }
        }
      };

      void startPlayback();

      return () => {
        cancelled = true;
        // Pause on cleanup without stripping `src` (React 19 StrictMode remount-safe)
        videoEl.pause();
      };
    }, [
      isVideoBackground,
      template.id,
      template.imageUrl,
      hideBackgroundForOverlayCapture,
      videoDecodeError,
    ]);

    // Restart background video from 0:00 whenever Replay Animation is clicked
    useEffect(() => {
      if (motionReplayKey <= 0 || !isVideoBackground || hideBackgroundForOverlayCapture) return;
      const videoEl = bgVideoRef.current;
      if (!videoEl) return;
      try {
        videoEl.currentTime = 0;
      } catch {
        // Ignore if metadata not loaded yet
      }
      void videoEl
        .play()
        .then(() => setIsVideoPlaying(true))
        .catch(() => {});
    }, [motionReplayKey, isVideoBackground, hideBackgroundForOverlayCapture]);

    const handleToggleVideoPlay = (e: React.MouseEvent) => {
      e.stopPropagation();
      const videoEl = bgVideoRef.current;
      if (!videoEl) return;
      if (videoEl.paused) {
        void videoEl.play().then(() => setIsVideoPlaying(true)).catch(() => {});
      } else {
        videoEl.pause();
        setIsVideoPlaying(false);
      }
    };

    const handleToggleVideoMute = (e: React.MouseEvent) => {
      e.stopPropagation();
      const videoEl = bgVideoRef.current;
      if (!videoEl) return;
      const nextMuted = !isVideoMuted;
      videoEl.muted = nextMuted;
      videoEl.defaultMuted = nextMuted;
      if (!nextMuted) {
        const nextVol = volumeRef.current > 0 ? volumeRef.current : 1;
        volumeRef.current = nextVol;
        videoEl.volume = nextVol;
        setVideoVolume(nextVol);
        if (videoEl.paused) {
          void videoEl.play().then(() => setIsVideoPlaying(true)).catch(() => {});
        }
      }
      setIsVideoMuted(nextMuted);
    };

    const handleVideoVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      e.stopPropagation();
      const nextVol = Number(e.target.value);
      volumeRef.current = nextVol;
      setVideoVolume(nextVol);
      const videoEl = bgVideoRef.current;
      if (!videoEl) return;
      videoEl.volume = nextVol;
      const muted = nextVol === 0;
      videoEl.muted = muted;
      videoEl.defaultMuted = muted;
      setIsVideoMuted(muted);
    };

    const handleVideoSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
      e.stopPropagation();
      const nextTime = Number(e.target.value);
      setVideoCurrentTime(nextTime);
      const videoEl = bgVideoRef.current;
      if (videoEl) {
        videoEl.currentTime = nextTime;
      }
    };

    const bgZoom = styleConfig.bgZoom ?? 100;
    const bgPanX = styleConfig.bgPanX ?? 0;
    const bgPanY = styleConfig.bgPanY ?? 0;
    const bgTransformStyle: React.CSSProperties | undefined =
      bgZoom !== 100 || bgPanX !== 0 || bgPanY !== 0
        ? {
            transform: `scale(${bgZoom / 100}) translate(${bgPanX}%, ${bgPanY}%)`,
            transformOrigin: 'center center',
          }
        : undefined;

    const dragStateRef = useRef<{
      uid: string;
      containerRect: DOMRect;
      offsetX: number;
      offsetY: number;
    } | null>(null);

    const frameDragRef = useRef<{
      uid: string;
      containerRect: DOMRect;
      offsetX: number;
      offsetY: number;
      startClientX: number;
      startClientY: number;
      moved: boolean;
    } | null>(null);

    const photoPanDragRef = useRef<{
      uid: string;
      photoRect: DOMRect;
      startClientX: number;
      startClientY: number;
      startPanX: number;
      startPanY: number;
      activeZoom: number;
    } | null>(null);

    const activePhotoPointersRef = useRef<Map<number, { x: number; y: number }>>(
      new Map()
    );
    const pinchStartRef = useRef<{
      uid: string;
      initialDistance: number;
      initialZoom: number;
    } | null>(null);

    const [frameInteractionMode, setFrameInteractionMode] = useState<
      'pan-photo' | 'move-frame'
    >('pan-photo');
    const [isPanningPhoto, setIsPanningPhoto] = useState(false);
    const [computedRemoteMasks, setComputedRemoteMasks] = useState<
      Record<string, string>
    >({});

    // Lazily compute silhouette masks for remote Supabase custom_frame_url overlays
    useEffect(() => {
      const frames = styleConfig.photoFrames ?? [];
      const missingUrls = frames
        .filter(
          (f) =>
            f.presetId === 'custom' &&
            f.customFrameUrl &&
            !f.silhouetteMaskUrl &&
            !computedRemoteMasks[f.customFrameUrl]
        )
        .map((f) => f.customFrameUrl!);

      if (missingUrls.length === 0) return;
      let cancelled = false;

      for (const url of missingUrls) {
        void computeSilhouetteMaskFromUrl(url).then((maskUrl) => {
          if (!cancelled && maskUrl) {
            setComputedRemoteMasks((prev) =>
              prev[url] ? prev : { ...prev, [url]: maskUrl }
            );
          }
        });
      }

      return () => {
        cancelled = true;
      };
    }, [styleConfig.photoFrames, computedRemoteMasks]);

    const clickToUploadFrameUidRef = useRef<string | null>(null);
    const framePhotoUploadInputRef = useRef<HTMLInputElement>(null);

    const intensity = Math.max(0, Math.min(1, styleConfig.effectIntensity / 100));
    const lightHeadline = isLightColor(styleConfig.headlineColor);
    const hasBackdrop = styleConfig.backdropStyle !== 'none';
    const headlineWeight = styleConfig.headlineWeight ?? 500;
    const bodyWeight = styleConfig.bodyWeight ?? 500;

    const getBoldnessStyle = (
      weight: number,
      fillColor: string,
      maxStrokePx: number,
      isOutlineEffect = false
    ): React.CSSProperties => {
      const strokePx = weight <= 500 ? 0 : ((weight - 500) / 400) * maxStrokePx;
      if (strokePx > 0 && !isOutlineEffect) {
        return {
          fontWeight: weight,
          WebkitTextStroke: `${strokePx.toFixed(2)}px ${fillColor}`,
          paintOrder: 'stroke fill',
        };
      }
      return { fontWeight: weight };
    };

    const getFoilStrokeFallback = (effect: TextEffectMode): string => {
      if (effect === 'gold') return '#D6AD42';
      if (effect === 'rose-gold') return '#D69185';
      if (effect === 'silver') return '#B4C0CE';
      return styleConfig.headlineColor;
    };

    const headlineBoldStyle = getBoldnessStyle(
      headlineWeight,
      styleConfig.textEffect === 'gold' ||
        styleConfig.textEffect === 'rose-gold' ||
        styleConfig.textEffect === 'silver'
        ? getFoilStrokeFallback(styleConfig.textEffect)
        : getFallbackSolidColor(styleConfig.headlineColor),
      2,
      styleConfig.textEffect === 'outline' || isGradientValue(styleConfig.headlineColor)
    );

    const bodyBoldStyle = getBoldnessStyle(
      bodyWeight,
      getFallbackSolidColor(styleConfig.bodyColor),
      1.5,
      isGradientValue(styleConfig.bodyColor)
    );

    const handleFramePointerDown = (
      e: React.PointerEvent<HTMLDivElement>,
      frame: PlacedPhotoFrame
    ) => {
      e.stopPropagation();
      const cardEl = e.currentTarget.closest('[data-evite-canvas="true"]') as HTMLElement | null;
      if (!cardEl) return;
      const rect = cardEl.getBoundingClientRect();
      const pointerX = ((e.clientX - rect.left) / rect.width) * 100;
      const pointerY = ((e.clientY - rect.top) / rect.height) * 100;

      onSelectPhotoFrame?.(frame.uid);
      frameDragRef.current = {
        uid: frame.uid,
        containerRect: rect,
        offsetX: pointerX - frame.x,
        offsetY: pointerY - frame.y,
        startClientX: e.clientX,
        startClientY: e.clientY,
        moved: false,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handleFramePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = frameDragRef.current;
      if (!drag) return;
      const dist = Math.hypot(
        e.clientX - drag.startClientX,
        e.clientY - drag.startClientY
      );
      if (dist > 4) {
        drag.moved = true;
      }
      if (!drag.moved) return;
      const { containerRect, uid, offsetX, offsetY } = drag;
      const rawX = ((e.clientX - containerRect.left) / containerRect.width) * 100 - offsetX;
      const rawY = ((e.clientY - containerRect.top) / containerRect.height) * 100 - offsetY;
      const clampedX = Math.max(8, Math.min(92, Math.round(rawX * 10) / 10));
      const clampedY = Math.max(8, Math.min(92, Math.round(rawY * 10) / 10));
      onMovePhotoFrame?.(uid, clampedX, clampedY);
    };

    const handleFramePointerUp = (
      e: React.PointerEvent<HTMLDivElement>,
      frame: PlacedPhotoFrame
    ) => {
      const drag = frameDragRef.current;
      if (drag) {
        const wasTap = !drag.moved;
        frameDragRef.current = null;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        // Click-on-frame-to-upload when frame has no photo yet
        if (wasTap && !frame.photoUrl && onUploadPhotoIntoFrame) {
          clickToUploadFrameUidRef.current = frame.uid;
          framePhotoUploadInputRef.current?.click();
        }
      }
    };

    const handleCanvasFramePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      const targetUid = clickToUploadFrameUidRef.current;
      if (!file || !targetUid || !onUploadPhotoIntoFrame) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onUploadPhotoIntoFrame(targetUid, reader.result);
          setFrameInteractionMode('pan-photo');
        }
      };
      reader.readAsDataURL(file);
      e.target.value = '';
      clickToUploadFrameUidRef.current = null;
    };

    const clampPanForZoom = (pan: number): number => {
      return Math.max(-50, Math.min(50, Math.round(pan * 10) / 10));
    };

    const handlePhotoPanPointerDown = (
      e: React.PointerEvent<HTMLDivElement>,
      frame: PlacedPhotoFrame
    ) => {
      if (!frame.photoUrl) return;
      const pointers = activePhotoPointersRef.current;

      // Allow single-finger pan in 'pan-photo' mode, and always allow two-finger pinch-to-zoom
      if (frameInteractionMode !== 'pan-photo' && pointers.size === 0 && e.pointerType === 'mouse') {
        return;
      }

      if (frameInteractionMode === 'pan-photo' || e.pointerType !== 'mouse') {
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      // Two-finger pinch-to-zoom starts as soon as 2 active pointers are down inside the frame
      if (pointers.size >= 2) {
        e.stopPropagation();
        onSelectPhotoFrame?.(frame.uid);
        photoPanDragRef.current = null;
        setIsPanningPhoto(false);

        const pts = Array.from(pointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchStartRef.current = {
          uid: frame.uid,
          initialDistance: Math.max(12, dist),
          initialZoom: frame.photoZoom,
        };
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore synthetic pointer errors
        }
        return;
      }

      if (frameInteractionMode !== 'pan-photo') return;
      e.stopPropagation();
      onSelectPhotoFrame?.(frame.uid);

      const rect = e.currentTarget.getBoundingClientRect();
      const activeZoom = Math.max(0.25, frame.photoZoom);

      photoPanDragRef.current = {
        uid: frame.uid,
        photoRect: rect,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: frame.photoPanX,
        startPanY: frame.photoPanY,
        activeZoom,
      };
      setIsPanningPhoto(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    };

    const handlePhotoPanPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const pointers = activePhotoPointersRef.current;
      if (pointers.has(e.pointerId)) {
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      // Two-finger pinch-to-zoom (0.25x - 3.00x)
      if (pointers.size >= 2 && pinchStartRef.current) {
        e.stopPropagation();
        const pts = Array.from(pointers.values());
        const currentDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const ratio = currentDist / Math.max(12, pinchStartRef.current.initialDistance);
        const nextZoom = Math.max(
          0.25,
          Math.min(3, Math.round(pinchStartRef.current.initialZoom * ratio * 20) / 20)
        );
        onUpdatePhotoFrame?.(
          pinchStartRef.current.uid,
          { photoZoom: nextZoom },
          { coalesce: true }
        );
        return;
      }

      const drag = photoPanDragRef.current;
      if (!drag) return;
      e.stopPropagation();
      const dxPct =
        ((e.clientX - drag.startClientX) / Math.max(1, drag.photoRect.width)) *
        (100 / drag.activeZoom);
      const dyPct =
        ((e.clientY - drag.startClientY) / Math.max(1, drag.photoRect.height)) *
        (100 / drag.activeZoom);
      const nextPanX = clampPanForZoom(drag.startPanX + dxPct);
      const nextPanY = clampPanForZoom(drag.startPanY + dyPct);
      onUpdatePhotoFrame?.(
        drag.uid,
        { photoPanX: nextPanX, photoPanY: nextPanY },
        { coalesce: true }
      );
    };

    const handlePhotoPanPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      const pointers = activePhotoPointersRef.current;
      const hadPointer = pointers.delete(e.pointerId);

      if (pointers.size < 2) {
        pinchStartRef.current = null;
      }

      if (photoPanDragRef.current || hadPointer) {
        e.stopPropagation();
        if (pointers.size === 0) {
          photoPanDragRef.current = null;
          setIsPanningPhoto(false);
        }
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {
            // Ignore
          }
        }
      }
    };

    const handlePhotoWheelZoom = (
      e: React.WheelEvent<HTMLDivElement>,
      frame: PlacedPhotoFrame
    ) => {
      if (!frame.photoUrl || !onUpdatePhotoFrame) return;
      e.preventDefault();
      e.stopPropagation();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      const nextZoom = Math.max(
        0.25,
        Math.min(3, Math.round((frame.photoZoom + delta) * 20) / 20)
      );
      onUpdatePhotoFrame(
        frame.uid,
        { photoZoom: nextZoom },
        { coalesce: true }
      );
    };

    const handleStepPhotoZoom = (
      e: React.MouseEvent,
      frame: PlacedPhotoFrame,
      delta: number
    ) => {
      e.stopPropagation();
      const nextZoom = Math.max(
        0.25,
        Math.min(3, Math.round((frame.photoZoom + delta) * 20) / 20)
      );
      onUpdatePhotoFrame?.(frame.uid, { photoZoom: nextZoom });
    };

    const handleResetPhotoCrop = (e: React.MouseEvent, frame: PlacedPhotoFrame) => {
      e.stopPropagation();
      onUpdatePhotoFrame?.(frame.uid, {
        photoZoom: 1,
        photoPanX: 0,
        photoPanY: 0,
      });
    };

    const aspectClass = getAspectRatioConfig(styleConfig.aspectRatio).previewCardClass;

    const baseTitlePx = headlineFont.isScript ? 44 : 31;
    const computedTitlePx = Math.round((baseTitlePx * styleConfig.titleSize) / 100);
    const computedBodyPx = Math.round((15 * styleConfig.bodySize) / 100);
    const computedSubPx = Math.round((13.5 * styleConfig.bodySize) / 100);

    const getTitleEffectStyle = (): React.CSSProperties => {
      const effect: TextEffectMode = styleConfig.textEffect;

      if (effect === 'gold' || effect === 'rose-gold' || effect === 'silver') {
        const dropAlpha = (0.15 + intensity * 0.4).toFixed(2);
        return {
          display: 'inline-block',
          backgroundImage: FOIL_GRADIENTS[effect],
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          color: 'transparent',
          filter: `drop-shadow(0 1px ${Math.round(1 + intensity * 3)}px rgba(0,0,0,${dropAlpha}))`,
        };
      }

      if (effect === 'outline') {
        const solidHeadline = getFallbackSolidColor(styleConfig.headlineColor);
        const strokePx = (0.8 + intensity * 1.1).toFixed(2);
        return {
          color: solidHeadline,
          WebkitTextStroke: `${strokePx}px ${solidHeadline}`,
          WebkitTextFillColor: hexToRgba(solidHeadline, 0.14),
        };
      }

      if (isGradientValue(styleConfig.headlineColor)) {
        const dropShadow =
          effect === 'shadow'
            ? `drop-shadow(0 ${Math.round(1 + intensity * 5)}px ${Math.round(4 + intensity * 14)}px rgba(0,0,0,${(0.25 + intensity * 0.45).toFixed(2)}))`
            : effect === 'glow'
              ? `drop-shadow(0 0 ${Math.round(6 + intensity * 16)}px ${hexToRgba(styleConfig.headlineColor, 0.55)})`
              : hasBackdrop
                ? undefined
                : 'drop-shadow(0 2px 8px rgba(0,0,0,0.28))';
        return getGradientTextCss(styleConfig.headlineColor, dropShadow);
      }

      if (effect === 'shadow') {
        const blur = Math.round(4 + intensity * 16);
        const yOff = Math.round(1 + intensity * 5);
        const alpha = (0.2 + intensity * 0.55).toFixed(2);
        return {
          color: styleConfig.headlineColor,
          WebkitTextFillColor: styleConfig.headlineColor,
          textShadow: `0 ${yOff}px ${blur}px rgba(0,0,0,${alpha}), 0 1px 2px rgba(0,0,0,${(
            0.15 +
            intensity * 0.3
          ).toFixed(2)})`,
        };
      }

      if (effect === 'letterpress') {
        const darkAlpha = (0.18 + intensity * 0.45).toFixed(2);
        const lightAlpha = (0.25 + intensity * 0.5).toFixed(2);
        return {
          color: styleConfig.headlineColor,
          WebkitTextFillColor: styleConfig.headlineColor,
          textShadow: `0 -1px 0 rgba(0,0,0,${darkAlpha}), 0 1px 1px rgba(255,255,255,${lightAlpha})`,
        };
      }

      if (effect === 'glow') {
        const blur1 = Math.round(4 + intensity * 14);
        const blur2 = Math.round(10 + intensity * 24);
        return {
          color: styleConfig.headlineColor,
          WebkitTextFillColor: styleConfig.headlineColor,
          textShadow: `0 0 ${blur1}px ${hexToRgba(
            styleConfig.headlineColor,
            0.35 + intensity * 0.5
          )}, 0 0 ${blur2}px ${hexToRgba(
            styleConfig.headlineColor,
            0.2 + intensity * 0.4
          )}`,
        };
      }

      return {
        color: styleConfig.headlineColor,
        WebkitTextFillColor: styleConfig.headlineColor,
        textShadow: hasBackdrop
          ? 'none'
          : lightHeadline
            ? '0 2px 12px rgba(0,0,0,0.35)'
            : '0 1px 8px rgba(255,255,255,0.45)',
      };
    };

    const getAccentEffectStyle = (): React.CSSProperties => {
      const effect = styleConfig.textEffect;
      if (effect === 'gold' || effect === 'rose-gold' || effect === 'silver') {
        return {
          backgroundImage: FOIL_GRADIENTS[effect],
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          color: 'transparent',
        };
      }
      if (isGradientValue(styleConfig.accentColor)) {
        return getGradientTextCss(styleConfig.accentColor);
      }
      return {
        color: styleConfig.accentColor,
        WebkitTextFillColor: styleConfig.accentColor,
      };
    };

    const getDividerBackground = (): React.CSSProperties => {
      const effect = styleConfig.textEffect;
      if (effect === 'gold' || effect === 'rose-gold' || effect === 'silver') {
        return { backgroundImage: FOIL_GRADIENTS[effect] };
      }
      if (isGradientValue(styleConfig.accentColor)) {
        return { backgroundImage: styleConfig.accentColor };
      }
      return { backgroundColor: styleConfig.accentColor };
    };

    const bodyEffectShadow = isGradientValue(styleConfig.bodyColor)
      ? 'none'
      : styleConfig.textEffect === 'shadow'
        ? `0 2px ${Math.round(4 + intensity * 8)}px rgba(0,0,0,${(0.18 + intensity * 0.4).toFixed(2)})`
        : hasBackdrop
          ? 'none'
          : isLightColor(styleConfig.bodyColor)
            ? '0 1px 8px rgba(0,0,0,0.35)'
            : '0 1px 6px rgba(255,255,255,0.4)';

    const backdropAlpha = Math.max(0, Math.min(1, styleConfig.backdropOpacity / 100));
    const borderRadiusValue = getBackdropBorderRadius(styleConfig.backdropRadius);

    const getBackdropContainerStyle = (): React.CSSProperties => {
      const pad = `${styleConfig.backdropPadding}px`;
      const baseColor = styleConfig.backdropColor || '#FFFDF8';
      const isLightBg = isLightColor(baseColor);

      if (styleConfig.backdropStyle === 'none') {
        return { padding: '8px 6px' };
      }

      if (styleConfig.backdropStyle === 'frosted-glass') {
        return {
          padding: pad,
          borderRadius: borderRadiusValue,
          ...(isGradientValue(baseColor)
            ? { backgroundImage: baseColor, opacity: Math.max(0.25, backdropAlpha) }
            : {
                backgroundColor: hexToRgba(baseColor, Math.max(0.12, backdropAlpha * 0.78)),
                backgroundImage: isLightBg
                  ? 'linear-gradient(145deg, rgba(255,255,255,0.32), rgba(255,255,255,0.06))'
                  : 'linear-gradient(145deg, rgba(255,255,255,0.12), rgba(0,0,0,0.08))',
              }),
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          border: `1px solid ${
            isLightBg ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.22)'
          }`,
          boxShadow: '0 14px 36px -12px rgba(0,0,0,0.28)',
        };
      }

      if (styleConfig.backdropStyle === 'radial-vignette') {
        const inner = hexToRgba(baseColor, backdropAlpha);
        const mid = hexToRgba(baseColor, backdropAlpha * 0.65);
        return {
          padding: pad,
          backgroundImage: `radial-gradient(ellipse at center, ${inner} 0%, ${mid} 52%, transparent 82%)`,
        };
      }

      if (styleConfig.backdropStyle === 'solid-cardstock') {
        return {
          padding: pad,
          borderRadius: borderRadiusValue,
          ...(isGradientValue(baseColor)
            ? { backgroundImage: baseColor }
            : { backgroundColor: hexToRgba(baseColor, backdropAlpha) }),
          border: `1px solid ${hexToRgba(styleConfig.accentColor, 0.28)}`,
          boxShadow: '0 16px 34px -14px rgba(0,0,0,0.32)',
        };
      }

      // double-border
      return {
        padding: pad,
        borderRadius: borderRadiusValue,
        ...(isGradientValue(baseColor)
          ? { backgroundImage: baseColor }
          : { backgroundColor: hexToRgba(baseColor, backdropAlpha) }),
        border: `1.5px solid ${hexToRgba(styleConfig.accentColor, 0.85)}`,
        boxShadow: '0 14px 32px -14px rgba(0,0,0,0.28)',
      };
    };

    const handleStickerPointerDown = (
      e: React.PointerEvent<HTMLDivElement>,
      el: PlacedElement
    ) => {
      e.stopPropagation();
      const cardEl = e.currentTarget.closest('[data-evite-canvas="true"]') as HTMLElement | null;
      if (!cardEl) return;
      const rect = cardEl.getBoundingClientRect();
      const pointerX = ((e.clientX - rect.left) / rect.width) * 100;
      const pointerY = ((e.clientY - rect.top) / rect.height) * 100;

      onSelectElement(el.uid);
      dragStateRef.current = {
        uid: el.uid,
        containerRect: rect,
        offsetX: pointerX - el.x,
        offsetY: pointerY - el.y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handleStickerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag) return;
      const { containerRect, uid, offsetX, offsetY } = drag;
      const rawX = ((e.clientX - containerRect.left) / containerRect.width) * 100 - offsetX;
      const rawY = ((e.clientY - containerRect.top) / containerRect.height) * 100 - offsetY;
      const clampedX = Math.max(4, Math.min(96, Math.round(rawX * 10) / 10));
      const clampedY = Math.max(4, Math.min(96, Math.round(rawY * 10) / 10));
      onMoveElement(uid, clampedX, clampedY);
    };

    const handleStickerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragStateRef.current) {
        dragStateRef.current = null;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      }
    };

    const titleText = design.title.trim() || 'Your Event Title';

    // Phase 1 Full Text Suite: visibility flags & per-target spacing/alignment/case/outline/shadow
    const hiddenFields = resolveHiddenFields(styleConfig);
    const showTitle = !hiddenFields.title;
    const showDateTime = !hiddenFields.dateTime && Boolean(design.dateTime.trim());
    const showLocation = !hiddenFields.location && Boolean(design.location.trim());
    const showDetails = !hiddenFields.details && Boolean(design.details.trim());
    const hasAnyBodyDetail = showDateTime || showLocation || showDetails;

    const isMetallicFoil =
      styleConfig.textEffect === 'gold' ||
      styleConfig.textEffect === 'rose-gold' ||
      styleConfig.textEffect === 'silver';
    const headlineSuite = resolveTextTargetStyle(styleConfig, 'headline');
    const bodySuite = resolveTextTargetStyle(styleConfig, 'body');
    const accentSuite = resolveTextTargetStyle(styleConfig, 'accent');

    const headlineSuiteCss = buildTextSuiteCss(headlineSuite, {
      isClippedText: isMetallicFoil || isGradientValue(styleConfig.headlineColor),
    });
    const bodySuiteCss = buildTextSuiteCss(bodySuite, {
      isClippedText: isGradientValue(styleConfig.bodyColor),
    });
    const accentSuiteCss = buildTextSuiteCss(accentSuite, {
      isClippedText: isMetallicFoil || isGradientValue(styleConfig.accentColor),
    });

    const getArchFill = (): string => {
      if (styleConfig.textEffect === 'gold') return 'url(#evite-foil-gold)';
      if (styleConfig.textEffect === 'rose-gold') return 'url(#evite-foil-rose)';
      if (styleConfig.textEffect === 'silver') return 'url(#evite-foil-silver)';
      if (styleConfig.textEffect === 'outline') {
        return hexToRgba(styleConfig.headlineColor, 0.14);
      }
      if (isGradientValue(styleConfig.headlineColor)) {
        return 'url(#evite-custom-headline-grad)';
      }
      return styleConfig.headlineColor;
    };

    const getArchFilter = (): string | undefined => {
      if (styleConfig.textEffect === 'shadow') {
        return `drop-shadow(0 ${Math.round(1 + intensity * 4)}px ${Math.round(
          3 + intensity * 10
        )}px rgba(0,0,0,${(0.25 + intensity * 0.45).toFixed(2)}))`;
      }
      if (styleConfig.textEffect === 'glow') {
        return `drop-shadow(0 0 ${Math.round(4 + intensity * 12)}px ${hexToRgba(
          styleConfig.headlineColor,
          0.45 + intensity * 0.45
        )})`;
      }
      if (styleConfig.textEffect === 'letterpress') {
        return `drop-shadow(0 1px 0 rgba(255,255,255,${(0.35 + intensity * 0.45).toFixed(2)}))`;
      }
      return undefined;
    };

    const activeSelectedPhotoFrame =
      !isExporting && !hideBackgroundForOverlayCapture
        ? (styleConfig.photoFrames ?? []).find(
            (f) => f.uid === selectedFrameUid && Boolean(f.photoUrl)
          ) ?? null
        : null;

    return (
      <div className="flex w-full flex-col items-center">
      <div
        ref={ref}
        data-evite-canvas="true"
        onClick={() => {
          onSelectElement(null);
          onSelectPhotoFrame?.(null);
          onSelectCustomText?.(null);
          if (isVideoBackground) {
            setControlsVisibleOnTap((prev) => !prev);
          }
        }}
        onContextMenu={!isEffectivePaid ? (e) => e.preventDefault() : undefined}
        onDragStart={!isEffectivePaid ? (e) => e.preventDefault() : undefined}
        draggable={false}
        className={`group/card relative w-full overflow-hidden transition-[max-width] duration-200 ${aspectClass} ${
          hideBackgroundForOverlayCapture
            ? 'rounded-none bg-transparent shadow-none ring-0'
            : 'rounded-2xl bg-[#1F2937] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)] ring-1 ring-black/15'
        } ${!isEffectivePaid ? 'select-none' : ''}`}
      >
        {/* Background Template Media: strictly ONE active <video> OR <img> branch */}
        {!hideBackgroundForOverlayCapture &&
          (isVideoBackground && !videoDecodeError ? (
            <video
              ref={bgVideoRef}
              key={`${template.id}-${template.imageUrl}`}
              crossOrigin="anonymous"
              src={template.imageUrl}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              onLoadedMetadata={(e) => {
                const dur = e.currentTarget.duration;
                if (Number.isFinite(dur) && dur > 0) {
                  setVideoDuration(dur);
                }
              }}
              onLoadedData={(e) => {
                if (e.currentTarget.paused && isVideoPlaying) {
                  e.currentTarget.muted = isVideoMuted;
                  void e.currentTarget.play().catch(() => {});
                }
              }}
              onCanPlay={(e) => {
                if (e.currentTarget.paused && isVideoPlaying) {
                  e.currentTarget.muted = isVideoMuted;
                  void e.currentTarget.play().catch(() => {});
                }
              }}
              onError={() => {
                console.warn(
                  '[EvitePreviewCard] Background video failed to load or decode; falling back cleanly:',
                  template.imageUrl
                );
                setVideoDecodeError(true);
                setIsVideoPlaying(false);
              }}
              onTimeUpdate={(e) => {
                setVideoCurrentTime(e.currentTarget.currentTime);
              }}
              onPlay={() => setIsVideoPlaying(true)}
              onPause={() => setIsVideoPlaying(false)}
              data-evite-bg-video="true"
              className="absolute inset-0 z-0 block h-full w-full object-cover opacity-100"
              style={bgTransformStyle}
            />
          ) : isVideoBackground && videoDecodeError ? (
            <div
              aria-label="Video background unavailable"
              className="absolute inset-0 z-0 flex items-end justify-center bg-gradient-to-b from-[#161b26] via-[#1f2937] to-[#111827] p-4"
            >
              <span className="rounded-full bg-black/50 px-3 py-1 text-[11px] font-medium text-white/75 backdrop-blur-sm">
                Video format could not be decoded by this browser
              </span>
            </div>
          ) : (
            <img
              key={`${template.id}-${template.imageUrl}`}
              src={template.imageUrl}
              alt={template.name}
              crossOrigin="anonymous"
              draggable={false}
              data-evite-bg-img="true"
              className="absolute inset-0 z-0 h-full w-full object-cover"
              style={bgTransformStyle}
            />
          ))}

        {/* Background Dimmer / Overlay (0% - 50%) */}
        {styleConfig.bgDimmer > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[2]"
            style={{ backgroundColor: `rgba(0, 0, 0, ${styleConfig.bgDimmer / 100})` }}
          />
        )}

        {/* Decorative Border Frame Layer */}
        {styleConfig.borderFrame !== 'none' && (
          <DecorativeBorderFrame
            style={styleConfig.borderFrame}
            color={styleConfig.frameColor || styleConfig.accentColor}
          />
        )}

        {/* Placed Picture Frames & Framed Photos Layer (z-[7]: cleanly between background and top text/stickers) */}
        {(styleConfig.photoFrames?.length ?? 0) > 0 && (
          <div className="pointer-events-none absolute inset-0 z-[7]">
            <input
              ref={framePhotoUploadInputRef}
              type="file"
              accept="image/*"
              onChange={handleCanvasFramePhotoChange}
              className="sr-only"
              aria-label="Upload photo into clicked frame"
            />
            {styleConfig.photoFrames.map((frame) => {
              const def = getPictureFrameDef(frame.presetId);
              const isSelected = !isExporting && selectedFrameUid === frame.uid;
              const baseW = def ? def.defaultWidth : 190;
              const baseH = def ? def.defaultHeight : 190;
              const borderRadius = def
                ? def.photoBorderRadius
                : getCustomFrameBorderRadius(frame.customShape);
              const activeClipPathD = def
                ? def.svgClipPathD
                : frame.customShape === 'heart'
                  ? HEART_CLIP_PATH_D
                  : undefined;
              const clipId = `pf-clip-${frame.uid}`;
              const maskScalePct = Math.max(50, Math.min(100, frame.photoMaskScale ?? 82));
              const isCustomCircle = !def && frame.customShape === 'circle';
              const resolvedSilhouetteMask =
                frame.silhouetteMaskUrl ||
                (frame.customFrameUrl ? computedRemoteMasks[frame.customFrameUrl] : undefined);
              const silhouetteMaskStyle: React.CSSProperties =
                !def && resolvedSilhouetteMask
                  ? {
                      maskImage: `url(${resolvedSilhouetteMask})`,
                      WebkitMaskImage: `url(${resolvedSilhouetteMask})`,
                      maskSize: 'contain',
                      WebkitMaskSize: 'contain',
                      maskRepeat: 'no-repeat',
                      WebkitMaskRepeat: 'no-repeat',
                      maskPosition: 'center',
                      WebkitMaskPosition: 'center',
                    }
                  : {};

              return (
                <div
                  key={frame.uid}
                  role="button"
                  tabIndex={0}
                  aria-label={`${def ? def.label : 'Custom'} picture frame. Drag to move or click to upload photo.`}
                  onPointerDown={(e) => handleFramePointerDown(e, frame)}
                  onPointerMove={handleFramePointerMove}
                  onPointerUp={(e) => handleFramePointerUp(e, frame)}
                  onClick={(e) => e.stopPropagation()}
                  className="pointer-events-auto absolute touch-none cursor-grab border-0 bg-transparent shadow-none outline-none active:cursor-grabbing"
                  style={{
                    left: `${frame.x}%`,
                    top: `${frame.y}%`,
                    width: frame.widthPct ? `${frame.widthPct}%` : `${baseW}px`,
                    height: frame.heightPct ? `${frame.heightPct}%` : `${baseH}px`,
                    background: 'transparent',
                    transform: `translate(-50%, -50%) scale(${frame.scale})`,
                    filter: isSelected
                      ? 'drop-shadow(0 0 8px rgba(200,162,58,0.9))'
                      : undefined,
                  }}
                >
                  {/* Optional SVG objectBoundingBox clipPath (Romantic Heart / Custom Heart) */}
                  {activeClipPathD && (
                    <svg
                      aria-hidden="true"
                      className="pointer-events-none absolute h-0 w-0 overflow-hidden"
                    >
                      <defs>
                        <clipPath id={clipId} clipPathUnits="objectBoundingBox">
                          <path d={activeClipPathD} />
                        </clipPath>
                      </defs>
                    </svg>
                  )}

                  {/* Outer Silhouette-Masked Photo Layer (guarantees zero bleed outside custom frame rim) */}
                  <div
                    className="absolute inset-0 flex items-center justify-center bg-transparent"
                    style={silhouetteMaskStyle}
                  >
                    {/* Clipped Inner Photo Window (supports direct grab-to-pan, two-finger pinch-to-zoom & mouse-wheel zoom) */}
                    <div
                      onPointerDown={(e) => handlePhotoPanPointerDown(e, frame)}
                      onPointerMove={handlePhotoPanPointerMove}
                      onPointerUp={handlePhotoPanPointerUp}
                      onPointerCancel={handlePhotoPanPointerUp}
                      onWheel={(e) => handlePhotoWheelZoom(e, frame)}
                      className={`touch-none select-none overflow-hidden bg-transparent ${
                        frame.photoUrl && frameInteractionMode === 'pan-photo'
                          ? isPanningPhoto
                            ? 'cursor-grabbing'
                            : 'cursor-grab'
                          : ''
                      }`}
                      style={
                        def
                          ? {
                              position: 'absolute',
                              top: `${def.photoInset.top}%`,
                              right: `${def.photoInset.right}%`,
                              bottom: `${def.photoInset.bottom}%`,
                              left: `${def.photoInset.left}%`,
                              background: 'transparent',
                              borderRadius,
                              clipPath: activeClipPathD ? `url(#${clipId})` : undefined,
                              WebkitClipPath: activeClipPathD ? `url(#${clipId})` : undefined,
                            }
                          : {
                              width: `${maskScalePct}%`,
                              height: isCustomCircle ? undefined : `${maskScalePct}%`,
                              maxHeight: `${maskScalePct}%`,
                              aspectRatio: isCustomCircle ? '1 / 1' : undefined,
                              background: 'transparent',
                              borderRadius,
                              clipPath: activeClipPathD ? `url(#${clipId})` : undefined,
                              WebkitClipPath: activeClipPathD ? `url(#${clipId})` : undefined,
                            }
                      }
                    >
                      {frame.photoUrl ? (
                        <img
                          src={frame.photoUrl}
                          alt="Framed invitation photo"
                          crossOrigin="anonymous"
                          draggable={false}
                          className="pointer-events-none h-full w-full select-none object-cover"
                          style={{
                            transform: `scale(${frame.photoZoom}) translate(${frame.photoPanX}%, ${frame.photoPanY}%)`,
                            transformOrigin: 'center center',
                          }}
                        />
                      ) : !isExporting ? (
                        <div className="flex h-full w-full items-center justify-center bg-transparent p-2">
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#E5C567]/50 bg-[#0F1C2E]/45 px-2.5 py-1 text-[10px] font-semibold leading-tight text-[#FBF4E8] backdrop-blur-[2px]">
                            <ImagePlus className="h-3.5 w-3.5 shrink-0 text-[#E5C567]" />
                            Click to Insert Photo
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* Frame Overlay (Built-in SVG or Custom Transparent PNG/SVG) */}
                  {def ? (
                    <svg
                      viewBox={def.viewBox}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                      dangerouslySetInnerHTML={{ __html: def.svgOverlay }}
                    />
                  ) : frame.customFrameUrl ? (
                    <img
                      src={frame.customFrameUrl}
                      alt="Custom frame overlay"
                      crossOrigin="anonymous"
                      draggable={false}
                      className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                    />
                  ) : null}
                </div>
              );
            })}
          </div>
        )}

        {/* Custom Text Layer: Independent Unlinked Layers OR Unified Linked Text Layout */}
        {styleConfig.isTextUnlinked ? (
          <UnlinkedTextLayer
            design={design}
            activeRole={activeUnlinkedRole}
            isExporting={isExporting}
            hideBackgroundForOverlayCapture={hideBackgroundForOverlayCapture}
            isStoryAspect={styleConfig.aspectRatio === '9:16'}
            onSelectRole={onSelectUnlinkedRole}
            onUpdateElementStyle={onUpdateUnlinkedTextElement}
          />
        ) : (
        <>
        {/* Non-exporting Center-Alignment Crosshairs & Live 2D Position Badge while dragging text */}
        {!isExporting && !hideBackgroundForOverlayCapture && textDragUi.active && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[25]"
          >
            {textDragUi.snappedX && (
              <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 border-l border-dashed border-[#C8A23A]/85 shadow-[0_0_6px_rgba(200,162,58,0.5)]" />
            )}
            {textDragUi.snappedY && (
              <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-[#C8A23A]/85 shadow-[0_0_6px_rgba(200,162,58,0.5)]" />
            )}
            <div className="absolute left-1/2 top-3 -translate-x-1/2 rounded-full border border-[#C8A23A]/60 bg-[#0B1220]/90 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#F3D77D] shadow-lg backdrop-blur-md">
              {textDragUi.x === 0 && textDragUi.y === 0
                ? 'Centered (0%, 0%)'
                : `X: ${formatTextOffsetPercent(textDragUi.x)} · Y: ${formatTextOffsetPercent(textDragUi.y)}`}
            </div>
          </div>
        )}

        {/* Custom Text Layer + Text Backdrop */}
        <div
          className={`pointer-events-none relative z-10 flex h-full w-full flex-col items-center p-6 sm:p-8 ${
            styleConfig.layoutPreset === 'top-bottom-split' ||
            styleConfig.layoutPreset === 'asymmetric-cascade'
              ? 'justify-between'
              : 'justify-center'
          }`}
          style={{
            transform: `translate(${resolvedTextOffsets.x}%, ${resolvedTextOffsets.y}%)`,
          }}
        >
          <div
            key={
              styleConfig.motionEffect === 'foil-shimmer' && !isExporting
                ? `foil-${motionReplayKey}`
                : 'static-text'
            }
            data-evite-text-block="true"
            onPointerDown={handleTextPointerDown}
            onPointerMove={handleTextPointerMove}
            onPointerUp={handleTextPointerEnd}
            onPointerCancel={handleTextPointerEnd}
            onClick={(e) => {
              if (canDragText) {
                e.stopPropagation();
              }
            }}
            title={canDragText ? 'Drag to reposition text anywhere on the card' : undefined}
            className={`relative w-full transition-[background-color,border-color,padding,border-radius] duration-200 ${
              styleConfig.layoutPreset === 'top-bottom-split' ||
              styleConfig.layoutPreset === 'asymmetric-cascade'
                ? 'flex h-full flex-col justify-between'
                : ''
            } ${
              canDragText
                ? `${
                    styleConfig.layoutPreset === 'top-bottom-split' ||
                    styleConfig.layoutPreset === 'asymmetric-cascade'
                      ? 'pointer-events-none [&>*:not([aria-hidden="true"])]:pointer-events-auto'
                      : 'pointer-events-auto'
                  } touch-none select-none rounded-xl ${
                    textDragUi.active
                      ? 'cursor-grabbing outline outline-2 outline-dashed outline-[#C8A23A] outline-offset-4'
                      : 'cursor-grab hover:outline hover:outline-1 hover:outline-dashed hover:outline-[#C8A23A]/60 hover:outline-offset-4'
                  }`
                : ''
            } ${
              styleConfig.motionEffect === 'foil-shimmer' && !isExporting
                ? 'iqc-foil-entrance'
                : ''
            }`}
            style={getBackdropContainerStyle()}
          >
            {/* Inner hairline for Double-Border Backdrop */}
            {styleConfig.backdropStyle === 'double-border' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[5px] border"
                style={{
                  borderColor: hexToRgba(styleConfig.accentColor, 0.55),
                  borderRadius: getInnerBackdropRadius(styleConfig.backdropRadius),
                }}
              />
            )}

            {/* Layout 1: Classic Centered */}
            {styleConfig.layoutPreset === 'classic' && (
              <div className="relative z-[1] flex flex-col items-center text-center">
                {showTitle && (
                  <h1
                    className={`w-full max-w-full break-words ${headlineFont.titleTrackingClass ?? ''}`}
                    style={{
                      fontFamily: headlineFont.titleFontFamily,
                      fontSize: `${computedTitlePx}px`,
                      lineHeight: headlineFont.isScript ? 1.12 : 1.16,
                      letterSpacing: `${styleConfig.letterSpacing}em`,
                      ...getTitleEffectStyle(),
                      ...headlineBoldStyle,
                      ...headlineSuiteCss,
                    }}
                  >
                    {titleText}
                  </h1>
                )}

                {showTitle && hasAnyBodyDetail && (
                  <div
                    className="my-4 h-[1.5px] w-16 opacity-75"
                    style={getDividerBackground()}
                  />
                )}

                {showDateTime && (
                  <p
                    className="w-full break-words"
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${computedBodyPx}px`,
                      lineHeight: styleConfig.lineHeight,
                      ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                      ...bodyBoldStyle,
                      ...bodySuiteCss,
                    }}
                  >
                    {design.dateTime}
                  </p>
                )}

                {showLocation && (
                  <p
                    className={`${showDateTime ? 'mt-2' : ''} w-full break-words opacity-92`}
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${computedSubPx}px`,
                      lineHeight: styleConfig.lineHeight,
                      ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                      ...bodyBoldStyle,
                      ...bodySuiteCss,
                    }}
                  >
                    {design.location}
                  </p>
                )}

                {showDetails && (
                  <p
                    className={`${showDateTime || showLocation ? 'mt-4' : ''} w-full max-w-[28ch] break-words opacity-85`}
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                      lineHeight: styleConfig.lineHeight,
                      ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                      ...bodyBoldStyle,
                      ...bodySuiteCss,
                    }}
                  >
                    {design.details}
                  </p>
                )}
              </div>
            )}

            {/* Layout 2: Editorial Split */}
            {styleConfig.layoutPreset === 'editorial-split' && (
              <div className="relative z-[1] flex flex-col items-center text-center">
                {showTitle && (
                  <h1
                    className={`w-full max-w-full break-words ${headlineFont.titleTrackingClass ?? ''}`}
                    style={{
                      fontFamily: headlineFont.titleFontFamily,
                      fontSize: `${computedTitlePx}px`,
                      lineHeight: headlineFont.isScript ? 1.12 : 1.15,
                      letterSpacing: `${styleConfig.letterSpacing}em`,
                      ...getTitleEffectStyle(),
                      ...headlineBoldStyle,
                      ...headlineSuiteCss,
                    }}
                  >
                    {titleText}
                  </h1>
                )}

                {showTitle && hasAnyBodyDetail && (
                  <div
                    className="my-4 h-px w-full opacity-50"
                    style={getDividerBackground()}
                  />
                )}

                {(showDateTime || showLocation) && (
                  <div
                    className={`grid w-full items-center gap-3 text-center ${
                      showDateTime && showLocation
                        ? 'grid-cols-[1fr_1px_1fr]'
                        : 'grid-cols-1'
                    }`}
                  >
                    {showDateTime && (
                      <div className="px-1">
                        <div
                          className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em]"
                          style={{ ...getAccentEffectStyle(), ...accentSuiteCss }}
                        >
                          When
                        </div>
                        <p
                          className="break-words"
                          style={{
                            fontFamily: bodyFont.bodyFontFamily,
                            fontSize: `${computedSubPx}px`,
                            lineHeight: styleConfig.lineHeight,
                            ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                            ...bodyBoldStyle,
                            ...bodySuiteCss,
                          }}
                        >
                          {design.dateTime}
                        </p>
                      </div>
                    )}

                    {showDateTime && showLocation && (
                      <div className="h-14 w-px opacity-55" style={getDividerBackground()} />
                    )}

                    {showLocation && (
                      <div className="px-1">
                        <div
                          className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em]"
                          style={{ ...getAccentEffectStyle(), ...accentSuiteCss }}
                        >
                          Where
                        </div>
                        <p
                          className="break-words"
                          style={{
                            fontFamily: bodyFont.bodyFontFamily,
                            fontSize: `${computedSubPx}px`,
                            lineHeight: styleConfig.lineHeight,
                            ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                            ...bodyBoldStyle,
                            ...bodySuiteCss,
                          }}
                        >
                          {design.location}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {showDetails && (
                  <p
                    className={`${showDateTime || showLocation ? 'mt-4 border-t pt-3' : ''} w-full text-center opacity-88`}
                    style={{
                      borderColor: hexToRgba(styleConfig.accentColor, 0.35),
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                      lineHeight: styleConfig.lineHeight,
                      ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                      ...bodyBoldStyle,
                      ...bodySuiteCss,
                    }}
                  >
                    {design.details}
                  </p>
                )}
              </div>
            )}

            {/* Layout 3: Modern Left-Aligned */}
            {styleConfig.layoutPreset === 'modern-left' && (
              <div
                className="relative z-[1] flex flex-col items-start border-l-2 pl-4 text-left"
                style={{ borderColor: getFallbackSolidColor(styleConfig.accentColor) }}
              >
                {showTitle && (
                  <h1
                    className={`w-full max-w-full break-words ${headlineFont.titleTrackingClass ?? ''}`}
                    style={{
                      fontFamily: headlineFont.titleFontFamily,
                      fontSize: `${computedTitlePx}px`,
                      lineHeight: headlineFont.isScript ? 1.12 : 1.12,
                      letterSpacing: `${styleConfig.letterSpacing}em`,
                      ...getTitleEffectStyle(),
                      ...headlineBoldStyle,
                      ...headlineSuiteCss,
                    }}
                  >
                    {titleText}
                  </h1>
                )}

                {showDateTime && (
                  <p
                    className={`${showTitle ? 'mt-4' : ''} w-full break-words`}
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${computedBodyPx}px`,
                      lineHeight: styleConfig.lineHeight,
                      ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                      ...bodyBoldStyle,
                      ...bodySuiteCss,
                    }}
                  >
                    {design.dateTime}
                  </p>
                )}

                {showLocation && (
                  <p
                    className={`${showTitle || showDateTime ? 'mt-1.5' : ''} w-full break-words opacity-90`}
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${computedSubPx}px`,
                      lineHeight: styleConfig.lineHeight,
                      ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                      ...bodyBoldStyle,
                      ...bodySuiteCss,
                    }}
                  >
                    {design.location}
                  </p>
                )}

                {showDetails && (
                  <p
                    className={`${showTitle || showDateTime || showLocation ? 'mt-4' : ''} w-full break-words opacity-82`}
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                      lineHeight: styleConfig.lineHeight,
                      ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                      ...bodyBoldStyle,
                      ...bodySuiteCss,
                    }}
                  >
                    {design.details}
                  </p>
                )}
              </div>
            )}

            {/* Layout 4: Arched Header (Curved SVG Title) */}
            {styleConfig.layoutPreset === 'arched-header' && (
              <div className="relative z-[1] flex flex-col items-center text-center">
                {showTitle && (
                  <svg
                    viewBox="0 0 320 115"
                    className="mb-1 w-full max-w-[300px] overflow-visible"
                    aria-label={titleText}
                  >
                    <defs>
                      <path
                        id="evite-title-arc"
                        d="M 22 98 A 145 110 0 0 1 298 98"
                        fill="none"
                      />
                      <linearGradient id="evite-foil-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#FFF5C8" />
                        <stop offset="30%" stopColor="#E5C158" />
                        <stop offset="60%" stopColor="#A5781A" />
                        <stop offset="100%" stopColor="#F6DF8E" />
                      </linearGradient>
                      <linearGradient id="evite-foil-rose" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#FDE8E1" />
                        <stop offset="30%" stopColor="#E7ABA0" />
                        <stop offset="60%" stopColor="#A9645B" />
                        <stop offset="100%" stopColor="#F7CFC4" />
                      </linearGradient>
                      <linearGradient id="evite-foil-silver" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#FFFFFF" />
                        <stop offset="30%" stopColor="#D9E0E8" />
                        <stop offset="60%" stopColor="#7C8897" />
                        <stop offset="100%" stopColor="#F1F5F9" />
                      </linearGradient>
                      {isGradientValue(styleConfig.headlineColor) && (() => {
                        const g = parseColorGradient(styleConfig.headlineColor);
                        return (
                          <linearGradient
                            id="evite-custom-headline-grad"
                            gradientTransform={`rotate(${g.angle - 90} 0.5 0.5)`}
                          >
                            {g.colors.map((c, idx) => (
                              <stop
                                key={`arch-stop-${idx}`}
                                offset={`${g.colors.length === 1 ? 0 : Math.round((idx / (g.colors.length - 1)) * 100)}%`}
                                stopColor={c}
                              />
                            ))}
                          </linearGradient>
                        );
                      })()}
                    </defs>
                    <text
                      fill={getArchFill()}
                      stroke={
                        headlineSuite.outlineEnabled
                          ? headlineSuite.outlineColor
                          : styleConfig.textEffect === 'outline'
                            ? getFallbackSolidColor(styleConfig.headlineColor)
                            : headlineWeight > 500
                              ? getArchFill()
                              : undefined
                      }
                      strokeWidth={
                        headlineSuite.outlineEnabled
                          ? headlineSuite.outlineWidth
                          : styleConfig.textEffect === 'outline'
                            ? 0.8 + intensity * 1.1
                            : headlineWeight > 500
                              ? ((headlineWeight - 500) / 400) * 2
                              : undefined
                      }
                      style={{
                        fontFamily: headlineFont.titleFontFamily,
                        fontSize: `${Math.min(34, Math.max(18, Math.round(computedTitlePx * 0.82)))}px`,
                        fontWeight: headlineWeight,
                        paintOrder: 'stroke fill',
                        letterSpacing: `${headlineSuite.letterSpacing}em`,
                        textTransform:
                          headlineSuite.textTransform !== 'none'
                            ? headlineSuite.textTransform
                            : undefined,
                        filter:
                          [getArchFilter(), headlineSuiteCss.filter]
                            .filter(Boolean)
                            .join(' ') || undefined,
                      }}
                    >
                      <textPath
                        href="#evite-title-arc"
                        startOffset="50%"
                        textAnchor="middle"
                      >
                        {titleText}
                      </textPath>
                    </text>
                  </svg>
                )}

                {showTitle && hasAnyBodyDetail && (
                  <div
                    className="mb-3 h-[1.5px] w-14 opacity-70"
                    style={getDividerBackground()}
                  />
                )}

                {showDateTime && (
                  <p
                    className="w-full break-words"
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${computedBodyPx}px`,
                      lineHeight: styleConfig.lineHeight,
                      ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                      ...bodyBoldStyle,
                      ...bodySuiteCss,
                    }}
                  >
                    {design.dateTime}
                  </p>
                )}

                {showLocation && (
                  <p
                    className={`${showDateTime ? 'mt-2' : ''} w-full break-words opacity-92`}
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${computedSubPx}px`,
                      lineHeight: styleConfig.lineHeight,
                      ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                      ...bodyBoldStyle,
                      ...bodySuiteCss,
                    }}
                  >
                    {design.location}
                  </p>
                )}

                {showDetails && (
                  <p
                    className={`${showDateTime || showLocation ? 'mt-4' : ''} w-full max-w-[26ch] break-words opacity-85`}
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                      lineHeight: styleConfig.lineHeight,
                      ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                      ...bodyBoldStyle,
                      ...bodySuiteCss,
                    }}
                  >
                    {design.details}
                  </p>
                )}
              </div>
            )}

            {/* Layout 5: Ticket / Boarding Pass */}
            {styleConfig.layoutPreset === 'ticket' && (
              <div
                className="relative z-[1] w-full rounded-xl border px-4 py-5 text-center"
                style={{
                  borderColor: getFallbackSolidColor(styleConfig.accentColor),
                  backgroundColor: hasBackdrop
                    ? 'transparent'
                    : lightHeadline
                      ? 'rgba(15, 28, 46, 0.36)'
                      : 'rgba(255, 253, 248, 0.72)',
                }}
              >
                <div
                  className="mb-2 text-[10px] font-semibold uppercase tracking-[0.24em]"
                  style={{ ...getAccentEffectStyle(), ...accentSuiteCss }}
                >
                  Admit One • Official Invitation
                </div>

                {showTitle && (
                  <h1
                    className={`w-full max-w-full break-words ${headlineFont.titleTrackingClass ?? ''}`}
                    style={{
                      fontFamily: headlineFont.titleFontFamily,
                      fontSize: `${Math.round(computedTitlePx * 0.92)}px`,
                      lineHeight: headlineFont.isScript ? 1.12 : 1.15,
                      letterSpacing: `${styleConfig.letterSpacing}em`,
                      ...getTitleEffectStyle(),
                      ...headlineBoldStyle,
                      ...headlineSuiteCss,
                    }}
                  >
                    {titleText}
                  </h1>
                )}

                {showTitle && hasAnyBodyDetail && (
                  <div className="my-4 flex items-center gap-2">
                    <div
                      className="h-px flex-1 border-t border-dashed opacity-75"
                      style={{ borderColor: getFallbackSolidColor(styleConfig.accentColor) }}
                    />
                  </div>
                )}

                {hasAnyBodyDetail && (
                  <div className="space-y-1.5">
                    {showDateTime && (
                      <p
                        className="break-words"
                        style={{
                          fontFamily: bodyFont.bodyFontFamily,
                          fontSize: `${computedSubPx}px`,
                          lineHeight: styleConfig.lineHeight,
                          ...getBodyTextColorStyle(styleConfig.bodyColor),
                          ...bodyBoldStyle,
                          ...bodySuiteCss,
                        }}
                      >
                        {design.dateTime}
                      </p>
                    )}
                    {showLocation && (
                      <p
                        className="break-words opacity-90"
                        style={{
                          fontFamily: bodyFont.bodyFontFamily,
                          fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                          lineHeight: styleConfig.lineHeight,
                          ...getBodyTextColorStyle(styleConfig.bodyColor),
                          ...bodyBoldStyle,
                          ...bodySuiteCss,
                        }}
                      >
                        {design.location}
                      </p>
                    )}
                    {showDetails && (
                      <p
                        className="pt-2 text-[11px] uppercase tracking-[0.12em] opacity-80"
                        style={{
                          fontFamily: bodyFont.bodyFontFamily,
                          ...getBodyTextColorStyle(styleConfig.bodyColor),
                          ...bodyBoldStyle,
                          ...bodySuiteCss,
                        }}
                      >
                        {design.details}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Layout 6: Top & Bottom Split (Wide-open center for Picture Frame / focal artwork) */}
            {styleConfig.layoutPreset === 'top-bottom-split' && (
              <div className="relative z-[1] flex h-full w-full flex-col items-center justify-between text-center">
                <div className="flex w-full flex-col items-center pt-1">
                  {showTitle && (
                    <>
                      <h1
                        className={`w-full max-w-full break-words ${headlineFont.titleTrackingClass ?? ''}`}
                        style={{
                          fontFamily: headlineFont.titleFontFamily,
                          fontSize: `${computedTitlePx}px`,
                          lineHeight: headlineFont.isScript ? 1.1 : 1.14,
                          letterSpacing: `${styleConfig.letterSpacing}em`,
                          ...getTitleEffectStyle(),
                          ...headlineBoldStyle,
                          ...headlineSuiteCss,
                        }}
                      >
                        {titleText}
                      </h1>
                      <div
                        className="mt-2.5 h-[1.5px] w-14 opacity-80"
                        style={getDividerBackground()}
                      />
                    </>
                  )}
                </div>

                {/* Open Center Negative Space (for Picture Frame or focal artwork) */}
                <div aria-hidden="true" className="min-h-[38%] w-full flex-1" />

                {hasAnyBodyDetail && (
                  <div className="flex w-full flex-col items-center space-y-1 pb-1">
                    {showDateTime && (
                      <p
                        className="w-full break-words"
                        style={{
                          fontFamily: bodyFont.bodyFontFamily,
                          fontSize: `${computedBodyPx}px`,
                          lineHeight: styleConfig.lineHeight,
                          ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                          ...bodyBoldStyle,
                          ...bodySuiteCss,
                        }}
                      >
                        {design.dateTime}
                      </p>
                    )}
                    {showLocation && (
                      <p
                        className="w-full break-words opacity-92"
                        style={{
                          fontFamily: bodyFont.bodyFontFamily,
                          fontSize: `${computedSubPx}px`,
                          lineHeight: styleConfig.lineHeight,
                          ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                          ...bodyBoldStyle,
                          ...bodySuiteCss,
                        }}
                      >
                        {design.location}
                      </p>
                    )}
                    {showDetails && (
                      <p
                        className="pt-1 w-full max-w-[28ch] break-words opacity-85"
                        style={{
                          fontFamily: bodyFont.bodyFontFamily,
                          fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                          lineHeight: styleConfig.lineHeight,
                          ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                          ...bodyBoldStyle,
                          ...bodySuiteCss,
                        }}
                      >
                        {design.details}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Layout 7: Monogram Crest (Oversized initials flanked by hairline dividers) */}
            {styleConfig.layoutPreset === 'monogram-crest' && (
              <div className="relative z-[1] flex w-full flex-col items-center text-center">
                {showTitle && (
                  <>
                    <div className="mb-3 flex w-full items-center justify-center gap-3">
                      <span
                        className="h-px flex-1 opacity-75"
                        style={getDividerBackground()}
                      />
                      <span
                        className="px-1 font-semibold uppercase tracking-[0.14em]"
                        style={{
                          fontFamily: headlineFont.titleFontFamily,
                          fontSize: `${Math.round(computedTitlePx * 1.45)}px`,
                          lineHeight: 1,
                          ...getTitleEffectStyle(),
                          ...headlineBoldStyle,
                          ...headlineSuiteCss,
                        }}
                      >
                        {extractMonogramInitials(titleText)}
                      </span>
                      <span
                        className="h-px flex-1 opacity-75"
                        style={getDividerBackground()}
                      />
                    </div>

                    <h1
                      className={`w-full max-w-full break-words ${headlineFont.titleTrackingClass ?? ''}`}
                      style={{
                        fontFamily: headlineFont.titleFontFamily,
                        fontSize: `${Math.round(computedTitlePx * 0.88)}px`,
                        lineHeight: headlineFont.isScript ? 1.12 : 1.18,
                        letterSpacing: `${styleConfig.letterSpacing}em`,
                        ...getTitleEffectStyle(),
                        ...headlineBoldStyle,
                        ...headlineSuiteCss,
                      }}
                    >
                      {titleText}
                    </h1>
                  </>
                )}

                {showTitle && hasAnyBodyDetail && (
                  <div
                    className="my-3.5 h-[1px] w-16 opacity-70"
                    style={getDividerBackground()}
                  />
                )}

                {showDateTime && (
                  <p
                    className="w-full break-words"
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${computedBodyPx}px`,
                      lineHeight: styleConfig.lineHeight,
                      ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                      ...bodyBoldStyle,
                      ...bodySuiteCss,
                    }}
                  >
                    {design.dateTime}
                  </p>
                )}

                {showLocation && (
                  <p
                    className={`${showDateTime ? 'mt-2' : ''} w-full break-words opacity-92`}
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${computedSubPx}px`,
                      lineHeight: styleConfig.lineHeight,
                      ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                      ...bodyBoldStyle,
                      ...bodySuiteCss,
                    }}
                  >
                    {design.location}
                  </p>
                )}

                {showDetails && (
                  <p
                    className={`${showDateTime || showLocation ? 'mt-3.5' : ''} w-full max-w-[26ch] break-words opacity-85`}
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                      lineHeight: styleConfig.lineHeight,
                      ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                      ...bodyBoldStyle,
                      ...bodySuiteCss,
                    }}
                  >
                    {design.details}
                  </p>
                )}
              </div>
            )}

            {/* Layout 8: Asymmetric Cascade (Staggered left -> right -> left editorial flow) */}
            {styleConfig.layoutPreset === 'asymmetric-cascade' && (
              <div className="relative z-[1] flex h-full w-full flex-col justify-between gap-4">
                {/* Upper Third: Pre-header + Main Headline Flush-Left */}
                <div className="flex w-[86%] flex-col items-start text-left">
                  <span
                    className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.26em]"
                    style={{ ...getAccentEffectStyle(), ...accentSuiteCss }}
                  >
                    You&apos;re Invited
                  </span>
                  {showTitle && (
                    <>
                      <h1
                        className={`w-full max-w-full break-words ${headlineFont.titleTrackingClass ?? ''}`}
                        style={{
                          fontFamily: headlineFont.titleFontFamily,
                          fontSize: `${computedTitlePx}px`,
                          lineHeight: headlineFont.isScript ? 1.1 : 1.12,
                          letterSpacing: `${styleConfig.letterSpacing}em`,
                          ...getTitleEffectStyle(),
                          ...headlineBoldStyle,
                          ...headlineSuiteCss,
                        }}
                      >
                        {titleText}
                      </h1>
                      <div
                        className="mt-2.5 h-[2px] w-12 opacity-80"
                        style={getDividerBackground()}
                      />
                    </>
                  )}
                </div>

                {/* Middle: Date / Time Offset Center-Right */}
                {showDateTime && (
                  <div
                    className="ml-auto w-[78%] border-r-2 pr-3.5 text-right"
                    style={{ borderColor: getFallbackSolidColor(styleConfig.accentColor) }}
                  >
                    <div
                      className="mb-0.5 text-[9.5px] font-semibold uppercase tracking-[0.2em]"
                      style={{ ...getAccentEffectStyle(), ...accentSuiteCss }}
                    >
                      Date &amp; Time
                    </div>
                    <p
                      className="break-words"
                      style={{
                        fontFamily: bodyFont.bodyFontFamily,
                        fontSize: `${computedBodyPx}px`,
                        lineHeight: styleConfig.lineHeight,
                        ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                        ...bodyBoldStyle,
                        ...bodySuiteCss,
                      }}
                    >
                      {design.dateTime}
                    </p>
                  </div>
                )}

                {/* Bottom: Venue & RSVP Anchored Flush-Left */}
                {(showLocation || showDetails) && (
                  <div className="flex w-[84%] flex-col items-start text-left">
                    {showLocation && (
                      <p
                        className="w-full break-words opacity-95"
                        style={{
                          fontFamily: bodyFont.bodyFontFamily,
                          fontSize: `${computedSubPx}px`,
                          lineHeight: styleConfig.lineHeight,
                          ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                          ...bodyBoldStyle,
                          ...bodySuiteCss,
                        }}
                      >
                        {design.location}
                      </p>
                    )}
                    {showDetails && (
                      <p
                        className={`${showLocation ? 'mt-1.5' : ''} w-full break-words opacity-82`}
                        style={{
                          fontFamily: bodyFont.bodyFontFamily,
                          fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                          lineHeight: styleConfig.lineHeight,
                          ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                          ...bodyBoldStyle,
                          ...bodySuiteCss,
                        }}
                      >
                        {design.details}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Layout 9: Bold Poster Stack (Oversized edge-to-edge headline & 2-row footer) */}
            {styleConfig.layoutPreset === 'bold-poster-stack' && (
              <div className="relative z-[1] flex w-full flex-col items-stretch text-left">
                {showTitle && (
                  <h1
                    className={`w-full break-words uppercase ${headlineFont.titleTrackingClass ?? ''}`}
                    style={{
                      fontFamily: headlineFont.titleFontFamily,
                      fontSize: `${Math.round(computedTitlePx * 1.18)}px`,
                      lineHeight: headlineFont.isScript ? 1.06 : 1.02,
                      letterSpacing: `${Math.max(-0.02, styleConfig.letterSpacing)}em`,
                      ...getTitleEffectStyle(),
                      ...headlineBoldStyle,
                      ...headlineSuiteCss,
                    }}
                  >
                    {titleText}
                  </h1>
                )}

                {showTitle && hasAnyBodyDetail && (
                  <div
                    className="my-4 h-[3px] w-full rounded-full opacity-90"
                    style={getDividerBackground()}
                  />
                )}

                {/* Compact 2-Row Detail Footer */}
                {hasAnyBodyDetail && (
                  <div className="space-y-2.5">
                    {(showDateTime || showLocation) && (
                      <div
                        className={`grid gap-3 text-left ${
                          showDateTime && showLocation ? 'grid-cols-2' : 'grid-cols-1'
                        }`}
                      >
                        {showDateTime && (
                          <div>
                            <div
                              className="mb-0.5 text-[9.5px] font-bold uppercase tracking-[0.2em]"
                              style={{ ...getAccentEffectStyle(), ...accentSuiteCss }}
                            >
                              When
                            </div>
                            <p
                              className="break-words"
                              style={{
                                fontFamily: bodyFont.bodyFontFamily,
                                fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                                lineHeight: styleConfig.lineHeight,
                                ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                                ...bodyBoldStyle,
                                ...bodySuiteCss,
                              }}
                            >
                              {design.dateTime}
                            </p>
                          </div>
                        )}
                        {showLocation && (
                          <div>
                            <div
                              className="mb-0.5 text-[9.5px] font-bold uppercase tracking-[0.2em]"
                              style={{ ...getAccentEffectStyle(), ...accentSuiteCss }}
                            >
                              Where
                            </div>
                            <p
                              className="break-words opacity-92"
                              style={{
                                fontFamily: bodyFont.bodyFontFamily,
                                fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                                lineHeight: styleConfig.lineHeight,
                                ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                                ...bodyBoldStyle,
                                ...bodySuiteCss,
                              }}
                            >
                              {design.location}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {showDetails && (
                      <p
                        className={`${showDateTime || showLocation ? 'border-t pt-2' : ''} text-center opacity-85`}
                        style={{
                          borderColor: hexToRgba(styleConfig.accentColor, 0.45),
                          fontFamily: bodyFont.bodyFontFamily,
                          fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                          lineHeight: styleConfig.lineHeight,
                          ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                          ...bodyBoldStyle,
                          ...bodySuiteCss,
                        }}
                      >
                        {design.details}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Layout 10: Ribbon Badge (Framed header banner & rounded accent pill date/time) */}
            {styleConfig.layoutPreset === 'ribbon-badge' && (
              <div className="relative z-[1] flex w-full flex-col items-center text-center">
                {/* Decorative Header Banner / Frame */}
                {showTitle && (
                  <div
                    className="relative w-full rounded-[12px] border-2 px-4 py-3.5"
                    style={{
                      borderColor: getFallbackSolidColor(styleConfig.accentColor),
                      backgroundColor: hasBackdrop
                        ? 'transparent'
                        : lightHeadline
                          ? 'rgba(15, 28, 46, 0.34)'
                          : 'rgba(255, 253, 248, 0.72)',
                    }}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[3px] rounded-[8px] border opacity-55"
                      style={{ borderColor: getFallbackSolidColor(styleConfig.accentColor) }}
                    />
                    <h1
                      className={`relative z-[1] w-full max-w-full break-words ${headlineFont.titleTrackingClass ?? ''}`}
                      style={{
                        fontFamily: headlineFont.titleFontFamily,
                        fontSize: `${Math.round(computedTitlePx * 0.94)}px`,
                        lineHeight: headlineFont.isScript ? 1.12 : 1.15,
                        letterSpacing: `${styleConfig.letterSpacing}em`,
                        ...getTitleEffectStyle(),
                        ...headlineBoldStyle,
                        ...headlineSuiteCss,
                      }}
                    >
                      {titleText}
                    </h1>
                  </div>
                )}

                {/* Rounded Accent Pill for Date & Time */}
                {showDateTime && (
                  <div
                    className={`${showTitle ? 'mt-4' : ''} inline-flex max-w-full items-center justify-center rounded-full border px-4 py-1.5`}
                    style={{
                      borderColor: getFallbackSolidColor(styleConfig.accentColor),
                      backgroundColor: hexToRgba(styleConfig.accentColor, 0.2),
                    }}
                  >
                    <p
                      className="break-words"
                      style={{
                        fontFamily: bodyFont.bodyFontFamily,
                        fontSize: `${computedSubPx}px`,
                        lineHeight: styleConfig.lineHeight,
                        ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                        ...bodyBoldStyle,
                        ...bodySuiteCss,
                      }}
                    >
                      {design.dateTime}
                    </p>
                  </div>
                )}

                {showLocation && (
                  <p
                    className={`${showTitle || showDateTime ? 'mt-3' : ''} w-full break-words opacity-95`}
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${computedSubPx}px`,
                      lineHeight: styleConfig.lineHeight,
                      ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                      ...bodyBoldStyle,
                      ...bodySuiteCss,
                    }}
                  >
                    {design.location}
                  </p>
                )}

                {showDetails && (
                  <p
                    className={`${showTitle || showDateTime || showLocation ? 'mt-2.5' : ''} w-full max-w-[26ch] break-words opacity-85`}
                    style={{
                      fontFamily: bodyFont.bodyFontFamily,
                      fontSize: `${Math.max(11, computedSubPx - 1)}px`,
                      lineHeight: styleConfig.lineHeight,
                      ...getBodyTextColorStyle(styleConfig.bodyColor, bodyEffectShadow),
                      ...bodyBoldStyle,
                      ...bodySuiteCss,
                    }}
                  >
                    {design.details}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
        </>
        )}

        {/* Interactive Placed SVG Elements / Stickers Layer (100% borderless) */}
        <div className="pointer-events-none absolute inset-0 z-[15]">
          {/* Shared Reusable SVG Gradients & Filters for Metallic Foil & Emboss Finishes */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute h-0 w-0 overflow-hidden"
          >
            <defs>
              <linearGradient id="iqc-el-gold-foil" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFF5C8" />
                <stop offset="28%" stopColor="#E5C158" />
                <stop offset="56%" stopColor="#9E7116" />
                <stop offset="82%" stopColor="#F6DF8E" />
                <stop offset="100%" stopColor="#C89B30" />
              </linearGradient>
              <linearGradient id="iqc-el-rose-gold-foil" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FDE8E1" />
                <stop offset="30%" stopColor="#E7ABA0" />
                <stop offset="58%" stopColor="#A65E55" />
                <stop offset="84%" stopColor="#F7CFC4" />
                <stop offset="100%" stopColor="#C98278" />
              </linearGradient>
              <linearGradient id="iqc-el-silver-foil" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="30%" stopColor="#D9E0E8" />
                <stop offset="58%" stopColor="#778494" />
                <stop offset="84%" stopColor="#F1F5F9" />
                <stop offset="100%" stopColor="#A8B3C2" />
              </linearGradient>
              <filter id="iqc-el-wax-emboss" x="-15%" y="-15%" width="130%" height="130%">
                <feDropShadow dx="0" dy="2" stdDeviation="1.6" floodColor="#000000" floodOpacity="0.38" />
                <feDropShadow dx="0" dy="-1" stdDeviation="0.6" floodColor="#FFFFFF" floodOpacity="0.55" />
              </filter>
            </defs>
          </svg>

          {styleConfig.elements.map((el) => {
            if (hideAnimatedElementsForVideoCapture && isElementAnimated(el)) {
              return null;
            }
            const isCustomMedia = Boolean(el.customUrl);
            const def = !isCustomMedia ? getStickerById(el.stickerId) : undefined;
            if (!isCustomMedia && !def) return null;

            const isSelected = !isExporting && selectedElementUid === el.uid;
            const finish: ElementFinish = el.finish ?? 'solid';
            const renderedMarkup = def
              ? renderStickerSvgMarkup(def, {
                  customText: el.customText,
                  finish,
                  uid: el.uid,
                })
              : '';
            const finishStyle = isCustomMedia
              ? isSelected
                ? { filter: 'drop-shadow(0 0 8px rgba(200,162,58,0.9))' }
                : {}
              : getElementFinishStyle(finish, el.color, isSelected);
            const effectiveOpacity =
              !isCustomMedia && finish === 'paper-blend'
                ? Math.max(0.1, el.opacity * 0.82)
                : el.opacity;

            const animProps = !isExporting
              ? getElementAnimationCssProps(
                  el.animation,
                  el.animationSpeed ?? 1,
                  el.animationIntensity ?? 100
                )
              : { className: '', style: {} };

            const baseWidthPx = isCustomMedia ? 110 : def!.defaultWidth;
            const elLabel = el.customLabel || def?.label || 'Sticker';

            return (
              <div
                key={el.uid}
                role="button"
                tabIndex={0}
                aria-label={`${elLabel} element. Drag to move.`}
                onPointerDown={(e) => handleStickerPointerDown(e, el)}
                onPointerMove={handleStickerPointerMove}
                onPointerUp={handleStickerPointerUp}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectElement(el.uid);
                }}
                className="pointer-events-auto absolute touch-none cursor-grab border-0 bg-transparent outline-none active:cursor-grabbing"
                style={{
                  left: `${el.x}%`,
                  top: `${el.y}%`,
                  width: `${baseWidthPx}px`,
                  color: el.color,
                  opacity: effectiveOpacity,
                  transform: `translate(-50%, -50%) scale(${el.scale}) rotate(${el.rotation}deg)`,
                  ...finishStyle,
                }}
              >
                <div
                  className={`block h-auto w-full ${animProps.className}`}
                  style={animProps.style as React.CSSProperties}
                >
                  {isCustomMedia && el.customUrl ? (
                    el.mediaType === 'video' ? (
                      <video
                        src={el.customUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        crossOrigin="anonymous"
                        className="pointer-events-none block h-auto w-full select-none object-contain"
                      />
                    ) : (
                      <img
                        src={el.customUrl}
                        alt={elLabel}
                        crossOrigin="anonymous"
                        draggable={false}
                        className="pointer-events-none block h-auto w-full select-none object-contain"
                      />
                    )
                  ) : (
                    <svg
                      viewBox={def!.viewBox}
                      className="block h-auto w-full overflow-visible"
                      dangerouslySetInnerHTML={{ __html: renderedMarkup }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Freeform Draggable Custom Text Boxes Layer (z-[16], cleanly under locked watermark z-20) */}
        <CustomTextLayer
          boxes={styleConfig.customTextBoxes ?? []}
          selectedBoxId={selectedCustomTextId}
          isExporting={isExporting}
          hideBackgroundForOverlayCapture={hideBackgroundForOverlayCapture}
          onSelectBox={onSelectCustomText}
          onUpdateBox={onUpdateCustomTextBox}
          onDuplicateBox={onDuplicateCustomTextBox}
          onDeleteBox={onDeleteCustomTextBox}
        />

        {/* Optional 4-Second Motion Graphics Overlay Layer (above text/stickers, below watermark) */}
        <MotionOverlayCanvas
          preset={styleConfig.motionEffect}
          density={styleConfig.motionDensity ?? 'medium'}
          tuning={styleConfig.motionTuning ?? null}
          customParticle={styleConfig.customParticle ?? null}
          replayKey={motionReplayKey}
          hidden={isExporting}
        />

        {/* Locked State: Repeating Diagonal Watermark Overlay */}
        {!isEffectivePaid && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 select-none overflow-hidden"
          >
            <div className="absolute -inset-[45%] flex flex-col justify-center gap-9 -rotate-[32deg]">
              {WATERMARK_ROWS.map((row) => (
                <div
                  key={row}
                  className="flex shrink-0 items-center justify-center gap-8 whitespace-nowrap"
                  style={{
                    transform: row % 2 === 0 ? 'translateX(-28px)' : 'translateX(28px)',
                  }}
                >
                  {Array.from({ length: 4 }, (_, col) => (
                    <span
                      key={col}
                      className="text-[12px] font-bold tracking-[0.22em] text-white/55 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]"
                    >
                      PREVIEW ONLY • UNLOCK TO DOWNLOAD
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
        {/* Desktop Floating Quick-Toolbar for Selected Framed Photo (hidden on <768px where docked mobile bar renders below card) */}
        {activeSelectedPhotoFrame && (
          <div
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute inset-x-2.5 top-2.5 z-30 hidden flex-wrap items-center justify-between gap-1.5 rounded-xl border border-[#E5C567]/45 bg-[#0F1C2E]/90 px-2 py-1.5 text-[11px] text-[#FBF4E8] shadow-lg backdrop-blur-md md:flex"
          >
            {/* Pan Photo vs Move Frame Toggle Pill */}
            <div
              role="radiogroup"
              aria-label="Framed photo drag mode"
              className="inline-flex rounded-lg border border-white/15 bg-black/30 p-0.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={frameInteractionMode === 'pan-photo'}
                onClick={() => setFrameInteractionMode('pan-photo')}
                className={`inline-flex min-h-[30px] items-center gap-1 rounded-md px-2 font-semibold transition-colors ${
                  frameInteractionMode === 'pan-photo'
                    ? 'bg-[#C8A23A] text-[#0F1C2E]'
                    : 'text-[#FBF4E8]/80 hover:text-white'
                }`}
              >
                <Hand className="h-3 w-3" />
                Pan Photo
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={frameInteractionMode === 'move-frame'}
                onClick={() => setFrameInteractionMode('move-frame')}
                className={`inline-flex min-h-[30px] items-center gap-1 rounded-md px-2 font-semibold transition-colors ${
                  frameInteractionMode === 'move-frame'
                    ? 'bg-[#C8A23A] text-[#0F1C2E]'
                    : 'text-[#FBF4E8]/80 hover:text-white'
                }`}
              >
                <Move className="h-3 w-3" />
                Move Frame
              </button>
            </div>

            {/* Zoom - / + and Reset Crop */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Zoom photo out"
                onClick={(e) => handleStepPhotoZoom(e, activeSelectedPhotoFrame, -0.25)}
                disabled={activeSelectedPhotoFrame.photoZoom <= 0.25}
                className="flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white transition-colors hover:bg-[#C8A23A] hover:text-[#0F1C2E] disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[38px] text-center font-semibold tabular-nums text-[#E5C567]">
                {activeSelectedPhotoFrame.photoZoom.toFixed(2)}x
              </span>
              <button
                type="button"
                aria-label="Zoom photo in"
                onClick={(e) => handleStepPhotoZoom(e, activeSelectedPhotoFrame, 0.25)}
                disabled={activeSelectedPhotoFrame.photoZoom >= 3}
                className="flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-white transition-colors hover:bg-[#C8A23A] hover:text-[#0F1C2E] disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Center and reset photo crop"
                title="Center / Reset Crop"
                onClick={(e) => handleResetPhotoCrop(e, activeSelectedPhotoFrame)}
                className="ml-0.5 inline-flex h-7 items-center gap-1 rounded-md border border-white/15 bg-white/10 px-2 font-semibold text-white transition-colors hover:border-[#E5C567] hover:text-[#E5C567]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
              <button
                type="button"
                aria-label="Close frame controls"
                title="Close controls"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPhotoFrame?.(null);
                }}
                className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/85 transition-colors hover:border-[#E5C567] hover:bg-white/20 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Tap to Unmute Pill + Hover/Tap Video Controls (z-30 above text, stickers & watermark) */}
        {isVideoBackground && !isExporting && !hideBackgroundForOverlayCapture && (
          <>
            {isVideoMuted && (
              <button
                type="button"
                onClick={handleToggleVideoMute}
                aria-label="Tap to unmute video background"
                className="absolute right-3 top-3 z-30 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#E5C567]/60 bg-[#0F1C2E]/85 px-3 py-1.5 text-[12px] font-semibold text-[#FBF4E8] shadow-md backdrop-blur-sm transition-colors hover:bg-[#0F1C2E]"
              >
                <VolumeX className="h-3.5 w-3.5 text-[#E5C567]" />
                Tap to Unmute
              </button>
            )}

            <div
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className={`absolute inset-x-3 bottom-3 z-30 flex items-center gap-2 rounded-xl border border-white/15 bg-[#0F1C2E]/85 px-2.5 py-2 text-white shadow-lg backdrop-blur-md transition-opacity duration-200 ${
                controlsVisibleOnTap || !isVideoPlaying
                  ? 'opacity-100'
                  : 'opacity-0 group-hover/card:opacity-100 group-focus-within/card:opacity-100'
              }`}
            >
              <button
                type="button"
                onClick={handleToggleVideoPlay}
                aria-label={isVideoPlaying ? 'Pause video' : 'Play video'}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-[#C8A23A] hover:text-[#0F1C2E]"
              >
                {isVideoPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </button>

              <input
                type="range"
                aria-label="Seek video timeline"
                min={0}
                max={videoDuration || 1}
                step={0.05}
                value={Math.min(videoCurrentTime, videoDuration || 1)}
                onChange={handleVideoSeek}
                className="h-1.5 min-w-0 flex-1 cursor-pointer accent-[#C8A23A]"
              />

              <button
                type="button"
                onClick={handleToggleVideoMute}
                aria-label={isVideoMuted ? 'Unmute video' : 'Mute video'}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-[#C8A23A] hover:text-[#0F1C2E]"
              >
                {isVideoMuted ? (
                  <VolumeX className="h-4 w-4 text-[#E5C567]" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              <input
                type="range"
                aria-label="Video volume"
                min={0}
                max={1}
                step={0.05}
                value={isVideoMuted ? 0 : videoVolume}
                onChange={handleVideoVolumeChange}
                className="hidden h-1.5 w-14 shrink-0 cursor-pointer accent-[#C8A23A] sm:block"
              />
            </div>
          </>
        )}
      </div>

      {/* Mobile Docked Single-Row Frame Toolbar (< 768px) — positioned cleanly below canvas so it never covers the invite headline */}
      {activeSelectedPhotoFrame && (
        <div
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          className="mt-2.5 flex w-full max-w-[376px] flex-nowrap items-center justify-between gap-0.5 rounded-2xl border border-[#E5C567]/45 bg-[#0F1C2E]/95 p-1 text-[#FBF4E8] shadow-lg backdrop-blur-md md:hidden"
        >
          {/* Compact Single-Row Pan / Move Toggle (44×44px touch targets with icon + micro-label) */}
          <div
            role="radiogroup"
            aria-label="Mobile framed photo drag mode"
            className="inline-flex shrink-0 rounded-xl border border-white/15 bg-black/30 p-0.5"
          >
            <button
              type="button"
              role="radio"
              aria-checked={frameInteractionMode === 'pan-photo'}
              aria-label="Pan Photo"
              onClick={() => setFrameInteractionMode('pan-photo')}
              className={`flex h-11 w-11 flex-col items-center justify-center gap-0.5 rounded-lg font-semibold leading-none transition-colors active:scale-95 ${
                frameInteractionMode === 'pan-photo'
                  ? 'bg-[#C8A23A] text-[#0F1C2E]'
                  : 'text-[#FBF4E8]/80'
              }`}
            >
              <Hand className="h-3.5 w-3.5 shrink-0" />
              <span className="text-[9px]">Pan</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={frameInteractionMode === 'move-frame'}
              aria-label="Move Frame"
              onClick={() => setFrameInteractionMode('move-frame')}
              className={`flex h-11 w-11 flex-col items-center justify-center gap-0.5 rounded-lg font-semibold leading-none transition-colors active:scale-95 ${
                frameInteractionMode === 'move-frame'
                  ? 'bg-[#C8A23A] text-[#0F1C2E]'
                  : 'text-[#FBF4E8]/80'
              }`}
            >
              <Move className="h-3.5 w-3.5 shrink-0" />
              <span className="text-[9px]">Move</span>
            </button>
          </div>

          {/* Zoom - / Readout / + / Reset / Close (all 44×44px tap targets) */}
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              aria-label="Zoom photo out"
              onClick={(e) => handleStepPhotoZoom(e, activeSelectedPhotoFrame, -0.25)}
              disabled={activeSelectedPhotoFrame.photoZoom <= 0.25}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white transition-all active:scale-95 disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-[30px] text-center text-[10px] font-semibold tabular-nums text-[#E5C567]">
              {activeSelectedPhotoFrame.photoZoom.toFixed(1)}x
            </span>
            <button
              type="button"
              aria-label="Zoom photo in"
              onClick={(e) => handleStepPhotoZoom(e, activeSelectedPhotoFrame, 0.25)}
              disabled={activeSelectedPhotoFrame.photoZoom >= 3}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white transition-all active:scale-95 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Center and reset photo crop"
              title="Reset crop"
              onClick={(e) => handleResetPhotoCrop(e, activeSelectedPhotoFrame)}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-all active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Close frame controls"
              title="Close controls"
              onClick={(e) => {
                e.stopPropagation();
                onSelectPhotoFrame?.(null);
              }}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/90 transition-all active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
      </div>
    );
  }
);

function DecorativeBorderFrame({
  style,
  color,
}: {
  style: 'solid' | 'double' | 'corners';
  color: string;
}) {
  const isGrad = isGradientValue(color);

  // Render gradient borders as 4 thin edge bars so html-to-image (SVG foreignObject)
  // NEVER fills the interior card rectangle the way `border-image` can during PNG export.
  const renderGradientRect = (thicknessPx: number, insetClass: string, opacity: number) => (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute ${insetClass} z-[5]`}
      style={{ opacity }}
    >
      <span
        className="absolute inset-x-0 top-0"
        style={{ height: `${thicknessPx}px`, backgroundImage: color }}
      />
      <span
        className="absolute inset-x-0 bottom-0"
        style={{ height: `${thicknessPx}px`, backgroundImage: color }}
      />
      <span
        className="absolute inset-y-0 left-0"
        style={{ width: `${thicknessPx}px`, backgroundImage: color }}
      />
      <span
        className="absolute inset-y-0 right-0"
        style={{ width: `${thicknessPx}px`, backgroundImage: color }}
      />
    </div>
  );

  if (style === 'solid') {
    if (isGrad) {
      return renderGradientRect(2, 'inset-3.5', 0.88);
    }
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3.5 z-[5] rounded-xl border-2"
        style={{ borderColor: color, opacity: 0.85 }}
      />
    );
  }

  if (style === 'double') {
    if (isGrad) {
      return (
        <>
          {renderGradientRect(1.5, 'inset-3', 0.88)}
          {renderGradientRect(1, 'inset-[18px]', 0.62)}
        </>
      );
    }
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-3 z-[5]">
        <div
          className="h-full w-full rounded-xl border"
          style={{ borderColor: color, opacity: 0.85 }}
        />
        <div
          className="absolute inset-1.5 rounded-[9px] border"
          style={{ borderColor: color, opacity: 0.6 }}
        />
      </div>
    );
  }

  if (isGrad) {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-4 z-[5]">
        {/* Top-left */}
        <span className="absolute left-0 top-0 h-[2px] w-7" style={{ backgroundImage: color }} />
        <span className="absolute left-0 top-0 h-7 w-[2px]" style={{ backgroundImage: color }} />
        {/* Top-right */}
        <span className="absolute right-0 top-0 h-[2px] w-7" style={{ backgroundImage: color }} />
        <span className="absolute right-0 top-0 h-7 w-[2px]" style={{ backgroundImage: color }} />
        {/* Bottom-left */}
        <span className="absolute bottom-0 left-0 h-[2px] w-7" style={{ backgroundImage: color }} />
        <span className="absolute bottom-0 left-0 h-7 w-[2px]" style={{ backgroundImage: color }} />
        {/* Bottom-right */}
        <span className="absolute bottom-0 right-0 h-[2px] w-7" style={{ backgroundImage: color }} />
        <span className="absolute bottom-0 right-0 h-7 w-[2px]" style={{ backgroundImage: color }} />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-4 z-[5]">
      <span
        className="absolute left-0 top-0 h-7 w-7 border-l-2 border-t-2"
        style={{ borderColor: color }}
      />
      <span
        className="absolute right-0 top-0 h-7 w-7 border-r-2 border-t-2"
        style={{ borderColor: color }}
      />
      <span
        className="absolute bottom-0 left-0 h-7 w-7 border-b-2 border-l-2"
        style={{ borderColor: color }}
      />
      <span
        className="absolute bottom-0 right-0 h-7 w-7 border-b-2 border-r-2"
        style={{ borderColor: color }}
      />
    </div>
  );
}

function getBackdropBorderRadius(radius: BackdropCornerRadius): string {
  if (radius === 'sharp') return '0px';
  if (radius === 'arch') return '160px 160px 14px 14px';
  return '18px';
}

function getInnerBackdropRadius(radius: BackdropCornerRadius): string {
  if (radius === 'sharp') return '0px';
  if (radius === 'arch') return '155px 155px 10px 10px';
  return '13px';
}

function hexToRgba(hex: string, alpha: number): string {
  const safeHex = getFallbackSolidColor(hex, '#FFFDF8');
  const clean = safeHex.replace('#', '');
  if (clean.length !== 6) return `rgba(255, 253, 248, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function getElementFinishStyle(
  finish: ElementFinish,
  color: string,
  isSelected: boolean
): React.CSSProperties {
  const filters: string[] = [];

  if (finish === 'gold-foil' || finish === 'rose-gold-foil' || finish === 'silver-foil') {
    filters.push('drop-shadow(0 1.5px 2.5px rgba(0,0,0,0.32))');
  } else if (finish === 'emboss') {
    filters.push('url(#iqc-el-wax-emboss)');
  } else if (finish === 'soft-glow') {
    filters.push(`drop-shadow(0 0 8px ${hexToRgba(color, 0.72)})`);
    filters.push(`drop-shadow(0 0 16px ${hexToRgba(color, 0.42)})`);
  }

  if (isSelected) {
    filters.push('drop-shadow(0 0 8px rgba(200,162,58,0.9))');
  }

  const style: React.CSSProperties = {};
  if (filters.length > 0) {
    style.filter = filters.join(' ');
  }
  if (finish === 'paper-blend') {
    style.mixBlendMode = isLightColor(color) ? 'screen' : 'multiply';
  }
  return style;
}

function extractMonogramInitials(title: string): string {
  const cleaned = title.replace(/['’]s\b/gi, '').trim();
  if (!cleaned) return 'IQC';
  // Couple format: "Emma & Liam" -> "E&L"
  const ampMatch = cleaned.match(/([A-Za-z])[A-Za-z]*\s*(?:&|and|\+)\s*([A-Za-z])/i);
  if (ampMatch) {
    return `${ampMatch[1].toUpperCase()}&${ampMatch[2].toUpperCase()}`;
  }
  const words = cleaned
    .split(/[^A-Za-z0-9]+/)
    .filter((w) => w.length > 0 && !/^(the|of|for|at|to|in|a|an)$/i.test(w));
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return 'IQC';
}

function isLightColor(hex: string): boolean {
  const safeHex = getFallbackSolidColor(hex, '#1B3B2B');
  const clean = safeHex.replace('#', '');
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55;
}
