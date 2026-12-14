import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { getFallbackSolidColor } from '../../utils/colorGradients';

interface InlineCardTextEditorProps {
  initialValue: string;
  multiline?: boolean;
  maxLength?: number;
  placeholder?: string;
  fontFamily: string;
  fontSize: number;
  fontWeight?: number;
  letterSpacing?: number;
  lineHeight?: number;
  textAlign?: 'left' | 'center' | 'right';
  color: string;
  onCommit: (nextValue: string) => void;
  onCancel: () => void;
}

export function InlineCardTextEditor({
  initialValue,
  multiline = false,
  maxLength = 180,
  placeholder,
  fontFamily,
  fontSize,
  fontWeight = 500,
  letterSpacing = 0,
  lineHeight = 1.25,
  textAlign = 'center',
  color,
  onCommit,
  onCancel,
}: InlineCardTextEditorProps) {
  const [draft, setDraft] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    const el = multiline ? textareaRef.current : inputRef.current;
    if (!el) return;
    el.focus();
    el.select();
  }, [multiline]);

  const finishCommit = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onCommit(draft);
  };

  const finishCancel = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onCancel();
  };

  const solidColor = getFallbackSolidColor(color, '#1F2937');

  const sharedStyle: CSSProperties = {
    fontFamily,
    fontSize: `${fontSize}px`,
    fontWeight,
    letterSpacing: `${letterSpacing}em`,
    lineHeight,
    textAlign,
    color: solidColor,
    caretColor: '#C8A23A',
    backgroundColor: 'rgba(15, 23, 42, 0.14)',
    outline: '1.5px dashed #C8A23A',
    outlineOffset: '3px',
    maxWidth: '100%',
    boxSizing: 'border-box',
    overflowWrap: 'break-word',
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      finishCancel();
      return;
    }
    if (!multiline && e.key === 'Enter') {
      e.preventDefault();
      finishCommit();
      return;
    }
    if (multiline && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      finishCommit();
    }
  };

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  if (multiline) {
    return (
      <textarea
        ref={textareaRef}
        data-inline-card-editor="true"
        rows={Math.max(2, Math.min(5, draft.split('\n').length))}
        value={draft}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={finishCommit}
        onPointerDown={stopBubble}
        onClick={stopBubble}
        onDoubleClick={stopBubble}
        onContextMenu={stopBubble}
        className="pointer-events-auto relative z-[24] w-full resize-none rounded-md border-0 px-1.5 py-0.5 select-text focus:ring-0"
        style={sharedStyle}
      />
    );
  }

  return (
    <input
      ref={inputRef}
      type="text"
      data-inline-card-editor="true"
      value={draft}
      maxLength={maxLength}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={finishCommit}
      onPointerDown={stopBubble}
      onClick={stopBubble}
      onDoubleClick={stopBubble}
      onContextMenu={stopBubble}
      className="pointer-events-auto relative z-[24] w-full rounded-md border-0 px-1.5 py-0.5 select-text focus:ring-0"
      style={sharedStyle}
    />
  );
}
