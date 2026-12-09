import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eraser,
  Eye,
  EyeOff,
  GripVertical,
  Layers,
  Lock,
  Merge,
  Pencil,
  Plus,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { ArtistBlendMode, ArtistLayerMeta } from '../../types/artistPad';
import {
  ARTIST_BLEND_MODE_OPTIONS,
  getBlendModeLabel,
  MAX_ARTIST_LAYERS,
} from '../../utils/artistLayerEngine';
import { TouchSlider } from '../TouchSlider';

interface LayerManagerPanelProps {
  layers: ArtistLayerMeta[];
  activeLayerId: string;
  thumbnails: Record<string, string>;
  onSelectLayer: (id: string) => void;
  onAddLayer: () => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onClearLayer: (id: string) => void;
  onMergeDown: (id: string) => void;
  onMoveLayer: (id: string, direction: 'up' | 'down') => void;
  onReorderLayers: (fromId: string, toId: string) => void;
  onUpdateLayer: (id: string, patch: Partial<ArtistLayerMeta>, commitHistory?: boolean) => void;
}

const CHECKER_THUMB_STYLE: React.CSSProperties = {
  backgroundColor: '#1E293B',
  backgroundImage:
    'linear-gradient(45deg, rgba(255,255,255,0.12) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.12) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.12) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.12) 75%)',
  backgroundSize: '10px 10px',
  backgroundPosition: '0 0, 0 5px, 5px -5px, -5px 0px',
};

export function LayerManagerPanel({
  layers,
  activeLayerId,
  thumbnails,
  onSelectLayer,
  onAddLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onClearLayer,
  onMergeDown,
  onMoveLayer,
  onReorderLayers,
  onUpdateLayer,
}: LayerManagerPanelProps) {
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [draggedLayerId, setDraggedLayerId] = useState<string | null>(null);
  const [dragOverLayerId, setDragOverLayerId] = useState<string | null>(null);

  const activeIndex = layers.findIndex((l) => l.id === activeLayerId);
  const activeLayer = layers[activeIndex] ?? layers[layers.length - 1] ?? null;

  const canAddMore = layers.length < MAX_ARTIST_LAYERS;
  const canDelete = layers.length > 1 && Boolean(activeLayer);
  const canMergeDown = activeIndex > 0;

  // Display layers top-to-bottom (topmost painted layer first, like Procreate/Photoshop)
  const displayLayers = [...layers].reverse();

  const startRename = (layer: ArtistLayerMeta) => {
    setEditingLayerId(layer.id);
    setEditingName(layer.name);
  };

  const commitRename = () => {
    if (!editingLayerId) return;
    const trimmed = editingName.trim();
    if (trimmed) {
      onUpdateLayer(editingLayerId, { name: trimmed.slice(0, 32) }, true);
    }
    setEditingLayerId(null);
    setEditingName('');
  };

  return (
    <div className="space-y-3.5">
      {/* Header + Primary Layer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Layers className="h-4 w-4 text-[var(--iqc-accent-text)]" />
          <span className="text-[13px] font-semibold text-[var(--iqc-text)]">
            Drawing Layers
          </span>
          <span className="rounded-full border border-[var(--iqc-gold-border)] bg-[var(--iqc-gold-bg)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--iqc-accent-text)]">
            {layers.length} / {MAX_ARTIST_LAYERS}
          </span>
        </div>

        <button
          type="button"
          onClick={onAddLayer}
          disabled={!canAddMore}
          aria-label="Add new layer"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[var(--iqc-accent)] px-3 text-[12.5px] font-semibold text-[var(--iqc-on-accent)] shadow-xs transition-colors hover:bg-[var(--iqc-accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Plus className="h-4 w-4" />
          Add Layer
        </button>
      </div>

      {/* Quick Action Bar for Selected Layer */}
      {activeLayer && (
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          <button
            type="button"
            disabled={!canAddMore}
            onClick={() => onDuplicateLayer(activeLayer.id)}
            title="Duplicate selected layer"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] disabled:opacity-45"
          >
            <Copy className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
            Duplicate
          </button>

          <button
            type="button"
            disabled={!canMergeDown}
            onClick={() => onMergeDown(activeLayer.id)}
            title="Merge selected layer into the layer directly below it"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)] disabled:opacity-45"
          >
            <Merge className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
            Merge Down
          </button>

          <button
            type="button"
            onClick={() => onClearLayer(activeLayer.id)}
            title="Clear all strokes on selected layer"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-input-bg)] px-2.5 text-[12px] font-semibold text-[var(--iqc-text)] transition-colors hover:border-[var(--iqc-accent)]"
          >
            <Eraser className="h-3.5 w-3.5 text-[var(--iqc-accent-text)]" />
            Clear Layer
          </button>

          <button
            type="button"
            disabled={!canDelete}
            onClick={() => onDeleteLayer(activeLayer.id)}
            title="Delete selected layer"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--iqc-oxblood-border)] bg-[var(--iqc-oxblood-bg)] px-2.5 text-[12px] font-semibold text-[var(--iqc-oxblood-text)] transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      )}

      {/* Selected Layer Settings: Opacity, Blend Mode, Alpha Lock */}
      {activeLayer && (
        <div className="space-y-3 rounded-[14px] border border-[var(--iqc-gold-border)]/70 bg-[var(--iqc-input-bg)]/65 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="truncate text-[12px] font-semibold uppercase tracking-[0.07em] text-[var(--iqc-accent-text)]">
              Active: {activeLayer.name}
            </span>
            {!activeLayer.visible && (
              <span className="rounded-md bg-[var(--iqc-oxblood-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--iqc-oxblood-text)]">
                Hidden
              </span>
            )}
          </div>

          {/* Layer Opacity Slider */}
          <TouchSlider
            id="artist-layer-opacity"
            label="Layer Opacity"
            value={activeLayer.opacity}
            min={0}
            max={100}
            step={1}
            valueLabel={`${activeLayer.opacity}%`}
            onChange={(val) => onUpdateLayer(activeLayer.id, { opacity: val }, false)}
          />

          {/* Blend Mode + Alpha Lock Row */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label
                htmlFor="artist-layer-blend-mode"
                className="mb-1 block text-[11.5px] font-medium text-[var(--iqc-text-muted)]"
              >
                Blend Mode
              </label>
              <select
                id="artist-layer-blend-mode"
                aria-label="Layer blend mode"
                value={activeLayer.blendMode}
                onChange={(e) =>
                  onUpdateLayer(
                    activeLayer.id,
                    { blendMode: e.target.value as ArtistBlendMode },
                    true
                  )
                }
                className="min-h-[44px] w-full rounded-[10px] border border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] px-3 text-[13px] font-medium text-[var(--iqc-text)]"
              >
                {ARTIST_BLEND_MODE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col justify-end">
              <span className="mb-1 block text-[11.5px] font-medium text-[var(--iqc-text-muted)]">
                Paint Inside Strokes
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={activeLayer.alphaLock}
                aria-label="Toggle Alpha Lock on active layer"
                onClick={() =>
                  onUpdateLayer(
                    activeLayer.id,
                    { alphaLock: !activeLayer.alphaLock },
                    true
                  )
                }
                className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[10px] border px-3 text-[12.5px] font-semibold transition-colors ${
                  activeLayer.alphaLock
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)] text-[var(--iqc-accent-text)]'
                    : 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {activeLayer.alphaLock ? (
                    <Lock className="h-3.5 w-3.5" />
                  ) : (
                    <Unlock className="h-3.5 w-3.5" />
                  )}
                  Alpha Lock
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    activeLayer.alphaLock
                      ? 'bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]'
                      : 'bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)]'
                  }`}
                >
                  {activeLayer.alphaLock ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          </div>

          {activeLayer.alphaLock && (
            <p className="text-[11px] leading-relaxed text-[var(--iqc-accent-text)]">
              Alpha Lock is active: brush strokes and fills only paint over pixels that already have color on this layer.
            </p>
          )}
        </div>
      )}

      {/* Layer Stack List (Topmost Layer First) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-0.5 text-[11px] text-[var(--iqc-text-muted)]">
          <span>Top layer renders above lower layers</span>
          <span>Text stays on top</span>
        </div>

        <div
          role="list"
          aria-label="Layer stack"
          className="max-h-[320px] space-y-1.5 overflow-y-auto pr-0.5"
        >
          {displayLayers.map((layer) => {
            const realIndex = layers.findIndex((l) => l.id === layer.id);
            const isSelected = layer.id === activeLayerId;
            const isEditing = editingLayerId === layer.id;
            const isTop = realIndex === layers.length - 1;
            const isBottom = realIndex === 0;
            const isDragTarget = dragOverLayerId === layer.id && draggedLayerId !== layer.id;
            const thumbUrl = thumbnails[layer.id];

            return (
              <div
                key={layer.id}
                role="listitem"
                draggable={!isEditing}
                onDragStart={(e) => {
                  setDraggedLayerId(layer.id);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (draggedLayerId && draggedLayerId !== layer.id) {
                    setDragOverLayerId(layer.id);
                  }
                }}
                onDragLeave={() => {
                  if (dragOverLayerId === layer.id) setDragOverLayerId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedLayerId && draggedLayerId !== layer.id) {
                    onReorderLayers(draggedLayerId, layer.id);
                  }
                  setDraggedLayerId(null);
                  setDragOverLayerId(null);
                }}
                onDragEnd={() => {
                  setDraggedLayerId(null);
                  setDragOverLayerId(null);
                }}
                onClick={() => onSelectLayer(layer.id)}
                className={`flex items-center gap-2 rounded-[12px] border p-2 transition-[border-color,background-color,box-shadow] duration-150 ${
                  isDragTarget
                    ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)]/70 ring-2 ring-[var(--iqc-accent)]'
                    : isSelected
                      ? 'border-[var(--iqc-accent)] bg-[var(--iqc-gold-bg)]/45 shadow-xs'
                      : 'border-[var(--iqc-border)] bg-[var(--iqc-input-bg)]/60 hover:border-[var(--iqc-border-strong)]'
                } ${!layer.visible ? 'opacity-65' : ''}`}
              >
                {/* Drag Handle */}
                <span
                  aria-hidden="true"
                  className="hidden cursor-grab text-[var(--iqc-text-muted)] active:cursor-grabbing sm:inline-flex"
                  title="Drag to reorder layer"
                >
                  <GripVertical className="h-4 w-4" />
                </span>

                {/* Live Thumbnail Preview */}
                <div
                  className="relative h-12 w-9 shrink-0 overflow-hidden rounded-[6px] border border-[var(--iqc-border-strong)]"
                  style={CHECKER_THUMB_STYLE}
                >
                  {thumbUrl && (
                    <img
                      src={thumbUrl}
                      alt={`${layer.name} preview`}
                      draggable={false}
                      className="h-full w-full object-contain"
                    />
                  )}
                </div>

                {/* Layer Name (click/tap to rename) + Badges */}
                <div className="min-w-0 flex-1">
                  {isEditing ? (
                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onBlur={commitRename}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename();
                          if (e.key === 'Escape') setEditingLayerId(null);
                        }}
                        maxLength={32}
                        autoFocus
                        aria-label="Rename layer"
                        className="min-h-[36px] w-full rounded-[8px] border border-[var(--iqc-accent)] bg-[var(--iqc-surface)] px-2 text-[12.5px] font-semibold text-[var(--iqc-text)]"
                      />
                      <button
                        type="button"
                        onClick={commitRename}
                        aria-label="Save layer name"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--iqc-accent)] text-[var(--iqc-on-accent)]"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectLayer(layer.id);
                          startRename(layer);
                        }}
                        title="Click to rename layer"
                        className="group inline-flex min-w-0 items-center gap-1 text-left"
                      >
                        <span className="truncate text-[13px] font-semibold text-[var(--iqc-text)] group-hover:text-[var(--iqc-accent-text)]">
                          {layer.name}
                        </span>
                        <Pencil className="h-3 w-3 shrink-0 text-[var(--iqc-text-muted)] opacity-60 group-hover:opacity-100" />
                      </button>
                    </div>
                  )}

                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-[var(--iqc-text-muted)]">
                    <span className="tabular-nums">{layer.opacity}%</span>
                    {layer.blendMode !== 'source-over' && (
                      <span className="rounded bg-[var(--iqc-surface)] px-1.5 py-0.25 font-semibold text-[var(--iqc-accent-text)]">
                        {getBlendModeLabel(layer.blendMode)}
                      </span>
                    )}
                    {layer.alphaLock && (
                      <span
                        className="inline-flex items-center gap-0.5 rounded bg-[var(--iqc-gold-bg)] px-1.5 py-0.25 font-semibold text-[var(--iqc-accent-text)]"
                        title="Alpha Lock enabled"
                      >
                        <Lock className="h-2.5 w-2.5" />
                        Alpha
                      </span>
                    )}
                  </div>
                </div>

                {/* Move Up / Move Down + Visibility Toggle */}
                <div
                  className="flex shrink-0 items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    disabled={isTop}
                    onClick={() => onMoveLayer(layer.id, 'up')}
                    aria-label={`Move ${layer.name} up`}
                    title="Move layer up"
                    className="flex h-9 w-8 items-center justify-center rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)] disabled:opacity-35"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isBottom}
                    onClick={() => onMoveLayer(layer.id, 'down')}
                    aria-label={`Move ${layer.name} down`}
                    title="Move layer down"
                    className="flex h-9 w-8 items-center justify-center rounded-[8px] border border-[var(--iqc-border)] bg-[var(--iqc-surface)] text-[var(--iqc-text-muted)] hover:border-[var(--iqc-accent)] hover:text-[var(--iqc-text)] disabled:opacity-35"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLayer(layer.id, { visible: !layer.visible }, true)
                    }
                    aria-label={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
                    title={layer.visible ? 'Hide layer' : 'Show layer'}
                    className={`flex h-11 w-11 items-center justify-center rounded-[10px] border transition-colors ${
                      layer.visible
                        ? 'border-[var(--iqc-border-strong)] bg-[var(--iqc-surface)] text-[var(--iqc-accent-text)] hover:border-[var(--iqc-accent)]'
                        : 'border-[var(--iqc-border)] bg-[var(--iqc-input-bg)] text-[var(--iqc-text-muted)]'
                    }`}
                  >
                    {layer.visible ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
