import { useRef } from 'react';
import type { EviteDesign, EviteTemplate, FontStyle, TextBackdropMode } from '../types/evite';
import { TEXT_COLOR_SWATCHES } from '../data/templates';
import { Check, ImagePlus, Palette, RotateCcw, X } from 'lucide-react';
import { FontStyleDropdown } from './FontStyleDropdown';

interface CustomizationFormProps {
  design: EviteDesign;
  templates: EviteTemplate[];
  backdropMode: TextBackdropMode;
  onUpdateField: <K extends keyof EviteDesign>(field: K, value: EviteDesign[K]) => void;
  onSelectTemplate: (templateId: string) => void;
  onUploadTemplate: (file: File) => void;
  onRemoveCustomTemplate: (templateId: string) => void;
  onChangeBackdropMode: (mode: TextBackdropMode) => void;
  onReset: () => void;
}

export function CustomizationForm({
  design,
  templates,
  backdropMode,
  onUpdateField,
  onSelectTemplate,
  onUploadTemplate,
  onRemoveCustomTemplate,
  onChangeBackdropMode,
  onReset,
}: CustomizationFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadTemplate(file);
      e.target.value = '';
    }
  };

  return (
    <div className="flex flex-col divide-y divide-[var(--iqc-divider)]">
      {/* Section 1: Template Selector */}
      <section className="pb-4" aria-labelledby="section-templates">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="section-templates"
            className="text-[14px] font-semibold text-[var(--iqc-text)]"
          >
            Choose a background template
          </h2>
          <div className="flex items-center gap-2">
            <select
              aria-label="Select template from dropdown"
              value={design.templateId}
              onChange={(e) => onSelectTemplate(e.target.value)}
              className="min-h-[44px] rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-1.5 text-[13px] font-medium text-[var(--iqc-text)] transition-[border-color] duration-200 hover:border-[var(--iqc-accent)]"
            >
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 py-1.5 text-[13px] font-medium text-[var(--iqc-text)] transition-[border-color,background-color] duration-200 hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-surface-elevated)]"
            >
              <ImagePlus className="h-4 w-4 text-[var(--iqc-accent-text)]" />
              Upload
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Upload custom background template image"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
          {templates.map((tpl) => {
            const isSelected = design.templateId === tpl.id;
            return (
              <div
                key={tpl.id}
                className={`group relative flex flex-col items-start rounded-[12px] p-1 text-left transition-[border-color,box-shadow,background-color] duration-200 ${
                  isSelected
                    ? 'bg-[var(--iqc-gold-bg)] ring-2 ring-[var(--iqc-accent)]'
                    : 'bg-[var(--iqc-input-bg)] ring-1 ring-[var(--iqc-border)] hover:ring-[var(--iqc-accent)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectTemplate(tpl.id)}
                  className="flex min-h-[44px] w-full flex-col items-start rounded-[10px] text-left"
                >
                  <div className="relative aspect-[5/7] w-full overflow-hidden rounded-[8px] bg-[var(--iqc-surface-stage)]">
                    <img
                      src={tpl.imageUrl}
                      alt={tpl.name}
                      className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
                      draggable={false}
                    />
                    {isSelected && (
                      <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)] shadow-sm">
                        <Check className="h-3 w-3 stroke-[2.75]" />
                      </span>
                    )}
                  </div>
                  <span className="mt-1 w-full truncate px-0.5 text-[12px] font-medium text-[var(--iqc-text)]">
                    {tpl.name}
                  </span>
                </button>

                {tpl.isCustom && (
                  <button
                    type="button"
                    aria-label={`Remove ${tpl.name}`}
                    title="Remove uploaded background"
                    onClick={() => onRemoveCustomTemplate(tpl.id)}
                    className="absolute left-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--iqc-navy)]/85 text-[var(--iqc-cream)] transition-colors duration-150 hover:bg-[var(--iqc-oxblood)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}

          {/* Upload Custom Background Tile */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Upload your own background template"
            className="flex min-h-[44px] flex-col items-start rounded-[12px] border border-dashed border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)]/60 p-1 text-left transition-[border-color,background-color] duration-200 hover:border-[var(--iqc-accent)] hover:bg-[var(--iqc-gold-bg)]"
          >
            <div className="flex aspect-[5/7] w-full items-center justify-center rounded-[8px] bg-[var(--iqc-surface-elevated)]/65">
              <ImagePlus className="h-5 w-5 text-[var(--iqc-accent-text)]" />
            </div>
            <span className="mt-1 w-full truncate px-0.5 text-[12px] font-medium text-[var(--iqc-text-muted)]">
              Upload own
            </span>
          </button>
        </div>
      </section>

      {/* Section 2: Event Details */}
      <section className="py-4" aria-labelledby="section-details">
        <div className="mb-2 flex items-center justify-between">
          <h2
            id="section-details"
            className="text-[14px] font-semibold text-[var(--iqc-text)]"
          >
            Event details
          </h2>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-2 text-[13px] font-medium text-[var(--iqc-text-muted)] transition-colors duration-150 hover:text-[var(--iqc-accent-text)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset sample text
          </button>
        </div>

        <div className="space-y-2.5">
          <div>
            <label
              htmlFor="evite-title"
              className="mb-1 block text-[14px] font-medium text-[var(--iqc-text)]"
            >
              Event title
            </label>
            <input
              id="evite-title"
              type="text"
              value={design.title}
              onChange={(e) => onUpdateField('title', e.target.value)}
              placeholder="Sarah's 30th Birthday"
              maxLength={80}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3.5 py-2 text-[15px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] transition-[border-color] duration-200 hover:border-[var(--iqc-accent)]"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="evite-datetime"
                className="mb-1 block text-[14px] font-medium text-[var(--iqc-text)]"
              >
                Date and time
              </label>
              <input
                id="evite-datetime"
                type="text"
                value={design.dateTime}
                onChange={(e) => onUpdateField('dateTime', e.target.value)}
                placeholder="Saturday, October 24 at 7:00 PM"
                maxLength={90}
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3.5 py-2 text-[15px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] transition-[border-color] duration-200 hover:border-[var(--iqc-accent)]"
              />
            </div>

            <div>
              <label
                htmlFor="evite-location"
                className="mb-1 block text-[14px] font-medium text-[var(--iqc-text)]"
              >
                Location or address
              </label>
              <input
                id="evite-location"
                type="text"
                value={design.location}
                onChange={(e) => onUpdateField('location', e.target.value)}
                placeholder="The Garden Conservatory, 123 Main St"
                maxLength={120}
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3.5 py-2 text-[15px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] transition-[border-color] duration-200 hover:border-[var(--iqc-accent)]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="evite-details"
              className="mb-1 block text-[14px] font-medium text-[var(--iqc-text)]"
            >
              Additional details or RSVP note
            </label>
            <input
              id="evite-details"
              type="text"
              value={design.details}
              onChange={(e) => onUpdateField('details', e.target.value)}
              placeholder="RSVP to 555-0199 by Oct 10"
              maxLength={180}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3.5 py-2 text-[15px] text-[var(--iqc-text)] placeholder:text-[var(--iqc-text-placeholder)] transition-[border-color] duration-200 hover:border-[var(--iqc-accent)]"
            />
          </div>
        </div>
      </section>

      {/* Section 3: Typography & Color */}
      <section className="pt-4" aria-labelledby="section-typography">
        <h2
          id="section-typography"
          className="mb-2.5 text-[14px] font-semibold text-[var(--iqc-text)]"
        >
          Typography and color
        </h2>

        <div className="space-y-3">
          {/* Font Style Dropdown with Live Previews */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="evite-font-style"
                className="text-[14px] font-medium text-[var(--iqc-text)]"
              >
                Font style
              </label>
              <span className="text-[13px] text-[var(--iqc-text-muted)]">
                20 e-vite styles
              </span>
            </div>
            <FontStyleDropdown
              id="evite-font-style"
              value={design.fontStyle}
              onChange={(fontStyle: FontStyle) => onUpdateField('fontStyle', fontStyle)}
            />
          </div>

          {/* Text Color & Backdrop Row */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-7">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[14px] font-medium text-[var(--iqc-text)]">
                  Text color
                </span>
                <span className="tabular-nums text-[13px] text-[var(--iqc-text-muted)]">
                  {design.textColor.toUpperCase()}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {TEXT_COLOR_SWATCHES.map((swatch) => {
                  const selected =
                    design.textColor.toLowerCase() === swatch.value.toLowerCase();
                  return (
                    <button
                      key={swatch.value}
                      type="button"
                      title={swatch.label}
                      aria-label={`Set text color to ${swatch.label}`}
                      onClick={() => onUpdateField('textColor', swatch.value)}
                      className="flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-150 hover:scale-105"
                    >
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-[var(--iqc-accent)] ring-2 ring-[var(--iqc-accent)] ring-offset-2 ring-offset-[var(--iqc-surface)]'
                            : 'border-[var(--iqc-border-strong)]'
                        }`}
                        style={{ backgroundColor: swatch.value }}
                      >
                        {selected && (
                          <Check
                            className="h-3.5 w-3.5 stroke-[2.5]"
                            style={{
                              color: isLightHex(swatch.value) ? '#0F1C2E' : '#FBF4E8',
                            }}
                          />
                        )}
                      </span>
                    </button>
                  );
                })}

                <label
                  htmlFor="custom-text-color"
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-3 text-[13px] font-medium text-[var(--iqc-text)] transition-colors duration-150 hover:border-[var(--iqc-accent)]"
                >
                  <Palette className="h-4 w-4 text-[var(--iqc-accent-text)]" />
                  Custom
                  <input
                    id="custom-text-color"
                    type="color"
                    value={design.textColor}
                    onChange={(e) => onUpdateField('textColor', e.target.value)}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div className="sm:col-span-5">
              <span className="mb-1 block text-[14px] font-medium text-[var(--iqc-text)]">
                Text backdrop
              </span>
              <div
                role="radiogroup"
                aria-label="Text legibility backdrop"
                className="grid grid-cols-3 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] p-1"
              >
                {(
                  [
                    { id: 'auto', label: 'Auto' },
                    { id: 'soft', label: 'Panel' },
                    { id: 'none', label: 'None' },
                  ] as const
                ).map((mode) => {
                  const active = backdropMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onChangeBackdropMode(mode.id)}
                      className={`min-h-[44px] rounded-[8px] text-[13px] font-medium transition-[background-color,color] duration-150 ${
                        active
                          ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                          : 'text-[var(--iqc-text-muted)] hover:text-[var(--iqc-text)]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.65;
}
