import React from 'react';
import { Cpu, ShieldCheck } from 'lucide-react';
import { LlamaModelSize } from '../engines/WebLlmEngine';

interface SplashViewProps {
  progress: number;
  statusText: string;
  modelSize: LlamaModelSize;
  onSelectModelSize: (size: LlamaModelSize) => void;
  onContinue: () => void;
  lang: 'en' | 'ta';
}

export const SplashView: React.FC<SplashViewProps> = ({
  progress,
  statusText,
  modelSize,
  onSelectModelSize,
  onContinue,
  lang,
}) => {
  return (
    <div className="min-h-[85vh] flex flex-col items-center justify-between p-6 max-w-md mx-auto text-center">
      <div className="pt-8">
        <div className="w-24 h-24 mx-auto rounded-3xl bg-gradient-to-tr from-agri-700 to-agri-500 shadow-xl flex items-center justify-center text-5xl mb-4 border-4 border-white">
          🌿
        </div>
        <h1 className="text-3xl font-extrabold text-agri-950 tracking-tight">
          ArmAgri
        </h1>
        <p className="text-sm font-medium text-agri-700 mt-1">
          {lang === 'ta'
            ? 'முழு ஆஃப்லைன் பயிர் நோய் கண்டறிதல் & ஆலோசனை'
            : 'Zero-Cloud Offline Plant Disease Diagnostic & Safety Advisory'}
        </p>

        <div className="mt-4 flex items-center justify-center space-x-2 text-xs font-semibold text-agri-800 bg-agri-100 px-3 py-1.5 rounded-full inline-flex">
          <ShieldCheck className="w-4 h-4 text-agri-700" />
          <span>{lang === 'ta' ? 'TNAU & ICAR பாதுகாப்பு வழிகாட்டல்' : 'TNAU & ICAR IPM Certified KB'}</span>
        </div>
      </div>

      {/* Progress & Model Setup */}
      <div className="w-full max-w-xs space-y-4 my-6">
        {/* Model size selector */}
        <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-200 text-left">
          <label className="text-xs font-bold text-slate-700 flex items-center justify-between mb-2">
            <span className="flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 text-agri-600" />
              {lang === 'ta' ? 'ஆலோசனை மாடல் அளவு' : 'Advisory Llama Size'}
            </span>
            <span className="text-[10px] text-slate-400 font-normal">Offline Cache</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onSelectModelSize('1B')}
              className={`py-2 px-3 text-xs font-bold rounded-lg border transition ${
                modelSize === '1B'
                  ? 'bg-agri-600 text-white border-agri-600 shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Llama 3.2 1B
              <span className="block text-[10px] font-normal opacity-90">Default (Fast)</span>
            </button>
            <button
              onClick={() => onSelectModelSize('3B')}
              className={`py-2 px-3 text-xs font-bold rounded-lg border transition ${
                modelSize === '3B'
                  ? 'bg-agri-600 text-white border-agri-600 shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Llama 3.2 3B
              <span className="block text-[10px] font-normal opacity-90">High Precision</span>
            </button>
          </div>
        </div>

        {/* Loading Bar */}
        <div>
          <div className="flex justify-between text-xs font-medium text-slate-600 mb-1.5">
            <span>{statusText}</span>
            <span className="font-mono font-bold text-agri-700">{progress}%</span>
          </div>
          <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden shadow-inner">
            <div
              className="h-full bg-agri-600 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <div className="w-full max-w-xs pb-4">
        <button
          onClick={onContinue}
          disabled={progress < 50}
          className={`w-full py-4 rounded-xl font-bold text-base shadow-lg transition active:scale-95 ${
            progress >= 50
              ? 'bg-agri-600 hover:bg-agri-700 text-white shadow-agri-600/30 cursor-pointer'
              : 'bg-slate-300 text-slate-500 cursor-not-allowed'
          }`}
        >
          {lang === 'ta' ? 'தொடங்குக' : 'Launch ArmAgri'}
        </button>
        <p className="text-[11px] text-slate-500 mt-2">
          {lang === 'ta'
            ? 'அனைத்து தரவுகளும் உங்கள் சாதனத்திலேயே சேமிக்கப்படும்'
            : 'Zero telemetry. 100% runs inside device browser.'}
        </p>
      </div>
    </div>
  );
};

