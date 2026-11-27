import { LlmEngine } from '@armagri/core';
import { ArmAgriNative } from './nativeBridge';
import { WebLlmEngine } from './WebLlmEngine';

export class NativeLlmEngine implements LlmEngine {
  private ready: boolean = false;
  private fallbackEngine: WebLlmEngine | null = null;

  async init(onProgress?: (progress: number, text: string) => void): Promise<void> {
    try {
      if (onProgress) onProgress(0.2, 'Checking native ExecuTorch runtime...');
      const caps = await ArmAgriNative.getDeviceCapabilities();
      console.log('NativeLlmEngine: Android device capabilities:', caps);

      if (onProgress) onProgress(0.6, 'Verifying local Llama 3.2 1B ExecuTorch model...');
      const initRes = await ArmAgriNative.initModels();
      console.log('NativeLlmEngine: Models initialization status:', initRes);

      if (onProgress) onProgress(1.0, 'Native ExecuTorch LlmModule ready.');
      this.ready = true;
    } catch (err) {
      console.warn('NativeLlmEngine: ExecuTorch native error, initializing WebLlm fallback:', err);
      this.fallbackEngine = new WebLlmEngine();
      await this.fallbackEngine.init(onProgress);
      this.ready = true;
    }
  }

  isReady(): boolean {
    return this.ready;
  }

  getModelName(): string {
    return 'Llama-3.2-1B-Instruct-ExecuTorch-Native';
  }

  async generate(
    systemPrompt: string,
    userPrompt: string,
    onToken?: (token: string) => void
  ): Promise<string> {
    if (this.fallbackEngine) {
      return this.fallbackEngine.generate(systemPrompt, userPrompt, onToken);
    }

    let tokenListenerHandle: { remove: () => void } | null = null;

    try {
      if (onToken) {
        tokenListenerHandle = await ArmAgriNative.addListener('llamaToken', (data: { token: string }) => {
          if (data && data.token) {
            onToken(data.token);
          }
        });
      }

      // Execute native ExecuTorch inference
      const res = await ArmAgriNative.generateLlamaAdvice({
        systemPrompt,
        userPrompt,
        fallbackSummary: 'Follow certified extension guidelines and apply approved bio-fungicide treatments.',
        allowedActionIds: [],
      });

      return JSON.stringify({
        summary: res.summary,
        action_ids: res.action_ids || [],
        urgency: res.urgency || 'medium',
      });
    } catch (err) {
      console.warn('NativeLlmEngine generate error, falling back to WebLlm fallback:', err);
      if (!this.fallbackEngine) {
        this.fallbackEngine = new WebLlmEngine();
        await this.fallbackEngine.init();
      }
      return this.fallbackEngine.generate(systemPrompt, userPrompt, onToken);
    } finally {
      if (tokenListenerHandle) {
        tokenListenerHandle.remove();
      }
    }
  }
}
