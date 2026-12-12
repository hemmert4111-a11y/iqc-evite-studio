import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Film,
  FolderInput,
  Frame,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { TouchSlider } from './TouchSlider';
import { FONT_STYLE_OPTIONS } from '../data/templates';
import {
  ELEMENT_ADMIN_CATEGORIES,
  MAJOR_HOLIDAY_SUBCATEGORIES,
  MINOR_HOLIDAY_SUBCATEGORIES,
  STUDIO_MAIN_CATEGORIES,
} from '../data/categories';
import {
  detectElementMediaType,
  ELEMENT_ANIMATION_OPTIONS,
  getElementAnimationLabel,
} from '../utils/elementAnimationEngine';
import {
  CUSTOM_PARTICLE_MOTION_OPTIONS,
  getCustomParticleMotionLabel,
} from '../utils/motionEngine';
import {
  CLASSIC_PICTURE_FRAMES,
  CUSTOM_FRAME_SHAPES,
  EVENT_PICTURE_FRAMES,
  getCustomFrameBorderRadius,
  getPictureFrameDef,
} from '../data/pictureFrames';
import {
  deleteAdminCustomElement,
  deleteAdminCustomFrame,
  deleteAdminCustomParticleOverlay,
  deleteAdminTemplate,
  fetchPublishedTemplates,
  listSavedSupabaseCustomElements,
  listSavedSupabaseCustomFrames,
  listSavedSupabaseCustomParticles,
  publishTemplateUrl,
  saveAdminCustomElement,
  saveAdminCustomFrame,
  saveAdminCustomParticleOverlay,
  toggleCustomElementFeatured,
  toggleCustomFrameFeatured,
  toggleCustomParticleFeatured,
  toggleTemplateFeatured,
  updateTemplateCategory,
  uploadAdminTemplate,
} from '../services/templateService';
import type {
  AspectRatioMode,
  CustomFramePhotoShape,
  CustomItemKind,
  CustomParticleMotionPattern,
  ElementAnimationPreset,
  ElementMainCategory,
  EviteTemplate,
  FontStyle,
  FramePosition,
  HolidaySubcategory,
  PictureFramePresetId,
  SavedCustomElement,
  SavedCustomFrame,
  SavedCustomParticleOverlay,
  StudioMainCategory,
  TextLayoutPreset,
} from '../types/evite';
import { AiBackgroundGenerator } from './AiBackgroundGenerator';
import {
  TemplateCategoryMoveModal,
  TemplateDeleteConfirmModal,
} from './admin/TemplateManageModals';
import {
  detectMediaTypeFromFile,
  detectMediaTypeFromUrl,
} from '../utils/mediaUtils';
import {
  isSvgFrameFile,
  processCustomFrameImage,
  type ProcessedFrameImage,
} from '../utils/frameTransparency';

interface AdminUploaderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTemplateUploaded: (template: EviteTemplate) => void;
  onTemplateUpdated?: (template: EviteTemplate) => void;
  onTemplateDeleted?: (templateId: string) => void;
}

export function AdminUploaderModal({
  isOpen,
  onClose,
  onTemplateUploaded,
  onTemplateUpdated,
  onTemplateDeleted,
}: AdminUploaderModalProps) {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Upload / AI Studio mode
  const [adminMode, setAdminMode] = useState<'upload' | 'ai'>('upload');
  const [aiAspectRatio, setAiAspectRatio] = useState<AspectRatioMode>('5:7');
  const [aiGeneratedUrl, setAiGeneratedUrl] = useState<string | null>(null);

  // Upload form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<StudioMainCategory>('Holidays');
  const [subcategory, setSubcategory] = useState<HolidaySubcategory | ''>('Christmas');
  const [isFeatured, setIsFeatured] = useState(false);
  const [defaultFontStyle, setDefaultFontStyle] = useState<FontStyle>('serif');
  const [defaultTextColor, setDefaultTextColor] = useState('#1B3B2B');
  const [defaultLayout, setDefaultLayout] = useState<TextLayoutPreset>('classic');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const bgFileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);

  // Pre-Attached Picture Frame state (optional)
  const [frameChoice, setFrameChoice] = useState<'none' | PictureFramePresetId>('none');
  const [frameShape, setFrameShape] = useState<CustomFramePhotoShape>('circle');
  const [frameMaskScale, setFrameMaskScale] = useState<number>(82);
  const [framePosition, setFramePosition] = useState<FramePosition>({
    x: 50,
    y: 36,
    width: 48,
    height: 42,
  });
  const [rawCustomFrameFile, setRawCustomFrameFile] = useState<File | null>(null);
  const [customFrameName, setCustomFrameName] = useState<string>('');
  const [customFrameCategory, setCustomFrameCategory] =
    useState<StudioMainCategory>('Holidays');
  const [customFrameSubcategory, setCustomFrameSubcategory] = useState<
    HolidaySubcategory | ''
  >('Christmas');
  const [customFrameFeatured, setCustomFrameFeatured] = useState(false);
  const [autoRemoveWhiteBg, setAutoRemoveWhiteBg] = useState<boolean>(true);
  const [processedCustomFrame, setProcessedCustomFrame] =
    useState<ProcessedFrameImage | null>(null);
  const [processingFrame, setProcessingFrame] = useState(false);
  const [savedAdminFrames, setSavedAdminFrames] = useState<SavedCustomFrame[]>([]);
  const [selectedSavedFrameUrl, setSelectedSavedFrameUrl] = useState<string | null>(null);
  const [savingReusableFrame, setSavingReusableFrame] = useState(false);
  const [featuringId, setFeaturingId] = useState<string | null>(null);

  // Custom Elements & Stickers publisher state (/admin -> public.custom_elements)
  const [savedAdminElements, setSavedAdminElements] = useState<SavedCustomElement[]>([]);
  const [loadingElements, setLoadingElements] = useState(false);
  const [elementFile, setElementFile] = useState<File | null>(null);
  const [elementName, setElementName] = useState('');
  const [elementItemKind, setElementItemKind] = useState<CustomItemKind>('element');
  const [elementCategory, setElementCategory] =
    useState<Exclude<ElementMainCategory, 'Custom'>>('Holidays');
  const [elementSubcategory, setElementSubcategory] = useState<
    HolidaySubcategory | ''
  >('Christmas');
  const [elementDefaultAnim, setElementDefaultAnim] =
    useState<ElementAnimationPreset>('none');
  const [elementFeatured, setElementFeatured] = useState(false);
  const [elementAutoRemoveBg, setElementAutoRemoveBg] = useState(true);
  const [elementPreviewUrl, setElementPreviewUrl] = useState<string | null>(null);
  const [uploadingElement, setUploadingElement] = useState(false);
  const [elementError, setElementError] = useState<string | null>(null);
  const [elementSuccess, setElementSuccess] = useState<string | null>(null);
  const [deletingElementId, setDeletingElementId] = useState<string | null>(null);
  const [featuringElementId, setFeaturingElementId] = useState<string | null>(null);
  const elementFileInputRef = useRef<HTMLInputElement>(null);

  // Custom Particle Overlay publisher state (/admin -> public.custom_particle_overlays)
  const [savedAdminParticles, setSavedAdminParticles] = useState<
    SavedCustomParticleOverlay[]
  >([]);
  const [loadingParticles, setLoadingParticles] = useState(false);
  const [particleFile, setParticleFile] = useState<File | null>(null);
  const [particlePreviewUrl, setParticlePreviewUrl] = useState<string | null>(null);
  const [particleName, setParticleName] = useState('');
  const [particleMotion, setParticleMotion] =
    useState<CustomParticleMotionPattern>('gentle-fall');
  const [particleSparkles, setParticleSparkles] = useState(true);
  const [particleSize, setParticleSize] = useState(26);
  const [particleDensity, setParticleDensity] = useState(28);
  const [particleSpeed, setParticleSpeed] = useState(1);
  const [particleCategory, setParticleCategory] =
    useState<Exclude<ElementMainCategory, 'Custom'>>('Holidays');
  const [particleSubcategory, setParticleSubcategory] = useState<
    HolidaySubcategory | ''
  >('Christmas');
  const [particleFeatured, setParticleFeatured] = useState(false);
  const [particleAutoRemoveBg, setParticleAutoRemoveBg] = useState(true);
  const [uploadingParticle, setUploadingParticle] = useState(false);
  const [particleError, setParticleError] = useState<string | null>(null);
  const [particleSuccess, setParticleSuccess] = useState<string | null>(null);
  const [deletingParticleId, setDeletingParticleId] = useState<string | null>(null);
  const [featuringParticleId, setFeaturingParticleId] = useState<string | null>(null);
  const particleFileInputRef = useRef<HTMLInputElement>(null);

  const loadSavedFramesList = useCallback(async () => {
    const frames = await listSavedSupabaseCustomFrames();
    setSavedAdminFrames(frames);
  }, []);

  const loadSavedElementsList = useCallback(async () => {
    setLoadingElements(true);
    try {
      const list = await listSavedSupabaseCustomElements();
      setSavedAdminElements(list);
    } finally {
      setLoadingElements(false);
    }
  }, []);

  const loadSavedParticlesList = useCallback(async () => {
    setLoadingParticles(true);
    try {
      const list = await listSavedSupabaseCustomParticles();
      setSavedAdminParticles(list);
    } finally {
      setLoadingParticles(false);
    }
  }, []);

  const previewStageRef = useRef<HTMLDivElement>(null);
  const frameDragRef = useRef<{
    stageRect: DOMRect;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const frameResizeRef = useRef<{
    stageRect: DOMRect;
    startClientX: number;
    startClientY: number;
    startWidth: number;
    startHeight: number;
  } | null>(null);

  // Re-process custom frame overlay & auto-save into public.custom_frames when a new file is uploaded
  useEffect(() => {
    if (!rawCustomFrameFile) {
      setProcessedCustomFrame(null);
      return;
    }
    let cancelled = false;
    setProcessingFrame(true);
    void processCustomFrameImage(rawCustomFrameFile, autoRemoveWhiteBg)
      .then(async (res) => {
        if (cancelled) return;
        setProcessedCustomFrame(res);
        const nextShape = res.detectedShape ?? 'circle';
        setFrameShape(nextShape);

        // Auto-save processed transparent frame into Supabase Storage + public.custom_frames
        const defaultName =
          rawCustomFrameFile.name
            .replace(/\.[^.]+$/, '')
            .replace(/[-_]+/g, ' ')
            .replace(/\b\w/g, (ch) => ch.toUpperCase())
            .trim() || 'Custom Frame';
        const resolvedName = customFrameName.trim() || defaultName;
        setCustomFrameName(resolvedName);
        setSavingReusableFrame(true);
        try {
          const saved = await saveAdminCustomFrame(
            res.blob,
            resolvedName,
            res.fileExtension,
            res.contentType,
            nextShape,
            frameMaskScale,
            customFrameCategory,
            customFrameCategory === 'Holidays' && customFrameSubcategory
              ? customFrameSubcategory
              : null,
            customFrameFeatured
          );
          if (!cancelled) {
            setSavedAdminFrames((prev) => [
              saved,
              ...prev.filter((item) => item.id !== saved.id),
            ]);
            setSelectedSavedFrameUrl(saved.imageUrl);
            setUploadSuccess(`Saved "${saved.name}" to Admin Saved Custom Frames.`);
          }
        } catch (err) {
          if (!cancelled) {
            setUploadError(
              err instanceof Error
                ? err.message
                : 'Could not auto-save frame to library.'
            );
          }
        } finally {
          if (!cancelled) setSavingReusableFrame(false);
        }
      })
      .catch(() => {
        if (!cancelled) setProcessedCustomFrame(null);
      })
      .finally(() => {
        if (!cancelled) setProcessingFrame(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawCustomFrameFile, autoRemoveWhiteBg]);

  // Published templates management state (authenticated /admin only)
  const [publishedTemplates, setPublishedTemplates] = useState<EviteTemplate[]>([]);
  const [publishedSearch, setPublishedSearch] = useState('');
  const [publishedCategoryFilter, setPublishedCategoryFilter] = useState<'All' | StudioMainCategory>('All');
  const [movingTemplate, setMovingTemplate] = useState<EviteTemplate | null>(null);
  const [deletingTemplate, setDeletingTemplate] = useState<EviteTemplate | null>(null);
  const [loadingPublished, setLoadingPublished] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [manageError, setManageError] = useState<string | null>(null);
  const [deleteToast, setDeleteToast] = useState<string | null>(null);

  const loadPublishedList = useCallback(async () => {
    setLoadingPublished(true);
    setManageError(null);
    try {
      const list = await fetchPublishedTemplates();
      setPublishedTemplates(list);
    } catch (err) {
      setManageError(
        err instanceof Error ? err.message : 'Failed to load published templates.'
      );
    } finally {
      setLoadingPublished(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !user) return;
    void loadPublishedList();
    void loadSavedFramesList();
    void loadSavedElementsList();
    void loadSavedParticlesList();
  }, [
    isOpen,
    user,
    loadPublishedList,
    loadSavedFramesList,
    loadSavedElementsList,
    loadSavedParticlesList,
  ]);

  useEffect(() => {
    if (!particleFile) {
      setParticlePreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(particleFile);
    setParticlePreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [particleFile]);

  const handleUploadAdminParticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!particleFile) {
      setParticleError('Please choose a particle sprite image (.png, .svg, .webp) to upload.');
      return;
    }
    setUploadingParticle(true);
    setParticleError(null);
    setParticleSuccess(null);
    try {
      const isSvg =
        particleFile.type === 'image/svg+xml' ||
        particleFile.name.toLowerCase().endsWith('.svg');
      let processedDataUrl: string | undefined;
      if (!isSvg && particleAutoRemoveBg) {
        const processed = await processCustomFrameImage(particleFile, true);
        processedDataUrl = processed.dataUrl;
      }
      const saved = await saveAdminCustomParticleOverlay({
        name:
          particleName.trim() ||
          particleFile.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
          'Custom Particles',
        file: particleFile,
        processedDataUrl,
        motionPattern: particleMotion,
        includeSparkles: particleSparkles,
        particleSize,
        particleDensity,
        particleSpeed,
        category: particleCategory,
        subcategory:
          particleCategory === 'Holidays' && particleSubcategory
            ? particleSubcategory
            : null,
        isFeatured: particleFeatured,
      });
      await loadSavedParticlesList();
      setParticleSuccess(
        `Published particle overlay "${saved.name}" to ${
          saved.subcategory ? `${saved.category} • ${saved.subcategory}` : saved.category
        }!`
      );
      setParticleFile(null);
      setParticleName('');
      setParticleFeatured(false);
      if (particleFileInputRef.current) {
        particleFileInputRef.current.value = '';
      }
    } catch (err) {
      setParticleError(
        err instanceof Error ? err.message : 'Failed to publish particle overlay.'
      );
    } finally {
      setUploadingParticle(false);
    }
  };

  const handleDeleteAdminParticle = async (ov: SavedCustomParticleOverlay) => {
    if (!window.confirm(`Permanently delete particle overlay "${ov.name}"?`)) return;
    setDeletingParticleId(ov.id);
    setParticleError(null);
    try {
      await deleteAdminCustomParticleOverlay(ov);
      setSavedAdminParticles((prev) => prev.filter((item) => item.id !== ov.id));
      setDeleteToast(`Deleted particle overlay "${ov.name}".`);
    } catch (err) {
      setParticleError(
        err instanceof Error ? err.message : 'Failed to delete particle overlay.'
      );
    } finally {
      setDeletingParticleId(null);
    }
  };

  // Manage object URL preview for selected custom element file
  useEffect(() => {
    if (!elementFile) {
      setElementPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(elementFile);
    setElementPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [elementFile]);

  const handleUploadAdminElement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!elementFile) {
      setElementError('Please choose an element or sticker file to upload.');
      return;
    }
    setUploadingElement(true);
    setElementError(null);
    setElementSuccess(null);
    try {
      const mediaType = detectElementMediaType(elementFile);
      let processedDataUrl: string | undefined;
      if (mediaType === 'image' && elementAutoRemoveBg) {
        const processed = await processCustomFrameImage(elementFile, true);
        processedDataUrl = processed.dataUrl;
      }
      const saved = await saveAdminCustomElement({
        name:
          elementName.trim() ||
          elementFile.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
          (elementItemKind === 'sticker' ? 'Custom Sticker' : 'Custom Element'),
        file: elementFile,
        processedDataUrl,
        mediaType,
        itemKind: elementItemKind,
        category: elementCategory,
        subcategory:
          elementCategory === 'Holidays' && elementSubcategory
            ? elementSubcategory
            : null,
        defaultAnimation: elementDefaultAnim,
        isFeatured: elementFeatured,
      });
      await loadSavedElementsList();
      setElementSuccess(
        `Published "${saved.name}" to ${
          saved.subcategory ? `${saved.category} • ${saved.subcategory}` : saved.category
        }!`
      );
      setElementFile(null);
      setElementName('');
      setElementFeatured(false);
      if (elementFileInputRef.current) {
        elementFileInputRef.current.value = '';
      }
    } catch (err) {
      setElementError(
        err instanceof Error ? err.message : 'Failed to upload custom element.'
      );
    } finally {
      setUploadingElement(false);
    }
  };

  const handleDeleteAdminElement = async (el: SavedCustomElement) => {
    if (!window.confirm(`Permanently delete element "${el.name}"?`)) return;
    setDeletingElementId(el.id);
    setElementError(null);
    try {
      await deleteAdminCustomElement(el);
      setSavedAdminElements((prev) => prev.filter((item) => item.id !== el.id));
      setDeleteToast(`Deleted element "${el.name}".`);
    } catch (err) {
      setElementError(
        err instanceof Error ? err.message : 'Failed to delete element.'
      );
    } finally {
      setDeletingElementId(null);
    }
  };

  useEffect(() => {
    if (!deleteToast) return;
    const timer = window.setTimeout(() => setDeleteToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [deleteToast]);

  useEffect(() => {
    if (!isOpen || !supabase) {
      setCheckingAuth(false);
      return;
    }

    let mounted = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setUser(data.session?.user ?? null);
        setCheckingAuth(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setUser(session?.user ?? null);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!isOpen) return null;

  const handleClearBackgroundArtwork = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setFile(null);
    setPreviewUrl(null);
    setAiGeneratedUrl(null);
    if (bgFileInputRef.current) {
      bgFileInputRef.current.value = '';
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthLoading(true);
    setAuthError(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError(error.message);
      } else {
        setPassword('');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setUploadError('Please enter a template name.');
      return;
    }

    if (adminMode === 'upload' && !file) {
      setUploadError('Please select a background image or video.');
      return;
    }

    if (adminMode === 'ai' && !aiGeneratedUrl) {
      setUploadError('Please generate an AI background first.');
      return;
    }

    if (frameChoice === 'custom' && !processedCustomFrame && !selectedSavedFrameUrl) {
      setUploadError(
        'Please upload a custom frame overlay image (PNG/SVG) or pick a saved reusable frame.'
      );
      return;
    }

    setUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    const framePayload =
      frameChoice === 'none'
        ? {}
        : {
            defaultFrameId: frameChoice,
            customFrameBlob:
              frameChoice === 'custom' && !selectedSavedFrameUrl
                ? processedCustomFrame?.blob ?? null
                : null,
            customFrameUrl:
              frameChoice === 'custom' ? selectedSavedFrameUrl : null,
            customFrameExt: processedCustomFrame?.fileExtension,
            customFrameContentType: processedCustomFrame?.contentType,
            frameShape,
            frameMaskScale,
            framePosition,
          };

    try {
      const created =
        adminMode === 'ai' && aiGeneratedUrl
          ? await publishTemplateUrl({
              name: name.trim(),
              category,
              subcategory:
                category === 'Holidays' && subcategory ? subcategory : null,
              isFeatured,
              imageUrl: aiGeneratedUrl,
              defaultFontStyle,
              defaultTextColor,
              defaultLayout,
              ...framePayload,
            })
          : await uploadAdminTemplate({
              name: name.trim(),
              category,
              subcategory:
                category === 'Holidays' && subcategory ? subcategory : null,
              isFeatured,
              defaultFontStyle,
              defaultTextColor,
              defaultLayout,
              file: file!,
              ...framePayload,
            });

      onTemplateUploaded(created);
      setUploadSuccess(`Published "${created.name}" to ${created.category}.`);
      setName('');
      setIsFeatured(false);
      setFile(null);
      setAiGeneratedUrl(null);
      setFrameChoice('none');
      setRawCustomFrameFile(null);
      setProcessedCustomFrame(null);
      setSelectedSavedFrameUrl(null);
      void loadPublishedList();
      void loadSavedFramesList();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Failed to publish template.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmMoveTemplate = async (
    template: EviteTemplate,
    nextCategory: StudioMainCategory,
    nextSubcategory: HolidaySubcategory | null
  ) => {
    setManageError(null);
    const updated = await updateTemplateCategory(
      template.id,
      nextCategory,
      nextSubcategory
    );
    setPublishedTemplates((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t))
    );
    onTemplateUpdated?.(updated);
    setDeleteToast(
      nextSubcategory
        ? `Moved "${updated.name}" to ${nextCategory} › ${nextSubcategory}`
        : `Moved "${updated.name}" to ${nextCategory}`
    );
  };

  const handleConfirmDeleteTemplate = async (template: EviteTemplate) => {
    setDeletingId(template.id);
    setManageError(null);
    try {
      await deleteAdminTemplate(template);
      setPublishedTemplates((prev) => prev.filter((t) => t.id !== template.id));
      onTemplateDeleted?.(template.id);
      setDeleteToast(`Deleted "${template.name}" permanently`);
      void loadPublishedList();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to delete template.';
      setManageError(msg);
      throw err;
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-uploader-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
    >
      <div className="relative max-h-[92vh] w-full max-w-[680px] overflow-y-auto rounded-[24px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[var(--iqc-shadow-panel)] sm:p-6">
        {/* Header */}
        <div className="mb-5 flex items-start justify-between gap-3 border-b border-[var(--iqc-divider)] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="admin-uploader-title"
                className="font-iqc-display text-[20px] font-semibold text-[var(--iqc-text)]"
              >
                Admin Template Uploader
              </h2>
              <p className="text-[13px] text-[var(--iqc-text-muted)]">
                Uploads to Supabase Storage (template-backgrounds) &amp; public.templates
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin panel"
            className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[var(--iqc-border)] text-[var(--iqc-text-muted)] transition-colors duration-150 hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isSupabaseConfigured ? (
          <div
            role="alert"
            className="rounded-[12px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] p-4 text-[14px] text-[var(--iqc-oxblood-text)]"
          >
            Supabase is not configured. Add <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env.local</code> first.
          </div>
        ) : checkingAuth ? (
          <div className="flex items-center justify-center gap-2 py-10 text-[14px] text-[var(--iqc-text-muted)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--iqc-accent-text)]" />
            Checking admin session...
          </div>
        ) : !user ? (
          /* Supabase Owner Login Form */
          <form onSubmit={handleLogin} className="space-y-4">
            <p className="text-[14px] text-[var(--iqc-text-muted)]">
              Sign in with your Supabase Auth owner account to upload new studio templates.
            </p>

            <div>
              <label
                htmlFor="admin-email"
                className="mb-1 block text-[14px] font-medium text-[var(--iqc-text)]"
              >
                Admin email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@iqcstudio.com"
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3.5 py-2 text-[15px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1 block text-[14px] font-medium text-[var(--iqc-text)]"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3.5 py-2 text-[15px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)]"
              />
            </div>

            {authError && (
              <div
                role="alert"
                className="rounded-[12px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3.5 py-2.5 text-[13px] text-[var(--iqc-oxblood-text)]"
              >
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-4 py-3 text-[15px] font-semibold text-[var(--iqc-on-accent)] shadow-[var(--iqc-shadow-cta)] transition-[background-color] duration-150 hover:bg-[var(--iqc-accent-hover)] disabled:opacity-70"
            >
              {authLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
              Sign In to Admin Uploader
            </button>
          </form>
        ) : (
          /* Authenticated Template Upload Form + Manage Published Templates */
          <>
          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div className="flex items-center justify-between rounded-[12px] border border-[var(--iqc-teal-border)] bg-[var(--iqc-teal-bg)] px-3.5 py-2 text-[13px] text-[var(--iqc-teal-text)]">
              <span className="truncate">Signed in as {user.email}</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 font-semibold underline-offset-2 hover:underline"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>

            {/* Admin Mode Switcher: Upload File vs AI Background Studio */}
            <div
              role="tablist"
              aria-label="Admin template creation mode"
              className="grid grid-cols-2 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={adminMode === 'upload'}
                onClick={() => setAdminMode('upload')}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] text-[13px] font-semibold transition-[background-color,color] duration-150 ${
                  adminMode === 'upload'
                    ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                }`}
              >
                <Upload className="h-4 w-4" />
                Upload File
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={adminMode === 'ai'}
                onClick={() => setAdminMode('ai')}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] text-[13px] font-semibold transition-[background-color,color] duration-150 ${
                  adminMode === 'ai'
                    ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                }`}
              >
                <Sparkles className="h-4 w-4" />
                AI Background Studio
              </button>
            </div>

            {adminMode === 'ai' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-medium text-[var(--iqc-text-muted)]">
                    Target aspect ratio
                  </span>
                  <div className="inline-flex rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-0.5">
                    {(['5:7', '7:5', '9:16'] as const).map((ratio) => (
                      <button
                        key={ratio}
                        type="button"
                        onClick={() => setAiAspectRatio(ratio)}
                        className={`min-h-[34px] rounded-[6px] px-2.5 text-[12px] font-medium ${
                          aiAspectRatio === ratio
                            ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                            : 'text-[var(--iqc-text-muted)]'
                        }`}
                      >
                        {ratio}
                      </button>
                    ))}
                  </div>
                </div>

                <AiBackgroundGenerator
                  mode="admin"
                  aspectRatio={aiAspectRatio}
                  onGenerated={(imageUrl, suggestedName) => {
                    setAiGeneratedUrl(imageUrl);
                    if (!name.trim()) setName(suggestedName);
                  }}
                />

                {aiGeneratedUrl && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] p-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={aiGeneratedUrl}
                        alt="Generated AI background preview"
                        crossOrigin="anonymous"
                        className="h-24 w-auto shrink-0 rounded-[8px] object-cover"
                      />
                      <div className="min-w-0 text-[13px] text-[var(--iqc-text)]">
                        <div className="font-semibold">Background ready to publish</div>
                        <p className="text-[12px] text-[var(--iqc-text-muted)]">
                          Name it and choose its category &amp; default typography below.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearBackgroundArtwork}
                      aria-label="Remove generated AI background"
                      title="Remove generated background"
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 text-[12.5px] font-semibold text-[var(--iqc-oxblood-text)] transition-opacity duration-150 hover:opacity-90"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="admin-tpl-name"
                  className="mb-1 block text-[13px] font-medium text-[var(--iqc-text)]"
                >
                  Template name
                </label>
                <input
                  id="admin-tpl-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Golden Winter Wreath"
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[14px] text-[var(--iqc-text)]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-tpl-category"
                  className="mb-1 block text-[13px] font-medium text-[var(--iqc-text)]"
                >
                  Category
                </label>
                <select
                  id="admin-tpl-category"
                  value={category}
                  onChange={(e) => {
                    const next = e.target.value as StudioMainCategory;
                    setCategory(next);
                    if (next !== 'Holidays') setSubcategory('');
                    else if (!subcategory) setSubcategory('Christmas');
                  }}
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[14px] text-[var(--iqc-text)]"
                >
                  {STUDIO_MAIN_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Conditional Holiday Sub-Category + Featured Spotlight Toggle */}
            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-2">
              {category === 'Holidays' && (
                <div>
                  <label
                    htmlFor="admin-tpl-subcategory"
                    className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
                  >
                    Holiday sub-category
                  </label>
                  <select
                    id="admin-tpl-subcategory"
                    value={subcategory}
                    onChange={(e) =>
                      setSubcategory(e.target.value as HolidaySubcategory | '')
                    }
                    className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 py-2 text-[13px] text-[var(--iqc-text)]"
                  >
                    <option value="">General Holiday</option>
                    <optgroup label="Major Holidays">
                      {MAJOR_HOLIDAY_SUBCATEGORIES.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Minor & Seasonal">
                      {MINOR_HOLIDAY_SUBCATEGORIES.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              )}

              <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3 py-2 text-[12px] font-semibold text-[var(--iqc-text)] sm:self-end">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                />
                <Star className="h-3.5 w-3.5 shrink-0 fill-[#E5C567] text-[#E5C567]" />
                <span>Set as Category Featured Spotlight</span>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="admin-tpl-font"
                  className="mb-1 block text-[13px] font-medium text-[var(--iqc-text)]"
                >
                  Default font
                </label>
                <select
                  id="admin-tpl-font"
                  value={defaultFontStyle}
                  onChange={(e) => setDefaultFontStyle(e.target.value as FontStyle)}
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 py-2 text-[13px] text-[var(--iqc-text)]"
                >
                  {FONT_STYLE_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="admin-tpl-layout"
                  className="mb-1 block text-[13px] font-medium text-[var(--iqc-text)]"
                >
                  Default layout
                </label>
                <select
                  id="admin-tpl-layout"
                  value={defaultLayout}
                  onChange={(e) => setDefaultLayout(e.target.value as TextLayoutPreset)}
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 py-2 text-[13px] text-[var(--iqc-text)]"
                >
                  <option value="classic">Classic Centered</option>
                  <option value="editorial-split">Editorial Split</option>
                  <option value="modern-left">Modern Left</option>
                  <option value="arched-header">Arched Header</option>
                  <option value="ticket">Ticket / Pass</option>
                  <option value="top-bottom-split">Top &amp; Bottom Split</option>
                  <option value="monogram-crest">Monogram Crest</option>
                  <option value="asymmetric-cascade">Asymmetric Cascade</option>
                  <option value="bold-poster-stack">Bold Poster Stack</option>
                  <option value="ribbon-badge">Ribbon Badge</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="admin-tpl-color"
                  className="mb-1 block text-[13px] font-medium text-[var(--iqc-text)]"
                >
                  Default color
                </label>
                <div className="flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5">
                  <input
                    id="admin-tpl-color"
                    type="color"
                    value={defaultTextColor}
                    onChange={(e) => setDefaultTextColor(e.target.value)}
                    className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  <span className="font-mono text-[12px] uppercase text-[var(--iqc-text)]">
                    {defaultTextColor}
                  </span>
                </div>
              </div>
            </div>

            {adminMode === 'upload' && (
              <div>
                <label
                  htmlFor="admin-tpl-file"
                  className="mb-1 block text-[13px] font-medium text-[var(--iqc-text)]"
                >
                  Background artwork (PNG / JPG / WebP / GIF / MP4 / WebM)
                </label>
                <div className="flex min-h-[110px] flex-wrap items-center justify-between gap-3 rounded-[12px] border border-dashed border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-3 transition-colors duration-150 hover:border-[var(--iqc-accent)]">
                  <label
                    htmlFor="admin-tpl-file"
                    className={`flex min-h-[84px] min-w-0 flex-1 cursor-pointer items-center gap-4 ${
                      previewUrl ? 'justify-start' : 'justify-center'
                    }`}
                  >
                    {previewUrl ? (
                      file && detectMediaTypeFromFile(file) === 'video' ? (
                        <video
                          crossOrigin="anonymous"
                          src={previewUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="h-24 w-auto shrink-0 rounded-[8px] object-cover"
                        />
                      ) : (
                        <img
                          src={previewUrl}
                          alt="Template preview"
                          className="h-24 w-auto shrink-0 rounded-[8px] object-cover"
                        />
                      )
                    ) : (
                      <ImagePlus className="h-6 w-6 shrink-0 text-[var(--iqc-accent-text)]" />
                    )}
                    <div className="min-w-0 break-words text-[13px] text-[var(--iqc-text-muted)]">
                      {file ? file.name : 'Click to choose background image, GIF, or MP4/WebM video'}
                    </div>
                    <input
                      ref={bgFileInputRef}
                      id="admin-tpl-file"
                      type="file"
                      accept="image/*,video/mp4,video/webm"
                      onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                      className="sr-only"
                    />
                  </label>

                  {(previewUrl || file) && (
                    <button
                      type="button"
                      onClick={handleClearBackgroundArtwork}
                      aria-label="Remove selected background artwork"
                      title="Remove selected background artwork"
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 text-[12.5px] font-semibold text-[var(--iqc-oxblood-text)] transition-opacity duration-150 hover:opacity-90"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Optional Pre-Attached Picture Frame Section */}
            <div className="space-y-3 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--iqc-text)]">
                  <Frame className="h-4 w-4 text-[var(--iqc-accent-text)]" />
                  Pre-Attached Picture Frame (optional)
                </span>
                <span className="text-[11px] text-[var(--iqc-text-muted)]">
                  Auto-loads when buyer selects template
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="admin-frame-choice"
                    className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
                  >
                    Frame choice
                  </label>
                  <select
                    id="admin-frame-choice"
                    value={
                      frameChoice === 'custom' && selectedSavedFrameUrl
                        ? `saved:${selectedSavedFrameUrl}`
                        : frameChoice
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val.startsWith('saved:')) {
                        const url = val.slice('saved:'.length);
                        const match = savedAdminFrames.find((sf) => sf.imageUrl === url);
                        setFrameChoice('custom');
                        setSelectedSavedFrameUrl(url);
                        if (match) {
                          setFrameShape(match.defaultShape);
                          if (typeof match.photoMaskScale === 'number') {
                            setFrameMaskScale(match.photoMaskScale);
                          }
                        }
                        setRawCustomFrameFile(null);
                        setProcessedCustomFrame(null);
                        return;
                      }
                      const next = val as 'none' | PictureFramePresetId;
                      setFrameChoice(next);
                      setSelectedSavedFrameUrl(null);
                      if (next !== 'none' && next !== 'custom') {
                        const def = getPictureFrameDef(next);
                        if (def) {
                          setFrameShape(def.cutoutShape);
                        }
                      }
                    }}
                    className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 py-2 text-[13px] text-[var(--iqc-text)]"
                  >
                    <option value="none">None</option>
                    <optgroup label="Classic Frames (8)">
                      {CLASSIC_PICTURE_FRAMES.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Event & Holiday Frames (6)">
                      {EVENT_PICTURE_FRAMES.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </optgroup>
                    {savedAdminFrames.length > 0 && (
                      <optgroup label={`Admin Saved Custom Frames (${savedAdminFrames.length})`}>
                        {savedAdminFrames.map((sf) => (
                          <option key={sf.id} value={`saved:${sf.imageUrl}`}>
                            {sf.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <option value="custom">Upload Custom Frame (.png / .jpg / .webp / .svg)</option>
                  </select>
                </div>

                {frameChoice !== 'none' && (
                  <div className="space-y-2.5">
                    <div>
                      <span className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]">
                        Inner Photo Cutout Shape
                      </span>
                      <div
                        role="radiogroup"
                        aria-label="Admin inner photo cutout shape"
                        className="grid grid-cols-3 gap-1.5 sm:grid-cols-6"
                      >
                        {CUSTOM_FRAME_SHAPES.map((s) => {
                          const active = frameShape === s.id;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setFrameShape(s.id)}
                              className={`min-h-[36px] rounded-[8px] border px-2 text-[11px] font-semibold transition-colors ${
                                active
                                  ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                                  : 'border-[var(--iqc-border)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                              }`}
                            >
                              {s.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <TouchSlider
                      id="admin-frame-mask-scale"
                      label="Inner Photo Mask Scale"
                      value={frameMaskScale}
                      min={50}
                      max={100}
                      step={1}
                      buttonStep={2}
                      valueLabel={`${frameMaskScale}%`}
                      onChange={(val) => setFrameMaskScale(val)}
                    />
                  </div>
                )}
              </div>

              {/* Always-Accessible Admin Saved Custom Frames Visual Picker */}
              {savedAdminFrames.length > 0 && (
                <div className="space-y-1.5 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-2.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--iqc-accent-text)]">
                    Admin Saved Custom Frames ({savedAdminFrames.length})
                  </span>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {savedAdminFrames.map((sf) => {
                      const active =
                        frameChoice === 'custom' && selectedSavedFrameUrl === sf.imageUrl;
                      return (
                        <div
                          key={sf.id}
                          className={`relative rounded-[8px] border p-1.5 transition-colors ${
                            active
                              ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)]'
                              : 'border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] hover:border-[var(--iqc-accent)]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setFrameChoice('custom');
                              setSelectedSavedFrameUrl(sf.imageUrl);
                              setFrameShape(sf.defaultShape);
                              setFrameMaskScale(sf.photoMaskScale ?? 82);
                              setRawCustomFrameFile(null);
                              setProcessedCustomFrame(null);
                            }}
                            title={`Apply "${sf.name}" (${sf.defaultShape}, ${sf.photoMaskScale ?? 82}%)`}
                            className="flex w-full flex-col items-center gap-1 text-center"
                          >
                            <div className="flex h-11 w-11 items-center justify-center">
                              <img
                                src={sf.imageUrl}
                                alt={sf.name}
                                crossOrigin="anonymous"
                                className="max-h-full max-w-full object-contain"
                                draggable={false}
                              />
                            </div>
                            <span className="w-full truncate text-[10px] font-medium text-[var(--iqc-text)]">
                              {sf.name}
                            </span>
                            <span className="w-full truncate text-[9px] text-[var(--iqc-text-muted)]">
                              {sf.category || 'Custom'}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={featuringId === sf.id}
                            aria-label={
                              sf.isFeatured
                                ? `Unfeature saved frame ${sf.name}`
                                : `Feature saved frame ${sf.name}`
                            }
                            title={
                              sf.isFeatured
                                ? 'Featured spotlight for this category'
                                : 'Set as category featured spotlight'
                            }
                            onClick={async () => {
                              setFeaturingId(sf.id);
                              setUploadError(null);
                              try {
                                await toggleCustomFrameFeatured(sf, !sf.isFeatured);
                                await loadSavedFramesList();
                              } catch (err) {
                                setUploadError(
                                  err instanceof Error
                                    ? err.message
                                    : 'Failed to toggle featured frame.'
                                );
                              } finally {
                                setFeaturingId(null);
                              }
                            }}
                            className={`mt-1 flex w-full items-center justify-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold transition-colors ${
                              sf.isFeatured
                                ? 'bg-[#C8A23A] text-[#0F1C2E]'
                                : 'bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:text-[#E5C567]'
                            }`}
                          >
                            <Star
                              className={`h-2.5 w-2.5 ${sf.isFeatured ? 'fill-[#0F1C2E]' : ''}`}
                            />
                            {sf.isFeatured ? 'Featured' : 'Feature'}
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete saved frame ${sf.name}`}
                            title="Delete saved frame"
                            onClick={async () => {
                              if (
                                !window.confirm(
                                  `Delete saved custom frame "${sf.name}" from library?`
                                )
                              ) {
                                return;
                              }
                              try {
                                await deleteAdminCustomFrame(sf);
                                setSavedAdminFrames((prev) =>
                                  prev.filter((item) => item.id !== sf.id)
                                );
                                if (selectedSavedFrameUrl === sf.imageUrl) {
                                  setSelectedSavedFrameUrl(null);
                                }
                              } catch (err) {
                                setUploadError(
                                  err instanceof Error
                                    ? err.message
                                    : 'Failed to delete saved frame.'
                                );
                              }
                            }}
                            className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/75 text-white hover:bg-red-600"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {frameChoice === 'custom' && (
                <div className="space-y-2.5 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-3">
                  <div>
                    <label
                      htmlFor="admin-custom-frame-name"
                      className="mb-1 block text-[11px] font-medium text-[var(--iqc-text-muted)]"
                    >
                      Frame Name (auto-filled from filename)
                    </label>
                    <input
                      id="admin-custom-frame-name"
                      type="text"
                      value={customFrameName}
                      onChange={(e) => setCustomFrameName(e.target.value)}
                      placeholder="e.g., Christmas Ornament Wreath"
                      className="min-h-[38px] w-full rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 py-1.5 text-[12px] text-[var(--iqc-text)]"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="admin-custom-frame-category"
                        className="mb-1 block text-[11px] font-medium text-[var(--iqc-text-muted)]"
                      >
                        Frame Category
                      </label>
                      <select
                        id="admin-custom-frame-category"
                        value={customFrameCategory}
                        onChange={(e) => {
                          const next = e.target.value as StudioMainCategory;
                          setCustomFrameCategory(next);
                          if (next !== 'Holidays') setCustomFrameSubcategory('');
                          else if (!customFrameSubcategory)
                            setCustomFrameSubcategory('Christmas');
                        }}
                        className="min-h-[38px] w-full rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2 py-1 text-[12px] text-[var(--iqc-text)]"
                      >
                        {STUDIO_MAIN_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    {customFrameCategory === 'Holidays' && (
                      <div>
                        <label
                          htmlFor="admin-custom-frame-subcategory"
                          className="mb-1 block text-[11px] font-medium text-[var(--iqc-text-muted)]"
                        >
                          Holiday Sub-Category
                        </label>
                        <select
                          id="admin-custom-frame-subcategory"
                          value={customFrameSubcategory}
                          onChange={(e) =>
                            setCustomFrameSubcategory(
                              e.target.value as HolidaySubcategory | ''
                            )
                          }
                          className="min-h-[38px] w-full rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2 py-1 text-[12px] text-[var(--iqc-text)]"
                        >
                          <option value="">General Holiday</option>
                          <optgroup label="Major Holidays">
                            {MAJOR_HOLIDAY_SUBCATEGORIES.map((sub) => (
                              <option key={sub} value={sub}>
                                {sub}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Minor & Seasonal">
                            {MINOR_HOLIDAY_SUBCATEGORIES.map((sub) => (
                              <option key={sub} value={sub}>
                                {sub}
                              </option>
                            ))}
                          </optgroup>
                        </select>
                      </div>
                    )}
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--iqc-text)]">
                    <input
                      type="checkbox"
                      checked={customFrameFeatured}
                      onChange={(e) => setCustomFrameFeatured(e.target.checked)}
                      className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                    />
                    <Star className="h-3.5 w-3.5 fill-[#E5C567] text-[#E5C567]" />
                    <span>Set as Category Featured Spotlight (for Picture Frames)</span>
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="admin-custom-frame-file"
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-1.5 text-[12px] font-semibold text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
                    >
                      <Upload className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                      {rawCustomFrameFile
                        ? rawCustomFrameFile.name
                        : 'Upload New Custom Frame (.png / .jpg / .webp / .svg)'}
                      <input
                        id="admin-custom-frame-file"
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={(e) => {
                          const f = e.target.files?.[0] ?? null;
                          setSelectedSavedFrameUrl(null);
                          if (f) {
                            const cleaned = f.name
                              .replace(/\.[^.]+$/, '')
                              .replace(/[-_]+/g, ' ')
                              .replace(/\b\w/g, (ch) => ch.toUpperCase())
                              .trim();
                            setCustomFrameName(cleaned || 'Custom Frame');
                            setAutoRemoveWhiteBg(!isSvgFrameFile(f));
                          }
                          setRawCustomFrameFile(f);
                        }}
                        className="sr-only"
                      />
                    </label>
                    {(processingFrame || savingReusableFrame) && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[var(--iqc-accent-text)]">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        {savingReusableFrame
                          ? 'Auto-saving to library...'
                          : 'Processing transparency...'}
                      </span>
                    )}
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--iqc-text-muted)]">
                    <input
                      type="checkbox"
                      checked={autoRemoveWhiteBg}
                      onChange={(e) => setAutoRemoveWhiteBg(e.target.checked)}
                      className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                    />
                    <span>Auto-remove solid background (make white/corner color transparent)</span>
                  </label>
                </div>
              )}

              {/* Interactive Frame Placement Preview (Drag to move + Width/Height sliders) */}
              {frameChoice !== 'none' && (
                <div className="space-y-2.5 border-t border-[var(--iqc-divider)] pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-[var(--iqc-text)]">
                      Interactive Frame Placement Preview
                    </span>
                    <span className="tabular-nums text-[11px] text-[var(--iqc-accent-text)]">
                      X:{Math.round(framePosition.x)}% Y:{Math.round(framePosition.y)}% •{' '}
                      {Math.round(framePosition.width)}% × {Math.round(framePosition.height)}%
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
                    <div
                      ref={previewStageRef}
                      className="relative aspect-[5/7] w-[180px] shrink-0 overflow-hidden rounded-[12px] border border-[var(--iqc-border-strong)] bg-[#1B2E48]"
                    >
                      {(() => {
                        const bgUrl = adminMode === 'ai' ? aiGeneratedUrl : previewUrl;
                        const isBgVideo =
                          adminMode === 'upload' &&
                          file &&
                          detectMediaTypeFromFile(file) === 'video';
                        if (!bgUrl) {
                          return (
                            <div className="flex h-full w-full items-center justify-center p-3 text-center text-[11px] text-[var(--iqc-text-muted)]">
                              Upload or generate a background to preview placement
                            </div>
                          );
                        }
                        return isBgVideo ? (
                          <video
                            crossOrigin="anonymous"
                            src={bgUrl}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src={bgUrl}
                            alt="Placement preview background"
                            crossOrigin="anonymous"
                            className="absolute inset-0 h-full w-full object-cover"
                            draggable={false}
                          />
                        );
                      })()}

                      {/* Draggable Frame Overlay */}
                      {(() => {
                        const def = getPictureFrameDef(frameChoice);
                        const borderRadius = def
                          ? def.photoBorderRadius
                          : getCustomFrameBorderRadius(frameShape);
                        const inset = def
                          ? def.photoInset
                          : { top: 6, right: 6, bottom: 6, left: 6 };
                        return (
                          <div
                            role="button"
                            tabIndex={0}
                            aria-label="Drag frame to position on template"
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              const stage = previewStageRef.current;
                              if (!stage) return;
                              const rect = stage.getBoundingClientRect();
                              const px = ((e.clientX - rect.left) / rect.width) * 100;
                              const py = ((e.clientY - rect.top) / rect.height) * 100;
                              frameDragRef.current = {
                                stageRect: rect,
                                offsetX: px - framePosition.x,
                                offsetY: py - framePosition.y,
                              };
                              e.currentTarget.setPointerCapture(e.pointerId);
                            }}
                            onPointerMove={(e) => {
                              const drag = frameDragRef.current;
                              if (!drag) return;
                              const rawX =
                                ((e.clientX - drag.stageRect.left) / drag.stageRect.width) *
                                  100 -
                                drag.offsetX;
                              const rawY =
                                ((e.clientY - drag.stageRect.top) / drag.stageRect.height) *
                                  100 -
                                drag.offsetY;
                              setFramePosition((prev) => ({
                                ...prev,
                                x: Math.max(10, Math.min(90, Math.round(rawX))),
                                y: Math.max(10, Math.min(90, Math.round(rawY))),
                              }));
                            }}
                            onPointerUp={(e) => {
                              if (frameDragRef.current) {
                                frameDragRef.current = null;
                                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                                  e.currentTarget.releasePointerCapture(e.pointerId);
                                }
                              }
                            }}
                            className="absolute touch-none cursor-grab ring-1 ring-[#E5C567]/80 active:cursor-grabbing"
                            style={{
                              left: `${framePosition.x}%`,
                              top: `${framePosition.y}%`,
                              width: `${framePosition.width}%`,
                              height: `${framePosition.height}%`,
                              transform: 'translate(-50%, -50%)',
                            }}
                          >
                            <div
                              className="absolute flex items-center justify-center bg-transparent text-center text-[8px] font-semibold text-[#FBF4E8]"
                              style={{
                                top: `${inset.top}%`,
                                right: `${inset.right}%`,
                                bottom: `${inset.bottom}%`,
                                left: `${inset.left}%`,
                                borderRadius,
                              }}
                            >
                              <span className="rounded-full bg-[#0F1C2E]/50 px-1.5 py-0.5">
                                Photo
                              </span>
                            </div>
                            {def ? (
                              <svg
                                viewBox={def.viewBox}
                                className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                                dangerouslySetInnerHTML={{ __html: def.svgOverlay }}
                              />
                            ) : selectedSavedFrameUrl || processedCustomFrame?.dataUrl ? (
                              <img
                                src={selectedSavedFrameUrl || processedCustomFrame?.dataUrl}
                                alt="Custom frame preview"
                                crossOrigin="anonymous"
                                className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                                draggable={false}
                              />
                            ) : null}

                            {/* Direct Bottom-Right Corner Resize Handle */}
                            <div
                              role="slider"
                              aria-label="Drag corner to resize frame"
                              aria-valuemin={20}
                              aria-valuemax={90}
                              aria-valuenow={framePosition.width}
                              tabIndex={0}
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                const stage = previewStageRef.current;
                                if (!stage) return;
                                frameResizeRef.current = {
                                  stageRect: stage.getBoundingClientRect(),
                                  startClientX: e.clientX,
                                  startClientY: e.clientY,
                                  startWidth: framePosition.width,
                                  startHeight: framePosition.height,
                                };
                                e.currentTarget.setPointerCapture(e.pointerId);
                              }}
                              onPointerMove={(e) => {
                                const resize = frameResizeRef.current;
                                if (!resize) return;
                                e.stopPropagation();
                                const dxPct =
                                  ((e.clientX - resize.startClientX) /
                                    Math.max(1, resize.stageRect.width)) *
                                  200;
                                const dyPct =
                                  ((e.clientY - resize.startClientY) /
                                    Math.max(1, resize.stageRect.height)) *
                                  200;
                                setFramePosition((prev) => ({
                                  ...prev,
                                  width: Math.max(
                                    20,
                                    Math.min(90, Math.round(resize.startWidth + dxPct))
                                  ),
                                  height: Math.max(
                                    20,
                                    Math.min(90, Math.round(resize.startHeight + dyPct))
                                  ),
                                }));
                              }}
                              onPointerUp={(e) => {
                                if (frameResizeRef.current) {
                                  e.stopPropagation();
                                  frameResizeRef.current = null;
                                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                                    e.currentTarget.releasePointerCapture(e.pointerId);
                                  }
                                }
                              }}
                              title="Drag corner to resize"
                              className="absolute -bottom-1.5 -right-1.5 z-10 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-[#0F1C2E] bg-[#E5C567] shadow-md"
                            />
                          </div>
                        );
                      })()}
                    </div>

                    <div className="w-full flex-1 space-y-2.5">
                      <TouchSlider
                        id="admin-frame-width"
                        label="Frame width"
                        value={framePosition.width}
                        min={20}
                        max={90}
                        step={1}
                        buttonStep={2}
                        valueLabel={`${framePosition.width}%`}
                        onChange={(val) =>
                          setFramePosition((prev) => ({
                            ...prev,
                            width: val,
                          }))
                        }
                      />

                      <TouchSlider
                        id="admin-frame-height"
                        label="Frame height"
                        value={framePosition.height}
                        min={20}
                        max={90}
                        step={1}
                        buttonStep={2}
                        valueLabel={`${framePosition.height}%`}
                        onChange={(val) =>
                          setFramePosition((prev) => ({
                            ...prev,
                            height: val,
                          }))
                        }
                      />

                      <p className="text-[11px] leading-relaxed text-[var(--iqc-text-muted)]">
                        Drag the frame directly inside the preview card to position where the buyer&apos;s photo opening will sit.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {uploadError && (
              <div
                role="alert"
                className="rounded-[12px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3.5 py-2.5 text-[13px] text-[var(--iqc-oxblood-text)]"
              >
                {uploadError}
              </div>
            )}

            {uploadSuccess && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-[12px] border border-[var(--iqc-teal-border)] bg-[var(--iqc-teal-bg)] px-3.5 py-2.5 text-[13px] text-[var(--iqc-teal-text)]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {uploadSuccess}
              </div>
            )}

            <button
              type="submit"
              disabled={
                uploading ||
                !name.trim() ||
                (adminMode === 'upload' ? !file : !aiGeneratedUrl)
              }
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-4 py-3 text-[15px] font-semibold text-[var(--iqc-on-accent)] shadow-[var(--iqc-shadow-cta)] transition-[background-color] duration-150 hover:bg-[var(--iqc-accent-hover)] disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {uploading
                ? 'Publishing to Supabase...'
                : adminMode === 'ai'
                  ? 'Publish AI Background to Studio'
                  : 'Publish Template to Studio'}
            </button>
          </form>

          {/* Manage & Delete Published Templates Section (Authenticated /admin only) */}
          <section
            aria-labelledby="admin-manage-templates-heading"
            className="mt-6 space-y-3 border-t border-[var(--iqc-divider)] pt-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3
                  id="admin-manage-templates-heading"
                  className="font-iqc-display text-[18px] font-semibold text-[var(--iqc-text)]"
                >
                  Published Templates ({publishedTemplates.length})
                </h3>
                <p className="text-[12px] text-[var(--iqc-text-muted)]">
                  Manage templates stored in <code>public.templates</code> &amp;{' '}
                  <code>template-backgrounds</code>
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadPublishedList()}
                disabled={loadingPublished}
                aria-label="Refresh published templates"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] px-3 text-[12px] font-medium text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)] disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loadingPublished ? 'animate-spin' : ''}`}
                />
                Refresh
              </button>
            </div>

            {deleteToast && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-2 rounded-[12px] border border-[var(--iqc-teal-border)] bg-[var(--iqc-teal-bg)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--iqc-teal-text)]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {deleteToast}
              </div>
            )}

            {manageError && (
              <div
                role="alert"
                className="rounded-[12px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3.5 py-2.5 text-[13px] text-[var(--iqc-oxblood-text)]"
              >
                {manageError}
              </div>
            )}

            {/* Filter & Search Bar for Published Templates */}
            {publishedTemplates.length > 0 && (
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--iqc-text-muted)]" />
                  <input
                    type="search"
                    value={publishedSearch}
                    onChange={(e) => setPublishedSearch(e.target.value)}
                    placeholder="Search templates by name or holiday..."
                    aria-label="Search published templates"
                    className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] pl-9 pr-3 text-[13px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] focus:border-[var(--iqc-accent)] focus:outline-none"
                  />
                </div>
                <select
                  aria-label="Filter published templates by category"
                  value={publishedCategoryFilter}
                  onChange={(e) =>
                    setPublishedCategoryFilter(
                      e.target.value as 'All' | StudioMainCategory
                    )
                  }
                  className="min-h-[44px] rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[13px] font-medium text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none sm:w-44"
                >
                  <option value="All">All Categories</option>
                  {STUDIO_MAIN_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {loadingPublished && publishedTemplates.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-8 text-[13px] text-[var(--iqc-text-muted)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--iqc-accent-text)]" />
                Loading published templates...
              </div>
            ) : publishedTemplates.length === 0 ? (
              <div className="rounded-[12px] border border-dashed border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/50 px-4 py-6 text-center text-[13px] text-[var(--iqc-text-muted)]">
                No templates published to Supabase yet. Upload one above to see it here.
              </div>
            ) : (() => {
              const q = publishedSearch.trim().toLowerCase();
              const filteredPublished = publishedTemplates.filter((tpl) => {
                if (
                  publishedCategoryFilter !== 'All' &&
                  tpl.category !== publishedCategoryFilter
                ) {
                  return false;
                }
                if (!q) return true;
                return (
                  tpl.name.toLowerCase().includes(q) ||
                  tpl.category.toLowerCase().includes(q) ||
                  (tpl.subcategory ?? '').toLowerCase().includes(q)
                );
              });

              if (filteredPublished.length === 0) {
                return (
                  <div className="rounded-[12px] border border-dashed border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/50 px-4 py-6 text-center text-[13px] text-[var(--iqc-text-muted)]">
                    No published templates match your search or category filter.
                  </div>
                );
              }

              return (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {filteredPublished.map((tpl) => {
                  const mediaType = detectMediaTypeFromUrl(tpl.imageUrl, tpl.mediaType);
                  const isDeleting = deletingId === tpl.id;
                  return (
                    <div
                      key={tpl.id}
                      className="flex gap-3 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-2.5"
                    >
                      <div className="relative aspect-[5/7] w-20 shrink-0 overflow-hidden rounded-[8px] bg-[var(--iqc-surface-stage)]">
                        {mediaType === 'video' ? (
                          <video
                            crossOrigin="anonymous"
                            src={tpl.imageUrl}
                            preload="metadata"
                            loop
                            muted
                            playsInline
                            onMouseEnter={(e) => {
                              void e.currentTarget.play().catch(() => {});
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.pause();
                              e.currentTarget.currentTime = 0;
                            }}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src={tpl.imageUrl}
                            alt={tpl.name}
                            crossOrigin="anonymous"
                            className="h-full w-full object-cover"
                            draggable={false}
                          />
                        )}
                        {mediaType !== 'image' && (
                          <span className="absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded bg-black/75 px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">
                            <Film className="h-2.5 w-2.5 text-[#F3D89B]" />
                            {mediaType === 'video' ? 'Video' : 'GIF'}
                          </span>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <div className="truncate text-[14px] font-semibold text-[var(--iqc-text)]">
                            {tpl.name}
                          </div>
                          <div className="truncate text-[12px] text-[var(--iqc-accent-text)]">
                            {tpl.subcategory
                              ? `${tpl.category} • ${tpl.subcategory}`
                              : tpl.category}
                          </div>
                          <div
                            className="truncate font-mono text-[11px] text-[var(--iqc-text-muted)]"
                            title={tpl.id}
                          >
                            ID: {tpl.id}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={featuringId === tpl.id}
                            onClick={async () => {
                              setFeaturingId(tpl.id);
                              setManageError(null);
                              try {
                                await toggleTemplateFeatured(tpl, !tpl.isFeatured);
                                await loadPublishedList();
                                setDeleteToast(
                                  !tpl.isFeatured
                                    ? `Spotlighted "${tpl.name}" for ${tpl.category}`
                                    : `Removed spotlight from "${tpl.name}"`
                                );
                              } catch (err) {
                                setManageError(
                                  err instanceof Error
                                    ? err.message
                                    : 'Failed to update featured status.'
                                );
                              } finally {
                                setFeaturingId(null);
                              }
                            }}
                            className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-[10px] border px-2.5 py-2 text-[12px] font-semibold transition-colors ${
                              tpl.isFeatured
                                ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                                : 'border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)] hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]'
                            } disabled:opacity-60`}
                          >
                            {featuringId === tpl.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Star
                                className={`h-3.5 w-3.5 ${tpl.isFeatured ? 'fill-current' : ''}`}
                              />
                            )}
                            {tpl.isFeatured ? 'Featured' : 'Feature'}
                          </button>

                          <button
                            type="button"
                            onClick={() => setMovingTemplate(tpl)}
                            title="Move template to another category"
                            aria-label={`Move ${tpl.name} category`}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 py-2 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)]"
                          >
                            <FolderInput className="h-3.5 w-3.5" />
                            Move
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeletingTemplate(tpl)}
                            disabled={isDeleting}
                            aria-label={`Delete ${tpl.name}`}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-[10px] border border-red-500/70 bg-red-600/90 px-2.5 py-2 text-[12px] font-semibold text-white transition-colors duration-150 hover:bg-red-700 disabled:opacity-60"
                          >
                            {isDeleting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              );
            })()}
          </section>

          {/* Upload & Manage Custom Elements / Stickers (public.custom_elements) */}
          <section className="mt-7 border-t border-[var(--iqc-divider)] pt-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4.5 w-4.5 text-[var(--iqc-accent-text)]" />
                <div>
                  <h3 className="font-iqc-display text-[18px] font-semibold text-[var(--iqc-text)]">
                    Upload Custom Element / Sticker
                  </h3>
                  <p className="text-[12px] text-[var(--iqc-text-muted)]">
                    Borderless .svg, .png, .webp, animated .gif, or looping .webm/.mp4 saved to public.custom_elements
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void loadSavedElementsList()}
                disabled={loadingElements}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] px-3 py-1.5 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[var(--iqc-accent-text)] ${
                    loadingElements ? 'animate-spin' : ''
                  }`}
                />
                Refresh
              </button>
            </div>

            <form
              onSubmit={(e) => void handleUploadAdminElement(e)}
              className="space-y-3 rounded-[16px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-dashed border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2.5 text-[13px] font-medium text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)]">
                  <Upload className="h-4 w-4 text-[var(--iqc-accent-text)]" />
                  <span className="truncate">
                    {elementFile
                      ? elementFile.name
                      : 'Choose .svg, .png, .webp, .gif, .webm, or .mp4'}
                  </span>
                  <input
                    ref={elementFileInputRef}
                    type="file"
                    accept=".svg,.png,.webp,.gif,.webm,.mp4,.jpg,.jpeg,image/svg+xml,image/png,image/webp,image/gif,image/jpeg,video/webm,video/mp4"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      setElementFile(f);
                      setElementError(null);
                      setElementSuccess(null);
                      if (f) {
                        const clean = f.name
                          .replace(/\.[^.]+$/, '')
                          .replace(/[-_]+/g, ' ')
                          .trim();
                        setElementName(clean || 'Custom Element');
                      }
                    }}
                    className="sr-only"
                  />
                </label>

                {elementPreviewUrl && elementFile && (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-surface-stage)] p-1.5">
                    {detectElementMediaType(elementFile) === 'video' ? (
                      <video
                        src={elementPreviewUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <img
                        src={elementPreviewUrl}
                        alt="Element preview"
                        className="max-h-full max-w-full object-contain"
                      />
                    )}
                  </div>
                )}
              </div>

              {elementFile && detectElementMediaType(elementFile) === 'image' && (
                <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--iqc-text-muted)]">
                  <input
                    type="checkbox"
                    checked={elementAutoRemoveBg}
                    onChange={(e) => setElementAutoRemoveBg(e.target.checked)}
                    className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                  />
                  <span>
                    Auto-remove solid background (make static PNG/JPG stickers borderless)
                  </span>
                </label>
              )}

              {/* Elements vs. Stickers Target Tab Toggle */}
              <div
                role="radiogroup"
                aria-label="Destination tab for uploaded item"
                className="grid grid-cols-2 gap-1.5 rounded-[12px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] p-1"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={elementItemKind === 'element'}
                  onClick={() => setElementItemKind('element')}
                  className={`min-h-[44px] rounded-[8px] px-3 text-[13px] font-semibold transition-colors ${
                    elementItemKind === 'element'
                      ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                      : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                  }`}
                >
                  Element (Dividers / Flourishes)
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={elementItemKind === 'sticker'}
                  onClick={() => setElementItemKind('sticker')}
                  className={`min-h-[44px] rounded-[8px] px-3 text-[13px] font-semibold transition-colors ${
                    elementItemKind === 'sticker'
                      ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                      : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                  }`}
                >
                  Sticker (Icons / Party Graphics)
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="admin-el-name"
                    className="mb-1 block text-[12px] font-medium text-[var(--iqc-text)]"
                  >
                    {elementItemKind === 'sticker' ? 'Sticker name' : 'Element name'}
                  </label>
                  <input
                    id="admin-el-name"
                    type="text"
                    value={elementName}
                    onChange={(e) => setElementName(e.target.value)}
                    placeholder="Gold Sparkle Star"
                    className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] text-[var(--iqc-text)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-el-category"
                    className="mb-1 block text-[12px] font-medium text-[var(--iqc-text)]"
                  >
                    Category
                  </label>
                  <select
                    id="admin-el-category"
                    value={elementCategory}
                    onChange={(e) => {
                      const next = e.target.value as Exclude<ElementMainCategory, 'Custom'>;
                      setElementCategory(next);
                      if (next !== 'Holidays') setElementSubcategory('');
                      else if (!elementSubcategory) setElementSubcategory('Christmas');
                    }}
                    className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] text-[var(--iqc-text)]"
                  >
                    {ELEMENT_ADMIN_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {elementCategory === 'Holidays' && (
                  <div>
                    <label
                      htmlFor="admin-el-subcategory"
                      className="mb-1 block text-[12px] font-medium text-[var(--iqc-text)]"
                    >
                      Holiday sub-category
                    </label>
                    <select
                      id="admin-el-subcategory"
                      value={elementSubcategory}
                      onChange={(e) =>
                        setElementSubcategory(e.target.value as HolidaySubcategory | '')
                      }
                      className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] text-[var(--iqc-text)]"
                    >
                      <optgroup label="Major Holidays">
                        {MAJOR_HOLIDAY_SUBCATEGORIES.map((sub) => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Minor & Seasonal">
                        {MINOR_HOLIDAY_SUBCATEGORIES.map((sub) => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="admin-el-animation"
                    className="mb-1 block text-[12px] font-medium text-[var(--iqc-text)]"
                  >
                    Default animation preset
                  </label>
                  <select
                    id="admin-el-animation"
                    value={elementDefaultAnim}
                    onChange={(e) =>
                      setElementDefaultAnim(e.target.value as ElementAnimationPreset)
                    }
                    className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] text-[var(--iqc-text)]"
                  >
                    {ELEMENT_ANIMATION_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[10px] border border-[var(--iqc-gold-border)]/60 bg-[var(--iqc-gold-bg)]/50 px-3 py-2 text-[12px] font-semibold text-[var(--iqc-text)]">
                  <input
                    type="checkbox"
                    checked={elementFeatured}
                    onChange={(e) => setElementFeatured(e.target.checked)}
                    className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                  />
                  <Star className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                  <span>Feature in Category</span>
                </label>

                <button
                  type="submit"
                  disabled={uploadingElement || !elementFile}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-4 py-2 text-[13px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-55"
                >
                  {uploadingElement ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {uploadingElement ? 'Publishing Element...' : 'Publish Element'}
                </button>
              </div>

              {elementError && (
                <p role="alert" className="text-[12px] font-medium text-[var(--iqc-oxblood-text)]">
                  {elementError}
                </p>
              )}
              {elementSuccess && (
                <p className="text-[12px] font-medium text-[var(--iqc-teal-text)]">
                  {elementSuccess}
                </p>
              )}
            </form>

            {/* Manage Published Elements List */}
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[var(--iqc-text)]">
                  Manage Published Elements ({savedAdminElements.length})
                </span>
              </div>

              {savedAdminElements.length === 0 ? (
                <div className="rounded-[12px] border border-dashed border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/40 px-4 py-5 text-center text-[13px] text-[var(--iqc-text-muted)]">
                  No custom elements published yet. Upload one above to populate the buyer&apos;s Elements &amp; Stickers tab.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {savedAdminElements.map((el) => {
                    const isDeletingEl = deletingElementId === el.id;
                    const isFeatBusy = featuringElementId === el.id;
                    return (
                      <div
                        key={el.id}
                        className="flex items-center gap-3 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-3"
                      >
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-transparent p-1">
                          {el.mediaType === 'video' ? (
                            <video
                              src={el.elementUrl}
                              autoPlay
                              loop
                              muted
                              playsInline
                              className="max-h-full max-w-full object-contain"
                            />
                          ) : (
                            <img
                              src={el.elementUrl}
                              alt={el.name}
                              crossOrigin="anonymous"
                              className="max-h-full max-w-full object-contain"
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="truncate text-[13px] font-semibold text-[var(--iqc-text)]">
                            {el.name}
                          </div>
                          <div className="truncate text-[11px] text-[var(--iqc-accent-text)]">
                            {el.subcategory
                              ? `${el.category} • ${el.subcategory}`
                              : el.category}
                          </div>
                          <div className="flex flex-wrap items-center gap-1 text-[10px] text-[var(--iqc-text-muted)]">
                            <span className="rounded-full border border-[var(--iqc-teal-border)]/70 bg-[var(--iqc-teal-bg)] px-1.5 py-0.5 font-semibold uppercase text-[var(--iqc-teal-text)]">
                              {el.itemKind === 'sticker' ? 'Sticker' : 'Element'}
                            </span>
                            <span className="rounded-full border border-[var(--iqc-border)] px-1.5 py-0.5 uppercase">
                              {el.mediaType}
                            </span>
                            {el.defaultAnimation !== 'none' && (
                              <span className="rounded-full border border-[var(--iqc-gold-border)]/60 bg-[var(--iqc-gold-bg)] px-1.5 py-0.5 text-[var(--iqc-accent-text)]">
                                {getElementAnimationLabel(el.defaultAnimation)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col gap-1.5">
                          <button
                            type="button"
                            disabled={isFeatBusy}
                            onClick={async () => {
                              setFeaturingElementId(el.id);
                              setElementError(null);
                              try {
                                await toggleCustomElementFeatured(
                                  el.id,
                                  el.category,
                                  !el.isFeatured,
                                  el.itemKind
                                );
                                await loadSavedElementsList();
                                setDeleteToast(
                                  !el.isFeatured
                                    ? `Spotlighted "${el.name}" for ${el.category}`
                                    : `Removed spotlight from "${el.name}"`
                                );
                              } catch (err) {
                                setElementError(
                                  err instanceof Error
                                    ? err.message
                                    : 'Failed to update featured status.'
                                );
                              } finally {
                                setFeaturingElementId(null);
                              }
                            }}
                            aria-label={
                              el.isFeatured
                                ? `Unfeature ${el.name}`
                                : `Feature ${el.name} in ${el.category}`
                            }
                            className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-[8px] border px-2 text-[11px] font-semibold transition-colors ${
                              el.isFeatured
                                ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                                : 'border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)] hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]'
                            }`}
                          >
                            {isFeatBusy ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Star
                                className={`h-3 w-3 ${el.isFeatured ? 'fill-current' : ''}`}
                              />
                            )}
                            {el.isFeatured ? 'Featured' : 'Feature'}
                          </button>

                          <button
                            type="button"
                            disabled={isDeletingEl}
                            onClick={() => void handleDeleteAdminElement(el)}
                            aria-label={`Delete element ${el.name}`}
                            className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-[8px] border border-red-500/70 bg-red-600/90 px-2 text-[11px] font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
                          >
                            {isDeletingEl ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Trash2 className="h-3 w-3" />
                            )}
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Publish & Manage Custom Animated Particle Overlays (public.custom_particle_overlays) */}
          <section className="mt-7 border-t border-[var(--iqc-divider)] pt-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4.5 w-4.5 text-[var(--iqc-accent-text)]" />
                <div>
                  <h3 className="font-iqc-display text-[18px] font-semibold text-[var(--iqc-text)]">
                    Publish Custom Particle Overlay
                  </h3>
                  <p className="text-[12px] text-[var(--iqc-text-muted)]">
                    Upload a sprite (.png, .svg, .webp) to template-backgrounds/particles &amp; public.custom_particle_overlays
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void loadSavedParticlesList()}
                disabled={loadingParticles}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] px-3 py-1.5 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[var(--iqc-accent-text)] ${
                    loadingParticles ? 'animate-spin' : ''
                  }`}
                />
                Refresh
              </button>
            </div>

            <form
              onSubmit={(e) => void handleUploadAdminParticle(e)}
              className="space-y-3 rounded-[16px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-dashed border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2.5 text-[13px] font-medium text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)]">
                  <Upload className="h-4 w-4 text-[var(--iqc-accent-text)]" />
                  <span className="truncate">
                    {particleFile
                      ? particleFile.name
                      : 'Choose particle sprite (.png, .svg, .webp)'}
                  </span>
                  <input
                    ref={particleFileInputRef}
                    type="file"
                    accept=".png,.svg,.webp,.jpg,.jpeg,image/png,image/svg+xml,image/webp,image/jpeg"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      setParticleFile(f);
                      setParticleError(null);
                      setParticleSuccess(null);
                      if (f) {
                        const clean = f.name
                          .replace(/\.[^.]+$/, '')
                          .replace(/[-_]+/g, ' ')
                          .trim();
                        setParticleName(clean || 'Custom Particles');
                      }
                    }}
                    className="sr-only"
                  />
                </label>

                {particlePreviewUrl && (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-surface-stage)] p-1.5">
                    <img
                      src={particlePreviewUrl}
                      alt="Particle sprite preview"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--iqc-text-muted)]">
                  <input
                    type="checkbox"
                    checked={particleAutoRemoveBg}
                    onChange={(e) => setParticleAutoRemoveBg(e.target.checked)}
                    className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                  />
                  <span>Auto-remove solid background</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-[12px] font-medium text-[var(--iqc-text)]">
                  <input
                    type="checkbox"
                    checked={particleSparkles}
                    onChange={(e) => setParticleSparkles(e.target.checked)}
                    className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                  />
                  <span>Add Twinkling Sparkles</span>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="admin-particle-name"
                    className="mb-1 block text-[12px] font-medium text-[var(--iqc-text)]"
                  >
                    Particle overlay name
                  </label>
                  <input
                    id="admin-particle-name"
                    type="text"
                    value={particleName}
                    onChange={(e) => setParticleName(e.target.value)}
                    placeholder="Falling Gold Hearts"
                    className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] text-[var(--iqc-text)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-particle-motion"
                    className="mb-1 block text-[12px] font-medium text-[var(--iqc-text)]"
                  >
                    Motion pattern
                  </label>
                  <select
                    id="admin-particle-motion"
                    value={particleMotion}
                    onChange={(e) =>
                      setParticleMotion(e.target.value as CustomParticleMotionPattern)
                    }
                    className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] text-[var(--iqc-text)]"
                  >
                    {CUSTOM_PARTICLE_MOTION_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="admin-particle-category"
                    className="mb-1 block text-[12px] font-medium text-[var(--iqc-text)]"
                  >
                    Category
                  </label>
                  <select
                    id="admin-particle-category"
                    value={particleCategory}
                    onChange={(e) => {
                      const next = e.target.value as Exclude<ElementMainCategory, 'Custom'>;
                      setParticleCategory(next);
                      if (next !== 'Holidays') setParticleSubcategory('');
                      else if (!particleSubcategory) setParticleSubcategory('Christmas');
                    }}
                    className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] text-[var(--iqc-text)]"
                  >
                    {ELEMENT_ADMIN_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {particleCategory === 'Holidays' && (
                  <div>
                    <label
                      htmlFor="admin-particle-subcategory"
                      className="mb-1 block text-[12px] font-medium text-[var(--iqc-text)]"
                    >
                      Holiday sub-category
                    </label>
                    <select
                      id="admin-particle-subcategory"
                      value={particleSubcategory}
                      onChange={(e) =>
                        setParticleSubcategory(e.target.value as HolidaySubcategory | '')
                      }
                      className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] text-[var(--iqc-text)]"
                    >
                      <optgroup label="Major Holidays">
                        {MAJOR_HOLIDAY_SUBCATEGORIES.map((sub) => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Minor & Seasonal">
                        {MINOR_HOLIDAY_SUBCATEGORIES.map((sub) => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                )}
              </div>

              <div className="space-y-2.5 pt-1">
                <TouchSlider
                  id="admin-particle-size"
                  label="Default particle size"
                  value={particleSize}
                  min={12}
                  max={56}
                  step={2}
                  valueLabel={`${particleSize}px`}
                  onChange={(v) => setParticleSize(v)}
                />
                <TouchSlider
                  id="admin-particle-density"
                  label="Default density / amount"
                  value={particleDensity}
                  min={10}
                  max={65}
                  step={1}
                  buttonStep={5}
                  valueLabel={`${particleDensity}`}
                  onChange={(v) => setParticleDensity(v)}
                />
                <TouchSlider
                  id="admin-particle-speed"
                  label="Default speed"
                  value={particleSpeed}
                  min={0.5}
                  max={2}
                  step={0.1}
                  buttonStep={0.2}
                  valueLabel={`${particleSpeed.toFixed(1)}x`}
                  onChange={(v) => setParticleSpeed(v)}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[10px] border border-[var(--iqc-gold-border)]/60 bg-[var(--iqc-gold-bg)]/50 px-3 py-2 text-[12px] font-semibold text-[var(--iqc-text)]">
                  <input
                    type="checkbox"
                    checked={particleFeatured}
                    onChange={(e) => setParticleFeatured(e.target.checked)}
                    className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                  />
                  <Star className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                  <span>Feature in Category</span>
                </label>

                <button
                  type="submit"
                  disabled={uploadingParticle || !particleFile}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-4 py-2 text-[13px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-55"
                >
                  {uploadingParticle ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {uploadingParticle
                    ? 'Publishing Particle Overlay...'
                    : 'Publish Particle Overlay'}
                </button>
              </div>

              {particleError && (
                <p role="alert" className="text-[12px] font-medium text-[var(--iqc-oxblood-text)]">
                  {particleError}
                </p>
              )}
              {particleSuccess && (
                <p className="text-[12px] font-medium text-[var(--iqc-teal-text)]">
                  {particleSuccess}
                </p>
              )}
            </form>

            {/* Manage Published Particle Overlays */}
            <div className="mt-4">
              <span className="mb-2 block text-[13px] font-semibold text-[var(--iqc-text)]">
                Published Particle Overlays ({savedAdminParticles.length})
              </span>

              {savedAdminParticles.length === 0 ? (
                <div className="rounded-[12px] border border-dashed border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/40 px-4 py-5 text-center text-[13px] text-[var(--iqc-text-muted)]">
                  No custom particle overlays published yet. Upload a sprite above to make it available in the buyer&apos;s Elements &amp; Stickers tab.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {savedAdminParticles.map((ov) => {
                    const isDeletingOv = deletingParticleId === ov.id;
                    const isFeatBusy = featuringParticleId === ov.id;
                    return (
                      <div
                        key={ov.id}
                        className="flex items-center gap-3 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] p-3"
                      >
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-transparent p-1">
                          <img
                            src={ov.spriteUrl}
                            alt={ov.name}
                            crossOrigin="anonymous"
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="truncate text-[13px] font-semibold text-[var(--iqc-text)]">
                            {ov.name}
                          </div>
                          <div className="truncate text-[11px] text-[var(--iqc-accent-text)]">
                            {ov.subcategory
                              ? `${ov.category} • ${ov.subcategory}`
                              : ov.category}
                          </div>
                          <div className="text-[10px] text-[var(--iqc-text-muted)]">
                            {getCustomParticleMotionLabel(ov.motionPattern)}
                            {ov.includeSparkles ? ' • Sparkles' : ''}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col gap-1.5">
                          <button
                            type="button"
                            disabled={isFeatBusy}
                            onClick={async () => {
                              setFeaturingParticleId(ov.id);
                              setParticleError(null);
                              try {
                                await toggleCustomParticleFeatured(
                                  ov.id,
                                  ov.category,
                                  !ov.isFeatured
                                );
                                await loadSavedParticlesList();
                              } catch (err) {
                                setParticleError(
                                  err instanceof Error
                                    ? err.message
                                    : 'Failed to update featured status.'
                                );
                              } finally {
                                setFeaturingParticleId(null);
                              }
                            }}
                            className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-[8px] border px-2 text-[11px] font-semibold transition-colors ${
                              ov.isFeatured
                                ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                                : 'border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)] hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]'
                            }`}
                          >
                            {isFeatBusy ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Star
                                className={`h-3 w-3 ${ov.isFeatured ? 'fill-current' : ''}`}
                              />
                            )}
                            {ov.isFeatured ? 'Featured' : 'Feature'}
                          </button>

                          <button
                            type="button"
                            disabled={isDeletingOv}
                            onClick={() => void handleDeleteAdminParticle(ov)}
                            className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-[8px] border border-red-500/70 bg-red-600/90 px-2 text-[11px] font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
                          >
                            {isDeletingOv ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Trash2 className="h-3 w-3" />
                            )}
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
          </>
        )}
      </div>

      {/* Admin Move Category & Delete Confirmation Modals */}
      <TemplateCategoryMoveModal
        template={movingTemplate}
        onClose={() => setMovingTemplate(null)}
        onConfirmMove={handleConfirmMoveTemplate}
      />
      <TemplateDeleteConfirmModal
        template={deletingTemplate}
        onClose={() => setDeletingTemplate(null)}
        onConfirmDelete={handleConfirmDeleteTemplate}
      />
    </div>
  );
}
