import React from 'react';
import { GateReport, QualityReport } from '@armagri/core';
import { AlertTriangle, PhoneCall, RotateCcw, HelpCircle, Lightbulb, BookOpen } from 'lucide-react';
import { Language, t } from '../i18n/i18n';

interface ReferViewProps {
  gateReport: GateReport;
  qualityReport?: QualityReport;
  onRetake: () => void;
  lang: Language;
  onViewAdvisory?: (crop?: string) => void;
}

export const ReferView: React.FC<ReferViewProps> = ({
  gateReport,
  qualityReport,
  onRetake,
  lang,
  onViewAdvisory,
}) => {
  return (
    <div data-testid="refer-view" className="max-w-md mx-auto p-4 space-y-4 pb-28">
      {/* Alert Header */}
      <div className="bg-amber-50 border border-amber-300 p-5 rounded-2xl shadow-sm text-center space-y-3">
        <div className="w-14 h-14 mx-auto bg-amber-100 rounded-2xl flex items-center justify-center text-amber-700 shadow-inner">
          <AlertTriangle className="w-8 h-8" />
        </div>

        <div>
          <h2 className="text-xl font-extrabold text-amber-950">{t('refer.title', lang)}</h2>
          <p className="text-xs text-amber-800 mt-1 leading-relaxed">{t('refer.sub', lang)}</p>
        </div>
      </div>

      {/* Gate Reasons */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
          <HelpCircle className="w-4 h-4 text-slate-500" />
          {t('refer.reasons', lang)}
        </h3>
        <ul className="space-y-1.5 text-xs text-slate-700">
          {(lang === 'ta' ? gateReport.reasonsTa : gateReport.reasons).map((reason: string, idx: number) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="text-amber-600 font-bold">•</span>
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Possible Unconfirmed Diagnoses / Advisory Possibilities */}
      {gateReport.topPossibilities && gateReport.topPossibilities.length > 0 && (
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-2.5">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            {t('refer.top_matches', lang)}
          </h3>
          <div className="space-y-2">
            {gateReport.topPossibilities.map((p: any, idx: number) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-800 block">{p.label}</span>
                  <span className="text-[10px] text-slate-500">{p.crop}</span>
                </div>
                {p.confidence === 0 ? (
                  <span className="font-semibold text-blue-800 bg-blue-100 border border-blue-200 px-2 py-0.5 rounded text-[10px]">
                    {lang === 'ta' ? 'வழிகாட்டல்' : 'Advisory Guide'}
                  </span>
                ) : (
                  <span className="font-mono font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                    {Math.round(p.confidence * 100)}% match
                  </span>
                )}
              </div>
            ))}
          </div>
          <p className="text-[11px] text-amber-800 italic font-medium">
            ⚠️ {lang === 'ta' ? 'அலுவலர் உறுதிப்படுத்தும் வரை ரசாயன மருந்துகளை தெளிக்க வேண்டாம்.' : 'Never apply chemical treatments without officer verification.'}
          </p>
        </div>
      )}

      {/* Retake Tips */}
      <div className="bg-emerald-50/70 border border-emerald-200 p-4 rounded-2xl space-y-2 text-xs text-emerald-950">
        <h3 className="font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5 text-emerald-800">
          <Lightbulb className="w-4 h-4 text-emerald-600" />
          {t('capture.tips_title', lang)}
        </h3>
        <ul className="space-y-1.5 text-[11px] text-emerald-900">
          <li>🌿 {t('capture.tip_single_leaf', lang)}</li>
          <li>☀️ {t('capture.tip_daylight', lang)}</li>
          <li>🖐️ {t('capture.tip_steady', lang)}</li>
        </ul>
      </div>

      {/* Official Help Link: Kisan Call Centre */}
      <div className="bg-blue-50 border border-blue-200 p-4 rounded-2xl text-center space-y-2">
        <div className="flex items-center justify-center gap-1.5 text-blue-900 font-bold text-xs uppercase tracking-wider">
          <PhoneCall className="w-4 h-4 text-blue-700" />
          <span>{t('help.kcc_title', lang)}</span>
        </div>
        <a
          href="tel:18001801551"
          className="text-xl font-extrabold text-blue-950 font-mono tracking-wider block hover:underline"
        >
          1800-180-1551
        </a>
        <p className="text-[11px] text-blue-800">{t('help.kcc_hours', lang)}</p>
      </div>

      {/* Actions: View Advisory & Retake */}
      <div className="pt-2 space-y-2.5">
        {onViewAdvisory && (
          <button
            onClick={() => onViewAdvisory(gateReport.topPossibilities?.[0]?.crop)}
            className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-extrabold text-sm py-3.5 px-6 rounded-2xl shadow-md flex items-center justify-center space-x-2 transition active:scale-98"
            style={{ minHeight: '48px' }}
          >
            <BookOpen className="w-5 h-5" />
            <span>
              {lang === 'ta'
                ? '📖 சான்றளிக்கப்பட்ட பயிர் ஆலோசனைக் கையேடு'
                : '📖 Open Certified Crop Advisory Guide'}
            </span>
          </button>
        )}

        <button
          onClick={onRetake}
          data-testid="retake-btn"
          className="w-full bg-agri-600 hover:bg-agri-700 active:bg-agri-800 text-white font-extrabold text-base py-4 px-6 rounded-2xl shadow-lg flex items-center justify-center space-x-2 transition active:scale-98"
          style={{ minHeight: '52px' }}
        >
          <RotateCcw className="w-5 h-5" />
          <span>{t('refer.retake_button', lang)}</span>
        </button>
      </div>
    </div>
  );
};
