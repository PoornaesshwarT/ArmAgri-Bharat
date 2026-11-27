import React from 'react';
import { AlertCircle, RotateCcw, Home, HelpCircle } from 'lucide-react';
import { Language, t } from '../i18n/i18n';

interface ErrorViewProps {
  errorMessage?: string;
  onRetry: () => void;
  onHome: () => void;
  lang: Language;
}

export const ErrorView: React.FC<ErrorViewProps> = ({
  errorMessage,
  onRetry,
  onHome,
  lang,
}) => {
  return (
    <div className="max-w-md mx-auto p-4 space-y-4 pb-28 min-w-0 max-w-full">
      {/* Alert Header */}
      <div className="bg-rose-50 border border-rose-300 p-5 rounded-2xl shadow-sm text-center space-y-3">
        <div className="w-14 h-14 mx-auto bg-rose-100 rounded-2xl flex items-center justify-center text-rose-700 shadow-inner">
          <AlertCircle className="w-8 h-8" />
        </div>

        <div>
          <h2 className="text-xl font-extrabold text-rose-950">
            {lang === 'ta' ? 'ஏதோ தவறு நடந்துவிட்டது, மீண்டும் முயற்சிக்கவும்' : 'Something went wrong, please try again'}
          </h2>
          <p className="text-xs text-rose-800 mt-1 leading-relaxed">
            {lang === 'ta'
              ? 'படத்தை பகுப்பாய்வு செய்வதில் அல்லது மாதிரியை இயக்குவதில் தொழில்நுட்ப பிழை ஏற்பட்டது.'
              : 'An unexpected issue occurred while processing the image or loading the on-device vision model.'}
          </p>
        </div>
      </div>

      {/* Technical Detail for Transparency */}
      {errorMessage && (
        <div className="bg-slate-100 p-3 rounded-xl border border-slate-200 text-left font-mono text-[10px] text-slate-700 break-all">
          <span className="font-bold text-slate-900 block mb-1">Details:</span>
          {errorMessage}
        </div>
      )}

      {/* Helpful Tips */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2 text-xs text-slate-700">
        <h4 className="font-bold uppercase tracking-wider text-[11px] text-slate-900 flex items-center gap-1.5">
          <HelpCircle className="w-4 h-4 text-agri-600" />
          {lang === 'ta' ? 'பரிந்துரைகள்' : 'Recommendations'}
        </h4>
        <ul className="space-y-1.5 text-[11px] list-disc pl-4 text-slate-600">
          <li>{lang === 'ta' ? 'கேமராவை மீண்டும் இயக்கி புதிய படம் எடுக்கவும்.' : 'Launch camera again and photograph a fresh leaf in good lighting.'}</li>
          <li>{lang === 'ta' ? 'கேலரியில் இருந்து வேறு தெளிவான புகைப்படத்தை தேர்வு செய்யவும்.' : 'Or select another clear leaf image from your device gallery.'}</li>
        </ul>
      </div>

      {/* Action Buttons */}
      <div className="pt-2 space-y-2.5">
        <button
          onClick={onRetry}
          className="w-full bg-agri-600 hover:bg-agri-700 active:bg-agri-800 text-white font-extrabold text-base py-4 px-6 rounded-2xl shadow-lg flex items-center justify-center space-x-2 transition active:scale-98"
          style={{ minHeight: '52px' }}
        >
          <RotateCcw className="w-5 h-5" />
          <span>{lang === 'ta' ? '🔄 மீண்டும் முயற்சி செய்' : '🔄 Try Again / Retry Scan'}</span>
        </button>

        <button
          onClick={onHome}
          className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm py-3.5 px-6 rounded-2xl transition flex items-center justify-center space-x-2"
        >
          <Home className="w-4 h-4" />
          <span>{lang === 'ta' ? 'முகப்புக்குச் செல்' : 'Return to Home'}</span>
        </button>
      </div>
    </div>
  );
};
