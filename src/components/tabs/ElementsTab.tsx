import { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  CloudUpload,
  Download,
  GripVertical,
  Loader2,
  Lock,
  Move,
  Sparkles,
  Star,
  Trash2,
  Type,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import type {
  CustomItemKind,
  CustomParticleConfig,
  CustomParticleMotionPattern,
  ElementAnimationPreset,
  ElementFinish,
  ElementMainCategory,
  HolidaySubcategory,
  MotionEffectDensity,
  MotionEffectPreset,
  ParticleTuningConfig,
  PlacedElement,
  SavedCustomElement,
  SavedCustomParticleOverlay,
} from '../../types/evite';
import {
  ELEMENT_ADMIN_CATEGORIES,
  ELEMENT_SPOTLIGHT_CATEGORIES,
  inferHolidaySubcategory,
  MAJOR_HOLIDAY_SUBCATEGORIES,
  MINOR_HOLIDAY_SUBCATEGORIES,
  normalizeElementCategory,
} from '../../data/categories';
import {
  getStickerById,
  inferBuiltInItemKind,
  renderStickerSvgMarkup,
  STICKER_LIBRARY,
  type StickerDefinition,
} from '../../data/stickers';
import {
  detectElementMediaType,
  ELEMENT_ANIMATION_OPTIONS,
  getElementAnimationLabel,
} from '../../utils/elementAnimationEngine';
import {
  CUSTOM_PARTICLE_MOTION_OPTIONS,
  getCustomParticleMotionLabel,
} from '../../utils/motionEngine';
import {
  AiAssetScopeError,
  generateCategoryLockedAiAsset,
} from '../../services/aiAssetService';
import { processCustomFrameImage } from '../../utils/frameTransparency';
import {
  canDownloadFiles,
  guardedDownloadUrl,
  LOCKED_DOWNLOAD_LABEL,
  type DownloadAccessState,
} from '../../utils/downloadGate';
import { SpectrumColorPicker } from '../SpectrumColorPicker';
import { TouchSlider } from '../TouchSlider';
import {
  BUILTIN_PARTICLE_PRESETS,
  doesPresetMatchCategory,
  type BuiltinParticlePresetDef,
} from '../../utils/particlePresets';
import { ParticleTuningControls } from '../overlays/ParticleTuningControls';
import { AiParticleAgentPanel } from '../overlays/AiParticleAgentPanel';
import { ArtStylePicker } from '../shared/ArtStylePicker';
import {
  ElementRestylePopover,
  type RestyleTargetItem,
} from '../elements/ElementRestylePopover';
import type { AssetArtStyleId } from '../../utils/assetArtStyles';
import { ELEMENT_DROP_CATEGORIES } from '../../utils/savedElementsStorage';
import {
  ELEMENT_DRAG_MIME,
  ElementCategoryDropBar,
  type DraggedElementPayload,
} from '../elements/ElementCategoryDropBar';
import { ElementDeleteConfirmModal } from '../elements/ElementDeleteConfirmModal';
import { UploadCustomAssetCard } from '../elements/UploadCustomAssetCard';

type ElementCategoryFilter = 'featured' | 'animated-effects' | ElementMainCategory;

const BUILTIN_ANIMATED_OVERLAYS: BuiltinParticlePresetDef[] = BUILTIN_PARTICLE_PRESETS;

const DENSITY_OPTIONS: { id: MotionEffectDensity; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'medium', label: 'Medium' },
  { id: 'festive', label: 'Festive' },
];

interface UnifiedElementItem {
  key: string;
  kind: 'builtin' | 'custom';
  name: string;
  category: ElementMainCategory;
  subcategory: HolidaySubcategory | null;
  isFeatured: boolean;
  defaultAnimation: ElementAnimationPreset;
  sticker?: StickerDefinition;
  customElement?: SavedCustomElement;
}

interface PendingCustomDraft {
  id?: string;
  name: string;
  elementUrl: string;
  mediaType: SavedCustomElement['mediaType'];
  savedLocally: boolean;
  savedCategory?: ElementMainCategory;
  isParticleIntent?: boolean;
}

interface ElementsTabProps {
  /** 'element' for Elements tab (dividers, flourishes, particles) or 'sticker' for Stickers tab */
  itemKind: CustomItemKind;
  elements: PlacedElement[];
  selectedElementUid: string | null;
  savedCustomElements: SavedCustomElement[];
  savedCustomParticles: SavedCustomParticleOverlay[];
  activeMotionEffect: MotionEffectPreset;
  motionDensity: MotionEffectDensity;
  motionTuning?: Partial<ParticleTuningConfig> | null;
  activeCustomParticle: CustomParticleConfig | null;
  isAdminSignedIn: boolean;
  downloadAccess: DownloadAccessState;
  onRequestUnlockCheckout: () => void;
  onSelectMotionEffect: (preset: MotionEffectPreset) => void;
  onChangeMotionDensity: (density: MotionEffectDensity) => void;
  onChangeMotionTuning?: (
    tuning: ParticleTuningConfig,
    options?: { coalesce?: boolean }
  ) => void;
  onSelectCustomParticle: (config: CustomParticleConfig | null) => void;
  onUpdateCustomParticle: (patch: Partial<CustomParticleConfig>) => void;
  onSaveBuyerCustomParticle: (overlay: Omit<SavedCustomParticleOverlay, 'id'>) => void;
  onSwitchTab: (tab: 'elements' | 'stickers') => void;
  onPublishToTemplates?: (input: {
    name: string;
    elementUrl: string;
    mediaType: SavedCustomElement['mediaType'];
    itemKind: CustomItemKind;
    category: ElementMainCategory;
    subcategory?: HolidaySubcategory | null;
    isFeatured: boolean;
  }) => Promise<void>;
  recentColors: string[];
  onRecordRecentColor: (hex: string) => void;
  onRemoveRecentColor: (hex: string) => void;
  onClearRecentColors: () => void;
  onAddElement: (
    stickerId: string,
    customOptions?: {
      customUrl: string;
      customLabel: string;
      mediaType: SavedCustomElement['mediaType'];
      defaultAnimation?: ElementAnimationPreset;
    }
  ) => void;
  onSaveBuyerCustomElement: (
    el: Omit<SavedCustomElement, 'id'>
  ) => { ok: boolean; error?: string; savedItem?: SavedCustomElement; wasUpdated?: boolean } | void;
  onMoveBuyerCustomElement?: (
    id: string,
    itemKind: CustomItemKind,
    newCategory: ElementMainCategory,
    newSubcategory?: HolidaySubcategory | null
  ) => { ok: boolean; error?: string; movedItem?: SavedCustomElement | null };
  onRemoveBuyerCustomElement: (id: string, itemKind?: CustomItemKind) => void;
  onAdminDeletePublishedElement?: (item: SavedCustomElement) => Promise<void>;
  onSelectElement: (uid: string | null) => void;
  onUpdateElement: (
    uid: string,
    patch: Partial<PlacedElement>,
    options?: { coalesce?: boolean }
  ) => void;
  onMatchElementToTheme: (uid: string) => void;
  onDeleteElement: (uid: string) => void;
}

const ELEMENT_FINISH_OPTIONS: { id: ElementFinish; label: string }[] = [
  { id: 'solid', label: 'Solid Color' },
  { id: 'gold-foil', label: 'Liquid Gold Foil' },
  { id: 'rose-gold-foil', label: 'Rose Gold Foil' },
  { id: 'silver-foil', label: 'Silver Foil' },
  { id: 'emboss', label: '3D Emboss / Wax' },
  { id: 'soft-glow', label: 'Soft Glow' },
  { id: 'paper-blend', label: 'Paper Blend' },
];

function mapBuiltinStickerCategory(s: StickerDefinition): ElementMainCategory {
  if (
    /laurel|wreath|crest|seal|starburst|ribbon/.test(
      `${s.id} ${s.label}`.toLowerCase()
    ) &&
    s.category === 'Badges & Stamps'
  ) {
    return 'Graduation';
  }
  return normalizeElementCategory(s.category);
}

function triggerGatedAssetDownload(
  url: string,
  name: string,
  mediaType: SavedCustomElement['mediaType'],
  downloadAccess: DownloadAccessState,
  onRequestUnlockCheckout: () => void
) {
  if (!canDownloadFiles(downloadAccess)) {
    onRequestUnlockCheckout();
    return;
  }
  const slug =
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'custom-asset';
  const ext =
    mediaType === 'svg'
      ? 'svg'
      : mediaType === 'gif'
        ? 'gif'
        : mediaType === 'video'
          ? 'webm'
          : 'png';
  guardedDownloadUrl(url, `${slug}.${ext}`, downloadAccess);
}

export function ElementsTab({
  itemKind,
  elements,
  selectedElementUid,
  savedCustomElements,
  savedCustomParticles,
  activeMotionEffect,
  motionDensity,
  motionTuning,
  activeCustomParticle,
  isAdminSignedIn,
  downloadAccess,
  onRequestUnlockCheckout,
  onSelectMotionEffect,
  onChangeMotionDensity,
  onChangeMotionTuning,
  onSelectCustomParticle,
  onUpdateCustomParticle,
  onSaveBuyerCustomParticle,
  onSwitchTab,
  onPublishToTemplates,
  recentColors,
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
  onAddElement,
  onSaveBuyerCustomElement,
  onMoveBuyerCustomElement,
  onRemoveBuyerCustomElement,
  onAdminDeletePublishedElement,
  onSelectElement,
  onUpdateElement,
  onMatchElementToTheme,
  onDeleteElement,
}: ElementsTabProps) {
  const isStickerTab = itemKind === 'sticker';
  const singularLabel = isStickerTab ? 'Sticker' : 'Element';
  const pluralLabel = isStickerTab ? 'Stickers' : 'Elements';

  const [selectedCategory, setSelectedCategory] =
    useState<ElementCategoryFilter>('featured');
  const [selectedHoliday, setSelectedHoliday] = useState<'all' | HolidaySubcategory>('all');
  const [autoRemoveBg, setAutoRemoveBg] = useState(true);
  const [uploadingCustom, setUploadingCustom] = useState(false);
  const [particleAutoRemoveBg, setParticleAutoRemoveBg] = useState(true);
  const [uploadingParticleSprite, setUploadingParticleSprite] = useState(false);
  const [showParticleBuilder, setShowParticleBuilder] = useState(false);

  // Category-Locked AI Generator state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiArtStyle, setAiArtStyle] = useState<AssetArtStyleId>('watercolor');
  const [aiCustomArtStyle, setAiCustomArtStyle] = useState('');
  const [restyleTarget, setRestyleTarget] = useState<RestyleTargetItem | null>(null);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiPromptMissing, setAiPromptMissing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiRedirectTab, setAiRedirectTab] = useState<'elements' | 'stickers' | null>(null);
  const [pendingDraft, setPendingDraft] = useState<PendingCustomDraft | null>(null);

  // Admin quick-publish state ("Add to Templates")
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishCategory, setPublishCategory] =
    useState<Exclude<ElementMainCategory, 'Custom'>>('Holidays');
  const [publishSubcategory, setPublishSubcategory] = useState<
    HolidaySubcategory | ''
  >('Christmas');
  const [publishFeatured, setPublishFeatured] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);
  const [activeDrag, setActiveDrag] = useState<DraggedElementPayload | null>(null);
  const [pendingHolidayDrop, setPendingHolidayDrop] =
    useState<DraggedElementPayload | null>(null);
  const [pendingDeleteItem, setPendingDeleteItem] = useState<SavedCustomElement | null>(
    null
  );
  const [saveTargetCategory, setSaveTargetCategory] =
    useState<Exclude<ElementMainCategory, 'Custom'>>('General / Accents');
  const [saveTargetSubcategory, setSaveTargetSubcategory] = useState<
    'all' | HolidaySubcategory
  >('all');
  const [categoryToast, setCategoryToast] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);

  const showCategoryToast = (message: string, kind: 'success' | 'error' = 'success') => {
    setCategoryToast({ kind, message });
    window.setTimeout(() => {
      setCategoryToast((curr) => (curr?.message === message ? null : curr));
    }, 3800);
  };

  const aiPromptInputRef = useRef<HTMLInputElement>(null);
  const buyerUploadInputRef = useRef<HTMLInputElement>(null);
  const buyerParticleInputRef = useRef<HTMLInputElement>(null);

  // Filter saved custom items strictly to this tab's itemKind ('element' vs 'sticker')
  const scopedCustomElements = useMemo(
    () => savedCustomElements.filter((ce) => (ce.itemKind ?? 'element') === itemKind),
    [savedCustomElements, itemKind]
  );

  // Merge Supabase/buyer custom items (newest first) + built-in SVG library scoped to itemKind
  const allUnifiedItems = useMemo<UnifiedElementItem[]>(() => {
    const customItems: UnifiedElementItem[] = scopedCustomElements.map((ce) => ({
      key: `custom-${ce.id}`,
      kind: 'custom',
      name: ce.name,
      category: normalizeElementCategory(ce.category),
      subcategory: ce.subcategory ?? null,
      isFeatured: Boolean(ce.isFeatured),
      defaultAnimation: ce.defaultAnimation ?? 'none',
      customElement: ce,
    }));

    const builtinItems: UnifiedElementItem[] = STICKER_LIBRARY.filter(
      (s) => inferBuiltInItemKind(s) === itemKind
    ).map((s) => {
      const cat = mapBuiltinStickerCategory(s);
      return {
        key: `builtin-${s.id}`,
        kind: 'builtin',
        name: s.label,
        category: cat,
        subcategory:
          cat === 'Holidays' ? inferHolidaySubcategory(s.label, s.id) ?? 'Christmas' : null,
        isFeatured: false,
        defaultAnimation: 'none',
        sticker: s,
      };
    });

    return [...customItems, ...builtinItems];
  }, [scopedCustomElements, itemKind]);

  // Count locally saved items per drop category for live badge counts
  const savedCategoryCounts = useMemo<Record<string, number>>(() => {
    const counts: Record<string, number> = {};
    for (const cat of ELEMENT_DROP_CATEGORIES) {
      counts[cat] = 0;
    }
    for (const ce of scopedCustomElements) {
      if (ce.fromSupabase) continue;
      const norm = normalizeElementCategory(ce.category);
      const bucket = norm === 'Custom' ? 'General / Accents' : norm;
      counts[bucket] = (counts[bucket] ?? 0) + 1;
    }
    return counts;
  }, [scopedCustomElements]);

  // Count locally saved items per Holiday sub-category for sub-category pill badges
  const holidaySubcategoryCounts = useMemo<Record<string, number>>(() => {
    const counts: Record<string, number> = {};
    for (const ce of scopedCustomElements) {
      if (ce.fromSupabase) continue;
      if (normalizeElementCategory(ce.category) === 'Holidays' && ce.subcategory) {
        counts[ce.subcategory] = (counts[ce.subcategory] ?? 0) + 1;
      }
    }
    return counts;
  }, [scopedCustomElements]);

  const getDefaultSaveCategory = (): Exclude<ElementMainCategory, 'Custom'> => {
    if (
      selectedCategory !== 'featured' &&
      selectedCategory !== 'animated-effects' &&
      selectedCategory !== 'Custom'
    ) {
      return selectedCategory;
    }
    return saveTargetCategory;
  };
  const spotlightItems = useMemo<UnifiedElementItem[]>(() => {
    const picks: UnifiedElementItem[] = [];
    for (const cat of ELEMENT_SPOTLIGHT_CATEGORIES) {
      const inCat = allUnifiedItems.filter((item) => item.category === cat);
      if (inCat.length === 0) continue;
      const featured = inCat.find((item) => item.isFeatured) ?? inCat[0];
      picks.push(featured);
    }
    return picks;
  }, [allUnifiedItems]);

  const displayedItems = useMemo<UnifiedElementItem[]>(() => {
    if (selectedCategory === 'animated-effects') return [];
    if (selectedCategory === 'featured') return spotlightItems;
    if (selectedCategory === 'Custom') {
      return allUnifiedItems.filter(
        (item) => item.kind === 'custom' && !item.customElement?.fromSupabase
      );
    }
    if (selectedCategory === 'Holidays') {
      return allUnifiedItems.filter((item) => {
        if (item.category !== 'Holidays') return false;
        if (selectedHoliday === 'all') return true;
        return item.subcategory === selectedHoliday;
      });
    }
    return allUnifiedItems.filter((item) => item.category === selectedCategory);
  }, [allUnifiedItems, selectedCategory, selectedHoliday, spotlightItems]);

  const handlePlaceItem = (item: UnifiedElementItem) => {
    if (item.kind === 'builtin' && item.sticker) {
      onAddElement(item.sticker.id);
    } else if (item.kind === 'custom' && item.customElement) {
      onAddElement('custom', {
        customUrl: item.customElement.elementUrl,
        customLabel: item.customElement.name,
        mediaType: item.customElement.mediaType,
        defaultAnimation: item.customElement.defaultAnimation,
      });
    }
  };

  const handleBuyerUploadSticker = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setUploadingCustom(true);
    setPublishNotice(null);

    const cleanName =
      file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
      `Custom ${singularLabel}`;
    const mediaType = detectElementMediaType(file);

    try {
      let elementUrl: string;
      if (mediaType === 'image' && autoRemoveBg) {
        const processed = await processCustomFrameImage(file, true);
        elementUrl = processed.dataUrl;
      } else {
        elementUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            typeof reader.result === 'string'
              ? resolve(reader.result)
              : reject(new Error('Could not read file'));
          reader.onerror = () => reject(new Error('Could not read file'));
          reader.readAsDataURL(file);
        });
      }

      const defaultCat = getDefaultSaveCategory();
      const saveRes = onSaveBuyerCustomElement({
        name: cleanName,
        elementUrl,
        mediaType,
        itemKind,
        category: defaultCat,
        subcategory: defaultCat === 'Holidays' ? 'Christmas' : null,
        defaultAnimation: 'none',
        isFeatured: false,
        fromSupabase: false,
      });

      setPendingDraft({
        id: saveRes && 'savedItem' in saveRes ? saveRes.savedItem?.id : undefined,
        name: cleanName,
        elementUrl,
        mediaType,
        savedLocally: !(saveRes && !saveRes.ok),
        savedCategory: defaultCat,
      });
      setSaveTargetCategory(defaultCat);
      setPublishCategory(defaultCat);

      if (saveRes && !saveRes.ok && saveRes.error) {
        showCategoryToast(saveRes.error, 'error');
      } else {
        showCategoryToast(`Saved "${cleanName}" to ${defaultCat}`);
      }

      onAddElement('custom', {
        customUrl: elementUrl,
        customLabel: cleanName,
        mediaType,
        defaultAnimation: 'none',
      });
    } catch {
      // Ignore failed local read
    } finally {
      setUploadingCustom(false);
    }
  };

  const handleGenerateAiAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) {
      setAiPromptMissing(true);
      aiPromptInputRef.current?.focus();
      return;
    }
    setAiPromptMissing(false);
    setAiError(null);
    setAiRedirectTab(null);
    setPublishNotice(null);
    setAiGenerating(true);
    try {
      const result = await generateCategoryLockedAiAsset(itemKind, aiPrompt, {
        styleId: aiArtStyle,
        customStyleText: aiCustomArtStyle,
      });
      setPendingDraft({
        name: result.name,
        elementUrl: result.transparentDataUrl,
        mediaType: 'image',
        savedLocally: false,
        isParticleIntent: Boolean(result.isParticleIntent),
      });
    } catch (err) {
      if (err instanceof AiAssetScopeError) {
        setAiError(err.message);
        setAiRedirectTab(err.redirectTarget ?? null);
      } else {
        setAiError(
          err instanceof Error
            ? err.message
            : `Could not generate ${singularLabel.toLowerCase()}. Please try again.`
        );
      }
    } finally {
      setAiGenerating(false);
    }
  };

  const handleSavePendingLocally = () => {
    if (!pendingDraft) return;
    const sub: HolidaySubcategory | null =
      saveTargetCategory === 'Holidays' && saveTargetSubcategory !== 'all'
        ? saveTargetSubcategory
        : null;
    const res = onSaveBuyerCustomElement({
      name: pendingDraft.name,
      elementUrl: pendingDraft.elementUrl,
      mediaType: pendingDraft.mediaType,
      itemKind,
      category: saveTargetCategory,
      subcategory: sub,
      defaultAnimation: 'none',
      isFeatured: false,
      fromSupabase: false,
    });
    if (res && !res.ok && res.error) {
      showCategoryToast(res.error, 'error');
      return;
    }
    setPendingDraft({
      ...pendingDraft,
      id: res && 'savedItem' in res ? res.savedItem?.id ?? pendingDraft.id : pendingDraft.id,
      savedLocally: true,
      savedCategory: saveTargetCategory,
    });
    setPublishCategory(saveTargetCategory);
    if (sub) setPublishSubcategory(sub);
    showCategoryToast(
      `Saved "${pendingDraft.name}" to ${sub ? `${saveTargetCategory} • ${sub}` : saveTargetCategory}`
    );
  };

  const executeDropToCategory = (
    payload: DraggedElementPayload,
    targetCat: Exclude<ElementMainCategory, 'Custom'>,
    targetSub: HolidaySubcategory | null
  ) => {
    const cleanSub = targetCat === 'Holidays' ? targetSub : null;
    const label = cleanSub ? `${targetCat} • ${cleanSub}` : targetCat;

    if (payload.source === 'saved' && payload.id && onMoveBuyerCustomElement) {
      const res = onMoveBuyerCustomElement(
        payload.id,
        itemKind,
        targetCat,
        cleanSub
      );
      if (!res.ok && res.error) {
        showCategoryToast(res.error, 'error');
        return;
      }
      showCategoryToast(`Moved "${payload.name}" to ${label}`);
      return;
    }

    const res = onSaveBuyerCustomElement({
      name: payload.name,
      elementUrl: payload.elementUrl,
      mediaType: payload.mediaType,
      itemKind,
      category: targetCat,
      subcategory: cleanSub,
      defaultAnimation: 'none',
      isFeatured: false,
      fromSupabase: false,
    });
    if (res && !res.ok && res.error) {
      showCategoryToast(res.error, 'error');
      return;
    }
    if (pendingDraft && pendingDraft.elementUrl === payload.elementUrl) {
      setPendingDraft({
        ...pendingDraft,
        id: res && 'savedItem' in res ? res.savedItem?.id ?? pendingDraft.id : pendingDraft.id,
        savedLocally: true,
        savedCategory: targetCat,
      });
      setSaveTargetCategory(targetCat);
      setPublishCategory(targetCat);
      if (cleanSub) setPublishSubcategory(cleanSub);
    }
    showCategoryToast(`Saved "${payload.name}" to ${label}`);
  };

  const handleDropToCategory = (
    targetCat: Exclude<ElementMainCategory, 'Custom'>,
    droppedPayload: DraggedElementPayload | null,
    explicitSubcategory?: HolidaySubcategory | null
  ) => {
    const payload = droppedPayload ?? activeDrag;
    setActiveDrag(null);
    if (!payload) return;

    if (targetCat === 'Holidays') {
      if (explicitSubcategory !== undefined) {
        setPendingHolidayDrop(null);
        executeDropToCategory(payload, 'Holidays', explicitSubcategory);
      } else if (selectedCategory === 'Holidays' && selectedHoliday !== 'all') {
        setPendingHolidayDrop(null);
        executeDropToCategory(payload, 'Holidays', selectedHoliday);
      } else {
        setPendingHolidayDrop(payload);
      }
      return;
    }

    setPendingHolidayDrop(null);
    executeDropToCategory(payload, targetCat, null);
  };

  const handleDropToDelete = (droppedPayload: DraggedElementPayload | null) => {
    const payload = droppedPayload ?? activeDrag;
    setActiveDrag(null);
    if (!payload || payload.source !== 'saved' || !payload.id) return;
    const match = scopedCustomElements.find(
      (ce) => ce.id === payload.id && !ce.fromSupabase
    );
    if (match) {
      setPendingDeleteItem(match);
    }
  };

  const handleConfirmDeleteElement = async (item: SavedCustomElement) => {
    if (item.fromSupabase) {
      if (!onAdminDeletePublishedElement) return;
      await onAdminDeletePublishedElement(item);
      showCategoryToast(`Deleted "${item.name}" from published library`);
      return;
    }
    onRemoveBuyerCustomElement(item.id, itemKind);
    if (pendingDraft && pendingDraft.id === item.id) {
      setPendingDraft((prev) => (prev ? { ...prev, savedLocally: false, id: undefined } : null));
    }
    showCategoryToast(`Deleted "${item.name}" from ${item.category}`);
  };

  const handleUseAsFallingOverlay = (name: string, spriteUrl: string) => {
    const nextConfig: CustomParticleConfig = {
      name: name.trim() || 'Custom Falling Sprite',
      spriteUrl,
      motionPattern: activeCustomParticle?.motionPattern ?? 'gentle-fall',
      includeSparkles: activeCustomParticle?.includeSparkles ?? true,
      particleSize: activeCustomParticle?.particleSize ?? 28,
      particleDensity: activeCustomParticle?.particleDensity ?? 28,
      particleSpeed: activeCustomParticle?.particleSpeed ?? 1,
    };

    const alreadySaved = savedCustomParticles.some(
      (p) => p.spriteUrl === spriteUrl
    );
    if (!alreadySaved) {
      onSaveBuyerCustomParticle({
        ...nextConfig,
        category: 'Custom',
        subcategory: null,
        isFeatured: false,
        fromSupabase: false,
      });
    }
    onSelectCustomParticle(nextConfig);
  };

  const handleAdminPublishDraft = async () => {
    if (!pendingDraft || !onPublishToTemplates) return;
    setPublishing(true);
    setPublishNotice(null);
    try {
      await onPublishToTemplates({
        name: pendingDraft.name,
        elementUrl: pendingDraft.elementUrl,
        mediaType: pendingDraft.mediaType,
        itemKind,
        category: publishCategory,
        subcategory:
          publishCategory === 'Holidays' && publishSubcategory
            ? publishSubcategory
            : null,
        isFeatured: publishFeatured,
      });
      setPublishNotice(
        `Published "${pendingDraft.name}" to ${pluralLabel} → ${
          publishCategory === 'Holidays' && publishSubcategory
            ? `${publishCategory} • ${publishSubcategory}`
            : publishCategory
        }!`
      );
      setPublishOpen(false);
    } catch (err) {
      setPublishNotice(
        err instanceof Error ? err.message : 'Failed to publish to templates.'
      );
    } finally {
      setPublishing(false);
    }
  };

  const handleBuyerUploadParticleSprite = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setUploadingParticleSprite(true);

    const cleanName =
      file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
      'Custom Particles';
    const isSvg =
      file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');

    try {
      let spriteUrl: string;
      if (!isSvg && particleAutoRemoveBg) {
        const processed = await processCustomFrameImage(file, true);
        spriteUrl = processed.dataUrl;
      } else {
        spriteUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            typeof reader.result === 'string'
              ? resolve(reader.result)
              : reject(new Error('Could not read sprite file'));
          reader.onerror = () => reject(new Error('Could not read sprite file'));
          reader.readAsDataURL(file);
        });
      }

      const nextConfig: CustomParticleConfig = {
        name: cleanName,
        spriteUrl,
        motionPattern: activeCustomParticle?.motionPattern ?? 'gentle-fall',
        includeSparkles: activeCustomParticle?.includeSparkles ?? true,
        particleSize: activeCustomParticle?.particleSize ?? 26,
        particleDensity: activeCustomParticle?.particleDensity ?? 28,
        particleSpeed: activeCustomParticle?.particleSpeed ?? 1,
      };

      onSaveBuyerCustomParticle({
        ...nextConfig,
        category: 'Custom',
        subcategory: null,
        isFeatured: false,
        fromSupabase: false,
      });
      onSelectCustomParticle(nextConfig);
    } catch {
      // Ignore failed local read
    } finally {
      setUploadingParticleSprite(false);
    }
  };

  // Category-aware filtering for all 22 built-in overlays + "All Overlays (22+)" toggle
  const [overlayScope, setOverlayScope] = useState<'all' | 'category'>('category');
  const [showAiParticleAgent, setShowAiParticleAgent] = useState(false);

  const matchingCustomParticles = useMemo<SavedCustomParticleOverlay[]>(() => {
    if (isStickerTab) return [];
    if (
      overlayScope === 'all' ||
      selectedCategory === 'featured' ||
      selectedCategory === 'animated-effects'
    ) {
      return savedCustomParticles;
    }
    if (selectedCategory === 'Custom') {
      return savedCustomParticles.filter((p) => !p.fromSupabase);
    }
    if (selectedCategory === 'Holidays') {
      return savedCustomParticles.filter((p) => {
        if (p.category !== 'Holidays') return false;
        if (selectedHoliday === 'all') return true;
        return p.subcategory === selectedHoliday;
      });
    }
    return savedCustomParticles.filter((p) => p.category === selectedCategory);
  }, [isStickerTab, overlayScope, savedCustomParticles, selectedCategory, selectedHoliday]);

  const matchingAnimatedOverlays = useMemo<BuiltinParticlePresetDef[]>(() => {
    if (isStickerTab) return [];
    if (
      overlayScope === 'all' ||
      selectedCategory === 'featured' ||
      selectedCategory === 'animated-effects'
    ) {
      return BUILTIN_ANIMATED_OVERLAYS;
    }
    if (selectedCategory === 'Custom') {
      return BUILTIN_ANIMATED_OVERLAYS.filter(
        (ov) => ov.category === 'General / Accents'
      );
    }
    return BUILTIN_ANIMATED_OVERLAYS.filter((ov) =>
      doesPresetMatchCategory(ov, selectedCategory, selectedHoliday)
    );
  }, [isStickerTab, overlayScope, selectedCategory, selectedHoliday]);

  const activeOverlayTile = BUILTIN_ANIMATED_OVERLAYS.find(
    (ov) => ov.id === activeMotionEffect
  );

  const selectedElement =
    elements.find((el) => el.uid === selectedElementUid) ?? null;
  const selectedDef =
    selectedElement && !selectedElement.customUrl
      ? getStickerById(selectedElement.stickerId)
      : undefined;
  const isSelectedCustomMedia = Boolean(selectedElement?.customUrl);
  const activeAnimation: ElementAnimationPreset =
    selectedElement?.animation ?? 'none';

  return (
    <div className="space-y-4">
      {/* Unified Category Dropdown + Conditional Holiday Sub-Category */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`${itemKind}-category-dropdown`}
            className="text-[13px] font-semibold text-[var(--iqc-text)]"
          >
            {isStickerTab ? 'Sticker category' : 'Element category'}
          </label>
          <span className="text-[12px] text-[var(--iqc-text-muted)]">
            {selectedCategory === 'featured'
              ? 'Featured spotlight'
              : selectedCategory === 'animated-effects'
                ? `${matchingAnimatedOverlays.length + matchingCustomParticles.length} effects`
                : `${displayedItems.length + matchingAnimatedOverlays.length + matchingCustomParticles.length} item${
                    displayedItems.length +
                      matchingAnimatedOverlays.length +
                      matchingCustomParticles.length ===
                    1
                      ? ''
                      : 's'
                  }`}
          </span>
        </div>

        <select
          id={`${itemKind}-category-dropdown`}
          value={selectedCategory}
          onChange={(e) => {
            const next = e.target.value as ElementCategoryFilter;
            setSelectedCategory(next);
            if (next !== 'Holidays') setSelectedHoliday('all');
            if (
              next !== 'featured' &&
              next !== 'animated-effects' &&
              next !== 'Custom'
            ) {
              setSaveTargetCategory(next);
            }
          }}
          className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[13px] font-semibold text-[var(--iqc-text)] transition-[border-color] duration-150 hover:border-[var(--iqc-accent)]"
        >
          <option value="featured">★ Featured Spotlight</option>
          {!isStickerTab && (
            <option value="animated-effects">
              ✨ Animated Falling Effects ({BUILTIN_ANIMATED_OVERLAYS.length + savedCustomParticles.length})
            </option>
          )}
          <option value="Holidays">Holidays ▾</option>
          <option value="Weddings">Weddings</option>
          <option value="Birthdays">Birthdays</option>
          <option value="Baby Shower">Baby Shower</option>
          <option value="Graduation">Graduation</option>
          <option value="General / Accents">General / Accents</option>
          <option value="Custom">Custom (Upload &amp; AI)</option>
        </select>

        {selectedCategory === 'Holidays' && (
          <div>
            <label
              htmlFor={`${itemKind}-holiday-subcategory`}
              className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
            >
              Holiday sub-category
            </label>
            <select
              id={`${itemKind}-holiday-subcategory`}
              value={selectedHoliday}
              onChange={(e) =>
                setSelectedHoliday(e.target.value as 'all' | HolidaySubcategory)
              }
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[13px] font-medium text-[var(--iqc-text)] transition-[border-color] duration-150 hover:border-[var(--iqc-accent)]"
            >
              <option value="all">All Holidays</option>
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
        {/* Interactive Category Drop Bar (Drag-and-Drop Save/Move + Holiday Sub-Category Pills) */}
        <ElementCategoryDropBar
          selectedCategory={selectedCategory}
          selectedHoliday={selectedHoliday}
          isDraggingItem={Boolean(activeDrag)}
          isDraggingSavedItem={activeDrag?.source === 'saved'}
          categoryCounts={savedCategoryCounts}
          holidaySubcategoryCounts={holidaySubcategoryCounts}
          pendingHolidayDrop={pendingHolidayDrop}
          onConfirmHolidaySubcategory={(sub) => {
            if (!pendingHolidayDrop) return;
            const p = pendingHolidayDrop;
            setPendingHolidayDrop(null);
            executeDropToCategory(p, 'Holidays', sub);
          }}
          onCancelHolidaySubcategory={() => setPendingHolidayDrop(null)}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat);
            setSaveTargetCategory(cat);
            if (cat !== 'Holidays') setSelectedHoliday('all');
          }}
          onSelectHoliday={(sub) => {
            setSelectedHoliday(sub);
            setSaveTargetSubcategory(sub);
          }}
          onDropToCategory={handleDropToCategory}
          onDropToDelete={handleDropToDelete}
        />

        {categoryToast && (
          <div
            role="status"
            aria-live="polite"
            data-element-category-toast="true"
            className={`flex items-center gap-2 rounded-[10px] border px-3 py-2 text-[12px] font-medium ${
              categoryToast.kind === 'error'
                ? 'border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] text-[var(--iqc-oxblood-text)]'
                : 'border-[var(--iqc-teal-border)] bg-[var(--iqc-teal-bg)] text-[var(--iqc-teal-text)]'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{categoryToast.message}</span>
          </div>
        )}
      </div>

      {/* Dedicated "Upload My Own Element / Sticker" Card (with Remove BG + Category/Sub-Category Save) */}
      <UploadCustomAssetCard
        itemKind={itemKind}
        defaultCategory={getDefaultSaveCategory()}
        defaultSubcategory={
          selectedCategory === 'Holidays' && selectedHoliday !== 'all'
            ? selectedHoliday
            : null
        }
        isAdminSignedIn={isAdminSignedIn}
        downloadAccess={downloadAccess}
        onRequestUnlockCheckout={onRequestUnlockCheckout}
        onStartDrag={setActiveDrag}
        onEndDrag={() => setActiveDrag(null)}
        onSaveToCategory={(input) => {
          const res = onSaveBuyerCustomElement({
            name: input.name,
            elementUrl: input.elementUrl,
            mediaType: input.mediaType,
            itemKind,
            category: input.category,
            subcategory: input.subcategory,
            defaultAnimation: 'none',
            isFeatured: false,
            fromSupabase: false,
          });
          if (res && !res.ok && res.error) {
            showCategoryToast(res.error, 'error');
            return { ok: false, error: res.error };
          }
          const label = input.subcategory
            ? `${input.category} • ${input.subcategory}`
            : input.category;
          showCategoryToast(`Saved "${input.name}" to ${label}`);
          return { ok: true };
        }}
        onAddToCanvas={(input) => {
          onAddElement('custom', {
            customUrl: input.elementUrl,
            customLabel: input.name,
            mediaType: input.mediaType,
            defaultAnimation: 'none',
          });
        }}
        onDownloadAsset={(url, name, mediaType) => {
          triggerGatedAssetDownload(
            url,
            name,
            mediaType,
            downloadAccess,
            onRequestUnlockCheckout
          );
        }}
        onPublishToStudio={
          isAdminSignedIn && onPublishToTemplates
            ? async (input) => {
                await onPublishToTemplates({
                  name: input.name,
                  elementUrl: input.elementUrl,
                  mediaType: input.mediaType,
                  itemKind,
                  category: input.category,
                  subcategory: input.subcategory,
                  isFeatured: false,
                });
                const label = input.subcategory
                  ? `${input.category} • ${input.subcategory}`
                  : input.category;
                showCategoryToast(`Published "${input.name}" to ${label}`);
              }
            : undefined
        }
      />

      {/* Category-Locked AI Generator (Elements AI in Elements tab; Stickers AI in Stickers tab) */}
      <div className="space-y-2.5 rounded-[14px] border border-[var(--iqc-gold-border)]/60 bg-[var(--iqc-gold-bg)]/25 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--iqc-accent-text)]">
            <Wand2 className="h-3.5 w-3.5" />
            {isStickerTab ? 'Stickers AI Generator' : 'Elements AI Generator'}
          </span>
          <span className="text-[10px] font-medium text-[var(--iqc-text-muted)]">
            {isStickerTab ? 'Die-cut stickers only' : 'Decorative elements only'}
          </span>
        </div>

        {/* Artistic Style Picker (Unified 16 Presets + Custom Style) */}
        <ArtStylePicker
          compact
          value={aiArtStyle}
          customStyleText={aiCustomArtStyle}
          onChangeStyle={(next) => {
            if (next !== 'none') setAiArtStyle(next);
          }}
          onChangeCustomStyle={setAiCustomArtStyle}
          label="Artistic Style"
          selectId={`${itemKind}-ai-art-style-select`}
        />

        <form
          noValidate
          onSubmit={(e) => void handleGenerateAiAsset(e)}
          className="space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`${itemKind}-ai-prompt-input`}
              className="text-[12px] font-medium text-[var(--iqc-text)]"
            >
              {isStickerTab ? 'Describe your sticker' : 'Describe your element'}
            </label>
            <span
              data-ai-prompt-required="true"
              className="inline-flex items-center rounded-full border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2 py-0.5 text-[10.5px] font-semibold tracking-wide text-[var(--iqc-accent-text)]"
            >
              * Required
            </span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              ref={aiPromptInputRef}
              id={`${itemKind}-ai-prompt-input`}
              type="text"
              required
              aria-required="true"
              aria-invalid={aiPromptMissing}
              value={aiPrompt}
              onChange={(e) => {
                setAiPrompt(e.target.value);
                if (aiPromptMissing) {
                  setAiPromptMissing(false);
                }
                if (aiError) {
                  setAiError(null);
                  setAiRedirectTab(null);
                }
              }}
              placeholder={
                isStickerTab
                  ? 'e.g. clinking champagne flutes, birthday cake...'
                  : 'e.g. gold foil laurel wreath, art deco divider...'
              }
              className={`min-h-[44px] min-w-0 flex-1 rounded-[10px] border bg-[var(--iqc-surface)] px-3 py-2 text-[13px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] transition-[border-color,box-shadow] duration-150 focus:border-[var(--iqc-accent)] focus:outline-none ${
                aiPromptMissing
                  ? 'border-[var(--iqc-accent)] ring-1 ring-[var(--iqc-accent)]'
                  : 'border-[var(--iqc-border-strong)]'
              }`}
            />
            <button
              type="submit"
              disabled={aiGenerating}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[10px] bg-[var(--iqc-accent)] px-3.5 py-2 text-[12.5px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)] active:scale-95 disabled:opacity-60"
            >
              {aiGenerating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {aiGenerating ? 'Generating...' : `Generate ${singularLabel}`}
            </button>
          </div>

          {aiPromptMissing && (
            <p
              role="alert"
              data-ai-prompt-helper="true"
              className="text-[11.5px] font-medium text-[var(--iqc-accent-text)]"
            >
              Please describe what you want to generate.
            </p>
          )}
        </form>

        {aiError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 py-2 text-[12px] text-[var(--iqc-oxblood-text)]"
          >
            <span>{aiError}</span>
            {aiRedirectTab && (
              <button
                type="button"
                onClick={() => onSwitchTab(aiRedirectTab)}
                className="inline-flex min-h-[36px] shrink-0 items-center rounded-[8px] border border-[var(--iqc-accent)] bg-[var(--iqc-accent)] px-2.5 text-[11px] font-semibold text-[var(--iqc-on-accent)]"
              >
                Switch to {aiRedirectTab === 'stickers' ? 'Stickers' : 'Elements'} Tab
              </button>
            )}
          </div>
        )}

        {/* Generated / Uploaded Custom Asset Action Card (Draggable to Category Drop Bar + Add, Save, Add to Templates, Download) */}
        {pendingDraft && (
          <div
            draggable
            data-draggable-draft-card="true"
            onDragStart={(e) => {
              const payload: DraggedElementPayload = {
                source: 'draft',
                id: pendingDraft.id,
                name: pendingDraft.name,
                elementUrl: pendingDraft.elementUrl,
                mediaType: pendingDraft.mediaType,
                currentCategory: pendingDraft.savedCategory,
              };
              setActiveDrag(payload);
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData(ELEMENT_DRAG_MIME, JSON.stringify(payload));
              e.dataTransfer.setData('text/plain', JSON.stringify(payload));
            }}
            onDragEnd={() => setActiveDrag(null)}
            className="cursor-grab space-y-2.5 rounded-[12px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] p-3 transition-colors active:cursor-grabbing hover:border-[var(--iqc-accent)]"
          >
            <div className="flex items-center gap-2.5">
              <span
                title="Drag into a category pill above to save"
                className="flex h-8 w-5 shrink-0 items-center justify-center text-[var(--iqc-text-muted)]"
              >
                <GripVertical className="h-4 w-4" />
              </span>
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-transparent p-1">
                {pendingDraft.mediaType === 'video' ? (
                  <video
                    src={pendingDraft.elementUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <img
                    src={pendingDraft.elementUrl}
                    alt={pendingDraft.name}
                    draggable={false}
                    className="max-h-full max-w-full object-contain"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-semibold text-[var(--iqc-text)]">
                  {pendingDraft.name}
                </div>
                <div className="text-[11px] text-[var(--iqc-accent-text)]">
                  {pendingDraft.savedLocally && pendingDraft.savedCategory
                    ? `Saved in ${pendingDraft.savedCategory} • Drag to move`
                    : 'Drag into a category pill above to save'}
                </div>
              </div>
              <button
                type="button"
                aria-label="Dismiss preview"
                onClick={() => {
                  setPendingDraft(null);
                  setPublishOpen(false);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--iqc-text-muted)] hover:bg-[var(--iqc-surface-elevated)] hover:text-[var(--iqc-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {!isStickerTab && pendingDraft.mediaType !== 'video' && (
                <button
                  type="button"
                  data-use-as-falling-overlay="ai-draft"
                  onClick={() =>
                    handleUseAsFallingOverlay(
                      pendingDraft.name,
                      pendingDraft.elementUrl
                    )
                  }
                  className={`col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] px-3 text-[12.5px] font-semibold transition-colors ${
                    pendingDraft.isParticleIntent
                      ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-sm hover:bg-[var(--iqc-accent-hover)]'
                      : 'border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)] hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Use as Falling Overlay (Full Card)
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  onAddElement('custom', {
                    customUrl: pendingDraft.elementUrl,
                    customLabel: pendingDraft.name,
                    mediaType: pendingDraft.mediaType,
                    defaultAnimation: 'none',
                  })
                }
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] px-2.5 text-[12px] font-semibold transition-colors ${
                  !isStickerTab && pendingDraft.isParticleIntent
                    ? 'border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]'
                    : 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] hover:bg-[var(--iqc-accent-hover)]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Add to Canvas
              </button>

              {/* Mobile / Touch Fallback: Pick Category & Sub-Category + Save Locally in 1 tap */}
              <div className="col-span-2 flex flex-wrap items-center gap-1.5">
                <select
                  aria-label="Save to category"
                  value={saveTargetCategory}
                  onChange={(e) => {
                    const nextCat = e.target.value as Exclude<
                      ElementMainCategory,
                      'Custom'
                    >;
                    setSaveTargetCategory(nextCat);
                    if (nextCat !== 'Holidays') setSaveTargetSubcategory('all');
                  }}
                  className="min-h-[44px] flex-1 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[12px] font-medium text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none"
                >
                  {ELEMENT_DROP_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      Save to: {cat}
                    </option>
                  ))}
                </select>
                {saveTargetCategory === 'Holidays' && (
                  <select
                    aria-label="Save to holiday sub-category"
                    value={saveTargetSubcategory}
                    onChange={(e) =>
                      setSaveTargetSubcategory(
                        e.target.value as 'all' | HolidaySubcategory
                      )
                    }
                    className="min-h-[44px] rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2 text-[12px] font-medium text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none"
                  >
                    <option value="all">All Holidays</option>
                    {MAJOR_HOLIDAY_SUBCATEGORIES.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={handleSavePendingLocally}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)]"
                >
                  {pendingDraft.savedLocally &&
                  pendingDraft.savedCategory === saveTargetCategory ? (
                    <Check className="h-3.5 w-3.5 text-[var(--iqc-teal-text)]" />
                  ) : (
                    <Bookmark className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                  )}
                  {pendingDraft.savedLocally &&
                  pendingDraft.savedCategory === saveTargetCategory
                    ? 'Saved'
                    : 'Save'}
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  triggerGatedAssetDownload(
                    pendingDraft.elementUrl,
                    pendingDraft.name,
                    pendingDraft.mediaType,
                    downloadAccess,
                    onRequestUnlockCheckout
                  )
                }
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)]"
              >
                {canDownloadFiles(downloadAccess) ? (
                  <>
                    <Download className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                    Download Custom {singularLabel}
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                    {LOCKED_DOWNLOAD_LABEL}
                  </>
                )}
              </button>

              {isAdminSignedIn && onPublishToTemplates && (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      pendingDraft.savedCategory &&
                      pendingDraft.savedCategory !== 'Custom'
                    ) {
                      setPublishCategory(pendingDraft.savedCategory);
                      if (pendingDraft.savedCategory !== 'Holidays') {
                        setPublishSubcategory('');
                      }
                    }
                    setPublishOpen((prev) => !prev);
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2.5 text-[12px] font-semibold text-[var(--iqc-accent-text)] transition-colors hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                  Add to Templates
                </button>
              )}
            </div>

            {isAdminSignedIn && publishOpen && onPublishToTemplates && (
              <div className="space-y-2 rounded-[10px] border border-[var(--iqc-gold-border)]/60 bg-[var(--iqc-input-bg)] p-2.5">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <select
                    value={publishCategory}
                    onChange={(e) => {
                      const next = e.target.value as Exclude<ElementMainCategory, 'Custom'>;
                      setPublishCategory(next);
                      if (next !== 'Holidays') setPublishSubcategory('');
                      else if (!publishSubcategory) setPublishSubcategory('Christmas');
                    }}
                    aria-label="Publish category"
                    className="min-h-[44px] w-full rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[12px] text-[var(--iqc-text)]"
                  >
                    {ELEMENT_ADMIN_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  {publishCategory === 'Holidays' && (
                    <select
                      value={publishSubcategory}
                      onChange={(e) =>
                        setPublishSubcategory(e.target.value as HolidaySubcategory | '')
                      }
                      aria-label="Publish holiday sub-category"
                      className="min-h-[44px] w-full rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[12px] text-[var(--iqc-text)]"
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

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex cursor-pointer items-center gap-1.5 text-[12px] font-medium text-[var(--iqc-text)]">
                    <input
                      type="checkbox"
                      checked={publishFeatured}
                      onChange={(e) => setPublishFeatured(e.target.checked)}
                      className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                    />
                    <Star className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                    <span>Feature in Category</span>
                  </label>

                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => void handleAdminPublishDraft()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[var(--iqc-accent)] px-3 text-[12px] font-semibold text-[var(--iqc-on-accent)] disabled:opacity-60"
                  >
                    {publishing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CloudUpload className="h-3.5 w-3.5" />
                    )}
                    {publishing ? 'Publishing...' : 'Publish to Supabase'}
                  </button>
                </div>
              </div>
            )}

            {publishNotice && (
              <p className="text-[11.5px] font-medium text-[var(--iqc-teal-text)]">
                {publishNotice}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Buyer Custom Upload & Custom Particle Overlay Builders (under Custom category) */}
      {selectedCategory === 'Custom' && (
        <div className="space-y-3">
          {/* Create Custom Animated Particle Overlay Builder (Elements tab only) */}
          {!isStickerTab && (
            <div className="space-y-2.5 rounded-[12px] border border-[var(--iqc-gold-border)]/60 bg-[var(--iqc-gold-bg)]/30 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--iqc-accent-text)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Custom Animated Particle Overlay
                </span>
                <button
                  type="button"
                  onClick={() => setShowParticleBuilder((prev) => !prev)}
                  className="inline-flex min-h-[36px] items-center rounded-full border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[11px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)]"
                >
                  {showParticleBuilder ? 'Hide Builder' : 'Create Custom Animated Particle Overlay'}
                </button>
              </div>

              {(showParticleBuilder ||
                (activeMotionEffect === 'custom-sprite' && Boolean(activeCustomParticle))) && (
                <div className="space-y-3 pt-1">
                  <button
                    type="button"
                    disabled={uploadingParticleSprite}
                    onClick={() => buyerParticleInputRef.current?.click()}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-3.5 py-2 text-[13px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-60"
                  >
                    <Upload className="h-4 w-4" />
                    {uploadingParticleSprite
                      ? 'Processing Particle Sprite...'
                      : activeCustomParticle
                        ? `Change Sprite (${activeCustomParticle.name})`
                        : 'Upload Particle Sprite (.png, .svg, .webp)'}
                  </button>
                  <input
                    ref={buyerParticleInputRef}
                    type="file"
                    accept=".png,.svg,.webp,.jpg,.jpeg,image/png,image/svg+xml,image/webp,image/jpeg"
                    onChange={(e) => void handleBuyerUploadParticleSprite(e)}
                    className="sr-only"
                    aria-label="Upload custom animated particle sprite"
                  />

                  <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--iqc-text-muted)]">
                    <input
                      type="checkbox"
                      checked={particleAutoRemoveBg}
                      onChange={(e) => setParticleAutoRemoveBg(e.target.checked)}
                      className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                    />
                    <span>Auto-remove solid background on PNG/JPG sprites</span>
                  </label>
                </div>
              )}
            </div>
          )}

          {/* Upload Custom Element / Sticker */}
          <div className="space-y-2.5 rounded-[12px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 p-3">
            <button
              type="button"
              disabled={uploadingCustom}
              onClick={() => buyerUploadInputRef.current?.click()}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-3.5 py-2 text-[13px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-60"
            >
              <Upload className="h-4 w-4" />
              {uploadingCustom
                ? `Processing ${singularLabel}...`
                : `+ Upload Custom ${singularLabel}`}
            </button>
            <input
              ref={buyerUploadInputRef}
              type="file"
              accept=".svg,.png,.webp,.gif,.webm,.mp4,.jpg,.jpeg,image/svg+xml,image/png,image/webp,image/gif,image/jpeg,video/webm,video/mp4"
              onChange={(e) => void handleBuyerUploadSticker(e)}
              className="sr-only"
              aria-label={`Upload custom ${singularLabel.toLowerCase()}`}
            />
            <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--iqc-text-muted)]">
              <input
                type="checkbox"
                checked={autoRemoveBg}
                onChange={(e) => setAutoRemoveBg(e.target.checked)}
                className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
              />
              <span>Auto-remove solid background on PNG/JPG uploads</span>
            </label>
            <p className="text-[11px] text-[var(--iqc-text-muted)]">
              Supports borderless .svg, .png, .webp, animated .gif, and looping .webm/.mp4. Saved to My Saved {pluralLabel}.
            </p>
          </div>
        </div>
      )}

      {/* Built-In + Published Custom Animated Falling & Particle Overlays (Elements tab only) */}
      {!isStickerTab && (
          <div className="space-y-2.5 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/45 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--iqc-accent-text)]">
                <Sparkles className="h-3.5 w-3.5" />
                Animated Falling Overlays
              </span>
              <div className="flex items-center gap-1.5">
                {selectedCategory !== 'featured' &&
                  selectedCategory !== 'animated-effects' && (
                    <button
                      type="button"
                      data-toggle-all-overlays="true"
                      onClick={() =>
                        setOverlayScope((prev) =>
                          prev === 'all' ? 'category' : 'all'
                        )
                      }
                      className={`inline-flex min-h-[34px] items-center rounded-full border px-2.5 text-[11px] font-semibold transition-colors ${
                        overlayScope === 'all'
                          ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                          : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                      }`}
                    >
                      {overlayScope === 'all'
                        ? `All Overlays (${BUILTIN_ANIMATED_OVERLAYS.length}+)`
                        : `All Overlays (${BUILTIN_ANIMATED_OVERLAYS.length}+)`}
                    </button>
                  )}
                <button
                  type="button"
                  data-toggle-ai-particle-agent="true"
                  onClick={() => setShowAiParticleAgent((prev) => !prev)}
                  className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold transition-colors ${
                    showAiParticleAgent
                      ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                      : 'border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)] hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]'
                  }`}
                >
                  <Wand2 className="h-3 w-3" />
                  {showAiParticleAgent ? 'Hide AI Agent' : 'AI Particle Agent'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowParticleBuilder((prev) => !prev)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 text-[11px] font-semibold text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
                >
                  <Upload className="h-3 w-3" />
                  {showParticleBuilder ? 'Close Upload' : '+ Custom Sprite'}
                </button>
                {activeMotionEffect !== 'none' && (
                  <button
                    type="button"
                    data-remove-falling-overlay="true"
                    onClick={() => onSelectMotionEffect('none')}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-red-400/50 bg-red-500/15 px-2.5 text-[11px] font-semibold text-red-300 transition-colors hover:bg-red-600 hover:text-white active:scale-95"
                  >
                    <X className="h-3 w-3" />
                    Remove Overlay
                  </button>
                )}
              </div>
            </div>

            {/* Dedicated AI Particle Overlay Agent (inline in Elements tab) */}
            {showAiParticleAgent && (
              <AiParticleAgentPanel
                mode="studio"
                onApplyOverlay={(result) => {
                  const nextConfig: CustomParticleConfig = {
                    name: result.name,
                    spriteUrl: result.spriteDataUrl,
                    motionPattern: result.motionPattern,
                    includeSparkles: result.includeSparkles,
                    particleSize: 28,
                    particleDensity: 28,
                    particleSpeed: 1.0,
                  };
                  onSaveBuyerCustomParticle({
                    ...nextConfig,
                    category: result.category,
                    subcategory: result.subcategory,
                    isFeatured: false,
                    fromSupabase: false,
                  });
                  onSelectCustomParticle(nextConfig);
                  onChangeMotionTuning?.(result.tuning);
                  setShowAiParticleAgent(false);
                }}
              />
            )}

            {/* Inline Custom Particle Sprite Uploader (accessible from any category) */}
            {showParticleBuilder && selectedCategory !== 'Custom' && (
              <div className="space-y-2.5 rounded-[10px] border border-[var(--iqc-gold-border)]/60 bg-[var(--iqc-surface)] p-2.5">
                <button
                  type="button"
                  disabled={uploadingParticleSprite}
                  onClick={() => buyerParticleInputRef.current?.click()}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-3.5 py-2 text-[12.5px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-60"
                >
                  <Upload className="h-4 w-4" />
                  {uploadingParticleSprite
                    ? 'Processing Particle Sprite...'
                    : 'Upload Custom Falling Sprite (.png, .svg, .webp)'}
                </button>
                <input
                  ref={buyerParticleInputRef}
                  type="file"
                  accept=".png,.svg,.webp,.jpg,.jpeg,image/png,image/svg+xml,image/webp,image/jpeg"
                  onChange={(e) => void handleBuyerUploadParticleSprite(e)}
                  className="sr-only"
                  aria-label="Upload custom animated particle sprite"
                />
                <label className="flex cursor-pointer items-center gap-2 text-[11.5px] text-[var(--iqc-text-muted)]">
                  <input
                    type="checkbox"
                    checked={particleAutoRemoveBg}
                    onChange={(e) => setParticleAutoRemoveBg(e.target.checked)}
                    className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                  />
                  <span>Auto-remove solid background on PNG/JPG sprites</span>
                </label>
              </div>
            )}

            <div className="grid max-h-[260px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
              {matchingAnimatedOverlays.map((ov) => {
                const isActive = activeMotionEffect === ov.id;
                return (
                  <button
                    key={ov.id}
                    type="button"
                    data-falling-overlay-tile={ov.id}
                    aria-pressed={isActive}
                    onClick={() => onSelectMotionEffect(isActive ? 'none' : ov.id)}
                    className={`relative flex min-h-[92px] flex-col items-center justify-center gap-1 rounded-[12px] border p-2 text-center shadow-none outline-none transition-all duration-150 hover:scale-[1.03] hover:bg-[var(--iqc-gold-bg)]/35 active:scale-95 ${
                      isActive
                        ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)]/55 ring-2 ring-[var(--iqc-accent)]'
                        : 'border-transparent bg-transparent'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute right-1.5 top-1.5 rounded-full bg-[var(--iqc-accent)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[var(--iqc-on-accent)]">
                        Active
                      </span>
                    )}
                    <svg
                      viewBox="0 0 84 64"
                      className="h-12 w-16 overflow-visible"
                      dangerouslySetInnerHTML={{ __html: ov.svgPreview }}
                    />
                    <span className="w-full truncate text-[11.5px] font-semibold text-[var(--iqc-text)]">
                      {ov.shortName}
                    </span>
                    <span className="w-full truncate text-[10px] text-[var(--iqc-accent-text)]">
                      {isActive
                        ? 'Tap to turn off'
                        : ov.subcategory
                          ? ov.subcategory
                          : ov.category}
                    </span>
                  </button>
                );
              })}

              {matchingCustomParticles.map((cp) => {
                const isActive =
                  activeMotionEffect === 'custom-sprite' &&
                  activeCustomParticle?.spriteUrl === cp.spriteUrl;
                return (
                  <button
                    key={`cp-${cp.id}`}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      if (isActive) {
                        onSelectMotionEffect('none');
                      } else {
                        onSelectCustomParticle({
                          id: cp.id,
                          name: cp.name,
                          spriteUrl: cp.spriteUrl,
                          motionPattern: cp.motionPattern,
                          includeSparkles: cp.includeSparkles,
                          particleSize: cp.particleSize,
                          particleDensity: cp.particleDensity,
                          particleSpeed: cp.particleSpeed,
                        });
                      }
                    }}
                    className={`flex min-h-[90px] flex-col items-center justify-center gap-1 rounded-[12px] border-0 bg-transparent p-2 text-center shadow-none outline-none transition-all duration-150 hover:scale-105 hover:bg-[var(--iqc-gold-bg)]/35 active:scale-95 ${
                      isActive
                        ? 'bg-[var(--iqc-gold-bg)]/45 ring-2 ring-[var(--iqc-accent)]'
                        : ''
                    }`}
                  >
                    <div className="flex h-12 w-16 items-center justify-center">
                      <img
                        src={cp.spriteUrl}
                        alt={cp.name}
                        crossOrigin="anonymous"
                        draggable={false}
                        className="max-h-11 max-w-14 object-contain"
                      />
                    </div>
                    <span className="w-full truncate text-[11.5px] font-semibold text-[var(--iqc-text)]">
                      {cp.name}
                    </span>
                    <span className="w-full truncate text-[10px] text-[var(--iqc-accent-text)]">
                      {isActive
                        ? 'Active • Tap to turn off'
                        : getCustomParticleMotionLabel(cp.motionPattern)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Live Speed, Density & Tint Tuning Controls for ANY Active Built-In or Custom Overlay */}
            {activeMotionEffect !== 'none' && onChangeMotionTuning && (
              <ParticleTuningControls
                tuning={motionTuning}
                onChange={onChangeMotionTuning}
                recentColors={recentColors}
                onRecordRecentColor={onRecordRecentColor}
                onRemoveRecentColor={onRemoveRecentColor}
                onClearRecentColors={onClearRecentColors}
              />
            )}

            {/* Compact Density / Intensity Selector for Built-In Overlays */}
            {activeOverlayTile && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--iqc-gold-border)]/50 bg-[var(--iqc-gold-bg)]/35 px-3 py-2">
                <span className="text-[12px] font-semibold text-[var(--iqc-text)]">
                  Density
                </span>
                <div
                  role="radiogroup"
                  aria-label="Animated overlay density"
                  className="inline-flex rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] p-0.5"
                >
                  {DENSITY_OPTIONS.map((opt) => {
                    const selected = motionDensity === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => onChangeMotionDensity(opt.id)}
                        className={`min-h-[36px] rounded-[8px] px-2.5 text-[11.5px] font-semibold transition-colors active:scale-95 ${
                          selected
                            ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                            : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Live Tuning Controls for Active Custom Sprite Particle Overlay */}
            {activeMotionEffect === 'custom-sprite' && activeCustomParticle && (
              <div className="space-y-3 rounded-[12px] border border-[var(--iqc-gold-border)]/60 bg-[var(--iqc-gold-bg)]/35 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[var(--iqc-text)]">
                    Tuning: {activeCustomParticle.name}
                  </span>
                  <label className="flex cursor-pointer items-center gap-2 text-[12px] font-medium text-[var(--iqc-text)]">
                    <input
                      type="checkbox"
                      checked={activeCustomParticle.includeSparkles}
                      onChange={(e) =>
                        onUpdateCustomParticle({ includeSparkles: e.target.checked })
                      }
                      className="h-4 w-4 rounded accent-[var(--iqc-accent)]"
                    />
                    <span>Add Twinkling Sparkles</span>
                  </label>
                </div>

                <div>
                  <label
                    htmlFor="buyer-particle-motion"
                    className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
                  >
                    Motion Pattern
                  </label>
                  <select
                    id="buyer-particle-motion"
                    value={activeCustomParticle.motionPattern}
                    onChange={(e) =>
                      onUpdateCustomParticle({
                        motionPattern: e.target.value as CustomParticleMotionPattern,
                      })
                    }
                    className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] font-medium text-[var(--iqc-text)]"
                  >
                    {CUSTOM_PARTICLE_MOTION_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <TouchSlider
                  id="buyer-particle-size"
                  label="Particle Size"
                  value={activeCustomParticle.particleSize}
                  min={12}
                  max={56}
                  step={2}
                  valueLabel={`${activeCustomParticle.particleSize}px`}
                  onChange={(v) => onUpdateCustomParticle({ particleSize: v })}
                />

                <TouchSlider
                  id="buyer-particle-density"
                  label="Density / Amount"
                  value={activeCustomParticle.particleDensity}
                  min={10}
                  max={65}
                  step={1}
                  buttonStep={5}
                  valueLabel={`${activeCustomParticle.particleDensity}`}
                  onChange={(v) => onUpdateCustomParticle({ particleDensity: v })}
                />

                <TouchSlider
                  id="buyer-particle-speed"
                  label="Speed"
                  value={activeCustomParticle.particleSpeed}
                  min={0.5}
                  max={2}
                  step={0.1}
                  buttonStep={0.2}
                  valueLabel={`${activeCustomParticle.particleSpeed.toFixed(1)}x`}
                  onChange={(v) => onUpdateCustomParticle({ particleSpeed: v })}
                />
              </div>
            )}
          </div>
        )}

      {/* 100% Borderless Element / Sticker Display Grid */}
      {selectedCategory === 'animated-effects' ? null : displayedItems.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/40 px-4 py-6 text-center text-[13px] text-[var(--iqc-text-muted)]">
          {selectedCategory === 'Custom'
            ? `No items in My Saved ${pluralLabel} yet. Upload or generate a custom ${singularLabel.toLowerCase()} above.`
            : `No ${pluralLabel.toLowerCase()} in this category yet. Choose another category or generate one above.`}
        </div>
      ) : (
        <div>
          {selectedCategory === 'featured' && (
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-[var(--iqc-text-muted)]">
              <span>Featured spotlight — 1 {singularLabel.toLowerCase()} per category</span>
              <span>Select a category above to browse all</span>
            </div>
          )}

          {selectedCategory === 'Custom' && (
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--iqc-accent-text)]">
              My Saved {pluralLabel} ({displayedItems.length})
            </div>
          )}

          <div className="grid max-h-[280px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
            {displayedItems.map((item) => {
              const isBuyerLocal =
                item.kind === 'custom' && !item.customElement?.fromSupabase;
              const isAdminSupabaseItem =
                isAdminSignedIn &&
                item.kind === 'custom' &&
                Boolean(item.customElement?.fromSupabase);
              return (
                <div
                  key={item.key}
                  draggable={isBuyerLocal && Boolean(item.customElement)}
                  data-saved-element-card={
                    isBuyerLocal && item.customElement ? item.customElement.id : undefined
                  }
                  onDragStart={
                    isBuyerLocal && item.customElement
                      ? (e) => {
                          const ce = item.customElement!;
                          const payload: DraggedElementPayload = {
                            source: 'saved',
                            id: ce.id,
                            name: ce.name,
                            elementUrl: ce.elementUrl,
                            mediaType: ce.mediaType,
                            currentCategory: ce.category,
                          };
                          setActiveDrag(payload);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData(
                            ELEMENT_DRAG_MIME,
                            JSON.stringify(payload)
                          );
                          e.dataTransfer.setData(
                            'text/plain',
                            JSON.stringify(payload)
                          );
                        }
                      : undefined
                  }
                  onDragEnd={isBuyerLocal ? () => setActiveDrag(null) : undefined}
                  className={`group relative ${
                    isBuyerLocal ? 'cursor-grab active:cursor-grabbing' : ''
                  }`}
                >
                  {isBuyerLocal && (
                    <span
                      aria-hidden="true"
                      title="Drag to another category pill to move"
                      className="pointer-events-none absolute left-1 top-1 z-10 flex h-6 w-5 items-center justify-center rounded bg-[var(--iqc-navy)]/70 text-[var(--iqc-text-muted)] opacity-70 transition-opacity group-hover:opacity-100"
                    >
                      <GripVertical className="h-3 w-3" />
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handlePlaceItem(item)}
                    className="flex min-h-[92px] w-full flex-col items-center justify-center gap-1.5 rounded-[12px] border-0 bg-transparent p-2 text-[var(--iqc-text)] shadow-none outline-none transition-[transform,opacity,background-color] duration-150 hover:scale-105 hover:bg-[var(--iqc-gold-bg)]/35 active:scale-95"
                  >
                    {selectedCategory === 'featured' && (
                      <span className="rounded-full bg-[var(--iqc-surface-elevated)]/90 px-2 py-0.5 text-[10px] font-semibold text-[var(--iqc-accent-text)]">
                        {item.category}
                      </span>
                    )}

                    <div className="flex h-12 w-full items-center justify-center">
                      {item.kind === 'builtin' && item.sticker ? (
                        <svg
                          viewBox={item.sticker.viewBox}
                          className="h-11 max-w-[125px] text-[var(--iqc-accent-text)]"
                          dangerouslySetInnerHTML={{
                            __html: renderStickerSvgMarkup(item.sticker, {
                              uid: `picker-${itemKind}-${item.sticker.id}`,
                            }),
                          }}
                        />
                      ) : item.customElement?.mediaType === 'video' ? (
                        <video
                          src={item.customElement.elementUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="max-h-12 max-w-[125px] object-contain"
                        />
                      ) : item.customElement ? (
                        <img
                          src={item.customElement.elementUrl}
                          alt={item.name}
                          crossOrigin="anonymous"
                          draggable={false}
                          className="max-h-12 max-w-[125px] object-contain"
                        />
                      ) : null}
                    </div>

                    <span className="w-full truncate text-center text-[11.5px] font-medium text-[var(--iqc-text)]">
                      {item.name}
                    </span>

                    {(item.subcategory || item.defaultAnimation !== 'none') && (
                      <span className="w-full truncate text-center text-[10px] text-[var(--iqc-text-muted)]">
                        {item.subcategory
                          ? item.subcategory
                          : getElementAnimationLabel(item.defaultAnimation)}
                      </span>
                    )}
                  </button>

                  {/* One-Click Restyle Button (built-in line-art & custom static items) */}
                  {(item.kind === 'builtin' ||
                    (item.customElement && item.customElement.mediaType !== 'video')) && (
                    <button
                      type="button"
                      data-restyle-element-btn={item.key}
                      aria-label={`Restyle ${item.name} with AI`}
                      title="One-Click Restyle with AI"
                      onClick={(e) => {
                        e.stopPropagation();
                        setRestyleTarget({
                          name: item.name,
                          previewSvgMarkup:
                            item.kind === 'builtin' && item.sticker
                              ? renderStickerSvgMarkup(item.sticker, {
                                  uid: `restyle-${item.sticker.id}`,
                                })
                              : undefined,
                          previewViewBox:
                            item.kind === 'builtin' && item.sticker
                              ? item.sticker.viewBox
                              : undefined,
                          previewImageUrl: item.customElement?.elementUrl,
                        });
                      }}
                      className="absolute bottom-7 right-1 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-[#F3D89B]/45 bg-[#0F1C2E]/88 text-[#F3D89B] opacity-0 shadow-sm transition-all duration-150 hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)] group-hover:opacity-100 focus:opacity-100"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {isBuyerLocal && item.customElement && (
                    <div className="absolute right-1 top-1 flex items-center gap-1">
                      {!isStickerTab && item.customElement.mediaType !== 'video' && (
                        <button
                          type="button"
                          data-use-as-falling-overlay={item.customElement.id}
                          aria-label={`Use ${item.name} as falling overlay`}
                          title="Use as full-screen falling overlay"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUseAsFallingOverlay(
                              item.name,
                              item.customElement!.elementUrl
                            );
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--iqc-navy)]/85 text-[#F3D89B] opacity-95 transition-colors hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={
                          canDownloadFiles(downloadAccess)
                            ? `Download custom ${singularLabel.toLowerCase()} ${item.name}`
                            : `${LOCKED_DOWNLOAD_LABEL} — ${item.name}`
                        }
                        title={
                          canDownloadFiles(downloadAccess)
                            ? `Download ${item.name}`
                            : LOCKED_DOWNLOAD_LABEL
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          triggerGatedAssetDownload(
                            item.customElement!.elementUrl,
                            item.name,
                            item.customElement!.mediaType,
                            downloadAccess,
                            onRequestUnlockCheckout
                          );
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--iqc-navy)]/85 text-[var(--iqc-accent-text)] opacity-90 transition-colors hover:bg-[var(--iqc-accent)] hover:text-[var(--iqc-on-accent)]"
                      >
                        {canDownloadFiles(downloadAccess) ? (
                          <Download className="h-3.5 w-3.5" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        data-delete-saved-element={item.customElement.id}
                        aria-label={`Delete saved ${singularLabel.toLowerCase()} ${item.name}`}
                        title="Delete permanently"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingDeleteItem(item.customElement!);
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--iqc-navy)]/85 text-red-300 opacity-95 transition-colors hover:bg-red-600 hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Admin-Only Delete Button on Supabase-Published Custom Elements/Stickers */}
                  {isAdminSupabaseItem && item.customElement && onAdminDeletePublishedElement && (
                    <div className="absolute right-1 top-1 z-10">
                      <button
                        type="button"
                        data-admin-delete-element={item.customElement.id}
                        aria-label={`Delete published ${singularLabel.toLowerCase()} ${item.name}`}
                        title="Delete from Supabase library"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingDeleteItem(item.customElement!);
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-red-400/50 bg-[#0F1C2E]/90 text-red-300 shadow-sm transition-colors hover:bg-red-600 hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Placed Elements & Stickers Inspector */}
      <div className="border-t border-[var(--iqc-divider)] pt-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[14px] font-semibold text-[var(--iqc-text)]">
            Selected {singularLabel.toLowerCase()} ({elements.length} on canvas)
          </span>
          {elements.length > 0 && (
            <span className="inline-flex items-center gap-1 text-[12px] text-[var(--iqc-text-muted)]">
              <Move className="h-3.5 w-3.5" />
              Drag on canvas
            </span>
          )}
        </div>

        {elements.length === 0 ? (
          <p className="rounded-[12px] border border-dashed border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/50 px-3.5 py-4 text-center text-[13px] text-[var(--iqc-text-muted)]">
            Click any {singularLabel.toLowerCase()} above to place it—then animate, resize, or drag it anywhere on your invite.
          </p>
        ) : !selectedElement ? (
          <div className="space-y-2">
            <p className="text-[12px] text-[var(--iqc-text-muted)]">
              Click an item on the canvas or choose one below to edit:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {elements.map((el, idx) => {
                const def = !el.customUrl ? getStickerById(el.stickerId) : undefined;
                return (
                  <button
                    key={el.uid}
                    type="button"
                    onClick={() => onSelectElement(el.uid)}
                    className="min-h-[44px] rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-1.5 text-[12px] font-medium text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
                  >
                    {el.customLabel || def?.label || `Item ${idx + 1}`}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5 rounded-[14px] border border-[var(--iqc-accent)]/70 bg-[var(--iqc-input-bg)]/80 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[var(--iqc-text)]">
                {selectedElement.customLabel || selectedDef?.label || singularLabel}
              </span>
              <div className="flex items-center gap-1.5">
                {isSelectedCustomMedia && selectedElement.customUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      triggerGatedAssetDownload(
                        selectedElement.customUrl!,
                        selectedElement.customLabel || `custom-${itemKind}`,
                        selectedElement.mediaType ?? 'image',
                        downloadAccess,
                        onRequestUnlockCheckout
                      )
                    }
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)]"
                  >
                    {canDownloadFiles(downloadAccess) ? (
                      <>
                        <Download className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                        Download
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                        {LOCKED_DOWNLOAD_LABEL}
                      </>
                    )}
                  </button>
                )}
                {!isSelectedCustomMedia && (
                  <button
                    type="button"
                    onClick={() => onMatchElementToTheme(selectedElement.uid)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors duration-150 hover:border-[var(--iqc-accent)]"
                  >
                    <Wand2 className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                    Match Theme
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDeleteElement(selectedElement.uid)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--iqc-oxblood-text)] transition-opacity duration-150 hover:opacity-90"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>

            {/* Per-Element Animation Effect Selector + Speed & Intensity Sliders */}
            <div className="space-y-3 rounded-[12px] border border-[var(--iqc-gold-border)]/45 bg-[var(--iqc-gold-bg)]/35 p-3">
              <div>
                <label
                  htmlFor={`${itemKind}-animation-preset`}
                  className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold text-[var(--iqc-accent-text)]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Animation effect
                </label>
                <select
                  id={`${itemKind}-animation-preset`}
                  value={activeAnimation}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.uid, {
                      animation: e.target.value as ElementAnimationPreset,
                    })
                  }
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] font-medium text-[var(--iqc-text)]"
                >
                  {ELEMENT_ANIMATION_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {activeAnimation !== 'none' && (
                <div className="space-y-2.5">
                  <TouchSlider
                    id={`${itemKind}-animation-speed`}
                    label="Animation speed"
                    value={selectedElement.animationSpeed ?? 1}
                    min={0.5}
                    max={2}
                    step={0.1}
                    buttonStep={0.25}
                    valueLabel={`${(selectedElement.animationSpeed ?? 1).toFixed(2)}x`}
                    onChange={(val, opts) =>
                      onUpdateElement(
                        selectedElement.uid,
                        { animationSpeed: val },
                        opts
                      )
                    }
                  />

                  <TouchSlider
                    id={`${itemKind}-animation-intensity`}
                    label="Animation intensity"
                    value={selectedElement.animationIntensity ?? 100}
                    min={25}
                    max={150}
                    step={5}
                    buttonStep={15}
                    valueLabel={`${selectedElement.animationIntensity ?? 100}%`}
                    onChange={(val, opts) =>
                      onUpdateElement(
                        selectedElement.uid,
                        { animationIntensity: val },
                        opts
                      )
                    }
                  />
                </div>
              )}
            </div>

            {/* Editable Badge / Speech Bubble Text Input */}
            {selectedDef?.editableText && (
              <div>
                <label
                  htmlFor={`${itemKind}-custom-text-input`}
                  className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold text-[var(--iqc-accent-text)]"
                >
                  <Type className="h-3.5 w-3.5" />
                  Badge / Bubble Text
                </label>
                <input
                  id={`${itemKind}-custom-text-input`}
                  type="text"
                  maxLength={24}
                  value={selectedElement.customText ?? selectedDef.defaultLabel ?? ''}
                  onChange={(e) =>
                    onUpdateElement(
                      selectedElement.uid,
                      { customText: e.target.value },
                      { coalesce: true }
                    )
                  }
                  placeholder={selectedDef.defaultLabel || 'PARTY!'}
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[14px] font-semibold text-[var(--iqc-text)]"
                />
              </div>
            )}

            {/* Element Finish & Texture Selector (built-in SVG elements) */}
            {!isSelectedCustomMedia && (
              <div>
                <label
                  htmlFor={`${itemKind}-finish-select`}
                  className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
                >
                  Finish &amp; texture
                </label>
                <select
                  id={`${itemKind}-finish-select`}
                  value={selectedElement.finish ?? 'solid'}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.uid, {
                      finish: e.target.value as ElementFinish,
                    })
                  }
                  className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] font-medium text-[var(--iqc-text)]"
                >
                  {ELEMENT_FINISH_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-3">
              <TouchSlider
                id={`${itemKind}-scale-slider`}
                label="Size"
                value={selectedElement.scale}
                min={0.4}
                max={2.2}
                step={0.05}
                buttonStep={0.1}
                valueLabel={`${Math.round(selectedElement.scale * 100)}%`}
                onChange={(val, opts) =>
                  onUpdateElement(selectedElement.uid, { scale: val }, opts)
                }
              />

              <TouchSlider
                id={`${itemKind}-rotation-slider`}
                label="Rotate"
                value={selectedElement.rotation}
                min={-180}
                max={180}
                step={1}
                buttonStep={15}
                valueLabel={`${selectedElement.rotation}°`}
                onChange={(val, opts) =>
                  onUpdateElement(selectedElement.uid, { rotation: val }, opts)
                }
              />

              <TouchSlider
                id={`${itemKind}-opacity-slider`}
                label="Opacity"
                value={selectedElement.opacity}
                min={0.1}
                max={1}
                step={0.05}
                buttonStep={0.1}
                valueLabel={`${Math.round(selectedElement.opacity * 100)}%`}
                onChange={(val, opts) =>
                  onUpdateElement(selectedElement.uid, { opacity: val }, opts)
                }
              />
            </div>

            {/* Full-Spectrum Color Picker (built-in SVG elements) */}
            {!isSelectedCustomMedia && (
              <SpectrumColorPicker
                compact
                value={selectedElement.color}
                onChange={(hex, opts) =>
                  onUpdateElement(selectedElement.uid, { color: hex }, opts)
                }
                recentColors={recentColors}
                onRecordRecent={onRecordRecentColor}
                onRemoveRecent={onRemoveRecentColor}
                onClearRecent={onClearRecentColors}
                label={`${singularLabel} Color`}
              />
            )}
          </div>
        )}
      </div>
      {/* One-Click AI Restyle Popover for Built-In Line Art & Saved Items */}
      <ElementRestylePopover
        item={restyleTarget}
        itemKind={itemKind}
        initialStyleId={aiArtStyle}
        onClose={() => setRestyleTarget(null)}
        onRestyle={async (target, styleId, customText) => {
          const result = await generateCategoryLockedAiAsset(
            itemKind,
            target.name,
            {
              styleId,
              customStyleText: customText,
              isRestyle: true,
            }
          );
          setPendingDraft({
            name: result.name,
            elementUrl: result.transparentDataUrl,
            mediaType: 'image',
            savedLocally: false,
          });
          showCategoryToast(`Restyled "${target.name}" — ready to add or drag to a category!`);
        }}
      />

      {/* Delete Confirmation Modal for Saved & Admin-Published Elements/Stickers */}
      <ElementDeleteConfirmModal
        item={pendingDeleteItem}
        singularLabel={singularLabel}
        onClose={() => setPendingDeleteItem(null)}
        onConfirmDelete={handleConfirmDeleteElement}
      />
    </div>
  );
}
