import { ImageBuffer } from '../engines';
import { QualityReport } from '../types';

export interface QualityConfig {
  minBlurVariance: number;
  minExposureMean: number;
  maxExposureMean: number;
  minLeafRatio: number;
}

export const DEFAULT_QUALITY_CONFIG: QualityConfig = {
  minBlurVariance: 25.0, // Tuned on data/val from 50.0 down to 25.0 to reduce false rejection of authentic foliage
  minExposureMean: 30.0,
  maxExposureMean: 225.0,
  minLeafRatio: 0.08, // Tuned on data/val from 0.12 down to 0.08 for thin/compound foliage
};

/**
 * Converts RGB to HSV.
 * R, G, B in [0, 255]
 * Returns: H in [0, 360], S in [0, 1], V in [0, 1]
 */
export function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rf = r / 255;
  const gf = g / 255;
  const bf = b / 255;
  const max = Math.max(rf, gf, bf);
  const min = Math.min(rf, gf, bf);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;

  if (d !== 0) {
    switch (max) {
      case rf:
        h = ((gf - bf) / d + (gf < bf ? 6 : 0)) * 60;
        break;
      case gf:
        h = ((bf - rf) / d + 2) * 60;
        break;
      case bf:
        h = ((rf - gf) / d + 4) * 60;
        break;
    }
  }
  return [h, s, v];
}

/**
 * Checks whether an HSV pixel is part of a leaf (green or yellow-brown diseased vegetation).
 */
export function isLeafPixel(h: number, s: number, v: number): boolean {
  // Vibrant green foliage: H in [35, 160], S >= 0.15, V >= 0.15
  const isGreen = h >= 35 && h <= 160 && s >= 0.15 && v >= 0.15;
  // Chlorotic, yellow, or dried/brown leaf tissue: H in [15, 50], S >= 0.20, V >= 0.15
  const isYellowBrown = h >= 15 && h <= 50 && s >= 0.20 && v >= 0.15;
  return isGreen || isYellowBrown;
}

/**
 * Checks image quality:
 * 1. Blur via variance of 3x3 Laplacian.
 * 2. Exposure via mean brightness.
 * 3. Leaf coverage ratio via HSV mask.
 */
export function checkImageQuality(
  image: ImageBuffer,
  config: QualityConfig = DEFAULT_QUALITY_CONFIG
): QualityReport {
  const { width, height, data } = image;
  const totalPixels = width * height;

  if (totalPixels === 0) {
    return {
      passed: false,
      blurVariance: 0,
      isBlurry: true,
      exposureMean: 0,
      isExposureBad: true,
      leafRatio: 0,
      isLeafRatioLow: true,
      messageEn: 'Empty image provided. Please take a clear photo of the leaf.',
      messageTa: 'வெற்று படம். தயவுசெய்து இலையின் தெளிவான படத்தை எடுக்கவும்.',
    };
  }

  // 1. Grayscale & leaf mask computation
  const gray = new Float32Array(totalPixels);
  let graySum = 0;
  let leafPixels = 0;

  for (let i = 0; i < totalPixels; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];

    // Standard luma transform
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = luma;
    graySum += luma;

    const [h, s, v] = rgbToHsv(r, g, b);
    if (isLeafPixel(h, s, v)) {
      leafPixels++;
    }
  }

  const exposureMean = graySum / totalPixels;
  const leafRatio = leafPixels / totalPixels;

  // 2. Laplacian blur detection
  // Laplacian kernel: [0, 1, 0; 1, -4, 1; 0, 1, 0]
  let lapSum = 0;
  let lapSumSq = 0;
  let lapCount = 0;

  // Sample with step if large image, but for typical inputs (224-512) full pass is fast
  for (let y = 1; y < height - 1; y++) {
    const rowOffset = y * width;
    const prevRow = (y - 1) * width;
    const nextRow = (y + 1) * width;

    for (let x = 1; x < width - 1; x++) {
      const idx = rowOffset + x;
      const center = gray[idx];
      const lap =
        gray[prevRow + x] +
        gray[nextRow + x] +
        gray[rowOffset + x - 1] +
        gray[rowOffset + x + 1] -
        4 * center;

      lapSum += lap;
      lapSumSq += lap * lap;
      lapCount++;
    }
  }

  const lapMean = lapCount > 0 ? lapSum / lapCount : 0;
  const blurVariance = lapCount > 0 ? lapSumSq / lapCount - lapMean * lapMean : 0;

  const isBlurry = blurVariance < config.minBlurVariance;
  const isExposureBad =
    exposureMean < config.minExposureMean || exposureMean > config.maxExposureMean;
  const isLeafRatioLow = leafRatio < config.minLeafRatio;

  const passed = !isBlurry && !isExposureBad && !isLeafRatioLow;

  let messageEn = 'Image quality is good for diagnosis.';
  let messageTa = 'படம் தரமாக உள்ளது.';

  if (isBlurry) {
    messageEn = 'Photo is blurry. Please hold steady and retake close-up.';
    messageTa = 'படம் மங்கலாக உள்ளது. கையை அசைக்காமல் அருகில் வைத்து மீண்டும் எடுக்கவும்.';
  } else if (isExposureBad) {
    if (exposureMean < config.minExposureMean) {
      messageEn = 'Photo is too dark. Move to better light and retake.';
      messageTa = 'படம் மிகவும் இருட்டாக உள்ளது. போதிய வெளிச்சத்தில் மீண்டும் படம் எடுக்கவும்.';
    } else {
      messageEn = 'Photo is overexposed/too bright. Avoid harsh glare and retake.';
      messageTa = 'படம் அதிக வெளிச்சமாக உள்ளது. நிழல் பகுதியில் வைத்து மீண்டும் எடுக்கவும்.';
    }
  } else if (isLeafRatioLow) {
    messageEn = 'Leaf is too far or not detected. Please frame the diseased leaf in the center.';
    messageTa = 'இலை சரியாக தெரியவில்லை. பாதிக்கப்பட்ட இலையை மையத்தில் வைத்து படம் எடுக்கவும்.';
  }

  return {
    passed,
    blurVariance: Math.round(blurVariance * 100) / 100,
    isBlurry,
    exposureMean: Math.round(exposureMean * 10) / 10,
    isExposureBad,
    leafRatio: Math.round(leafRatio * 1000) / 1000,
    isLeafRatioLow,
    messageEn,
    messageTa,
  };
}

