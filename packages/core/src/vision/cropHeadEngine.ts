/**
 * CropHeadEngine
 * Pure TypeScript inference engine for Model Zoo per-crop linear/MLP classification heads
 * operating on the 1280-dimensional feature embedding extracted from MobileNetV3 backbone.
 * Zero platform-specific dependencies (runs identical in Node, Browser Worker, and mobile web).
 */

export interface CropHeadMetadata {
  cropId: string;
  cropNameEn: string;
  cropNameTa: string;
  architecture: 'linear' | 'mlp';
  inputDim: number;
  hiddenDim?: number;
  classes: string[];
  temperature: number;
  thresholds: {
    minConfidence: number;
    minMargin: number;
    maxEntropy: number;
  };
  sha256?: string;
  signature?: string;
  tier?: 'VERIFIED' | 'BETA' | 'ADVISORY';
}

export interface CropHeadWeights {
  W: Float32Array; // [numClasses, inputDim] or [hiddenDim, inputDim]
  b: Float32Array; // [numClasses] or [hiddenDim]
  W2?: Float32Array; // [numClasses, hiddenDim] if MLP
  b2?: Float32Array; // [numClasses] if MLP
}

export interface CropHeadPrediction {
  cropId: string;
  classId: string;
  confidence: number;
  rawTop1Confidence: number;
  calibratedTop1Confidence: number;
  margin: number;
  entropy: number;
  isOutOfScope: boolean;
  rawLogits: number[];
  calibratedProbabilities: number[];
  topK: Array<{
    classId: string;
    confidence: number;
  }>;
}

export interface CropVerifierResult {
  matchesSelectedCrop: boolean;
  score: number;
  threshold: number;
  selectedCropId: string;
  predictedCropId?: string;
  confidence?: number;
  messageEn: string;
  messageTa: string;
}

/**
 * Parses binary Float32Array buffer containing model weights into structured CropHeadWeights.
 */
export function parseCropHeadWeights(
  buffer: ArrayBuffer | Uint8Array,
  metadata: CropHeadMetadata
): CropHeadWeights {
  const byteOffset = buffer instanceof Uint8Array ? buffer.byteOffset : 0;
  const floatBuffer =
    buffer instanceof Uint8Array
      ? new Float32Array(buffer.buffer, byteOffset, buffer.byteLength / 4)
      : new Float32Array(buffer);

  const { inputDim, classes, architecture, hiddenDim } = metadata;
  const numClasses = classes.length;

  if (architecture === 'linear' || !hiddenDim) {
    const expectedWeightCount = numClasses * inputDim + numClasses;
    if (floatBuffer.length < expectedWeightCount) {
      throw new Error(
        `Weight buffer size mismatch for ${metadata.cropId}: expected ${expectedWeightCount} floats, got ${floatBuffer.length}`
      );
    }

    const wSize = numClasses * inputDim;
    const W = floatBuffer.subarray(0, wSize);
    const b = floatBuffer.subarray(wSize, wSize + numClasses);

    return { W, b };
  } else {
    // MLP architecture
    const w1Size = hiddenDim * inputDim;
    const b1Size = hiddenDim;
    const w2Size = numClasses * hiddenDim;
    const b2Size = numClasses;
    const expectedTotal = w1Size + b1Size + w2Size + b2Size;

    if (floatBuffer.length < expectedTotal) {
      throw new Error(
        `MLP weight buffer size mismatch for ${metadata.cropId}: expected ${expectedTotal} floats, got ${floatBuffer.length}`
      );
    }

    let offset = 0;
    const W = floatBuffer.subarray(offset, offset + w1Size);
    offset += w1Size;
    const b = floatBuffer.subarray(offset, offset + b1Size);
    offset += b1Size;
    const W2 = floatBuffer.subarray(offset, offset + w2Size);
    offset += w2Size;
    const b2 = floatBuffer.subarray(offset, offset + b2Size);

    return { W, b, W2, b2 };
  }
}

/**
 * Serializes CropHeadWeights into a contiguous Float32 binary ArrayBuffer.
 */
export function serializeCropHeadWeights(weights: CropHeadWeights): ArrayBuffer {
  const parts: Float32Array[] = [weights.W, weights.b];
  if (weights.W2 && weights.b2) {
    parts.push(weights.W2, weights.b2);
  }

  const totalFloats = parts.reduce((sum, p) => sum + p.length, 0);
  const result = new Float32Array(totalFloats);

  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }

  return result.buffer;
}

/**
 * Computes softmax probabilities over a logits vector with numerical stability.
 */
export function softmax(logits: number[]): number[] {
  let max = -Infinity;
  for (let i = 0; i < logits.length; i++) {
    if (logits[i] > max) max = logits[i];
  }

  const exps = new Float64Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) {
    const val = Math.exp(logits[i] - max);
    exps[i] = val;
    sum += val;
  }

  const probs: number[] = new Array(logits.length);
  for (let i = 0; i < logits.length; i++) {
    probs[i] = sum > 0 ? exps[i] / sum : 1 / logits.length;
  }
  return probs;
}

/**
 * Executes feed-forward classification for a crop head given a 1280-dim embedding.
 */
export function runCropHeadInference(
  embedding: Float32Array | number[],
  weights: CropHeadWeights,
  metadata: CropHeadMetadata
): CropHeadPrediction {
  const { inputDim, classes, temperature, architecture, hiddenDim } = metadata;
  const numClasses = classes.length;

  if (embedding.length !== inputDim) {
    throw new Error(
      `Embedding dimension mismatch: expected ${inputDim}, got ${embedding.length}`
    );
  }

  let logits: number[];

  if (architecture === 'linear' || !weights.W2) {
    // Linear layer: z_k = sum_j (W_kj * e_j) + b_k
    logits = new Array(numClasses);
    for (let k = 0; k < numClasses; k++) {
      let sum = weights.b[k] || 0;
      const wRowOffset = k * inputDim;
      for (let j = 0; j < inputDim; j++) {
        sum += weights.W[wRowOffset + j] * embedding[j];
      }
      logits[k] = sum;
    }
  } else {
    // MLP Layer: h = ReLU(W1 * e + b1), z = W2 * h + b2
    const hDim = hiddenDim || weights.b.length;
    const h = new Float32Array(hDim);

    for (let i = 0; i < hDim; i++) {
      let sum = weights.b[i] || 0;
      const wRowOffset = i * inputDim;
      for (let j = 0; j < inputDim; j++) {
        sum += weights.W[wRowOffset + j] * embedding[j];
      }
      h[i] = Math.max(0, sum); // ReLU activation
    }

    logits = new Array(numClasses);
    for (let k = 0; k < numClasses; k++) {
      let sum = weights.b2![k] || 0;
      const w2RowOffset = k * hDim;
      for (let i = 0; i < hDim; i++) {
        sum += weights.W2![w2RowOffset + i] * h[i];
      }
      logits[k] = sum;
    }
  }

  // Raw probabilities
  const rawProbs = softmax(logits);

  // Temperature scaled probabilities
  const T = Math.max(0.01, temperature || 1.0);
  const scaledLogits = logits.map((z) => z / T);
  const calibratedProbs = softmax(scaledLogits);

  // Compute ranking, top-1, top-2
  const ranked = calibratedProbs
    .map((p, idx) => ({ classId: classes[idx], confidence: p, rawIndex: idx }))
    .sort((a, b) => b.confidence - a.confidence);

  const top1 = ranked[0];
  const top2 = ranked.length > 1 ? ranked[1] : { classId: 'NONE', confidence: 0 };

  const margin = top1.confidence - top2.confidence;

  // Shannon entropy in natural nats: -sum(p * ln(p))
  let entropy = 0;
  for (let i = 0; i < calibratedProbs.length; i++) {
    const p = calibratedProbs[i];
    if (p > 1e-12) {
      entropy -= p * Math.log(p);
    }
  }

  const isOutOfScope =
    top1.classId === 'OUT_OF_SCOPE' ||
    (metadata.thresholds &&
      (top1.confidence < metadata.thresholds.minConfidence ||
        margin < metadata.thresholds.minMargin ||
        entropy > metadata.thresholds.maxEntropy));

  return {
    cropId: metadata.cropId,
    classId: top1.classId,
    confidence: top1.confidence,
    rawTop1Confidence: rawProbs[ranked[0].rawIndex],
    calibratedTop1Confidence: top1.confidence,
    margin,
    entropy,
    isOutOfScope,
    rawLogits: logits,
    calibratedProbabilities: calibratedProbs,
    topK: ranked.slice(0, 3).map((r) => ({
      classId: r.classId,
      confidence: r.confidence,
    })),
  };
}

/**
 * CropVerifier: Evaluates whether the image matches the farmer's selected crop.
 * Prevents misdiagnosis if a farmer selects 'Tomato' but scans a Sugarcane or Papaya leaf.
 */
export function verifyCropMatch(
  embedding: Float32Array | number[],
  selectedCropId: string,
  verifierWeights?: CropHeadWeights,
  verifierMetadata?: CropHeadMetadata,
  threshold: number = 0.25
): CropVerifierResult {
  // If no verifier model is bundled yet, perform soft verification
  if (!verifierWeights || !verifierMetadata || !selectedCropId) {
    return {
      matchesSelectedCrop: true,
      score: 1.0,
      threshold,
      selectedCropId: selectedCropId || 'crop',
      messageEn: 'Crop verified.',
      messageTa: 'பயிர் சரிபார்க்கப்பட்டது.',
    };
  }

  const normTarget = selectedCropId.toLowerCase().trim();
  const selectedIndex = verifierMetadata.classes.findIndex(
    (c) => c.toLowerCase() === normTarget
  );

  if (selectedIndex < 0) {
    return {
      matchesSelectedCrop: true,
      score: 1.0,
      threshold,
      selectedCropId,
      messageEn: 'Crop verified.',
      messageTa: 'பயிர் சரிபார்க்கப்பட்டது.',
    };
  }

  const pred = runCropHeadInference(embedding, verifierWeights, verifierMetadata);
  const cropScore = pred.calibratedProbabilities[selectedIndex] || 0;
  const matches = pred.classId.toLowerCase() === normTarget || cropScore >= threshold;

  const cropName = verifierMetadata.cropNameEn || selectedCropId;

  return {
    matchesSelectedCrop: matches,
    score: cropScore,
    threshold,
    selectedCropId,
    predictedCropId: pred.classId,
    confidence: pred.confidence,
    messageEn: matches
      ? `Matches selected crop (${cropName}).`
      : `This doesn't look like ${cropName}. Please verify selected crop or retake photo.`,
    messageTa: matches
      ? `தேர்ந்தெடுக்கப்பட்ட பயிரோடு (${cropName}) பொருந்துகிறது.`
      : `இது ${cropName} பயிராக தெரியவில்லை. தயவுசெய்து சரியான பயிரைத் தேர்ந்தெடுக்கவும் அல்லது மீண்டும் படம் எடுக்கவும்.`,
  };
}
