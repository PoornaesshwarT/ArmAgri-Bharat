import { Capacitor } from '@capacitor/core';
import {
  VisionEngine,
  LlmEngine,
  TtsEngine,
  CameraEngine,
  HistoryStore,
} from '@armagri/core';

import { WorkerVisionEngine } from './WorkerVisionEngine';
import { WorkerLlmEngine } from './WorkerLlmEngine';
import { WebVisionEngine } from './WebVisionEngine';
import { WebLlmEngine, LlamaModelSize } from './WebLlmEngine';
import { WebTtsEngine } from './WebTtsEngine';
import { WebProductStore } from './WebProductStore';
import { WebCameraEngine } from './WebCameraEngine';

import { NativeVisionEngine } from './NativeVisionEngine';
import { NativeLlmEngine } from './NativeLlmEngine';
import { CapacitorTtsEngine } from './CapacitorTtsEngine';
import { CapacitorCameraEngine } from './CapacitorCameraEngine';

export interface AppEngines {
  visionEngine: VisionEngine;
  llmEngine: LlmEngine;
  ttsEngine: TtsEngine;
  historyStore: HistoryStore;
  productStore: WebProductStore;
  cameraEngine: CameraEngine;
  isNative: boolean;
}

export function createEngines(modelSize: LlamaModelSize = '1B'): AppEngines {
  const isNative = Capacitor.isNativePlatform();
  const productStore = new WebProductStore();

  if (isNative) {
    console.log('[ArmAgri] Native Android platform detected: initializing ONNX Web & native plugins.');
    return {
      visionEngine: new WebVisionEngine(),
      llmEngine: new NativeLlmEngine(),
      ttsEngine: new CapacitorTtsEngine(),
      historyStore: productStore,
      productStore,
      cameraEngine: new CapacitorCameraEngine(),
      isNative: true,
    };
  }

  console.log('[ArmAgri] Web browser platform detected: initializing Web Worker Vision & Worker Llama engines.');
  return {
    visionEngine: new WorkerVisionEngine(),
    llmEngine: new WorkerLlmEngine(modelSize),
    ttsEngine: new WebTtsEngine(),
    historyStore: productStore,
    productStore,
    cameraEngine: new WebCameraEngine(),
    isNative: false,
  };
}
