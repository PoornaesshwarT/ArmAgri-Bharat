import {
  FullScanResult,
  HistoryScanRecord,
  QualityReport,
  VisionPrediction,
  SeverityReport,
  GateReport,
  RetrievedFact,
  AdvisoryResult,
} from '../types';
import { VisionEngine, LlmEngine, HistoryStore, ImageBuffer } from '../engines';
import { checkImageQuality } from '../quality/qualityCheck';
import { estimateSeverity } from '../severity/severityEstimator';
import { evaluateGate } from '../gate/uncertaintyGate';
import { retrieveKnowledge, getDiseasesForCrop } from '../kb/retriever';
import { runAdvisoryPipeline } from '../validator/advisoryValidator';
import { VISION_CONFIG } from '../vision/classMap';
import {
  CropHeadMetadata,
  CropHeadWeights,
  runCropHeadInference,
  verifyCropMatch,
} from '../vision/cropHeadEngine';

export interface PipelineEngines {
  vision: VisionEngine;
  llm: LlmEngine;
  history?: HistoryStore;
}

export interface PipelineOptions {
  selectedCropId?: string;
  selectedCropName?: string;
  selectedCropNameTa?: string;
  cropTier?: 'VERIFIED' | 'BETA' | 'ADVISORY';
  cropVerifierHead?: { weights: CropHeadWeights; metadata: CropHeadMetadata };
  cropHead?: { weights: CropHeadWeights; metadata: CropHeadMetadata };
  imageHash?: string;
  engineUsed?: string;
}

/**
 * Runs the full ArmAgri diagnostic pipeline end-to-end.
 */
export async function runFullPipeline(
  image: ImageBuffer,
  engines: PipelineEngines,
  onProgress?: (stage: string, percent: number) => void,
  onLlmToken?: (token: string) => void,
  options?: PipelineOptions
): Promise<FullScanResult> {
  const scanId = `scan_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const startTime = performance.now();

  const selectedCropName = options?.selectedCropName || options?.selectedCropId || 'Crop';
  const selectedCropNameTa = options?.selectedCropNameTa || 'பயிர்';

  // If crop is in ADVISORY tier, automated edge-AI diagnosis is not available yet
  if (options?.cropTier === 'ADVISORY' || (options?.cropTier as any) === 'SOON') {
    onProgress?.('Accessing certified agronomic advisory...', 10);
    const cropDiseases = getDiseasesForCrop(options?.selectedCropId || selectedCropName);
    const gate: GateReport = {
      decision: 'REFER_EXTENSION_WORKER',
      passed: false,
      cropTier: 'ADVISORY',
      reasons: [
        `AI diagnosis isn't available for ${selectedCropName} yet. Your photo was not analysed.`,
      ],
      reasonsTa: [
        `${selectedCropNameTa} பயிருக்கு நேரடி AI நோயறிதல் மாதிரி இன்னும் கிடைக்கவில்லை. உங்கள் புகைப்படம் பகுப்பாய்வு செய்யப்படவில்லை.`,
      ],
      topPossibilities: cropDiseases.slice(0, 5).map((d) => ({
        classId: d.id,
        label: d.nameEn,
        crop: d.crop,
        disease: d.nameEn,
        confidence: 0,
      })),
    };
    const emptyQuality: QualityReport = checkImageQuality(image);
    return {
      id: scanId,
      timestamp: Date.now(),
      quality: emptyQuality,
      gate,
      cropTier: 'ADVISORY',
      selectedCropId: options?.selectedCropId,
      selectedCropName,
      imageHash: options?.imageHash,
      engineUsed: options?.engineUsed || 'None (Advisory Mode)',
      timingsMs: {
        qualityMs: 0,
        visionMs: 0,
        severityMs: 0,
        gateMs: 0,
        retrievalMs: 0,
        advisoryMs: 0,
        totalMs: Math.round(performance.now() - startTime),
      },
    };
  }

  // 1. Stage: Image Quality Check
  onProgress?.('Checking image quality (sharpness, exposure, leaf coverage)...', 10);
  const t0 = performance.now();
  const quality: QualityReport = checkImageQuality(image);
  const qualityMs = performance.now() - t0;

  let vision: VisionPrediction | undefined;
  let severity: SeverityReport | undefined;
  let gate: GateReport;
  let retrievedFacts: RetrievedFact | undefined;
  let advisory: AdvisoryResult | undefined;

  let visionMs = 0;
  let severityMs = 0;
  let gateMs = 0;
  let retrievalMs = 0;
  let advisoryMs = 0;

  // 2. Stage: Vision Model Inference (Backbone)
  onProgress?.('Running edge vision model...', 30);
  const tVision = performance.now();
  // Vision model inference must throw on engine/decode failure so errors are never disguised as unconfirmed leaf results
  vision = await engines.vision.classify(image);
  visionMs = performance.now() - tVision;

  // 2b. CropVerifier Check: Verify leaf matches selected crop
  let cropMismatch = false;
  let mismatchMessageEn = '';
  let mismatchMessageTa = '';

  if (options?.cropVerifierHead && options.selectedCropId) {
    onProgress?.('Verifying crop match...', 40);
    const emb = (vision as any).embedding;
    if (emb && emb.length === 1280) {
      const verifierRes = verifyCropMatch(
        emb,
        options.selectedCropId,
        options.cropVerifierHead.weights,
        options.cropVerifierHead.metadata
      );
      if (!verifierRes.matchesSelectedCrop) {
        cropMismatch = true;
        mismatchMessageEn = verifierRes.messageEn;
        mismatchMessageTa = verifierRes.messageTa;
      }
    }
  }

  // 3. Stage: Severity Estimator
  onProgress?.('Estimating lesion severity and segmenting damage...', 50);
  const tSeverity = performance.now();
  const isPest = vision.disease.toLowerCase().includes('armyworm') || vision.disease.toLowerCase().includes('pest');
  severity = estimateSeverity(image, undefined, isPest);
  severityMs = performance.now() - tSeverity;

  // 4. Stage: Uncertainty Gate
  onProgress?.('Evaluating diagnostic uncertainty gate...', 65);
  const tGate = performance.now();
  gate = evaluateGate(quality, vision, severity);

  // If CropVerifier detected mismatch, override gate decision to reject
  if (cropMismatch) {
    gate = {
      decision: 'REFER_EXTENSION_WORKER',
      passed: false,
      reasons: [mismatchMessageEn],
      reasonsTa: [mismatchMessageTa],
      topPossibilities: gate.topPossibilities,
    };
  }
  gateMs = performance.now() - tGate;

  // 5. Stage: KB Retrieval & Advisory Pipeline
  if (gate.passed && gate.decision === 'DIAGNOSED') {
    onProgress?.('Retrieving verified agricultural facts...', 75);
    const tRet = performance.now();
    const facts = retrieveKnowledge(vision.classId, severity.band);
    retrievalMs = performance.now() - tRet;

    if (facts) {
      retrievedFacts = facts;
      onProgress?.('Generating farmer advisory with safety validation...', 85);
      const tAdv = performance.now();
      advisory = await runAdvisoryPipeline(engines.llm, facts, onLlmToken);
      advisoryMs = performance.now() - tAdv;
    }
  }

  const totalMs = performance.now() - startTime;
  onProgress?.('Completed diagnosis.', 100);

  const fullResult: FullScanResult = {
    id: scanId,
    timestamp: Date.now(),
    quality,
    vision,
    severity,
    gate,
    advisory,
    retrievedFacts,
    imageHash: options?.imageHash,
    selectedCropId: options?.selectedCropId,
    selectedCropName,
    cropTier: options?.cropTier || 'VERIFIED',
    engineUsed: options?.engineUsed || 'ONNX Runtime Web (WASM SIMD)',
    timingsMs: {
      qualityMs: Math.round(qualityMs),
      visionMs: Math.round(visionMs),
      severityMs: Math.round(severityMs),
      gateMs: Math.round(gateMs),
      retrievalMs: Math.round(retrievalMs),
      advisoryMs: Math.round(advisoryMs),
      totalMs: Math.round(totalMs),
    },
  };

  // 6. Stage: Local History Log
  // Fix "General" crop bug: if crop is 'General' or 'Unknown' and farmer selected a specific crop, save selected crop name
  const effectiveCrop =
    vision?.crop && vision.crop !== 'General' && vision.crop !== 'Unknown'
      ? vision.crop
      : options?.selectedCropName || 'Rice';

  if (engines.history) {
    try {
      const record: HistoryScanRecord = {
        id: scanId,
        timestamp: fullResult.timestamp,
        crop: effectiveCrop,
        prediction: vision?.label || 'Unknown',
        confidence: vision?.calibratedTop1Confidence || 0,
        severityPercent: severity?.severityPercent || 0,
        severityBand: severity?.band || 'MILD',
        gateDecision: gate.decision,
        adviceIds: advisory?.actionIds || [],
        language: 'en',
        modelVersion: vision?.modelVersion || VISION_CONFIG.MODEL_VERSION,
        metrics: {
          totalLatencyMs: Math.round(totalMs),
        },
      };
      await engines.history.saveScan(record);
    } catch (e) {
      console.warn('Failed to save scan to local history:', e);
    }
  }

  return fullResult;
}
