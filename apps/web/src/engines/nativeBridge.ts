import { registerPlugin } from '@capacitor/core';

export interface ArmAgriNativePlugin {
  getDeviceCapabilities(): Promise<{
    platform: string;
    isNative: boolean;
    hasExecuTorch: boolean;
    hasCamera: boolean;
    hasTts: boolean;
    maxMemoryMB: number;
    freeMemoryMB: number;
    totalMemoryMB: number;
  }>;

  initModels(): Promise<{
    success: boolean;
    modelsPath: string;
    visionPteReady: boolean;
    llamaPteReady: boolean;
  }>;

  runVision(options: { imageBase64: string }): Promise<{
    modelVersion: string;
    latencyMs: number;
    rawLogits: number[];
  }>;

  generateLlamaAdvice(options: {
    systemPrompt: string;
    userPrompt: string;
    fallbackSummary?: string;
    allowedActionIds?: string[];
  }): Promise<{
    summary: string;
    action_ids: string[];
    urgency: 'low' | 'medium' | 'high';
    provenance: string;
    durationMs: number;
  }>;

  speak(options: { text: string; lang: 'en' | 'ta' }): Promise<{
    success: boolean;
    language: string;
  }>;

  stopSpeech(): Promise<{ success: boolean }>;

  addListener(
    eventName: 'llamaToken',
    listenerFunc: (data: { token: string }) => void
  ): Promise<{ remove: () => void }>;

  addListener(
    eventName: 'modelCopyProgress',
    listenerFunc: (data: { file: string; progress: number }) => void
  ): Promise<{ remove: () => void }>;
}

export const ArmAgriNative = registerPlugin<ArmAgriNativePlugin>('ArmAgriNative');
