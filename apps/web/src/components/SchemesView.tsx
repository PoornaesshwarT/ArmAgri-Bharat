import React, { useState } from 'react';
import { Landmark, PhoneCall, ExternalLink, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';
import { OFFICIAL_GOV_SCHEMES, GovScheme } from '@armagri/core';
import { Language, t } from '../i18n/i18n';

interface SchemesViewProps {
  lang: Language;
}

export const SchemesView: React.FC<SchemesViewProps> = ({ lang }) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>('pm-kisan');

  const categories = [
    { id: 'all', labelEn: 'All Schemes', labelTa: 'அனைத்து திட்டங்கள்' },
    { id: 'financial', labelEn: 'Income Support', labelTa: 'நிதி உதவி' },
    { id: 'insurance', labelEn: 'Crop Insurance', labelTa: 'பயிர் காப்பீடு' },
    { id: 'credit', labelEn: 'Loan & Credit', labelTa: 'சாகுபடி கடன்' },
    { id: 'inputs', labelEn: 'Soil & Inputs', labelTa: 'மண் வளம்' },
    { id: 'state', labelEn: 'Tamil Nadu State', labelTa: 'தமிழ்நாடு அரசு' },
  ];

  const filteredSchemes = OFFICIAL_GOV_SCHEMES.filter(
    (s) => activeCategory === 'all' || s.category === activeCategory
  );

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="max-w-md mx-auto p-4 space-y-5 pb-24 min-w-0 max-w-full w-full overflow-hidden">
      {/* Header */}
      <div className="min-w-0">
        <h2 className="text-xl font-extrabold text-slate-900 truncate">{t('schemes.title', lang)}</h2>
        <p className="text-xs text-slate-500 mt-0.5">{t('schemes.sub', lang)}</p>
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveCategory(c.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
              activeCategory === c.id ? 'bg-agri-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {lang === 'ta' ? c.labelTa : c.labelEn}
          </button>
        ))}
      </div>

      {/* Schemes Accordion List */}
      <div className="space-y-3">
        {filteredSchemes.map((scheme) => {
          const isExpanded = expandedId === scheme.id;
          return (
            <div
              key={scheme.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition"
            >
              <div
                onClick={() => toggleExpand(scheme.id)}
                className="p-4 cursor-pointer hover:bg-slate-50 flex items-start justify-between gap-2"
              >
                <div>
                  <span className="text-[10px] font-bold text-agri-700 uppercase tracking-wider block">
                    {scheme.category.toUpperCase()} • Verified Nov 2026
                  </span>
                  <h3 className="font-extrabold text-sm text-slate-900 leading-snug">
                    {lang === 'ta' ? scheme.nameTa : scheme.nameEn}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {lang === 'ta' ? scheme.taglineTa : scheme.taglineEn}
                  </p>
                </div>
                <div className="p-1 text-slate-400">
                  {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {isExpanded && (
                <div className="px-4 pb-4 pt-1 border-t border-slate-100 space-y-3 text-xs text-slate-700">
                  <div>
                    <h4 className="font-extrabold text-slate-900 mb-1">{t('schemes.benefits', lang)}</h4>
                    <p className="text-slate-600 leading-relaxed">
                      {lang === 'ta' ? scheme.benefitsTa : scheme.benefitsEn}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-extrabold text-slate-900 mb-1">{t('schemes.eligibility', lang)}</h4>
                    <ul className="list-disc pl-4 space-y-1 text-slate-600">
                      {(lang === 'ta' ? scheme.eligibilityTa : scheme.eligibilityEn).map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-extrabold text-slate-900 mb-1">{t('schemes.how_to_apply', lang)}</h4>
                    <p className="text-slate-600 leading-relaxed">
                      {lang === 'ta' ? scheme.howToApplyTa : scheme.howToApplyEn}
                    </p>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row gap-2">
                    <a
                      href={`tel:${scheme.helpline.split(' ')[0]}`}
                      className="flex-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-extrabold py-2.5 px-3 rounded-xl border border-emerald-200 flex items-center justify-center gap-1.5 transition text-center"
                    >
                      <PhoneCall className="w-4 h-4 text-emerald-600" />
                      <span>{scheme.helpline.split(' ')[0]}</span>
                    </a>
                    <a
                      href={scheme.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 bg-agri-600 hover:bg-agri-700 text-white font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition text-center"
                    >
                      <span>{t('schemes.open_portal', lang)}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
