import { useCallback, useRef, useState } from 'react';

interface HistoryBucket<T> {
  past: T[];
  present: T;
  future: T[];
}

const MAX_HISTORY = 40;

/**
 * Undo / Redo state hook with lightweight coalescing for rapid slider/drag edits
 * so dragging a slider or typing doesn't flood the undo stack.
 */
export function useHistoryState<T>(initialValue: T | (() => T)) {
  const [history, setHistory] = useState<HistoryBucket<T>>(() => ({
    past: [],
    present: typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue,
    future: [],
  }));

  const lastCommitTimeRef = useRef<number>(0);

  const setState = useCallback(
    (updater: T | ((prev: T) => T), options?: { coalesce?: boolean; record?: boolean }) => {
      const now = Date.now();
      const shouldRecord = options?.record !== false;
      const shouldCoalesce = Boolean(options?.coalesce) && now - lastCommitTimeRef.current < 450;

      setHistory((prev) => {
        const nextPresent =
          typeof updater === 'function'
            ? (updater as (curr: T) => T)(prev.present)
            : updater;

        if (Object.is(nextPresent, prev.present)) {
          return prev;
        }

        if (!shouldRecord || shouldCoalesce) {
          return {
            past: prev.past,
            present: nextPresent,
            future: shouldRecord ? [] : prev.future,
          };
        }

        lastCommitTimeRef.current = now;
        const nextPast = [...prev.past, prev.present];
        if (nextPast.length > MAX_HISTORY) {
          nextPast.shift();
        }
        return {
          past: nextPast,
          present: nextPresent,
          future: [],
        };
      });
    },
    []
  );

  const undo = useCallback(() => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      return {
        past: prev.past.slice(0, -1),
        present: previous,
        future: [prev.present, ...prev.future].slice(0, MAX_HISTORY),
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const next = prev.future[0];
      return {
        past: [...prev.past, prev.present].slice(-MAX_HISTORY),
        present: next,
        future: prev.future.slice(1),
      };
    });
  }, []);

  const reset = useCallback((nextPresent: T) => {
    lastCommitTimeRef.current = 0;
    setHistory({
      past: [],
      present: nextPresent,
      future: [],
    });
  }, []);

  return {
    state: history.present,
    setState,
    undo,
    redo,
    reset,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
