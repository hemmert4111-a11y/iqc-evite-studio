import { FileText, Image, Palette, Sparkles, Sticker, Type } from 'lucide-react';
import type {
  ColorThemePreset,
  CustomFramePhotoShape,
  CustomItemKind,
  CustomParticleConfig,
  CustomTextBox,
  ElementAnimationPreset,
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
  TextSuiteTarget,
  TextTargetStyle,
} from '../types/evite';
import { TemplatesTab } from './tabs/TemplatesTab';
import { DetailsTab } from './tabs/DetailsTab';
import { TypographyTab } from './tabs/TypographyTab';
import { ColorFrameTab } from './tabs/ColorFrameTab';
import { ElementsTab } from './tabs/ElementsTab';
import type { DownloadAccessState } from '../utils/downloadGate';
import type { TextElementRole, TextElementStyle } from '../utils/textElements';
import type { DesignerFontPairing } from '../utils/textSuitePresets';
import type { AiWordingVariation } from './text-suite/AiWordingAssistant';
import type {
  SavedLocalTemplate,
  SaveTemplateInput,
} from '../utils/savedTemplatesStorage';
import type { SaveLocalFrameInput } from '../utils/savedFramesStorage';
import {
  STUDIO_HELP_GUIDES,
  type StudioHelpGuideKey,
} from '../utils/studioHelpGuides';
import { InfoTooltip } from './shared/InfoTooltip';

export type StudioTabId =
  | 'templates'
  | 'details'
  | 'typography'
  | 'colors'
  | 'elements'
  | 'stickers';

interface StudioSidebarProps {
  activeTab: StudioTabId;
  onChangeTab: (tab: StudioTabId) => void;
  design: EviteDesign;
  templates: EviteTemplate[];
  selectedElementUid: string | null;
  selectedFrameUid: string | null;
  savedCustomFrames: SavedCustomFrame[];
  savedCustomElements: SavedCustomElement[];
  savedCustomParticles: SavedCustomParticleOverlay[];
  isAdminSignedIn: boolean;
  isAdminSandboxActive?: boolean;
  downloadAccess: DownloadAccessState;
  onRequestUnlockCheckout: () => void;
  onPublishCustomAssetToTemplates?: (input: {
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
  onUpdateTextOffset: (
    offsetX: number,
    offsetY: number,
    options?: { coalesce?: boolean; record?: boolean }
  ) => void;
  activeUnlinkedRole: TextElementRole;
  onSelectUnlinkedRole: (role: TextElementRole) => void;
  onToggleTextUnlinked: (unlinked: boolean) => void;
  onUpdateUnlinkedTextElement: (
    role: TextElementRole,
    patch: Partial<TextElementStyle>,
    options?: { coalesce?: boolean; record?: boolean }
  ) => void;
  activeTemplateCategory?: string;
  selectedCustomTextId: string | null;
  onSelectCustomText: (id: string | null) => void;
  onToggleHiddenField: (field: keyof HiddenEventFields) => void;
  onApplyWording: (variation: AiWordingVariation) => void;
  onAddNoteBox: (noteText: string) => void;
  onApplyFontPairing: (pairing: DesignerFontPairing) => void;
  onUpdateTextSuiteTarget: (
    target: TextSuiteTarget,
    patch: Partial<TextTargetStyle>,
    options?: { coalesce?: boolean }
  ) => void;
  onResetTextSuiteTarget: (target: TextSuiteTarget) => void;
  onAddCustomTextBox: () => void;
  onUpdateCustomTextBox: (
    id: string,
    patch: Partial<CustomTextBox>,
    options?: { coalesce?: boolean; record?: boolean }
  ) => void;
  onDuplicateCustomTextBox: (id: string) => void;
  onDeleteCustomTextBox: (id: string) => void;
  onSyncAllTextColors: (hex: string) => void;
  onApplyColorPreset: (preset: ColorThemePreset) => void;
  onSelectTemplate: (templateId: string) => void;
  onUploadTemplate: (file: File) => void;
  onApplyGeneratedBackground: (imageUrl: string, suggestedName: string) => void;
  onRemoveCustomTemplate: (templateId: string) => void;
  onSaveLocalTemplateToCategory?: (
    input: SaveTemplateInput,
    category: StudioMainCategory,
    subcategory?: HolidaySubcategory | null
  ) => Promise<{ ok: boolean; item?: SavedLocalTemplate; error?: string }>;
  onMoveLocalTemplateCategory?: (
    id: string,
    newCategory: StudioMainCategory,
    newSubcategory?: HolidaySubcategory | null
  ) => Promise<{ ok: boolean; item?: SavedLocalTemplate; error?: string }>;
  onDeleteLocalTemplate?: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onAdminQuickPublishTemplate?: (input: {
    name: string;
    imageUrl: string;
    category: StudioMainCategory;
    subcategory?: HolidaySubcategory | null;
    aspectRatio: StudioStyleConfig['aspectRatio'];
    draftId?: string;
  }) => Promise<EviteTemplate>;
  onAdminMoveTemplate?: (
    template: EviteTemplate,
    nextCategory: StudioMainCategory,
    nextSubcategory: HolidaySubcategory | null
  ) => Promise<void>;
  onAdminDeleteTemplate?: (template: EviteTemplate) => Promise<void>;
  onReset: () => void;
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
  onSelectCustomParticle: (config: CustomParticleConfig | null) => void;
  onUpdateCustomParticle: (patch: Partial<CustomParticleConfig>) => void;
  onSaveBuyerCustomParticle: (overlay: Omit<SavedCustomParticleOverlay, 'id'>) => void;
  onSelectElement: (uid: string | null) => void;
  onUpdateElement: (
    uid: string,
    patch: Partial<PlacedElement>,
    options?: { coalesce?: boolean }
  ) => void;
  onMatchElementToTheme: (uid: string) => void;
  onDeleteElement: (uid: string) => void;
  onSelectGalleryFrame: (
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
  ) => void;
  onSaveLocalFrameToCategory: (
    input: SaveLocalFrameInput,
    category: StudioMainCategory,
    subcategory?: HolidaySubcategory | null
  ) => Promise<{ ok: boolean; error?: string }>;
  onMoveLocalFrameCategory: (
    id: string,
    newCategory: StudioMainCategory,
    newSubcategory?: HolidaySubcategory | null
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteLocalFrame: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onAdminPublishFrame?: (input: {
    name: string;
    imageUrl: string;
    defaultShape: CustomFramePhotoShape;
    photoMaskScale: number;
    category: StudioMainCategory;
    subcategory: HolidaySubcategory | null;
  }) => Promise<void>;
  onAdminMoveFrameCategory?: (
    frame: SavedCustomFrame,
    nextCategory: StudioMainCategory,
    nextSubcategory: HolidaySubcategory | null
  ) => Promise<void>;
  onAdminDeletePublishedFrame?: (frame: SavedCustomFrame) => Promise<void>;
  onSelectPhotoFrame: (uid: string | null) => void;
  onUpdatePhotoFrame: (
    uid: string,
    patch: Partial<PlacedPhotoFrame>,
    options?: { coalesce?: boolean }
  ) => void;
  onDeletePhotoFrame: (uid: string) => void;
}

const TAB_TO_HELP_KEY: Record<StudioTabId, StudioHelpGuideKey> = {
  templates: 'templates',
  details: 'details',
  typography: 'type',
  colors: 'frames',
  elements: 'elements',
  stickers: 'stickers',
};

const STUDIO_TABS: {
  id: StudioTabId;
  shortLabel: string;
  fullLabel: string;
  icon: typeof Image;
}[] = [
  { id: 'templates', shortLabel: 'Templates', fullLabel: 'Templates & Canvas', icon: Image },
  { id: 'details', shortLabel: 'Details', fullLabel: 'Event Details & Layouts', icon: FileText },
  { id: 'typography', shortLabel: 'Type', fullLabel: 'Typography', icon: Type },
  { id: 'colors', shortLabel: 'Frames', fullLabel: 'Colors, Photos & Frames', icon: Palette },
  { id: 'elements', shortLabel: 'Elements', fullLabel: 'Elements', icon: Sparkles },
  { id: 'stickers', shortLabel: 'Stickers', fullLabel: 'Stickers', icon: Sticker },
];

export function StudioSidebar({
  activeTab,
  onChangeTab,
  design,
  templates,
  selectedElementUid,
  selectedFrameUid,
  savedCustomFrames,
  savedCustomElements,
  savedCustomParticles,
  isAdminSignedIn,
  isAdminSandboxActive = false,
  downloadAccess,
  onRequestUnlockCheckout,
  onPublishCustomAssetToTemplates,
  recentColors,
  onRecordRecentColor,
  onRemoveRecentColor,
  onClearRecentColors,
  onUpdateField,
  onUpdateStyle,
  onUpdateTextOffset,
  activeUnlinkedRole,
  onSelectUnlinkedRole,
  onToggleTextUnlinked,
  onUpdateUnlinkedTextElement,
  activeTemplateCategory,
  selectedCustomTextId,
  onSelectCustomText,
  onToggleHiddenField,
  onApplyWording,
  onAddNoteBox,
  onApplyFontPairing,
  onUpdateTextSuiteTarget,
  onResetTextSuiteTarget,
  onAddCustomTextBox,
  onUpdateCustomTextBox,
  onDuplicateCustomTextBox,
  onDeleteCustomTextBox,
  onSyncAllTextColors,
  onApplyColorPreset,
  onSelectTemplate,
  onUploadTemplate,
  onApplyGeneratedBackground,
  onRemoveCustomTemplate,
  onSaveLocalTemplateToCategory,
  onMoveLocalTemplateCategory,
  onDeleteLocalTemplate,
  onAdminQuickPublishTemplate,
  onAdminMoveTemplate,
  onAdminDeleteTemplate,
  onReset,
  onAddElement,
  onSaveBuyerCustomElement,
  onMoveBuyerCustomElement,
  onRemoveBuyerCustomElement,
  onAdminDeletePublishedElement,
  onSelectCustomParticle,
  onUpdateCustomParticle,
  onSaveBuyerCustomParticle,
  onSelectElement,
  onUpdateElement,
  onMatchElementToTheme,
  onDeleteElement,
  onSelectGalleryFrame,
  onSaveLocalFrameToCategory,
  onMoveLocalFrameCategory,
  onDeleteLocalFrame,
  onAdminPublishFrame,
  onAdminMoveFrameCategory,
  onAdminDeletePublishedFrame,
  onSelectPhotoFrame,
  onUpdatePhotoFrame,
  onDeletePhotoFrame,
}: StudioSidebarProps) {
  const currentTabMeta =
    STUDIO_TABS.find((t) => t.id === activeTab) ?? STUDIO_TABS[0];

  return (
    <div className="flex flex-col rounded-[24px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] shadow-[var(--iqc-shadow-panel)]">
      {/* 6-Tab Bar (3x2 on compact phones, 6x1 on sm+ screens) */}
      <div
        role="tablist"
        aria-label="Design studio sections"
        className="grid grid-cols-3 gap-1 border-b border-[var(--iqc-divider)] p-2 sm:grid-cols-6"
      >
        {STUDIO_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={active}
              aria-controls={`panel-${tab.id}`}
              onClick={() => onChangeTab(tab.id)}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-[12px] px-1 py-1.5 text-[12px] font-semibold transition-[background-color,color] duration-150 ${
                active
                  ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                  : 'text-[var(--iqc-text-muted)] hover:bg-[var(--iqc-surface-elevated)] hover:text-[var(--iqc-text)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{tab.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Panel */}
      <div
        role="tabpanel"
        id={`panel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
        className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:p-5"
      >
        <div className="mb-4 flex items-center gap-2">
          <h1 className="font-iqc-display text-[22px] font-semibold leading-tight tracking-[-0.015em] text-[var(--iqc-text)]">
            {currentTabMeta.fullLabel}
          </h1>
          <InfoTooltip
            ariaLabel={STUDIO_HELP_GUIDES[TAB_TO_HELP_KEY[activeTab]].title}
            dataTestId={`tab-help-${TAB_TO_HELP_KEY[activeTab]}`}
            title={STUDIO_HELP_GUIDES[TAB_TO_HELP_KEY[activeTab]].title}
            description={STUDIO_HELP_GUIDES[TAB_TO_HELP_KEY[activeTab]].description}
            bullets={STUDIO_HELP_GUIDES[TAB_TO_HELP_KEY[activeTab]].bullets}
          />
        </div>

        {activeTab === 'templates' && (
          <TemplatesTab
            design={design}
            templates={templates}
            isAdminSignedIn={isAdminSignedIn}
            isAdminSandboxActive={isAdminSandboxActive}
            onSelectTemplate={onSelectTemplate}
            onUploadTemplate={onUploadTemplate}
            onApplyGeneratedBackground={onApplyGeneratedBackground}
            onRemoveCustomTemplate={onRemoveCustomTemplate}
            onSaveLocalTemplateToCategory={onSaveLocalTemplateToCategory}
            onMoveLocalTemplateCategory={onMoveLocalTemplateCategory}
            onDeleteLocalTemplate={onDeleteLocalTemplate}
            onAdminQuickPublishTemplate={onAdminQuickPublishTemplate}
            onAdminMoveTemplate={onAdminMoveTemplate}
            onAdminDeleteTemplate={onAdminDeleteTemplate}
            onUpdateStyle={onUpdateStyle}
          />
        )}

        {activeTab === 'details' && (
          <DetailsTab
            design={design}
            activeTemplateCategory={activeTemplateCategory}
            selectedCustomTextId={selectedCustomTextId}
            onSelectCustomText={onSelectCustomText}
            onToggleHiddenField={onToggleHiddenField}
            onApplyWording={onApplyWording}
            onAddNoteBox={onAddNoteBox}
            onAddCustomTextBox={onAddCustomTextBox}
            onUpdateCustomTextBox={onUpdateCustomTextBox}
            onDuplicateCustomTextBox={onDuplicateCustomTextBox}
            onDeleteCustomTextBox={onDeleteCustomTextBox}
            recentColors={recentColors}
            onRecordRecentColor={onRecordRecentColor}
            onRemoveRecentColor={onRemoveRecentColor}
            onClearRecentColors={onClearRecentColors}
            onUpdateField={onUpdateField}
            onUpdateStyle={onUpdateStyle}
            onToggleTextUnlinked={onToggleTextUnlinked}
            onReset={onReset}
          />
        )}

        {activeTab === 'typography' && (
          <TypographyTab
            design={design}
            recentColors={recentColors}
            activeUnlinkedRole={activeUnlinkedRole}
            selectedCustomBox={
              (design.styleConfig.customTextBoxes ?? []).find(
                (b) => b.id === selectedCustomTextId
              ) ?? null
            }
            onSelectUnlinkedRole={onSelectUnlinkedRole}
            onToggleTextUnlinked={onToggleTextUnlinked}
            onUpdateUnlinkedTextElement={onUpdateUnlinkedTextElement}
            onApplyFontPairing={onApplyFontPairing}
            onUpdateTextSuiteTarget={onUpdateTextSuiteTarget}
            onResetTextSuiteTarget={onResetTextSuiteTarget}
            onUpdateCustomTextBox={onUpdateCustomTextBox}
            onRecordRecentColor={onRecordRecentColor}
            onRemoveRecentColor={onRemoveRecentColor}
            onClearRecentColors={onClearRecentColors}
            onUpdateField={onUpdateField}
            onUpdateStyle={onUpdateStyle}
            onUpdateTextOffset={onUpdateTextOffset}
          />
        )}

        {activeTab === 'colors' && (
          <ColorFrameTab
            design={design}
            recentColors={recentColors}
            selectedFrameUid={selectedFrameUid}
            savedCustomFrames={savedCustomFrames}
            isAdminSignedIn={isAdminSignedIn}
            isAdminSandboxActive={isAdminSandboxActive}
            downloadAccess={downloadAccess}
            onRequestUnlockCheckout={onRequestUnlockCheckout}
            onRecordRecentColor={onRecordRecentColor}
            onRemoveRecentColor={onRemoveRecentColor}
            onClearRecentColors={onClearRecentColors}
            onUpdateStyle={onUpdateStyle}
            onSyncAllTextColors={onSyncAllTextColors}
            onApplyColorPreset={onApplyColorPreset}
            onSelectGalleryFrame={onSelectGalleryFrame}
            onSaveLocalFrameToCategory={onSaveLocalFrameToCategory}
            onMoveLocalFrameCategory={onMoveLocalFrameCategory}
            onDeleteLocalFrame={onDeleteLocalFrame}
            onAdminPublishFrame={onAdminPublishFrame}
            onAdminMoveFrameCategory={onAdminMoveFrameCategory}
            onAdminDeletePublishedFrame={onAdminDeletePublishedFrame}
            onSelectPhotoFrame={onSelectPhotoFrame}
            onUpdatePhotoFrame={onUpdatePhotoFrame}
            onDeletePhotoFrame={onDeletePhotoFrame}
          />
        )}

        {activeTab === 'elements' && (
          <ElementsTab
            key="elements-tab"
            itemKind="element"
            elements={design.styleConfig.elements}
            selectedElementUid={selectedElementUid}
            savedCustomElements={savedCustomElements}
            savedCustomParticles={savedCustomParticles}
            activeMotionEffect={design.styleConfig.motionEffect}
            motionDensity={design.styleConfig.motionDensity ?? 'medium'}
            motionTuning={design.styleConfig.motionTuning ?? null}
            activeCustomParticle={design.styleConfig.customParticle ?? null}
            isAdminSignedIn={isAdminSignedIn}
            downloadAccess={downloadAccess}
            onRequestUnlockCheckout={onRequestUnlockCheckout}
            onSelectMotionEffect={(preset) => onUpdateStyle('motionEffect', preset)}
            onChangeMotionDensity={(density) => onUpdateStyle('motionDensity', density)}
            onChangeMotionTuning={(tuning, opts) =>
              onUpdateStyle('motionTuning', tuning, opts)
            }
            onSelectCustomParticle={onSelectCustomParticle}
            onUpdateCustomParticle={onUpdateCustomParticle}
            onSaveBuyerCustomParticle={onSaveBuyerCustomParticle}
            onSwitchTab={(tab) => onChangeTab(tab)}
            onPublishToTemplates={onPublishCustomAssetToTemplates}
            recentColors={recentColors}
            onRecordRecentColor={onRecordRecentColor}
            onRemoveRecentColor={onRemoveRecentColor}
            onClearRecentColors={onClearRecentColors}
            onAddElement={onAddElement}
            onSaveBuyerCustomElement={onSaveBuyerCustomElement}
            onMoveBuyerCustomElement={onMoveBuyerCustomElement}
            onRemoveBuyerCustomElement={onRemoveBuyerCustomElement}
            onAdminDeletePublishedElement={onAdminDeletePublishedElement}
            onSelectElement={onSelectElement}
            onUpdateElement={onUpdateElement}
            onMatchElementToTheme={onMatchElementToTheme}
            onDeleteElement={onDeleteElement}
          />
        )}

        {activeTab === 'stickers' && (
          <ElementsTab
            key="stickers-tab"
            itemKind="sticker"
            elements={design.styleConfig.elements}
            selectedElementUid={selectedElementUid}
            savedCustomElements={savedCustomElements}
            savedCustomParticles={savedCustomParticles}
            activeMotionEffect={design.styleConfig.motionEffect}
            motionDensity={design.styleConfig.motionDensity ?? 'medium'}
            motionTuning={design.styleConfig.motionTuning ?? null}
            activeCustomParticle={design.styleConfig.customParticle ?? null}
            isAdminSignedIn={isAdminSignedIn}
            downloadAccess={downloadAccess}
            onRequestUnlockCheckout={onRequestUnlockCheckout}
            onSelectMotionEffect={(preset) => onUpdateStyle('motionEffect', preset)}
            onChangeMotionDensity={(density) => onUpdateStyle('motionDensity', density)}
            onChangeMotionTuning={(tuning, opts) =>
              onUpdateStyle('motionTuning', tuning, opts)
            }
            onSelectCustomParticle={onSelectCustomParticle}
            onUpdateCustomParticle={onUpdateCustomParticle}
            onSaveBuyerCustomParticle={onSaveBuyerCustomParticle}
            onSwitchTab={(tab) => onChangeTab(tab)}
            onPublishToTemplates={onPublishCustomAssetToTemplates}
            recentColors={recentColors}
            onRecordRecentColor={onRecordRecentColor}
            onRemoveRecentColor={onRemoveRecentColor}
            onClearRecentColors={onClearRecentColors}
            onAddElement={onAddElement}
            onSaveBuyerCustomElement={onSaveBuyerCustomElement}
            onMoveBuyerCustomElement={onMoveBuyerCustomElement}
            onRemoveBuyerCustomElement={onRemoveBuyerCustomElement}
            onAdminDeletePublishedElement={onAdminDeletePublishedElement}
            onSelectElement={onSelectElement}
            onUpdateElement={onUpdateElement}
            onMatchElementToTheme={onMatchElementToTheme}
            onDeleteElement={onDeleteElement}
          />
        )}
      </div>
    </div>
  );
}
