import type { FontStyleOption } from '../types/evite';

const loadedFamilies = new Set<string>();
const pendingPromises = new Map<string, Promise<void>>();

/**
 * Dynamically injects a Google Fonts stylesheet for a single font on demand.
 * Initial page load stays instant; fonts download only when selected or previewed.
 */
export function loadFontOnDemand(font: FontStyleOption): Promise<void> {
  if (font.preloaded || loadedFamilies.has(font.id)) {
    loadedFamilies.add(font.id);
    return Promise.resolve();
  }

  const existing = pendingPromises.get(font.id);
  if (existing) return existing;

  const promise = new Promise<void>((resolve) => {
    const linkId = `iqc-gfont-${font.id}`;
    if (document.getElementById(linkId)) {
      loadedFamilies.add(font.id);
      resolve();
      return;
    }

    const link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.crossOrigin = 'anonymous';
    link.href = `https://fonts.googleapis.com/css2?family=${font.googleFamily}&display=swap`;

    link.onload = () => {
      loadedFamilies.add(font.id);
      if (document.fonts && typeof document.fonts.load === 'function') {
        const primaryFamily = font.titleFontFamily.split(',')[0].trim();
        document.fonts
          .load(`400 24px ${primaryFamily}`)
          .catch(() => {})
          .finally(() => resolve());
      } else {
        resolve();
      }
    };

    link.onerror = () => {
      resolve();
    };

    document.head.appendChild(link);
  });

  pendingPromises.set(font.id, promise);
  return promise;
}

/**
 * Loads a batch of fonts in a single combined Google Fonts CSS request
 * (used when the user opens the font picker dropdown so live previews appear smoothly).
 */
export function loadFontsBatch(fonts: FontStyleOption[]): void {
  const toLoad = fonts.filter((f) => !f.preloaded && !loadedFamilies.has(f.id));
  if (toLoad.length === 0) return;

  const batchId = 'iqc-gfont-dropdown-batch';
  if (document.getElementById(batchId)) return;

  const familiesParam = toLoad.map((f) => `family=${f.googleFamily}`).join('&');
  const link = document.createElement('link');
  link.id = batchId;
  link.rel = 'stylesheet';
  link.crossOrigin = 'anonymous';
  link.href = `https://fonts.googleapis.com/css2?${familiesParam}&display=swap`;
  link.onload = () => {
    toLoad.forEach((f) => loadedFamilies.add(f.id));
  };
  document.head.appendChild(link);
}
