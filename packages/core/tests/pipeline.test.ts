import { describe, it, expect } from 'vitest';
import { runFullPipeline } from '../src/pipeline/armagriPipeline';
import { VisionEngine, LlmEngine, ImageBuffer } from '../src/engines';

describe('Full Pipeline Orchestrator', () => {
  const dummyBuffer: ImageBuffer = {
    width: 100,
    height: 100,
    data: new Uint8ClampedArray(100 * 100 * 4),
  };
  // Initialize with green leaf and checker pattern for non-blurry
  for (let y = 0; y < 100; y++) {
    for (let x = 0; x < 100; x++) {
      const idx = (y * 100 + x) * 4;
      const isEven = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0;
      dummyBuffer.data[idx] = isEven ? 40 : 160;
      dummyBuffer.data[idx + 1] = isEven ? 160 : 200;
      dummyBuffer.data[idx + 2] = 40;
      dummyBuffer.data[idx + 3] = 255;
    }
  }

  const mockVision: VisionEngine = {
    init: async () => {},
    isReady: () => true,
    classify: async () => ({
      classId: 'RICE_BLAST',
      label: 'Rice Blast',
      crop: 'Rice',
      disease: 'Blast',
      confidence: 0.91,
      rawTop1Confidence: 0.94,
      calibratedTop1Confidence: 0.91,
      margin: 0.35,
      entropy: 0.3,
      isOutOfScope: false,
      topK: [
        { classId: 'RICE_BLAST', label: 'Rice Blast', crop: 'Rice', disease: 'Blast', confidence: 0.91 },
        { classId: 'RICE_BROWN_SPOT', label: 'Rice Brown Spot', crop: 'Rice', disease: 'Brown Spot', confidence: 0.05 },
      ],
    }),
  };

  const mockLlm: LlmEngine = {
    init: async () => {},
    isReady: () => true,
    getModelName: () => 'mock-llama-3.2-1b',
    generate: async () =>
      JSON.stringify({
        summary: 'Mild Rice Blast detected. Remove spotted leaves and spray biological Pseudomonas.',
        action_ids: ['CULTURAL_ROGUE_DESTROY', 'BIO_PSEUDOMONAS_SPRAY'],
        urgency: 'low',
      }),
  };

  it('runs complete pipeline from image to diagnosis, severity, gate, and advisory', async () => {
    const result = await runFullPipeline(dummyBuffer, { vision: mockVision, llm: mockLlm });

    expect(result.id).toBeDefined();
    expect(result.quality.passed).toBe(true);
    expect(result.vision?.classId).toBe('RICE_BLAST');
    expect(result.severity?.band).toBeDefined();
    expect(result.gate.decision).toBe('DIAGNOSED');
    expect(result.advisory?.summary).toContain('Rice Blast');
    expect(result.advisory?.actionIds).toContain('CULTURAL_ROGUE_DESTROY');
    expect(result.retrievedFacts?.crop).toBe('Rice');
    expect(result.timingsMs.totalMs).toBeGreaterThan(0);
  });
});

