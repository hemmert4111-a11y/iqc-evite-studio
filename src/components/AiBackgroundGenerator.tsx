import { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import type { AspectRatioMode } from '../types/evite';
import {
  AI_ART_STYLES,
  AI_COLOR_MOODS,
  AI_COMPOSITIONS,
  generateAiBackground,
  getRemainingCustomerGenerations,
  MAX_FREE_AI_GENERATIONS,
  recordCustomerGenerationUsed,
  type AiArtStyle,
  type AiComposition,
} from '../services/aiBackgroundService';

interface AiBackgroundGeneratorProps {
  mode: 'customer' | 'admin';
  unlimited?: boolean;
  aspectRatio: AspectRatioMode;
  onGenerated: (imageUrl: string, suggestedName: string) => void;
}

export function AiBackgroundGenerator({
  mode,
  unlimited = false,
  aspectRatio,
  onGenerated,
}: AiBackgroundGeneratorProps) {
  const [artStyle, setArtStyle] = useState<AiArtStyle>('Watercolor');
  const [colorMood, setColorMood] = useState<string>('Soft Ivory & Sage');
  const [composition, setComposition] = useState<AiComposition>('Open Center');
  const [motif, setMotif] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remainingFree, setRemainingFree] = useState<number>(() =>
    getRemainingCustomerGenerations()
  );

  const isUnlimited = mode === 'admin' || unlimited;
  const isLimitReached = !isUnlimited && remainingFree <= 0;

  const handleGenerate = async () => {
    if (isLimitReached || isGenerating) return;
    setIsGenerating(true);
    setError(null);

    try {
      const result = await generateAiBackground({
        theme: motif.trim(),
        artStyle,
        colorMood,
        composition,
        aspectRatio,
        mode: isUnlimited ? 'admin' : 'buyer',
      });

      if (!isUnlimited) {
        const nextRemaining = recordCustomerGenerationUsed();
        setRemainingFree(nextRemaining);
      }

      const suggestedName = motif.trim()
        ? motif.trim().slice(0, 36)
        : `${artStyle} ${colorMood.split('&')[0].trim()}`;

      onGenerated(result.imageUrl, suggestedName);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not generate background. Please try again.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-3.5 rounded-[14px] border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/65 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-[var(--iqc-accent-text)]" />
          <span className="text-[13px] font-semibold text-[var(--iqc-text)]">
            {mode === 'admin'
              ? 'AI Background Studio (Background-Only)'
              : 'Generate Custom AI Background'}
          </span>
        </div>

        {mode === 'customer' && (
          <span
            className="tabular-nums rounded-[8px] border px-2 py-0.5 text-[12px] font-medium"
            style={
              isUnlimited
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
            {isUnlimited
              ? 'Unlimited (Admin)'
              : `${remainingFree} / ${MAX_FREE_AI_GENERATIONS} free left`}
          </span>
        )}
      </div>

      {/* Art Style Pills */}
      <div>
        <span className="mb-1.5 block text-[12px] font-medium text-[var(--iqc-text-muted)]">
          Art style
        </span>
        <div
          role="radiogroup"
          aria-label="AI background art style"
          className="flex flex-wrap gap-1.5"
        >
          {AI_ART_STYLES.map((style) => {
            const active = artStyle === style;
            return (
              <button
                key={style}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setArtStyle(style)}
                className={`min-h-[38px] rounded-[8px] border px-2.5 py-1 text-[12px] font-medium transition-[background-color,border-color,color] duration-150 ${
                  active
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                }`}
              >
                {style}
              </button>
            );
          })}
        </div>
      </div>

      {/* Color Mood Pills */}
      <div>
        <span className="mb-1.5 block text-[12px] font-medium text-[var(--iqc-text-muted)]">
          Color mood
        </span>
        <div
          role="radiogroup"
          aria-label="AI background color mood"
          className="flex flex-wrap gap-1.5"
        >
          {AI_COLOR_MOODS.map((mood) => {
            const active = colorMood === mood;
            return (
              <button
                key={mood}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setColorMood(mood)}
                className={`min-h-[38px] rounded-[8px] border px-2.5 py-1 text-[12px] font-medium transition-[background-color,border-color,color] duration-150 ${
                  active
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                }`}
              >
                {mood}
              </button>
            );
          })}
        </div>
      </div>

      {/* Composition Pills */}
      <div>
        <span className="mb-1.5 block text-[12px] font-medium text-[var(--iqc-text-muted)]">
          Composition (keeps center clean for text)
        </span>
        <div
          role="radiogroup"
          aria-label="AI background composition"
          className="grid grid-cols-3 gap-1.5"
        >
          {AI_COMPOSITIONS.map((comp) => {
            const active = composition === comp;
            return (
              <button
                key={comp}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setComposition(comp)}
                className={`min-h-[40px] rounded-[8px] border px-2 py-1 text-[12px] font-medium transition-[background-color,border-color,color] duration-150 ${
                  active
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                    : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                }`}
              >
                {comp}
              </button>
            );
          })}
        </div>
      </div>

      {/* Short Motif Input */}
      <div>
        <label
          htmlFor={`ai-motif-${mode}`}
          className="mb-1 block text-[12px] font-medium text-[var(--iqc-text-muted)]"
        >
          Optional motif (background artwork only — no text)
        </label>
        <input
          id={`ai-motif-${mode}`}
          type="text"
          value={motif}
          onChange={(e) => setMotif(e.target.value)}
          maxLength={100}
          placeholder="e.g., delicate olive branches, winter stars, pressed peonies"
          className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-2 text-[14px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)]"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 py-2 text-[12px] leading-relaxed text-[var(--iqc-oxblood-text)]"
        >
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={handleGenerate}
        disabled={isGenerating || isLimitReached}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-4 py-2.5 text-[14px] font-semibold text-[var(--iqc-on-accent)] shadow-[var(--iqc-shadow-cta)] transition-[background-color,opacity] duration-150 hover:bg-[var(--iqc-accent-hover)] disabled:cursor-not-allowed disabled:opacity-55"
      >
        {isGenerating ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Generating background...
          </>
        ) : isLimitReached ? (
          'Session limit reached (2 of 2 used)'
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Generate Background ({aspectRatio})
          </>
        )}
      </button>

      <p className="text-[11px] leading-relaxed text-[var(--iqc-text-muted)]">
        Strictly generates background artwork only—your invitation text, fonts, and stickers remain untouched.
      </p>
    </div>
  );
}
