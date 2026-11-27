import { TtsEngine } from '@armagri/core';

export class WebTtsEngine implements TtsEngine {
  private synth: SpeechSynthesis | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  private ready = false;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
    }
  }

  async init(): Promise<void> {
    if (!this.synth) return;

    // Load voices
    const loadVoices = () => {
      this.voices = this.synth?.getVoices() || [];
      this.ready = true;
    };

    loadVoices();
    if (this.synth.onvoiceschanged !== undefined) {
      this.synth.onvoiceschanged = loadVoices;
    }
  }

  getVoiceStatus(lang: 'en' | 'ta'): { available: boolean; local: boolean; voiceName?: string } {
    if (!this.synth) return { available: false, local: false };

    const targetCode = lang === 'ta' ? 'ta' : 'en';
    const matching = this.voices.filter((v) =>
      v.lang.toLowerCase().startsWith(targetCode)
    );

    if (matching.length === 0) {
      return { available: false, local: false };
    }

    // Check if any matching voice is local/offline
    const localVoice = matching.find((v) => v.localService === true) || matching[0];
    return {
      available: true,
      local: localVoice.localService === true,
      voiceName: localVoice.name,
    };
  }

  isOfflineAvailable(lang: 'en' | 'ta'): boolean {
    const status = this.getVoiceStatus(lang);
    return status.available && status.local;
  }

  async speak(text: string, lang: 'en' | 'ta'): Promise<void> {
    if (!this.synth) {
      console.warn('Speech synthesis not available in this environment');
      return;
    }

    this.stop();

    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9; // Slightly slower for clear rural comprehension
      utterance.pitch = 1.0;

      const targetCode = lang === 'ta' ? 'ta' : 'en';
      const voice = this.voices.find((v) =>
        v.lang.toLowerCase().startsWith(targetCode)
      );

      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
      }

      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();

      this.synth?.speak(utterance);
    });
  }

  stop(): void {
    if (this.synth && this.synth.speaking) {
      this.synth.cancel();
    }
  }
}

