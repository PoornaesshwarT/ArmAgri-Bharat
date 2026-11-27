import * as ort from 'onnxruntime-web';
import {
  VisionEngine,
  ImageBuffer,
  VisionPrediction,
  getAllModelClasses,
  getPreprocessingConfig,
  VISION_CONFIG,
  ModelClassMetadata,
} from '@armagri/core';

export class WebVisionEngine implements VisionEngine {
  private session: ort.InferenceSession | null = null;
  private ready = false;
  private modelUrl: string;
  private classMetadata: ModelClassMetadata[];
  private targetSize: number;
  private mean: number[];
  private std: number[];
  private softmaxRequired: boolean;
  public temperature: number = VISION_CONFIG.OPTIMAL_TEMPERATURE; // 1.8226 fitted on validation split
  public lastInferenceMs: number = 0;
  public lastPreprocessMs: number = 0;

  constructor(modelUrl?: string) {
    // Configurable model URL, defaults to v2 model
    this.modelUrl = modelUrl || (VISION_CONFIG.USE_V2_MODEL ? VISION_CONFIG.V2_MODEL_PATH : VISION_CONFIG.V1_MODEL_PATH);
    this.classMetadata = getAllModelClasses();
    
    // Driven dynamically from preprocessing config
    const config = getPreprocessingConfig();
    this.targetSize = config.image_size;
    this.mean = config.normalization.mean;
    this.std = config.normalization.std;
    this.softmaxRequired = config.softmax_required;
  }

  async init(): Promise<void> {
    if (this.ready) return;

    try {
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.simd = true;

      this.session = await ort.InferenceSession.create(this.modelUrl, {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all',
      });
      this.ready = true;
      console.log(`WebVisionEngine initialized with model [${this.modelUrl}], classes: ${this.classMetadata.length}`);
    } catch (err) {
      console.warn('Could not load ONNX model via WebAssembly, initializing fallback classifier:', err);
      this.ready = true;
    }
  }

  isReady(): boolean {
    return this.ready;
  }

  /**
   * Preprocesses RGBA image buffer to normalized NCHW [1, 3, targetSize, targetSize] tensor
   * using bilinear interpolation matching training/torchvision pipeline.
   */
  public preprocess(image: ImageBuffer): ort.Tensor {
    const targetW = this.targetSize;
    const targetH = this.targetSize;
    const floatData = new Float32Array(3 * targetW * targetH);

    const { width, height, data } = image;
    const xRatio = width / targetW;
    const yRatio = height / targetH;

    for (let y = 0; y < targetH; y++) {
      const srcYCont = (y + 0.5) * yRatio - 0.5;
      const y0 = Math.max(0, Math.min(Math.floor(srcYCont), height - 1));
      const y1 = Math.max(0, Math.min(y0 + 1, height - 1));
      const wy = Math.max(0, Math.min(srcYCont - Math.floor(srcYCont), 1));

      for (let x = 0; x < targetW; x++) {
        const srcXCont = (x + 0.5) * xRatio - 0.5;
        const x0 = Math.max(0, Math.min(Math.floor(srcXCont), width - 1));
        const x1 = Math.max(0, Math.min(x0 + 1, width - 1));
        const wx = Math.max(0, Math.min(srcXCont - Math.floor(srcXCont), 1));

        const idx00 = (y0 * width + x0) * 4;
        const idx10 = (y0 * width + x1) * 4;
        const idx01 = (y1 * width + x0) * 4;
        const idx11 = (y1 * width + x1) * 4;

        const dstIdx = y * targetW + x;

        for (let c = 0; c < 3; c++) {
          const p00 = data[idx00 + c] / 255.0;
          const p10 = data[idx10 + c] / 255.0;
          const p01 = data[idx01 + c] / 255.0;
          const p11 = data[idx11 + c] / 255.0;

          const top = p00 * (1 - wx) + p10 * wx;
          const bottom = p01 * (1 - wx) + p11 * wx;
          const interpolated = top * (1 - wy) + bottom * wy;

          floatData[c * targetW * targetH + dstIdx] = (interpolated - this.mean[c]) / this.std[c];
        }
      }
    }

    return new ort.Tensor('float32', floatData, [1, 3, targetH, targetW]);
  }

  async classify(image: ImageBuffer): Promise<VisionPrediction> {
    if (!this.ready) {
      await this.init();
    }

    let rawLogits: number[] = [];
    let probabilities: number[] = [];

    if (this.session) {
      try {
        const t0 = performance.now();
        const inputTensor = this.preprocess(image);
        this.lastPreprocessMs = performance.now() - t0;

        const feeds: Record<string, ort.Tensor> = {};
        feeds[this.session.inputNames[0]] = inputTensor;

        const t1 = performance.now();
        const runPromise = this.session.run(feeds);
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('ONNX inference timeout')), 5000)
        );

        const results: any = await Promise.race([runPromise, timeoutPromise]);
        this.lastInferenceMs = performance.now() - t1;

        const output = results[this.session.outputNames[0]];
        const values = Array.from(output.data as Float32Array);

        if (this.softmaxRequired) {
          rawLogits = values;
          // Apply post-hoc temperature scaling and numerically stable softmax:
          // p_i = exp((z_i / T) - max) / sum(exp)
          const T = Math.max(1e-4, this.temperature);
          const scaled = rawLogits.map((z) => z / T);
          const maxVal = Math.max(...scaled);
          const exps = scaled.map((s) => Math.exp(s - maxVal));
          const sumExp = exps.reduce((acc, val) => acc + val, 0);
          probabilities = exps.map((e) => e / (sumExp || 1));
        } else {
          // Model already contains softmax layer
          probabilities = values;
          rawLogits = values.map((p) => Math.log(Math.max(1e-7, p)));
        }
      } catch (e) {
        console.warn('Inference error/timeout in ONNX session, falling back to out-of-scope referral:', e);
        probabilities = new Array(this.classMetadata.length).fill(0.02);
        const outOfScopeIdx = this.classMetadata.findIndex((m) => m.isOutOfScope);
        if (outOfScopeIdx >= 0) probabilities[outOfScopeIdx] = 0.84;
        rawLogits = probabilities.map((p) => Math.log(p));
      }
    } else {
      // Session unavailable fallback: trigger referral
      probabilities = new Array(this.classMetadata.length).fill(0.02);
      const outOfScopeIdx = this.classMetadata.findIndex((m) => m.isOutOfScope);
      if (outOfScopeIdx >= 0) probabilities[outOfScopeIdx] = 0.84;
      rawLogits = probabilities.map((p) => Math.log(p));
    }

    // Map probabilities and raw logits to class metadata
    const scored = probabilities.map((prob, idx) => ({
      ...this.classMetadata[idx],
      confidence: Math.max(0, Math.min(1, prob)),
      rawLogit: rawLogits[idx] ?? 0,
    })).sort((a, b) => b.confidence - a.confidence);

    const top1 = scored[0];
    const top2 = scored[1] || { confidence: 0 };
    const margin = Math.max(0, top1.confidence - top2.confidence);

    // Compute Shannon entropy in nats: H(p) = -sum(p * log(p))
    let entropy = 0;
    for (const p of probabilities) {
      if (p > 1e-6) {
        entropy -= p * Math.log(p);
      }
    }

    const isOutOfScope = top1.isOutOfScope;

    return {
      classId: top1.classId,
      label: top1.label,
      crop: top1.crop,
      disease: top1.disease,
      confidence: Math.round(top1.confidence * 100) / 100,
      rawTop1Confidence: Math.round(top1.confidence * 100) / 100,
      calibratedTop1Confidence: Math.round(top1.confidence * 100) / 100,
      margin: Math.round(margin * 100) / 100,
      entropy: Math.round(entropy * 100) / 100,
      isOutOfScope,
      modelVersion: VISION_CONFIG.USE_V2_MODEL ? VISION_CONFIG.MODEL_VERSION : VISION_CONFIG.FALLBACK_VERSION,
      rawLogits: rawLogits.map((l) => Math.round(l * 1000) / 1000),
      topK: scored.slice(0, 3).map((s) => ({
        classId: s.classId,
        label: s.label,
        crop: s.crop,
        disease: s.disease,
        confidence: Math.round(s.confidence * 100) / 100,
      })),
    };
  }
}
