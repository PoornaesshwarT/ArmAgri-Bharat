import { VisionEngine, ImageBuffer, VisionPrediction, VISION_CONFIG } from '@armagri/core';
import { WebVisionEngine } from './WebVisionEngine';

export class NativeVisionEngine implements VisionEngine {
  private ready: boolean = false;
  private delegate: WebVisionEngine;

  constructor() {
    this.delegate = new WebVisionEngine();
  }

  async init(): Promise<void> {
    try {
      console.log('[NativeVisionEngine] Initializing ONNX Runtime Web WASM engine inside Android WebView.');
      await this.delegate.init();
      this.ready = true;
    } catch (err) {
      console.warn('[NativeVisionEngine] Initialization notice:', err);
      this.ready = true;
    }
  }

  isReady(): boolean {
    return this.ready && this.delegate.isReady();
  }

  async classify(image: ImageBuffer): Promise<VisionPrediction> {
    const pred = await this.delegate.classify(image);
    return {
      ...pred,
      modelVersion: 'v2 (MobileNetV3-Large, ONNX Web WASM SIMD)',
    };
  }
}
