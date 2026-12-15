import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Frame,
  Loader2,
  Lock,
  RectangleHorizontal,
  RectangleVertical,
  Smartphone,
  Sparkles,
  Upload,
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
} from '../utils/elementAnimationEngine';
import {
  CUSTOM_PARTICLE_MOTION_OPTIONS,
  getCustomParticleMotionLabel,
} from '../utils/motionEngine';
import { BUILTIN_PARTICLE_PRESETS } from '../utils/particlePresets';
import { AiParticleAgentPanel } from './overlays/AiParticleAgentPanel';
import {
  BUILTIN_PICTURE_FRAMES,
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
  detectMediaTypeFromFile,
  detectMediaTypeFromUrl,
} from '../utils/mediaUtils';
import {
  isSvgFrameFile,
  processCustomFrameImage,
  type ProcessedFrameImage,
} from '../utils/frameTransparency';
import {
  detectOrientationFromDimensions,
  probeMediaDimensions,
} from '../utils/aspectRatios';
import {
  TemplateCategoryMoveModal,
  TemplateDeleteConfirmModal,
} from './admin/TemplateManageModals';
import {
  AdminStudioHeader,
  type AdminStudioTab,
} from './admin/AdminStudioHeader';
import { AdminPublishedLibrary } from './admin/AdminPublishedLibrary';
import { AdminAnalyticsTab } from './admin/AdminAnalyticsTab';
import type { AdminLibraryCardItem } from './admin/AdminLibraryCard';
import {
  AdminAssetDropzone,
  AdminPublishButton,
} from './admin/AdminQuickUploadShell';

interface AdminUploaderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTemplateUploaded: (template: EviteTemplate) => void;
  onTemplateUpdated?: (template: EviteTemplate) => void;
  onTemplateDeleted?: (templateId: string) => void;
  isAdminSandboxEnabled?: boolean;
  onToggleAdminSandbox?: () => void;
  theme?: 'night' | 'paper';
  onToggleTheme?: () => void;
}

const FRAME_SHAPES: { id: CustomFramePhotoShape; label: string }[] = [
  { id: 'circle', label: 'Circle' },
  { id: 'oval', label: 'Oval' },
  { id: 'arch', label: 'Arch' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'heart', label: 'Heart' },
  { id: 'rectangle', label: 'Rectangle' },
];

const ASPECT_RATIO_OPTIONS: {
  id: AspectRatioMode;
  label: string;
  Icon: typeof RectangleVertical;
}[] = [
  { id: '5:7', label: '5:7 Invite', Icon: RectangleVertical },
  { id: '7:5', label: '7:5 Landscape', Icon: RectangleHorizontal },
  { id: '9:16', label: '9:16 Story', Icon: Smartphone },
];

export function AdminUploaderModal({
  isOpen,
  onClose,
  onTemplateUploaded,
  onTemplateUpdated,
  onTemplateDeleted,
  isAdminSandboxEnabled = true,
  onToggleAdminSandbox,
  theme = 'night',
  onToggleTheme,
}: AdminUploaderModalProps) {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminStudioTab>('templates');

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // ---------------- TEMPLATES TAB STATE ----------------
  const [templateSourceMode, setTemplateSourceMode] = useState<'upload' | 'ai'>('upload');
  const [templateAspectRatio, setTemplateAspectRatio] = useState<AspectRatioMode>('5:7');
  const [aiGeneratedUrl, setAiGeneratedUrl] = useState<string | null>(null);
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

  // Optional Pre-Attached Frame on Template
  const [attachFrameEnabled, setAttachFrameEnabled] = useState(false);
  const [frameChoice, setFrameChoice] = useState<'none' | PictureFramePresetId>('none');
  const [selectedSavedFrameUrl, setSelectedSavedFrameUrl] = useState<string | null>(null);
  const [templateFrameShape, setTemplateFrameShape] =
    useState<CustomFramePhotoShape>('circle');
  const [templateFrameMaskScale, setTemplateFrameMaskScale] = useState<number>(82);
  const [framePosition, setFramePosition] = useState<FramePosition>({
    x: 50,
    y: 38,
    width: 48,
    height: 42,
  });

  // Published templates list
  const [publishedTemplates, setPublishedTemplates] = useState<EviteTemplate[]>([]);
  const [loadingPublished, setLoadingPublished] = useState(false);
  const [featuringTemplateId, setFeaturingTemplateId] = useState<string | null>(null);
  const [deletingTemplateId, setDeletingTemplateId] = useState<string | null>(null);
  const [movingTemplate, setMovingTemplate] = useState<EviteTemplate | null>(null);
  const [deletingTemplate, setDeletingTemplate] = useState<EviteTemplate | null>(null);
  const [templateToast, setTemplateToast] = useState<string | null>(null);
  const [templateManageError, setTemplateManageError] = useState<string | null>(null);

  // ---------------- FRAMES TAB STATE ----------------
  const [savedAdminFrames, setSavedAdminFrames] = useState<SavedCustomFrame[]>([]);
  const [loadingFrames, setLoadingFrames] = useState(false);
  const [rawFrameFile, setRawFrameFile] = useState<File | null>(null);
  const [processedFrame, setProcessedFrame] = useState<ProcessedFrameImage | null>(null);
  const [processingFrame, setProcessingFrame] = useState(false);
  const [frameAutoRemoveBg, setFrameAutoRemoveBg] = useState(true);
  const [frameName, setFrameName] = useState('');
  const [frameCategory, setFrameCategory] = useState<StudioMainCategory>('Holidays');
  const [frameSubcategory, setFrameSubcategory] = useState<HolidaySubcategory | ''>('Christmas');
  const [frameShape, setFrameShape] = useState<CustomFramePhotoShape>('circle');
  const [frameMaskScale, setFrameMaskScale] = useState(82);
  const [frameFeatured, setFrameFeatured] = useState(false);
  const [uploadingFrame, setUploadingFrame] = useState(false);
  const [frameError, setFrameError] = useState<string | null>(null);
  const [frameToast, setFrameToast] = useState<string | null>(null);
  const [featuringFrameId, setFeaturingFrameId] = useState<string | null>(null);
  const [deletingFrameId, setDeletingFrameId] = useState<string | null>(null);
  const frameFileInputRef = useRef<HTMLInputElement>(null);

  // ---------------- ELEMENTS & STICKERS TAB STATE ----------------
  const [savedAdminElements, setSavedAdminElements] = useState<SavedCustomElement[]>([]);
  const [loadingElements, setLoadingElements] = useState(false);
  const [elementFile, setElementFile] = useState<File | null>(null);
  const [elementPreviewUrl, setElementPreviewUrl] = useState<string | null>(null);
  const [elementName, setElementName] = useState('');
  const [elementItemKind, setElementItemKind] = useState<CustomItemKind>('element');
  const [elementCategory, setElementCategory] =
    useState<Exclude<ElementMainCategory, 'Custom'>>('Holidays');
  const [elementSubcategory, setElementSubcategory] = useState<HolidaySubcategory | ''>('Christmas');
  const [elementDefaultAnim, setElementDefaultAnim] =
    useState<ElementAnimationPreset>('none');
  const [elementFeatured, setElementFeatured] = useState(false);
  const [elementAutoRemoveBg, setElementAutoRemoveBg] = useState(true);
  const [uploadingElement, setUploadingElement] = useState(false);
  const [elementError, setElementError] = useState<string | null>(null);
  const [elementToast, setElementToast] = useState<string | null>(null);
  const [featuringElementId, setFeaturingElementId] = useState<string | null>(null);
  const [deletingElementId, setDeletingElementId] = useState<string | null>(null);
  const elementFileInputRef = useRef<HTMLInputElement>(null);

  // ---------------- PARTICLE OVERLAYS TAB STATE ----------------
  const [particleSourceMode, setParticleSourceMode] = useState<'upload' | 'ai'>('upload');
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
  const [particleSubcategory, setParticleSubcategory] = useState<HolidaySubcategory | ''>('Christmas');
  const [particleFeatured, setParticleFeatured] = useState(false);
  const [particleAutoRemoveBg, setParticleAutoRemoveBg] = useState(true);
  const [uploadingParticle, setUploadingParticle] = useState(false);
  const [particleError, setParticleError] = useState<string | null>(null);
  const [particleToast, setParticleToast] = useState<string | null>(null);
  const [featuringParticleId, setFeaturingParticleId] = useState<string | null>(null);
  const [deletingParticleId, setDeletingParticleId] = useState<string | null>(null);
  const particleFileInputRef = useRef<HTMLInputElement>(null);

  // ---------------- LOADERS ----------------
  const loadPublishedList = useCallback(async () => {
    setLoadingPublished(true);
    setTemplateManageError(null);
    try {
      const list = await fetchPublishedTemplates();
      setPublishedTemplates(list);
    } catch (err) {
      setTemplateManageError(
        err instanceof Error ? err.message : 'Failed to load published templates.'
      );
    } finally {
      setLoadingPublished(false);
    }
  }, []);

  const loadSavedFramesList = useCallback(async () => {
    setLoadingFrames(true);
    try {
      const frames = await listSavedSupabaseCustomFrames();
      setSavedAdminFrames(frames);
    } finally {
      setLoadingFrames(false);
    }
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

  // Auth listener
  useEffect(() => {
    if (!isOpen) return;
    if (!supabase) {
      setCheckingAuth(false);
      return;
    }
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setUser(data.session?.user ?? null);
        setCheckingAuth(false);
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setUser(session?.user ?? null);
        setCheckingAuth(false);
      }
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [isOpen]);

  // Load all 4 libraries on open when signed in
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

  // Process custom frame image when file or auto-remove toggle changes
  useEffect(() => {
    if (!rawFrameFile) {
      setProcessedFrame(null);
      return;
    }
    let cancelled = false;
    setProcessingFrame(true);
    const shouldKnockout = !isSvgFrameFile(rawFrameFile) && frameAutoRemoveBg;
    void processCustomFrameImage(rawFrameFile, shouldKnockout)
      .then((res) => {
        if (!cancelled) {
          setProcessedFrame(res);
          if (res.detectedShape) setFrameShape(res.detectedShape);
        }
      })
      .catch(() => {
        if (!cancelled) setProcessedFrame(null);
      })
      .finally(() => {
        if (!cancelled) setProcessingFrame(false);
      });
    return () => {
      cancelled = true;
    };
  }, [rawFrameFile, frameAutoRemoveBg]);

  // Cleanup preview object URLs
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    return () => {
      if (elementPreviewUrl && elementPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(elementPreviewUrl);
      }
    };
  }, [elementPreviewUrl]);

  useEffect(() => {
    return () => {
      if (particlePreviewUrl && particlePreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(particlePreviewUrl);
      }
    };
  }, [particlePreviewUrl]);

  // ---------------- AUTH HANDLERS ----------------
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthLoading(true);
    setAuthError(null);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setAuthError(error.message);
    } else {
      setPassword('');
    }
    setAuthLoading(false);
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
  };

  // ---------------- TEMPLATE HANDLERS ----------------
  const handlePickTemplateFile = (picked: File) => {
    if (previewUrl && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    const nextPreview = URL.createObjectURL(picked);
    setFile(picked);
    setAiGeneratedUrl(null);
    setPreviewUrl(nextPreview);
    setUploadError(null);
    setUploadSuccess(null);
    if (!name.trim()) {
      const cleaned = picked.name
        .replace(/\.[^.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .trim();
      setName(cleaned);
    }
    // Auto-detect 7:5 Landscape vs 5:7 / 9:16 from uploaded media dimensions
    const mediaType = detectMediaTypeFromFile(picked);
    void probeMediaDimensions(nextPreview, mediaType).then((dims) => {
      if (!dims) return;
      const detected = detectOrientationFromDimensions(
        dims.width,
        dims.height,
        templateAspectRatio
      );
      setTemplateAspectRatio(detected);
    });
  };

  const handleClearTemplateFile = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setAiGeneratedUrl(null);
    setPreviewUrl(null);
    setUploadError(null);
    setUploadSuccess(null);
    if (bgFileInputRef.current) bgFileInputRef.current.value = '';
  };

  const handlePublishTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setUploadError('Please enter a template name.');
      return;
    }
    if (templateSourceMode === 'upload' && !file) {
      setUploadError('Please upload a background image, GIF, or video.');
      return;
    }
    if (templateSourceMode === 'ai' && !aiGeneratedUrl) {
      setUploadError('Please generate an AI background first.');
      return;
    }

    setUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const frameInput =
        attachFrameEnabled && frameChoice !== 'none'
          ? {
              defaultFrameId: frameChoice,
              customFrameUrl:
                frameChoice === 'custom' ? selectedSavedFrameUrl : null,
              frameShape: frameChoice === 'custom' ? templateFrameShape : null,
              frameMaskScale:
                frameChoice === 'custom' ? templateFrameMaskScale : null,
              framePosition,
            }
          : {};

      const created =
        templateSourceMode === 'ai' && aiGeneratedUrl
          ? await publishTemplateUrl({
              name: name.trim(),
              category,
              subcategory: category === 'Holidays' && subcategory ? subcategory : null,
              isFeatured,
              imageUrl: aiGeneratedUrl,
              defaultTextColor,
              defaultFontStyle,
              defaultLayout,
              aspectRatio: templateAspectRatio,
              ...frameInput,
            })
          : await uploadAdminTemplate({
              name: name.trim(),
              category,
              subcategory: category === 'Holidays' && subcategory ? subcategory : null,
              isFeatured,
              defaultTextColor,
              defaultFontStyle,
              defaultLayout,
              aspectRatio: templateAspectRatio,
              file: file!,
              ...frameInput,
            });

      onTemplateUploaded(created);
      setUploadSuccess(`Published "${created.name}" (${templateAspectRatio}) to Studio!`);
      setTemplateToast(`Published "${created.name}" to ${created.category}`);
      // Reset form cleanly
      setName('');
      setIsFeatured(false);
      handleClearTemplateFile();
      setAttachFrameEnabled(false);
      setFrameChoice('none');
      setSelectedSavedFrameUrl(null);
      void loadPublishedList();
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
    setTemplateManageError(null);
    const updated = await updateTemplateCategory(
      template.id,
      nextCategory,
      nextSubcategory
    );
    setPublishedTemplates((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t))
    );
    onTemplateUpdated?.(updated);
    setTemplateToast(
      nextSubcategory
        ? `Moved "${updated.name}" to ${nextCategory} › ${nextSubcategory}`
        : `Moved "${updated.name}" to ${nextCategory}`
    );
  };

  const handleConfirmDeleteTemplate = async (template: EviteTemplate) => {
    setDeletingTemplateId(template.id);
    setTemplateManageError(null);
    try {
      await deleteAdminTemplate(template);
      setPublishedTemplates((prev) => prev.filter((t) => t.id !== template.id));
      onTemplateDeleted?.(template.id);
      setTemplateToast(`Deleted "${template.name}" permanently`);
      void loadPublishedList();
    } catch (err) {
      setTemplateManageError(
        err instanceof Error ? err.message : 'Failed to delete template.'
      );
      throw err;
    } finally {
      setDeletingTemplateId(null);
    }
  };

  // ---------------- FRAME HANDLERS ----------------
  const handlePickFrameFile = (picked: File) => {
    setRawFrameFile(picked);
    setFrameError(null);
    setFrameToast(null);
    if (!frameName.trim()) {
      const cleaned = picked.name
        .replace(/\.[^.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .trim();
      setFrameName(cleaned);
    }
  };

  const handleClearFrameFile = () => {
    setRawFrameFile(null);
    setProcessedFrame(null);
    if (frameFileInputRef.current) frameFileInputRef.current.value = '';
  };

  const handlePublishFrame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawFrameFile || !processedFrame) {
      setFrameError('Please upload a frame image first.');
      return;
    }
    if (!frameName.trim()) {
      setFrameError('Please enter a frame name.');
      return;
    }
    setUploadingFrame(true);
    setFrameError(null);
    try {
      const resBlob = await fetch(processedFrame.dataUrl).then((r) => r.blob());
      const isSvg = isSvgFrameFile(rawFrameFile);
      const saved = await saveAdminCustomFrame(
        resBlob,
        frameName.trim(),
        isSvg ? 'svg' : 'png',
        isSvg ? 'image/svg+xml' : 'image/png',
        frameShape,
        frameMaskScale,
        frameCategory,
        frameCategory === 'Holidays' && frameSubcategory ? frameSubcategory : null,
        frameFeatured
      );
      setFrameToast(`Published frame "${saved.name}" to Studio!`);
      setFrameName('');
      setFrameFeatured(false);
      handleClearFrameFile();
      await loadSavedFramesList();
    } catch (err) {
      setFrameError(err instanceof Error ? err.message : 'Failed to publish frame.');
    } finally {
      setUploadingFrame(false);
    }
  };

  // ---------------- ELEMENT / STICKER HANDLERS ----------------
  const handlePickElementFile = (picked: File) => {
    if (elementPreviewUrl && elementPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(elementPreviewUrl);
    }
    setElementFile(picked);
    setElementPreviewUrl(URL.createObjectURL(picked));
    setElementError(null);
    setElementToast(null);
    if (!elementName.trim()) {
      const cleaned = picked.name
        .replace(/\.[^.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .trim();
      setElementName(cleaned);
    }
  };

  const handleClearElementFile = () => {
    if (elementPreviewUrl && elementPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(elementPreviewUrl);
    }
    setElementFile(null);
    setElementPreviewUrl(null);
    if (elementFileInputRef.current) elementFileInputRef.current.value = '';
  };

  const handlePublishElement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!elementFile) {
      setElementError('Please upload an element or sticker file.');
      return;
    }
    if (!elementName.trim()) {
      setElementError('Please enter an asset name.');
      return;
    }
    setUploadingElement(true);
    setElementError(null);
    try {
      const mediaType = detectElementMediaType(elementFile);
      let processedDataUrl: string | undefined;
      if (mediaType === 'image' && elementAutoRemoveBg) {
        const processed = await processCustomFrameImage(elementFile, true);
        processedDataUrl = processed.dataUrl;
      }
      const saved = await saveAdminCustomElement({
        name: elementName.trim(),
        file: processedDataUrl ? undefined : elementFile,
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
      setElementToast(
        `Published ${saved.itemKind === 'sticker' ? 'sticker' : 'element'} "${saved.name}"!`
      );
      setElementName('');
      setElementFeatured(false);
      handleClearElementFile();
      await loadSavedElementsList();
    } catch (err) {
      setElementError(
        err instanceof Error ? err.message : 'Failed to publish element.'
      );
    } finally {
      setUploadingElement(false);
    }
  };

  // ---------------- PARTICLE OVERLAY HANDLERS ----------------
  const handlePickParticleFile = (picked: File) => {
    if (particlePreviewUrl && particlePreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(particlePreviewUrl);
    }
    setParticleFile(picked);
    setParticlePreviewUrl(URL.createObjectURL(picked));
    setParticleError(null);
    setParticleToast(null);
    if (!particleName.trim()) {
      const cleaned = picked.name
        .replace(/\.[^.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .trim();
      setParticleName(cleaned);
    }
  };

  const handleClearParticleFile = () => {
    if (particlePreviewUrl && particlePreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(particlePreviewUrl);
    }
    setParticleFile(null);
    setParticlePreviewUrl(null);
    if (particleFileInputRef.current) particleFileInputRef.current.value = '';
  };

  const handlePublishParticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!particleFile) {
      setParticleError('Please upload a particle sprite image.');
      return;
    }
    if (!particleName.trim()) {
      setParticleError('Please enter a particle overlay name.');
      return;
    }
    setUploadingParticle(true);
    setParticleError(null);
    try {
      let processedDataUrl: string | undefined;
      if (!isSvgFrameFile(particleFile) && particleAutoRemoveBg) {
        const processed = await processCustomFrameImage(particleFile, true);
        processedDataUrl = processed.dataUrl;
      }
      const saved = await saveAdminCustomParticleOverlay({
        name: particleName.trim(),
        file: processedDataUrl ? undefined : particleFile,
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
      setParticleToast(`Published particle overlay "${saved.name}"!`);
      setParticleName('');
      setParticleFeatured(false);
      handleClearParticleFile();
      await loadSavedParticlesList();
    } catch (err) {
      setParticleError(
        err instanceof Error ? err.message : 'Failed to publish particle overlay.'
      );
    } finally {
      setUploadingParticle(false);
    }
  };

  // ---------------- MAPPED LIBRARY ITEMS ----------------
  const templateLibraryItems = useMemo<AdminLibraryCardItem[]>(
    () =>
      publishedTemplates.map((tpl) => ({
        id: tpl.id,
        name: tpl.name,
        previewUrl: tpl.imageUrl,
        mediaKind: detectMediaTypeFromUrl(tpl.imageUrl, tpl.mediaType),
        category: tpl.category,
        subcategory: tpl.subcategory,
        aspectRatio: tpl.aspectRatio ?? '5:7',
        isFeatured: tpl.isFeatured === true,
      })),
    [publishedTemplates]
  );

  const frameLibraryItems = useMemo<AdminLibraryCardItem[]>(
    () =>
      savedAdminFrames.map((fr) => ({
        id: fr.id,
        name: fr.name,
        previewUrl: fr.imageUrl,
        mediaKind: 'image',
        category: fr.category || 'Custom',
        subcategory: fr.subcategory,
        badgeText: fr.defaultShape,
        isFeatured: fr.isFeatured === true,
        isTransparentAsset: true,
      })),
    [savedAdminFrames]
  );

  const elementLibraryItems = useMemo<AdminLibraryCardItem[]>(
    () =>
      savedAdminElements.map((el) => ({
        id: el.id,
        name: el.name,
        previewUrl: el.elementUrl,
        mediaKind:
          el.mediaType === 'video' ? 'video' : el.mediaType === 'gif' ? 'gif' : 'image',
        category: el.category,
        subcategory: el.subcategory,
        badgeText: el.itemKind === 'sticker' ? 'Sticker' : 'Element',
        isFeatured: el.isFeatured === true,
        isTransparentAsset: true,
      })),
    [savedAdminElements]
  );

  const particleLibraryItems = useMemo<AdminLibraryCardItem[]>(() => {
    const customItems: AdminLibraryCardItem[] = savedAdminParticles.map((ov) => ({
      id: ov.id,
      name: ov.name,
      previewUrl: ov.spriteUrl,
      mediaKind: 'image',
      category: ov.category,
      subcategory: ov.subcategory,
      badgeText: getCustomParticleMotionLabel(ov.motionPattern),
      isFeatured: ov.isFeatured === true,
      isBuiltIn: false,
      isTransparentAsset: true,
    }));

    const builtInItems: AdminLibraryCardItem[] = BUILTIN_PARTICLE_PRESETS.map(
      (preset) => ({
        id: `builtin-${preset.id}`,
        name: preset.name,
        previewUrl: '',
        svgPreview: preset.svgPreview,
        mediaKind: 'image',
        category: preset.category,
        subcategory: preset.subcategory,
        badgeText:
          preset.motionMode === 'rise'
            ? 'Rise'
            : preset.motionMode === 'float'
              ? 'Float'
              : 'Fall',
        isFeatured: false,
        isBuiltIn: true,
        isTransparentAsset: true,
      })
    );

    return [...customItems, ...builtInItems];
  }, [savedAdminParticles]);

  if (!isOpen) return null;

  const activeTemplatePreviewMedia = file
    ? detectMediaTypeFromFile(file)
    : previewUrl
      ? detectMediaTypeFromUrl(previewUrl)
      : 'image';

  const activeElementPreviewMedia = elementFile
    ? detectElementMediaType(elementFile) === 'video'
      ? 'video'
      : detectElementMediaType(elementFile) === 'gif'
        ? 'gif'
        : 'image'
    : 'image';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-uploader-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 backdrop-blur-xs sm:p-5"
    >
      <div
        className={`relative flex max-h-[94vh] w-full flex-col overflow-hidden rounded-[24px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-bg)] shadow-[var(--iqc-shadow-panel)] ${
          user ? 'max-w-[1240px]' : 'max-w-[500px]'
        }`}
      >
        <AdminStudioHeader
          isAuthenticated={Boolean(user)}
          userEmail={user?.email}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          tabCounts={{
            templates: publishedTemplates.length,
            frames: savedAdminFrames.length,
            elements: savedAdminElements.length,
            particles: BUILTIN_PARTICLE_PRESETS.length + savedAdminParticles.length,
          }}
          isAdminSandboxEnabled={isAdminSandboxEnabled}
          onToggleAdminSandbox={onToggleAdminSandbox}
          theme={theme}
          onToggleTheme={onToggleTheme}
          onSignOut={() => void handleSignOut()}
          onClose={onClose}
        />

        <div className="flex-1 overflow-y-auto p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
          {!isSupabaseConfigured ? (
            <div className="rounded-[16px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] p-4 text-[13.5px] text-[var(--iqc-oxblood-text)]">
              Supabase environment variables are not configured. Set{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>{' '}
              in your environment to use Admin Studio.
            </div>
          ) : checkingAuth ? (
            <div className="flex items-center justify-center gap-2 py-12 text-[14px] text-[var(--iqc-text-muted)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--iqc-accent-text)]" />
              Checking admin session...
            </div>
          ) : !user ? (
            /* Sign-In Screen */
            <form onSubmit={handleSignIn} className="space-y-4 py-2">
              <div className="rounded-[14px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)]/50 p-3.5 text-[13px] leading-relaxed text-[var(--iqc-text)]">
                Sign in with your Supabase Auth owner account to publish templates,
                frames, elements, and animated particle overlays directly to the studio.
              </div>

              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1.5 block text-[13px] font-semibold text-[var(--iqc-text)]"
                >
                  Admin email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@yourdomain.com"
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3.5 text-[14px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] focus:border-[var(--iqc-accent)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-[13px] font-semibold text-[var(--iqc-text)]"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3.5 text-[14px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] focus:border-[var(--iqc-accent)] focus:outline-none"
                />
              </div>

              {authError && (
                <div
                  role="alert"
                  className="rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3.5 py-2.5 text-[13px] text-[var(--iqc-oxblood-text)]"
                >
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--iqc-accent)] px-4 text-[14.5px] font-bold text-[var(--iqc-on-accent)] shadow-[var(--iqc-shadow-cta)] transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-70"
              >
                {authLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                {authLoading ? 'Signing in...' : 'Sign In to Admin Studio'}
              </button>
            </form>
          ) : activeTab === 'analytics' ? (
            /* Authenticated Admin-Only Analytics & Activity Dashboard */
            <AdminAnalyticsTab />
          ) : (
            /* Authenticated Two-Column Admin Studio Dashboard */
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* LEFT COLUMN (~40% / 5 cols): Quick Upload (3-Step Vertical Flow) */}
              <div className="lg:col-span-5">
                {activeTab === 'templates' && (
                  <form
                    onSubmit={handlePublishTemplate}
                    className="space-y-4 rounded-[20px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4 sm:p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="font-iqc-display text-[17px] font-semibold text-[var(--iqc-text)]">
                          Quick Upload · Template
                        </h3>
                        <p className="text-[11.5px] text-[var(--iqc-text-muted)]">
                          Publish a background image, GIF, or looping video
                        </p>
                      </div>
                      <div className="inline-flex rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-0.5">
                        <button
                          type="button"
                          onClick={() => setTemplateSourceMode('upload')}
                          className={`inline-flex min-h-[34px] items-center gap-1 rounded-[8px] px-2.5 text-[11.5px] font-semibold transition-colors ${
                            templateSourceMode === 'upload'
                              ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                              : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                          }`}
                        >
                          <Upload className="h-3 w-3" />
                          File
                        </button>
                        <button
                          type="button"
                          onClick={() => setTemplateSourceMode('ai')}
                          className={`inline-flex min-h-[34px] items-center gap-1 rounded-[8px] px-2.5 text-[11.5px] font-semibold transition-colors ${
                            templateSourceMode === 'ai'
                              ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                              : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                          }`}
                        >
                          <Sparkles className="h-3 w-3" />
                          AI
                        </button>
                      </div>
                    </div>

                    {/* Step 1: Upload or AI Generate */}
                    {templateSourceMode === 'upload' ? (
                      <AdminAssetDropzone
                        label="Upload Background File"
                        helperText="PNG, JPG, WebP, GIF, MP4, or WebM"
                        accept="image/*,video/mp4,video/webm,video/quicktime,video/ogg"
                        inputRef={bgFileInputRef}
                        previewUrl={previewUrl}
                        previewKind={activeTemplatePreviewMedia}
                        fileName={file?.name}
                        fileSizeBytes={file?.size}
                        onSelectFile={handlePickTemplateFile}
                        onClearFile={handleClearTemplateFile}
                      />
                    ) : (
                      <div className="space-y-2.5 rounded-[14px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-input-bg)]/60 p-3">
                        <span className="block text-[12px] font-bold uppercase tracking-[0.07em] text-[var(--iqc-accent-text)]">
                          Step 1 · Generate AI Background ({templateAspectRatio})
                        </span>
                        <AiBackgroundGenerator
                          mode="admin"
                          unlimited
                          aspectRatio={templateAspectRatio}
                          onGenerated={(url: string, suggested: string) => {
                            setAiGeneratedUrl(url);
                            setPreviewUrl(url);
                            if (!name.trim() && suggested) setName(suggested);
                          }}
                        />
                        {aiGeneratedUrl && (
                          <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[var(--iqc-teal-border)] bg-[var(--iqc-teal-bg)] px-2.5 py-1.5 text-[11.5px] font-semibold text-[var(--iqc-teal-text)]">
                            <span className="inline-flex items-center gap-1.5">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              AI Background Ready
                            </span>
                            <button
                              type="button"
                              onClick={handleClearTemplateFile}
                              className="underline"
                            >
                              Clear
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Step 2: Template Details */}
                    <div className="space-y-3 border-t border-[var(--iqc-divider)] pt-3">
                      <span className="block text-[11px] font-bold uppercase tracking-[0.07em] text-[var(--iqc-text-muted)]">
                        Step 2 · Template Details
                      </span>

                      <div>
                        <label
                          htmlFor="admin-tpl-name"
                          className="mb-1 block text-[12.5px] font-semibold text-[var(--iqc-text)]"
                        >
                          Template Name
                        </label>
                        <input
                          id="admin-tpl-name"
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g., Golden Botanical Wedding"
                          className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[13.5px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] focus:border-[var(--iqc-accent)] focus:outline-none"
                        />
                      </div>

                      {/* Side-by-side Category & Conditional Holiday Sub-Category */}
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="admin-tpl-category"
                            className="mb-1 block text-[12px] font-semibold text-[var(--iqc-text)]"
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
                            className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[13px] text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none"
                          >
                            {STUDIO_MAIN_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>

                        {category === 'Holidays' && (
                          <div>
                            <label
                              htmlFor="admin-tpl-subcategory"
                              className="mb-1 block text-[12px] font-semibold text-[var(--iqc-text)]"
                            >
                              Holiday Sub-Category
                            </label>
                            <select
                              id="admin-tpl-subcategory"
                              value={subcategory}
                              onChange={(e) =>
                                setSubcategory(e.target.value as HolidaySubcategory | '')
                              }
                              className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[13px] text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none"
                            >
                              <optgroup label="Major Holidays">
                                {MAJOR_HOLIDAY_SUBCATEGORIES.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label="Minor & Seasonal">
                                {MINOR_HOLIDAY_SUBCATEGORIES.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </optgroup>
                            </select>
                          </div>
                        )}
                      </div>

                      {/* 3-Way Canvas Aspect Ratio Pill Toggle */}
                      <div>
                        <span className="mb-1.5 block text-[12px] font-semibold text-[var(--iqc-text)]">
                          Canvas Aspect Ratio
                        </span>
                        <div
                          role="radiogroup"
                          aria-label="Template canvas aspect ratio"
                          className="grid grid-cols-3 gap-1.5 rounded-[12px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1"
                        >
                          {ASPECT_RATIO_OPTIONS.map(({ id, label, Icon }) => {
                            const active = templateAspectRatio === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                data-admin-aspect-pill={id}
                                onClick={() => setTemplateAspectRatio(id)}
                                className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-[9px] px-1.5 py-1 text-[11px] font-semibold transition-colors ${
                                  active
                                    ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-xs'
                                    : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                                }`}
                              >
                                <Icon className="h-3.5 w-3.5" />
                                <span className="truncate">{label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Compact Default Typography Row */}
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label
                            htmlFor="admin-tpl-font"
                            className="mb-1 block text-[11.5px] font-medium text-[var(--iqc-text-muted)]"
                          >
                            Default Font
                          </label>
                          <select
                            id="admin-tpl-font"
                            value={defaultFontStyle}
                            onChange={(e) =>
                              setDefaultFontStyle(e.target.value as FontStyle)
                            }
                            className="min-h-[40px] w-full rounded-[9px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2 text-[12px] text-[var(--iqc-text)]"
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
                            className="mb-1 block text-[11.5px] font-medium text-[var(--iqc-text-muted)]"
                          >
                            Layout
                          </label>
                          <select
                            id="admin-tpl-layout"
                            value={defaultLayout}
                            onChange={(e) =>
                              setDefaultLayout(e.target.value as TextLayoutPreset)
                            }
                            className="min-h-[40px] w-full rounded-[9px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2 text-[12px] text-[var(--iqc-text)]"
                          >
                            <option value="classic">Classic</option>
                            <option value="editorial-split">Editorial</option>
                            <option value="modern-left">Modern Left</option>
                            <option value="arched-header">Arched</option>
                            <option value="ticket">Ticket</option>
                            <option value="top-bottom-split">Top &amp; Bottom</option>
                            <option value="monogram-crest">Monogram</option>
                            <option value="asymmetric-cascade">Cascade</option>
                            <option value="bold-poster-stack">Poster</option>
                            <option value="ribbon-badge">Ribbon</option>
                          </select>
                        </div>
                        <div>
                          <label
                            htmlFor="admin-tpl-color"
                            className="mb-1 block text-[11.5px] font-medium text-[var(--iqc-text-muted)]"
                          >
                            Text Color
                          </label>
                          <div className="flex min-h-[40px] items-center gap-1.5 rounded-[9px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2">
                            <input
                              id="admin-tpl-color"
                              type="color"
                              value={defaultTextColor}
                              onChange={(e) => setDefaultTextColor(e.target.value)}
                              className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent"
                            />
                            <span className="truncate font-mono text-[11px] text-[var(--iqc-text)]">
                              {defaultTextColor.toUpperCase()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Clean Toggle Switches: Feature in Spotlight & Attach Custom Frame */}
                      <div className="space-y-2 pt-0.5">
                        <label className="flex min-h-[42px] cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 px-3 py-2 text-[12.5px] font-medium text-[var(--iqc-text)]">
                          <span>Feature in Spotlight</span>
                          <input
                            type="checkbox"
                            checked={isFeatured}
                            onChange={(e) => setIsFeatured(e.target.checked)}
                            className="h-4 w-4 accent-[var(--iqc-accent)]"
                          />
                        </label>

                        <label className="flex min-h-[42px] cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 px-3 py-2 text-[12.5px] font-medium text-[var(--iqc-text)]">
                          <span className="inline-flex items-center gap-1.5">
                            <Frame className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                            Attach Custom Frame
                          </span>
                          <input
                            type="checkbox"
                            checked={attachFrameEnabled}
                            onChange={(e) => {
                              setAttachFrameEnabled(e.target.checked);
                              if (!e.target.checked) {
                                setFrameChoice('none');
                                setSelectedSavedFrameUrl(null);
                              }
                            }}
                            className="h-4 w-4 accent-[var(--iqc-accent)]"
                          />
                        </label>
                      </div>

                      {/* Expanded Frame Picker when Attach Custom Frame is ON */}
                      {attachFrameEnabled && (
                        <div className="space-y-2.5 rounded-[12px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-input-bg)] p-3">
                          <select
                            aria-label="Choose pre-attached frame"
                            value={
                              frameChoice === 'custom' && selectedSavedFrameUrl
                                ? `saved:${selectedSavedFrameUrl}`
                                : frameChoice
                            }
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val.startsWith('saved:')) {
                                const url = val.slice(6);
                                const match = savedAdminFrames.find(
                                  (f) => f.imageUrl === url
                                );
                                setFrameChoice('custom');
                                setSelectedSavedFrameUrl(url);
                                if (match) {
                                  setTemplateFrameShape(match.defaultShape);
                                  setTemplateFrameMaskScale(match.photoMaskScale ?? 82);
                                }
                              } else {
                                setFrameChoice(val as 'none' | PictureFramePresetId);
                                setSelectedSavedFrameUrl(null);
                              }
                            }}
                            className="min-h-[40px] w-full rounded-[9px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[12.5px] text-[var(--iqc-text)]"
                          >
                            <option value="none">Select a frame...</option>
                            {savedAdminFrames.length > 0 && (
                              <optgroup label="Saved Custom Frames">
                                {savedAdminFrames.map((sf) => (
                                  <option key={sf.id} value={`saved:${sf.imageUrl}`}>
                                    ★ {sf.name}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            <optgroup label="Built-In Frames">
                              {BUILTIN_PICTURE_FRAMES.map((bf) => (
                                <option key={bf.id} value={bf.id}>
                                  {bf.label}
                                </option>
                              ))}
                            </optgroup>
                          </select>

                          {frameChoice !== 'none' && (
                            <div className="grid grid-cols-2 gap-2 text-[11px]">
                              <TouchSlider
                                id="admin-frame-x"
                                label="Frame X"
                                value={framePosition.x}
                                min={15}
                                max={85}
                                step={1}
                                valueLabel={`${framePosition.x}%`}
                                onChange={(x) =>
                                  setFramePosition((p) => ({ ...p, x }))
                                }
                              />
                              <TouchSlider
                                id="admin-frame-y"
                                label="Frame Y"
                                value={framePosition.y}
                                min={15}
                                max={85}
                                step={1}
                                valueLabel={`${framePosition.y}%`}
                                onChange={(y) =>
                                  setFramePosition((p) => ({ ...p, y }))
                                }
                              />
                            </div>
                          )}

                          {frameChoice !== 'none' && previewUrl && (
                            <div className="relative mx-auto aspect-[5/7] w-28 overflow-hidden rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-surface-stage)]">
                              <img
                                src={previewUrl}
                                alt="Template with frame preview"
                                className="h-full w-full object-cover"
                              />
                              <div
                                style={{
                                  left: `${framePosition.x}%`,
                                  top: `${framePosition.y}%`,
                                  width: `${framePosition.width}%`,
                                  height: `${framePosition.height}%`,
                                  transform: 'translate(-50%, -50%)',
                                  borderRadius: getCustomFrameBorderRadius(
                                    templateFrameShape
                                  ),
                                }}
                                className="pointer-events-none absolute flex items-center justify-center overflow-hidden border border-dashed border-[#F3D89B]/80"
                              >
                                {frameChoice === 'custom' && selectedSavedFrameUrl ? (
                                  <img
                                    src={selectedSavedFrameUrl}
                                    alt="Attached frame"
                                    className="h-full w-full object-contain"
                                  />
                                ) : (
                                  (() => {
                                    const def = getPictureFrameDef(frameChoice);
                                    return def ? (
                                      <svg
                                        viewBox={def.viewBox}
                                        className="h-full w-full"
                                        dangerouslySetInnerHTML={{
                                          __html: def.svgOverlay,
                                        }}
                                      />
                                    ) : null;
                                  })()
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {uploadError && (
                      <div
                        role="alert"
                        className="rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 py-2 text-[12.5px] text-[var(--iqc-oxblood-text)]"
                      >
                        {uploadError}
                      </div>
                    )}
                    {uploadSuccess && (
                      <div
                        role="status"
                        className="flex items-center gap-2 rounded-[10px] border border-[var(--iqc-teal-border)] bg-[var(--iqc-teal-bg)] px-3 py-2 text-[12.5px] font-medium text-[var(--iqc-teal-text)]"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        {uploadSuccess}
                      </div>
                    )}

                    <AdminPublishButton
                      label="Publish to Studio"
                      loadingLabel="Publishing Template..."
                      loading={uploading}
                    />
                  </form>
                )}

                {activeTab === 'frames' && (
                  <form
                    onSubmit={handlePublishFrame}
                    className="space-y-4 rounded-[20px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4 sm:p-5"
                  >
                    <div>
                      <h3 className="font-iqc-display text-[17px] font-semibold text-[var(--iqc-text)]">
                        Quick Upload · Picture Frame
                      </h3>
                      <p className="text-[11.5px] text-[var(--iqc-text-muted)]">
                        Auto-transparent decorative frame saved to{' '}
                        <code>public.custom_frames</code>
                      </p>
                    </div>

                    <AdminAssetDropzone
                      label="Upload Custom Frame"
                      helperText="PNG, JPG, WebP, or SVG (auto background knockout)"
                      accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
                      inputRef={frameFileInputRef}
                      previewUrl={processedFrame?.dataUrl ?? null}
                      fileName={
                        processingFrame ? 'Removing solid background...' : rawFrameFile?.name
                      }
                      fileSizeBytes={rawFrameFile?.size}
                      isTransparentPreview
                      onSelectFile={handlePickFrameFile}
                      onClearFile={handleClearFrameFile}
                    />

                    <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--iqc-text-muted)]">
                      <input
                        type="checkbox"
                        checked={frameAutoRemoveBg}
                        onChange={(e) => setFrameAutoRemoveBg(e.target.checked)}
                        className="h-4 w-4 accent-[var(--iqc-accent)]"
                      />
                      <span>Auto-remove solid background (transparent cutout)</span>
                    </label>

                    <div className="space-y-3 border-t border-[var(--iqc-divider)] pt-3">
                      <span className="block text-[11px] font-bold uppercase tracking-[0.07em] text-[var(--iqc-text-muted)]">
                        Step 2 · Frame Details
                      </span>

                      <input
                        type="text"
                        required
                        value={frameName}
                        onChange={(e) => setFrameName(e.target.value)}
                        placeholder="Frame name (e.g., Gold Laurel Wreath)"
                        className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[13.5px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] focus:border-[var(--iqc-accent)] focus:outline-none"
                      />

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <select
                          aria-label="Frame category"
                          value={frameCategory}
                          onChange={(e) => {
                            const next = e.target.value as StudioMainCategory;
                            setFrameCategory(next);
                            if (next !== 'Holidays') setFrameSubcategory('');
                            else if (!frameSubcategory) setFrameSubcategory('Christmas');
                          }}
                          className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[13px] text-[var(--iqc-text)]"
                        >
                          {STUDIO_MAIN_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>

                        {frameCategory === 'Holidays' && (
                          <select
                            aria-label="Frame holiday sub-category"
                            value={frameSubcategory}
                            onChange={(e) =>
                              setFrameSubcategory(
                                e.target.value as HolidaySubcategory | ''
                              )
                            }
                            className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[13px] text-[var(--iqc-text)]"
                          >
                            <optgroup label="Major Holidays">
                              {MAJOR_HOLIDAY_SUBCATEGORIES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="Minor & Seasonal">
                              {MINOR_HOLIDAY_SUBCATEGORIES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </optgroup>
                          </select>
                        )}
                      </div>

                      <div>
                        <span className="mb-1.5 block text-[12px] font-semibold text-[var(--iqc-text)]">
                          Inner Photo Cutout Shape
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {FRAME_SHAPES.map((sh) => (
                            <button
                              key={sh.id}
                              type="button"
                              onClick={() => setFrameShape(sh.id)}
                              className={`min-h-[38px] rounded-[9px] border px-2 text-[12px] font-semibold transition-colors ${
                                frameShape === sh.id
                                  ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                                  : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)]'
                              }`}
                            >
                              {sh.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <TouchSlider
                        id="admin-custom-frame-mask-scale"
                        label="Inner photo mask scale"
                        value={frameMaskScale}
                        min={50}
                        max={100}
                        step={2}
                        valueLabel={`${frameMaskScale}%`}
                        onChange={setFrameMaskScale}
                      />

                      <label className="flex min-h-[42px] cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 px-3 py-2 text-[12.5px] font-medium text-[var(--iqc-text)]">
                        <span>Feature in Spotlight</span>
                        <input
                          type="checkbox"
                          checked={frameFeatured}
                          onChange={(e) => setFrameFeatured(e.target.checked)}
                          className="h-4 w-4 accent-[var(--iqc-accent)]"
                        />
                      </label>
                    </div>

                    {frameError && (
                      <div
                        role="alert"
                        className="rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 py-2 text-[12.5px] text-[var(--iqc-oxblood-text)]"
                      >
                        {frameError}
                      </div>
                    )}

                    <AdminPublishButton
                      label="Publish Frame to Studio"
                      loadingLabel="Publishing Frame..."
                      loading={uploadingFrame || processingFrame}
                    />
                  </form>
                )}

                {activeTab === 'elements' && (
                  <form
                    onSubmit={handlePublishElement}
                    className="space-y-4 rounded-[20px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4 sm:p-5"
                  >
                    <div>
                      <h3 className="font-iqc-display text-[17px] font-semibold text-[var(--iqc-text)]">
                        Quick Upload · Element or Sticker
                      </h3>
                      <p className="text-[11.5px] text-[var(--iqc-text-muted)]">
                        Borderless graphic saved to <code>public.custom_elements</code>
                      </p>
                    </div>

                    <AdminAssetDropzone
                      label="Upload Element / Sticker"
                      helperText="SVG, PNG, WebP, animated GIF, or WebM/MP4"
                      accept=".svg,.png,.webp,.gif,.webm,.mp4,.jpg,.jpeg,image/*,video/webm,video/mp4"
                      inputRef={elementFileInputRef}
                      previewUrl={elementPreviewUrl}
                      previewKind={activeElementPreviewMedia}
                      fileName={elementFile?.name}
                      fileSizeBytes={elementFile?.size}
                      isTransparentPreview
                      onSelectFile={handlePickElementFile}
                      onClearFile={handleClearElementFile}
                    />

                    <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--iqc-text-muted)]">
                      <input
                        type="checkbox"
                        checked={elementAutoRemoveBg}
                        onChange={(e) => setElementAutoRemoveBg(e.target.checked)}
                        className="h-4 w-4 accent-[var(--iqc-accent)]"
                      />
                      <span>Auto-remove solid background on static PNG/JPG</span>
                    </label>

                    <div className="space-y-3 border-t border-[var(--iqc-divider)] pt-3">
                      <span className="block text-[11px] font-bold uppercase tracking-[0.07em] text-[var(--iqc-text-muted)]">
                        Step 2 · Asset Details
                      </span>

                      <div className="grid grid-cols-2 gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1">
                        {(['element', 'sticker'] as const).map((k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setElementItemKind(k)}
                            className={`min-h-[38px] rounded-[8px] text-[12.5px] font-semibold transition-colors ${
                              elementItemKind === k
                                ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                                : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                            }`}
                          >
                            {k === 'element' ? 'Element' : 'Sticker'}
                          </button>
                        ))}
                      </div>

                      <input
                        type="text"
                        required
                        value={elementName}
                        onChange={(e) => setElementName(e.target.value)}
                        placeholder="Asset name (e.g., Gold Foil Flourish)"
                        className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[13.5px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] focus:border-[var(--iqc-accent)] focus:outline-none"
                      />

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <select
                          aria-label="Element category"
                          value={elementCategory}
                          onChange={(e) => {
                            const next = e.target.value as Exclude<
                              ElementMainCategory,
                              'Custom'
                            >;
                            setElementCategory(next);
                            if (next !== 'Holidays') setElementSubcategory('');
                            else if (!elementSubcategory)
                              setElementSubcategory('Christmas');
                          }}
                          className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[13px] text-[var(--iqc-text)]"
                        >
                          {ELEMENT_ADMIN_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>

                        {elementCategory === 'Holidays' && (
                          <select
                            aria-label="Element holiday sub-category"
                            value={elementSubcategory}
                            onChange={(e) =>
                              setElementSubcategory(
                                e.target.value as HolidaySubcategory | ''
                              )
                            }
                            className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[13px] text-[var(--iqc-text)]"
                          >
                            <optgroup label="Major Holidays">
                              {MAJOR_HOLIDAY_SUBCATEGORIES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="Minor & Seasonal">
                              {MINOR_HOLIDAY_SUBCATEGORIES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </optgroup>
                          </select>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="admin-el-anim"
                          className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
                        >
                          Default Animation Preset
                        </label>
                        <select
                          id="admin-el-anim"
                          value={elementDefaultAnim}
                          onChange={(e) =>
                            setElementDefaultAnim(
                              e.target.value as ElementAnimationPreset
                            )
                          }
                          className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[13px] text-[var(--iqc-text)]"
                        >
                          {ELEMENT_ANIMATION_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <label className="flex min-h-[42px] cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 px-3 py-2 text-[12.5px] font-medium text-[var(--iqc-text)]">
                        <span>Feature in Spotlight</span>
                        <input
                          type="checkbox"
                          checked={elementFeatured}
                          onChange={(e) => setElementFeatured(e.target.checked)}
                          className="h-4 w-4 accent-[var(--iqc-accent)]"
                        />
                      </label>
                    </div>

                    {elementError && (
                      <div
                        role="alert"
                        className="rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 py-2 text-[12.5px] text-[var(--iqc-oxblood-text)]"
                      >
                        {elementError}
                      </div>
                    )}

                    <AdminPublishButton
                      label="Publish to Studio"
                      loadingLabel="Publishing Asset..."
                      loading={uploadingElement}
                    />
                  </form>
                )}

                {activeTab === 'particles' && (
                  <form
                    onSubmit={handlePublishParticle}
                    className="space-y-4 rounded-[20px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] p-4 sm:p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="font-iqc-display text-[17px] font-semibold text-[var(--iqc-text)]">
                          Quick Upload · Particle Overlay
                        </h3>
                        <p className="text-[11.5px] text-[var(--iqc-text-muted)]">
                          Animated sprite saved to{' '}
                          <code>public.custom_particle_overlays</code>
                        </p>
                      </div>
                      <div className="inline-flex rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-0.5">
                        <button
                          type="button"
                          onClick={() => setParticleSourceMode('upload')}
                          className={`inline-flex min-h-[34px] items-center gap-1 rounded-[8px] px-2.5 text-[11.5px] font-semibold transition-colors ${
                            particleSourceMode === 'upload'
                              ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                              : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                          }`}
                        >
                          <Upload className="h-3 w-3" />
                          Upload
                        </button>
                        <button
                          type="button"
                          data-admin-particle-ai-tab="true"
                          onClick={() => setParticleSourceMode('ai')}
                          className={`inline-flex min-h-[34px] items-center gap-1 rounded-[8px] px-2.5 text-[11.5px] font-semibold transition-colors ${
                            particleSourceMode === 'ai'
                              ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                              : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                          }`}
                        >
                          <Sparkles className="h-3 w-3" />
                          AI Agent
                        </button>
                      </div>
                    </div>

                    {particleSourceMode === 'ai' ? (
                      <AiParticleAgentPanel
                        mode="admin"
                        onApplyOverlay={async (result) => {
                          setParticleName(result.name);
                          setParticleCategory(result.category);
                          setParticleSubcategory(result.subcategory ?? '');
                          setParticleMotion(result.motionPattern);
                          setParticleSpeed(result.tuning.speed);
                          setParticleDensity(Math.round(28 * result.tuning.density));
                          setParticleSparkles(result.includeSparkles);
                          setParticlePreviewUrl(result.spriteDataUrl);
                          try {
                            const blob = await fetch(result.spriteDataUrl).then((r) =>
                              r.blob()
                            );
                            const f = new File(
                              [blob],
                              `${result.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'ai-particle'}.png`,
                              { type: 'image/png' }
                            );
                            setParticleFile(f);
                            setParticleAutoRemoveBg(false);
                            setParticleSourceMode('upload');
                            setParticleToast(
                              `AI Particle "${result.name}" loaded! Review details and click Publish.`
                            );
                          } catch {
                            setParticleError('Could not load generated sprite into form.');
                          }
                        }}
                      />
                    ) : (
                      <>
                        <AdminAssetDropzone
                          label="Upload Particle Sprite"
                          helperText="PNG, SVG, WebP, or JPG (auto background knockout)"
                          accept=".png,.svg,.webp,.jpg,.jpeg,image/png,image/svg+xml,image/webp,image/jpeg"
                          inputRef={particleFileInputRef}
                          previewUrl={particlePreviewUrl}
                          fileName={particleFile?.name}
                          fileSizeBytes={particleFile?.size}
                          isTransparentPreview
                          onSelectFile={handlePickParticleFile}
                          onClearFile={handleClearParticleFile}
                        />

                        <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--iqc-text-muted)]">
                          <input
                            type="checkbox"
                            checked={particleAutoRemoveBg}
                            onChange={(e) => setParticleAutoRemoveBg(e.target.checked)}
                            className="h-4 w-4 accent-[var(--iqc-accent)]"
                          />
                          <span>Auto-remove solid background on PNG/JPG sprite</span>
                        </label>
                      </>
                    )}

                    <div className="space-y-3 border-t border-[var(--iqc-divider)] pt-3">
                      <span className="block text-[11px] font-bold uppercase tracking-[0.07em] text-[var(--iqc-text-muted)]">
                        Step 2 · Overlay Details
                      </span>

                      <input
                        type="text"
                        required
                        value={particleName}
                        onChange={(e) => setParticleName(e.target.value)}
                        placeholder="Overlay name (e.g., Falling Pink Bears)"
                        className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[13.5px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] focus:border-[var(--iqc-accent)] focus:outline-none"
                      />

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <select
                          aria-label="Particle category"
                          value={particleCategory}
                          onChange={(e) => {
                            const next = e.target.value as Exclude<
                              ElementMainCategory,
                              'Custom'
                            >;
                            setParticleCategory(next);
                            if (next !== 'Holidays') setParticleSubcategory('');
                            else if (!particleSubcategory)
                              setParticleSubcategory('Christmas');
                          }}
                          className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[13px] text-[var(--iqc-text)]"
                        >
                          {ELEMENT_ADMIN_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>

                        {particleCategory === 'Holidays' && (
                          <select
                            aria-label="Particle holiday sub-category"
                            value={particleSubcategory}
                            onChange={(e) =>
                              setParticleSubcategory(
                                e.target.value as HolidaySubcategory | ''
                              )
                            }
                            className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[13px] text-[var(--iqc-text)]"
                          >
                            <optgroup label="Major Holidays">
                              {MAJOR_HOLIDAY_SUBCATEGORIES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="Minor & Seasonal">
                              {MINOR_HOLIDAY_SUBCATEGORIES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </optgroup>
                          </select>
                        )}
                      </div>

                      <select
                        aria-label="Particle motion pattern"
                        value={particleMotion}
                        onChange={(e) =>
                          setParticleMotion(
                            e.target.value as CustomParticleMotionPattern
                          )
                        }
                        className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[13px] text-[var(--iqc-text)]"
                      >
                        {CUSTOM_PARTICLE_MOTION_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            Motion: {opt.label}
                          </option>
                        ))}
                      </select>

                      <TouchSlider
                        id="admin-particle-size"
                        label="Sprite Size"
                        value={particleSize}
                        min={12}
                        max={56}
                        step={2}
                        valueLabel={`${particleSize}px`}
                        onChange={setParticleSize}
                      />
                      <TouchSlider
                        id="admin-particle-density"
                        label="Density"
                        value={particleDensity}
                        min={10}
                        max={65}
                        step={2}
                        valueLabel={`${particleDensity}`}
                        onChange={setParticleDensity}
                      />
                      <TouchSlider
                        id="admin-particle-speed"
                        label="Speed"
                        value={particleSpeed}
                        min={0.5}
                        max={2}
                        step={0.1}
                        valueLabel={`${particleSpeed.toFixed(1)}x`}
                        onChange={setParticleSpeed}
                      />

                      <div className="space-y-2">
                        <label className="flex min-h-[40px] cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 px-3 text-[12.5px] font-medium text-[var(--iqc-text)]">
                          <span>Add Twinkling Sparkles</span>
                          <input
                            type="checkbox"
                            checked={particleSparkles}
                            onChange={(e) => setParticleSparkles(e.target.checked)}
                            className="h-4 w-4 accent-[var(--iqc-accent)]"
                          />
                        </label>
                        <label className="flex min-h-[40px] cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 px-3 text-[12.5px] font-medium text-[var(--iqc-text)]">
                          <span>Feature in Spotlight</span>
                          <input
                            type="checkbox"
                            checked={particleFeatured}
                            onChange={(e) => setParticleFeatured(e.target.checked)}
                            className="h-4 w-4 accent-[var(--iqc-accent)]"
                          />
                        </label>
                      </div>
                    </div>

                    {particleError && (
                      <div
                        role="alert"
                        className="rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 py-2 text-[12.5px] text-[var(--iqc-oxblood-text)]"
                      >
                        {particleError}
                      </div>
                    )}

                    <AdminPublishButton
                      label="Publish Overlay to Studio"
                      loadingLabel="Publishing Overlay..."
                      loading={uploadingParticle}
                    />
                  </form>
                )}
              </div>

              {/* RIGHT COLUMN (~60% / 7 cols): Published Library */}
              <div className="lg:col-span-7">
                {activeTab === 'templates' && (
                  <AdminPublishedLibrary
                    title="Published Library"
                    subtitle="Templates stored in public.templates & template-backgrounds"
                    items={templateLibraryItems}
                    categories={STUDIO_MAIN_CATEGORIES}
                    loading={loadingPublished}
                    toastMessage={templateToast}
                    errorMessage={templateManageError}
                    featuringId={featuringTemplateId}
                    deletingId={deletingTemplateId}
                    onRefresh={() => void loadPublishedList()}
                    onToggleFeature={async (id) => {
                      const tpl = publishedTemplates.find((t) => t.id === id);
                      if (!tpl) return;
                      setFeaturingTemplateId(id);
                      setTemplateManageError(null);
                      try {
                        await toggleTemplateFeatured(tpl, !tpl.isFeatured);
                        await loadPublishedList();
                        setTemplateToast(
                          !tpl.isFeatured
                            ? `Spotlighted "${tpl.name}" for ${tpl.category}`
                            : `Removed spotlight from "${tpl.name}"`
                        );
                      } catch (err) {
                        setTemplateManageError(
                          err instanceof Error
                            ? err.message
                            : 'Failed to update featured status.'
                        );
                      } finally {
                        setFeaturingTemplateId(null);
                      }
                    }}
                    onMove={(id) => {
                      const tpl = publishedTemplates.find((t) => t.id === id);
                      if (tpl) setMovingTemplate(tpl);
                    }}
                    onDelete={(id) => {
                      const tpl = publishedTemplates.find((t) => t.id === id);
                      if (tpl) setDeletingTemplate(tpl);
                    }}
                    emptyMessage="No templates published to Supabase yet. Upload one on the left to see it here."
                  />
                )}

                {activeTab === 'frames' && (
                  <AdminPublishedLibrary
                    title="Published Library"
                    subtitle="Reusable custom picture frames in public.custom_frames"
                    items={frameLibraryItems}
                    categories={STUDIO_MAIN_CATEGORIES}
                    loading={loadingFrames}
                    toastMessage={frameToast}
                    errorMessage={frameError}
                    featuringId={featuringFrameId}
                    deletingId={deletingFrameId}
                    onRefresh={() => void loadSavedFramesList()}
                    onToggleFeature={async (id) => {
                      const fr = savedAdminFrames.find((f) => f.id === id);
                      if (!fr) return;
                      setFeaturingFrameId(id);
                      try {
                        await toggleCustomFrameFeatured(fr, !fr.isFeatured);
                        await loadSavedFramesList();
                        setFrameToast(
                          !fr.isFeatured
                            ? `Spotlighted frame "${fr.name}"`
                            : `Removed spotlight from "${fr.name}"`
                        );
                      } finally {
                        setFeaturingFrameId(null);
                      }
                    }}
                    onDelete={async (id) => {
                      const fr = savedAdminFrames.find((f) => f.id === id);
                      if (!fr) return;
                      if (!window.confirm(`Delete frame "${fr.name}" permanently?`)) {
                        return;
                      }
                      setDeletingFrameId(id);
                      try {
                        await deleteAdminCustomFrame(fr);
                        setSavedAdminFrames((prev) =>
                          prev.filter((f) => f.id !== id)
                        );
                        setFrameToast(`Deleted frame "${fr.name}"`);
                      } catch (err) {
                        setFrameError(
                          err instanceof Error ? err.message : 'Failed to delete frame.'
                        );
                      } finally {
                        setDeletingFrameId(null);
                      }
                    }}
                    emptyMessage="No custom frames published yet. Upload one on the left."
                  />
                )}

                {activeTab === 'elements' && (
                  <AdminPublishedLibrary
                    title="Published Library"
                    subtitle="Elements & Stickers in public.custom_elements"
                    items={elementLibraryItems}
                    categories={ELEMENT_ADMIN_CATEGORIES}
                    loading={loadingElements}
                    toastMessage={elementToast}
                    errorMessage={elementError}
                    featuringId={featuringElementId}
                    deletingId={deletingElementId}
                    onRefresh={() => void loadSavedElementsList()}
                    onToggleFeature={async (id) => {
                      const el = savedAdminElements.find((x) => x.id === id);
                      if (!el) return;
                      setFeaturingElementId(id);
                      try {
                        await toggleCustomElementFeatured(
                          el.id,
                          el.category,
                          !el.isFeatured,
                          el.itemKind
                        );
                        await loadSavedElementsList();
                        setElementToast(
                          !el.isFeatured
                            ? `Spotlighted "${el.name}"`
                            : `Removed spotlight from "${el.name}"`
                        );
                      } finally {
                        setFeaturingElementId(null);
                      }
                    }}
                    onDelete={async (id) => {
                      const el = savedAdminElements.find((x) => x.id === id);
                      if (!el) return;
                      if (!window.confirm(`Delete "${el.name}" permanently?`)) {
                        return;
                      }
                      setDeletingElementId(id);
                      try {
                        await deleteAdminCustomElement(el);
                        setSavedAdminElements((prev) =>
                          prev.filter((x) => x.id !== id)
                        );
                        setElementToast(`Deleted "${el.name}"`);
                      } catch (err) {
                        setElementError(
                          err instanceof Error ? err.message : 'Failed to delete asset.'
                        );
                      } finally {
                        setDeletingElementId(null);
                      }
                    }}
                    emptyMessage="No custom elements or stickers published yet. Upload one on the left."
                  />
                )}

                {activeTab === 'particles' && (
                  <AdminPublishedLibrary
                    title="Published Library"
                    subtitle="22 built-in studio overlays + custom overlays in public.custom_particle_overlays"
                    items={particleLibraryItems}
                    categories={ELEMENT_ADMIN_CATEGORIES}
                    showSourceFilter
                    loading={loadingParticles}
                    toastMessage={particleToast}
                    errorMessage={particleError}
                    featuringId={featuringParticleId}
                    deletingId={deletingParticleId}
                    onRefresh={() => void loadSavedParticlesList()}
                    onToggleFeature={async (id) => {
                      const ov = savedAdminParticles.find((x) => x.id === id);
                      if (!ov) return;
                      setFeaturingParticleId(id);
                      try {
                        await toggleCustomParticleFeatured(
                          ov.id,
                          ov.category,
                          !ov.isFeatured
                        );
                        await loadSavedParticlesList();
                        setParticleToast(
                          !ov.isFeatured
                            ? `Spotlighted "${ov.name}"`
                            : `Removed spotlight from "${ov.name}"`
                        );
                      } finally {
                        setFeaturingParticleId(null);
                      }
                    }}
                    onDelete={async (id) => {
                      const ov = savedAdminParticles.find((x) => x.id === id);
                      if (!ov) return;
                      if (!window.confirm(`Delete particle overlay "${ov.name}" permanently?`)) {
                        return;
                      }
                      setDeletingParticleId(id);
                      try {
                        await deleteAdminCustomParticleOverlay(ov);
                        setSavedAdminParticles((prev) =>
                          prev.filter((x) => x.id !== id)
                        );
                        setParticleToast(`Deleted "${ov.name}"`);
                      } catch (err) {
                        setParticleError(
                          err instanceof Error
                            ? err.message
                            : 'Failed to delete particle overlay.'
                        );
                      } finally {
                        setDeletingParticleId(null);
                      }
                    }}
                    emptyMessage="No custom particle overlays published yet. Upload one on the left."
                  />
                )}
              </div>
            </div>
          )}
        </div>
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
