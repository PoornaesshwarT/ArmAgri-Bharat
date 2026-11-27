import { ImageBuffer } from '../engines';
import { SeverityBand, SeverityReport } from '../types';
import { rgbToHsv, isLeafPixel } from '../quality/qualityCheck';

export interface SeverityThresholds {
  mildMaxPercent: number;     // e.g. 10%
  moderateMaxPercent: number; // e.g. 30%
}

export const DEFAULT_SEVERITY_THRESHOLDS: SeverityThresholds = {
  mildMaxPercent: 10.0,
  moderateMaxPercent: 30.0,
};

/**
 * Determines whether a leaf pixel exhibits necrotic, chlorotic, or pest-chewed lesion damage.
 * Normal healthy green: H in [65, 155], S >= 0.20, V >= 0.15.
 * Lesions:
 *  - Dark necrotic spots / brown fungal blights: H in [10, 50], moderate/high S, V in [0.08, 0.65]
 *  - Black rot / deep necrosis: V < 0.22 and not pure black background
 *  - Yellow chlorotic halos: H in [45, 65] with S >= 0.35, or high yellow shift compared to healthy green
 *  - White powdery mildew / bleached spots: S < 0.15 and V > 0.65 within leaf boundaries
 */
export function isLesionPixel(h: number, s: number, v: number): boolean {
  // If not even leaf-like, cannot be a leaf lesion
  if (!isLeafPixel(h, s, v)) {
    return false;
  }

  // Healthy green leaf range
  const isHealthyGreen = h >= 65 && h <= 155 && s >= 0.22 && v >= 0.20;
  if (isHealthyGreen) {
    return false;
  }

  // Dark brown / rust / necrotic spots
  const isBrownOrRust = h >= 10 && h <= 52 && s >= 0.20 && v >= 0.10 && v <= 0.70;

  // Severe dark necrotic lesion tissue
  const isDarkNecrosis = v < 0.22 && s >= 0.15;

  // Chlorotic yellow halo around lesions
  const isChloroticHalo = h >= 48 && h <= 64 && s >= 0.35;

  // Pale bleached / powdery mildew patch inside leaf boundary
  const isPowderyOrBleached = s <= 0.18 && v >= 0.70;

  return isBrownOrRust || isDarkNecrosis || isChloroticHalo || isPowderyOrBleached;
}

/**
 * 3x3 Morphological cleanup (removes isolated noisy pixels).
 * A lesion pixel is preserved only if at least 2 neighbors in its 3x3 window are also lesion pixels.
 */
function morphologicalCleanup(
  mask: Uint8Array,
  width: number,
  height: number
): Uint8Array {
  const cleaned = new Uint8Array(mask.length);

  for (let y = 1; y < height - 1; y++) {
    const rowOffset = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = rowOffset + x;
      if (mask[idx] === 1) {
        let neighborCount = 0;
        // 8-connected neighborhood
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dy === 0 && dx === 0) continue;
            if (mask[(y + dy) * width + (x + dx)] === 1) {
              neighborCount++;
            }
          }
        }
        if (neighborCount >= 2) {
          cleaned[idx] = 1;
        }
      }
    }
  }

  return cleaned;
}

/**
 * Estimates severity percentage and band, and produces a lesion overlay mask.
 */
export function estimateSeverity(
  image: ImageBuffer,
  thresholds: SeverityThresholds = DEFAULT_SEVERITY_THRESHOLDS,
  isPestDamage = false
): SeverityReport {
  const { width, height, data } = image;
  const totalPixels = width * height;

  if (totalPixels === 0) {
    return {
      leafPixels: 0,
      lesionPixels: 0,
      severityPercent: 0,
      band: 'MILD',
      isPestDamage,
    };
  }

  const rawLesionMask = new Uint8Array(totalPixels);
  let leafPixels = 0;

  for (let i = 0; i < totalPixels; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];

    const [h, s, v] = rgbToHsv(r, g, b);

    if (isLeafPixel(h, s, v)) {
      leafPixels++;
      if (isLesionPixel(h, s, v)) {
        rawLesionMask[i] = 1;
      }
    }
  }

  if (leafPixels === 0) {
    return {
      leafPixels: 0,
      lesionPixels: 0,
      severityPercent: 0,
      band: 'MILD',
      isPestDamage,
    };
  }

  // Morphological cleanup
  const cleanMask = morphologicalCleanup(rawLesionMask, width, height);
  let lesionPixels = 0;
  for (let i = 0; i < totalPixels; i++) {
    if (cleanMask[i] === 1) {
      lesionPixels++;
    }
  }

  const severityPercent = Math.min(100, Math.round((lesionPixels / leafPixels) * 1000) / 10);

  let band: SeverityBand = 'MILD';
  if (severityPercent > thresholds.moderateMaxPercent) {
    band = 'SEVERE';
  } else if (severityPercent >= thresholds.mildMaxPercent) {
    band = 'MODERATE';
  } else {
    band = 'MILD';
  }

  // Build overlay RGBA data: lesions highlighted in bright crimson/amber
  const overlayData = new Uint8ClampedArray(totalPixels * 4);
  for (let i = 0; i < totalPixels; i++) {
    const px = i * 4;
    const r = data[px];
    const g = data[px + 1];
    const b = data[px + 2];
    const a = data[px + 3];

    if (cleanMask[i] === 1) {
      // Highlight lesion with high-contrast red/amber tint
      overlayData[px] = 239;     // Red
      overlayData[px + 1] = 68;   // Green
      overlayData[px + 2] = 68;   // Blue
      overlayData[px + 3] = 255;  // Opaque
    } else {
      // Keep original image dimmed slightly for high contrast
      overlayData[px] = Math.floor(r * 0.85);
      overlayData[px + 1] = Math.floor(g * 0.85);
      overlayData[px + 2] = Math.floor(b * 0.85);
      overlayData[px + 3] = a;
    }
  }

  return {
    leafPixels,
    lesionPixels,
    severityPercent,
    band,
    isPestDamage,
    overlayData: {
      width,
      height,
      data: overlayData,
    },
  };
}

