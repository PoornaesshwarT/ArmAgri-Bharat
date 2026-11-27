import { describe, it, expect } from 'vitest';
import {
  CropHeadMetadata,
  CropHeadWeights,
  parseCropHeadWeights,
  serializeCropHeadWeights,
  runCropHeadInference,
  verifyCropMatch,
  softmax,
} from '../src/vision/cropHeadEngine';

describe('CropHeadEngine - Model Zoo Per-Crop Inference', () => {
  const sampleLinearMetadata: CropHeadMetadata = {
    cropId: 'sugarcane',
    cropNameEn: 'Sugarcane',
    cropNameTa: 'கரும்பு',
    architecture: 'linear',
    inputDim: 4, // Mini dimension for test verification
    classes: ['SUGARCANE_RED_ROT', 'SUGARCANE_SMUT', 'SUGARCANE_WILT', 'OUT_OF_SCOPE'],
    temperature: 1.5,
    thresholds: {
      minConfidence: 0.6,
      minMargin: 0.2,
      maxEntropy: 1.0,
    },
    tier: 'BETA',
  };

  it('should parse and serialize linear weights accurately', () => {
    // 4 classes, 4 inputs -> 16 weights + 4 biases = 20 floats
    const rawFloats = new Float32Array(20);
    for (let i = 0; i < 20; i++) rawFloats[i] = (i + 1) * 0.1;

    const weights = parseCropHeadWeights(rawFloats.buffer, sampleLinearMetadata);
    expect(weights.W.length).toBe(16);
    expect(weights.b.length).toBe(4);
    expect(weights.W[0]).toBeCloseTo(0.1);
    expect(weights.b[0]).toBeCloseTo(1.7);

    const reSerialized = serializeCropHeadWeights(weights);
    const reParsed = parseCropHeadWeights(reSerialized, sampleLinearMetadata);
    expect(reParsed.W[0]).toBeCloseTo(weights.W[0]);
    expect(reParsed.b[3]).toBeCloseTo(weights.b[3]);
  });

  it('should execute linear forward pass with exact mathematical parity', () => {
    // Setup weights where Class 0 (RED_ROT) has strongly positive dot product
    const W = new Float32Array([
      1.0, 1.0, 0.0, 0.0,  // Class 0
      0.0, 0.0, 1.0, 0.0,  // Class 1
      0.0, 0.0, 0.0, 1.0,  // Class 2
      -1.0, -1.0, 0.0, 0.0 // Class 3
    ]);
    const b = new Float32Array([0.5, 0.1, -0.2, -1.0]);
    const weights: CropHeadWeights = { W, b };

    const embedding = new Float32Array([1.0, 1.0, 0.0, 0.0]);
    // Logits:
    // k=0: (1*1 + 1*1) + 0.5 = 2.5
    // k=1: (0 + 0) + 0.1 = 0.1
    // k=2: (0 + 0) - 0.2 = -0.2
    // k=3: (-1*1 + -1*1) - 1.0 = -3.0

    const pred = runCropHeadInference(embedding, weights, sampleLinearMetadata);

    expect(pred.cropId).toBe('sugarcane');
    expect(pred.classId).toBe('SUGARCANE_RED_ROT');
    expect(pred.rawLogits[0]).toBeCloseTo(2.5);
    expect(pred.rawLogits[1]).toBeCloseTo(0.1);
    expect(pred.rawLogits[2]).toBeCloseTo(-0.2);
    expect(pred.rawLogits[3]).toBeCloseTo(-3.0);

    // Sum of probabilities must be 1.0
    const sumProbs = pred.calibratedProbabilities.reduce((a, b) => a + b, 0);
    expect(sumProbs).toBeCloseTo(1.0);

    // Calibrated top-1 confidence must match temperature scaled softmax
    const expectedScaled = [2.5 / 1.5, 0.1 / 1.5, -0.2 / 1.5, -3.0 / 1.5];
    const expectedProbs = softmax(expectedScaled);
    expect(pred.confidence).toBeCloseTo(expectedProbs[0]);

    // Margin must be prob[0] - prob[1]
    expect(pred.margin).toBeCloseTo(expectedProbs[0] - expectedProbs[1]);
    expect(pred.isOutOfScope).toBe(false);
  });

  it('should flag low-confidence or high-entropy predictions as out of scope', () => {
    // Zero weights -> uniform logits
    const W = new Float32Array(16);
    const b = new Float32Array(4);
    const weights: CropHeadWeights = { W, b };

    const embedding = new Float32Array([0.5, 0.5, 0.5, 0.5]);
    const pred = runCropHeadInference(embedding, weights, sampleLinearMetadata);

    // Each probability is 0.25 (below minConfidence 0.6, margin 0.0 < 0.2)
    expect(pred.confidence).toBeCloseTo(0.25);
    expect(pred.margin).toBeCloseTo(0.0);
    expect(pred.isOutOfScope).toBe(true);
  });

  it('should support MLP head forward pass', () => {
    const mlpMetadata: CropHeadMetadata = {
      cropId: 'cotton',
      cropNameEn: 'Cotton',
      cropNameTa: 'பருத்தி',
      architecture: 'mlp',
      inputDim: 4,
      hiddenDim: 2,
      classes: ['COTTON_BLIGHT', 'COTTON_WILT'],
      temperature: 1.0,
      thresholds: { minConfidence: 0.5, minMargin: 0.1, maxEntropy: 1.5 },
    };

    // W1: [2, 4], b1: [2], W2: [2, 2], b2: [2] -> 8 + 2 + 4 + 2 = 16 floats
    const rawFloats = new Float32Array([
      1, 0, 0, 0,  0, 1, 0, 0, // W1
      0.1, 0.2,                // b1
      1, 0,  0, 1,             // W2
      0.5, -0.5                // b2
    ]);

    const weights = parseCropHeadWeights(rawFloats.buffer, mlpMetadata);
    expect(weights.W.length).toBe(8);
    expect(weights.b.length).toBe(2);
    expect(weights.W2?.length).toBe(4);
    expect(weights.b2?.length).toBe(2);

    const embedding = new Float32Array([1.0, 2.0, 0.0, 0.0]);
    // h0 = ReLU(1*1 + 0.1) = 1.1
    // h1 = ReLU(1*2 + 0.2) = 2.2
    // z0 = 1*1.1 + 0.5 = 1.6
    // z1 = 1*2.2 - 0.5 = 1.7
    const pred = runCropHeadInference(embedding, weights, mlpMetadata);
    expect(pred.classId).toBe('COTTON_WILT');
    expect(pred.rawLogits[0]).toBeCloseTo(1.6);
    expect(pred.rawLogits[1]).toBeCloseTo(1.7);
  });

  it('should verify crop match and reject mismatched crops with informative messages', () => {
    const verifierMetadata: CropHeadMetadata = {
      cropId: 'crop_verifier',
      cropNameEn: 'Crop Verifier',
      cropNameTa: 'பயிர் சரிபார்ப்பு',
      architecture: 'linear',
      inputDim: 4,
      classes: ['rice', 'tomato', 'potato', 'sugarcane'],
      temperature: 1.0,
      thresholds: { minConfidence: 0.5, minMargin: 0.1, maxEntropy: 1.5 },
    };

    // Weights where input [1, 0, 0, 0] gives 'rice'
    const W = new Float32Array([
      5.0, 0, 0, 0, // rice
      0, 5.0, 0, 0, // tomato
      0, 0, 5.0, 0, // potato
      0, 0, 0, 5.0, // sugarcane
    ]);
    const b = new Float32Array(4);
    const weights: CropHeadWeights = { W, b };

    const riceEmbedding = new Float32Array([1.0, 0.0, 0.0, 0.0]);

    // Test matching crop
    const matchRes = verifyCropMatch(riceEmbedding, 'rice', weights, verifierMetadata, 0.5);
    expect(matchRes.matchesSelectedCrop).toBe(true);
    expect(matchRes.messageEn).toContain('Matches selected crop');

    // Test mismatched crop: Farmer selected 'sugarcane', but leaf is 'rice'
    const mismatchRes = verifyCropMatch(riceEmbedding, 'sugarcane', weights, verifierMetadata, 0.5);
    expect(mismatchRes.matchesSelectedCrop).toBe(false);
    expect(mismatchRes.messageEn).toContain("This doesn't look like");
    expect(mismatchRes.messageTa).toContain('பயிராக தெரியவில்லை');
  });
});
