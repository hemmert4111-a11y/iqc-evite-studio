import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Loader2,
  Sparkles,
  Wand2,
  Wind,
} from 'lucide-react';
import type {
  CustomParticleConfig,
  CustomParticleMotionPattern,
  ElementMainCategory,
  HolidaySubcategory,
  ParticleMotionMode,
  ParticleTuningConfig,
} from '../../types/evite';
import { processCustomFrameImage } from '../../utils/frameTransparency';
import {
  drawMotionOverlay,
  loadCorsSafeSpriteImage,
  MOTION_LOOP_DURATION_MS,
} from '../../utils/motionEngine';
import { DEFAULT_PARTICLE_TUNING } from '../../utils/particlePresets';
import { ParticleTuningControls } from './ParticleTuningControls';
import { trackStudioEvent } from '../../services/analyticsService';

export interface AiParticleAgentResult {
  name: string;
  spriteDataUrl: string;
  category: Exclude<ElementMainCategory, 'Custom'>;
  subcategory: HolidaySubcategory | null;
  motionMode: ParticleMotionMode;
  motionPattern: CustomParticleMotionPattern;
  tuning: ParticleTuningConfig;
  includeSparkles: boolean;
}

interface AiParticleAgentPanelProps {
  mode: 'studio' | 'admin';
  applyButtonLabel?: string;
  onApplyOverlay: (result: AiParticleAgentResult) => void;
}

const EXAMPLE_PROMPTS = [
  'Pink teddy bears',
  'Golden shamrocks',
  'Blue butterflies',
  'Mini champagne glasses',
];

function motionModeToPattern(mode: ParticleMotionMode): CustomParticleMotionPattern {
  if (mode === 'rise') return 'float-upward';
  if (mode === 'float') return 'flutter-tumble';
  return 'gentle-fall';
}

export function AiParticleAgentPanel({
  mode,
  applyButtonLabel,
  onApplyOverlay,
}: AiParticleAgentPanelProps) {
  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<AiParticleAgentResult | null>(null);
  const [loadedSprite, setLoadedSprite] = useState<HTMLImageElement | null>(null);
  const miniCanvasRef = useRef<HTMLCanvasElement>(null);

  // Load sprite for live mini-canvas preview
  useEffect(() => {
    if (!draft?.spriteDataUrl) {
      setLoadedSprite(null);
      return;
    }
    let cancelled = false;
    void loadCorsSafeSpriteImage(draft.spriteDataUrl)
      .then((res) => {
        if (!cancelled) setLoadedSprite(res.img);
      })
      .catch(() => {
        if (!cancelled) setLoadedSprite(null);
      });
    return () => {
      cancelled = true;
    };
  }, [draft?.spriteDataUrl]);

  // Animate mini-canvas preview at 60fps
  useEffect(() => {
    if (!draft || !loadedSprite) return;
    const canvas = miniCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const previewConfig: CustomParticleConfig = {
      name: draft.name,
      spriteUrl: draft.spriteDataUrl,
      motionPattern: draft.motionPattern,
      includeSparkles: draft.includeSparkles,
      particleSize: 24,
      particleDensity: 24,
      particleSpeed: 1.0,
    };

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const tw = Math.round(rect.width * dpr);
        const th = Math.round(rect.height * dpr);
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw;
          canvas.height = th;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, rect.width, rect.height);
        drawMotionOverlay(
          ctx,
          rect.width,
          rect.height,
          'custom-sprite',
          (now - start) / MOTION_LOOP_DURATION_MS,
          'medium',
          previewConfig,
          loadedSprite,
          draft.tuning
        );
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [draft, loadedSprite]);

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = prompt.trim();
    if (!clean) {
      setError('Describe the particle item you want (e.g., "Pink teddy bears").');
      return;
    }
    setGenerating(true);
    setError(null);

    try {
      trackStudioEvent('ai_generate', {
        category: 'AI Particles',
        label: prompt.trim().slice(0, 60),
      });
      const res = await fetch('/.netlify/functions/create-ai-particle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: clean }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'AI Particle Agent requires Netlify Functions (`netlify dev` or live deploy). You can still upload a custom sprite locally!'
        );
      }

      const data = (await res.json()) as {
        imageUrl?: string;
        suggestedName?: string;
        category?: Exclude<ElementMainCategory, 'Custom'>;
        subcategory?: HolidaySubcategory | null;
        motionMode?: ParticleMotionMode;
        defaultSpeed?: number;
        defaultDensity?: number;
        error?: string;
      };

      if (!res.ok || !data.imageUrl) {
        throw new Error(
          data.error || `AI Particle Agent returned an error (${res.status}).`
        );
      }

      // Run transparent background knockout so sprite is 100% borderless
      let transparentUrl = data.imageUrl;
      try {
        const blob = await fetch(data.imageUrl).then((r) => r.blob());
        const file = new File([blob], 'ai-particle.png', {
          type: blob.type || 'image/png',
        });
        const processed = await processCustomFrameImage(file, true);
        transparentUrl = processed.dataUrl;
      } catch {
        // Fallback to raw sprite
      }

      const motionMode: ParticleMotionMode =
        data.motionMode === 'rise' || data.motionMode === 'float'
          ? data.motionMode
          : 'fall';

      setDraft({
        name: data.suggestedName || clean.slice(0, 36),
        spriteDataUrl: transparentUrl,
        category: data.category || 'General / Accents',
        subcategory: data.subcategory ?? null,
        motionMode,
        motionPattern: motionModeToPattern(motionMode),
        tuning: {
          ...DEFAULT_PARTICLE_TUNING,
          speed: data.defaultSpeed ?? 1.0,
          density: data.defaultDensity ?? 1.0,
        },
        includeSparkles: true,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach AI Particle Overlay Agent.'
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div
      data-ai-particle-agent="true"
      className="space-y-3 rounded-[14px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-surface)] p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--iqc-accent-text)]">
          <Wand2 className="h-3.5 w-3.5" />
          AI Particle Overlay Agent
        </span>
        <span className="rounded-full border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--iqc-accent-text)]">
          Sprite + Physics
        </span>
      </div>

      {/* Quick Example Chips */}
      <div className="flex flex-wrap gap-1.5">
        {EXAMPLE_PROMPTS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => setPrompt(chip)}
            className="rounded-full border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Prompt Input + Generate */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void handleGenerate();
            }
          }}
          placeholder="e.g., Drifting pink teddy bears for baby shower..."
          aria-label="Describe custom particle overlay"
          className="min-h-[42px] flex-1 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[13px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] focus:border-[var(--iqc-accent)] focus:outline-none"
        />
        <button
          type="button"
          disabled={generating}
          onClick={() => void handleGenerate()}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-[10px] bg-[var(--iqc-accent)] px-3.5 text-[12.5px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-60"
        >
          {generating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          {generating ? 'Creating...' : 'Generate Overlay'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-3 py-2 text-[12px] text-[var(--iqc-oxblood-text)]"
        >
          {error}
        </div>
      )}

      {/* Live Animated Mini-Canvas Preview & Inline Tuning */}
      {draft && (
        <div className="space-y-3 rounded-[12px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)]/60 p-3">
          <div className="relative h-36 w-full overflow-hidden rounded-[10px] border border-[var(--iqc-border)] bg-gradient-to-b from-[#0F1C2E] to-[#1B2B44]">
            <canvas
              ref={miniCanvasRef}
              className="h-full w-full"
              aria-label={`Live animated preview of ${draft.name}`}
            />
            <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10.5px] font-semibold text-[#F3D89B] backdrop-blur-xs">
              {draft.name} • {draft.subcategory ? `${draft.category} › ${draft.subcategory}` : draft.category}
            </span>
          </div>

          {/* Motion Mode Selector (Fall | Rise | Float) */}
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'fall', label: 'Fall', Icon: ArrowDown },
                { id: 'rise', label: 'Rise', Icon: ArrowUp },
                { id: 'float', label: 'Float', Icon: Wind },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = draft.motionMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    setDraft((prev) =>
                      prev
                        ? {
                            ...prev,
                            motionMode: id,
                            motionPattern: motionModeToPattern(id),
                          }
                        : null
                    )
                  }
                  className={`flex min-h-[38px] items-center justify-center gap-1 rounded-[9px] border text-[12px] font-semibold transition-colors ${
                    active
                      ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                      : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>

          <ParticleTuningControls
            compact
            tuning={draft.tuning}
            onChange={(tuning) =>
              setDraft((prev) => (prev ? { ...prev, tuning } : null))
            }
          />

          <button
            type="button"
            onClick={() => onApplyOverlay(draft)}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[10px] bg-[var(--iqc-accent)] px-4 text-[13px] font-bold text-[var(--iqc-on-accent)] shadow-sm transition-colors hover:bg-[var(--iqc-accent-hover)]"
          >
            <CheckCircle2 className="h-4 w-4" />
            {applyButtonLabel ||
              (mode === 'admin'
                ? 'Load into Publish Form'
                : 'Apply Full-Screen Overlay to Card')}
          </button>
        </div>
      )}
    </div>
  );
}
