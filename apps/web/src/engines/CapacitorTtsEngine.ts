import { TtsEngine } from '@armagri/core';
import { ArmAgriNative } from './nativeBridge';
import { WebTtsEngine } from './WebTtsEngine';

export class CapacitorTtsEngine implements TtsEngine {
  private fallbackEngine: WebTtsEngine | null = null;
  private isNative: boolean = false;

  async init(): Promise<void> {
    try {
      const caps = await ArmAgriNative.getDeviceCapabilities();
      this.isNative = caps.isNative;
    } catch {
      this.isNative = false;
      this.fallbackEngine = new WebTtsEngine();
      await this.fallbackEngine.init();
    }
  }

  async speak(text: string, lang: 'en' | 'ta'): Promise<void> {
    if (this.isNative) {
      try {
        await ArmAgriNative.speak({ text, lang });
        return;
      } catch (err) {
        console.warn('CapacitorTtsEngine speak error, using WebSpeech fallback:', err);
      }
    }

    if (!this.fallbackEngine) {
      this.fallbackEngine = new WebTtsEngine();
      await this.fallbackEngine.init();
    }
    return this.fallbackEngine.speak(text, lang);
  }

  stop(): void {
    if (this.isNative) {
      ArmAgriNative.stopSpeech().catch(() => {});
    }
    if (this.fallbackEngine) {
      this.fallbackEngine.stop();
    }
  }

  isOfflineAvailable(lang: 'en' | 'ta'): boolean {
    if (this.isNative) return true; // Android native TTS is installed on-device
    return this.fallbackEngine ? this.fallbackEngine.isOfflineAvailable(lang) : true;
  }

  getVoiceStatus(lang: 'en' | 'ta'): { available: boolean; local: boolean; voiceName?: string } {
    if (this.isNative) {
      return {
        available: true,
        local: true,
        voiceName: lang === 'ta' ? 'Android Tamil TTS (ta-IN)' : 'Android English TTS (en-US)',
      };
    }
    return this.fallbackEngine
      ? this.fallbackEngine.getVoiceStatus(lang)
      : { available: true, local: true, voiceName: 'Default System Voice' };
  }
}
