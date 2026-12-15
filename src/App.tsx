import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toCanvas, toPng } from 'html-to-image';
import {
  Download,
  Film,
  FlaskConical,
  Loader2,
  Lock,
  Moon,
  Palette,
  Redo2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Undo2,
  Unlock,
} from 'lucide-react';
import type {
  ColorThemePreset,
  CustomFramePhotoShape,
  CustomItemKind,
  CustomParticleConfig,
  CustomTextBox,
  ElementAnimationPreset,
  ElementFinish,
  ElementMainCategory,
  EviteDesign,
  EviteTemplate,
  HiddenEventFields,
  HolidaySubcategory,
  PictureFramePresetId,
  PlacedElement,
  PlacedPhotoFrame,
  SavedCustomElement,
  SavedCustomFrame,
  SavedCustomParticleOverlay,
  StudioMainCategory,
  StudioStyleConfig,
  TextEffectMode,
  TextSuiteTarget,
  TextTargetStyle,
} from './types/evite';
import {
  createDefaultDesign,
  EVITE_TEMPLATES,
  getFontStyleOption,
  getTemplateById,
} from './data/templates';
import { getStickerById } from './data/stickers';
import { loadFontOnDemand } from './services/fontLoader';
import {
  clearAllDraftStorage,
  eviteService,
  generateEviteId,
  getEviteIdFromUrl,
  isPaymentSuccessReturn,
  loadCheckoutDraft,
  saveCheckoutDraft,
} from './services/eviteService';
import {
  deleteAdminCustomElement,
  deleteAdminCustomFrame,
  deleteTemplate,
  fetchTemplatesWithFallback,
  listSavedSupabaseCustomElements,
  listSavedSupabaseCustomFrames,
  listSavedSupabaseCustomParticles,
  publishTemplateUrl,
  saveAdminCustomElement,
  saveAdminCustomFrame,
  updateAdminCustomFrameCategory,
  updateTemplateCategory,
  uploadAdminTemplate,
} from './services/templateService';
import {
  deleteSavedLocalFrame,
  listSavedLocalFrames,
  moveLocalFrameCategory,
  savedLocalFrameToCustomFrame,
  saveLocalFrameToCategory,
  type SaveLocalFrameInput,
} from './utils/savedFramesStorage';
import {
  deleteSavedTemplate,
  listSavedTemplates,
  moveSavedTemplateCategory,
  savedLocalTemplateToEviteTemplate,
  saveTemplateToCategory,
  type SavedLocalTemplate,
  type SaveTemplateInput,
} from './utils/savedTemplatesStorage';
import { processCustomFrameImage } from './utils/frameTransparency';
import {
  readArtistDraftsFromStorage,
  writeArtistDraftsToStorage,
} from './utils/artistDraftStorage';
import {
  deleteSavedElement,
  getSavedStorageKey,
  moveSavedElementCategory,
  readSavedElementsFromStorage,
  SAVED_ELEMENTS_STORAGE_KEY,
  SAVED_STICKERS_STORAGE_KEY,
  saveElementToCategory,
} from './utils/savedElementsStorage';
import {
  canDownloadFiles,
  guardedDownloadBlob,
  guardedDownloadUrl,
  type DownloadAccessState,
} from './utils/downloadGate';
import { getFallbackSolidColor } from './utils/colorGradients';
import { clampTextOffset } from './utils/textPositioning';
import {
  applyLayoutPresetToUnlinkedElements,
  createInitialUnlinkedStyles,
  patchUnlinkedElementInStyleConfig,
  resolveTextElementStyle,
  type TextElementRole,
  type TextElementStyle,
} from './utils/textElements';
import {
  createDefaultCustomTextBox,
  createDefaultTextSuiteConfig,
  createDefaultTextTargetStyle,
  LAYOUT_PRESET_FONT_PAIRINGS,
  resolveHiddenFields,
  resolveTextTargetStyle,
  type DesignerFontPairing,
} from './utils/textSuitePresets';
import type { AiWordingVariation } from './components/text-suite/AiWordingAssistant';
import {
  detectOrientationFromDimensions,
  getAspectRatioConfig,
  probeMediaDimensions,
} from './utils/aspectRatios';
import { supabase } from './lib/supabase';
import {
  DEFAULT_ARTIST_PAD_STATE,
  type ArtistPadCanvasHandle,
  type ArtistPadState,
  type SavedArtistDraft,
} from './types/artistPad';
import { ChunkErrorBoundary } from './components/shared/ChunkErrorBoundary';
import { LazyLoadingFallback } from './components/shared/LazyLoadingFallback';
import { InfoTooltip } from './components/shared/InfoTooltip';
import { STUDIO_HELP_GUIDES } from './utils/studioHelpGuides';
import {
  setAnalyticsAdminFlag,
  trackStudioEvent,
} from './services/analyticsService';
import { isElementAnimated } from './utils/elementAnimationEngine';
import {
  EVITE_PRICE_DISPLAY,
  startStripeCheckout,
} from './services/checkoutService';
import {
  detectAnimatedVideoFormat,
  exportAnimatedInvite,
} from './services/animatedExportService';
import {
  drawMotionOverlay,
  getMotionEffectOption,
  loadCorsSafeSpriteImage,
} from './utils/motionEngine';
import {
  detectMediaTypeFromFile,
  detectMediaTypeFromUrl,
} from './utils/mediaUtils';
import { useHistoryState } from './hooks/useHistoryState';
import { StudioSidebar, type StudioTabId } from './components/StudioSidebar';
import { EvitePreviewCard } from './components/EvitePreviewCard';
import { LandingPage } from './components/LandingPage';

// Lazy-loaded heavy studio modules (kept out of the initial public entry bundle)
const loadAdminUploaderModal = () =>
  import('./components/AdminUploaderModal').then((m) => ({
    default: m.AdminUploaderModal,
  }));
const loadArtistPadPanel = () =>
  import('./components/ArtistPadPanel').then((m) => ({
    default: m.ArtistPadPanel,
  }));
const loadArtistPadCanvas = () =>
  import('./components/ArtistPadCanvas').then((m) => ({
    default: m.ArtistPadCanvas,
  }));

const LazyAdminUploaderModal = lazy(loadAdminUploaderModal);
const LazyArtistPadPanel = lazy(loadArtistPadPanel);
const LazyArtistPadCanvas = lazy(loadArtistPadCanvas);

function preloadAdminModal(): void {
  void loadAdminUploaderModal();
}

function preloadArtistPad(): void {
  void Promise.all([loadArtistPadPanel(), loadArtistPadCanvas()]);
}

type IqcThemePreset = 'night' | 'paper';
type AppView = 'landing' | 'studio';

function isAdminPath(): boolean {
  return window.location.pathname.replace(/\/+$/, '') === '/admin';
}

function getInitialStudioState(): {
  design: EviteDesign;
  customTemplates: EviteTemplate[];
} {
  if (isPaymentSuccessReturn()) {
    const urlId = getEviteIdFromUrl();
    const draft = loadCheckoutDraft();
    if (draft) {
      return {
        design: {
          ...draft.design,
          id: urlId ?? draft.design.id,
          isPaid: false,
        },
        customTemplates: draft.customTemplates ?? [],
      };
    }
    return {
      design: createDefaultDesign(urlId ?? generateEviteId()),
      customTemplates: [],
    };
  }

  // Normal page load (no ?payment=success): always clear leftover drafts and start fresh
  clearAllDraftStorage();
  return {
    design: createDefaultDesign(generateEviteId()),
    customTemplates: [],
  };
}

function getInitialView(): AppView {
  return isPaymentSuccessReturn() || isAdminPath() ? 'studio' : 'landing';
}

function isRunningOnLocalhost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

function mapTextEffectToElementFinish(effect: TextEffectMode): ElementFinish {
  if (effect === 'gold') return 'gold-foil';
  if (effect === 'rose-gold') return 'rose-gold-foil';
  if (effect === 'silver') return 'silver-foil';
  if (effect === 'glow') return 'soft-glow';
  if (effect === 'letterpress') return 'emboss';
  return 'solid';
}

function buildTemplatePreAttachedFrames(tpl: EviteTemplate): PlacedPhotoFrame[] {
  if (!tpl.defaultFrameId) return [];
  const uid = `tpl-frame-${tpl.id}`;
  return [
    {
      uid,
      presetId: tpl.defaultFrameId,
      ...(tpl.customFrameUrl ? { customFrameUrl: tpl.customFrameUrl } : {}),
      ...(tpl.frameShape ? { customShape: tpl.frameShape } : {}),
      ...(tpl.frameMaskScale ? { photoMaskScale: tpl.frameMaskScale } : {}),
      x: tpl.framePosition?.x ?? 50,
      y: tpl.framePosition?.y ?? 36,
      ...(tpl.framePosition?.width ? { widthPct: tpl.framePosition.width } : {}),
      ...(tpl.framePosition?.height ? { heightPct: tpl.framePosition.height } : {}),
      scale: 1,
      photoZoom: 1,
      photoPanX: 0,
      photoPanY: 0,
      fromTemplate: true,
    },
  ];
}

export default function App() {
  const [view, setView] = useState<AppView>(getInitialView);
  const [theme, setTheme] = useState<IqcThemePreset>('night');
  const [activeTab, setActiveTab] = useState<StudioTabId>('templates');
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(isAdminPath);

  const [initialStudio] = useState(getInitialStudioState);

  const {
    state: design,
    setState: setDesign,
    undo,
    redo,
    reset: resetDesignHistory,
    canUndo,
    canRedo,
  } = useHistoryState<EviteDesign>(() => initialStudio.design);

  const [remoteTemplates, setRemoteTemplates] = useState<EviteTemplate[]>(EVITE_TEMPLATES);
  const [savedLocalTemplates, setSavedLocalTemplates] = useState<SavedLocalTemplate[]>([]);
  const [customTemplates, setCustomTemplates] = useState<EviteTemplate[]>(
    () => initialStudio.customTemplates
  );
  const [selectedElementUid, setSelectedElementUid] = useState<string | null>(null);
  const [selectedFrameUid, setSelectedFrameUid] = useState<string | null>(null);
  const [selectedCustomTextId, setSelectedCustomTextId] = useState<string | null>(null);
  const [activeUnlinkedRole, setActiveUnlinkedRole] =
    useState<TextElementRole>('headline');
  const [remoteCustomFrames, setRemoteCustomFrames] = useState<SavedCustomFrame[]>([]);
  const [savedCustomFrames, setSavedCustomFrames] = useState<SavedCustomFrame[]>([]);
  const [remoteCustomElements, setRemoteCustomElements] = useState<SavedCustomElement[]>(
    []
  );
  const [savedCustomElements, setSavedCustomElements] = useState<SavedCustomElement[]>(
    () => [
      ...readSavedElementsFromStorage(SAVED_ELEMENTS_STORAGE_KEY),
      ...readSavedElementsFromStorage(SAVED_STICKERS_STORAGE_KEY),
    ]
  );
  const [isAdminSignedIn, setIsAdminSignedIn] = useState(false);
  const [isAdminSandboxEnabled, setIsAdminSandboxEnabled] = useState(true);
  const isAdminSandboxActive = isAdminSignedIn && isAdminSandboxEnabled;
  const downloadAccess: DownloadAccessState = useMemo(
    () => ({
      isPaidUnlocked: design.isPaid,
      isAdminSandboxActive,
    }),
    [design.isPaid, isAdminSandboxActive]
  );
  const isUnlockedForDownload = canDownloadFiles(downloadAccess);
  const [isArtistPadOpen, setIsArtistPadOpen] = useState(false);
  const [artistPadState, setArtistPadState] = useState<ArtistPadState>(
    DEFAULT_ARTIST_PAD_STATE
  );
  const [artistCanUndo, setArtistCanUndo] = useState(false);
  const [artistCanRedo, setArtistCanRedo] = useState(false);
  const [artistLayerThumbnails, setArtistLayerThumbnails] = useState<
    Record<string, string>
  >({});
  const [savedArtistDrafts, setSavedArtistDrafts] = useState<SavedArtistDraft[]>(() =>
    readArtistDraftsFromStorage()
  );
  const [artistDraftWarning, setArtistDraftWarning] = useState<string | null>(null);
  const artistPadRef = useRef<ArtistPadCanvasHandle>(null);
  const [remoteCustomParticles, setRemoteCustomParticles] = useState<
    SavedCustomParticleOverlay[]
  >([]);
  const [savedCustomParticles, setSavedCustomParticles] = useState<
    SavedCustomParticleOverlay[]
  >([]);
  const [recentColors, setRecentColors] = useState<string[]>([]);

  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return Boolean(params.get('id')) && params.get('payment') === 'success';
  });
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [isCapturingOverlay, setIsCapturingOverlay] = useState(false);
  const [isCapturingAnimatedElements, setIsCapturingAnimatedElements] = useState(false);
  const [videoExportProgress, setVideoExportProgress] = useState(0);
  const [motionReplayKey, setMotionReplayKey] = useState(0);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const isLocalhost = isRunningOnLocalhost();
  const cardRef = useRef<HTMLDivElement>(null);
  const preferredVideoFormat = useMemo(() => detectAnimatedVideoFormat(), []);
  const hasMotionEffect = design.styleConfig.motionEffect !== 'none';
  const activeMotionOption = useMemo(
    () => getMotionEffectOption(design.styleConfig.motionEffect),
    [design.styleConfig.motionEffect]
  );

  // Sync data-iqc-theme on document root
  useEffect(() => {
    document.documentElement.dataset.iqcTheme = theme;
  }, [theme]);

  // Fetch templates from Supabase `public.templates` & reusable frames from `public.custom_frames`
  useEffect(() => {
    let active = true;
    void fetchTemplatesWithFallback().then((list) => {
      if (active) setRemoteTemplates(list);
    });
    void listSavedSupabaseCustomFrames().then((frames) => {
      if (active) setRemoteCustomFrames(frames);
    });
    void listSavedSupabaseCustomElements().then((elements) => {
      if (active) setRemoteCustomElements(elements);
    });
    void listSavedSupabaseCustomParticles().then((particles) => {
      if (active) setRemoteCustomParticles(particles);
    });
    if (supabase) {
      void supabase.auth.getSession().then(({ data }) => {
        if (active) setIsAdminSignedIn(Boolean(data.session?.user));
      });
      const { data: authSub } = supabase.auth.onAuthStateChange((_ev, session) => {
        if (active) setIsAdminSignedIn(Boolean(session?.user));
      });
      return () => {
        active = false;
        authSub.subscription.unsubscribe();
      };
    }
    return () => {
      active = false;
    };
  }, []);

  // Keep analytics service aware of authenticated Admin sessions (for Exclude Admin Activity)
  useEffect(() => {
    setAnalyticsAdminFlag(isAdminSignedIn);
  }, [isAdminSignedIn]);

  // Track anonymized landing_view / studio_enter once per tab session
  useEffect(() => {
    if (view === 'landing') {
      trackStudioEvent('landing_view');
    } else if (view === 'studio') {
      trackStudioEvent('studio_enter');
    }
  }, [view]);

  // Track opening standalone AI Artist Pad
  useEffect(() => {
    if (isArtistPadOpen) {
      trackStudioEvent('artist_pad_open');
    }
  }, [isArtistPadOpen]);

  // Persist buyer's My Saved Elements & My Saved Stickers collections to localStorage
  useEffect(() => {
    try {
      const localEls = savedCustomElements.filter(
        (i) => !i.fromSupabase && (i.itemKind ?? 'element') === 'element'
      );
      const localStks = savedCustomElements.filter(
        (i) => !i.fromSupabase && i.itemKind === 'sticker'
      );
      window.localStorage.setItem('iqc_saved_elements', JSON.stringify(localEls));
      window.localStorage.setItem('iqc_saved_stickers', JSON.stringify(localStks));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedCustomElements]);

  const allSavedCustomParticles = useMemo(() => {
    const merged: SavedCustomParticleOverlay[] = [...savedCustomParticles];
    const seen = new Set(merged.map((p) => p.spriteUrl));
    for (const rp of remoteCustomParticles) {
      if (!seen.has(rp.spriteUrl)) {
        seen.add(rp.spriteUrl);
        merged.push(rp);
      }
    }
    return merged;
  }, [savedCustomParticles, remoteCustomParticles]);

  const allSavedCustomElements = useMemo(() => {
    const merged: SavedCustomElement[] = [...savedCustomElements];
    const seen = new Set(merged.map((el) => el.elementUrl));
    for (const re of remoteCustomElements) {
      if (!seen.has(re.elementUrl)) {
        seen.add(re.elementUrl);
        merged.push(re);
      }
    }
    return merged;
  }, [savedCustomElements, remoteCustomElements]);

  // Keyboard shortcuts for Undo / Redo (Ctrl/Cmd+Z, Ctrl/Cmd+Y, Ctrl/Cmd+Shift+Z)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (isTextInput) return;

      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  // Load persisted locally saved custom background templates & frames from IndexedDB on mount
  useEffect(() => {
    let active = true;
    void listSavedTemplates().then((rows) => {
      if (active && rows.length > 0) {
        setSavedLocalTemplates(rows);
      }
    });
    void listSavedLocalFrames().then((rows) => {
      if (active && rows.length > 0) {
        setSavedCustomFrames(rows.map(savedLocalFrameToCustomFrame));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const allTemplates = useMemo(() => {
    const localEviteTemplates = savedLocalTemplates.map(savedLocalTemplateToEviteTemplate);
    const localIds = new Set(localEviteTemplates.map((t) => t.id));
    const uniqueCustom = customTemplates.filter((t) => !localIds.has(t.id));
    return [...uniqueCustom, ...localEviteTemplates, ...remoteTemplates];
  }, [remoteTemplates, savedLocalTemplates, customTemplates]);

  const activeTemplate = useMemo(
    () => getTemplateById(design.templateId, allTemplates),
    [design.templateId, allTemplates]
  );

  const activeBgMediaType = useMemo(
    () => detectMediaTypeFromUrl(activeTemplate.imageUrl, activeTemplate.mediaType),
    [activeTemplate.imageUrl, activeTemplate.mediaType]
  );
  const hasAnimatedBg = activeBgMediaType === 'video' || activeBgMediaType === 'gif';
  const animatedElementsList = useMemo(
    () => design.styleConfig.elements.filter(isElementAnimated),
    [design.styleConfig.elements]
  );
  const hasAnimatedElements = animatedElementsList.length > 0;

  // Only restore & verify payment when returning from Stripe with ?payment=success.
  // NEVER set isPaid = true from URL params or storage — only when `data.is_paid === true`
  // is returned directly from Supabase.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlId = params.get('id')?.trim();
    const returnedFromPayment = params.get('payment') === 'success';
    if (!returnedFromPayment || !urlId) {
      setIsVerifyingPayment(false);
      return;
    }

    let cancelled = false;

    const removePaymentParamFromUrl = () => {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete('payment');
      const cleaned = `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`;
      window.history.replaceState({}, '', cleaned);
    };

    const syncFromDatabase = async () => {
      const initialRow = await eviteService.getById(urlId);
      if (!cancelled && initialRow) {
        setDesign(initialRow, { record: false });
      }

      if (initialRow?.isPaid === true) {
        if (!cancelled) {
          trackStudioEvent('payment_verified', { category: 'Stripe', label: '$1.99' });
          setIsVerifyingPayment(false);
          setCheckoutNotice(null);
          removePaymentParamFromUrl();
        }
        return;
      }

      setIsVerifyingPayment(true);
      setCheckoutNotice(null);

      const pollIntervalMs = 1500;
      const maxDurationMs = 15000;
      const maxAttempts = Math.floor(maxDurationMs / pollIntervalMs);

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        if (cancelled) return;

        const isPaidInSupabase = await eviteService.checkIsPaid(urlId);
        if (cancelled) return;

        if (isPaidInSupabase === true) {
          trackStudioEvent('payment_verified', { category: 'Stripe', label: '$1.99' });
          setDesign((prev) => ({ ...prev, isPaid: true }), { record: false });
          setIsVerifyingPayment(false);
          setCheckoutNotice(null);
          removePaymentParamFromUrl();
          return;
        }

        if (attempt < maxAttempts - 1) {
          await new Promise((resolve) => window.setTimeout(resolve, pollIntervalMs));
        }
      }

      if (!cancelled) {
        setDesign((prev) => ({ ...prev, isPaid: false }), { record: false });
        setIsVerifyingPayment(false);
        setCheckoutNotice(
          'Payment has not been confirmed yet. If you just completed checkout, please wait a moment and refresh.'
        );
      }
    };

    void syncFromDatabase();
    return () => {
      cancelled = true;
    };
  }, [setDesign]);

  const handleUpdateField = useCallback(
    <K extends keyof EviteDesign>(
      field: K,
      value: EviteDesign[K],
      options?: { coalesce?: boolean }
    ) => {
      setDesign((prev) => {
        const isTextField =
          field === 'title' ||
          field === 'dateTime' ||
          field === 'location' ||
          field === 'details';
        const hasTypedValue =
          isTextField && typeof value === 'string' && value.trim().length > 0;
        const shouldActivateLayout =
          hasTypedValue && prev.styleConfig.layoutPreset === 'none';
        return {
          ...prev,
          [field]: value,
          ...(shouldActivateLayout
            ? {
                styleConfig: {
                  ...prev.styleConfig,
                  layoutPreset: 'classic',
                },
              }
            : {}),
        };
      }, options);
    },
    [setDesign]
  );

  const handleUpdateStyle = useCallback(
    <K extends keyof StudioStyleConfig>(
      key: K,
      value: StudioStyleConfig[K],
      options?: { coalesce?: boolean }
    ) => {
      if (key === 'aspectRatio') {
        trackStudioEvent('aspect_ratio_change', {
          category: 'Canvas',
          label: String(value),
        });
      }
      setDesign(
        (prev) => {
          const isFoilEffect =
            prev.styleConfig.textEffect === 'gold' ||
            prev.styleConfig.textEffect === 'rose-gold' ||
            prev.styleConfig.textEffect === 'silver';
          const shouldClearFoil =
            isFoilEffect && (key === 'headlineColor' || key === 'accentColor');

          if (key === 'layoutPreset' && prev.styleConfig.isTextUnlinked) {
            const presetId = value as StudioStyleConfig['layoutPreset'];
            const currentUnlinked = {
              headlineStyle: resolveTextElementStyle(prev, 'headline'),
              accentStyle: resolveTextElementStyle(prev, 'accent'),
              bodyStyle: resolveTextElementStyle(prev, 'body'),
            };
            const arranged = applyLayoutPresetToUnlinkedElements(
              presetId,
              currentUnlinked
            );
            return {
              ...prev,
              styleConfig: {
                ...prev.styleConfig,
                layoutPreset: presetId,
                isTextUnlinked: true,
                ...arranged,
              },
            };
          }

          // Harmonize Curve / Arch slider & complementary Headline/Body fonts with Text Layout Presets
          let nextTextSuite = prev.styleConfig.textSuite;
          let presetFonts: { headlineFont: EviteDesign['fontStyle']; bodyFont: EviteDesign['fontStyle'] } | null = null;
          if (key === 'layoutPreset') {
            const nextPreset = value as StudioStyleConfig['layoutPreset'];
            presetFonts = LAYOUT_PRESET_FONT_PAIRINGS[nextPreset] ?? null;
            if (presetFonts) {
              void loadFontOnDemand(getFontStyleOption(presetFonts.headlineFont));
              void loadFontOnDemand(getFontStyleOption(presetFonts.bodyFont));
            }
            const baseSuite = {
              ...createDefaultTextSuiteConfig(),
              ...prev.styleConfig.textSuite,
            };
            if (nextPreset === 'arched-header') {
              nextTextSuite = {
                ...baseSuite,
                headline: {
                  ...baseSuite.headline,
                  curveAmount:
                    baseSuite.headline.curveAmount &&
                    baseSuite.headline.curveAmount !== 0
                      ? baseSuite.headline.curveAmount
                      : 55,
                },
              };
            } else if (
              prev.styleConfig.layoutPreset === 'arched-header' &&
              baseSuite.headline.curveAmount === 55
            ) {
              nextTextSuite = {
                ...baseSuite,
                headline: {
                  ...baseSuite.headline,
                  curveAmount: 0,
                },
              };
            }
          }

          return {
            ...prev,
            ...(key === 'headlineColor' ? { textColor: value as string } : {}),
            ...(presetFonts ? { fontStyle: presetFonts.headlineFont } : {}),
            styleConfig: {
              ...prev.styleConfig,
              [key]: value,
              ...(presetFonts ? { bodyFontStyle: presetFonts.bodyFont } : {}),
              ...(nextTextSuite ? { textSuite: nextTextSuite } : {}),
              ...(shouldClearFoil ? { textEffect: 'none' as TextEffectMode } : {}),
            },
          };
        },
        options
      );
      if (key === 'motionEffect') {
        setMotionReplayKey((k) => k + 1);
      }
    },
    [setDesign]
  );

  const handleUpdateTextOffset = useCallback(
    (
      offsetX: number,
      offsetY: number,
      options?: { coalesce?: boolean; record?: boolean }
    ) => {
      const clampedX = clampTextOffset(offsetX);
      const clampedY = clampTextOffset(offsetY);
      setDesign(
        (prev) => ({
          ...prev,
          styleConfig: {
            ...prev.styleConfig,
            textOffsetX: clampedX,
            textOffsetY: clampedY,
            verticalOffset: 0,
          },
        }),
        options
      );
    },
    [setDesign]
  );

  const handleToggleTextUnlinked = useCallback(
    (unlinked: boolean) => {
      setDesign((prev) => {
        if (Boolean(prev.styleConfig.isTextUnlinked) === unlinked) return prev;
        if (!unlinked) {
          return {
            ...prev,
            styleConfig: {
              ...prev.styleConfig,
              isTextUnlinked: false,
            },
          };
        }
        // Initialize independent element styles from the current linked state on first unlink
        const initial = createInitialUnlinkedStyles(prev);
        return {
          ...prev,
          styleConfig: {
            ...prev.styleConfig,
            isTextUnlinked: true,
            headlineStyle: prev.styleConfig.headlineStyle ?? initial.headlineStyle,
            accentStyle: prev.styleConfig.accentStyle ?? initial.accentStyle,
            bodyStyle: prev.styleConfig.bodyStyle ?? initial.bodyStyle,
          },
        };
      });
    },
    [setDesign]
  );

  const handleUpdateUnlinkedTextElement = useCallback(
    (
      role: TextElementRole,
      patch: Partial<TextElementStyle>,
      options?: { coalesce?: boolean; record?: boolean }
    ) => {
      setDesign(
        (prev) => ({
          ...prev,
          styleConfig: patchUnlinkedElementInStyleConfig(prev, role, patch),
        }),
        options
      );
    },
    [setDesign]
  );

  const handleSelectUnlinkedRoleFromCanvas = useCallback((role: TextElementRole) => {
    setActiveUnlinkedRole(role);
    setSelectedElementUid(null);
    setSelectedFrameUid(null);
  }, []);

  const handleRecordRecentColor = useCallback((hex: string) => {
    const normalized = getFallbackSolidColor(hex, '').trim().toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(normalized)) return;
    setRecentColors((prev) => {
      const deduped = prev.filter((c) => c.toLowerCase() !== normalized);
      return [normalized, ...deduped].slice(0, 5);
    });
  }, []);

  const handleRemoveRecentColor = useCallback((hex: string) => {
    const normalized = hex.trim().toLowerCase();
    setRecentColors((prev) => prev.filter((c) => c.toLowerCase() !== normalized));
  }, []);

  const handleClearRecentColors = useCallback(() => {
    setRecentColors([]);
  }, []);

  const handleSyncAllTextColors = useCallback(
    (hex: string) => {
      setDesign((prev) => {
        const isFoilEffect =
          prev.styleConfig.textEffect === 'gold' ||
          prev.styleConfig.textEffect === 'rose-gold' ||
          prev.styleConfig.textEffect === 'silver';
        return {
          ...prev,
          textColor: hex,
          styleConfig: {
            ...prev.styleConfig,
            headlineColor: hex,
            bodyColor: hex,
            ...(isFoilEffect ? { textEffect: 'none' as TextEffectMode } : {}),
          },
        };
      });
    },
    [setDesign]
  );

  const handleApplyColorPreset = useCallback(
    (preset: ColorThemePreset) => {
      setDesign((prev) => {
        const isFoilEffect =
          prev.styleConfig.textEffect === 'gold' ||
          prev.styleConfig.textEffect === 'rose-gold' ||
          prev.styleConfig.textEffect === 'silver';
        return {
          ...prev,
          textColor: preset.headlineColor,
          styleConfig: {
            ...prev.styleConfig,
            headlineColor: preset.headlineColor,
            accentColor: preset.accentColor,
            bodyColor: preset.bodyColor,
            frameColor: preset.frameColor,
            ...(isFoilEffect ? { textEffect: 'none' as TextEffectMode } : {}),
          },
        };
      });
      handleRecordRecentColor(preset.headlineColor);
    },
    [handleRecordRecentColor, setDesign]
  );

  const handleSelectTemplate = useCallback(
    (templateId: string) => {
      const tpl = getTemplateById(templateId, allTemplates);
      const nextHeadlineFont = tpl.headlineFont ?? tpl.defaultFontStyle ?? 'serif';
      const nextBodyFont = tpl.bodyFont ?? 'montserrat';
      const nextHeadlineColor = tpl.headlineColor ?? tpl.defaultTextColor;
      const nextBodyColor = tpl.bodyColor ?? tpl.defaultTextColor;
      const nextAccentColor = tpl.accentColor ?? tpl.defaultTextColor;
      const nextEffect = tpl.defaultEffect ?? 'none';
      const nextLayout = tpl.defaultLayout ?? 'classic';
      const preAttached = buildTemplatePreAttachedFrames(tpl);
      const mediaType = tpl.mediaType ?? detectMediaTypeFromUrl(tpl.imageUrl);
      trackStudioEvent('template_select', {
        category: tpl.category,
        label: tpl.name,
      });

      void probeMediaDimensions(tpl.imageUrl, mediaType).then((dims) => {
        setDesign((prev) => {
          const userFrames = (prev.styleConfig.photoFrames ?? []).filter(
            (f) => !f.fromTemplate
          );
          const detectedRatio =
            tpl.aspectRatio === '7:5' || tpl.aspectRatio === '9:16'
              ? tpl.aspectRatio
              : dims
                ? detectOrientationFromDimensions(
                    dims.width,
                    dims.height,
                    prev.styleConfig.aspectRatio
                  )
                : prev.styleConfig.aspectRatio;
          const switchedOrientation = detectedRatio !== prev.styleConfig.aspectRatio;

          const hasAnyText = Boolean(
            prev.title.trim() ||
              prev.dateTime.trim() ||
              prev.location.trim() ||
              prev.details.trim()
          );
          const resolvedLayout =
            prev.styleConfig.layoutPreset === 'none' && !hasAnyText
              ? 'none'
              : nextLayout;

          return {
            ...prev,
            templateId: tpl.id,
            fontStyle: nextHeadlineFont,
            textColor: nextHeadlineColor,
            styleConfig: {
              ...prev.styleConfig,
              aspectRatio: detectedRatio,
              ...(switchedOrientation ? { bgZoom: 100, bgPanX: 0, bgPanY: 0 } : {}),
              bodyFontStyle: nextBodyFont,
              headlineColor: nextHeadlineColor,
              bodyColor: nextBodyColor,
              accentColor: nextAccentColor,
              frameColor: nextAccentColor,
              textEffect: nextEffect,
              layoutPreset: resolvedLayout,
              photoFrames: [...preAttached, ...userFrames],
            },
          };
        });
        if (preAttached.length > 0) {
          setSelectedFrameUid(preAttached[0].uid);
        }
      });
    },
    [allTemplates, setDesign]
  );

  const handleUploadTemplate = useCallback(
    (file: File) => {
      const mediaType = detectMediaTypeFromFile(file);
      const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();

      const applyUploadedTemplate = (mediaUrl: string) => {
        void probeMediaDimensions(mediaUrl, mediaType).then((dims) => {
          const detectedRatio = dims
            ? detectOrientationFromDimensions(
                dims.width,
                dims.height,
                design.styleConfig.aspectRatio
              )
            : design.styleConfig.aspectRatio;
          const newTemplate: EviteTemplate = {
            id: `custom-${Date.now().toString(36)}`,
            name: baseName || (mediaType === 'video' ? 'Custom Video' : 'Custom Upload'),
            category: 'Custom',
            imageUrl: mediaUrl,
            aspectRatio: detectedRatio,
            defaultTextColor: '#FFFDF8',
            recommendedBackdrop: 'soft',
            mediaType,
            isCustom: true,
          };
          setCustomTemplates((prev) => [newTemplate, ...prev]);
          setDesign((prev) => {
            return {
              ...prev,
              templateId: newTemplate.id,
              textColor: newTemplate.defaultTextColor,
              styleConfig: {
                ...prev.styleConfig,
                aspectRatio: detectedRatio,
                bgZoom: 100,
                bgPanX: 0,
                bgPanY: 0,
                headlineColor: newTemplate.defaultTextColor,
                bodyColor: newTemplate.defaultTextColor,
                backdropStyle:
                  prev.styleConfig.backdropStyle === 'none'
                    ? 'frosted-glass'
                    : prev.styleConfig.backdropStyle,
                backdropColor: '#0F1C2E',
                backdropOpacity: 62,
              },
            };
          });
        });
      };

      // Use zero-copy blob URL for video/GIF backgrounds to keep mobile & desktop smooth
      if (mediaType === 'video' || mediaType === 'gif') {
        const objectUrl = URL.createObjectURL(file);
        applyUploadedTemplate(objectUrl);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        applyUploadedTemplate(reader.result);
      };
      reader.readAsDataURL(file);
    },
    [setDesign]
  );

  /**
   * Strictly applies a generated AI background (or Artist Pad artwork) to the canvas
   * with automatic orientation detection, without altering invitation text, fonts, colors, or stickers.
   */
  const handleApplyGeneratedBackground = useCallback(
    (imageUrl: string, suggestedName: string) => {
      void probeMediaDimensions(imageUrl, 'image').then((dims) => {
        const detectedRatio = dims
          ? detectOrientationFromDimensions(
              dims.width,
              dims.height,
              design.styleConfig.aspectRatio
            )
          : design.styleConfig.aspectRatio;
        const newTemplate: EviteTemplate = {
          id: `ai-bg-${Date.now().toString(36)}`,
          name: suggestedName || 'AI Background',
          category: 'Custom',
          imageUrl,
          aspectRatio: detectedRatio,
          defaultTextColor: design.styleConfig.headlineColor,
          recommendedBackdrop: 'none',
          isCustom: true,
        };
        setCustomTemplates((prev) => [newTemplate, ...prev]);
        setDesign((prev) => {
          const switchedOrientation = detectedRatio !== prev.styleConfig.aspectRatio;
          return {
            ...prev,
            templateId: newTemplate.id,
            styleConfig: {
              ...prev.styleConfig,
              aspectRatio: detectedRatio,
              ...(switchedOrientation ? { bgZoom: 100, bgPanX: 0, bgPanY: 0 } : {}),
            },
          };
        });
      });
    },
    [design.styleConfig.aspectRatio, design.styleConfig.headlineColor, setDesign]
  );

  // IndexedDB Local Custom Background Template handlers (Save, Move, Delete) + Admin Quick Publish
  const handleSaveLocalTemplateToCategory = useCallback(
    async (
      input: SaveTemplateInput,
      category: StudioMainCategory,
      subcategory?: HolidaySubcategory | null
    ): Promise<{ ok: boolean; item?: SavedLocalTemplate; error?: string }> => {
      let dataUrl = input.mediaDataUrl;
      let mimeType = input.mimeType || 'image/png';
      // Convert transient blob: URLs to persistent data URLs before saving to IndexedDB
      if (dataUrl.startsWith('blob:')) {
        try {
          const resp = await fetch(dataUrl);
          const blob = await resp.blob();
          mimeType = blob.type || mimeType;
          dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () =>
              typeof reader.result === 'string'
                ? resolve(reader.result)
                : reject(new Error('Failed to read media'));
            reader.onerror = () => reject(new Error('Failed to read media'));
            reader.readAsDataURL(blob);
          });
        } catch {
          return { ok: false, error: 'Could not read uploaded media for saving.' };
        }
      }

      const res = await saveTemplateToCategory(
        { ...input, mediaDataUrl: dataUrl, mimeType },
        category,
        subcategory
      );
      if (res.ok && res.item) {
        const savedItem = res.item;
        setSavedLocalTemplates((prev) => [
          savedItem,
          ...prev.filter((t) => t.id !== savedItem.id),
        ]);
        // Remove transient unsaved session entry and keep canvas pointing at the saved ID
        setCustomTemplates((prev) =>
          prev.filter(
            (t) => t.id !== input.id && t.imageUrl !== input.mediaDataUrl
          )
        );
        setDesign((prev) =>
          prev.templateId === input.id
            ? { ...prev, templateId: savedItem.id }
            : prev
        );
      }
      return res;
    },
    [setDesign]
  );

  const handleMoveLocalTemplateCategory = useCallback(
    async (
      id: string,
      newCategory: StudioMainCategory,
      newSubcategory?: HolidaySubcategory | null
    ): Promise<{ ok: boolean; item?: SavedLocalTemplate; error?: string }> => {
      const res = await moveSavedTemplateCategory(id, newCategory, newSubcategory);
      if (res.ok && res.item) {
        const moved = res.item;
        setSavedLocalTemplates((prev) =>
          prev.map((t) => (t.id === moved.id ? moved : t))
        );
      }
      return res;
    },
    []
  );

  const handleDeleteLocalTemplate = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      const res = await deleteSavedTemplate(id);
      if (res.ok) {
        setSavedLocalTemplates((prev) => prev.filter((t) => t.id !== id));
        setCustomTemplates((prev) => prev.filter((t) => t.id !== id));
        setDesign((prev) => {
          if (prev.templateId !== id) return prev;
          return {
            ...prev,
            templateId: '',
          };
        });
      }
      return res;
    },
    [remoteTemplates, setDesign]
  );

  const handleAdminQuickPublishTemplate = useCallback(
    async (input: {
      name: string;
      imageUrl: string;
      category: StudioMainCategory;
      subcategory?: HolidaySubcategory | null;
      aspectRatio: StudioStyleConfig['aspectRatio'];
      draftId?: string;
    }): Promise<EviteTemplate> => {
      let published: EviteTemplate;
      if (input.imageUrl.startsWith('data:') || input.imageUrl.startsWith('blob:')) {
        const resp = await fetch(input.imageUrl);
        const blob = await resp.blob();
        const ext = blob.type.includes('webp')
          ? 'webp'
          : blob.type.includes('jpeg')
            ? 'jpg'
            : blob.type.includes('gif')
              ? 'gif'
              : blob.type.includes('mp4')
                ? 'mp4'
                : blob.type.includes('webm')
                  ? 'webm'
                  : 'png';
        const file = new File([blob], `template-${Date.now()}.${ext}`, {
          type: blob.type || 'image/png',
        });
        published = await uploadAdminTemplate({
          file,
          name: input.name,
          category: input.category,
          subcategory: input.category === 'Holidays' ? (input.subcategory ?? 'Christmas') : null,
          isFeatured: false,
          defaultTextColor: design.styleConfig.headlineColor,
          defaultFontStyle: design.fontStyle,
          defaultLayout: design.styleConfig.layoutPreset,
          aspectRatio: input.aspectRatio,
        });
      } else {
        published = await publishTemplateUrl({
          name: input.name,
          category: input.category,
          subcategory: input.category === 'Holidays' ? (input.subcategory ?? 'Christmas') : null,
          isFeatured: false,
          imageUrl: input.imageUrl,
          defaultTextColor: design.styleConfig.headlineColor,
          defaultFontStyle: design.fontStyle,
          defaultLayout: design.styleConfig.layoutPreset,
          aspectRatio: input.aspectRatio,
        });
      }
      setRemoteTemplates((prev) => [
        published,
        ...prev.filter((t) => t.id !== published.id),
      ]);
      if (input.draftId) {
        setCustomTemplates((prev) => prev.filter((t) => t.id !== input.draftId));
      }
      setDesign((prev) => ({ ...prev, templateId: published.id }));
      return published;
    },
    [
      design.fontStyle,
      design.styleConfig.headlineColor,
      design.styleConfig.layoutPreset,
      setDesign,
    ]
  );

  const handleRemoveCustomTemplate = useCallback(
    (templateId: string) => {
      setCustomTemplates((prev) => {
        const target = prev.find((t) => t.id === templateId);
        if (target?.imageUrl.startsWith('blob:')) {
          URL.revokeObjectURL(target.imageUrl);
        }
        return prev.filter((t) => t.id !== templateId);
      });
      setDesign((prev) => {
        if (prev.templateId !== templateId) return prev;
        return {
          ...prev,
          templateId: '',
        };
      });
    },
    [remoteTemplates, setDesign]
  );

  const resetStudioToDefault = useCallback(() => {
    clearAllDraftStorage();
    setCustomTemplates((prev) => {
      for (const tpl of prev) {
        if (tpl.imageUrl.startsWith('blob:')) {
          URL.revokeObjectURL(tpl.imageUrl);
        }
      }
      return [];
    });
    setSelectedElementUid(null);
    setSelectedFrameUid(null);
    setSavedCustomFrames([]);
    setCheckoutNotice(null);
    setDownloadError(null);
    setMotionReplayKey(0);
    resetDesignHistory(createDefaultDesign(generateEviteId()));
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [resetDesignHistory]);

  const handleReset = useCallback(() => {
    setDesign((prev) => ({
      ...prev,
      title: '',
      dateTime: '',
      location: '',
      details: '',
      styleConfig: {
        ...prev.styleConfig,
        layoutPreset: 'none',
      },
    }));
  }, [setDesign]);

  // Phase 1 Full Text Suite handlers (Hidden Fields, Font Pairings, Spacing/FX, Custom Text Boxes)
  const handleToggleHiddenField = useCallback(
    (field: keyof HiddenEventFields) => {
      setDesign((prev) => {
        const current = resolveHiddenFields(prev.styleConfig);
        return {
          ...prev,
          styleConfig: {
            ...prev.styleConfig,
            hiddenFields: {
              ...current,
              [field]: !current[field],
            },
          },
        };
      });
    },
    [setDesign]
  );

  const handleApplyFontPairing = useCallback(
    (pairing: DesignerFontPairing) => {
      void loadFontOnDemand(getFontStyleOption(pairing.headlineFont));
      void loadFontOnDemand(getFontStyleOption(pairing.bodyFont));
      setDesign((prev) => {
        const baseSuite = {
          ...createDefaultTextSuiteConfig(),
          ...prev.styleConfig.textSuite,
        };
        const nextHeadlineSpacing =
          pairing.headlineLetterSpacing ?? baseSuite.headline.letterSpacing;
        const syncUnlinked =
          prev.styleConfig.isTextUnlinked ||
          Boolean(prev.styleConfig.headlineStyle) ||
          Boolean(prev.styleConfig.bodyStyle);

        return {
          ...prev,
          fontStyle: pairing.headlineFont,
          styleConfig: {
            ...prev.styleConfig,
            bodyFontStyle: pairing.bodyFont,
            letterSpacing: nextHeadlineSpacing,
            ...(syncUnlinked
              ? {
                  headlineStyle: {
                    ...resolveTextElementStyle(prev, 'headline'),
                    fontFamily: pairing.headlineFont,
                    letterSpacing: nextHeadlineSpacing,
                  },
                  bodyStyle: {
                    ...resolveTextElementStyle(prev, 'body'),
                    fontFamily: pairing.bodyFont,
                  },
                  accentStyle: {
                    ...resolveTextElementStyle(prev, 'accent'),
                    fontFamily: pairing.bodyFont,
                  },
                }
              : {}),
            textSuite: {
              ...baseSuite,
              headline: {
                ...baseSuite.headline,
                letterSpacing: nextHeadlineSpacing,
              },
              body: {
                ...baseSuite.body,
                textTransform: pairing.bodyTransform ?? 'none',
              },
            },
          },
        };
      });
    },
    [setDesign]
  );

  const handleUpdateTextSuiteTarget = useCallback(
    (
      target: TextSuiteTarget,
      patch: Partial<TextTargetStyle>,
      options?: { coalesce?: boolean }
    ) => {
      setDesign(
        (prev) => {
          const baseSuite = {
          ...createDefaultTextSuiteConfig(),
          ...prev.styleConfig.textSuite,
        };
          const currentTarget = resolveTextTargetStyle(prev.styleConfig, target);
          const nextTarget: TextTargetStyle = { ...currentTarget, ...patch };
          return {
            ...prev,
            styleConfig: {
              ...prev.styleConfig,
              ...(target === 'headline' && patch.letterSpacing !== undefined
                ? { letterSpacing: patch.letterSpacing }
                : {}),
              ...(target === 'body' && patch.lineHeight !== undefined
                ? { lineHeight: patch.lineHeight }
                : {}),
              textSuite: {
                ...baseSuite,
                [target]: nextTarget,
              },
            },
          };
        },
        options
      );
    },
    [setDesign]
  );

  const handleResetTextSuiteTarget = useCallback(
    (target: TextSuiteTarget) => {
      const defaults = createDefaultTextTargetStyle(target);
      setDesign((prev) => {
        const baseSuite = {
          ...createDefaultTextSuiteConfig(),
          ...prev.styleConfig.textSuite,
        };
        return {
          ...prev,
          styleConfig: {
            ...prev.styleConfig,
            ...(target === 'headline' ? { letterSpacing: defaults.letterSpacing } : {}),
            ...(target === 'body' ? { lineHeight: defaults.lineHeight } : {}),
            textSuite: {
              ...baseSuite,
              [target]: defaults,
            },
          },
        };
      });
    },
    [setDesign]
  );

  const handleApplyWording = useCallback(
    (variation: AiWordingVariation) => {
      setDesign((prev) => ({
        ...prev,
        title: variation.title,
        dateTime: variation.dateTime,
        location: variation.location,
        details: variation.details,
        styleConfig: {
          ...prev.styleConfig,
          layoutPreset:
            prev.styleConfig.layoutPreset === 'none'
              ? 'classic'
              : prev.styleConfig.layoutPreset,
        },
      }));
    },
    [setDesign]
  );

  const handleAddNoteBox = useCallback(
    (noteText: string) => {
      const existingCount = design.styleConfig.customTextBoxes?.length ?? 0;
      const newBox = {
        ...createDefaultCustomTextBox(
          existingCount,
          design.styleConfig.bodyColor || design.styleConfig.headlineColor || '#FFFFFF',
          design.styleConfig.bodyFontStyle
        ),
        text: noteText,
      };
      setDesign((prev) => ({
        ...prev,
        styleConfig: {
          ...prev.styleConfig,
          customTextBoxes: [...(prev.styleConfig.customTextBoxes ?? []), newBox],
        },
      }));
      setSelectedElementUid(null);
      setSelectedFrameUid(null);
      setSelectedCustomTextId(newBox.id);
    },
    [
      design.styleConfig.bodyColor,
      design.styleConfig.bodyFontStyle,
      design.styleConfig.customTextBoxes?.length,
      design.styleConfig.headlineColor,
      setDesign,
    ]
  );

  const handleAddCustomTextBox = useCallback(() => {
    const existingCount = design.styleConfig.customTextBoxes?.length ?? 0;
    const newBox = createDefaultCustomTextBox(
      existingCount,
      design.styleConfig.bodyColor || design.styleConfig.headlineColor || '#FFFFFF',
      design.styleConfig.bodyFontStyle
    );
    setDesign((prev) => ({
      ...prev,
      styleConfig: {
        ...prev.styleConfig,
        customTextBoxes: [...(prev.styleConfig.customTextBoxes ?? []), newBox],
      },
    }));
    setSelectedElementUid(null);
    setSelectedFrameUid(null);
    setSelectedCustomTextId(newBox.id);
  }, [
    design.styleConfig.bodyColor,
    design.styleConfig.bodyFontStyle,
    design.styleConfig.customTextBoxes?.length,
    design.styleConfig.headlineColor,
    setDesign,
  ]);

  const handleUpdateCustomTextBox = useCallback(
    (
      id: string,
      patch: Partial<CustomTextBox>,
      options?: { coalesce?: boolean; record?: boolean }
    ) => {
      setDesign(
        (prev) => ({
          ...prev,
          styleConfig: {
            ...prev.styleConfig,
            customTextBoxes: (prev.styleConfig.customTextBoxes ?? []).map((box) =>
              box.id === id ? { ...box, ...patch } : box
            ),
          },
        }),
        options
      );
    },
    [setDesign]
  );

  const handleDuplicateCustomTextBox = useCallback(
    (id: string) => {
      let duplicatedId: string | null = null;
      setDesign((prev) => {
        const boxes = prev.styleConfig.customTextBoxes ?? [];
        const source = boxes.find((b) => b.id === id);
        if (!source) return prev;
        duplicatedId = `ctb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        const copy: CustomTextBox = {
          ...source,
          id: duplicatedId,
          x: Math.min(88, Math.round((source.x + 4) * 10) / 10),
          y: Math.min(88, Math.round((source.y + 5) * 10) / 10),
        };
        return {
          ...prev,
          styleConfig: {
            ...prev.styleConfig,
            customTextBoxes: [...boxes, copy],
          },
        };
      });
      if (duplicatedId) {
        setSelectedCustomTextId(duplicatedId);
      }
    },
    [setDesign]
  );

  const handleDeleteCustomTextBox = useCallback(
    (id: string) => {
      setDesign((prev) => ({
        ...prev,
        styleConfig: {
          ...prev.styleConfig,
          customTextBoxes: (prev.styleConfig.customTextBoxes ?? []).filter(
            (box) => box.id !== id
          ),
        },
      }));
      setSelectedCustomTextId((curr) => (curr === id ? null : curr));
    },
    [setDesign]
  );

  // Sticker element handlers (auto-match active template's accentColor & textEffect)
  const handleAddElement = useCallback(
    (
      stickerId: string,
      customOptions?: {
        customUrl: string;
        customLabel: string;
        mediaType: SavedCustomElement['mediaType'];
        defaultAnimation?: ElementAnimationPreset;
      }
    ) => {
      const def = !customOptions ? getStickerById(stickerId) : undefined;
      const uid = `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const isComic = Boolean(def?.preserveInkOutline);
      const matchedColor = isComic
        ? '#FDE047'
        : design.styleConfig.accentColor || design.styleConfig.headlineColor || '#C8A23A';
      const matchedFinish = isComic
        ? 'solid'
        : mapTextEffectToElementFinish(design.styleConfig.textEffect);

      const newElement: PlacedElement = {
        uid,
        stickerId,
        ...(customOptions
          ? {
              customUrl: customOptions.customUrl,
              customLabel: customOptions.customLabel,
              mediaType: customOptions.mediaType,
              animation: customOptions.defaultAnimation ?? 'none',
            }
          : { animation: 'none' }),
        animationSpeed: 1,
        animationIntensity: 100,
        x: 50,
        y: 22,
        scale: 1,
        rotation: 0,
        color: matchedColor,
        opacity: 1,
        finish: matchedFinish,
        ...(def?.editableText ? { customText: def.defaultLabel ?? '' } : {}),
      };
      setDesign((prev) => ({
        ...prev,
        styleConfig: {
          ...prev.styleConfig,
          elements: [...prev.styleConfig.elements, newElement],
        },
      }));
      setSelectedElementUid(uid);
    },
    [
      design.styleConfig.accentColor,
      design.styleConfig.headlineColor,
      design.styleConfig.textEffect,
      setDesign,
    ]
  );

  const handleSaveBuyerCustomElement = useCallback(
    (
      el: Omit<SavedCustomElement, 'id'>
    ): { ok: boolean; error?: string; savedItem?: SavedCustomElement; wasUpdated?: boolean } => {
      const storageKey = getSavedStorageKey(el.itemKind ?? 'element');
      const res = saveElementToCategory(storageKey, el, el.category, el.subcategory);
      if (res.error) {
        return { ok: false, error: res.error };
      }
      setSavedCustomElements((prev) => {
        const otherKind = prev.filter(
          (item) => (item.itemKind ?? 'element') !== (el.itemKind ?? 'element')
        );
        return [...res.items, ...otherKind];
      });
      return { ok: true, savedItem: res.savedItem, wasUpdated: res.wasUpdated };
    },
    []
  );

  const handleMoveBuyerCustomElement = useCallback(
    (
      id: string,
      itemKind: CustomItemKind,
      newCategory: ElementMainCategory,
      newSubcategory?: HolidaySubcategory | null
    ): { ok: boolean; error?: string; movedItem?: SavedCustomElement | null } => {
      const storageKey = getSavedStorageKey(itemKind);
      const res = moveSavedElementCategory(storageKey, id, newCategory, newSubcategory);
      if (res.error) {
        return { ok: false, error: res.error };
      }
      setSavedCustomElements((prev) => {
        const otherKind = prev.filter(
          (item) => (item.itemKind ?? 'element') !== itemKind
        );
        return [...res.items, ...otherKind];
      });
      return { ok: true, movedItem: res.movedItem };
    },
    []
  );

  const handleRemoveBuyerCustomElement = useCallback(
    (id: string, itemKind?: CustomItemKind) => {
      if (itemKind) {
        const storageKey = getSavedStorageKey(itemKind);
        const res = deleteSavedElement(storageKey, id);
        setSavedCustomElements((prev) => {
          const otherKind = prev.filter(
            (item) => (item.itemKind ?? 'element') !== itemKind
          );
          return [...res.items, ...otherKind];
        });
        return;
      }
      deleteSavedElement(SAVED_ELEMENTS_STORAGE_KEY, id);
      deleteSavedElement(SAVED_STICKERS_STORAGE_KEY, id);
      setSavedCustomElements((prev) => prev.filter((item) => item.id !== id));
    },
    []
  );

  const handleAdminDeletePublishedElement = useCallback(
    async (item: SavedCustomElement) => {
      await deleteAdminCustomElement(item);
      setRemoteCustomElements((prev) => prev.filter((el) => el.id !== item.id));
    },
    []
  );

  const handlePublishCustomAssetToTemplates = useCallback(
    async (input: {
      name: string;
      elementUrl: string;
      mediaType: SavedCustomElement['mediaType'];
      itemKind: CustomItemKind;
      category: ElementMainCategory;
      subcategory?: HolidaySubcategory | null;
      isFeatured: boolean;
    }) => {
      const saved = await saveAdminCustomElement({
        name: input.name,
        processedDataUrl: input.elementUrl,
        mediaType: input.mediaType,
        itemKind: input.itemKind,
        category: input.category,
        subcategory: input.subcategory ?? null,
        defaultAnimation: 'none',
        isFeatured: input.isFeatured,
      });
      setRemoteCustomElements((prev) => [
        saved,
        ...prev.filter((item) => item.id !== saved.id),
      ]);
    },
    []
  );

  const handleSelectCustomParticle = useCallback(
    (config: CustomParticleConfig | null) => {
      setDesign((prev) => ({
        ...prev,
        styleConfig: {
          ...prev.styleConfig,
          motionEffect: config ? 'custom-sprite' : 'none',
          customParticle: config,
        },
      }));
      if (config) {
        setMotionReplayKey((k) => k + 1);
      }
    },
    [setDesign]
  );

  const handleUpdateCustomParticle = useCallback(
    (patch: Partial<CustomParticleConfig>) => {
      setDesign(
        (prev) => {
          const current = prev.styleConfig.customParticle;
          if (!current) return prev;
          return {
            ...prev,
            styleConfig: {
              ...prev.styleConfig,
              motionEffect: 'custom-sprite',
              customParticle: { ...current, ...patch },
            },
          };
        },
        { coalesce: true }
      );
    },
    [setDesign]
  );

  const handleSaveBuyerCustomParticle = useCallback(
    (overlay: Omit<SavedCustomParticleOverlay, 'id'>) => {
      const id = `buyer-pt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
      setSavedCustomParticles((prev) => [{ id, ...overlay }, ...prev]);
    },
    []
  );

  const handleMatchElementToTheme = useCallback(
    (uid: string) => {
      const matchedColor =
        design.styleConfig.accentColor || design.styleConfig.headlineColor || '#C8A23A';
      const matchedFinish = mapTextEffectToElementFinish(design.styleConfig.textEffect);
      setDesign((prev) => ({
        ...prev,
        styleConfig: {
          ...prev.styleConfig,
          elements: prev.styleConfig.elements.map((el) =>
            el.uid === uid
              ? { ...el, color: matchedColor, finish: matchedFinish }
              : el
          ),
        },
      }));
    },
    [
      design.styleConfig.accentColor,
      design.styleConfig.headlineColor,
      design.styleConfig.textEffect,
      setDesign,
    ]
  );

  const handleUpdateElement = useCallback(
    (uid: string, patch: Partial<PlacedElement>, options?: { coalesce?: boolean }) => {
      setDesign(
        (prev) => ({
          ...prev,
          styleConfig: {
            ...prev.styleConfig,
            elements: prev.styleConfig.elements.map((el) =>
              el.uid === uid ? { ...el, ...patch } : el
            ),
          },
        }),
        options
      );
    },
    [setDesign]
  );

  const handleMoveElement = useCallback(
    (uid: string, x: number, y: number) => {
      handleUpdateElement(uid, { x, y }, { coalesce: true });
    },
    [handleUpdateElement]
  );

  const handleDeleteElement = useCallback(
    (uid: string) => {
      setDesign((prev) => ({
        ...prev,
        styleConfig: {
          ...prev.styleConfig,
          elements: prev.styleConfig.elements.filter((el) => el.uid !== uid),
        },
      }));
      setSelectedElementUid((curr) => (curr === uid ? null : curr));
    },
    [setDesign]
  );

  const handleSelectElementFromCanvas = useCallback((uid: string | null) => {
    setSelectedElementUid(uid);
    if (uid) {
      setSelectedFrameUid(null);
      setActiveTab('elements');
    }
  }, []);

  // Picture Frame handlers
  const handleAddPhotoFrame = useCallback(
    (
      presetId: PictureFramePresetId,
      customFrameUrl?: string,
      customShape: CustomFramePhotoShape = 'circle',
      silhouetteMaskUrl?: string,
      photoMaskScale = 82
    ) => {
      const uid = `pf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const newFrame: PlacedPhotoFrame = {
        uid,
        presetId,
        ...(customFrameUrl ? { customFrameUrl } : {}),
        ...(silhouetteMaskUrl ? { silhouetteMaskUrl } : {}),
        ...(presetId === 'custom'
          ? { customShape, photoMaskScale }
          : {}),
        x: 50,
        y: 36,
        scale: 1,
        photoZoom: 1,
        photoPanX: 0,
        photoPanY: 0,
      };
      setDesign((prev) => ({
        ...prev,
        styleConfig: {
          ...prev.styleConfig,
          photoFrames: [...(prev.styleConfig.photoFrames ?? []), newFrame],
        },
      }));
      setSelectedElementUid(null);
      setSelectedFrameUid(uid);
    },
    [setDesign]
  );

  const handleUpdatePhotoFrame = useCallback(
    (
      uid: string,
      patch: Partial<PlacedPhotoFrame>,
      options?: { coalesce?: boolean }
    ) => {
      setDesign(
        (prev) => ({
          ...prev,
          styleConfig: {
            ...prev.styleConfig,
            photoFrames: (prev.styleConfig.photoFrames ?? []).map((f) =>
              f.uid === uid ? { ...f, ...patch } : f
            ),
          },
        }),
        options
      );
    },
    [setDesign]
  );

  const handleMovePhotoFrame = useCallback(
    (uid: string, x: number, y: number) => {
      handleUpdatePhotoFrame(uid, { x, y }, { coalesce: true });
    },
    [handleUpdatePhotoFrame]
  );

  const handleUploadPhotoIntoFrame = useCallback(
    (uid: string, photoDataUrl: string) => {
      handleUpdatePhotoFrame(uid, {
        photoUrl: photoDataUrl,
        photoZoom: 1,
        photoPanX: 0,
        photoPanY: 0,
      });
    },
    [handleUpdatePhotoFrame]
  );

  const handleDeletePhotoFrame = useCallback(
    (uid: string) => {
      setDesign((prev) => ({
        ...prev,
        styleConfig: {
          ...prev.styleConfig,
          photoFrames: (prev.styleConfig.photoFrames ?? []).filter((f) => f.uid !== uid),
        },
      }));
      setSelectedFrameUid((curr) => (curr === uid ? null : curr));
    },
    [setDesign]
  );

  const handleSelectPhotoFrameFromCanvas = useCallback((uid: string | null) => {
    setSelectedFrameUid(uid);
    if (uid) {
      setSelectedElementUid(null);
      setActiveTab('colors');
    }
  }, []);

  const allSavedCustomFrames = useMemo(() => {
    const seen = new Set<string>();
    const merged: SavedCustomFrame[] = [];
    for (const f of [...savedCustomFrames, ...remoteCustomFrames]) {
      if (!seen.has(f.imageUrl)) {
        seen.add(f.imageUrl);
        merged.push(f);
      }
    }
    return merged;
  }, [savedCustomFrames, remoteCustomFrames]);

  const handleSaveLocalFrameToCategory = useCallback(
    async (
      input: SaveLocalFrameInput,
      category: StudioMainCategory,
      subcategory?: HolidaySubcategory | null
    ) => {
      const res = await saveLocalFrameToCategory(input, category, subcategory);
      if (res.ok && res.item) {
        const mapped = savedLocalFrameToCustomFrame(res.item);
        setSavedCustomFrames((prev) => [
          mapped,
          ...prev.filter((f) => f.id !== mapped.id),
        ]);
      }
      return { ok: res.ok, error: res.error };
    },
    []
  );

  const handleMoveLocalFrameCategory = useCallback(
    async (
      id: string,
      newCategory: StudioMainCategory,
      newSubcategory?: HolidaySubcategory | null
    ) => {
      const res = await moveLocalFrameCategory(id, newCategory, newSubcategory);
      if (res.ok && res.item) {
        const mapped = savedLocalFrameToCustomFrame(res.item);
        setSavedCustomFrames((prev) =>
          prev.map((f) => (f.id === mapped.id ? mapped : f))
        );
      }
      return { ok: res.ok, error: res.error };
    },
    []
  );

  const handleDeleteLocalFrame = useCallback(async (id: string) => {
    const res = await deleteSavedLocalFrame(id);
    if (res.ok) {
      setSavedCustomFrames((prev) => prev.filter((f) => f.id !== id));
    }
    return res;
  }, []);

  const handleAdminPublishFrame = useCallback(
    async (input: {
      name: string;
      imageUrl: string;
      defaultShape: CustomFramePhotoShape;
      photoMaskScale: number;
      category: StudioMainCategory;
      subcategory: HolidaySubcategory | null;
    }) => {
      const res = await fetch(input.imageUrl);
      const blob = await res.blob();
      const mime = blob.type || 'image/png';
      const ext = mime.includes('svg')
        ? 'svg'
        : mime.includes('webp')
          ? 'webp'
          : 'png';
      const published = await saveAdminCustomFrame(
        blob,
        input.name,
        ext,
        mime,
        input.defaultShape,
        input.photoMaskScale,
        input.category,
        input.subcategory,
        false
      );
      setRemoteCustomFrames((prev) => [
        published,
        ...prev.filter((f) => f.id !== published.id),
      ]);
    },
    []
  );

  const handleAdminMoveFrameCategory = useCallback(
    async (
      frame: SavedCustomFrame,
      nextCategory: StudioMainCategory,
      nextSubcategory: HolidaySubcategory | null
    ) => {
      await updateAdminCustomFrameCategory(
        frame.id,
        nextCategory,
        nextSubcategory
      );
      setRemoteCustomFrames((prev) =>
        prev.map((f) =>
          f.id === frame.id
            ? {
                ...f,
                category: nextCategory,
                subcategory: nextCategory === 'Holidays' ? nextSubcategory : null,
              }
            : f
        )
      );
    },
    []
  );

  const handleAdminDeletePublishedFrame = useCallback(
    async (frame: SavedCustomFrame) => {
      await deleteAdminCustomFrame(frame);
      setRemoteCustomFrames((prev) => prev.filter((f) => f.id !== frame.id));
    },
    []
  );

  /**
   * Smart frame switcher for the Picture Frames gallery panel:
   * - Clicking "No Frame" removes active frames cleanly.
   * - Clicking any built-in or custom frame swaps the active frame in-place while
   *   preserving any already-inserted buyer photo, zoom (0.25x-3.00x), and pan position.
   */
  const handleSelectGalleryFrame = useCallback(
    (
      selection:
        | { kind: 'none' }
        | {
            kind: 'frame';
            presetId: PictureFramePresetId;
            customFrameUrl?: string;
            customShape?: CustomFramePhotoShape;
            silhouetteMaskUrl?: string;
            photoMaskScale?: number;
          }
    ) => {
      if (selection.kind === 'none') {
        setDesign((prev) => ({
          ...prev,
          styleConfig: {
            ...prev.styleConfig,
            photoFrames: [],
          },
        }));
        setSelectedFrameUid(null);
        return;
      }

      let nextSelectedUid = '';
      setDesign((prev) => {
        const existing = prev.styleConfig.photoFrames ?? [];
        const targetIndex =
          selectedFrameUid !== null
            ? existing.findIndex((f) => f.uid === selectedFrameUid)
            : existing.length - 1;

        if (targetIndex >= 0 && existing[targetIndex]) {
          const current = existing[targetIndex];
          nextSelectedUid = current.uid;
          const updated: PlacedPhotoFrame = {
            ...current,
            presetId: selection.presetId,
            customFrameUrl:
              selection.presetId === 'custom' ? selection.customFrameUrl : undefined,
            silhouetteMaskUrl:
              selection.presetId === 'custom'
                ? selection.silhouetteMaskUrl
                : undefined,
            customShape:
              selection.presetId === 'custom'
                ? selection.customShape ?? current.customShape ?? 'circle'
                : undefined,
            photoMaskScale:
              selection.presetId === 'custom'
                ? selection.photoMaskScale ?? current.photoMaskScale ?? 82
                : undefined,
            fromTemplate: false,
          };
          const nextFrames = existing.map((f, idx) =>
            idx === targetIndex ? updated : f
          );
          return {
            ...prev,
            styleConfig: {
              ...prev.styleConfig,
              photoFrames: nextFrames,
            },
          };
        }

        const uid = `pf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        nextSelectedUid = uid;
        const created: PlacedPhotoFrame = {
          uid,
          presetId: selection.presetId,
          ...(selection.presetId === 'custom' && selection.customFrameUrl
            ? { customFrameUrl: selection.customFrameUrl }
            : {}),
          ...(selection.presetId === 'custom' && selection.silhouetteMaskUrl
            ? { silhouetteMaskUrl: selection.silhouetteMaskUrl }
            : {}),
          ...(selection.presetId === 'custom'
            ? {
                customShape: selection.customShape ?? 'circle',
                photoMaskScale: selection.photoMaskScale ?? 82,
              }
            : {}),
          x: 50,
          y: 36,
          scale: 1,
          photoZoom: 1,
          photoPanX: 0,
          photoPanY: 0,
        };
        return {
          ...prev,
          styleConfig: {
            ...prev.styleConfig,
            photoFrames: [created],
          },
        };
      });

      setSelectedElementUid(null);
      if (nextSelectedUid) {
        setSelectedFrameUid(nextSelectedUid);
      }
    },
    [selectedFrameUid, setDesign]
  );

  const handleStripeCheckout = async () => {
    setIsCheckingOut(true);
    trackStudioEvent('checkout_start', {
      category: 'Stripe',
      label: design.styleConfig.aspectRatio,
    });
    setCheckoutNotice(null);
    try {
      // Save current Artist Pad draft too if open so nothing is lost when returning from Stripe
      if (isArtistPadOpen && artistPadRef.current) {
        try {
          await handleArtistSaveDraftLocally();
        } catch {
          // Proceed to checkout even if draft save hits storage limits
        }
      }
      // Save checkout draft to sessionStorage ONLY right before redirecting to Stripe
      saveCheckoutDraft(design, customTemplates);
      const saved = await eviteService.save(design);
      const result = await startStripeCheckout(saved.id);
      if (result.mode === 'stripe' && result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
        return;
      }
      setCheckoutNotice(result.message ?? null);
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleToggleSandboxPayment = () => {
    setCheckoutNotice(null);
    setDownloadError(null);
    setDesign((prev) => ({ ...prev, isPaid: !prev.isPaid }), { record: false });
  };

  const handleDownloadArtworkPng = async () => {
    if (!artistPadRef.current || !canDownloadFiles(downloadAccess)) return;
    setIsDownloading(true);
    setDownloadError(null);
    try {
      const dataUrl = await artistPadRef.current.exportCompositePng(true);
      if (!dataUrl) throw new Error('Could not export artwork.');
      const ok = guardedDownloadUrl(
        dataUrl,
        `iqc-artist-artwork-${Date.now().toString(36)}.png`,
        downloadAccess
      );
      if (!ok) return;
      if (!isAdminSandboxActive) {
        resetStudioToDefault();
      }
    } catch {
      setDownloadError('Could not export the Artist Pad artwork. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadTransparentArtworkPng = async () => {
    if (!artistPadRef.current || !canDownloadFiles(downloadAccess)) return;
    setIsDownloading(true);
    setDownloadError(null);
    try {
      const dataUrl = await artistPadRef.current.exportCompositePng(false);
      if (!dataUrl) throw new Error('Could not export transparent artwork.');
      const ok = guardedDownloadUrl(
        dataUrl,
        `iqc-artist-transparent-${Date.now().toString(36)}.png`,
        downloadAccess
      );
      if (!ok) return;
      if (!isAdminSandboxActive) {
        resetStudioToDefault();
      }
    } catch {
      setDownloadError('Could not export the transparent Artist Pad PNG. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleArtistUpdateState = useCallback((patch: Partial<ArtistPadState>) => {
    setArtistPadState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleArtistMoveText = useCallback((id: string, x: number, y: number) => {
    setArtistPadState((prev) => ({
      ...prev,
      textItems: prev.textItems.map((t) => (t.id === id ? { ...t, x, y } : t)),
    }));
  }, []);

  const handleArtistUseAsBackground = useCallback(async () => {
    if (!artistPadRef.current) return;
    const dataUrl = await artistPadRef.current.exportCompositePng(true);
    if (!dataUrl) return;
    handleApplyGeneratedBackground(dataUrl, 'Artist Pad Background');
    setIsArtistPadOpen(false);
  }, [handleApplyGeneratedBackground]);

  const handleArtistSendAsPictureFrame = useCallback(async () => {
    if (!artistPadRef.current) return;
    const rawDataUrl = await artistPadRef.current.exportCompositePng(false);
    if (!rawDataUrl) return;
    let finalUrl = rawDataUrl;
    let silhouetteMaskUrl: string | undefined;
    try {
      const res = await fetch(rawDataUrl);
      const blob = await res.blob();
      const file = new File([blob], 'artist-frame.png', { type: 'image/png' });
      const processed = await processCustomFrameImage(file, true);
      finalUrl = processed.dataUrl;
      silhouetteMaskUrl = processed.silhouetteMaskDataUrl;
    } catch {
      // Keep raw transparent PNG
    }
    const name = `Artist Frame ${new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    void handleSaveLocalFrameToCategory(
      {
        name,
        imageUrl: finalUrl,
        silhouetteMaskUrl,
        defaultShape: 'circle',
        photoMaskScale: 82,
      },
      'Custom',
      null
    );
    handleAddPhotoFrame('custom', finalUrl, 'circle', silhouetteMaskUrl, 82);
    setActiveTab('colors');
    setIsArtistPadOpen(false);
  }, [handleAddPhotoFrame, handleSaveLocalFrameToCategory]);

  const handleArtistSaveAsTransparentElement = useCallback(
    async (kind: 'element' | 'sticker' = 'element') => {
      if (!artistPadRef.current) return;
      const rawDataUrl = await artistPadRef.current.exportCompositePng(false);
      if (!rawDataUrl) return;
      const name = `Artist ${kind === 'sticker' ? 'Sticker' : 'Element'} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      handleSaveBuyerCustomElement({
        name,
        elementUrl: rawDataUrl,
        mediaType: 'image',
        itemKind: kind,
        category: 'Custom',
        subcategory: null,
        defaultAnimation: 'none',
        isFeatured: false,
        fromSupabase: false,
      });
      handleAddElement('custom', {
        customUrl: rawDataUrl,
        customLabel: name,
        mediaType: 'image',
        defaultAnimation: 'none',
      });
      setIsArtistPadOpen(false);
    },
    [handleAddElement, handleSaveBuyerCustomElement]
  );

  const handleArtistSaveDraftLocally = useCallback(async () => {
    if (!artistPadRef.current) return;
    const payload = await artistPadRef.current.exportMultiLayerDraftPayload();
    if (!payload.previewDataUrl) return;
    const draft: SavedArtistDraft = {
      id: `draft-${Date.now().toString(36)}`,
      name: `Artwork ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      dataUrl: payload.previewDataUrl,
      savedAt: new Date().toISOString(),
      version: 2,
      canvasBg: payload.canvasBg,
      layers: payload.layers,
      activeLayerId: payload.activeLayerId,
      textItems: payload.textItems,
    };
    setSavedArtistDrafts((prev) => {
      const result = writeArtistDraftsToStorage([draft, ...prev]);
      setArtistDraftWarning(result.warning);
      return result.savedDrafts;
    });
  }, []);

  const handleArtistDuplicateDraft = useCallback((draft: SavedArtistDraft) => {
    const copy: SavedArtistDraft = {
      ...draft,
      id: `draft-${Date.now().toString(36)}`,
      name: `${draft.name} Copy`.slice(0, 36),
      savedAt: new Date().toISOString(),
    };
    setSavedArtistDrafts((prev) => {
      const result = writeArtistDraftsToStorage([copy, ...prev]);
      setArtistDraftWarning(result.warning);
      return result.savedDrafts;
    });
  }, []);

  const handleArtistDeleteDraft = useCallback((id: string) => {
    setSavedArtistDrafts((prev) => {
      const result = writeArtistDraftsToStorage(prev.filter((d) => d.id !== id));
      setArtistDraftWarning(result.warning);
      return result.savedDrafts;
    });
  }, []);

  const handleAdminPublishArtistArtwork = useCallback(
    async (target: 'template' | 'frame' | 'element' | 'sticker') => {
      if (!artistPadRef.current) return;
      const dataUrl = await artistPadRef.current.exportCompositePng(
        target === 'template'
      );
      if (!dataUrl) throw new Error('Could not capture artwork.');
      if (target === 'template') {
        const uploaded = await publishTemplateUrl({
          name: `Artist Pad Template ${new Date().toLocaleDateString()}`,
          category: 'Custom',
          imageUrl: dataUrl,
          defaultFontStyle: design.fontStyle,
          defaultTextColor: '#FFFDF8',
          defaultLayout: design.styleConfig.layoutPreset,
        });
        setRemoteTemplates((prev) => [uploaded, ...prev]);
      } else if (target === 'frame') {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const savedFrame = await saveAdminCustomFrame(
          blob,
          `Artist Pad Frame ${new Date().toLocaleDateString()}`,
          'png',
          'image/png',
          'circle',
          82,
          'Custom',
          null,
          false
        );
        setRemoteCustomFrames((prev) => [savedFrame, ...prev]);
      } else {
        const saved = await saveAdminCustomElement({
          name: `Artist Pad ${target === 'sticker' ? 'Sticker' : 'Element'} ${new Date().toLocaleDateString()}`,
          processedDataUrl: dataUrl,
          mediaType: 'image',
          itemKind: target,
          category: 'General / Accents',
          defaultAnimation: 'none',
        });
        setRemoteCustomElements((prev) => [saved, ...prev]);
      }
    },
    [design.fontStyle, design.styleConfig.layoutPreset]
  );

  const handleDownloadPng = async () => {
    if (!cardRef.current || !canDownloadFiles(downloadAccess)) return;
    setIsDownloading(true);
    setDownloadError(null);
    setSelectedElementUid(null);
    setSelectedFrameUid(null);
    setSelectedCustomTextId(null);

    try {
      const customBoxFonts = (design.styleConfig.customTextBoxes ?? []).map((b) =>
        loadFontOnDemand(getFontStyleOption(b.fontFamily))
      );
      await Promise.all([
        loadFontOnDemand(getFontStyleOption(design.fontStyle)),
        loadFontOnDemand(getFontStyleOption(design.styleConfig.bodyFontStyle)),
        ...customBoxFonts,
      ]);
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      // Let React clear any element selection ring before rasterizing
      await new Promise((resolve) => window.requestAnimationFrame(resolve));

      const targetPng = getAspectRatioConfig(design.styleConfig.aspectRatio).pngDimensions;
      const cardRect = cardRef.current.getBoundingClientRect();
      const computedPixelRatio = Math.max(
        2,
        Math.min(4.5, targetPng.width / Math.max(1, cardRect.width))
      );

      let dataUrl: string;
      const capturedCanvas = await toCanvas(cardRef.current, {
        pixelRatio: computedPixelRatio,
        cacheBust: true,
      });

      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = targetPng.width;
      exportCanvas.height = targetPng.height;
      const exportCtx = exportCanvas.getContext('2d');

      if (exportCtx) {
        exportCtx.drawImage(
          capturedCanvas,
          0,
          0,
          targetPng.width,
          targetPng.height
        );

        if (hasMotionEffect) {
          let tempSpriteBlob: string | undefined;
          try {
            let customSpriteImg: HTMLImageElement | null = null;
            if (
              design.styleConfig.motionEffect === 'custom-sprite' &&
              design.styleConfig.customParticle?.spriteUrl
            ) {
              const loaded = await loadCorsSafeSpriteImage(
                design.styleConfig.customParticle.spriteUrl
              );
              customSpriteImg = loaded.img;
              tempSpriteBlob = loaded.tempBlobUrl;
            }
            drawMotionOverlay(
              exportCtx,
              exportCanvas.width,
              exportCanvas.height,
              design.styleConfig.motionEffect,
              0.28,
              design.styleConfig.motionDensity ?? 'medium',
              design.styleConfig.customParticle ?? null,
              customSpriteImg,
              design.styleConfig.motionTuning ?? null
            );
          } finally {
            if (tempSpriteBlob) {
              URL.revokeObjectURL(tempSpriteBlob);
            }
          }
        }
        dataUrl = exportCanvas.toDataURL('image/png');
      } else {
        dataUrl = await toPng(cardRef.current, {
          pixelRatio: computedPixelRatio,
          cacheBust: true,
        });
      }

      const slug = (design.title || 'evite')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48);

      const ok = guardedDownloadUrl(
        dataUrl,
        `${slug || 'evite'}-high-res.png`,
        downloadAccess
      );
      if (!ok) return;
      trackStudioEvent('download_complete', {
        category: 'PNG',
        label: design.styleConfig.aspectRatio,
      });

      // Wipe checkout draft, clean URL, and reset studio back to DEFAULT_STUDIO_STATE (skipped in Admin Sandbox Mode)
      if (!isAdminSandboxActive) {
        resetStudioToDefault();
      }
    } catch {
      setDownloadError(
        'Could not export the image. Please verify the background image allows CORS and try again.'
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadAnimated = async () => {
    if (
      !cardRef.current ||
      !canDownloadFiles(downloadAccess) ||
      (!hasMotionEffect && !hasAnimatedBg && !hasAnimatedElements)
    ) {
      return;
    }
    setIsExportingVideo(true);
    setIsCapturingOverlay(hasAnimatedBg);
    setIsCapturingAnimatedElements(hasAnimatedElements);
    setVideoExportProgress(0);
    setDownloadError(null);
    setSelectedElementUid(null);
    setSelectedFrameUid(null);
    setSelectedCustomTextId(null);

    try {
      const customBoxFonts = (design.styleConfig.customTextBoxes ?? []).map((b) =>
        loadFontOnDemand(getFontStyleOption(b.fontFamily))
      );
      await Promise.all([
        loadFontOnDemand(getFontStyleOption(design.fontStyle)),
        loadFontOnDemand(getFontStyleOption(design.styleConfig.bodyFontStyle)),
        ...customBoxFonts,
      ]);
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      // Let React hide the live motion overlay / background / animated elements & selection ring before capturing
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
      await new Promise((resolve) => window.requestAnimationFrame(resolve));

      const result = await exportAnimatedInvite({
        cardElement: cardRef.current,
        canDownload: canDownloadFiles(downloadAccess),
        aspectRatio: design.styleConfig.aspectRatio,
        preset: design.styleConfig.motionEffect,
        density: design.styleConfig.motionDensity ?? 'medium',
        tuning: design.styleConfig.motionTuning ?? null,
        customParticle: design.styleConfig.customParticle ?? null,
        mediaType: activeBgMediaType,
        backgroundUrl: activeTemplate.imageUrl,
        bgZoom: design.styleConfig.bgZoom,
        bgPanX: design.styleConfig.bgPanX,
        bgPanY: design.styleConfig.bgPanY,
        animatedElements: animatedElementsList,
        onOverlayCaptured: () => {
          setIsCapturingOverlay(false);
          setIsCapturingAnimatedElements(false);
        },
        onProgress: setVideoExportProgress,
      });

      const slug = (design.title || 'evite')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48);

      const ok = guardedDownloadBlob(
        result.blob,
        `${slug || 'evite'}-animated.${result.extension}`,
        downloadAccess
      );
      if (!ok) return;
      trackStudioEvent('download_complete', {
        category: 'Animated Video',
        label: result.extension.toUpperCase(),
      });

      // Wipe checkout draft, clean URL, and reset studio back to DEFAULT_STUDIO_STATE (skipped in Admin Sandbox Mode)
      if (!isAdminSandboxActive) {
        resetStudioToDefault();
      }
    } catch (err) {
      setDownloadError(
        err instanceof Error
          ? err.message
          : 'Could not export the animated invite. Please try again.'
      );
    } finally {
      setIsCapturingOverlay(false);
      setIsCapturingAnimatedElements(false);
      setIsExportingVideo(false);
      setVideoExportProgress(0);
    }
  };

  const handleCloseAdmin = () => {
    setIsAdminOpen(false);
    // Sync any newly saved, deleted, or featured admin templates, custom frames & elements
    void fetchTemplatesWithFallback().then((list) => setRemoteTemplates(list));
    void listSavedSupabaseCustomFrames().then((frames) =>
      setRemoteCustomFrames(frames)
    );
    void listSavedSupabaseCustomElements().then((elements) =>
      setRemoteCustomElements(elements)
    );
    void listSavedSupabaseCustomParticles().then((particles) =>
      setRemoteCustomParticles(particles)
    );
    if (isAdminPath()) {
      window.history.replaceState({}, '', '/');
    }
  };

  const handleAdminTemplateUploaded = (newTemplate: EviteTemplate) => {
    setRemoteTemplates((prev) => [
      newTemplate,
      ...prev.filter((t) => t.id !== newTemplate.id),
    ]);
    // Apply newly published template immediately (using its exact metadata & pre-attached frame)
    const preAttached = buildTemplatePreAttachedFrames(newTemplate);
    setDesign((prev) => ({
      ...prev,
      templateId: newTemplate.id,
      fontStyle: newTemplate.headlineFont ?? newTemplate.defaultFontStyle ?? 'serif',
      textColor: newTemplate.headlineColor ?? newTemplate.defaultTextColor,
      styleConfig: {
        ...prev.styleConfig,
        bodyFontStyle: newTemplate.bodyFont ?? 'montserrat',
        headlineColor: newTemplate.headlineColor ?? newTemplate.defaultTextColor,
        bodyColor: newTemplate.bodyColor ?? newTemplate.defaultTextColor,
        accentColor: newTemplate.accentColor ?? newTemplate.defaultTextColor,
        frameColor: newTemplate.accentColor ?? newTemplate.defaultTextColor,
        textEffect: newTemplate.defaultEffect ?? 'none',
        layoutPreset: newTemplate.defaultLayout ?? 'classic',
        photoFrames: preAttached,
      },
    }));
    if (preAttached.length > 0) {
      setSelectedFrameUid(preAttached[0].uid);
    }
    // Refresh from Supabase public.templates to guarantee full list sync
    void fetchTemplatesWithFallback().then((list) => setRemoteTemplates(list));
  };

  const handleAdminTemplateUpdated = useCallback((updated: EviteTemplate) => {
    setRemoteTemplates((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t))
    );
    void fetchTemplatesWithFallback().then((list) => setRemoteTemplates(list));
  }, []);

  const handleAdminMoveTemplate = useCallback(
    async (
      template: EviteTemplate,
      nextCategory: StudioMainCategory,
      nextSubcategory: HolidaySubcategory | null
    ) => {
      const updated = await updateTemplateCategory(
        template.id,
        nextCategory,
        nextSubcategory
      );
      handleAdminTemplateUpdated(updated);
    },
    [handleAdminTemplateUpdated]
  );

  const handleAdminTemplateDeleted = (deletedId: string) => {
    setRemoteTemplates((prev) => {
      const remaining = prev.filter((t) => t.id !== deletedId);
      const nextList = remaining.length > 0 ? remaining : EVITE_TEMPLATES;
      setDesign((curr) => {
        if (curr.templateId !== deletedId) return curr;
        return {
          ...curr,
          templateId: '',
        };
      });
      return nextList;
    });
    void fetchTemplatesWithFallback().then((list) => setRemoteTemplates(list));
  };

  const handleAdminDeleteTemplate = useCallback(
    async (template: EviteTemplate) => {
      await deleteTemplate(template);
      handleAdminTemplateDeleted(template.id);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  if (view === 'landing') {
    return <LandingPage onEnterStudio={() => setView('studio')} />;
  }

  return (
    <div
      data-iqc-theme={theme}
      className="min-h-screen bg-[var(--iqc-bg)] text-[var(--iqc-text)] transition-[background-color,color] duration-200"
    >
      {/* Compact Branded Studio Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--iqc-divider)] bg-[var(--iqc-bg)]/95 backdrop-blur-sm">
        <div className="mx-auto flex min-h-[60px] max-w-[1380px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setView('landing')}
              aria-label="Return to IQC landing page"
              className="inline-flex min-h-[44px] items-center rounded-[10px] px-1 transition-opacity duration-150 hover:opacity-85"
            >
              <img
                src={theme === 'night' ? '/iqc-logo-gold.png' : '/iqc-logo-navy.png'}
                alt="IQC Digital E-Vite Studio"
                className="h-8 w-auto object-contain"
                draggable={false}
              />
            </button>
            <span className="hidden border-l border-[var(--iqc-divider)] pl-3 text-[13px] font-medium tracking-[0.04em] text-[var(--iqc-text-muted)] sm:inline">
              Digital E-Vite Studio
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Authenticated Admin Sandbox Mode Pill / Toggle (strictly hidden when logged out) */}
            {isAdminSignedIn && (
              <button
                type="button"
                role="switch"
                aria-checked={isAdminSandboxActive}
                onClick={() => setIsAdminSandboxEnabled((prev) => !prev)}
                title="Toggle Admin Sandbox Mode: removes watermarks, unlocks unlimited AI, and enables direct downloads without Stripe"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border px-3 text-[12.5px] font-semibold transition-colors duration-150"
                style={
                  isAdminSandboxActive
                    ? {
                        backgroundColor: 'var(--iqc-teal-bg)',
                        borderColor: 'var(--iqc-teal-border)',
                        color: 'var(--iqc-teal-text)',
                      }
                    : {
                        backgroundColor: 'var(--iqc-surface)',
                        borderColor: 'var(--iqc-border-strong)',
                        color: 'var(--iqc-text-muted)',
                      }
                }
              >
                <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                <span>Admin Sandbox Mode</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${
                    isAdminSandboxActive
                      ? 'bg-[var(--iqc-teal-text)] text-[#0A1320]'
                      : 'bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)]'
                  }`}
                >
                  {isAdminSandboxActive ? 'ON' : 'OFF'}
                </span>
              </button>
            )}

            {/* Written Status Indicator */}
            <div
              className="hidden items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[13px] font-medium md:inline-flex"
              style={
                isUnlockedForDownload
                  ? {
                      backgroundColor: 'var(--iqc-teal-bg)',
                      borderColor: 'var(--iqc-teal-border)',
                      color: 'var(--iqc-teal-text)',
                    }
                  : {
                      backgroundColor: 'var(--iqc-gold-bg)',
                      borderColor: 'var(--iqc-gold-border)',
                      color: 'var(--iqc-accent-text)',
                    }
              }
            >
              {isUnlockedForDownload ? (
                <>
                  <Unlock className="h-3.5 w-3.5" />
                  {isAdminSandboxActive && !design.isPaid
                    ? 'Admin Sandbox Unlocked'
                    : 'Unlocked for download'}
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  Watermarked preview
                </>
              )}
            </div>

            {/* Standalone AI Artist Pad Header Toggle + How to Use Info Tooltip */}
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                aria-pressed={isArtistPadOpen}
                onMouseEnter={preloadArtistPad}
                onFocus={preloadArtistPad}
                onClick={() => {
                  preloadArtistPad();
                  setIsArtistPadOpen((prev) => !prev);
                }}
                title={
                  isArtistPadOpen
                    ? 'Return to E-Vite Studio'
                    : 'Open standalone AI Artist Pad drawing & lettering studio'
                }
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-semibold transition-[background-color,border-color,color] duration-150 ${
                  isArtistPadOpen
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-[var(--iqc-shadow-cta)]'
                    : 'border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)] hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]'
                }`}
              >
                <Palette className="h-4 w-4 shrink-0" />
                <span>AI Artist Pad</span>
              </button>
              <InfoTooltip
                ariaLabel={STUDIO_HELP_GUIDES.artistPad.title}
                dataTestId="artist-pad-header-help"
                title={STUDIO_HELP_GUIDES.artistPad.title}
                description={STUDIO_HELP_GUIDES.artistPad.description}
                bullets={STUDIO_HELP_GUIDES.artistPad.bullets}
              />
            </div>

            {/* Manual Reset Studio Button */}
            <button
              type="button"
              onClick={resetStudioToDefault}
              aria-label="Reset studio to default settings"
              title="Reset all edits to default settings"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] px-3 text-[13px] font-medium text-[var(--iqc-text-muted)] transition-[border-color,color] duration-150 hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
            >
              <RotateCcw className="h-4 w-4 text-[var(--iqc-accent-text)]" />
              <span>Reset</span>
            </button>

            {/* Admin Template Uploader Button */}
            <button
              type="button"
              onMouseEnter={preloadAdminModal}
              onFocus={preloadAdminModal}
              onClick={() => {
                preloadAdminModal();
                setIsAdminOpen(true);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] px-3 text-[13px] font-medium text-[var(--iqc-text-muted)] transition-[border-color,color] duration-150 hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
            >
              <ShieldCheck className="h-4 w-4 text-[var(--iqc-accent-text)]" />
              <span className="hidden sm:inline">Admin</span>
            </button>

            {/* Night / Paper Workspace Preset Toggle */}
            <div
              role="radiogroup"
              aria-label="Workspace theme preset"
              className="inline-flex rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-0.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'night'}
                onClick={() => setTheme('night')}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium transition-[background-color,color] duration-150 ${
                  theme === 'night'
                    ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Night
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={theme === 'paper'}
                onClick={() => setTheme('paper')}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium transition-[background-color,color] duration-150 ${
                  theme === 'paper'
                    ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Paper
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main 5-Tab Studio Workspace */}
      <main className="mx-auto max-w-[1380px] px-4 py-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:py-5">
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Left Column: Standalone AI Artist Pad OR 6-Tab Studio Sidebar */}
          <div className="lg:col-span-6">
            {isArtistPadOpen ? (
              <ChunkErrorBoundary
                title="AI Artist Tools Couldn't Load"
                onReset={() => setIsArtistPadOpen(false)}
              >
                <Suspense fallback={<LazyLoadingFallback variant="panel" />}>
                  <LazyArtistPadPanel
                    standalone
                    isOpen={true}
                    onToggleOpen={() => setIsArtistPadOpen(false)}
                    aspectRatio={design.styleConfig.aspectRatio}
                    padState={artistPadState}
                    onUpdatePadState={handleArtistUpdateState}
                    canUndo={artistCanUndo}
                    canRedo={artistCanRedo}
                    onUndo={() => artistPadRef.current?.undo()}
                    onRedo={() => artistPadRef.current?.redo()}
                    onClearCanvas={() => artistPadRef.current?.clearCanvas()}
                    layerThumbnails={artistLayerThumbnails}
                    onClearLayerPixels={(layerId) =>
                      artistPadRef.current?.clearLayer(layerId)
                    }
                    onDuplicateLayerPixels={(sourceId, newId) =>
                      artistPadRef.current?.duplicateLayer(sourceId, newId)
                    }
                    onDeleteLayerPixels={(layerId) =>
                      artistPadRef.current?.deleteLayer(layerId)
                    }
                    onMergeLayerDownPixels={(topId, bottomId, topOpacity, topBlendMode) =>
                      artistPadRef.current?.mergeLayerDown(
                        topId,
                        bottomId,
                        topOpacity,
                        topBlendMode
                      )
                    }
                    onCommitLayerSnapshot={(nextLayers, nextActiveId) =>
                      artistPadRef.current?.commitLayerStateSnapshot(
                        nextLayers,
                        nextActiveId
                      )
                    }
                    onApplyColorAdjustment={(layerId, adj) =>
                      artistPadRef.current?.applyColorAdjustment(layerId, adj)
                    }
                    onTurnCurrentLayerIntoStamp={() =>
                      artistPadRef.current?.getActiveLayerStampDataUrl() ?? null
                    }
                    onGetDrawingLayerDataUrl={() =>
                      artistPadRef.current?.getDrawingLayerDataUrl() ?? ''
                    }
                    onDrawImageOntoLayer={async (dataUrl, clearFirst) => {
                      await artistPadRef.current?.drawImageOntoDrawingLayer(
                        dataUrl,
                        clearFirst
                      );
                    }}
                    onUseAsCardBackground={handleArtistUseAsBackground}
                    onSendAsPictureFrame={handleArtistSendAsPictureFrame}
                    onSaveAsTransparentElement={handleArtistSaveAsTransparentElement}
                    onDownloadHighResPng={handleDownloadArtworkPng}
                    onDownloadTransparentPng={handleDownloadTransparentArtworkPng}
                    downloadAccess={downloadAccess}
                    onRequestUnlockCheckout={() => void handleStripeCheckout()}
                    onSaveDraftLocally={handleArtistSaveDraftLocally}
                    draftWarning={artistDraftWarning}
                    savedDrafts={savedArtistDrafts}
                    onLoadDraft={(draft) => {
                      void artistPadRef.current?.restoreMultiLayerDraft(draft);
                    }}
                    onDuplicateDraft={handleArtistDuplicateDraft}
                    onDeleteDraft={handleArtistDeleteDraft}
                    isAdminSignedIn={isAdminSignedIn}
                    onAdminPublishArtwork={handleAdminPublishArtistArtwork}
                    recentColors={recentColors}
                    onRecordRecentColor={handleRecordRecentColor}
                    onRemoveRecentColor={handleRemoveRecentColor}
                    onClearRecentColors={handleClearRecentColors}
                  />
                </Suspense>
              </ChunkErrorBoundary>
            ) : (
              <StudioSidebar
                activeTab={activeTab}
                onChangeTab={setActiveTab}
                design={design}
                templates={allTemplates}
                selectedElementUid={selectedElementUid}
                selectedFrameUid={selectedFrameUid}
                savedCustomFrames={allSavedCustomFrames}
                savedCustomElements={allSavedCustomElements}
                savedCustomParticles={allSavedCustomParticles}
                isAdminSignedIn={isAdminSignedIn}
                isAdminSandboxActive={isAdminSandboxActive}
                downloadAccess={downloadAccess}
                onRequestUnlockCheckout={() => void handleStripeCheckout()}
                onPublishCustomAssetToTemplates={handlePublishCustomAssetToTemplates}
                recentColors={recentColors}
                onRecordRecentColor={handleRecordRecentColor}
                onRemoveRecentColor={handleRemoveRecentColor}
                onClearRecentColors={handleClearRecentColors}
                onUpdateField={handleUpdateField}
                onUpdateStyle={handleUpdateStyle}
                onUpdateTextOffset={handleUpdateTextOffset}
                activeUnlinkedRole={activeUnlinkedRole}
                onSelectUnlinkedRole={setActiveUnlinkedRole}
                onToggleTextUnlinked={handleToggleTextUnlinked}
                onUpdateUnlinkedTextElement={handleUpdateUnlinkedTextElement}
                activeTemplateCategory={activeTemplate.category}
                selectedCustomTextId={selectedCustomTextId}
                onSelectCustomText={setSelectedCustomTextId}
                onToggleHiddenField={handleToggleHiddenField}
                onApplyWording={handleApplyWording}
                onAddNoteBox={handleAddNoteBox}
                onApplyFontPairing={handleApplyFontPairing}
                onUpdateTextSuiteTarget={handleUpdateTextSuiteTarget}
                onResetTextSuiteTarget={handleResetTextSuiteTarget}
                onAddCustomTextBox={handleAddCustomTextBox}
                onUpdateCustomTextBox={handleUpdateCustomTextBox}
                onDuplicateCustomTextBox={handleDuplicateCustomTextBox}
                onDeleteCustomTextBox={handleDeleteCustomTextBox}
                onSyncAllTextColors={handleSyncAllTextColors}
                onApplyColorPreset={handleApplyColorPreset}
                onSelectTemplate={handleSelectTemplate}
                onUploadTemplate={handleUploadTemplate}
                onApplyGeneratedBackground={handleApplyGeneratedBackground}
                onRemoveCustomTemplate={handleRemoveCustomTemplate}
                onSaveLocalTemplateToCategory={handleSaveLocalTemplateToCategory}
                onMoveLocalTemplateCategory={handleMoveLocalTemplateCategory}
                onDeleteLocalTemplate={handleDeleteLocalTemplate}
                onAdminQuickPublishTemplate={handleAdminQuickPublishTemplate}
                onAdminMoveTemplate={handleAdminMoveTemplate}
                onAdminDeleteTemplate={handleAdminDeleteTemplate}
                onReset={handleReset}
                onAddElement={handleAddElement}
                onSaveBuyerCustomElement={handleSaveBuyerCustomElement}
                onMoveBuyerCustomElement={handleMoveBuyerCustomElement}
                onRemoveBuyerCustomElement={handleRemoveBuyerCustomElement}
                onAdminDeletePublishedElement={handleAdminDeletePublishedElement}
                onSelectCustomParticle={handleSelectCustomParticle}
                onUpdateCustomParticle={handleUpdateCustomParticle}
                onSaveBuyerCustomParticle={handleSaveBuyerCustomParticle}
                onSelectElement={setSelectedElementUid}
                onUpdateElement={handleUpdateElement}
                onMatchElementToTheme={handleMatchElementToTheme}
                onDeleteElement={handleDeleteElement}
                onSelectGalleryFrame={handleSelectGalleryFrame}
                onSaveLocalFrameToCategory={handleSaveLocalFrameToCategory}
                onMoveLocalFrameCategory={handleMoveLocalFrameCategory}
                onDeleteLocalFrame={handleDeleteLocalFrame}
                onAdminPublishFrame={handleAdminPublishFrame}
                onAdminMoveFrameCategory={handleAdminMoveFrameCategory}
                onAdminDeletePublishedFrame={handleAdminDeletePublishedFrame}
                onSelectPhotoFrame={setSelectedFrameUid}
                onUpdatePhotoFrame={handleUpdatePhotoFrame}
                onDeletePhotoFrame={handleDeletePhotoFrame}
              />
            )}
          </div>

          {/* Right Column: Studio Toolbar + Live Canvas + Checkout/Download */}
          <div className="lg:sticky lg:top-20 lg:col-span-6">
            <div className="iqc-stage-bg flex flex-col items-center rounded-[24px] border border-[var(--iqc-border)] px-4 py-4 sm:px-6 sm:py-5">
              {/* Studio Toolbar above Canvas: Undo / Redo + Mode / Ratio Indicator */}
              <div
                className={`mb-4 flex w-full items-center justify-between gap-2 ${
                  design.styleConfig.aspectRatio === '7:5'
                    ? 'max-w-[520px]'
                    : 'max-w-[420px]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={isArtistPadOpen ? () => artistPadRef.current?.undo() : undo}
                    disabled={isArtistPadOpen ? !artistCanUndo : !canUndo}
                    aria-label="Undo last change"
                    title="Undo (Ctrl+Z)"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] px-3 text-[13px] font-medium text-[var(--iqc-text)] transition-[border-color,opacity] duration-150 hover:border-[var(--iqc-accent)] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Undo2 className="h-4 w-4" />
                    Undo
                  </button>
                  <button
                    type="button"
                    onClick={isArtistPadOpen ? () => artistPadRef.current?.redo() : redo}
                    disabled={isArtistPadOpen ? !artistCanRedo : !canRedo}
                    aria-label="Redo last change"
                    title="Redo (Ctrl+Y)"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] px-3 text-[13px] font-medium text-[var(--iqc-text)] transition-[border-color,opacity] duration-150 hover:border-[var(--iqc-accent)] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Redo2 className="h-4 w-4" />
                    Redo
                  </button>
                </div>

                {isArtistPadOpen ? (
                  <button
                    type="button"
                    onClick={() => setIsArtistPadOpen(false)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-accent-text)] transition-colors hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]"
                  >
                    Exit Artist Pad
                  </button>
                ) : (
                  <span className="rounded-[10px] border border-[var(--iqc-divider)] bg-[var(--iqc-surface)]/80 px-3 py-2 text-[12px] font-medium text-[var(--iqc-text-muted)]">
                    {getAspectRatioConfig(design.styleConfig.aspectRatio).label}
                  </span>
                )}
              </div>

              {/* Live Canvas: Interactive AI Artist Pad OR E-Vite Preview Card */}
              {isArtistPadOpen ? (
                <ChunkErrorBoundary
                  title="Artist Canvas Couldn't Load"
                  onReset={() => setIsArtistPadOpen(false)}
                >
                  <Suspense fallback={<LazyLoadingFallback variant="canvas" />}>
                    <LazyArtistPadCanvas
                      ref={artistPadRef}
                      aspectRatio={design.styleConfig.aspectRatio}
                      padState={artistPadState}
                      isPaid={isUnlockedForDownload}
                      onPickColor={(hex) => {
                        handleArtistUpdateState({ color: hex });
                        handleRecordRecentColor(hex);
                      }}
                      onSelectText={(id) => handleArtistUpdateState({ selectedTextId: id })}
                      onMoveText={handleArtistMoveText}
                      onHistoryChange={(u, r) => {
                        setArtistCanUndo(u);
                        setArtistCanRedo(r);
                      }}
                      onRestoreLayerState={(restoredLayers, restoredActiveId, extra) => {
                        handleArtistUpdateState({
                          layers: restoredLayers,
                          activeLayerId: restoredActiveId,
                          ...(extra?.canvasBg ? { canvasBg: extra.canvasBg } : {}),
                          ...(extra?.textItems ? { textItems: extra.textItems } : {}),
                        });
                      }}
                      onLayerThumbnailsChange={setArtistLayerThumbnails}
                    />
                  </Suspense>
                </ChunkErrorBoundary>
              ) : (
                <EvitePreviewCard
                  ref={cardRef}
                  design={design}
                  template={activeTemplate}
                  selectedElementUid={selectedElementUid}
                  selectedFrameUid={selectedFrameUid}
                  isUnlocked={isUnlockedForDownload}
                  isExporting={isDownloading || isExportingVideo}
                  hideBackgroundForOverlayCapture={isCapturingOverlay}
                  hideAnimatedElementsForVideoCapture={isCapturingAnimatedElements}
                  motionReplayKey={motionReplayKey}
                  onSelectElement={handleSelectElementFromCanvas}
                  onMoveElement={handleMoveElement}
                  onSelectPhotoFrame={handleSelectPhotoFrameFromCanvas}
                  onMovePhotoFrame={handleMovePhotoFrame}
                  onUpdatePhotoFrame={handleUpdatePhotoFrame}
                  onUploadPhotoIntoFrame={handleUploadPhotoIntoFrame}
                  onUpdateTextOffset={handleUpdateTextOffset}
                  activeUnlinkedRole={activeUnlinkedRole}
                  onSelectUnlinkedRole={handleSelectUnlinkedRoleFromCanvas}
                  onUpdateUnlinkedTextElement={handleUpdateUnlinkedTextElement}
                  selectedCustomTextId={selectedCustomTextId}
                  onSelectCustomText={(id) => {
                    setSelectedCustomTextId(id);
                    if (id) {
                      setSelectedElementUid(null);
                      setSelectedFrameUid(null);
                    }
                  }}
                  onUpdateCustomTextBox={handleUpdateCustomTextBox}
                  onDuplicateCustomTextBox={handleDuplicateCustomTextBox}
                  onDeleteCustomTextBox={handleDeleteCustomTextBox}
                  onUpdateField={handleUpdateField}
                />
              )}

              {/* Replay Animation Bar below Live Canvas (shown when a Motion Effect or Animated Video/GIF Background is active) */}
              {!isArtistPadOpen && (hasMotionEffect || hasAnimatedBg) && (
                <div
                  className={`mt-3.5 flex w-full items-center justify-between gap-2 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)]/85 px-3 py-1.5 ${
                    design.styleConfig.aspectRatio === '7:5' ? 'max-w-[520px]' : 'max-w-[376px]'
                  }`}
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-[12px] font-medium text-[var(--iqc-text-muted)]">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--iqc-accent-text)]" />
                    <span className="truncate">
                      {hasMotionEffect
                        ? `4s Loop • ${activeMotionOption.shortLabel}`
                        : activeBgMediaType === 'video'
                        ? 'Looping Video'
                        : 'Animated GIF'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setMotionReplayKey((k) => k + 1)}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-text)] transition-[border-color,background-color,color] duration-150 hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Replay Animation
                  </button>
                </div>
              )}

              {/* Checkout, Verification Loader, or Download Action Area */}
              <div className="mt-5 flex w-full max-w-[376px] flex-col gap-2.5">
                {isVerifyingPayment ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-[12px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-4 py-3.5 text-[14px] font-medium text-[var(--iqc-text)]"
                  >
                    <Loader2 className="h-4.5 w-4.5 animate-spin text-[var(--iqc-accent-text)]" />
                    Verifying payment...
                  </div>
                ) : !isUnlockedForDownload ? (
                  <>
                    <button
                      type="button"
                      onClick={handleStripeCheckout}
                      disabled={isCheckingOut}
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-4 py-3 text-[15px] font-semibold text-[var(--iqc-on-accent)] shadow-[var(--iqc-shadow-cta)] transition-[background-color,transform] duration-200 hover:bg-[var(--iqc-accent-hover)] active:scale-[0.99] disabled:opacity-70"
                    >
                      {isCheckingOut ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                      <span className="tabular-nums">
                        Unlock &amp; Download E-Vite ({EVITE_PRICE_DISPLAY})
                      </span>
                    </button>

                    <p className="text-center text-[13px] text-[var(--iqc-text-muted)]">
                      {hasAnimatedBg
                        ? 'Secured by Stripe Checkout. Removes watermark and unlocks HD animated video export.'
                        : hasMotionEffect || hasAnimatedElements
                          ? 'Secured by Stripe Checkout. Removes watermark and unlocks 3x PNG & animated video export.'
                          : 'Secured by Stripe Checkout. Removes watermark and unlocks 3x PNG export.'}
                    </p>

                    {checkoutNotice && (
                      <div
                        role="status"
                        className="rounded-[12px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3.5 py-2.5 text-[13px] leading-relaxed text-[var(--iqc-text)]"
                      >
                        {checkoutNotice}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {isArtistPadOpen ? (
                      <>
                        <button
                          type="button"
                          onClick={handleDownloadArtworkPng}
                          disabled={isDownloading}
                          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-4 py-3 text-[15px] font-semibold text-[var(--iqc-on-accent)] shadow-[var(--iqc-shadow-cta)] transition-[background-color,transform] duration-200 hover:bg-[var(--iqc-accent-hover)] active:scale-[0.99] disabled:opacity-70"
                        >
                          {isDownloading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                          {isDownloading
                            ? 'Exporting Artwork...'
                            : 'Download Artwork (High-Res PNG)'}
                        </button>

                        <button
                          type="button"
                          onClick={handleDownloadTransparentArtworkPng}
                          disabled={isDownloading}
                          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] border border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] px-4 py-3 text-[14px] font-semibold text-[var(--iqc-text)] transition-[background-color,color,transform] duration-200 hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)] active:scale-[0.99] disabled:opacity-70"
                        >
                          {isDownloading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                          Download Transparent PNG
                        </button>
                      </>
                    ) : hasAnimatedBg ? (
                      <>
                        <button
                          type="button"
                          onClick={handleDownloadAnimated}
                          disabled={isDownloading || isExportingVideo}
                          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-4 py-3 text-[15px] font-semibold text-[var(--iqc-on-accent)] shadow-[var(--iqc-shadow-cta)] transition-[background-color,transform] duration-200 hover:bg-[var(--iqc-accent-hover)] active:scale-[0.99] disabled:opacity-70"
                        >
                          {isExportingVideo ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Film className="h-4 w-4" />
                          )}
                          <span className="tabular-nums">
                            {isExportingVideo
                              ? `Rendering Animated Invite... ${videoExportProgress}%`
                              : `Download Animated Invite (.${preferredVideoFormat?.extension ?? 'mp4'})`}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={handleDownloadPng}
                          disabled={isDownloading || isExportingVideo}
                          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] border border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] px-4 py-3 text-[14px] font-semibold text-[var(--iqc-text)] transition-[background-color,color,transform] duration-200 hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)] active:scale-[0.99] disabled:opacity-70"
                        >
                          {isDownloading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                          {isDownloading ? 'Exporting 3x PNG...' : 'Download High-Res PNG'}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={handleDownloadPng}
                          disabled={isDownloading || isExportingVideo}
                          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-4 py-3 text-[15px] font-semibold text-[var(--iqc-on-accent)] shadow-[var(--iqc-shadow-cta)] transition-[background-color,transform] duration-200 hover:bg-[var(--iqc-accent-hover)] active:scale-[0.99] disabled:opacity-70"
                        >
                          {isDownloading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                          {isDownloading ? 'Exporting 3x PNG...' : 'Download High-Res PNG'}
                        </button>

                        {(hasMotionEffect || hasAnimatedElements) && (
                          <button
                            type="button"
                            onClick={handleDownloadAnimated}
                            disabled={isDownloading || isExportingVideo}
                            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] border border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] px-4 py-3 text-[14px] font-semibold text-[var(--iqc-text)] transition-[background-color,color,transform] duration-200 hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)] active:scale-[0.99] disabled:opacity-70"
                          >
                            {isExportingVideo ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Film className="h-4 w-4" />
                            )}
                            <span className="tabular-nums">
                              {isExportingVideo
                                ? `Rendering Animated Invite... ${videoExportProgress}%`
                                : `Download Animated Invite (.${preferredVideoFormat?.extension ?? 'mp4'})`}
                            </span>
                          </button>
                        )}
                      </>
                    )}

                    {isExportingVideo && (
                      <div
                        role="progressbar"
                        aria-label="Rendering animated invite"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={videoExportProgress}
                        className="space-y-1.5 rounded-[12px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3.5 py-2.5"
                      >
                        <div className="flex items-center justify-between text-[12px] font-medium text-[var(--iqc-text)]">
                          <span>Rendering Animated Invite...</span>
                          <span className="tabular-nums text-[var(--iqc-accent-text)]">
                            {videoExportProgress}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--iqc-input-bg)]">
                          <div
                            className="h-full rounded-full bg-[var(--iqc-accent)] transition-[width] duration-150 ease-out"
                            style={{ width: `${Math.max(4, videoExportProgress)}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {downloadError && (
                      <div
                        role="alert"
                        className="rounded-[12px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3.5 py-2.5 text-center text-[13px] text-[var(--iqc-oxblood-text)]"
                      >
                        {downloadError}
                      </div>
                    )}
                  </>
                )}

                {/* Temporary Local Sandbox Payment Toggle (localhost only) */}
                {isLocalhost && (
                  <div className="border-t border-[var(--iqc-divider)] pt-2.5">
                    <button
                      type="button"
                      onClick={handleToggleSandboxPayment}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-dashed border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)]/80 px-3.5 py-2 text-[13px] font-medium text-[var(--iqc-text-muted)] transition-[background-color,border-color,color] duration-200 hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
                    >
                      <FlaskConical className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                      {design.isPaid
                        ? 'Sandbox Test: Reset to Locked Preview'
                        : 'Sandbox Test: Simulate Payment'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Admin Template Uploader Modal (lazy-loaded only when opened via /admin or header Admin button) */}
      {isAdminOpen && (
        <ChunkErrorBoundary
          variant="modal"
          title="Admin Studio Couldn't Load"
          onReset={handleCloseAdmin}
        >
          <Suspense fallback={<LazyLoadingFallback variant="modal" />}>
            <LazyAdminUploaderModal
              isOpen={isAdminOpen}
              onClose={handleCloseAdmin}
              onTemplateUploaded={handleAdminTemplateUploaded}
              onTemplateUpdated={handleAdminTemplateUpdated}
              onTemplateDeleted={handleAdminTemplateDeleted}
              isAdminSandboxEnabled={isAdminSandboxEnabled}
              onToggleAdminSandbox={() => setIsAdminSandboxEnabled((prev) => !prev)}
              theme={theme}
              onToggleTheme={() =>
                setTheme((prev) => (prev === 'night' ? 'paper' : 'night'))
              }
            />
          </Suspense>
        </ChunkErrorBoundary>
      )}
    </div>
  );
}
