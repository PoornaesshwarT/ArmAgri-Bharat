import * as ort from 'onnxruntime-web';
import classesData from '../../../../packages/core/src/vision/config/classes.json';
import preprocessingData from '../../../../packages/core/src/vision/config/preprocessing.json';

interface ClassifyRequest {
  type: 'CLASSIFY';
  id: string;
  data: Uint8ClampedArray | Uint8Array;
  width: number;
  height: number;
}

interface InitRequest {
  type: 'INIT';
  modelUrl?: string;
}

type WorkerMessage = InitRequest | ClassifyRequest;

let session: ort.InferenceSession | null = null;
let isReady = false;

const MODEL_CLASSES = classesData as string[];
const PREPROCESSING_CONFIG = preprocessingData as {
  image_size: number;
  normalization: { mean: number[]; std: number[] };
};

const OPTIMAL_TEMPERATURE = 1.8226;
const TARGET_SIZE = PREPROCESSING_CONFIG.image_size || 224;
const MEAN = PREPROCESSING_CONFIG.normalization.mean || [0.485, 0.456, 0.406];
const STD = PREPROCESSING_CONFIG.normalization.std || [0.229, 0.224, 0.225];

async function initializeSession(modelUrl: string = '/models/armagri_vision_v2.onnx') {
  try {
    const isIsolated = Boolean(self.crossOriginIsolated);
    const hwCores = navigator.hardwareConcurrency || 2;
    ort.env.wasm.numThreads = isIsolated ? Math.min(4, hwCores) : 1;
    ort.env.wasm.simd = true;

    console.log(`[VisionWorker] Initializing ONNX Runtime Web (Isolated: ${isIsolated}, Threads: ${ort.env.wasm.numThreads})...`);
    session = await ort.InferenceSession.create(modelUrl, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
    });

    // Execute one warm-up inference with dummy zeros tensor
    const t0 = performance.now();
    const dummyTensor = new ort.Tensor('float32', new Float32Array(1 * 3 * TARGET_SIZE * TARGET_SIZE), [1, 3, TARGET_SIZE, TARGET_SIZE]);
    const inputName = session.inputNames[0] || 'image';
    await session.run({ [inputName]: dummyTensor });
    const warmupMs = Math.round(performance.now() - t0);
    console.log(`[VisionWorker] Session ready & warm-up inference completed in ${warmupMs}ms.`);

    isReady = true;
    self.postMessage({ type: 'READY', warmupMs, threads: ort.env.wasm.numThreads });
  } catch (err: any) {
    console.error('[VisionWorker] Session initialization error:', err);
    self.postMessage({ type: 'ERROR', message: err?.message || 'Failed to initialize vision session' });
  }
}

function preprocessImage(data: Uint8ClampedArray | Uint8Array, width: number, height: number): Float32Array {
  const targetW = TARGET_SIZE;
  const targetH = TARGET_SIZE;
  const floatData = new Float32Array(3 * targetW * targetH);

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

        floatData[c * targetW * targetH + dstIdx] = (interpolated - MEAN[c]) / STD[c];
      }
    }
  }

  return floatData;
}

async function handleClassify(request: ClassifyRequest) {
  if (!session || !isReady) {
    self.postMessage({ type: 'RESULT_ERROR', id: request.id, error: 'Vision worker not ready' });
    return;
  }

  try {
    const tStart = performance.now();
    const floatData = preprocessImage(request.data, request.width, request.height);
    const preprocessMs = Math.round(performance.now() - tStart);

    const tInfStart = performance.now();
    const tensor = new ort.Tensor('float32', floatData, [1, 3, TARGET_SIZE, TARGET_SIZE]);
    const feeds: Record<string, ort.Tensor> = {};
    const inputName = session.inputNames[0] || 'input';
    feeds[inputName] = tensor;

    const results = await session.run(feeds);
    const outputName = session.outputNames.find((n: string) => n === 'logits') || session.outputNames[0] || 'output';
    const embeddingName = session.outputNames.find((n: string) => n === 'embedding') || (session.outputNames.length > 1 ? session.outputNames[1] : null);

    const outputTensor = results[outputName];
    const rawLogits = Array.from(outputTensor.data as Float32Array);

    let embedding: number[] | undefined;
    if (embeddingName && results[embeddingName]) {
      embedding = Array.from(results[embeddingName].data as Float32Array);
    }

    const inferenceMs = Math.round(performance.now() - tInfStart);

    // Temperature Scaling & Softmax
    const expScaled = rawLogits.map((l) => Math.exp(l / OPTIMAL_TEMPERATURE));
    const sumExpScaled = expScaled.reduce((a, b) => a + b, 0);
    const calibratedProbs = expScaled.map((v) => v / sumExpScaled);

    const rawExp = rawLogits.map((l) => Math.exp(l));
    const rawSum = rawExp.reduce((a, b) => a + b, 0);
    const rawProbs = rawExp.map((v) => v / rawSum);

    // Map to classes
    const scored = MODEL_CLASSES.map((classId, idx) => ({
      classId,
      confidence: calibratedProbs[idx] || 0,
      rawConfidence: rawProbs[idx] || 0,
    }));

    scored.sort((a, b) => b.confidence - a.confidence);

    const top1 = scored[0];
    const top2 = scored[1] || { confidence: 0 };
    const margin = top1.confidence - top2.confidence;

    let entropy = 0;
    for (const p of calibratedProbs) {
      if (p > 1e-12) {
        entropy -= p * Math.log(p);
      }
    }

    self.postMessage({
      type: 'RESULT',
      id: request.id,
      prediction: {
        classId: top1.classId,
        confidence: top1.confidence,
        rawTop1Confidence: top1.rawConfidence,
        calibratedTop1Confidence: top1.confidence,
        margin,
        entropy,
        isOutOfScope: top1.classId === 'OUT_OF_SCOPE',
        modelVersion: 'v2 (MobileNetV3-Large, Web Worker)',
        rawLogits,
        embedding,
        preprocessMs,
        inferenceMs,
        topK: scored.slice(0, 3),
      },
    });
  } catch (err: any) {
    console.error('[VisionWorker] Classify error:', err);
    self.postMessage({ type: 'RESULT_ERROR', id: request.id, error: err?.message || 'Classification failed' });
  }
}

self.onmessage = (e: MessageEvent<WorkerMessage>) => {
  const msg = e.data;
  if (msg.type === 'INIT') {
    initializeSession(msg.modelUrl);
  } else if (msg.type === 'CLASSIFY') {
    handleClassify(msg);
  }
};
