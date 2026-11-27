import { describe, it, expect, vi } from 'vitest';
import { runFullPipeline } from '../src/pipeline/armagriPipeline';
import { VisionEngine, LlmEngine, ImageBuffer, PipelineOptions } from '../src/types';

describe('P0 Scan Regression & Integrity Tests', () => {
  // Helper to make mock image buffers with distinct pixel patterns
  const makeImage = (seedVal: number): ImageBuffer => {
    const data = new Uint8ClampedArray(100 * 100 * 4);
    for (let y = 0; y < 100; y++) {
      for (let x = 0; x < 100; x++) {
        const idx = (y * 100 + x) * 4;
        const isPattern = ((x + y + seedVal) % 4) === 0;
        data[idx] = isPattern ? 50 : seedVal; // R
        data[idx + 1] = isPattern ? 180 : 150; // G (green leaf)
        data[idx + 2] = isPattern ? 60 : 40;  // B
        data[idx + 3] = 255;
      }
    }
    return { width: 100, height: 100, data };
  };

  const imageA = makeImage(45);
  const imageB = makeImage(110);

  const mockLlm: LlmEngine = {
    init: async () => {},
    isReady: () => true,
    getModelName: () => 'mock-llama',
    generate: async () =>
      JSON.stringify({
        summary: 'Safe agronomic advisory.',
        action_ids: ['CULTURAL_ROGUE_DESTROY'],
        urgency: 'low',
      }),
  };

  it('proves two different images produce distinct classification results (not a hardcoded stub)', async () => {
    const classifyMock = vi.fn().mockImplementation(async (buf: ImageBuffer) => {
      // Deterministically use the buffer data to compute unique confidence & logits
      const sum = buf.data[0] + buf.data[1];
      const isA = sum < 200;
      return {
        classId: isA ? 'RICE_BLAST' : 'TOMATO_EARLY_BLIGHT',
        label: isA ? 'Rice Blast' : 'Tomato Early Blight',
        crop: isA ? 'Rice' : 'Tomato',
        disease: isA ? 'Blast' : 'Early Blight',
        confidence: isA ? 0.92 : 0.88,
        calibratedTop1Confidence: isA ? 0.92 : 0.88,
        rawTop1Confidence: 0.95,
        margin: 0.3,
        entropy: 0.2,
        isOutOfScope: false,
        rawLogits: isA ? [4.2, 1.1, -0.5] : [0.8, 3.9, 0.2],
        topK: [
          {
            classId: isA ? 'RICE_BLAST' : 'TOMATO_EARLY_BLIGHT',
            label: isA ? 'Rice Blast' : 'Tomato Early Blight',
            crop: isA ? 'Rice' : 'Tomato',
            disease: isA ? 'Blast' : 'Early Blight',
            confidence: isA ? 0.92 : 0.88,
          },
        ],
      };
    });

    const visionMock: VisionEngine = {
      init: async () => {},
      isReady: () => true,
      classify: classifyMock,
    };

    const resA = await runFullPipeline(imageA, { vision: visionMock, llm: mockLlm });
    const resB = await runFullPipeline(imageB, { vision: visionMock, llm: mockLlm });

    expect(resA.vision?.classId).toBe('RICE_BLAST');
    expect(resB.vision?.classId).toBe('TOMATO_EARLY_BLIGHT');
    expect(resA.vision?.rawLogits).not.toEqual(resB.vision?.rawLogits);
    expect(classifyMock).toHaveBeenCalledTimes(2);
  });

  it('supported crop with good quality reaches the model and returns DIAGNOSED', async () => {
    const visionMock: VisionEngine = {
      init: async () => {},
      isReady: () => true,
      classify: async () => ({
        classId: 'RICE_BLAST',
        label: 'Rice Blast',
        crop: 'Rice',
        disease: 'Blast',
        confidence: 0.95,
        calibratedTop1Confidence: 0.95,
        rawTop1Confidence: 0.97,
        margin: 0.45,
        entropy: 0.15,
        isOutOfScope: false,
        topK: [
          { classId: 'RICE_BLAST', label: 'Rice Blast', crop: 'Rice', disease: 'Blast', confidence: 0.95 },
        ],
      }),
    };

    const options: PipelineOptions = {
      selectedCropId: 'rice',
      selectedCropName: 'Rice',
      cropTier: 'VERIFIED',
    };

    const result = await runFullPipeline(imageA, { vision: visionMock, llm: mockLlm }, undefined, undefined, options);

    expect(result.gate.passed).toBe(true);
    expect(result.gate.decision).toBe('DIAGNOSED');
    expect(result.vision?.classId).toBe('RICE_BLAST');
    expect(result.advisory?.summary).toBeDefined();
  });

  it('an image of an ADVISORY crop NEVER runs the vision model and returns advisory notice', async () => {
    const classifyMock = vi.fn();
    const visionMock: VisionEngine = {
      init: async () => {},
      isReady: () => true,
      classify: classifyMock,
    };

    const options: PipelineOptions = {
      selectedCropId: 'wheat',
      selectedCropName: 'Wheat',
      cropTier: 'ADVISORY',
    };

    const result = await runFullPipeline(imageA, { vision: visionMock, llm: mockLlm }, undefined, undefined, options);

    // Assert that the vision classifier was NEVER invoked
    expect(classifyMock).not.toHaveBeenCalled();
    // Assert that the result clearly states ADVISORY
    expect(result.cropTier).toBe('ADVISORY');
    expect(result.gate.passed).toBe(false);
    expect(result.gate.decision).toBe('REFER_EXTENSION_WORKER');
    expect(result.gate.reasons[0]).toContain("AI diagnosis isn't available for Wheat yet");
    expect(result.gate.reasons[0]).toContain('Your photo was not analysed');
  });

  it('engine error during inference does not become unconfirmed diagnosis (it throws/fails cleanly)', async () => {
    const visionErrorMock: VisionEngine = {
      init: async () => {},
      isReady: () => true,
      classify: async () => {
        throw new Error('WASM SIMD Session crashed: Out of memory');
      },
    };

    const options: PipelineOptions = {
      selectedCropId: 'rice',
      selectedCropName: 'Rice',
      cropTier: 'VERIFIED',
    };

    // Must cleanly throw, NOT silently disguise as "unconfirmed diagnosis"
    await expect(
      runFullPipeline(imageA, { vision: visionErrorMock, llm: mockLlm }, undefined, undefined, options)
    ).rejects.toThrow('WASM SIMD Session crashed: Out of memory');
  });
});
