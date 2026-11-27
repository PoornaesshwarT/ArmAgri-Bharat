import {
  VisionEngine,
  ImageBuffer,
  VisionPrediction,
  getAllModelClasses,
  VISION_CONFIG,
} from '@armagri/core';
import { WebVisionEngine } from './WebVisionEngine';

export class WorkerVisionEngine implements VisionEngine {
  private worker: Worker | null = null;
  private fallbackEngine: WebVisionEngine | null = null;
  private ready = false;
  private initPromise: Promise<void> | null = null;
  private pendingRequests = new Map<
    string,
    {
      resolve: (res: VisionPrediction) => void;
      reject: (err: any) => void;
    }
  >();
  private reqIdCounter = 0;
  private classMap = new Map(getAllModelClasses().map((c) => [c.classId, c]));

  async init(): Promise<void> {
    if (this.ready) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      // Check if Web Workers are supported
      if (typeof Worker === 'undefined') {
        console.warn('[WorkerVisionEngine] Web Workers not supported, using in-thread WebVisionEngine');
        this.fallbackEngine = new WebVisionEngine();
        await this.fallbackEngine.init();
        this.ready = true;
        return;
      }

      try {
        this.worker = new Worker(new URL('../workers/vision.worker.ts', import.meta.url), {
          type: 'module',
        });

        const workerReadyPromise = new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error('Worker initialization timed out after 20000ms'));
          }, 20000);

          const handler = (e: MessageEvent) => {
            if (e.data.type === 'READY') {
              clearTimeout(timeout);
              this.worker?.removeEventListener('message', handler);
              resolve();
            } else if (e.data.type === 'ERROR') {
              clearTimeout(timeout);
              this.worker?.removeEventListener('message', handler);
              reject(new Error(e.data.message));
            }
          };

          this.worker?.addEventListener('message', handler);
        });

        this.worker.onmessage = (e: MessageEvent) => {
          const { type, id, prediction, error } = e.data;
          if (type === 'RESULT' && id && this.pendingRequests.has(id)) {
            const req = this.pendingRequests.get(id)!;
            this.pendingRequests.delete(id);

            // Enrich with class labels and crop metadata from core
            const meta = this.classMap.get(prediction.classId);
            const enriched: VisionPrediction = {
              ...prediction,
              label: meta ? meta.label : prediction.classId,
              crop: meta ? meta.crop : 'Unknown',
              disease: meta ? meta.disease : prediction.classId,
              topK: (prediction.topK || []).map((k: any) => {
                const km = this.classMap.get(k.classId);
                return {
                  classId: k.classId,
                  label: km ? km.label : k.classId,
                  crop: km ? km.crop : 'Unknown',
                  disease: km ? km.disease : k.classId,
                  confidence: k.confidence,
                };
              }),
            };
            req.resolve(enriched);
          } else if (type === 'RESULT_ERROR' && id && this.pendingRequests.has(id)) {
            const req = this.pendingRequests.get(id)!;
            this.pendingRequests.delete(id);
            req.reject(new Error(error || 'Worker classification failed'));
          }
        };

        this.worker.postMessage({
          type: 'INIT',
          modelUrl: VISION_CONFIG.USE_V2_MODEL ? VISION_CONFIG.V2_MODEL_PATH : VISION_CONFIG.V1_MODEL_PATH,
        });

        await workerReadyPromise;
        this.ready = true;
      } catch (err) {
        console.warn('[WorkerVisionEngine] Failed to initialize Web Worker, falling back to in-thread WebVisionEngine:', err);
        if (this.worker) {
          this.worker.terminate();
          this.worker = null;
        }
        this.fallbackEngine = new WebVisionEngine();
        await this.fallbackEngine.init();
        this.ready = true;
      }
    })();

    return this.initPromise;
  }

  isReady(): boolean {
    return this.ready;
  }

  async classify(image: ImageBuffer): Promise<VisionPrediction> {
    if (!this.ready) {
      if (this.initPromise) {
        await this.initPromise;
      } else {
        await this.init();
      }
    }

    if (this.fallbackEngine) {
      return this.fallbackEngine.classify(image);
    }

    if (!this.worker || !this.ready) {
      throw new Error('WorkerVisionEngine is not ready');
    }

    const id = `req_${++this.reqIdCounter}_${Date.now()}`;
    return new Promise<VisionPrediction>((resolve, reject) => {
      this.pendingRequests.set(id, { resolve, reject });

      // Transfer data buffer if possible
      this.worker?.postMessage({
        type: 'CLASSIFY',
        id,
        data: image.data,
        width: image.width,
        height: image.height,
      });
    });
  }
}
