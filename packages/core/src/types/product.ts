export type HardwareTier = 'Lite' | 'Standard' | 'Plus';

export interface CapabilityProfile {
  cores: number;
  memoryGb: number;
  hasWebGpu: boolean;
  hasWasmSimd: boolean;
  hasSharedMemory: boolean;
  batteryLevel?: number;
  isCharging?: boolean;
  tier: HardwareTier;
  recommendedThreads: number;
  batterySaverRecommended: boolean;
}

export interface FarmPlot {
  id: string;
  cropId: string;
  cropName: string;
  cropNameTa: string;
  areaAcres: number;
  sowingDate: string; // YYYY-MM-DD
  irrigationType: 'drip' | 'canal' | 'borewell' | 'rainfed';
  soilType: 'red_loam' | 'black_clay' | 'sandy_loam' | 'alluvial' | 'clay_loam';
}

export interface UserProfile {
  deviceId: string;
  name?: string;
  phone?: string;
  village?: string;
  language: 'en' | 'ta';
  state: string;
  district: string;
  farmSizeAcres?: number;
  avatarInitial?: string;
  selectedCrops: string[];
  plots: FarmPlot[];
  batterySaver: boolean;
  dataSharingConsent: boolean;
  aiHelperOptIn: boolean;
  llamaModelSize: '1B' | '3B';
  onboarded: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface GovScheme {
  id: string;
  nameEn: string;
  nameTa: string;
  taglineEn: string;
  taglineTa: string;
  descriptionEn: string;
  descriptionTa: string;
  benefitsEn: string;
  benefitsTa: string;
  eligibilityEn: string[];
  eligibilityTa: string[];
  howToApplyEn: string;
  howToApplyTa: string;
  helpline: string;
  officialUrl: string;
  category: 'financial' | 'insurance' | 'inputs' | 'credit' | 'state';
  lastUpdated: string;
  sourceUrl: string;
  accessedDate: string;
}

export interface DistrictKvkInfo {
  district: string;
  districtTa: string;
  kvkName: string;
  kvkNameTa: string;
  institution: string;
  address: string;
  phone: string;
  email: string;
  sourceUrl: string;
  accessedDate: string;
}

export interface AskExpertCase {
  id: string;
  deviceId: string;
  timestamp: number;
  crop: string;
  cropTa: string;
  district: string;
  farmerNotes?: string;
  photoDataUrl?: string;
  top1Class?: string;
  top2Class?: string;
  confidence?: number;
  status: 'pending' | 'delivered' | 'replied';
  reply?: {
    officerName: string;
    replyText: string;
    finalLabel?: string;
    timestamp: number;
  };
}

export interface OutboxItem {
  id: string;
  type: 'crop_request' | 'ask_expert_case';
  payload: any;
  createdAt: number;
  status: 'queued' | 'sending' | 'delivered' | 'failed';
  retries: number;
  lastError?: string;
}

export interface ContentPackManifest {
  version: string;
  timestamp: number;
  crops: string[];
  schemesVersion: string;
  packHash: string; // SHA-256 digest
  signature: string; // Ed25519 signature hex
  source: string;
}

export interface CropProblem {
  id: string;
  crop: string;
  cropTa: string;
  nameEn: string;
  nameTa: string;
  category: 'fungal' | 'bacterial' | 'viral' | 'pest' | 'healthy';
  symptomsEn: string[];
  symptomsTa: string[];
  preventionEn: string[];
  preventionTa: string[];
  treatmentsEn: string[];
  treatmentsTa: string[];
  severityGuidelines: string;
  severityGuidelinesTa: string;
  source: string;
}
