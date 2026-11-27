import React, { useState } from 'react';
import { PhoneCall, MapPin, Send, HelpCircle, CheckCircle2, Sliders, Smartphone, Clock } from 'lucide-react';
import { TN_KVK_DIRECTORY, AskExpertCase, CapabilityProfile } from '@armagri/core';
import { Language, t } from '../i18n/i18n';

interface HelpViewProps {
  userDistrict: string;
  cases: AskExpertCase[];
  onSubmitCase: (notes: string, photoDataUrl?: string) => void;
  onOpenSettings: () => void;
  lang: Language;
}

export const HelpView: React.FC<HelpViewProps> = ({
  userDistrict,
  cases,
  onSubmitCase,
  onOpenSettings,
  lang,
}) => {
  const [activeTab, setActiveTab] = useState<'kcc' | 'kvk' | 'ask' | 'my_cases'>('kcc');
  const [caseNotes, setCaseNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const matchedKvk =
    TN_KVK_DIRECTORY.find((k) => k.district.toLowerCase() === userDistrict.toLowerCase()) ||
    TN_KVK_DIRECTORY[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseNotes.trim()) return;
    setSubmitting(true);
    onSubmitCase(caseNotes.trim());
    setCaseNotes('');
    setSubmitting(false);
    setSubmittedNotice(true);
    setTimeout(() => setSubmittedNotice(false), 4000);
  };

  return (
    <div className="max-w-md mx-auto p-4 space-y-5 pb-24">
      {/* Title & Settings Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">{t('help.title', lang)}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'ta' ? 'அரசு உதவி மையங்கள் & வேளாண் அலுவலர் தொடர்பு' : 'Govt extension helpline & officer directory'}
          </p>
        </div>
        <button
          onClick={onOpenSettings}
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition active:scale-95 flex items-center gap-1.5 text-xs font-bold"
          style={{ minHeight: '44px' }}
        >
          <Sliders className="w-4 h-4 text-agri-700" />
          <span>{lang === 'ta' ? 'அமைப்புகள்' : 'Settings'}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1 bg-slate-200/60 rounded-xl text-xs font-bold">
        <button
          onClick={() => setActiveTab('kcc')}
          className={`py-2 rounded-lg transition ${
            activeTab === 'kcc' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Kisan
        </button>
        <button
          onClick={() => setActiveTab('kvk')}
          className={`py-2 rounded-lg transition ${
            activeTab === 'kvk' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          KVK
        </button>
        <button
          onClick={() => setActiveTab('ask')}
          className={`py-2 rounded-lg transition ${
            activeTab === 'ask' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {lang === 'ta' ? 'கேள்வி' : 'Ask'}
        </button>
        <button
          onClick={() => setActiveTab('my_cases')}
          className={`py-2 rounded-lg transition ${
            activeTab === 'my_cases' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {lang === 'ta' ? 'பதில்கள்' : 'Cases'}
        </button>
      </div>

      {/* TAB 1: Kisan Call Centre */}
      {activeTab === 'kcc' && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 text-center">
          <div className="w-14 h-14 mx-auto bg-blue-100 text-blue-700 rounded-2xl flex items-center justify-center">
            <PhoneCall className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-extrabold text-base text-slate-900">{t('help.kcc_title', lang)}</h3>
            <p className="text-xs text-slate-500 mt-1">{t('help.kcc_hours', lang)}</p>
          </div>

          <a
            href="tel:18001801551"
            className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-mono font-extrabold text-lg py-4 px-6 rounded-2xl shadow-lg flex items-center justify-center gap-2 transition"
            style={{ minHeight: '52px' }}
          >
            <PhoneCall className="w-5 h-5" />
            <span>1800-180-1551</span>
          </a>

          <div className="text-left text-xs text-slate-600 bg-blue-50/70 p-3.5 rounded-xl border border-blue-100 space-y-1">
            <p>• {lang === 'ta' ? 'அனைத்து மாநில மொழிகளிலும் இலவச வேளாண் ஆலோசனை.' : 'Toll-free expert advice in Tamil, English, and regional languages.'}</p>
            <p>• {lang === 'ta' ? 'பயிர் நோய்கள், வானிலை, உர பயன்பாடு பற்றிய உடனடி விளக்கம்.' : 'Direct voice consultation on crop diseases, weather, and market prices.'}</p>
          </div>
        </div>
      )}

      {/* TAB 2: District KVK Directory */}
      {activeTab === 'kvk' && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-agri-700">
            <MapPin className="w-5 h-5" />
            <h3 className="font-extrabold text-sm text-slate-900">
              {lang === 'ta' ? `${matchedKvk.districtTa} மாவட்ட KVK` : `${matchedKvk.district} District KVK`}
            </h3>
          </div>

          <div className="text-xs text-slate-600 space-y-1.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <p className="font-bold text-slate-900">
              {lang === 'ta' ? matchedKvk.kvkNameTa : matchedKvk.kvkName}
            </p>
            <p className="text-slate-500">{matchedKvk.institution}</p>
            <p className="text-slate-500">{matchedKvk.address}</p>
          </div>

          <a
            href={`tel:${matchedKvk.phone.replace(/[^0-9]/g, '')}`}
            className="w-full bg-agri-600 hover:bg-agri-700 text-white font-extrabold text-sm py-3 px-4 rounded-xl shadow-md flex items-center justify-center gap-2 transition"
            style={{ minHeight: '48px' }}
          >
            <PhoneCall className="w-4 h-4" />
            <span>{matchedKvk.phone}</span>
          </a>
        </div>
      )}

      {/* TAB 3: Ask an Agricultural Extension Officer */}
      {activeTab === 'ask' && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900">{t('help.ask_expert_title', lang)}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{t('help.ask_expert_sub', lang)}</p>
          </div>

          {submittedNotice && (
            <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl flex items-center gap-2 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{lang === 'ta' ? 'கேள்வி அனுப்பப்பட்டது / சேமிக்கப்பட்டது!' : 'Field case queued successfully!'}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                {lang === 'ta' ? 'வயல் நிலை & உங்கள் கேள்வி' : 'Field observations & description'}
              </label>
              <textarea
                value={caseNotes}
                onChange={(e) => setCaseNotes(e.target.value)}
                placeholder={lang === 'ta' ? 'இலையின் நிறம், அறிகுறிகள் அல்லது வயல் நிலவரத்தை விவரிக்கவும்...' : 'Describe symptoms, soil moisture, spraying history...'}
                rows={4}
                className="w-full p-3 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:ring-2 focus:ring-agri-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !caseNotes.trim()}
              className="w-full bg-agri-600 hover:bg-agri-700 disabled:bg-slate-300 text-white font-extrabold text-sm py-3 px-4 rounded-xl shadow-md flex items-center justify-center gap-2 transition"
              style={{ minHeight: '48px' }}
            >
              <Send className="w-4 h-4" />
              <span>{t('help.submit_case', lang)}</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: My Submitted Cases */}
      {activeTab === 'my_cases' && (
        <div className="space-y-3">
          <h3 className="font-extrabold text-sm text-slate-900">{t('help.my_cases', lang)}</h3>
          {cases.length === 0 ? (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-400">
              {lang === 'ta' ? 'சமர்ப்பிக்கப்பட்ட கேள்விகள் ஏதுமில்லை.' : 'No cases submitted yet.'}
            </div>
          ) : (
            cases.map((c) => (
              <div key={c.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-slate-900">{c.crop} • {c.district}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      c.status === 'replied'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {c.status.toUpperCase()}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{c.farmerNotes}</p>
                {c.reply && (
                  <div className="mt-2 bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl text-xs text-emerald-950">
                    <span className="font-bold block text-emerald-800">
                      Officer {c.reply.officerName}:
                    </span>
                    <p className="mt-0.5">{c.reply.replyText}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
