import { useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  Download,
  Globe,
  GripVertical,
  Loader2,
  Lock,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type {
  CustomFramePhotoShape,
  HolidaySubcategory,
  StudioMainCategory,
} from '../../types/evite';
import {
  MAJOR_HOLIDAY_SUBCATEGORIES,
  MINOR_HOLIDAY_SUBCATEGORIES,
} from '../../data/categories';
import {
  getArtStyleById,
  type AssetArtStyleId,
} from '../../utils/assetArtStyles';
import { processCustomFrameImage } from '../../utils/frameTransparency';
import {
  canDownloadFiles,
  guardedDownloadUrl,
  LOCKED_DOWNLOAD_LABEL,
  type DownloadAccessState,
} from '../../utils/downloadGate';
import { FRAME_DROP_CATEGORIES } from '../../utils/savedFramesStorage';
import { ArtStylePicker } from '../shared/ArtStylePicker';
import { trackStudioEvent } from '../../services/analyticsService';
import { FRAME_DRAG_MIME, type DraggedFramePayload } from './FrameCategoryDropBar';

const AI_FRAME_USAGE_KEY = 'iqc_ai_frame_gen_count';
const PUBLIC_AI_FRAME_CAP = 3;

const OPENING_SHAPES: { id: CustomFramePhotoShape; label: string }[] = [
  { id: 'arch', label: 'Arch' },
  { id: 'circle', label: 'Circle' },
  { id: 'oval', label: 'Oval' },
  { id: 'heart', label: 'Heart' },
  { id: 'rectangle', label: 'Rectangle' },
];

const INSPIRATION_CHIPS = [
  'Gold botanical wedding arch',
  'Silver crystal snowflake circle',
  'Art Deco Gatsby border',
  'Blush floral baby shower heart',
];

const CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundImage:
    'conic-gradient(#24344c 90deg, #1b2a40 90deg 180deg, #24344c 180deg 270deg, #1b2a40 270deg)',
  backgroundSize: '14px 14px',
};

interface GeneratedFrameResult {
  imageUrl: string;
  silhouetteMaskUrl?: string;
  suggestedName: string;
  category: StudioMainCategory;
  subcategory: HolidaySubcategory | null;
  recommendedCutoutShape: CustomFramePhotoShape;
  recommendedMaskScale: number;
}

interface AiFrameAgentPanelProps {
  isAdminSignedIn: boolean;
  isAdminSandboxActive: boolean;
  downloadAccess: DownloadAccessState;
  onRequestUnlockCheckout: () => void;
  onApplyFrameToCard: (input: {
    imageUrl: string;
    silhouetteMaskUrl?: string;
    customShape: CustomFramePhotoShape;
    photoMaskScale: number;
  }) => void;
  onSaveFrameToCategory: (
    input: {
      name: string;
      imageUrl: string;
      silhouetteMaskUrl?: string;
      defaultShape: CustomFramePhotoShape;
      photoMaskScale: number;
    },
    category: StudioMainCategory,
    subcategory?: HolidaySubcategory | null
  ) => Promise<void>;
  onAdminPublishFrame?: (input: {
    name: string;
    imageUrl: string;
    defaultShape: CustomFramePhotoShape;
    photoMaskScale: number;
    category: StudioMainCategory;
    subcategory: HolidaySubcategory | null;
  }) => Promise<void>;
  onStartDragFrame?: (payload: DraggedFramePayload | null) => void;
}

function readPublicGenCount(): number {
  try {
    const raw = window.localStorage.getItem(AI_FRAME_USAGE_KEY);
    const num = Number(raw || '0');
    return Number.isFinite(num) && num >= 0 ? num : 0;
  } catch {
    return 0;
  }
}

export function AiFrameAgentPanel({
  isAdminSignedIn,
  isAdminSandboxActive,
  downloadAccess,
  onRequestUnlockCheckout,
  onApplyFrameToCard,
  onSaveFrameToCategory,
  onAdminPublishFrame,
  onStartDragFrame,
}: AiFrameAgentPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [promptError, setPromptError] = useState<string | null>(null);
  const [openingShape, setOpeningShape] = useState<CustomFramePhotoShape>('arch');
  const [artStyle, setArtStyle] = useState<AssetArtStyleId | 'none'>('gold-foil');
  const [customStyleText, setCustomStyleText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedFrameResult | null>(null);
  const [frameName, setFrameName] = useState('');
  const [saveCategory, setSaveCategory] = useState<StudioMainCategory>('Weddings');
  const [saveHoliday, setSaveHoliday] = useState<HolidaySubcategory>('Christmas');
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [genCount, setGenCount] = useState<number>(() => readPublicGenCount());

  const promptInputRef = useRef<HTMLInputElement>(null);
  const unlockedDownload = canDownloadFiles(downloadAccess);
  const remainingPublicGens = Math.max(0, PUBLIC_AI_FRAME_CAP - genCount);
  const isCapped = !isAdminSandboxActive && remainingPublicGens <= 0;

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const handleGenerate = async () => {
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt) {
      setPromptError('Please describe the picture frame you want to design.');
      promptInputRef.current?.focus();
      return;
    }
    if (isCapped) {
      setApiError(
        `Free session preview limit (${PUBLIC_AI_FRAME_CAP} AI frames) reached.`
      );
      return;
    }

    setPromptError(null);
    setApiError(null);
    setIsGenerating(true);
    trackStudioEvent('ai_generate', {
      category: 'AI Frame',
      label: openingShape,
    });

    try {
      const styleClause =
        artStyle === 'none'
          ? ''
          : artStyle === 'custom'
            ? customStyleText.trim()
              ? `Rendered in ${customStyleText.trim()} artistic illustration style.`
              : ''
            : `Rendered in ${getArtStyleById(artStyle).promptRecipe}.`;
      const res = await fetch('/.netlify/functions/create-ai-frame', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: cleanPrompt,
          openingShape,
          styleDirective: styleClause,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.imageUrl) {
        throw new Error(
          data?.error || 'Could not generate custom frame right now.'
        );
      }

      // Run white center & exterior background knockout automatically
      let processedUrl = data.imageUrl as string;
      let silhouetteMaskUrl: string | undefined;
      try {
        const blobRes = await fetch(processedUrl);
        const blob = await blobRes.blob();
        const file = new File([blob], 'ai-frame.png', {
          type: blob.type || 'image/png',
        });
        const processed = await processCustomFrameImage(file, true);
        processedUrl = processed.dataUrl;
        silhouetteMaskUrl = processed.silhouetteMaskDataUrl;
      } catch {
        // Fallback to raw image if canvas knockout fails
      }

      const generated: GeneratedFrameResult = {
        imageUrl: processedUrl,
        silhouetteMaskUrl,
        suggestedName: data.suggestedName || 'AI Designer Frame',
        category: (data.category as StudioMainCategory) || 'Custom',
        subcategory: (data.subcategory as HolidaySubcategory | null) ?? null,
        recommendedCutoutShape:
          (data.recommendedCutoutShape as CustomFramePhotoShape) || openingShape,
        recommendedMaskScale:
          typeof data.recommendedMaskScale === 'number'
            ? data.recommendedMaskScale
            : 82,
      };

      setResult(generated);
      setFrameName(generated.suggestedName);
      setSaveCategory(generated.category);
      if (generated.subcategory) {
        setSaveHoliday(generated.subcategory);
      }

      if (!isAdminSandboxActive) {
        const nextCount = genCount + 1;
        setGenCount(nextCount);
        try {
          window.localStorage.setItem(AI_FRAME_USAGE_KEY, String(nextCount));
        } catch {
          // Ignore storage quota errors
        }
      }
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Frame generation failed.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div
      data-ai-frame-agent="true"
      className="rounded-[14px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)]/55"
    >
      <button
        type="button"
        aria-expanded={isOpen}
        data-ai-frame-agent-toggle="true"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex min-h-[46px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
      >
        <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--iqc-text)]">
          <Wand2 className="h-4 w-4 text-[var(--iqc-accent-text)]" />
          AI Frame Designer Agent
          <span className="rounded-full border border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--iqc-accent-text)]">
            {isAdminSandboxActive
              ? 'Unlimited'
              : `${remainingPublicGens}/${PUBLIC_AI_FRAME_CAP} free`}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--iqc-accent-text)] transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="space-y-3 border-t border-[var(--iqc-gold-border)]/70 p-3.5">
          <p className="text-[11.5px] leading-relaxed text-[var(--iqc-text-muted)]">
            Strictly designs isolated decorative picture frames with clean transparent photo windows—never scenes or text.
          </p>

          {/* Opening Shape Quick-Pick Pills */}
          <div>
            <span className="mb-1.5 block text-[11.5px] font-semibold text-[var(--iqc-text)]">
              Opening Shape
            </span>
            <div
              role="radiogroup"
              aria-label="AI frame opening shape"
              className="flex flex-wrap gap-1.5"
            >
              {OPENING_SHAPES.map((shape) => {
                const active = openingShape === shape.id;
                return (
                  <button
                    key={shape.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setOpeningShape(shape.id)}
                    className={`min-h-[34px] rounded-full border px-3 text-[11.5px] font-semibold transition-colors ${
                      active
                        ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                        : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                    }`}
                  >
                    {shape.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Unified 16 Artistic Styles + Custom */}
          <ArtStylePicker
            compact
            value={artStyle}
            customStyleText={customStyleText}
            onChangeStyle={setArtStyle}
            onChangeCustomStyle={setCustomStyleText}
            allowNone
            selectId="ai-frame-art-style"
          />

          {/* Required Prompt Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="ai-frame-prompt-input"
                className="text-[12px] font-semibold text-[var(--iqc-text)]"
              >
                Describe your frame
              </label>
              <span className="inline-flex items-center rounded-full border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[var(--iqc-accent-text)]">
                * Required
              </span>
            </div>
            <input
              ref={promptInputRef}
              id="ai-frame-prompt-input"
              data-ai-frame-prompt="true"
              type="text"
              required
              aria-required="true"
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (promptError) setPromptError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleGenerate();
                }
              }}
              placeholder="e.g., Gold botanical wedding arch with delicate roses..."
              className={`min-h-[44px] w-full rounded-[10px] border bg-[var(--iqc-surface)] px-3 py-2 text-[13px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-muted)]/75 focus:outline-none ${
                promptError
                  ? 'border-amber-400 ring-1 ring-amber-400/50'
                  : 'border-[var(--iqc-border-strong)] focus:border-[var(--iqc-accent)]'
              }`}
            />
            {promptError && (
              <p
                role="alert"
                data-ai-frame-validation="true"
                className="text-[11.5px] font-medium text-amber-400"
              >
                {promptError}
              </p>
            )}
          </div>

          {/* Inspiration Chips */}
          <div className="flex flex-wrap gap-1.5">
            {INSPIRATION_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setPrompt(chip);
                  setPromptError(null);
                  if (chip.toLowerCase().includes('circle')) setOpeningShape('circle');
                  else if (chip.toLowerCase().includes('heart')) setOpeningShape('heart');
                  else if (chip.toLowerCase().includes('arch')) setOpeningShape('arch');
                  else setOpeningShape('rectangle');
                }}
                className="rounded-full border border-[var(--iqc-border)] bg-[var(--iqc-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Generate CTA */}
          <button
            type="button"
            data-ai-frame-generate-btn="true"
            disabled={isGenerating || isCapped}
            onClick={() => void handleGenerate()}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-4 py-2 text-[13px] font-semibold text-[var(--iqc-on-accent)] shadow-xs transition-[background-color] hover:bg-[var(--iqc-accent-hover)] disabled:opacity-60"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Designing Transparent Frame...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Design AI Picture Frame
              </>
            )}
          </button>

          {apiError && (
            <p className="rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 py-2 text-[12px] text-[var(--iqc-oxblood-text)]">
              {apiError}
            </p>
          )}

          {/* Generated Result Card */}
          {result && (
            <div
              draggable
              onDragStart={(e) => {
                const payload: DraggedFramePayload = {
                  source: 'ai',
                  name: frameName.trim() || result.suggestedName,
                  imageUrl: result.imageUrl,
                  silhouetteMaskUrl: result.silhouetteMaskUrl,
                  defaultShape: result.recommendedCutoutShape,
                  photoMaskScale: result.recommendedMaskScale,
                };
                onStartDragFrame?.(payload);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData(FRAME_DRAG_MIME, JSON.stringify(payload));
                e.dataTransfer.setData('text/plain', JSON.stringify(payload));
              }}
              onDragEnd={() => onStartDragFrame?.(null)}
              className="space-y-3 rounded-[12px] border border-[var(--iqc-accent)] bg-[var(--iqc-surface)] p-3"
            >
              <div className="flex items-center gap-3">
                <span
                  title="Drag onto a category pill to save"
                  className="cursor-grab text-[var(--iqc-accent-text)] active:cursor-grabbing"
                >
                  <GripVertical className="h-4 w-4" />
                </span>
                <div
                  className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[var(--iqc-border)] p-1.5"
                  style={CHECKERBOARD_STYLE}
                >
                  <img
                    src={result.imageUrl}
                    alt={frameName || result.suggestedName}
                    className="max-h-full max-w-full object-contain"
                    draggable={false}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <input
                    type="text"
                    aria-label="Generated frame name"
                    value={frameName}
                    onChange={(e) => setFrameName(e.target.value)}
                    onMouseDown={(e) => e.stopPropagation()}
                    className="min-h-[34px] w-full rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[12.5px] font-semibold text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none"
                  />
                  <p className="text-[11px] text-[var(--iqc-text-muted)]">
                    Recommended cutout:{' '}
                    <strong className="capitalize text-[var(--iqc-text)]">
                      {result.recommendedCutoutShape}
                    </strong>{' '}
                    • Mask {result.recommendedMaskScale}%
                  </p>
                </div>
              </div>

              {/* Apply to Card */}
              <button
                type="button"
                onClick={() => {
                  onApplyFrameToCard({
                    imageUrl: result.imageUrl,
                    silhouetteMaskUrl: result.silhouetteMaskUrl,
                    customShape: result.recommendedCutoutShape,
                    photoMaskScale: result.recommendedMaskScale,
                  });
                  flashNotice('Applied frame & auto-matched cutout shape!');
                }}
                className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[10px] bg-[var(--iqc-accent)] px-3 text-[12.5px] font-semibold text-[var(--iqc-on-accent)] hover:bg-[var(--iqc-accent-hover)]"
              >
                <Check className="h-4 w-4" />
                Apply to Card
              </button>

              {/* Save to Category / Sub-Category */}
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  aria-label="Save AI frame to category"
                  value={saveCategory}
                  onChange={(e) =>
                    setSaveCategory(e.target.value as StudioMainCategory)
                  }
                  className="min-h-[38px] flex-1 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2 text-[12px] font-medium text-[var(--iqc-text)]"
                >
                  {FRAME_DROP_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      Save to: {cat}
                    </option>
                  ))}
                </select>
                {saveCategory === 'Holidays' && (
                  <select
                    aria-label="Holiday sub-category for AI frame"
                    value={saveHoliday}
                    onChange={(e) =>
                      setSaveHoliday(e.target.value as HolidaySubcategory)
                    }
                    className="min-h-[38px] rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2 text-[12px] font-medium text-[var(--iqc-text)]"
                  >
                    {[
                      ...MAJOR_HOLIDAY_SUBCATEGORIES,
                      ...MINOR_HOLIDAY_SUBCATEGORIES,
                    ].map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={async () => {
                    setIsSaving(true);
                    try {
                      await onSaveFrameToCategory(
                        {
                          name: frameName.trim() || result.suggestedName,
                          imageUrl: result.imageUrl,
                          silhouetteMaskUrl: result.silhouetteMaskUrl,
                          defaultShape: result.recommendedCutoutShape,
                          photoMaskScale: result.recommendedMaskScale,
                        },
                        saveCategory,
                        saveCategory === 'Holidays' ? saveHoliday : null
                      );
                      flashNotice(
                        `Saved to ${saveCategory}${
                          saveCategory === 'Holidays' ? ` • ${saveHoliday}` : ''
                        }!`
                      );
                    } finally {
                      setIsSaving(false);
                    }
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
                >
                  <Bookmark className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                  Save
                </button>
              </div>

              {/* Admin Publish + Paywall-Gated Download */}
              <div className="flex flex-wrap items-center gap-2">
                {isAdminSignedIn && onAdminPublishFrame && (
                  <button
                    type="button"
                    disabled={isPublishing}
                    onClick={async () => {
                      setIsPublishing(true);
                      try {
                        await onAdminPublishFrame({
                          name: frameName.trim() || result.suggestedName,
                          imageUrl: result.imageUrl,
                          defaultShape: result.recommendedCutoutShape,
                          photoMaskScale: result.recommendedMaskScale,
                          category: saveCategory,
                          subcategory:
                            saveCategory === 'Holidays' ? saveHoliday : null,
                        });
                        flashNotice('Published live to Supabase Frames!');
                      } finally {
                        setIsPublishing(false);
                      }
                    }}
                    className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-accent-text)] hover:border-[var(--iqc-accent)] disabled:opacity-60"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    {isPublishing ? 'Publishing...' : 'Publish Live'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (!unlockedDownload) {
                      onRequestUnlockCheckout();
                      return;
                    }
                    const slug = (frameName || 'ai-frame')
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-');
                    guardedDownloadUrl(
                      result.imageUrl,
                      `${slug || 'ai-frame'}.png`,
                      downloadAccess
                    );
                  }}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[12px] font-semibold text-[var(--iqc-text)] hover:border-[var(--iqc-accent)]"
                >
                  {unlockedDownload ? (
                    <>
                      <Download className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                      Download PNG
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
                      {LOCKED_DOWNLOAD_LABEL}
                    </>
                  )}
                </button>
              </div>

              {statusNotice && (
                <p className="text-[11.5px] font-medium text-[var(--iqc-accent-text)]">
                  {statusNotice}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
