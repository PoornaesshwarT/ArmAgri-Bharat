interface LlamaWorkerInitMsg {
  type: 'INIT';
  modelName: string;
}

interface LlamaWorkerGenerateMsg {
  type: 'GENERATE';
  id: string;
  systemPrompt: string;
  userPrompt: string;
}

type LlamaWorkerInMsg = LlamaWorkerInitMsg | LlamaWorkerGenerateMsg;

let engineInstance: any = null;
let isReady = false;

async function checkWebGpuSupport(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !(navigator as any).gpu) {
    return false;
  }
  try {
    const adapter = await (navigator as any).gpu.requestAdapter();
    return Boolean(adapter);
  } catch (e) {
    return false;
  }
}

async function initLlama(modelName: string) {
  const hasGpu = await checkWebGpuSupport();
  if (!hasGpu) {
    console.log('[LlamaWorker] WebGPU is not supported on this device. Using Verified Guidance mode.');
    self.postMessage({ type: 'UNSUPPORTED', reason: 'WebGPU not available' });
    return;
  }

  // Check device memory (require >= 4GB RAM)
  const devMem = (navigator as any).deviceMemory || 4;
  if (devMem < 3) {
    console.log(`[LlamaWorker] Low device memory (${devMem}GB). Using Verified Guidance mode to conserve RAM.`);
    self.postMessage({ type: 'UNSUPPORTED', reason: `Low memory (${devMem}GB)` });
    return;
  }

  // 60-second stall timer
  let stallTimer: any = null;
  const timeoutPromise = new Promise((_, reject) => {
    stallTimer = setTimeout(() => {
      reject(new Error('Llama model download/initialization timed out after 60s stall threshold'));
    }, 60000);
  });

  try {
    const loadPromise = (async () => {
      const webllm = await import('@mlc-ai/web-llm');
      if (!webllm || !webllm.CreateMLCEngine) {
        throw new Error('MLC Engine constructor not available');
      }

      self.postMessage({ type: 'PROGRESS', progress: 10, text: `Connecting to ${modelName}...` });

      engineInstance = await webllm.CreateMLCEngine(modelName, {
        initProgressCallback: (report: any) => {
          const p = Math.round((report.progress || 0) * 100);
          self.postMessage({
            type: 'PROGRESS',
            progress: p,
            text: report.text || 'Caching weights...',
          });
        },
      });

      isReady = true;
      self.postMessage({ type: 'READY', modelName });
    })();

    await Promise.race([loadPromise, timeoutPromise]);
  } catch (err: any) {
    console.warn('[LlamaWorker] Model load failed or timed out:', err);
    self.postMessage({ type: 'FALLBACK', message: err?.message || 'Using Verified Guidance mode' });
  } finally {
    if (stallTimer) clearTimeout(stallTimer);
  }
}

async function handleGenerate(msg: LlamaWorkerGenerateMsg) {
  if (!engineInstance || !isReady) {
    self.postMessage({
      type: 'COMPLETE',
      id: msg.id,
      text: null,
      mode: 'Verified template',
    });
    return;
  }

  try {
    const messages = [
      { role: 'system', content: msg.systemPrompt },
      { role: 'user', content: msg.userPrompt },
    ];

    const chunks = await engineInstance.chat.completions.create({
      messages,
      temperature: 0.2,
      max_tokens: 220,
      stream: true,
      response_format: { type: 'json_object' },
    });

    let fullText = '';
    for await (const chunk of chunks) {
      const delta = chunk.choices[0]?.delta?.content || '';
      fullText += delta;
      self.postMessage({ type: 'TOKEN', id: msg.id, token: delta });
    }

    self.postMessage({
      type: 'COMPLETE',
      id: msg.id,
      text: fullText,
      mode: 'AI-written',
    });
  } catch (err: any) {
    console.warn('[LlamaWorker] Inference error:', err);
    self.postMessage({
      type: 'COMPLETE',
      id: msg.id,
      text: null,
      mode: 'Verified template',
    });
  }
}

self.onmessage = (e: MessageEvent<LlamaWorkerInMsg>) => {
  const data = e.data;
  if (data.type === 'INIT') {
    initLlama(data.modelName);
  } else if (data.type === 'GENERATE') {
    handleGenerate(data);
  }
};
