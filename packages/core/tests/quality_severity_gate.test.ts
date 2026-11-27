import { describe, it, expect } from 'vitest';
import { checkImageQuality, rgbToHsv, isLeafPixel } from '../src/quality/qualityCheck';
import { estimateSeverity, isLesionPixel } from '../src/severity/severityEstimator';
import { evaluateGate, computeEntropy } from '../src/gate/uncertaintyGate';
import { ImageBuffer } from '../src/engines';

// Helper to generate a solid or patterned ImageBuffer
function createSyntheticImage(
  width: number,
  height: number,
  pixelFn: (x: number, y: number) => [number, number, number, number]
): ImageBuffer {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const [r, g, b, a] = pixelFn(x, y);
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = a;
    }
  }
  return { width, height, data };
}

describe('Quality Check Module', () => {
  it('correctly detects uniform (blurry) image with low Laplacian variance', () => {
    // Perfectly uniform image has zero Laplacian variance
    const uniformImg = createSyntheticImage(100, 100, () => [60, 140, 50, 255]);
    const report = checkImageQuality(uniformImg);
    expect(report.isBlurry).toBe(true);
    expect(report.passed).toBe(false);
  });

  it('detects high-frequency sharp image as non-blurry', () => {
    // Checkerboard pattern with high contrast edges
    const sharpImg = createSyntheticImage(100, 100, (x, y) => {
      const isEven = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0;
      return isEven ? [40, 160, 40, 255] : [180, 200, 50, 255];
    });
    const report = checkImageQuality(sharpImg);
    expect(report.blurVariance).toBeGreaterThan(100);
    expect(report.isBlurry).toBe(false);
  });

  it('detects underexposed (too dark) image', () => {
    const darkImg = createSyntheticImage(50, 50, () => [10, 12, 10, 255]);
    const report = checkImageQuality(darkImg);
    expect(report.isExposureBad).toBe(true);
    expect(report.passed).toBe(false);
  });

  it('detects low leaf ratio when background dominates', () => {
    // 95% white background, 5% green
    const lowLeafImg = createSyntheticImage(100, 100, (x, y) => {
      if (x < 10 && y < 10) {
        return [50, 150, 50, 255]; // Leaf
      }
      return [240, 240, 240, 255]; // Non-leaf background
    });
    const report = checkImageQuality(lowLeafImg);
    expect(report.isLeafRatioLow).toBe(true);
    expect(report.passed).toBe(false);
  });
});

describe('Severity Estimator Module', () => {
  it('identifies healthy leaf with ~0% severity as MILD', () => {
    // 100% green leaf
    const healthyLeaf = createSyntheticImage(50, 50, () => [45, 145, 45, 255]);
    const sev = estimateSeverity(healthyLeaf);
    expect(sev.severityPercent).toBeLessThan(5);
    expect(sev.band).toBe('MILD');
  });

  it('identifies ~20% lesion area as MODERATE', () => {
    // Leaf with ~18% brown necrosis
    const modLeaf = createSyntheticImage(100, 100, (x, y) => {
      // 18% necrotic rectangle (x: 20-55, y: 20-70 -> 36 * 51 = 1836 pixels out of 10000 = 18.36%)
      if (x >= 20 && x <= 55 && y >= 20 && y <= 70) {
        return [95, 45, 20, 255]; // Brown necrotic spot
      }
      return [45, 145, 45, 255]; // Healthy green
    });
    const sev = estimateSeverity(modLeaf);
    expect(sev.severityPercent).toBeGreaterThanOrEqual(10);
    expect(sev.severityPercent).toBeLessThanOrEqual(30);
    expect(sev.band).toBe('MODERATE');
  });

  it('identifies >35% lesion area as SEVERE', () => {
    // 40% necrotic area
    const severeLeaf = createSyntheticImage(100, 100, (x, y) => {
      if (x < 45) {
        return [80, 40, 15, 255]; // Necrotic lesion
      }
      return [50, 150, 45, 255]; // Green leaf
    });
    const sev = estimateSeverity(severeLeaf);
    expect(sev.severityPercent).toBeGreaterThan(30);
    expect(sev.band).toBe('SEVERE');
  });

  it('generates non-empty lesion overlay data', () => {
    const leaf = createSyntheticImage(20, 20, (x) =>
      x < 10 ? [80, 40, 15, 255] : [50, 150, 45, 255]
    );
    const sev = estimateSeverity(leaf);
    expect(sev.overlayData).toBeDefined();
    expect(sev.overlayData?.data.length).toBe(20 * 20 * 4);
  });
});

describe('Uncertainty Gate Module', () => {
  const dummyQuality = {
    passed: true,
    blurVariance: 120,
    isBlurry: false,
    exposureMean: 110,
    isExposureBad: false,
    leafRatio: 0.65,
    isLeafRatioLow: false,
    messageEn: 'Good',
    messageTa: 'நன்று',
  };

  it('passes when prediction is confident, well-separated, and low entropy', () => {
    const vision = {
      classId: 'RICE_BLAST',
      label: 'Rice Blast',
      crop: 'Rice',
      disease: 'Blast',
      confidence: 0.88,
      rawTop1Confidence: 0.90,
      calibratedTop1Confidence: 0.86,
      margin: 0.35,
      entropy: 0.45,
      isOutOfScope: false,
      topK: [
        { classId: 'RICE_BLAST', label: 'Rice Blast', crop: 'Rice', disease: 'Blast', confidence: 0.86 },
        { classId: 'RICE_BROWN_SPOT', label: 'Rice Brown Spot', crop: 'Rice', disease: 'Brown Spot', confidence: 0.08 },
      ],
    };
    const gate = evaluateGate(dummyQuality, vision);
    expect(gate.decision).toBe('DIAGNOSED');
    expect(gate.passed).toBe(true);
  });

  it('refers to extension worker when calibrated confidence < 0.70', () => {
    const vision = {
      classId: 'TOMATO_EARLY_BLIGHT',
      label: 'Tomato Early Blight',
      crop: 'Tomato',
      disease: 'Early Blight',
      confidence: 0.62,
      rawTop1Confidence: 0.65,
      calibratedTop1Confidence: 0.62,
      margin: 0.25,
      entropy: 0.85,
      isOutOfScope: false,
      topK: [
        { classId: 'TOMATO_EARLY_BLIGHT', label: 'Tomato Early Blight', crop: 'Tomato', disease: 'Early Blight', confidence: 0.62 },
        { classId: 'TOMATO_LATE_BLIGHT', label: 'Tomato Late Blight', crop: 'Tomato', disease: 'Late Blight', confidence: 0.20 },
      ],
    };
    const gate = evaluateGate(dummyQuality, vision);
    expect(gate.decision).toBe('REFER_EXTENSION_WORKER');
    expect(gate.passed).toBe(false);
    expect(gate.topPossibilities?.length).toBe(2);
  });

  it('refers when margin is narrow (< 0.20)', () => {
    const vision = {
      classId: 'POTATO_LATE_BLIGHT',
      label: 'Potato Late Blight',
      crop: 'Potato',
      disease: 'Late Blight',
      confidence: 0.75,
      rawTop1Confidence: 0.78,
      calibratedTop1Confidence: 0.75,
      margin: 0.08, // Too close to 2nd prediction
      entropy: 0.70,
      isOutOfScope: false,
      topK: [
        { classId: 'POTATO_LATE_BLIGHT', label: 'Potato Late Blight', crop: 'Potato', disease: 'Late Blight', confidence: 0.75 },
        { classId: 'POTATO_EARLY_BLIGHT', label: 'Potato Early Blight', crop: 'Potato', disease: 'Early Blight', confidence: 0.67 },
      ],
    };
    const gate = evaluateGate(dummyQuality, vision);
    expect(gate.decision).toBe('REFER_EXTENSION_WORKER');
  });

  it('refers when OUT_OF_SCOPE is predicted', () => {
    const vision = {
      classId: 'OUT_OF_SCOPE',
      label: 'Out of Scope',
      crop: 'Unknown',
      disease: 'None',
      confidence: 0.95,
      rawTop1Confidence: 0.95,
      calibratedTop1Confidence: 0.95,
      margin: 0.80,
      entropy: 0.15,
      isOutOfScope: true,
      topK: [{ classId: 'OUT_OF_SCOPE', label: 'Out of Scope', crop: 'Unknown', disease: 'None', confidence: 0.95 }],
    };
    const gate = evaluateGate(dummyQuality, vision);
    expect(gate.decision).toBe('REFER_EXTENSION_WORKER');
  });
});
