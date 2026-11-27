import { describe, it, expect } from 'vitest';
import {
  getAllModelClasses,
  getModelClassMetadata,
  getPreprocessingConfig,
  validateClassMapParity,
  MODEL_CLASSES,
} from '../src/vision/classMap';
import { getAllDiseases } from '../src/kb/retriever';

describe('Model Class Map and Parity', () => {
  it('should load all 9 model classes matching deployment taxonomy', () => {
    const classes = getAllModelClasses();
    expect(classes.length).toBe(9);
    expect(MODEL_CLASSES).toEqual([
      'RICE_BLAST',
      'RICE_BROWN_SPOT',
      'TOMATO_EARLY_BLIGHT',
      'TOMATO_LATE_BLIGHT',
      'TOMATO_LEAF_CURL',
      'POTATO_EARLY_BLIGHT',
      'POTATO_LATE_BLIGHT',
      'HEALTHY_LEAF',
      'OUT_OF_SCOPE',
    ]);
  });

  it('should have exact bidirectional parity between model classes and Knowledge Base diseases', () => {
    const parity = validateClassMapParity();
    if (!parity.valid) {
      console.error('Parity Mismatches:', parity.mismatches);
    }
    expect(parity.missingInKb).toHaveLength(0);
    expect(parity.missingInModel).toHaveLength(0);
    expect(parity.mismatches).toHaveLength(0);
    expect(parity.valid).toBe(true);
  });

  it('should correctly map OUT_OF_SCOPE class to unknown crop and out-of-scope flag', () => {
    const meta = getModelClassMetadata('OUT_OF_SCOPE');
    expect(meta.isOutOfScope).toBe(true);
    expect(meta.crop).toBe('Unknown');
    expect(meta.kbDiseaseId).toBe('OUT_OF_SCOPE');
  });

  it('should correctly map each plant disease to its crop and KB entry', () => {
    const riceBlast = getModelClassMetadata('RICE_BLAST');
    expect(riceBlast.crop).toBe('Rice');
    expect(riceBlast.isOutOfScope).toBe(false);

    const tomatoCurl = getModelClassMetadata('TOMATO_LEAF_CURL');
    expect(tomatoCurl.crop).toBe('Tomato');
    expect(tomatoCurl.isOutOfScope).toBe(false);

    const potatoLate = getModelClassMetadata('POTATO_LATE_BLIGHT');
    expect(potatoLate.crop).toBe('Potato');
    expect(potatoLate.isOutOfScope).toBe(false);
  });

  it('should load preprocessing configuration accurately from preprocessing.json', () => {
    const config = getPreprocessingConfig();
    expect(config.image_size).toBe(224);
    expect(config.input_layout).toBe('NCHW');
    expect(config.normalization.mean).toEqual([0.485, 0.456, 0.406]);
    expect(config.normalization.std).toEqual([0.229, 0.224, 0.225]);
    expect(config.output).toBe('raw_logits');
    expect(config.softmax_required).toBe(true);
  });
});
