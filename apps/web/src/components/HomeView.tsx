import React from 'react';
import { Camera, ChevronRight, AlertTriangle, ShieldCheck, Info, Sprout, Calendar, Plus, MapPin } from 'lucide-react';
import { HistoryScanRecord, FarmPlot } from '@armagri/core';
import { Language, t } from '../i18n/i18n';

interface HomeViewProps {
  onScanClick: () => void;
  onOpenCrop: (crop: string) => void;
  onSelectScan: (scan: HistoryScanRecord) => void;
  recentScans: HistoryScanRecord[];
  selectedCrops: string[];
  plots?: FarmPlot[];
  onScanPlot?: (plot: FarmPlot) => void;
  onOpenProfile?: () => void;
  lang: Language;
}

const CROP_ICONS: Record<string, string> = {
  rice: '🌾',
  wheat: '🌾',
  maize: '🌽',
  sorghum: '🌾',
  pigeon_pea: '🌱',
  groundnut: '🥜',
  soybean: '🌱',
  sugarcane: '🎋',
  cotton: '☁️',
  tomato: '🍅',
  potato: '🥔',
  chilli: '🌶️',
  brinjal: '🍆',
  cauliflower: '🥦',
  radish: '🥕',
  bell_pepper: '🫑',
  okra: '🥬',
  onion: '🧅',
  mango: '🥭',
  banana: '🍌',
  apple: '🍎',
  grape: '🍇',
  citrus: '🍋',
  coconut: '🥥',
  strawberry: '🍓',
  Rice: '🌾',
  Tomato: '🍅',
  Potato: '🥔',
  Cotton: '☁️',
  Groundnut: '🥜',
  Sugarcane: '🎋',
  Maize: '🌽',
};

function getGrowthStage(days: number, lang: Language): { label: string; badgeClass: string } {
  if (days <= 20) {
    return {
      label: lang === 'ta' ? 'நாற்று / விதைப்பு (0-20 நாள்கள்)' : 'Seedling / Early (0-20d)',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    };
  }
  if (days <= 50) {
    return {
      label: lang === 'ta' ? 'வளர்ச்சிப் பருவம் (21-50 நாள்கள்)' : 'Vegetative (21-50d)',
      badgeClass: 'bg-blue-100 text-blue-800 border-blue-300',
    };
  }
  if (days <= 80) {
    return {
      label: lang === 'ta' ? 'பூக்கும் / தூர்கட்டுதல் (51-80 நாள்கள்)' : 'Flowering / Tillering (51-80d)',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    };
  }
  return {
    label: lang === 'ta' ? 'முதிர்ச்சி / அறுவடை (80+ நாள்கள்)' : 'Maturity / Harvest (80+d)',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-300',
  };
}

export const HomeView: React.FC<HomeViewProps> = ({
  onScanClick,
  onOpenCrop,
  onSelectScan,
  recentScans,
  selectedCrops,
  plots = [],
  onScanPlot,
  onOpenProfile,
  lang,
}) => {
  return (
    <div className="max-w-md mx-auto p-4 space-y-5 pb-24">
      {/* Farmer Banner */}
      <div className="bg-gradient-to-br from-agri-800 to-agri-950 text-white p-5 rounded-2xl shadow-lg border border-agri-700">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold tracking-wide uppercase bg-agri-600/80 px-2.5 py-0.5 rounded text-white inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            {t('common.offline', lang)}
          </span>
          <span className="text-[11px] text-agri-200">{t('common.source_disclaimer', lang)}</span>
        </div>
        <h2 className="text-xl font-extrabold leading-tight">{t('home.greeting', lang)}</h2>
        <p className="text-xs text-agri-200 mt-1 leading-relaxed">{t('home.tagline', lang)}</p>
      </div>

      {/* Main Scan Action Button */}
      <div>
        <button
          onClick={onScanClick}
          className="w-full bg-agri-600 hover:bg-agri-700 active:bg-agri-800 text-white font-extrabold text-lg py-5 px-6 rounded-2xl shadow-xl shadow-agri-600/25 flex items-center justify-center space-x-3 transition transform active:scale-98 border-2 border-agri-500"
          style={{ minHeight: '64px' }}
        >
          <Camera className="w-7 h-7 text-white" />
          <span>{t('home.scan_button', lang)}</span>
        </button>
      </div>

      {/* Farmer Plots Progress Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <Sprout className="w-4 h-4 text-agri-700" />
            <span>{lang === 'ta' ? 'என் வயல் நிலங்கள் & வளர்ச்சி' : 'My Farm Plots & Stages'}</span>
          </h3>
          {onOpenProfile && (
            <button
              onClick={onOpenProfile}
              className="text-xs font-bold text-agri-700 hover:text-agri-800 flex items-center gap-1 py-1 px-2 rounded-lg hover:bg-agri-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'ta' ? 'வயல் சேர்' : 'Manage Plots'}</span>
            </button>
          )}
        </div>

        {plots.length === 0 ? (
          <div className="bg-white p-4 rounded-2xl border border-dashed border-slate-300 text-center space-y-2">
            <p className="text-xs text-slate-500">
              {lang === 'ta'
                ? 'உங்கள் பயிர்களின் வளர்ச்சி மற்றும் நோய்களைக் கண்காணிக்க உங்கள் வயல்களைச் சேர்க்கவும்.'
                : 'Add your farm plots to track growth stage and disease history.'}
            </p>
            {onOpenProfile && (
              <button
                onClick={onOpenProfile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-agri-50 text-agri-800 border border-agri-200 rounded-xl text-xs font-bold hover:bg-agri-100"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'ta' ? 'முதல் வயலைச் சேர்' : 'Add First Plot'}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {plots.map((plot) => {
              const sowingTime = new Date(plot.sowingDate).getTime();
              const daysSinceSowing = Math.max(0, Math.floor((Date.now() - sowingTime) / (1000 * 60 * 60 * 24)));
              const stage = getGrowthStage(daysSinceSowing, lang);
              const icon = CROP_ICONS[plot.cropId] || CROP_ICONS[plot.cropName] || '🌱';

              return (
                <div
                  key={plot.id}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3 hover:border-agri-400 transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-2.5">
                      <span className="text-2xl">{icon}</span>
                      <div>
                        <h4 className="font-extrabold text-sm text-slate-900">
                          {lang === 'ta' && plot.cropNameTa ? plot.cropNameTa : plot.cropName}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <span>
                            {plot.areaAcres} {lang === 'ta' ? 'ஏக்கர்' : 'acres'}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            {daysSinceSowing} {lang === 'ta' ? 'நாள்கள்' : 'days'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${stage.badgeClass}`}>
                      {stage.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                    <span className="text-[11px] text-slate-500 capitalize">
                      {plot.irrigationType} • {plot.soilType.replace('_', ' ')}
                    </span>

                    {onScanPlot ? (
                      <button
                        onClick={() => onScanPlot(plot)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-agri-600 hover:bg-agri-700 active:bg-agri-800 text-white rounded-xl font-bold text-xs shadow-xs transition"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>{lang === 'ta' ? 'இந்த வயலை ஸ்கேன் செய்' : 'Scan this plot'}</span>
                      </button>
                    ) : (
                      <button
                        onClick={onScanClick}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-agri-600 hover:bg-agri-700 text-white rounded-xl font-bold text-xs shadow-xs transition"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>{lang === 'ta' ? 'ஸ்கேன்' : 'Scan'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Seasonal Agronomic Notice */}
      <div className="bg-amber-50/90 border border-amber-200 p-4 rounded-2xl flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <h4 className="font-extrabold text-xs text-amber-950">{t('home.seasonal_tip_title', lang)}</h4>
          <p className="text-[11px] text-amber-900 mt-1 leading-relaxed">{t('home.seasonal_tip_text', lang)}</p>
        </div>
      </div>

      {/* Cultivated Crops Row */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
          {t('home.supported_crops', lang)}
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {selectedCrops.map((crop) => (
            <button
              key={crop}
              onClick={() => onOpenCrop(crop)}
              className="p-3 rounded-xl border border-slate-200 hover:border-agri-400 hover:bg-agri-50/50 text-center transition active:scale-95"
            >
              <span className="text-2xl block mb-1">
                {CROP_ICONS[crop] || '🌱'}
              </span>
              <span className="font-extrabold text-xs text-slate-800 block truncate">
                {crop === 'Rice' && lang === 'ta'
                  ? 'நெல்'
                  : crop === 'Tomato' && lang === 'ta'
                  ? 'தக்காளி'
                  : crop === 'Potato' && lang === 'ta'
                  ? 'உருளை'
                  : crop}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Scans */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            {t('home.recent_scans', lang)}
          </h3>
          <span className="text-[11px] text-slate-400 font-mono">{recentScans.length}</span>
        </div>

        {recentScans.length === 0 ? (
          <p className="text-xs text-slate-400 py-3 text-center">{t('home.no_scans', lang)}</p>
        ) : (
          <div className="space-y-2">
            {recentScans.slice(0, 5).map((scan) => (
              <div
                key={scan.id}
                onClick={() => onSelectScan(scan)}
                className="p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50 flex items-center justify-between cursor-pointer transition"
              >
                <div className="flex items-center gap-3">
                  {scan.thumbnailDataUrl ? (
                    <img
                      src={scan.thumbnailDataUrl}
                      alt="Thumbnail"
                      className="w-10 h-10 rounded-lg object-cover bg-slate-100"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-800 font-bold text-xs">
                      {scan.crop[0]}
                    </div>
                  )}
                  <div>
                    <span className="font-extrabold text-xs text-slate-900 block">{scan.prediction}</span>
                    <span className="text-[10px] text-slate-500">
                      {new Date(scan.timestamp).toLocaleDateString()} • {scan.crop} • {scan.severityPercent}%
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
