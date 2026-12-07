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

/**
 * Processes an uploaded custom frame overlay.
 * When `removeWhiteBackground` is true (and the file is not an SVG), runs an
 * offscreen `<canvas>` pass that turns near-white pixels (`R > 240 && G > 240 && B > 240`)
 * into transparent pixels (`alpha = 0`) with smooth anti-aliased edge feathering,
 * returning a clean transparent PNG Blob + data URL.
 */
export async function processCustomFrameImage(
  file: File,
  removeWhiteBackground: boolean
): Promise<ProcessedFrameImage> {
  const isSvg = isSvgFrameFile(file);

  if (isSvg || !removeWhiteBackground) {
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

  // Thresholds for pure/near-white knockout + smooth anti-aliased edge feathering
  const hardThreshold = 240;
  const featherLow = 216;
  const featherSpan = hardThreshold - featherLow;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a === 0) continue;

    if (r > hardThreshold && g > hardThreshold && b > hardThreshold) {
      data[i + 3] = 0;
      continue;
    }

    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    const chromaSpread = maxC - minC;

    // Smoothly feather near-white neutral fringe pixels to avoid jagged white halos
    if (minC > featherLow && chromaSpread < 28) {
      const t = Math.max(0, Math.min(1, (hardThreshold - minC) / featherSpan));
      data[i + 3] = Math.round(a * t * t);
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
