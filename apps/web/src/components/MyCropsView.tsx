import React, { useState, useMemo } from 'react';
import {
  Search,
  Sprout,
  Send,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  AlertTriangle,
  PhoneCall,
  Leaf,
  Bug,
  Info,
  ExternalLink,
} from 'lucide-react';
import {
  HistoryScanRecord,
  CROPS_CATALOG,
  getAllDiseases,
  getAllActions,
  DiseaseInfo,
  ActionItem,
} from '@armagri/core';
import { Language, t } from '../i18n/i18n';

interface MyCropsViewProps {
  selectedCrops: string[];
  recentScans: HistoryScanRecord[];
  onSelectScan: (scan: HistoryScanRecord) => void;
  onRequestCrop: (cropName: string) => void;
  lang: Language;
  initialCropId?: string;
}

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

export const MyCropsView: React.FC<MyCropsViewProps> = ({
  selectedCrops,
  recentScans,
  onSelectScan,
  onRequestCrop,
  lang,
  initialCropId,
}) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeCropId, setActiveCropId] = useState<string>(() => {
    if (initialCropId) return initialCropId.toLowerCase();
    if (selectedCrops && selectedCrops.length > 0) return selectedCrops[0].toLowerCase();
    return 'rice';
  });
  const [expandedDiseaseId, setExpandedDiseaseId] = useState<string | null>(null);
  const [customCropName, setCustomCropName] = useState('');
  const [requestedMap, setRequestedMap] = useState<Record<string, boolean>>({});

  // Dynamic KB content
  const allDiseases: DiseaseInfo[] = useMemo(() => getAllDiseases(), []);
  const allActions: ActionItem[] = useMemo(() => getAllActions(), []);

  const actionsMap = useMemo(() => {
    const map = new Map<string, ActionItem>();
    for (const a of allActions) {
      map.set(a.id, a);
    }
    return map;
  }, [allActions]);

  const cropsCatalog = (CROPS_CATALOG || []) as Array<{
    id: string;
    nameEn: string;
    nameTa: string;
    icon: string;
    category: string;
  }>;

  // Filter crops by category and search
  const visibleCrops = useMemo(() => {
    return cropsCatalog.filter((c) => {
      const normCat = normalizeCategory(c.category);
      if (activeCategory !== 'all' && normCat !== activeCategory) return false;
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const matchCrop =
          c.nameEn.toLowerCase().includes(q) ||
          c.nameTa.includes(q) ||
          c.id.toLowerCase().includes(q);
        const matchDisease = allDiseases.some(
          (d) =>
            d.crop.toLowerCase() === c.id.toLowerCase() &&
            (d.nameEn.toLowerCase().includes(q) ||
              d.nameTa.includes(q) ||
              d.symptomsEn.some((s: string) => s.toLowerCase().includes(q)) ||
              d.symptomsTa.some((s: string) => s.includes(q)))
        );
        return matchCrop || matchDisease;
      }
      return true;
    });
  }, [cropsCatalog, activeCategory, search, allDiseases]);

  // Selected crop info
  const selectedCropObj = useMemo(() => {
    return (
      cropsCatalog.find((c) => c.id.toLowerCase() === activeCropId.toLowerCase()) ||
      cropsCatalog[0]
    );
  }, [cropsCatalog, activeCropId]);

  const selectedCropTier = CROP_TIERS[selectedCropObj.id.toLowerCase()] || 'ADVISORY';

  // Diseases for the active crop
  const cropDiseases = useMemo(() => {
    return allDiseases.filter(
      (d) =>
        d.crop.toLowerCase() === selectedCropObj.id.toLowerCase() ||
        d.crop.toLowerCase() === selectedCropObj.nameEn.toLowerCase()
    );
  }, [allDiseases, selectedCropObj]);

  const handleRequest = (cropName: string) => {
    if (!cropName.trim()) return;
    onRequestCrop(cropName.trim());
    setRequestedMap((prev) => ({ ...prev, [cropName.trim()]: true }));
    setCustomCropName('');
  };

  return (
    <div className="max-w-md mx-auto p-4 space-y-4 pb-28 min-w-0 max-w-full w-full overflow-hidden">
      {/* Header */}
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
          {lang === 'ta' ? 'பயிர் ஆலோசனைக் களஞ்சியம்' : 'Crop Advisory & Treatment Guide'}
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {lang === 'ta'
            ? 'அனைத்து 25 பயிர்களுக்கான சான்றளிக்கப்பட்ட TNAU & ICAR IPM வழிகாட்டல்'
            : 'Certified TNAU & ICAR IPM guide for all 25 crops across Tamil Nadu'}
        </p>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={lang === 'ta' ? 'பயிர் அல்லது நோய் தேடுக...' : 'Search crop or disease (e.g., Blast, Blight)...'}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-agri-500 shadow-sm"
        />
      </div>

      {/* Category Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 whitespace-nowrap ${
              activeCategory === cat.id
                ? 'bg-agri-700 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {lang === 'ta' ? cat.nameTa : cat.nameEn}
          </button>
        ))}
      </div>

      {/* 25 Crops Selector Pills */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
          {lang === 'ta' ? 'பயிரைத் தேர்ந்தெடுக்கவும்' : 'Select Crop'} ({visibleCrops.length})
        </label>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {visibleCrops.map((c) => {
            const isSelected = c.id.toLowerCase() === selectedCropObj.id.toLowerCase();
            const tier = CROP_TIERS[c.id.toLowerCase()] || 'ADVISORY';
            return (
              <button
                key={c.id}
                onClick={() => {
                  setActiveCropId(c.id.toLowerCase());
                  setExpandedDiseaseId(null);
                }}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 border ${
                  isSelected
                    ? 'bg-agri-600 text-white border-agri-700 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{c.icon}</span>
                <span>{lang === 'ta' ? c.nameTa : c.nameEn}</span>
                <span
                  className={`text-[9px] px-1.5 py-0.2 rounded font-extrabold uppercase ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : tier === 'VERIFIED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : tier === 'BETA'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {tier === 'VERIFIED'
                    ? lang === 'ta' ? 'சரி' : 'VERIFIED'
                    : tier === 'BETA'
                    ? lang === 'ta' ? 'பீட்டா' : 'BETA'
                    : lang === 'ta' ? 'வழிகாட்டல்' : 'ADVISORY'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Crop Banner */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="text-3xl shrink-0">{selectedCropObj.icon}</span>
            <div className="min-w-0 flex-1">
              <h3 className="font-extrabold text-base text-slate-900 leading-tight truncate">
                {lang === 'ta' ? selectedCropObj.nameTa : selectedCropObj.nameEn}
              </h3>
              <span className="text-[11px] text-slate-500 font-medium capitalize truncate block">
                {selectedCropObj.nameEn} • {selectedCropObj.category}
              </span>
            </div>
          </div>

          {/* Tier Status Badge */}
          <div className="text-left sm:text-right shrink-0">
            <span
              className={`inline-block text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full border ${
                selectedCropTier === 'VERIFIED'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : selectedCropTier === 'BETA'
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-blue-50 text-blue-800 border-blue-300'
              }`}
            >
              {selectedCropTier === 'VERIFIED'
                ? lang === 'ta' ? '✓ சரிபார்க்கப்பட்ட AI' : '✓ VERIFIED AI'
                : selectedCropTier === 'BETA'
                ? lang === 'ta' ? '⚡ பீட்டா AI மாதிரி' : '⚡ BETA AI MODEL'
                : lang === 'ta' ? '📖 சான்றளிக்கப்பட்ட வழிகாட்டல்' : '📖 CERTIFIED ADVISORY'}
            </span>
            <span className="block text-[10px] text-slate-400 mt-0.5">
              {cropDiseases.length} {lang === 'ta' ? 'ஆவணப்படுத்தப்பட்ட நோய்கள்' : 'documented diseases'}
            </span>
          </div>
        </div>

        {/* Advisory Mode Notice for 18 Advisory Crops */}
        {selectedCropTier === 'ADVISORY' && (
          <div className="bg-blue-50/80 border border-blue-200 p-3 rounded-xl flex items-start gap-2 text-xs text-blue-900">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold">
                {lang === 'ta'
                  ? 'வழிகாட்டல் பயிர் (அறிவுசார் களஞ்சியம்)'
                  : 'Advisory Mode (Certified Knowledge Base)'}
              </p>
              <p className="text-[11px] text-blue-800 leading-relaxed">
                {lang === 'ta'
                  ? 'இப்பயிருக்கு நேரடி கேமரா AI கண்டறிதல் உருவாக்கத்தில் உள்ளது. அனைத்து அறிகுறிகள், தடுப்பு முறைகள் மற்றும் TNAU சான்றளிக்கப்பட்ட சிகிச்சைகள் கீழே கொடுக்கப்பட்டுள்ளன.'
                  : 'Camera AI diagnosis is experimental/in development. All disease identification signs, cultural prevention, and certified TNAU treatments are fully available below.'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Disease Accordion List */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
          <Bug className="w-4 h-4 text-agri-600" />
          <span>
            {lang === 'ta'
              ? `${selectedCropObj.nameTa} - பொதுவான நோய்கள் & சிகிச்சைகள்`
              : `${selectedCropObj.nameEn} - Common Diseases & IPM Treatments`}
          </span>
        </h4>

        {cropDiseases.length === 0 ? (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
            {lang === 'ta' ? 'நோய்கள் ஏதும் பொருந்தவில்லை' : 'No diseases found matching query.'}
          </div>
        ) : (
          cropDiseases.map((d: DiseaseInfo) => {
            const isExpanded = expandedDiseaseId === d.id;

            // Collect all action objects for this disease
            const actionIds = Array.from(
              new Set(Object.values(d.severityBands || {}).flat())
            );
            const diseaseActions: ActionItem[] = actionIds
              .map((actId: string) => actionsMap.get(actId))
              .filter((a): a is ActionItem => !!a);

            const culturalActions = diseaseActions.filter((a) => a.category === 'cultural');
            const biologicalActions = diseaseActions.filter((a) => a.category === 'biological');
            const chemicalActions = diseaseActions.filter((a) => a.category === 'chemical');

            return (
              <div
                key={d.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition"
              >
                {/* Disease Card Header */}
                <button
                  onClick={() => setExpandedDiseaseId(isExpanded ? null : d.id)}
                  className="w-full p-4 text-left flex items-start justify-between gap-3 hover:bg-slate-50 transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        {d.id.split('-').pop() || 'Disease'}
                      </span>
                    </div>
                    <h5 className="font-extrabold text-sm text-slate-900 leading-snug">
                      {lang === 'ta' ? d.nameTa : d.nameEn}
                    </h5>
                    {lang === 'ta' && (
                      <p className="text-[11px] text-slate-500 font-medium">{d.nameEn}</p>
                    )}
                  </div>
                  <div className="text-slate-400 p-1">
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </div>
                </button>

                {/* Collapsed Preview (Symptoms) */}
                {!isExpanded && (
                  <div className="px-4 pb-3 pt-0 text-xs text-slate-600">
                    <p className="line-clamp-2 leading-relaxed">
                      <strong className="text-slate-800">
                        {lang === 'ta' ? 'அறிகுறிகள்: ' : 'Visual Signs: '}
                      </strong>
                      {lang === 'ta' ? d.symptomsTa.join(' ') : d.symptomsEn.join(' ')}
                    </p>
                    <span className="text-[11px] font-bold text-agri-600 mt-1 inline-block">
                      {lang === 'ta' ? 'சிகிச்சை & தடுப்பு முறைகளைக் காண்க →' : 'View treatment & prevention details →'}
                    </span>
                  </div>
                )}

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-1 border-t border-slate-100 space-y-3.5 text-xs">
                    {/* Symptoms */}
                    <div className="bg-slate-50 p-3 rounded-xl space-y-1 border border-slate-200/80">
                      <span className="font-bold text-slate-900 block">
                        🌿 {lang === 'ta' ? 'அடையாளக் குறிகள் & அறிகுறிகள்:' : 'Visual Symptoms & Signs:'}
                      </span>
                      <ul className="list-disc list-inside space-y-1 text-slate-700 pl-1 leading-relaxed">
                        {(lang === 'ta' ? d.symptomsTa : d.symptomsEn).map((sym: string, idx: number) => (
                          <li key={idx}>{sym}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Description / Summary Template */}
                    <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-200/60 text-slate-700 leading-relaxed">
                      <p>
                        {lang === 'ta'
                          ? d.descriptionTa || d.summaryTemplatesTa?.MODERATE || d.descriptionEn
                          : d.descriptionEn || d.summaryTemplatesEn?.MODERATE}
                      </p>
                    </div>

                    {/* Prevention & Management Actions */}
                    <div className="space-y-2">
                      {/* Cultural Prevention */}
                      {culturalActions.length > 0 && (
                        <div className="bg-emerald-50/60 p-3 rounded-xl border border-emerald-200/60 space-y-1">
                          <span className="font-bold text-emerald-950 block">
                            🛡️ {lang === 'ta' ? 'உழவியல் & தடுப்பு முறைகள் (Cultural):' : 'Cultural Prevention:'}
                          </span>
                          <ul className="list-disc list-inside space-y-1 text-emerald-900 text-[11px] leading-relaxed">
                            {culturalActions.map((cAct: ActionItem, idx: number) => (
                              <li key={idx}>
                                <strong>{lang === 'ta' ? cAct.titleTa : cAct.titleEn}: </strong>
                                {lang === 'ta' ? cAct.descriptionTa : cAct.descriptionEn}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Biological Control */}
                      {biologicalActions.length > 0 && (
                        <div className="bg-teal-50/60 p-3 rounded-xl border border-teal-200/60 space-y-1">
                          <span className="font-bold text-teal-950 block">
                            🦠 {lang === 'ta' ? 'உயிரியல் கட்டுப்பாடு (Biological):' : 'Biological Control:'}
                          </span>
                          <ul className="list-disc list-inside space-y-1 text-teal-900 text-[11px] leading-relaxed">
                            {biologicalActions.map((bAct: ActionItem, idx: number) => (
                              <li key={idx}>
                                <strong>{lang === 'ta' ? bAct.titleTa : bAct.titleEn}: </strong>
                                {lang === 'ta' ? bAct.descriptionTa : bAct.descriptionEn}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Chemical Treatments (With Safety & PHI) */}
                      {chemicalActions.length > 0 && (
                        <div className="bg-rose-50/60 p-3 rounded-xl border border-rose-200/60 space-y-1.5">
                          <span className="font-bold text-rose-950 block">
                            ⚠️ {lang === 'ta' ? 'பரிந்துரைக்கப்பட்ட ரசாயன மருந்து (கடைசி கட்ட நடவடிக்கை):' : 'Recommended Chemical Spray (Last Resort):'}
                          </span>
                          <ul className="list-disc list-inside space-y-1 text-rose-900 text-[11px] leading-relaxed">
                            {chemicalActions.map((chemAct: ActionItem, idx: number) => (
                              <li key={idx}>
                                <strong>{lang === 'ta' ? chemAct.titleTa : chemAct.titleEn}: </strong>
                                {lang === 'ta' ? chemAct.descriptionTa : chemAct.descriptionEn}
                                {chemAct.safetyNotesEn && (
                                  <div className="mt-0.5 text-[10px] text-rose-800">
                                    <em>{lang === 'ta' ? chemAct.safetyNotesTa || chemAct.safetyNotesEn : chemAct.safetyNotesEn}</em>
                                  </div>
                                )}
                                {chemAct.phiDays !== undefined && (
                                  <div className="text-[10px] font-bold text-rose-900">
                                    ⏳ {lang === 'ta' ? `அறுவடைக்கு முந்தைய இடைவெளி: ${chemAct.phiDays} நாட்கள்` : `Pre-Harvest Interval (PHI): ${chemAct.phiDays} days`}
                                  </div>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Source Citation */}
                    <div className="text-[10px] text-slate-400 text-right italic">
                      {lang === 'ta'
                        ? 'ஆதாரம்: தமிழ்நாடு வேளாண்மைப் பல்கலைக்கழகம் (TNAU) & ICAR'
                        : `Source: ${d.sources?.join(', ') || 'TNAU Agritech Portal & ICAR IPM'}`}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Kisan Call Centre Official Help Banner */}
      <div className="bg-blue-50 border border-blue-200 p-4 rounded-2xl text-center space-y-2">
        <div className="flex items-center justify-center gap-1.5 text-blue-900 font-bold text-xs uppercase tracking-wider">
          <PhoneCall className="w-4 h-4 text-blue-700" />
          <span>{t('help.kcc_title', lang)}</span>
        </div>
        <a
          href="tel:18001801551"
          className="text-2xl font-extrabold text-blue-950 font-mono tracking-wider block hover:underline"
        >
          1800-180-1551
        </a>
        <p className="text-[11px] text-blue-800 leading-relaxed">
          {lang === 'ta'
            ? 'அரசு வேளாண்மை அலுவலர்களிடம் இலவசமாக ஆலோசிக்க காலை 6 முதல் இரவு 10 மணி வரை அழைக்கவும்'
            : 'Toll-free agricultural helpline (6 AM - 10 PM). Direct access to state agricultural officers.'}
        </p>
      </div>

      {/* Request Unlisted Crop Section */}
      <div className="bg-slate-100/70 p-4 rounded-2xl border border-slate-200 space-y-2.5">
        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
          {lang === 'ta' ? 'வேறு புதிய பயிர் கோரிக்கை' : 'Request Additional Crop'}
        </h4>
        <p className="text-[11px] text-slate-500">
          {lang === 'ta'
            ? '25 பயிர்களைத் தவிர உங்கள் பகுதியில் பயிரிடப்படும் பிற பயிரை உள்ளிடவும்:'
            : 'Looking for a crop outside the 25 cataloged crops? Request official advisory coverage:'}
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={customCropName}
            onChange={(e) => setCustomCropName(e.target.value)}
            placeholder={lang === 'ta' ? 'பயிரின் பெயர் (எ.கா. முருங்கை)...' : 'Crop name (e.g., Drumstick)...'}
            className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
          />
          <button
            onClick={() => handleRequest(customCropName)}
            disabled={!customCropName.trim() || requestedMap[customCropName.trim()]}
            className={`px-3 py-2 text-xs font-bold rounded-xl transition ${
              requestedMap[customCropName.trim()]
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-agri-600 text-white hover:bg-agri-700 disabled:opacity-50'
            }`}
          >
            {requestedMap[customCropName.trim()] ? (
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {lang === 'ta' ? 'அனுப்பப்பட்டது' : 'Sent'}
              </span>
            ) : (
              lang === 'ta' ? 'கோரு' : 'Request'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
