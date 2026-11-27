import classesData from './config/classes.json';
import preprocessingData from './config/preprocessing.json';
import { getAllDiseases } from '../kb/retriever';

export interface PreprocessingConfig {
  image_size: number;
  color_mode: string;
  input_layout: string;
  input_dtype: string;
  normalization: {
    mean: number[];
    std: number[];
  };
  output: string;
  softmax_required: boolean;
}

export interface ModelClassMetadata {
  classId: string;
  index: number;
  label: string;
  crop: string;
  disease: string;
  kbDiseaseId: string;
  isOutOfScope: boolean;
}

export const VISION_CONFIG = {
  USE_V2_MODEL: true,
  V1_MODEL_PATH: '/models/armagri_vision_int8.onnx',
  V2_MODEL_PATH: '/models/armagri_vision_v2.onnx',
  V2_INT8_MODEL_PATH: '/models/armagri_vision_v2_int8.onnx',
  MODEL_VERSION: 'v2 (MobileNetV3-Large, trained)',
  FALLBACK_VERSION: 'v1 (MobileNetV3-Large, int8 baseline)',
  OPTIMAL_TEMPERATURE: 1.8226,
};

export const PREPROCESSING_CONFIG: PreprocessingConfig = preprocessingData as PreprocessingConfig;

export const MODEL_CLASSES: string[] = classesData as string[];

/**
 * Derives rich metadata for each model class dynamically from KB diseases and classes.json.
 */
function buildClassMetadataList(): ModelClassMetadata[] {
  const diseases = getAllDiseases();
  const diseaseMap = new Map(diseases.map((d) => [d.id, d]));

  return MODEL_CLASSES.map((classId, index) => {
    const disease = diseaseMap.get(classId);
    if (!disease) {
      if (classId === 'OUT_OF_SCOPE') {
        return {
          classId: 'OUT_OF_SCOPE',
          index,
          label: 'Out of Scope / Non-Plant Object',
          crop: 'Unknown',
          disease: 'None',
          kbDiseaseId: 'OUT_OF_SCOPE',
          isOutOfScope: true,
        };
      }
      throw new Error(`Model class ${classId} has no corresponding Knowledge Base disease entry!`);
    }

    return {
      classId,
      index,
      label: disease.nameEn,
      crop: disease.crop,
      disease: disease.nameEn.split('(')[0].trim(),
      kbDiseaseId: disease.id,
      isOutOfScope: classId === 'OUT_OF_SCOPE',
    };
  });
}

const CLASS_METADATA_LIST = buildClassMetadataList();
const CLASS_METADATA_MAP = new Map<string, ModelClassMetadata>(
  CLASS_METADATA_LIST.map((meta) => [meta.classId, meta])
);

export function getAllModelClasses(): ModelClassMetadata[] {
  return [...CLASS_METADATA_LIST];
}

export function getModelClassMetadata(classId: string): ModelClassMetadata {
  const meta = CLASS_METADATA_MAP.get(classId);
  if (!meta) {
    throw new Error(`Unknown model class ID: ${classId}`);
  }
  return meta;
}

export function getPreprocessingConfig(): PreprocessingConfig {
  return PREPROCESSING_CONFIG;
}

export const BACKBONE_CLASSES: string[] = [
  'RICE_BLAST',
  'RICE_BROWN_SPOT',
  'TOMATO_EARLY_BLIGHT',
  'TOMATO_LATE_BLIGHT',
  'TOMATO_LEAF_CURL',
  'POTATO_EARLY_BLIGHT',
  'POTATO_LATE_BLIGHT',
  'HEALTHY_LEAF',
  'OUT_OF_SCOPE',
];

/**
 * Validates bidirectional parity between backbone model classes and Knowledge Base disease list.
 * Fails if any model class has no KB entry or any backbone disease has no model class.
 */
export function validateClassMapParity(): {
  valid: boolean;
  missingInKb: string[];
  missingInModel: string[];
  mismatches: string[];
} {
  const kbDiseases = getAllDiseases();
  const kbIds = new Set(kbDiseases.map((d) => d.id));
  const modelIds = new Set(MODEL_CLASSES);

  const missingInKb: string[] = [];
  const missingInModel: string[] = [];
  const mismatches: string[] = [];

  for (const mId of MODEL_CLASSES) {
    if (!kbIds.has(mId)) {
      missingInKb.push(mId);
      mismatches.push(`Model class '${mId}' is missing from Knowledge Base`);
    }
  }

  for (const bId of BACKBONE_CLASSES) {
    if (!modelIds.has(bId)) {
      missingInModel.push(bId);
      mismatches.push(`Backbone disease '${bId}' is missing from Model classes`);
    }
  }

  return {
    valid: mismatches.length === 0,
    missingInKb,
    missingInModel,
    mismatches,
  };
}
