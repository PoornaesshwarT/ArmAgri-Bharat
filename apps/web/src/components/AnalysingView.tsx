import React from 'react';
import { Loader2, CheckCircle2 } from 'lucide-react';

interface AnalysingViewProps {
  stage: string;
  percent: number;
  streamingToken?: string;
  thumbnailUrl?: string;
  lang: 'en' | 'ta';
}

const STAGES = [
  { key: 'quality', labelEn: 'Image Quality & Sharpness Check', labelTa: 'படத்தரம் & மங்கலின்மை ஆய்வு' },
  { key: 'vision', labelEn: 'MobileNetV3 Vision Classifier', labelTa: 'பயிர் நோய் மாதிரி கணிப்பு' },
  { key: 'severity', labelEn: 'HSV/Lab Lesion Segmentation', labelTa: 'புள்ளி சேதவிகிதம் கணக்கீடு' },
  { key: 'gate', labelEn: 'Uncertainty & Safety Gate', labelTa: 'பாதுகாப்பு & உறுதிப்பரிசோதனை' },
  { key: 'kb', labelEn: 'Knowledge Retrieval & Advisory', labelTa: 'விவசாய ஆலோசனை தயாரிப்பு' },
];

export const AnalysingView: React.FC<AnalysingViewProps> = ({
  stage,
  percent,
  streamingToken,
  thumbnailUrl,
  lang,
}) => {
  return (
    <div className="max-w-md mx-auto p-6 space-y-6 text-center">
      {/* Thumbnail with scanning effect */}
      <div className="relative w-36 h-36 mx-auto rounded-2xl overflow-hidden shadow-lg border-2 border-agri-500 bg-slate-900">
        {thumbnailUrl && (
          <img
            src={thumbnailUrl}
            alt="Leaf preview"
            className="w-full h-full object-cover opacity-80"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-agri-400/30 to-transparent animate-pulse" />
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="w-10 h-10 text-white animate-spin drop-shadow" />
        </div>
      </div>

      <div>
        <h2 className="text-xl font-bold text-slate-900">
          {lang === 'ta' ? 'இலை பகுப்பாய்வு செய்யப்படுகிறது...' : 'Analysing Leaf Sample...'}
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          {lang === 'ta' ? 'சாதனத்திற்குள்ளேயே முழுமையான ஆய்வு நடக்கிறது' : 'Running entirely on-device at edge'}
        </p>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1">
        <div className="flex justify-between text-xs font-semibold text-agri-800">
          <span className="truncate max-w-[80%] text-left">{stage}</span>
          <span>{percent}%</span>
        </div>
        <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-agri-600 rounded-full transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      {/* Step Checklist */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 text-left space-y-3">
        {STAGES.map((s, idx) => {
          const stepPercent = (idx + 1) * 20;
          const isDone = percent >= stepPercent;
          const isCurrent = percent >= stepPercent - 20 && percent < stepPercent;

          return (
            <div key={s.key} className="flex items-center space-x-3 text-xs">
              {isDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : isCurrent ? (
                <Loader2 className="w-4 h-4 text-agri-600 animate-spin shrink-0" />
              ) : (
                <div className="w-4 h-4 rounded-full border-2 border-slate-300 shrink-0" />
              )}
              <span
                className={`font-medium ${
                  isDone
                    ? 'text-slate-800 font-semibold'
                    : isCurrent
                    ? 'text-agri-700 font-bold'
                    : 'text-slate-400'
                }`}
              >
                {lang === 'ta' ? s.labelTa : s.labelEn}
              </span>
            </div>
          );
        })}
      </div>

      {/* Streaming tokens preview if generating */}
      {streamingToken && (
        <div className="bg-slate-900 text-emerald-400 font-mono text-xs p-3 rounded-xl text-left shadow-inner overflow-hidden max-h-24">
          <p className="text-[10px] text-slate-400 mb-1">Llama 3.2 Token Stream:</p>
          <div className="line-clamp-3">{streamingToken}</div>
        </div>
      )}
    </div>
  );
};

