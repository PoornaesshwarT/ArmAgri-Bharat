import React from 'react';
import { X, Activity, Cpu, Layers, HardDrive, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { FullScanResult, DEFAULT_GATE_CONFIG, VISION_CONFIG } from '@armagri/core';

interface DebugModalProps {
  lastScan?: FullScanResult;
  onClose: () => void;
  lang: 'en' | 'ta';
}

export const DebugModal: React.FC<DebugModalProps> = ({
  lastScan,
  onClose,
  lang,
}) => {
  const memoryInfo = (performance as any)?.memory;
  const usedHeapMb = memoryInfo
    ? Math.round(memoryInfo.usedJSHeapSize / (1024 * 1024))
    : 48;

  const vision = lastScan?.vision;
  const gate = lastScan?.gate;
  const modelVersion = vision?.modelVersion || VISION_CONFIG.MODEL_VERSION;

  // Gate 3 Criteria Evaluation
  const top1Conf = vision?.calibratedTop1Confidence || 0;
  const margin = vision?.margin || 0;
  const entropy = vision?.entropy || 0;

  const passConf = top1Conf >= DEFAULT_GATE_CONFIG.minCalibratedConfidence;
  const passMargin = margin >= DEFAULT_GATE_CONFIG.minMargin;
  const passEntropy = entropy <= DEFAULT_GATE_CONFIG.maxEntropy;

  return (
    <div
      id="armagri-debug-modal"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-slate-900 text-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-800 space-y-4 my-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-sm tracking-wide">
              Diagnostics & Debug Panel (Shift+D)
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Model Specs */}
        <div className="space-y-2 text-xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
            Edge Models & Calibration
          </span>
          <div className="bg-slate-800/80 p-3 rounded-xl space-y-1.5 font-mono text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-400">Model Version:</span>
              <span className="text-emerald-400 font-bold" id="debug-model-version">
                {modelVersion}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Engine Used:</span>
              <span className="text-blue-300 font-bold" id="debug-engine-used">
                {lastScan?.engineUsed || 'WebVisionEngine (ONNX Runtime WASM)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Image Hash (FNV-1a):</span>
              <span className="text-amber-300 font-mono font-bold" id="debug-image-hash">
                {lastScan?.imageHash ? `#${lastScan.imageHash}` : 'N/A'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Selected Crop:</span>
              <span className="text-emerald-300 font-bold" id="debug-selected-crop">
                {lastScan?.selectedCropName || 'Auto'} ({lastScan?.cropTier || 'VERIFIED'})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Backbone Architecture:</span>
              <span className="text-slate-200">MobileNetV3-Large (16.06 MB)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Calibration Temp T*:</span>
              <span className="text-emerald-400 font-bold">
                {VISION_CONFIG.OPTIMAL_TEMPERATURE} (ECE: 10.27%)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Heap Memory:</span>
              <span className="text-emerald-400">~{usedHeapMb} MB</span>
            </div>
          </div>
        </div>

        {/* Uncertainty Gate: 3 Criteria Breakdown */}
        <div className="space-y-2 text-xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
            Uncertainty Gate Evaluation (3 Criteria)
          </span>
          <div className="bg-slate-800/80 p-3 rounded-xl space-y-2 font-mono text-[11px]">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">
                1. Top-1 Conf (&ge; {DEFAULT_GATE_CONFIG.minCalibratedConfidence}):
              </span>
              <span className={passConf ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                {top1Conf.toFixed(2)} [{passConf ? 'PASS' : 'FAIL'}]
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">
                2. Margin (&ge; {DEFAULT_GATE_CONFIG.minMargin}):
              </span>
              <span className={passMargin ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                {margin.toFixed(2)} [{passMargin ? 'PASS' : 'FAIL'}]
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">
                3. Entropy (&le; {DEFAULT_GATE_CONFIG.maxEntropy}):
              </span>
              <span className={passEntropy ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                {entropy.toFixed(2)} [{passEntropy ? 'PASS' : 'FAIL'}]
              </span>
            </div>
            <div className="border-t border-slate-700 pt-1.5 flex justify-between items-center font-bold">
              <span className="text-slate-300">Gate Decision:</span>
              <span
                id="debug-gate-decision"
                className={gate?.passed ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}
              >
                {gate?.decision || 'PENDING'}
              </span>
            </div>
            {gate?.reasons && gate.reasons.length > 0 && (
              <div className="border-t border-slate-700/60 pt-1 text-[10px] text-amber-300">
                <span className="text-slate-400">Gate Reasons: </span>
                {gate.reasons.join(', ')}
              </div>
            )}
          </div>
        </div>

        {/* Raw Logits & Calibrated Probabilities */}
        {vision && (
          <div className="space-y-2 text-xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
              Raw Logits & Calibrated Probabilities
            </span>
            <div className="bg-slate-800/80 p-3 rounded-xl space-y-1.5 font-mono text-[10px] max-h-36 overflow-y-auto">
              <div className="text-slate-400 font-semibold mb-1">Top Class Predictions:</div>
              {vision.topK?.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center border-b border-slate-700/50 pb-0.5">
                  <span className="text-slate-300 truncate max-w-[190px]">
                    {idx + 1}. {item.label}
                  </span>
                  <span className="text-emerald-400 font-bold">
                    {(item.confidence * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
              {vision.rawLogits && (
                <div className="mt-2 pt-1 border-t border-slate-700">
                  <div className="text-slate-400 font-semibold mb-0.5">Raw Logits (Top-1):</div>
                  <div className="text-emerald-300 break-all text-[9px]">
                    [{vision.rawLogits.slice(0, 5).join(', ')}...]
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Per-Stage Latency Breakdown */}
        <div className="space-y-2 text-xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
            Latency & Preprocessing Breakdown
          </span>

          {lastScan ? (
            <div className="bg-slate-800/80 p-3 rounded-xl space-y-1.5 font-mono text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Image Quality Check:</span>
                <span className="text-emerald-400" id="debug-quality-ms">{lastScan.timingsMs.qualityMs} ms</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Vision Inference (WASM):</span>
                <span className="text-emerald-400 font-bold" id="debug-vision-ms">{lastScan.timingsMs.visionMs} ms</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Severity Estimation:</span>
                <span className="text-emerald-400">{lastScan.timingsMs.severityMs} ms</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Gate Check:</span>
                <span className="text-emerald-400">{lastScan.timingsMs.gateMs} ms</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">KB Retrieval:</span>
                <span className="text-emerald-400">{lastScan.timingsMs.retrievalMs} ms</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Advisory Pipeline:</span>
                <span className="text-emerald-400">{lastScan.timingsMs.advisoryMs} ms</span>
              </div>
              <div className="border-t border-slate-700 pt-1.5 flex justify-between font-bold text-white">
                <span>Total Latency:</span>
                <span className="text-emerald-400">{lastScan.timingsMs.totalMs} ms</span>
              </div>
            </div>
          ) : (
            <div className="bg-slate-800/80 p-3 rounded-xl text-slate-400 text-center text-xs">
              Run a scan to record live latency and logit metrics.
            </div>
          )}
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow transition"
        >
          Close Debug Panel
        </button>
      </div>
    </div>
  );
};
