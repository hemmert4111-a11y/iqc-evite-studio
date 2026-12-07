import type { CustomFramePhotoShape } from '../types/evite';

export interface ProcessedFrameImage {
  blob: Blob;
  dataUrl: string;
  contentType: string;
  fileExtension: string;
  /** Solid alpha silhouette mask (outer boundary + interior opening) preventing photo bleed */
  silhouetteMaskDataUrl?: string;
  /** Auto-detected best default cutout shape (e.g. 'circle' for circular wreaths/ornaments) */
  detectedShape: CustomFramePhotoShape;
}

function readFileAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image as data URL.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read frame file.'));
    reader.readAsDataURL(blob);
  });
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode uploaded frame image.'));
    };
    img.src = objectUrl;
  });
}

export function isSvgFrameFile(file: File): boolean {
  return (
    file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')
  );
}

function colorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Samples the 4 outer corner pixels `(0,0), (w-1,0), (0,h-1), (w-1,h-1)` to
 * automatically detect the solid background color (white, off-white, light gray, etc.).
 * Returns `null` if all 4 corners are already transparent.
 */
function detectCornerBackgroundColor(
  data: Uint8ClampedArray,
  width: number,
  height: number
): [number, number, number] | null {
  const coords: Array<[number, number]> = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
  ];

  const opaqueSamples: Array<[number, number, number]> = [];
  for (const [x, y] of coords) {
    const idx = (y * width + x) * 4;
    if (data[idx + 3] > 20) {
      opaqueSamples.push([data[idx], data[idx + 1], data[idx + 2]]);
    }
  }

  if (opaqueSamples.length === 0) return null;

  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  for (const [r, g, b] of opaqueSamples) {
    rSum += r;
    gSum += g;
    bSum += b;
  }

  return [
    Math.round(rSum / opaqueSamples.length),
    Math.round(gSum / opaqueSamples.length),
    Math.round(bSum / opaqueSamples.length),
  ];
}

/**
 * Computes a solid alpha silhouette mask PNG from the processed frame's RGBA data:
 * flood-fills from all 4 outer canvas edges through transparent pixels (`alpha < 25`),
 * leaving everything outside the frame `alpha = 0` and the entire frame rim + interior
 * photo opening `alpha = 255`.
 */
function buildSilhouetteMaskAndDetectShape(
  data: Uint8ClampedArray,
  width: number,
  height: number
): { silhouetteMaskDataUrl: string; detectedShape: CustomFramePhotoShape } {
  const totalPixels = width * height;
  const outside = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  const trySeed = (x: number, y: number) => {
    const p = y * width + x;
    if (outside[p]) return;
    if (data[p * 4 + 3] < 25) {
      outside[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < width; x++) {
    trySeed(x, 0);
    trySeed(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    trySeed(0, y);
    trySeed(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % width;
    const y = (p - x) / width;

    if (x > 0) {
      const np = p - 1;
      if (!outside[np] && data[np * 4 + 3] < 25) {
        outside[np] = 1;
        queue[tail++] = np;
      }
    }
    if (x < width - 1) {
      const np = p + 1;
      if (!outside[np] && data[np * 4 + 3] < 25) {
        outside[np] = 1;
        queue[tail++] = np;
      }
    }
    if (y > 0) {
      const np = p - width;
      if (!outside[np] && data[np * 4 + 3] < 25) {
        outside[np] = 1;
        queue[tail++] = np;
      }
    }
    if (y < height - 1) {
      const np = p + width;
      if (!outside[np] && data[np * 4 + 3] < 25) {
        outside[np] = 1;
        queue[tail++] = np;
      }
    }
  }

  // Erode silhouette by 1px inward so zero photo anti-aliased edge peeks past the outer rim
  const erodedOutside = new Uint8Array(outside);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      if (outside[p]) continue;
      if (
        outside[p - 1] ||
        outside[p + 1] ||
        outside[p - width] ||
        outside[p + width]
      ) {
        erodedOutside[p] = 1;
      }
    }
  }

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const maskCtx = maskCanvas.getContext('2d');
  let silhouetteMaskDataUrl = '';

  if (maskCtx) {
    const maskImgData = maskCtx.createImageData(width, height);
    const md = maskImgData.data;
    for (let p = 0; p < totalPixels; p++) {
      const idx = p * 4;
      if (erodedOutside[p]) {
        md[idx + 3] = 0;
      } else {
        md[idx] = 0;
        md[idx + 1] = 0;
        md[idx + 2] = 0;
        md[idx + 3] = 255;
      }
    }
    maskCtx.putImageData(maskImgData, 0, 0);
    silhouetteMaskDataUrl = maskCanvas.toDataURL('image/png');
  }

  // Auto-detect circular / wreath frames: all 4 outer corners are transparent & near-square bounds
  const cornersTransparent =
    outside[0] === 1 &&
    outside[width - 1] === 1 &&
    outside[(height - 1) * width] === 1 &&
    outside[height * width - 1] === 1;
  const aspect = width / Math.max(1, height);
  const detectedShape: CustomFramePhotoShape =
    cornersTransparent && aspect >= 0.78 && aspect <= 1.28
      ? 'circle'
      : cornersTransparent
        ? 'oval'
        : 'rounded';

  return { silhouetteMaskDataUrl, detectedShape };
}

/**
 * Smart flood-fill background removal + solid silhouette mask generation for uploaded custom frames.
 */
export async function processCustomFrameImage(
  file: File,
  removeBackground: boolean
): Promise<ProcessedFrameImage> {
  const isSvg = isSvgFrameFile(file);

  if (isSvg) {
    const dataUrl = await readFileAsDataUrl(file);
    return {
      blob: file,
      dataUrl,
      contentType: file.type || 'image/svg+xml',
      fileExtension: 'svg',
      detectedShape: 'rounded',
    };
  }

  const img = await loadImageFromFile(file);
  const maxDim = 1600;
  let width = img.naturalWidth || img.width || 800;
  let height = img.naturalHeight || img.height || 800;

  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    const fallbackUrl = await readFileAsDataUrl(file);
    return {
      blob: file,
      dataUrl: fallbackUrl,
      contentType: file.type || 'image/png',
      fileExtension: 'png',
      detectedShape: 'rounded',
    };
  }

  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  if (removeBackground) {
    const detectedCornerBg = detectCornerBackgroundColor(data, width, height);
    const totalPixels = width * height;
    const visited = new Uint8Array(totalPixels);
    const removed = new Uint8Array(totalPixels);
    const queue = new Int32Array(totalPixels);

    const hardTolerance = 42;
    const featherTolerance = 74;

    const runFloodFill = (
      seedCoords: Array<[number, number]>,
      targetR: number,
      targetG: number,
      targetB: number
    ) => {
      let head = 0;
      let tail = 0;

      for (const [sx, sy] of seedCoords) {
        if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
        const p = sy * width + sx;
        if (visited[p]) continue;
        const idx = p * 4;
        if (data[idx + 3] <= 10) {
          visited[p] = 1;
          removed[p] = 1;
          queue[tail++] = p;
          continue;
        }
        const dist = colorDistance(
          data[idx],
          data[idx + 1],
          data[idx + 2],
          targetR,
          targetG,
          targetB
        );
        if (dist <= hardTolerance) {
          visited[p] = 1;
          removed[p] = 1;
          data[idx + 3] = 0;
          queue[tail++] = p;
        }
      }

      while (head < tail) {
        const p = queue[head++];
        const x = p % width;
        const y = (p - x) / width;

        const neighbors: number[] = [];
        if (x > 0) neighbors.push(p - 1);
        if (x < width - 1) neighbors.push(p + 1);
        if (y > 0) neighbors.push(p - width);
        if (y < height - 1) neighbors.push(p + width);

        for (const np of neighbors) {
          if (visited[np]) continue;
          visited[np] = 1;
          const nIdx = np * 4;
          const nAlpha = data[nIdx + 3];
          if (nAlpha <= 10) {
            removed[np] = 1;
            queue[tail++] = np;
            continue;
          }
          const dist = colorDistance(
            data[nIdx],
            data[nIdx + 1],
            data[nIdx + 2],
            targetR,
            targetG,
            targetB
          );
          if (dist <= hardTolerance) {
            removed[np] = 1;
            data[nIdx + 3] = 0;
            queue[tail++] = np;
          }
        }
      }
    };

    const [bgR, bgG, bgB] = detectedCornerBg ?? [255, 255, 255];
    if (detectedCornerBg) {
      runFloodFill(
        [
          [0, 0],
          [width - 1, 0],
          [0, height - 1],
          [width - 1, height - 1],
        ],
        bgR,
        bgG,
        bgB
      );
    }

    const cx = Math.floor(width / 2);
    const cy = Math.floor(height / 2);
    const centerIdx = (cy * width + cx) * 4;
    if (data[centerIdx + 3] > 20) {
      const cr = data[centerIdx];
      const cg = data[centerIdx + 1];
      const cb = data[centerIdx + 2];
      const matchesOuterBg =
        detectedCornerBg !== null &&
        colorDistance(cr, cg, cb, bgR, bgG, bgB) <= hardTolerance + 10;
      const isNearWhiteOrLightGray =
        Math.min(cr, cg, cb) > 215 &&
        Math.max(cr, cg, cb) - Math.min(cr, cg, cb) < 28;

      if (matchesOuterBg || isNearWhiteOrLightGray) {
        runFloodFill([[cx, cy]], cr, cg, cb);
      }
    }

    const featherSpan = featherTolerance - hardTolerance;
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const p = y * width + x;
        if (removed[p]) continue;
        const idx = p * 4;
        const alpha = data[idx + 3];
        if (alpha === 0) continue;

        const touchesRemoved =
          removed[p - 1] ||
          removed[p + 1] ||
          removed[p - width] ||
          removed[p + width];
        if (!touchesRemoved) continue;

        const dist = colorDistance(
          data[idx],
          data[idx + 1],
          data[idx + 2],
          bgR,
          bgG,
          bgB
        );
        if (dist < featherTolerance) {
          const t = Math.max(0, Math.min(1, (dist - hardTolerance) / featherSpan));
          data[idx + 3] = Math.round(alpha * t * t);
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }

  // Always compute the solid silhouette mask so inserted photos can never bleed past the outer rim
  const { silhouetteMaskDataUrl, detectedShape } =
    buildSilhouetteMaskAndDetectShape(data, width, height);

  const dataUrl = removeBackground
    ? canvas.toDataURL('image/png')
    : await readFileAsDataUrl(file);
  const blob = removeBackground
    ? await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => {
            if (b) resolve(b);
            else reject(new Error('Failed to encode transparent PNG frame.'));
          },
          'image/png',
          1
        );
      })
    : file;

  return {
    blob,
    dataUrl,
    contentType: removeBackground ? 'image/png' : file.type || 'image/png',
    fileExtension: removeBackground
      ? 'png'
      : file.name.split('.').pop()?.toLowerCase() || 'png',
    silhouetteMaskDataUrl,
    detectedShape,
  };
}

const remoteMaskCache = new Map<string, string>();

/**
 * Computes and caches a solid silhouette alpha mask from a remote (Supabase)
 * transparent PNG custom frame URL so published `/admin` custom frames get the
 * exact same zero-bleed clipping guarantee as locally uploaded frames.
 */
export async function computeSilhouetteMaskFromUrl(
  frameUrl: string
): Promise<string | null> {
  if (!frameUrl || /\.svg(\?|#|$)/i.test(frameUrl)) return null;
  const cached = remoteMaskCache.get(frameUrl);
  if (cached) return cached;

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to load frame URL for mask'));
      el.src = frameUrl;
    });

    const maxDim = 640;
    let width = img.naturalWidth || img.width || 400;
    let height = img.naturalHeight || img.height || 400;
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, width, height);
    const { data } = ctx.getImageData(0, 0, width, height);
    const { silhouetteMaskDataUrl } = buildSilhouetteMaskAndDetectShape(
      data,
      width,
      height
    );
    if (silhouetteMaskDataUrl) {
      remoteMaskCache.set(frameUrl, silhouetteMaskDataUrl);
      return silhouetteMaskDataUrl;
    }
    return null;
  } catch {
    return null;
  }
}
