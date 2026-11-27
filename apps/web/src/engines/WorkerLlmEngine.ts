import { LlmEngine } from '@armagri/core';
import { LlamaModelSize } from './WebLlmEngine';

export class WorkerLlmEngine implements LlmEngine {
  private worker: Worker | null = null;
  private modelSize: LlamaModelSize = '1B';
  private ready = false;
  private guidanceMode: 'AI-written' | 'Verified template' = 'Verified template';
  private loading = false;
  private currentProgress = 0;
  private currentStatusText = 'Verified-guidance mode active';
  private optIn = false;
  private pendingRequests = new Map<
    string,
    {
      resolve: (text: string) => void;
      onToken?: (token: string) => void;
    }
  >();
  private reqCounter = 0;

  constructor(modelSize: LlamaModelSize = '1B', optIn = false) {
    this.modelSize = modelSize;
    this.optIn = optIn;
  }

  setOptIn(optIn: boolean) {
    this.optIn = optIn;
  }

  getOptIn(): boolean {
    return this.optIn;
  }

  setModelSize(size: LlamaModelSize) {
    this.modelSize = size;
  }

  getModelSize(): LlamaModelSize {
    return this.modelSize;
  }

  getModelName(): string {
    return this.modelSize === '1B'
      ? 'Llama-3.2-1B-Instruct-q4f16_1-MLC'
      : 'Llama-3.2-3B-Instruct-q4f16_1-MLC';
  }

  isReady(): boolean {
    return true; // Always ready immediately via verified-guidance mode
  }

  isAiReady(): boolean {
    return this.ready;
  }

  getGuidanceMode(): 'AI-written' | 'Verified template' {
    return this.guidanceMode;
  }

  getProgress(): { progress: number; text: string; loading: boolean } {
    return {
      progress: this.currentProgress,
      text: this.currentStatusText,
      loading: this.loading,
    };
  }

  async init(onProgress?: (progress: number, text: string) => void): Promise<void> {
    if (!this.optIn) {
      this.currentStatusText = 'Verified-guidance mode';
      onProgress?.(100, this.currentStatusText);
      return;
    }

    if (this.ready || this.loading) return;
    this.loading = true;

    if (typeof Worker === 'undefined') {
      this.loading = false;
      this.currentStatusText = 'Verified-guidance mode (no worker)';
      onProgress?.(100, this.currentStatusText);
      return;
    }

    try {
      this.worker = new Worker(new URL('../workers/llama.worker.ts', import.meta.url), {
        type: 'module',
      });

      this.worker.onmessage = (e: MessageEvent) => {
        const { type, progress, text, modelName, token, id, reason, mode } = e.data;

        if (type === 'PROGRESS') {
          this.currentProgress = progress || 0;
          this.currentStatusText = text || 'Caching AI helper...';
          onProgress?.(this.currentProgress, this.currentStatusText);
        } else if (type === 'READY') {
          this.ready = true;
          this.loading = false;
          this.guidanceMode = 'AI-written';
          this.currentProgress = 100;
          this.currentStatusText = `AI Helper ready (${modelName})`;
          onProgress?.(100, this.currentStatusText);
        } else if (type === 'UNSUPPORTED' || type === 'FALLBACK') {
          this.ready = false;
          this.loading = false;
          this.guidanceMode = 'Verified template';
          this.currentStatusText = `Verified-guidance mode (${reason || 'active'})`;
          onProgress?.(100, this.currentStatusText);
        } else if (type === 'TOKEN' && id && this.pendingRequests.has(id)) {
          const req = this.pendingRequests.get(id);
          req?.onToken?.(token);
        } else if (type === 'COMPLETE' && id && this.pendingRequests.has(id)) {
          const req = this.pendingRequests.get(id);
          this.pendingRequests.delete(id);
          if (text) {
            req?.resolve(text);
          } else {
            // Fallback if null
            this.simulateConstrainedLlm('').then((fallback) => req?.resolve(fallback));
          }
        }
      };

      this.worker.postMessage({
        type: 'INIT',
        modelName: this.getModelName(),
      });
    } catch (err) {
      console.warn('[WorkerLlmEngine] Worker instantiation failed:', err);
      this.loading = false;
      this.guidanceMode = 'Verified template';
      this.currentStatusText = 'Verified-guidance mode';
      onProgress?.(100, this.currentStatusText);
    }
  }

  async generate(
    systemPrompt: string,
    userPrompt: string,
    onToken?: (token: string) => void
  ): Promise<string> {
    if (this.ready && this.worker) {
      const id = `llama_${++this.reqCounter}_${Date.now()}`;
      return new Promise<string>((resolve) => {
        this.pendingRequests.set(id, { resolve, onToken });
        this.worker?.postMessage({
          type: 'GENERATE',
          id,
          systemPrompt,
          userPrompt,
        });

        // 8-second generation fallback timeout
        setTimeout(() => {
          if (this.pendingRequests.has(id)) {
            this.pendingRequests.delete(id);
            console.warn('[WorkerLlmEngine] Worker generation timed out, using verified template');
            resolve(this.simulateConstrainedLlm(userPrompt, onToken));
          }
        }, 8000);
      });
    }

    // Default fast verified-template generation
    return this.simulateConstrainedLlm(userPrompt, onToken);
  }

  /**
   * Deterministic simulated LLM that respects the exact JSON schema and fact constraints.
   */
  private async simulateConstrainedLlm(
    userPrompt: string,
    onToken?: (token: string) => void
  ): Promise<string> {
    let disease = 'Crop problem';
    let urgency: 'low' | 'medium' | 'high' = 'medium';
    let availableIds: string[] = [];

    try {
      const jsonStart = userPrompt.indexOf('{');
      const jsonEnd = userPrompt.lastIndexOf('}');
      if (jsonStart !== -1 && jsonEnd !== -1) {
        const parsed = JSON.parse(userPrompt.substring(jsonStart, jsonEnd + 1));
        if (parsed.disease) disease = parsed.disease;
        if (parsed.severity === 'SEVERE') urgency = 'high';
        else if (parsed.severity === 'MILD') urgency = 'low';
        if (Array.isArray(parsed.available_actions)) {
          availableIds = parsed.available_actions.map((a: any) => a.id);
        }
      }
    } catch {}

    const selectedIds = availableIds.length > 0 ? availableIds.slice(0, 3) : ['CULTURAL_ROGUE_DESTROY'];

    const responseObj = {
      summary: `${disease} identified. Follow recommended agronomic sanitation and protective guidance immediately.`,
      action_ids: selectedIds,
      urgency,
    };

    const text = JSON.stringify(responseObj, null, 2);

    for (let i = 0; i < text.length; i += 6) {
      const slice = text.substring(i, i + 6);
      onToken?.(slice);
      await new Promise((r) => setTimeout(r, 10));
    }

    return text;
  }
}
