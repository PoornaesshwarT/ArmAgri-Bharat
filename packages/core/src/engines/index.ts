import { VisionPrediction, HistoryScanRecord } from '../types';

export interface ImageBuffer {
  width: number;
  height: number;
  data: Uint8ClampedArray; // RGBA 4 bytes per pixel
}

export interface VisionEngine {
  init(): Promise<void>;
  classify(image: ImageBuffer): Promise<VisionPrediction>;
  isReady(): boolean;
}

export interface LlmEngine {
  init(onProgress?: (progress: number, text: string) => void): Promise<void>;
  generate(
    systemPrompt: string,
    userPrompt: string,
    onToken?: (token: string) => void
  ): Promise<string>;
  isReady(): boolean;
  getModelName(): string;
}

export interface TtsEngine {
  init(): Promise<void>;
  speak(text: string, lang: 'en' | 'ta'): Promise<void>;
  stop(): void;
  isOfflineAvailable(lang: 'en' | 'ta'): boolean;
  getVoiceStatus(lang: 'en' | 'ta'): { available: boolean; local: boolean; voiceName?: string };
}

export interface HistoryStore {
  init(): Promise<void>;
  saveScan(scan: HistoryScanRecord): Promise<void>;
  getScans(): Promise<HistoryScanRecord[]>;
  getScanById(id: string): Promise<HistoryScanRecord | null>;
  exportJson(): Promise<string>;
  clear(): Promise<void>;
}

export interface CameraEngine {
  start(videoElement?: unknown): Promise<void>;
  stop(): void;
  captureFrame(): Promise<ImageBuffer>;
  isStreaming(): boolean;
}

