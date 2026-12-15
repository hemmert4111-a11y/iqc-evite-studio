import { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  Loader2,
  Plus,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { EviteDesign } from '../../types/evite';
import { trackStudioEvent } from '../../services/analyticsService';

export interface AiWordingVariation {
  styleLabel: string;
  title: string;
  dateTime: string;
  location: string;
  details: string;
  optionalNote?: string;
}

interface AiWordingAssistantProps {
  design: EviteDesign;
  activeTemplateCategory?: string;
  onApplyWording: (variation: AiWordingVariation) => void;
  onAddNoteBox: (noteText: string) => void;
}

const OCCASION_OPTIONS = [
  'Wedding',
  'Birthday',
  'Baby Shower',
  'Graduation',
  'Holiday / Christmas',
  'Formal Gala',
  'General Event',
] as const;

const TONE_OPTIONS = ['Formal', 'Warm', 'Playful', 'Modern', 'Short'] as const;
type WordingTone = (typeof TONE_OPTIONS)[number];

function mapCategoryToOccasion(category?: string): string {
  if (!category) return 'Birthday';
  const lower = category.toLowerCase();
  if (lower.includes('wedding') || lower.includes('bridal')) return 'Wedding';
  if (lower.includes('baby')) return 'Baby Shower';
  if (lower.includes('grad')) return 'Graduation';
  if (lower.includes('holiday') || lower.includes('christmas')) return 'Holiday / Christmas';
  if (lower.includes('gala') || lower.includes('dinner')) return 'Formal Gala';
  if (lower.includes('birth')) return 'Birthday';
  return 'General Event';
}

function buildLocalFallbackVariations(
  occasion: string,
  tone: WordingTone,
  notes: string,
  design: EviteDesign,
  keepUserLogistics: boolean
): AiWordingVariation[] {
  const hint = notes.trim();
  const baseDate = keepUserLogistics && design.dateTime.trim()
    ? design.dateTime
    : 'Saturday, October 24 at 7:00 PM';
  const baseLoc = keepUserLogistics && design.location.trim()
    ? design.location
    : 'The Garden Conservatory, 123 Main St';
  const baseRsvp = keepUserLogistics && design.details.trim()
    ? design.details
    : 'Kindly RSVP by October 10';

  const subject =
    hint && hint.length <= 44
      ? hint
      : design.title.trim() || `${occasion} Celebration`;

  const templatesByOccasion: Record<
    string,
    [AiWordingVariation, AiWordingVariation, AiWordingVariation]
  > = {
    Wedding: [
      {
        styleLabel: 'Classic & Timeless',
        title: `Together with their families • ${subject}`,
        dateTime: baseDate,
        location: baseLoc,
        details: baseRsvp,
        optionalNote: 'Black Tie Optional',
      },
      {
        styleLabel: 'Poetic & Warm',
        title: `Celebrating the Love of ${subject}`,
        dateTime: baseDate,
        location: baseLoc,
        details: keepUserLogistics && design.details.trim()
          ? design.details
          : 'Dinner, toasts & dancing under the stars — RSVP requested',
        optionalNote: 'Dinner & Dancing to Follow',
      },
      {
        styleLabel: 'Crisp & Modern',
        title: `${subject} • Wedding Day`,
        dateTime: baseDate,
        location: baseLoc,
        details: baseRsvp,
        optionalNote: 'Adults-Only Reception',
      },
    ],
    Birthday: [
      {
        styleLabel: 'Classic & Celebratory',
        title: `Cheers to ${subject}`,
        dateTime: baseDate,
        location: baseLoc,
        details: baseRsvp,
        optionalNote: 'Cocktail Attire Encouraged',
      },
      {
        styleLabel: 'Warm & Festive',
        title: `Let's Celebrate ${subject}!`,
        dateTime: baseDate,
        location: baseLoc,
        details: keepUserLogistics && design.details.trim()
          ? design.details
          : 'Join us for cocktails, music & cake — kindly RSVP',
        optionalNote: 'Drinks, Bites & Good Vibes',
      },
      {
        styleLabel: 'Short & Modern',
        title: `${subject} • Evening Soirée`,
        dateTime: baseDate,
        location: baseLoc,
        details: baseRsvp,
        optionalNote: 'No Gifts Please — Just You!',
      },
    ],
    'Baby Shower': [
      {
        styleLabel: 'Sweet & Classic',
        title: `A Little Miracle • ${subject}`,
        dateTime: baseDate,
        location: baseLoc,
        details: baseRsvp,
        optionalNote: 'Bring a Book Instead of a Card',
      },
      {
        styleLabel: 'Warm & Joyful',
        title: `Oh Baby! Celebrating ${subject}`,
        dateTime: baseDate,
        location: baseLoc,
        details: keepUserLogistics && design.details.trim()
          ? design.details
          : 'Brunch, sweets & warm wishes for the parents-to-be',
        optionalNote: 'Diaper Raffle & Sweet Treats',
      },
      {
        styleLabel: 'Modern Minimal',
        title: `Welcoming Baby • ${subject}`,
        dateTime: baseDate,
        location: baseLoc,
        details: baseRsvp,
        optionalNote: 'Registry Details Inside',
      },
    ],
    Graduation: [
      {
        styleLabel: 'Proud & Classic',
        title: `Honoring the Graduate • ${subject}`,
        dateTime: baseDate,
        location: baseLoc,
        details: baseRsvp,
        optionalNote: 'Caps Off to the Class!',
      },
      {
        styleLabel: 'Warm & Celebratory',
        title: `Hats Off to ${subject}!`,
        dateTime: baseDate,
        location: baseLoc,
        details: keepUserLogistics && design.details.trim()
          ? design.details
          : 'Drop in to celebrate this milestone with food & toasts',
        optionalNote: 'Open House Celebration',
      },
      {
        styleLabel: 'Bold & Modern',
        title: `${subject} • Graduation Party`,
        dateTime: baseDate,
        location: baseLoc,
        details: baseRsvp,
        optionalNote: 'The Future Starts Now',
      },
    ],
    'Holiday / Christmas': [
      {
        styleLabel: 'Classic & Cozy',
        title: `Season's Greetings • ${subject}`,
        dateTime: baseDate,
        location: baseLoc,
        details: baseRsvp,
        optionalNote: 'Festive Cocktail Attire',
      },
      {
        styleLabel: 'Warm & Merry',
        title: `Eat, Drink & Be Merry • ${subject}`,
        dateTime: baseDate,
        location: baseLoc,
        details: keepUserLogistics && design.details.trim()
          ? design.details
          : 'Seasonal cocktails, warm bites & holiday cheer',
        optionalNote: 'Secret Santa Gift Exchange',
      },
      {
        styleLabel: 'Modern Winter',
        title: `Winter Soirée • ${subject}`,
        dateTime: baseDate,
        location: baseLoc,
        details: baseRsvp,
        optionalNote: 'Warm Drinks & Winter Lights',
      },
    ],
    'Formal Gala': [
      {
        styleLabel: 'Black-Tie Classic',
        title: `An Evening of Elegance • ${subject}`,
        dateTime: baseDate,
        location: baseLoc,
        details: baseRsvp,
        optionalNote: 'Black Tie Attire',
      },
      {
        styleLabel: 'Poetic & Refined',
        title: `A Night to Remember • ${subject}`,
        dateTime: baseDate,
        location: baseLoc,
        details: keepUserLogistics && design.details.trim()
          ? design.details
          : 'Champagne reception followed by dinner & live music',
        optionalNote: 'Valet Parking Provided',
      },
      {
        styleLabel: 'Crisp & Editorial',
        title: `${subject} • Annual Gala`,
        dateTime: baseDate,
        location: baseLoc,
        details: baseRsvp,
        optionalNote: 'Cocktails at Seven',
      },
    ],
  };

  const picked =
    templatesByOccasion[occasion] ?? templatesByOccasion.Birthday;

  if (tone === 'Short') {
    return picked.map((v) => ({
      ...v,
      title: v.title.split('•')[0].trim().slice(0, 48),
    }));
  }
  return picked;
}

export function AiWordingAssistant({
  design,
  activeTemplateCategory,
  onApplyWording,
  onAddNoteBox,
}: AiWordingAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [occasion, setOccasion] = useState<string>(() =>
    mapCategoryToOccasion(activeTemplateCategory)
  );
  const [tone, setTone] = useState<WordingTone>('Warm');
  const [notes, setNotes] = useState('');
  const [keepUserLogistics, setKeepUserLogistics] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [variations, setVariations] = useState<AiWordingVariation[]>([]);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [appliedIdx, setAppliedIdx] = useState<number | null>(null);

  // Sync occasion automatically when panel is first opened and user hasn't typed notes yet
  useEffect(() => {
    if (isOpen && !notes.trim()) {
      setOccasion(mapCategoryToOccasion(activeTemplateCategory));
    }
  }, [activeTemplateCategory, isOpen, notes]);

  const handleDraft = async () => {
    setIsLoading(true);
    setInfoNotice(null);
    setAppliedIdx(null);

    try {
      trackStudioEvent('ai_generate', {
        category: 'AI Wording',
        label: occasion,
      });
      const res = await fetch('/.netlify/functions/create-ai-wording', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          occasion,
          tone,
          notes,
          keepUserLogistics,
          currentDetails: {
            title: design.title,
            dateTime: design.dateTime,
            location: design.location,
            details: design.details,
          },
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      if (Array.isArray(data?.variations) && data.variations.length > 0) {
        setVariations(data.variations.slice(0, 3));
      } else {
        throw new Error('No variations returned');
      }
    } catch {
      // Graceful offline / local-dev fallback
      const fallback = buildLocalFallbackVariations(
        occasion,
        tone,
        notes,
        design,
        keepUserLogistics
      );
      setVariations(fallback);
      setInfoNotice(
        'Using curated studio wording templates (live Gemini AI activates automatically on Netlify).'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      data-ai-wording-assistant="true"
      className="overflow-hidden rounded-[14px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)]/55"
    >
      <button
        type="button"
        data-toggle-ai-wording="true"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((v) => !v)}
        className="flex min-h-[46px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--iqc-surface-elevated)]/60"
      >
        <span className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[var(--iqc-text)]">
          <Sparkles className="h-4 w-4 text-[var(--iqc-accent-text)]" />
          AI Wording Assistant
        </span>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--iqc-text-muted)]">
          {isOpen ? 'Hide' : 'Draft copy'}
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {isOpen && (
        <div className="space-y-3 border-t border-[var(--iqc-divider)] p-3.5">
          {/* Occasion Selector */}
          <div>
            <label
              htmlFor="ai-wording-occasion"
              className="mb-1 block text-[12px] font-medium text-[var(--iqc-text)]"
            >
              Occasion
            </label>
            <select
              id="ai-wording-occasion"
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              className="min-h-[42px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 text-[13px] text-[var(--iqc-text)] focus:border-[var(--iqc-accent)] focus:outline-none"
            >
              {OCCASION_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* Tone Pills */}
          <div>
            <span className="mb-1 block text-[12px] font-medium text-[var(--iqc-text)]">
              Tone
            </span>
            <div
              role="radiogroup"
              aria-label="Wording tone"
              className="flex flex-wrap gap-1.5"
            >
              {TONE_OPTIONS.map((t) => {
                const active = tone === t;
                return (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setTone(t)}
                    className={`min-h-[34px] rounded-full border px-3 text-[12px] font-semibold transition-colors ${
                      active
                        ? 'border-[var(--iqc-accent)] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                        : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes Input */}
          <div>
            <label
              htmlFor="ai-wording-notes"
              className="mb-1 block text-[12px] font-medium text-[var(--iqc-text)]"
            >
              Event details / notes (optional)
            </label>
            <textarea
              id="ai-wording-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Sarah's 30th rooftop cocktail party, Oct 24 at 7 PM, cocktail attire..."
              maxLength={320}
              className="w-full resize-none rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 py-2 text-[13px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] focus:border-[var(--iqc-accent)] focus:outline-none"
            />
          </div>

          {/* Keep User Logistics Checkbox */}
          <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--iqc-text)]">
            <input
              type="checkbox"
              data-keep-user-logistics="true"
              checked={keepUserLogistics}
              onChange={(e) => setKeepUserLogistics(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--iqc-border-strong)] accent-[var(--iqc-accent)]"
            />
            <span>Keep my current date, time &amp; location</span>
          </label>

          {/* Draft CTA */}
          <button
            type="button"
            data-draft-wording-btn="true"
            disabled={isLoading}
            onClick={() => void handleDraft()}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--iqc-accent)] px-4 text-[13px] font-semibold text-[var(--iqc-on-accent)] shadow-xs transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:opacity-65"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Drafting 3 wording ideas...
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" />
                Draft 3 Wording Ideas
              </>
            )}
          </button>

          {infoNotice && (
            <p className="rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)]/80 px-2.5 py-1.5 text-[11px] text-[var(--iqc-text-muted)]">
              {infoNotice}
            </p>
          )}

          {/* Variation Preview Cards */}
          {variations.length > 0 && (
            <div className="space-y-2.5 pt-1">
              {variations.map((v, idx) => {
                const isApplied = appliedIdx === idx;
                return (
                  <div
                    key={`${v.styleLabel}-${idx}`}
                    data-wording-variation-card={idx}
                    className="space-y-2 rounded-[12px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--iqc-accent-text)]">
                        {v.styleLabel}
                      </span>
                      {isApplied && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-500">
                          <Check className="h-3.5 w-3.5" />
                          Applied
                        </span>
                      )}
                    </div>

                    <div className="space-y-0.5 text-[12px] leading-snug">
                      <p className="font-semibold text-[var(--iqc-text)]">
                        {v.title}
                      </p>
                      {v.dateTime && (
                        <p className="text-[var(--iqc-text-muted)]">{v.dateTime}</p>
                      )}
                      {v.location && (
                        <p className="text-[var(--iqc-text-muted)]">{v.location}</p>
                      )}
                      {v.details && (
                        <p className="italic text-[var(--iqc-text-muted)]">
                          {v.details}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        data-apply-wording-btn={idx}
                        onClick={() => {
                          onApplyWording(v);
                          setAppliedIdx(idx);
                        }}
                        className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[var(--iqc-accent)] px-3 text-[12px] font-semibold text-[var(--iqc-on-accent)] transition-colors hover:bg-[var(--iqc-accent-hover)]"
                      >
                        Apply Wording
                      </button>

                      {v.optionalNote && v.optionalNote.trim() && (
                        <button
                          type="button"
                          data-add-note-box-btn={idx}
                          onClick={() => onAddNoteBox(v.optionalNote!.trim())}
                          className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-[8px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[11.5px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-accent-text)]"
                          title={`Add "${v.optionalNote}" as a draggable Custom Text Box`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Note Box
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
