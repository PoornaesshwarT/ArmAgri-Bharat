import React, { useState, useRef, useEffect } from 'react';
import {
  FullScanResult,
  buildLocalizedAdvisory,
  TtsEngine,
} from '@armagri/core';
import {
  Volume2,
  VolumeX,
  Layers,
  Sparkles,
  BookmarkCheck,
  Send,
  RotateCcw,
  ShieldAlert,
  Clock,
  Calendar,
  AlertOctagon,
} from 'lucide-react';
import { Language, t } from '../i18n/i18n';

interface ResultViewProps {
  scanResult: FullScanResult;
  originalDataUrl?: string;
  ttsEngine: TtsEngine;
  lang: Language;
  onSaveToCrop: () => void;
  onAskExpert: () => void;
  onNewScan: () => void;
}

export const ResultView: React.FC<ResultViewProps> = ({
  scanResult,
  originalDataUrl,
  ttsEngine,
  lang,
  onSaveToCrop,
  onAskExpert,
  onNewScan,
}) => {
  const [showOverlay, setShowOverlay] = useState(true);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);

  const { vision, severity, advisory, retrievedFacts } = scanResult;

  // Localized advisory facts
  const localizedView = retrievedFacts
    ? buildLocalizedAdvisory(
        retrievedFacts,
        advisory?.actionIds || [],
        advisory?.summary || '',
        advisory?.urgency || 'medium',
        lang
      )
    : null;

  // Render lesion mask overlay
  useEffect(() => {
    if (showOverlay && severity?.overlayData && overlayCanvasRef.current) {
      const { width, height, data } = severity.overlayData;
      const canvas = overlayCanvasRef.current;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const imgData = ctx.createImageData(width, height);
        imgData.data.set(data);
        ctx.putImageData(imgData, 0, 0);
      }
    }
  }, [showOverlay, severity]);

  const handleToggleAudio = async () => {
    if (isPlayingAudio) {
      ttsEngine.stop();
      setIsPlayingAudio(false);
    } else {
      setIsPlayingAudio(true);
      const textToSpeak = localizedView
        ? `${localizedView.diseaseName}. ${localizedView.summary}. ${localizedView.actions
            .map((a: any) => a.title)
            .join('. ')}`
        : 'Diagnosis complete.';

      await ttsEngine.speak(textToSpeak, lang);
      setIsPlayingAudio(false);
    }
  };

  const handleSave = () => {
    onSaveToCrop();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const getSeverityBadge = () => {
    const band = severity?.band || 'MILD';
    if (band === 'SEVERE') {
      return {
        bg: 'bg-red-100 text-red-800 border-red-300',
        label: `${t('result.severe', lang)} (${severity?.severityPercent}%)`,
      };
    } else if (band === 'MODERATE') {
      return {
        bg: 'bg-amber-100 text-amber-800 border-amber-300',
        label: `${t('result.moderate', lang)} (${severity?.severityPercent}%)`,
      };
    }
    return {
      bg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      label: `${t('result.mild', lang)} (${severity?.severityPercent}%)`,
    };
  };

  const badge = getSeverityBadge();

  // Categorize actions into "Today", "This Week", and "Avoid"
  const actions = localizedView?.actions || [];
  const actionToday = actions.filter((a) => a.category === 'chemical' || a.category === 'biological');
  const actionThisWeek = actions.filter((a) => a.category === 'cultural');

  return (
    <div data-testid="result-view" className="max-w-md mx-auto p-4 space-y-4 pb-28">
      {/* Top Diagnosis Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Lesion Overlay & Original Image Viewer */}
        <div className="relative aspect-[4/3] bg-slate-900 flex items-center justify-center overflow-hidden">
          {showOverlay && severity?.overlayData ? (
            <canvas ref={overlayCanvasRef} className="w-full h-full object-contain" />
          ) : (
            originalDataUrl && (
              <img src={originalDataUrl} alt="Captured Leaf" className="w-full h-full object-contain" />
            )
          )}

          {/* Toggle Mask Pill */}
          <button
            onClick={() => setShowOverlay(!showOverlay)}
            className="absolute bottom-3 right-3 bg-black/75 hover:bg-black text-white text-[11px] font-bold px-3 py-1.5 rounded-full backdrop-blur-sm flex items-center gap-1.5 shadow-md active:scale-95 transition"
          >
            <Layers className="w-3.5 h-3.5 text-agri-400" />
            <span>{showOverlay ? t('result.hide_overlay', lang) : t('result.show_overlay', lang)}</span>
          </button>
        </div>

        {/* Diagnosis Header */}
        <div className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-agri-700 uppercase tracking-wider block">
                {localizedView?.crop || vision?.crop}
              </span>
              <h2 className="text-xl font-extrabold text-slate-900 leading-tight">
                {localizedView?.diseaseName || vision?.label}
              </h2>
            </div>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${badge.bg}`}>
              {badge.label}
            </span>
          </div>

          {/* Explainer Tag */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {(advisory as any)?.modelUsed?.includes('Llama')
                ? t('result.ai_written', lang)
                : t('result.verified_template', lang)}
            </span>
            <span className="text-[10px] text-slate-400">
              {t('common.source_disclaimer', lang)}
            </span>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
            {localizedView?.summary || advisory?.summary}
          </p>
        </div>
      </div>

      {/* Action Buttons: Audio & Save */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={handleToggleAudio}
          className={`py-3 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition ${
            isPlayingAudio
              ? 'bg-amber-100 text-amber-900 border-amber-300 animate-pulse'
              : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
          }`}
          style={{ minHeight: '48px' }}
        >
          {isPlayingAudio ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-agri-600" />}
          <span>{isPlayingAudio ? t('result.stop_audio', lang) : t('result.listen', lang)}</span>
        </button>

        <button
          onClick={handleSave}
          className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 py-3 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition"
          style={{ minHeight: '48px' }}
        >
          <BookmarkCheck className="w-4 h-4 text-emerald-600" />
          <span>{savedSuccess ? t('result.saved_success', lang) : t('result.save_crop', lang)}</span>
        </button>
      </div>

      {/* Section 1: Today Immediate Actions */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-agri-600" />
          {t('result.today', lang)}
        </h3>
        {actionToday.length === 0 ? (
          <p className="text-xs text-slate-500">{lang === 'ta' ? 'இன்று அவசர ரசாயன தெளிப்பு தேவையில்லை.' : 'No urgent spray required today.'}</p>
        ) : (
          <div className="space-y-2">
            {actionToday.map((act, idx) => (
              <div key={idx} className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 space-y-1">
                <span className="font-extrabold text-xs text-emerald-950 block">{act.title}</span>
                <p className="text-[11px] text-emerald-900">{act.description}</p>
                {act.safetyNotes && (
                  <p className="text-[10px] text-amber-800 mt-1">⚠️ {act.safetyNotes}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 2: This Week Cultural / Field Management */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
          <Calendar className="w-4 h-4 text-agri-600" />
          {t('result.this_week', lang)}
        </h3>
        {actionThisWeek.length === 0 ? (
          <p className="text-xs text-slate-500">{lang === 'ta' ? 'வழக்கமான பாசனம் மற்றும் களையெடுப்பு தொடரலாம்.' : 'Continue regular field scouting and clean irrigation.'}</p>
        ) : (
          <div className="space-y-2">
            {actionThisWeek.map((act, idx) => (
              <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <span className="font-extrabold text-xs text-slate-900 block">{act.title}</span>
                <p className="text-[11px] text-slate-600">{act.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 3: What to Avoid */}
      <div className="bg-amber-50/80 p-4 rounded-2xl border border-amber-200 shadow-sm space-y-2">
        <h3 className="text-xs font-bold text-amber-950 uppercase tracking-wider flex items-center gap-1.5">
          <AlertOctagon className="w-4 h-4 text-amber-700" />
          {t('result.avoid', lang)}
        </h3>
        <ul className="text-xs text-amber-900 space-y-1.5 pl-4 list-disc">
          <li>{lang === 'ta' ? 'அதிக தழைச்சத்து (யூரியா) இடுவதைத் தவிர்க்கவும்.' : 'Avoid heavy nitrogen top-dressing during disease spread.'}</li>
          <li>{lang === 'ta' ? 'மாலையில் இலைகளில் நீர் தேங்கும் வகையில் தெளிப்பு பாசனம் செய்ய வேண்டாம்.' : 'Avoid overhead sprinkling in late evening.'}</li>
          <li>{lang === 'ta' ? 'பாதுகாப்பு கவசம் இன்றி மருந்து தெளிக்க வேண்டாம்.' : 'Never spray chemicals without protective face mask and gloves.'}</li>
        </ul>
      </div>

      {/* Bottom Actions: Ask Expert & New Scan */}
      <div className="space-y-2 pt-2">
        <button
          onClick={onAskExpert}
          className="w-full bg-agri-600 hover:bg-agri-700 text-white font-extrabold text-sm py-3.5 px-4 rounded-xl shadow-md flex items-center justify-center gap-2 transition"
          style={{ minHeight: '48px' }}
        >
          <Send className="w-4 h-4" />
          <span>{t('result.ask_expert', lang)}</span>
        </button>

        <button
          onClick={onNewScan}
          className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs py-3 px-4 rounded-xl transition"
        >
          {t('capture.retake', lang)}
        </button>
      </div>
    </div>
  );
};
