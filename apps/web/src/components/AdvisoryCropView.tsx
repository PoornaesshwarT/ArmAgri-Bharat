import React, { useState } from 'react';
import { BookOpen, PhoneCall, Send, RotateCcw, ArrowLeft, Info, ChevronDown, ChevronUp, AlertCircle, ShieldAlert } from 'lucide-react';
import { getDiseasesForCrop, DiseaseInfo } from '@armagri/core';
import { Language, t } from '../i18n/i18n';

interface AdvisoryCropViewProps {
  cropId: string;
  cropNameEn: string;
  cropNameTa: string;
  cropIcon: string;
  photoDataUrl?: string;
  onAskExpert: (notes: string) => void;
  onRetake: () => void;
  lang: Language;
}

export const AdvisoryCropView: React.FC<AdvisoryCropViewProps> = ({
  cropId,
  cropNameEn,
  cropNameTa,
  cropIcon,
  photoDataUrl,
  onAskExpert,
  onRetake,
  lang,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [farmerNotes, setFarmerNotes] = useState('');
  const [caseSubmitted, setCaseSubmitted] = useState(false);

  const displayName = lang === 'ta' ? cropNameTa : cropNameEn;
  const commonDiseases: DiseaseInfo[] = getDiseasesForCrop(cropId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAskExpert(farmerNotes);
    setCaseSubmitted(true);
  };

  return (
    <div className="max-w-md mx-auto p-4 space-y-4 pb-28 min-w-0 max-w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onRetake}
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 transition active:scale-95"
          aria-label={t('common.back', lang)}
          style={{ minWidth: '48px', minHeight: '48px' }}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-extrabold text-base text-slate-900">
          {lang === 'ta' ? `${cropNameTa} ஆலோசனைக் கையேடு` : `${cropNameEn} Advisory Guide`}
        </span>
        <div className="w-12" />
      </div>

      {/* Active Crop Chip */}
      <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-2xl p-3 shadow-xs min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-2xl shrink-0">{cropIcon}</span>
          <div className="min-w-0">
            <span className="font-extrabold text-sm text-blue-950 truncate block">
              {displayName}
            </span>
            <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">
              📖 {lang === 'ta' ? 'ஆலோசனைக் கையேடு முறை' : 'Certified Advisory Mode'}
            </span>
          </div>
        </div>
        <button
          onClick={onRetake}
          className="shrink-0 text-xs font-bold text-blue-800 bg-white border border-blue-300 px-2.5 py-1 rounded-xl hover:bg-blue-100 transition active:scale-95"
        >
          {lang === 'ta' ? 'பயிர் மாற்று' : 'Change Crop'}
        </button>
      </div>

      {/* Primary Honest Notice */}
      <div className="bg-amber-50/90 border border-amber-300 p-4 rounded-2xl space-y-2 text-amber-950 shadow-sm">
        <div className="flex items-start gap-2.5">
          <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <h3 className="font-extrabold text-sm text-amber-950 leading-snug">
              {lang === 'ta'
                ? `${cropNameTa} பயிருக்கு நேரடி AI நோயறிதல் மாதிரி இன்னும் கிடைக்கவில்லை. உங்கள் புகைப்படம் பகுப்பாய்வு செய்யப்படவில்லை.`
                : `AI diagnosis isn't available for ${cropNameEn} yet. Your photo was not analysed.`}
            </h3>
            <p className="text-amber-900 text-[11px] leading-relaxed">
              {lang === 'ta'
                ? 'உங்கள் பயிருக்கு சரிபார்க்கப்பட்ட கள மாதிரி பயிற்சி பெறுகிறது. இந்த இடைவெளியில், TNAU & ICAR சான்றளிக்கப்பட்ட பொதுவான பிரச்சினைகள் மற்றும் தடுப்பு முறைகள் கீழே வழங்கப்பட்டுள்ளன.'
                : 'Certified field diagnostic models for this crop are under validation. In the meantime, standard TNAU & ICAR prevention and management guidelines are provided below.'}
            </p>
          </div>
        </div>
      </div>

      {/* Captured Photo Preview (if available) */}
      {photoDataUrl && (
        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
          <img
            src={photoDataUrl}
            alt="Leaf Photo"
            className="w-16 h-16 object-cover rounded-xl border border-slate-200 shrink-0"
          />
          <div className="min-w-0 text-xs">
            <span className="font-bold text-slate-800 block">
              {lang === 'ta' ? 'எடுக்கப்பட்ட இலைப் படம்' : 'Captured Leaf Photo'}
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {lang === 'ta'
                ? 'வேளாண் அலுவலரின் உதவிக்கு இந்த புகைப்படத்தை இணைக்கலாம்.'
                : 'You can attach this photo when contacting an extension expert.'}
            </p>
          </div>
        </div>
      )}

      {/* Common Problems of Crop (Not based on photo) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-agri-700" />
            <span>
              {lang === 'ta'
                ? `${cropNameTa} பயிரின் பொதுவான பிரச்சினைகள்`
                : `Common problems of ${cropNameEn}`}
            </span>
          </h4>
          <span className="text-[10px] text-slate-500 italic">
            {lang === 'ta' ? 'நிலையான வழிகாட்டல்' : 'Standard agronomic guide'}
          </span>
        </div>

        {commonDiseases.length === 0 ? (
          <div className="bg-white p-4 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
            {lang === 'ta'
              ? 'இந்த பயிருக்கான தரவுகள் சேர்க்கப்பட்டு வருகின்றன.'
              : 'Knowledge base entries for this crop are being compiled.'}
          </div>
        ) : (
          <div className="space-y-2">
            {commonDiseases.map((d) => {
              const isExpanded = expandedId === d.id;
              return (
                <div
                  key={d.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition"
                >
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : d.id)}
                    className="w-full p-3.5 text-left flex items-start justify-between gap-2 hover:bg-slate-50 transition"
                  >
                    <div className="min-w-0">
                      <span className="font-extrabold text-xs text-slate-900 block leading-snug">
                        {lang === 'ta' ? d.nameTa : d.nameEn}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {lang === 'ta' ? d.cropTa : d.crop}
                      </span>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="px-3.5 pb-3.5 pt-1 border-t border-slate-100 space-y-2 text-xs text-slate-700">
                      {/* Description */}
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        {lang === 'ta' ? d.descriptionTa : d.descriptionEn}
                      </p>

                      {/* Symptoms */}
                      <div>
                        <span className="font-bold text-[11px] text-slate-800 uppercase tracking-wider block">
                          {lang === 'ta' ? 'அறிகுறிகள்' : 'Symptoms'}:
                        </span>
                        <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600 mt-1">
                          {(lang === 'ta' ? d.symptomsTa : d.symptomsEn).map((sym: string, idx: number) => (
                            <li key={idx}>{sym}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Recommended Cultural Advisory */}
                      {d.summaryTemplatesEn && (
                        <div>
                          <span className="font-bold text-[11px] text-slate-800 uppercase tracking-wider block">
                            {lang === 'ta' ? 'பரிந்துரைக்கப்பட்ட மேலாண்மை' : 'Standard Advisory'}:
                          </span>
                          <p className="text-[11px] text-slate-600 mt-1 bg-slate-50 p-2 rounded-lg border border-slate-200">
                            {lang === 'ta'
                              ? d.summaryTemplatesTa?.['MILD'] || d.summaryTemplatesTa?.['MODERATE']
                              : d.summaryTemplatesEn?.['MILD'] || d.summaryTemplatesEn?.['MODERATE']}
                          </p>
                        </div>
                      )}

                      <div className="pt-1 text-[10px] text-amber-800 bg-amber-50 p-2 rounded-xl border border-amber-200 leading-snug">
                        ⚠️ {lang === 'ta'
                          ? 'ரசாயன மருந்துகளை வேளாண் அலுவலரின் பரிந்துரையின்றி பயன்படுத்த வேண்டாம்.'
                          : 'Do not spray chemical fungicides/pesticides without agricultural officer confirmation.'}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Official Help Link: Kisan Call Centre */}
      <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl text-center space-y-2">
        <div className="flex items-center justify-center gap-1.5 text-emerald-900 font-bold text-xs uppercase tracking-wider">
          <PhoneCall className="w-4 h-4 text-emerald-700" />
          <span>{lang === 'ta' ? 'கிசான் அழைப்பு மையம் (கட்டணமில்லா சேவை)' : 'Kisan Call Centre (Toll-Free)'}</span>
        </div>
        <a
          href="tel:18001801551"
          className="text-xl font-extrabold text-emerald-950 font-mono tracking-wider block hover:underline"
        >
          1800-180-1551
        </a>
        <p className="text-[11px] text-emerald-800">
          {lang === 'ta' ? 'காலை 6 மணி முதல் இரவு 10 மணி வரை (அனைத்து நாட்களும்)' : '6:00 AM to 10:00 PM (All 7 Days)'}
        </p>
      </div>

      {/* Ask an Expert Case Form (with attached photo) */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
          <Send className="w-4 h-4 text-agri-600" />
          <span>{lang === 'ta' ? 'வேளாண் வல்லுநரிடம் உதவி கோரவும்' : 'Ask an Agricultural Expert'}</span>
        </h4>

        {caseSubmitted ? (
          <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl text-center text-xs text-emerald-950 space-y-1">
            <p className="font-bold">
              {lang === 'ta' ? '✓ உங்கள் கேள்வி பதிவு செய்யப்பட்டது!' : '✓ Your inquiry has been queued!'}
            </p>
            <p className="text-[11px] text-emerald-800">
              {lang === 'ta'
                ? 'உங்கள் மாவட்ட KVK அல்லது விரிவாக்க மையத்திற்கு அனுப்பப்படும்.'
                : 'Will sync to your local KVK or extension officer when online.'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-2.5">
            <textarea
              value={farmerNotes}
              onChange={(e) => setFarmerNotes(e.target.value)}
              placeholder={
                lang === 'ta'
                  ? 'இலையில் என்ன அறிகுறிகள் உள்ளன? (எ.கா. மஞ்சள் நிற புள்ளிகள், காய்ந்து போதல்)...'
                  : 'Describe symptoms observed in your field (e.g. yellow spots, drying tips)...'
              }
              rows={3}
              className="w-full p-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-agri-500 focus:outline-none"
            />
            {photoDataUrl && (
              <div className="text-[11px] text-slate-600 flex items-center gap-1.5 font-medium">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>{lang === 'ta' ? 'எடுக்கப்பட்ட புகைப்படம் இணைக்கப்பட்டுள்ளது' : 'Photo will be attached with inquiry'}</span>
              </div>
            )}
            <button
              type="submit"
              className="w-full py-3 px-4 bg-agri-600 hover:bg-agri-700 text-white font-extrabold text-xs rounded-xl shadow transition active:scale-98"
            >
              {lang === 'ta' ? 'கேள்வியை சமர்ப்பிக்கவும்' : 'Submit Expert Inquiry'}
            </button>
          </form>
        )}
      </div>

      {/* Retake Button */}
      <div className="pt-1">
        <button
          onClick={onRetake}
          className="w-full bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-800 font-extrabold text-sm py-3.5 px-6 rounded-2xl transition flex items-center justify-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{lang === 'ta' ? 'வேறு பயிரை ஆய்வு செய்' : 'Scan Another Crop'}</span>
        </button>
      </div>
    </div>
  );
};
