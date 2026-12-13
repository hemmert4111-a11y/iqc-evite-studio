import { Eye, EyeOff, Link2, RotateCcw, Unlink2 } from 'lucide-react';
import type {
  CustomTextBox,
  EviteDesign,
  HiddenEventFields,
  StudioStyleConfig,
  TextLayoutPreset,
} from '../../types/evite';
import { resolveHiddenFields } from '../../utils/textSuitePresets';
import { CustomTextBoxManager } from '../text-suite/CustomTextBoxManager';
import {
  AiWordingAssistant,
  type AiWordingVariation,
} from '../text-suite/AiWordingAssistant';

interface DetailsTabProps {
  design: EviteDesign;
  activeTemplateCategory?: string;
  selectedCustomTextId: string | null;
  onSelectCustomText: (id: string | null) => void;
  onToggleHiddenField: (field: keyof HiddenEventFields) => void;
  onApplyWording: (variation: AiWordingVariation) => void;
  onAddNoteBox: (noteText: string) => void;
  onAddCustomTextBox: () => void;
  onUpdateCustomTextBox: (
    id: string,
    patch: Partial<CustomTextBox>,
    options?: { coalesce?: boolean; record?: boolean }
  ) => void;
  onDuplicateCustomTextBox: (id: string) => void;
  onDeleteCustomTextBox: (id: string) => void;
  recentColors: string[];
  onRecordRecentColor: (hex: string) => void;
  onRemoveRecentColor: (hex: string) => void;
  onClearRecentColors: () => void;
  onUpdateField: <K extends keyof EviteDesign>(
    field: K,
    value: EviteDesign[K],
    options?: { coalesce?: boolean }
  ) => void;
  onUpdateStyle: <K extends keyof StudioStyleConfig>(
    key: K,
    value: StudioStyleConfig[K],
    options?: { coalesce?: boolean }
  ) => void;
  onToggleTextUnlinked: (unlinked: boolean) => void;
  onReset: () => void;
}

const LAYOUT_PRESETS: {
  id: TextLayoutPreset;
  label: string;
  description: string;
}[] = [
  {
    id: 'classic',
    label: 'Classic Centered',
    description: 'Traditional centered hierarchy',
  },
  {
    id: 'editorial-split',
    label: 'Editorial Split',
    description: '2-column date & location',
  },
  {
    id: 'modern-left',
    label: 'Modern Left',
    description: 'Crisp flush-left magazine grid',
  },
  {
    id: 'arched-header',
    label: 'Arched Header',
    description: 'Curved SVG title arc',
  },
  {
    id: 'ticket',
    label: 'Ticket / Pass',
    description: 'Boarding-pass stub & divider',
  },
  {
    id: 'top-bottom-split',
    label: 'Top & Bottom Split',
    description: 'Title at top, details pinned below',
  },
  {
    id: 'monogram-crest',
    label: 'Monogram Crest',
    description: 'Oversized initials & classic rule lines',
  },
  {
    id: 'asymmetric-cascade',
    label: 'Asymmetric Cascade',
    description: 'Staggered left-to-right editorial flow',
  },
  {
    id: 'bold-poster-stack',
    label: 'Bold Poster Stack',
    description: 'Oversized edge-to-edge headline & footer',
  },
  {
    id: 'ribbon-badge',
    label: 'Ribbon Badge',
    description: 'Framed header banner & pill details',
  },
];

export function DetailsTab({
  design,
  activeTemplateCategory,
  selectedCustomTextId,
  onSelectCustomText,
  onToggleHiddenField,
  onApplyWording,
  onAddNoteBox,
  onAddCustomTextBox,
  onUpdateCustomTextBox,
  onDuplicateCustomTextBox,
  onDeleteCustomTextBox,
  recentColors,
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
  onUpdateField,
  onUpdateStyle,
  onToggleTextUnlinked,
  onReset,
}: DetailsTabProps) {
  const isTextUnlinked = design.styleConfig.isTextUnlinked === true;
  const hiddenFields = resolveHiddenFields(design.styleConfig);
  const customTextBoxes = design.styleConfig.customTextBoxes ?? [];

  const renderFieldHeader = (
    htmlFor: string,
    label: string,
    fieldKey: keyof HiddenEventFields
  ) => {
    const isHidden = hiddenFields[fieldKey];
    return (
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label
            htmlFor={htmlFor}
            className={`text-[14px] font-medium ${
              isHidden ? 'text-[var(--iqc-text-muted)] line-through' : 'text-[var(--iqc-text)]'
            }`}
          >
            {label}
          </label>
          {isHidden && (
            <span className="rounded-full border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--iqc-text-muted)]">
              Hidden on card
            </span>
          )}
        </div>
        <button
          type="button"
          data-toggle-field-visibility={fieldKey}
          aria-pressed={isHidden}
          aria-label={isHidden ? `Show ${label} on card` : `Hide ${label} on card`}
          title={isHidden ? `Show ${label} on card` : `Hide ${label} on card`}
          onClick={() => onToggleHiddenField(fieldKey)}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] border transition-colors ${
            isHidden
              ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
              : 'border-transparent text-[var(--iqc-text-muted)] hover:border-[var(--iqc-border)] hover:bg-[var(--iqc-input-bg)] hover:text-[var(--iqc-text)]'
          }`}
        >
          {isHidden ? (
            <EyeOff className="h-3.5 w-3.5" />
          ) : (
            <Eye className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Event Input Fields */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold text-[var(--iqc-text)]">
            Event copy
          </h2>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-2 text-[13px] font-medium text-[var(--iqc-text-muted)] transition-colors duration-150 hover:text-[var(--iqc-accent-text)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear text
          </button>
        </div>

        <div>
          {renderFieldHeader('evite-title', 'Event title', 'title')}
          <input
            id="evite-title"
            type="text"
            value={design.title}
            onChange={(e) =>
              onUpdateField('title', e.target.value, { coalesce: true })
            }
            placeholder="Sarah's 30th Birthday"
            maxLength={80}
            className={`min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3.5 py-2 text-[15px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] transition-[border-color,opacity] duration-200 hover:border-[var(--iqc-accent)] ${
              hiddenFields.title ? 'opacity-55' : ''
            }`}
          />
        </div>

        <div>
          {renderFieldHeader('evite-datetime', 'Date and time', 'dateTime')}
          <input
            id="evite-datetime"
            type="text"
            value={design.dateTime}
            onChange={(e) =>
              onUpdateField('dateTime', e.target.value, { coalesce: true })
            }
            placeholder="Saturday, October 24 at 7:00 PM"
            maxLength={90}
            className={`min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3.5 py-2 text-[15px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] transition-[border-color,opacity] duration-200 hover:border-[var(--iqc-accent)] ${
              hiddenFields.dateTime ? 'opacity-55' : ''
            }`}
          />
        </div>

        <div>
          {renderFieldHeader('evite-location', 'Location or address', 'location')}
          <input
            id="evite-location"
            type="text"
            value={design.location}
            onChange={(e) =>
              onUpdateField('location', e.target.value, { coalesce: true })
            }
            placeholder="The Garden Conservatory, 123 Main St"
            maxLength={120}
            className={`min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3.5 py-2 text-[15px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] transition-[border-color,opacity] duration-200 hover:border-[var(--iqc-accent)] ${
              hiddenFields.location ? 'opacity-55' : ''
            }`}
          />
        </div>

        <div>
          {renderFieldHeader(
            'evite-details',
            'Additional details or RSVP note',
            'details'
          )}
          <textarea
            id="evite-details"
            rows={2}
            value={design.details}
            onChange={(e) =>
              onUpdateField('details', e.target.value, { coalesce: true })
            }
            placeholder="RSVP to 555-0199 by Oct 10"
            maxLength={180}
            className={`min-h-[64px] w-full resize-none rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3.5 py-2 text-[15px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] transition-[border-color,opacity] duration-200 hover:border-[var(--iqc-accent)] ${
              hiddenFields.details ? 'opacity-55' : ''
            }`}
          />
        </div>
      </div>

      {/* Collapsible AI Wording Assistant */}
      <AiWordingAssistant
        design={design}
        activeTemplateCategory={activeTemplateCategory}
        onApplyWording={onApplyWording}
        onAddNoteBox={onAddNoteBox}
      />

      {/* Text Layout Presets */}
      <div className="border-t border-[var(--iqc-divider)] pt-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-semibold text-[var(--iqc-text)]">
              Text layout preset
            </span>
            {design.styleConfig.layoutPreset !== 'none' && !isTextUnlinked && (
              <button
                type="button"
                data-clear-layout-preset="true"
                onClick={() => onUpdateStyle('layoutPreset', 'none')}
                className="rounded-full border border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--iqc-text-muted)] transition-colors hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]"
                title="Hide text layout preset"
              >
                None
              </button>
            )}
          </div>
          <button
            type="button"
            data-details-unlink-toggle="true"
            onClick={() => onToggleTextUnlinked(!isTextUnlinked)}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-2.5 text-[11.5px] font-semibold transition-[background-color,border-color,color] duration-150 ${
              isTextUnlinked
                ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
                : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
            }`}
            title="Switch between Linked unified layout and Unlinked independent Headline, Accent, and Body layers"
          >
            {isTextUnlinked ? (
              <>
                <Unlink2 className="h-3.5 w-3.5" />
                Unlinked Layers
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" />
                Linked Layers
              </>
            )}
          </button>
        </div>
        {isTextUnlinked && (
          <p className="mb-2.5 rounded-[10px] border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-3 py-2 text-[11.5px] leading-snug text-[var(--iqc-text-muted)]">
            Headline, Accent, and Body are <strong className="text-[var(--iqc-text)]">Unlinked</strong>. Clicking any preset below arranges their positions while keeping your custom fonts, colors, finishes, and drag freedom.
          </p>
        )}
        <div
          role="radiogroup"
          aria-label="Text layout preset"
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        >
          {LAYOUT_PRESETS.map((preset) => {
            const active = design.styleConfig.layoutPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onUpdateStyle('layoutPreset', preset.id)}
                className={`flex min-h-[48px] flex-col justify-center rounded-[10px] border px-3.5 py-2 text-left transition-[background-color,border-color] duration-150 ${
                  active
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-text)]'
                    : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                }`}
              >
                <span className="text-[13px] font-semibold text-[var(--iqc-text)]">
                  {preset.label}
                </span>
                <span className="text-[12px] text-[var(--iqc-text-muted)]">
                  {preset.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Text Boxes */}
      <CustomTextBoxManager
        boxes={customTextBoxes}
        selectedBoxId={selectedCustomTextId}
        onSelectBox={onSelectCustomText}
        onAddBox={onAddCustomTextBox}
        onUpdateBox={onUpdateCustomTextBox}
        onDuplicateBox={onDuplicateCustomTextBox}
        onDeleteBox={onDeleteCustomTextBox}
        recentColors={recentColors}
        onRecordRecentColor={onRecordRecentColor}
        onRemoveRecentColor={onRemoveRecentColor}
        onClearRecentColors={onClearRecentColors}
      />
    </div>
  );
}
