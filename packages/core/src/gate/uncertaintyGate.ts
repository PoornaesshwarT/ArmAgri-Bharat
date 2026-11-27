import { GateReport, QualityReport, VisionPrediction, SeverityReport } from '../types';

export interface GateConfig {
  minCalibratedConfidence: number; // 0.75 (tuned on validation split)
  minMargin: number;               // 0.10 (tuned on validation split)
  maxEntropy: number;              // 1.00 (tuned on validation split)
  minLeafRatio: number;            // 0.12
}

export const DEFAULT_GATE_CONFIG: GateConfig = {
  minCalibratedConfidence: 0.75,
  minMargin: 0.10,
  maxEntropy: 1.00,
  minLeafRatio: 0.12,
};

/**
 * Computes Shannon entropy over probability distribution:
 * H(p) = - \sum p_i * ln(p_i)
 */
export function computeEntropy(probabilities: number[]): number {
  let entropy = 0;
  for (const p of probabilities) {
    if (p > 1e-7) {
      entropy -= p * Math.log(p);
    }
  }
  return entropy;
}

/**
 * Evaluates the uncertainty gate based on quality, vision confidence, entropy, and leaf ratio.
 */
export function evaluateGate(
  quality: QualityReport,
  vision: VisionPrediction,
  severity?: SeverityReport,
  config: GateConfig = DEFAULT_GATE_CONFIG
): GateReport {
  const reasons: string[] = [];
  const reasonsTa: string[] = [];

  // Check 1: Image quality failure
  if (!quality.passed) {
    reasons.push(quality.messageEn);
    reasonsTa.push(quality.messageTa);
  }

  // Check 2: Leaf coverage too small
  if (quality.leafRatio < config.minLeafRatio) {
    reasons.push(
      `Leaf coverage too small (${Math.round(quality.leafRatio * 100)}% < ${Math.round(
        config.minLeafRatio * 100
      )}%).`
    );
    reasonsTa.push('இலை பரப்பளவு மிகக் குறைவாக உள்ளது. இலையை முழுமையாக படம்பிடிக்கவும்.');
  }

  // Check 3: OUT_OF_SCOPE class predicted
  if (vision.isOutOfScope || vision.classId === 'OUT_OF_SCOPE') {
    reasons.push('Image does not appear to be a recognized crop leaf (Out of Scope).');
    reasonsTa.push('இந்தப் படம் அங்கீகரிக்கப்பட்ட பயிர் இலையாக தெரியவில்லை.');
  }

  // Check 4: Calibrated confidence threshold
  if (vision.calibratedTop1Confidence < config.minCalibratedConfidence) {
    reasons.push(
      `Confidence is low (${Math.round(vision.calibratedTop1Confidence * 100)}% < ${Math.round(
        config.minCalibratedConfidence * 100
      )}%).`
    );
    reasonsTa.push(
      `கணிப்பு நம்பிக்கை குறைவாக உள்ளது (${Math.round(
        vision.calibratedTop1Confidence * 100
      )}%).`
    );
  }

  // Check 5: Top-1 vs Top-2 margin
  if (vision.margin < config.minMargin) {
    reasons.push(
      `Prediction margin between top classes is too narrow (${Math.round(
        vision.margin * 100
      )}% < ${Math.round(config.minMargin * 100)}%).`
    );
    reasonsTa.push('இரண்டு நோய்களுக்கு இடையிலான வேறுபாடு தெளிவாக இல்லை.');
  }

  // Check 6: Shannon Entropy
  if (vision.entropy > config.maxEntropy) {
    reasons.push(
      `Prediction distribution entropy is high (${vision.entropy.toFixed(2)} > ${config.maxEntropy.toFixed(2)}).`
    );
    reasonsTa.push('மாதிரியின் தெளிவின்மை அதிகமாக உள்ளது.');
  }

  const passed = reasons.length === 0;

  if (passed) {
    return {
      decision: 'DIAGNOSED',
      passed: true,
      reasons: [],
      reasonsTa: [],
    };
  }

  // If quality is the only failure and it's blurry/dark, can suggest retake
  if (!quality.passed && quality.isBlurry && reasons.length === 1) {
    return {
      decision: 'RETAKE_IMAGE',
      passed: false,
      reasons,
      reasonsTa,
    };
  }

  // Otherwise, route to extension worker with top-2 unconfirmed possibilities
  const topPossibilities = (vision.topK || [])
    .filter((k) => k.classId !== 'OUT_OF_SCOPE')
    .slice(0, 2)
    .map((k) => ({
      label: k.label,
      crop: k.crop,
      disease: k.disease,
      confidence: Math.round(k.confidence * 100) / 100,
    }));

  return {
    decision: 'REFER_EXTENSION_WORKER',
    passed: false,
    reasons,
    reasonsTa,
    topPossibilities,
  };
}

