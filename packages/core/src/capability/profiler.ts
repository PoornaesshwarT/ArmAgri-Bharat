import { CapabilityProfile, HardwareTier } from '../types';

export async function detectCapabilities(): Promise<CapabilityProfile> {
  const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4;
  const memoryGb = typeof navigator !== 'undefined' && (navigator as any).deviceMemory ? (navigator as any).deviceMemory : 4;

  let hasWebGpu = false;
  if (typeof navigator !== 'undefined' && 'gpu' in navigator && (navigator as any).gpu) {
    try {
      const adapter = await (navigator as any).gpu.requestAdapter();
      hasWebGpu = !!adapter;
    } catch {
      hasWebGpu = false;
    }
  }

  // WASM SIMD check
  const hasWasmSimd =
    typeof WebAssembly !== 'undefined' && typeof WebAssembly.validate === 'function'
      ? WebAssembly.validate(
          new Uint8Array([
            0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 26, 11,
          ])
        )
      : false;

  const hasSharedMemory =
    typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated && typeof SharedArrayBuffer !== 'undefined';

  let batteryLevel: number | undefined;
  let isCharging: boolean | undefined;
  if (typeof navigator !== 'undefined' && 'getBattery' in navigator) {
    try {
      const b: any = await (navigator as any).getBattery();
      batteryLevel = Math.round(b.level * 100);
      isCharging = b.charging;
    } catch {
      // Battery API unavailable
    }
  }

  // Tier classification
  let tier: HardwareTier = 'Standard';
  if (cores >= 8 && memoryGb >= 6 && hasWebGpu) {
    tier = 'Plus';
  } else if (cores < 4 || memoryGb < 4) {
    tier = 'Lite';
  }

  const recommendedThreads = tier === 'Lite' ? 1 : tier === 'Standard' ? Math.min(cores, 4) : Math.min(cores, 6);
  const batterySaverRecommended = batteryLevel !== undefined && batteryLevel < 20 && !isCharging;

  return {
    cores,
    memoryGb,
    hasWebGpu,
    hasWasmSimd,
    hasSharedMemory,
    batteryLevel,
    isCharging,
    tier,
    recommendedThreads,
    batterySaverRecommended,
  };
}
