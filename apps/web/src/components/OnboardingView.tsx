import React, { useState, useMemo } from 'react';
import { Check, ShieldCheck, Sprout, HardDrive, ArrowRight, Sparkles, MapPin, Search } from 'lucide-react';
import { UserProfile, FarmPlot, CROPS_CATALOG } from '@armagri/core';
import { Language, t } from '../i18n/i18n';

interface OnboardingViewProps {
  onComplete: (profile: Partial<UserProfile>) => void;
  lang: Language;
  onSetLang: (lang: Language) => void;
}

const TN_DISTRICTS = [
  'Coimbatore',
  'Madurai',
  'Thanjavur',
  'Dindigul',
  'Salem',
  'Tiruchirappalli',
  'Cuddalore',
  'Tirunelveli',
  'Vellore',
  'Kancheepuram',
  'Erode',
  'Tiruppur',
  'Theni',
  'Virudhunagar',
  'Namakkal',
  'Dharmapuri',
  'Krishnagiri',
  'Villupuram',
  'Nagapattinam',
  'Tiruvarur',
  'Pudukkottai',
  'Sivaganga',
  'Ramanathapuram',
  'Thoothukudi',
  'Kanniyakumari',
  'Nilgiris',
  'Other District / State',
];

const CROP_TIERS: Record<string, 'VERIFIED' | 'BETA' | 'ADVISORY'> = {
  rice: 'VERIFIED',
  tomato: 'VERIFIED',
  potato: 'VERIFIED',
  sugarcane: 'BETA',
  groundnut: 'BETA',
  cotton: 'BETA',
  maize: 'BETA',
};

const CATEGORIES = [
  { id: 'all', nameEn: 'All Crops', nameTa: 'அனைத்து பயிர்கள்' },
  { id: 'cereals', nameEn: 'Cereals', nameTa: 'தானியங்கள்' },
  { id: 'pulses_oilseeds', nameEn: 'Pulses & Oilseeds', nameTa: 'பருப்பு & எண்ணெய்வித்து' },
  { id: 'cash_crops', nameEn: 'Cash Crops', nameTa: 'பணப்பயிர்கள்' },
  { id: 'vegetables', nameEn: 'Vegetables', nameTa: 'காய்கறிகள்' },
  { id: 'fruits_plantation', nameEn: 'Fruits & Plantation', nameTa: 'பழங்கள் & தோட்டம்' },
];

function normalizeCategory(cat?: string): string {
  if (!cat) return 'cereals';
  if (cat === 'cereals' || cat === 'millets') return 'cereals';
  if (cat === 'pulses' || cat === 'oilseeds' || cat === 'pulses_oilseeds') return 'pulses_oilseeds';
  if (cat === 'cash_crops' || cat === 'commercial') return 'cash_crops';
  if (cat === 'vegetables') return 'vegetables';
  if (cat === 'fruits' || cat === 'plantation' || cat === 'fruits_plantation') return 'fruits_plantation';
  return 'cereals';
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({ onComplete, lang, onSetLang }) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedDistrict, setSelectedDistrict] = useState('Coimbatore');
  const [selectedCrops, setSelectedCrops] = useState<string[]>(['rice', 'tomato', 'potato']);
  const [cropSearch, setCropSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [aiHelperOptIn, setAiHelperOptIn] = useState(false);
  const [storagePersisted, setStoragePersisted] = useState(false);

  const cropsCatalog = (CROPS_CATALOG || []) as Array<{
    id: string;
    nameEn: string;
    nameTa: string;
    icon: string;
    category: string;
    season?: string;
  }>;

  const filteredCrops = useMemo(() => {
    return cropsCatalog.filter((c) => {
      const normCat = normalizeCategory(c.category);
      if (activeCategory !== 'all' && normCat !== activeCategory) {
        return false;
      }
      if (cropSearch.trim()) {
        const query = cropSearch.toLowerCase().trim();
        const matchEn = c.nameEn.toLowerCase().includes(query);
        const matchTa = c.nameTa.includes(query);
        const matchId = c.id.toLowerCase().includes(query);
        return matchEn || matchTa || matchId;
      }
      return true;
    });
  }, [cropsCatalog, activeCategory, cropSearch]);

  const toggleCrop = (id: string) => {
    setSelectedCrops((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const handlePersistStorage = async () => {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
      try {
        const persisted = await navigator.storage.persist();
        setStoragePersisted(persisted);
      } catch (e) {
        setStoragePersisted(true);
      }
    } else {
      setStoragePersisted(true);
    }
  };

  const handleFinish = () => {
    // Generate initial plots for each selected crop
    const generatedPlots: FarmPlot[] = selectedCrops.map((cId, idx) => {
      const cObj = cropsCatalog.find((c) => c.id === cId || c.nameEn.toLowerCase() === cId.toLowerCase());
      return {
        id: `plot_${Date.now()}_${idx}`,
        cropId: cObj?.id || cId.toLowerCase(),
        cropName: cObj?.nameEn || cId,
        cropNameTa: cObj?.nameTa || (cId === 'rice' ? 'நெல்' : cId === 'tomato' ? 'தக்காளி' : 'உருளை'),
        areaAcres: 1.5,
        sowingDate: new Date(Date.now() - (idx * 25 + 10) * 86400000).toISOString().split('T')[0],
        irrigationType: 'drip',
        soilType: 'red_loam',
      };
    });

    onComplete({
      language: lang,
      district: selectedDistrict,
      selectedCrops,
      plots: generatedPlots,
      aiHelperOptIn,
      onboarded: true,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between max-w-md mx-auto p-5">
      {/* Step Indicators */}
      <div className="pt-2">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-bold text-agri-700 uppercase tracking-wider">
            {lang === 'ta' ? `படிநிலை ${step} / 4` : `Step ${step} of 4`}
          </span>
          <div className="flex space-x-1.5">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`w-6 h-1.5 rounded-full transition-all ${
                  s === step ? 'bg-agri-600 w-8' : s < step ? 'bg-agri-400' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
        </div>

        {/* STEP 1: Language */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">{t('onboarding.step1_title', lang)}</h2>
              <p className="text-xs text-slate-600 mt-1">{t('onboarding.step1_sub', lang)}</p>
            </div>

            <div className="grid grid-cols-1 gap-3 pt-2">
              <button
                onClick={() => onSetLang('ta')}
                className={`p-4 rounded-2xl border-2 text-left transition flex items-center justify-between ${
                  lang === 'ta'
                    ? 'border-agri-600 bg-agri-50/70 shadow-sm'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
                style={{ minHeight: '64px' }}
              >
                <div>
                  <span className="text-lg font-extrabold text-slate-900 block">தமிழ் (Tamil)</span>
                  <span className="text-xs text-slate-500">விவசாய வழிகாட்டல்கள் தமிழில்</span>
                </div>
                {lang === 'ta' && <Check className="w-6 h-6 text-agri-600" />}
              </button>

              <button
                onClick={() => onSetLang('en')}
                className={`p-4 rounded-2xl border-2 text-left transition flex items-center justify-between ${
                  lang === 'en'
                    ? 'border-agri-600 bg-agri-50/70 shadow-sm'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
                style={{ minHeight: '64px' }}
              >
                <div>
                  <span className="text-lg font-extrabold text-slate-900 block">English</span>
                  <span className="text-xs text-slate-500">Agricultural guides in English</span>
                </div>
                {lang === 'en' && <Check className="w-6 h-6 text-agri-600" />}
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: District */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">{t('onboarding.step2_title', lang)}</h2>
              <p className="text-xs text-slate-600 mt-1">{t('onboarding.step2_sub', lang)}</p>
            </div>

            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
              <label className="text-xs font-bold text-slate-700 block mb-2 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-agri-600" />
                {lang === 'ta' ? 'மாவட்டம் தேர்ந்தெடுக்கவும்' : 'Choose District'}
              </label>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 font-bold text-sm focus:ring-2 focus:ring-agri-500 focus:outline-none"
              >
                {TN_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* STEP 3: Crops Cultivated (25 Crops Searchable Grid) */}
        {step === 3 && (
          <div className="space-y-3">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">{t('onboarding.step3_title', lang)}</h2>
              <p className="text-xs text-slate-600 mt-0.5">{t('onboarding.step3_sub', lang)}</p>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={cropSearch}
                onChange={(e) => setCropSearch(e.target.value)}
                placeholder={lang === 'ta' ? 'பயிரைத் தேடுங்கள் (25 பயிர்கள்)...' : 'Search 25 crops...'}
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-agri-500 focus:outline-none"
              />
            </div>

            {/* Category Filter Pills */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px]">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-2.5 py-1 rounded-lg font-bold shrink-0 transition ${
                    activeCategory === cat.id
                      ? 'bg-agri-700 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {lang === 'ta' ? cat.nameTa : cat.nameEn}
                </button>
              ))}
            </div>

            {/* 25 Crops Scrollable List */}
            <div className="grid grid-cols-1 gap-2 max-h-[46vh] overflow-y-auto pr-1">
              {filteredCrops.map((c) => {
                const isSelected = selectedCrops.includes(c.id);
                const tier = CROP_TIERS[c.id] || 'ADVISORY';
                const tierBadge =
                  tier === 'VERIFIED'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : tier === 'BETA'
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-blue-100 text-blue-800 border-blue-200';

                const tierLabel =
                  tier === 'VERIFIED'
                    ? lang === 'ta'
                      ? 'சரிபார்க்கப்பட்டது'
                      : 'VERIFIED'
                    : tier === 'BETA'
                    ? lang === 'ta'
                      ? 'பீட்டா மாதிரி'
                      : 'BETA'
                    : lang === 'ta'
                    ? 'வழிகாட்டல்'
                    : 'ADVISORY';

                return (
                  <div
                    key={c.id}
                    onClick={() => toggleCrop(c.id)}
                    className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition active:scale-98 ${
                      isSelected
                        ? 'border-agri-600 bg-agri-50/80 shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <span className="text-xl">{c.icon || '🌱'}</span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-xs text-slate-900 block">
                            {lang === 'ta' ? c.nameTa : c.nameEn}
                          </span>
                          <span className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded border ${tierBadge}`}>
                            {tierLabel}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500">
                          {lang === 'ta' ? c.nameEn : c.nameTa} {c.season ? `• ${c.season}` : ''}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                        isSelected ? 'bg-agri-600 border-agri-600 text-white' : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 4: Offline Setup & Downloads */}
        {step === 4 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">{t('onboarding.step4_title', lang)}</h2>
              <p className="text-xs text-slate-600 mt-1">{t('onboarding.step4_sub', lang)}</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-start gap-3">
                <HardDrive className="w-5 h-5 text-agri-600 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-extrabold text-xs text-slate-900">{t('onboarding.persist_storage', lang)}</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">{t('onboarding.persist_desc', lang)}</p>
                </div>
                <button
                  onClick={handlePersistStorage}
                  className={`text-xs font-bold px-3 py-1.5 rounded-lg transition ${
                    storagePersisted
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-agri-600 text-white hover:bg-agri-700'
                  }`}
                >
                  {storagePersisted ? (lang === 'ta' ? 'அனுமதிக்கப்பட்டது' : 'Enabled') : (lang === 'ta' ? 'இயக்கு' : 'Enable')}
                </button>
              </div>

              <hr className="border-slate-100" />

              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-amber-500 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-extrabold text-xs text-slate-900">{t('onboarding.ai_helper', lang)}</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">{t('onboarding.ai_helper_desc', lang)}</p>
                </div>
                <input
                  type="checkbox"
                  checked={aiHelperOptIn}
                  onChange={(e) => setAiHelperOptIn(e.target.checked)}
                  className="w-5 h-5 rounded text-agri-600 focus:ring-agri-500 border-slate-300 mt-1"
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-500 text-center">
              🔒 {t('common.source_disclaimer', lang)}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Button Navigation */}
      <div className="pt-6 space-y-2">
        {step < 4 ? (
          <button
            onClick={() => setStep((prev) => (prev + 1) as any)}
            className="w-full bg-agri-600 hover:bg-agri-700 text-white font-extrabold text-base py-4 px-6 rounded-2xl shadow-lg flex items-center justify-center space-x-2 transition active:scale-98"
            style={{ minHeight: '52px' }}
          >
            <span>{t('common.continue', lang)}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        ) : (
          <div className="space-y-2">
            <button
              onClick={handleFinish}
              className="w-full bg-agri-600 hover:bg-agri-700 text-white font-extrabold text-base py-4 px-6 rounded-2xl shadow-lg flex items-center justify-center space-x-2 transition active:scale-98"
              style={{ minHeight: '52px' }}
            >
              <span>{t('onboarding.start_app', lang)}</span>
              <Check className="w-5 h-5" />
            </button>
            <button
              onClick={handleFinish}
              className="w-full text-slate-500 font-bold text-xs py-2 hover:text-slate-700 transition"
            >
              {t('common.skip', lang)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
