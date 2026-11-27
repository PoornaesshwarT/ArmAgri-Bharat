export type SeverityBand = 'MILD' | 'MODERATE' | 'SEVERE';

export type GateDecision = 'DIAGNOSED' | 'REFER_EXTENSION_WORKER' | 'RETAKE_IMAGE';

export type ActionCategory = 'cultural' | 'biological' | 'chemical';

export interface ActionItem {
  id: string;
  category: ActionCategory;
  titleEn: string;
  titleTa: string;
  descriptionEn: string;
  descriptionTa: string;
  safetyNotesEn?: string;
  safetyNotesTa?: string;
  phiDays?: number; // Pre-Harvest Interval in days
  source: string;   // e.g. "TNAU Agritech Portal", "ICAR", "FAO"
  reviewed?: boolean;
}

export interface DiseaseInfo {
  id: string;
  crop: string;
  cropTa: string;
  nameEn: string;
  nameTa: string;
  descriptionEn: string;
  descriptionTa: string;
  symptomsEn: string[];
  symptomsTa: string[];
  severityBands: Record<SeverityBand, string[]>; // Band to action IDs
  summaryTemplatesEn: Record<SeverityBand, string>;
  summaryTemplatesTa: Record<SeverityBand, string>;
  sources: string[];
  reviewed?: boolean;
}

export interface RetrievedFact {
  crop: string;
  cropTa: string;
  diseaseId: string;
  diseaseNameEn: string;
  diseaseNameTa: string;
  severityBand: SeverityBand;
  descriptionEn: string;
  descriptionTa: string;
  symptomsEn: string[];
  symptomsTa: string[];
  actions: ActionItem[];
  summaryTemplateEn: string;
  summaryTemplateTa: string;
  sources: string[];
  allowedChemicals: string[];
}

export interface QualityReport {
  passed: boolean;
  blurVariance: number;
  isBlurry: boolean;
  exposureMean: number;
  isExposureBad: boolean;
  leafRatio: number;
  isLeafRatioLow: boolean;
  messageEn: string;
  messageTa: string;
}

export interface VisionPrediction {
  classId: string;
  label: string;
  crop: string;
  disease: string;
  confidence: number;
  rawTop1Confidence: number;
  calibratedTop1Confidence: number;
  margin: number;
  entropy: number;
  isOutOfScope: boolean;
  modelVersion?: string;
  rawLogits?: number[];
  embedding?: number[];
  topK: Array<{
    classId: string;
    label: string;
    crop: string;
    disease: string;
    confidence: number;
  }>;
}

export interface SeverityReport {
  leafPixels: number;
  lesionPixels: number;
  severityPercent: number;
  band: SeverityBand;
  isPestDamage?: boolean;
  overlayData?: {
    width: number;
    height: number;
    data: Uint8ClampedArray;
  };
}

export interface GateReport {
  decision: GateDecision;
  passed: boolean;
  reasons: string[];
  reasonsTa: string[];
  cropTier?: 'VERIFIED' | 'BETA' | 'ADVISORY';
  topPossibilities?: Array<{
    classId?: string;
    label: string;
    crop: string;
    disease: string;
    confidence: number;
  }>;
}

export interface AdvisoryResult {
  summary: string;
  actionIds: string[];
  urgency: 'low' | 'medium' | 'high';
  isFallback: boolean;
  validationPassed: boolean;
  validationErrors?: string[];
}

export interface FullScanResult {
  id: string;
  timestamp: number;
  quality: QualityReport;
  vision?: VisionPrediction;
  severity?: SeverityReport;
  gate: GateReport;
  advisory?: AdvisoryResult;
  retrievedFacts?: RetrievedFact;
  imageHash?: string;
  selectedCropId?: string;
  selectedCropName?: string;
  cropTier?: 'VERIFIED' | 'BETA' | 'ADVISORY';
  engineUsed?: string;
  timingsMs: {
    qualityMs: number;
    visionMs: number;
    severityMs: number;
    gateMs: number;
    retrievalMs: number;
    advisoryMs: number;
    totalMs: number;
  };
}

export interface HistoryScanRecord {
  id: string;
  timestamp: number;
  crop: string;
  prediction: string;
  confidence: number;
  severityPercent: number;
  severityBand: SeverityBand;
  gateDecision: GateDecision;
  adviceIds: string[];
  language: 'en' | 'ta';
  thumbnailDataUrl?: string;
  modelVersion?: string;
  metrics?: {
    totalLatencyMs: number;
    peakMemoryMb?: number;
  };
}

export * from './product';

