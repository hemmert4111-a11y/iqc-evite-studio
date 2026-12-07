export interface ProcessedFrameImage {
  blob: Blob;
  dataUrl: string;
  contentType: string;
  fileExtension: string;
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
 * Smart flood-fill background removal for uploaded custom frame overlays:
 * 1. Samples the 4 outer corners to detect the solid background color (white, off-white, light gray, etc.).
 * 2. Runs a fast BFS flood-fill from the outer corners AND from the inner center photo opening
 *    within a ~42 RGB color-distance threshold, converting matching pixels to `alpha = 0`.
 * 3. Applies smooth anti-aliased edge feathering to fringe pixels adjacent to removed areas.
 * 4. Outputs a clean transparent PNG Blob + data URL.
 */
export async function processCustomFrameImage(
  file: File,
  removeBackground: boolean
): Promise<ProcessedFrameImage> {
  const isSvg = isSvgFrameFile(file);

  if (isSvg || !removeBackground) {
    const dataUrl = await readFileAsDataUrl(file);
    const ext = file.name.split('.').pop()?.toLowerCase() || (isSvg ? 'svg' : 'png');
    return {
      blob: file,
      dataUrl,
      contentType: file.type || (isSvg ? 'image/svg+xml' : 'image/png'),
      fileExtension: ext,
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
    };
  }

  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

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

      // 4-connected neighbors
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

  // Pass 1: Flood-fill outer background from all 4 corners using detected corner color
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

  // Pass 2: Flood-fill inner photo opening from center if opaque and matches background or near-white/light-gray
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

  // Pass 3: Anti-aliased edge feathering on pixels directly bordering knocked-out pixels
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

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Failed to encode transparent PNG frame.'));
      },
      'image/png',
      1
    );
  });

  return {
    blob,
    dataUrl,
    contentType: 'image/png',
    fileExtension: 'png',
  };
}
