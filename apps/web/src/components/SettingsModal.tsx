import React, { useState, useEffect } from 'react';
import { X, Cpu, Battery, HardDrive, Shield, Globe, Sprout, Trash2, Download, Check, AlertCircle } from 'lucide-react';
import { UserProfile, CapabilityProfile, detectCapabilities } from '@armagri/core';
import { Language, t } from '../i18n/i18n';

interface SettingsModalProps {
  profile: UserProfile;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onClose: () => void;
  lang: Language;
}

interface InstalledHeadInfo {
  id: string;
  nameEn: string;
  nameTa: string;
  icon: string;
  sizeKb: number;
  tier: 'VERIFIED' | 'BETA' | 'SOON';
  isInstalled: boolean;
}

const AVAILABLE_HEADS: InstalledHeadInfo[] = [
  { id: 'rice', nameEn: 'Rice (Paddy)', nameTa: 'நெல்', icon: '🌾', sizeKb: 20, tier: 'VERIFIED', isInstalled: true },
  { id: 'tomato', nameEn: 'Tomato', nameTa: 'தக்காளி', icon: '🍅', sizeKb: 25, tier: 'VERIFIED', isInstalled: true },
  { id: 'potato', nameEn: 'Potato', nameTa: 'உருளைக்கிழங்கு', icon: '🥔', sizeKb: 20, tier: 'VERIFIED', isInstalled: true },
  { id: 'sugarcane', nameEn: 'Sugarcane', nameTa: 'கரும்பு', icon: '🎋', sizeKb: 25, tier: 'BETA', isInstalled: true },
  { id: 'groundnut', nameEn: 'Groundnut', nameTa: 'நிலக்கடலை', icon: '🥜', sizeKb: 25, tier: 'BETA', isInstalled: true },
  { id: 'cotton', nameEn: 'Cotton', nameTa: 'பருத்தி', icon: '☁️', sizeKb: 25, tier: 'BETA', isInstalled: true },
  { id: 'maize', nameEn: 'Maize (Corn)', nameTa: 'மக்காச்சோளம்', icon: '🌽', sizeKb: 25, tier: 'BETA', isInstalled: true },
  { id: 'crop_verifier', nameEn: 'Crop Verifier Head', nameTa: 'பயிர் சரிபார்ப்பு மாதிரி', icon: '🛡️', sizeKb: 130, tier: 'VERIFIED', isInstalled: true },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
  lang,
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'storage'>('general');
  const [capabilities, setCapabilities] = useState<CapabilityProfile | null>(null);
  const [installedHeads, setInstalledHeads] = useState<InstalledHeadInfo[]>(() => {
    // Read from localStorage if customized
    try {
      const stored = localStorage.getItem('armagri_installed_heads');
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    return AVAILABLE_HEADS;
  });

  useEffect(() => {
    detectCapabilities().then(setCapabilities);
  }, []);

  const totalStorageKb = installedHeads
    .filter((h) => h.isInstalled)
    .reduce((sum, h) => sum + h.sizeKb, 16140); // 16.14 MB backbone + heads

  const handleToggleInstall = (id: string) => {
    const updated = installedHeads.map((h) => {
      if (h.id === id) {
        return { ...h, isInstalled: !h.isInstalled };
      }
      return h;
    });
    setInstalledHeads(updated);
    try {
      localStorage.setItem('armagri_installed_heads', JSON.stringify(updated));
    } catch (e) {}
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white w-full max-w-md rounded-3xl max-h-[90vh] overflow-y-auto shadow-2xl p-5 space-y-4">
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-extrabold text-base text-slate-900">{t('help.settings', lang)}</h3>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Settings Navigation Tabs */}
        <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
          <button
            onClick={() => setActiveTab('general')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
              activeTab === 'general' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {lang === 'ta' ? 'பொது' : 'General'}
          </button>
          <button
            onClick={() => setActiveTab('storage')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
              activeTab === 'storage' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {lang === 'ta' ? 'சேமிப்பகம் & மாதிரிகள்' : 'Storage & Model Zoo'}
          </button>
        </div>

        {activeTab === 'general' && (
          <div className="space-y-4">
            {/* Language Selection */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-agri-600" />
                <span>{lang === 'ta' ? 'மொழி / Language' : 'Language'}</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onUpdateProfile({ language: 'en' })}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                    profile.language === 'en'
                      ? 'border-agri-600 bg-agri-50 text-agri-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  English
                </button>
                <button
                  onClick={() => onUpdateProfile({ language: 'ta' })}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                    profile.language === 'ta'
                      ? 'border-agri-600 bg-agri-50 text-agri-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  தமிழ் (Tamil)
                </button>
              </div>
            </div>

            {/* Battery Saver Mode */}
            <div className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <Battery className="w-5 h-5 text-amber-600" />
                <div>
                  <span className="font-extrabold text-xs text-slate-900 block">
                    {t('help.battery_saver', lang)}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {lang === 'ta' ? 'குறைந்த மின்திறனில் எளிய முறை' : 'Reduces background worker threads'}
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={profile.batterySaver}
                onChange={(e) => onUpdateProfile({ batterySaver: e.target.checked })}
                className="w-5 h-5 rounded text-agri-600 focus:ring-agri-500 border-slate-300"
              />
            </div>

            {/* Anonymous Diagnostics Data Sharing Consent */}
            <div className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <Shield className="w-5 h-5 text-agri-600" />
                <div>
                  <span className="font-extrabold text-xs text-slate-900 block">
                    {t('help.data_sharing', lang)}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {lang === 'ta' ? 'அரசு ஆராய்ச்சிக்கு பெயர் தெரியாத தரவு' : 'Opt-in anonymous disease outbreak research'}
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={profile.dataSharingConsent}
                onChange={(e) => onUpdateProfile({ dataSharingConsent: e.target.checked })}
                className="w-5 h-5 rounded text-agri-600 focus:ring-agri-500 border-slate-300"
              />
            </div>

            {/* Device Performance Info */}
            {capabilities && (
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700 flex items-center gap-1.5">
                    <Cpu className="w-4 h-4 text-agri-600" />
                    {t('help.device_tier', lang)}
                  </span>
                  <span className="font-mono font-bold px-2 py-0.5 rounded-full bg-agri-100 text-agri-800 text-[11px]">
                    {capabilities.tier} Tier
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 space-y-0.5">
                  <p>• CPU Cores: {capabilities.cores}</p>
                  <p>• Device Memory: {capabilities.memoryGb} GB</p>
                  <p>• WASM SIMD: {capabilities.hasWasmSimd ? 'Supported' : 'No'}</p>
                  <p>• Multithreading (COOP/COEP): {capabilities.hasSharedMemory ? 'Active' : 'Single'}</p>
                  <p>• WebGPU Acceleration: {capabilities.hasWebGpu ? 'Available' : 'Fallback WASM'}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'storage' && (
          <div className="space-y-3.5">
            {/* Storage Quota Card */}
            <div className="bg-agri-50/70 p-4 rounded-2xl border border-agri-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-agri-950">
                <span className="flex items-center gap-1.5">
                  <HardDrive className="w-4 h-4 text-agri-700" />
                  {lang === 'ta' ? 'ஆஃப்லைன் சேமிப்பகம்' : 'Offline Model Storage'}
                </span>
                <span className="font-mono text-agri-800">
                  {(totalStorageKb / 1024).toFixed(1)} MB / 50.0 MB
                </span>
              </div>
              <div className="w-full bg-agri-200 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-agri-600 h-full rounded-full transition-all"
                  style={{ width: `${Math.min(100, (totalStorageKb / (50 * 1024)) * 100)}%` }}
                />
              </div>
              <p className="text-[10px] text-agri-800">
                {lang === 'ta'
                  ? 'அனைத்து மாதிரிகளும் சாதனத்தில் பாதுகாக்கப்பட்டுள்ளன. இணைய இணைப்பு தேவையில்லை.'
                  : 'All models stored safely in device cache. Zero network required during diagnosis.'}
              </p>
            </div>

            {/* Core Backbone Item */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <span className="text-xl">🧬</span>
                <div>
                  <span className="font-extrabold text-xs text-slate-900 block">
                    MobileNetV3 Dual-Output Backbone
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    16.1 MB • FP32 • System Core
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                Locked
              </span>
            </div>

            {/* Modular Heads List */}
            <div className="space-y-1.5">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                {lang === 'ta' ? 'பயிர் நோயறிதல் மாதிரிகள் (Model Zoo)' : 'Crop Diagnostic Heads (Model Zoo)'}
              </h4>

              <div className="space-y-1.5 max-h-[38vh] overflow-y-auto pr-1">
                {installedHeads.map((head) => (
                  <div
                    key={head.id}
                    className="p-2.5 bg-white border border-slate-200 rounded-xl flex items-center justify-between shadow-2xs hover:border-slate-300"
                  >
                    <div className="flex items-center space-x-2.5">
                      <span className="text-lg">{head.icon}</span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-xs text-slate-900">
                            {lang === 'ta' ? head.nameTa : head.nameEn}
                          </span>
                          <span
                            className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded border ${
                              head.tier === 'VERIFIED'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {head.tier}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {head.sizeKb} KB
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      {head.isInstalled ? (
                        <>
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            {lang === 'ta' ? 'நிறுவப்பட்டது' : 'Installed'}
                          </span>
                          <button
                            onClick={() => handleToggleInstall(head.id)}
                            className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition"
                            title="Delete model"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => handleToggleInstall(head.id)}
                          className="text-[10px] font-bold text-agri-700 bg-agri-50 hover:bg-agri-100 px-2.5 py-1 rounded-md border border-agri-300 flex items-center gap-1 transition"
                        >
                          <Download className="w-3 h-3" />
                          {lang === 'ta' ? 'பதிவிறக்கு' : 'Install'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full bg-agri-600 hover:bg-agri-700 text-white font-extrabold text-sm py-3 px-4 rounded-xl transition shadow"
        >
          {t('common.close', lang)}
        </button>
      </div>
    </div>
  );
};
