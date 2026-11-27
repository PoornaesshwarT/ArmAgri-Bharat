import React, { useState } from 'react';
import { X, User, Plus, Trash2, Sprout, Save, Download, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { UserProfile, FarmPlot } from '@armagri/core';
import { Language, t } from '../i18n/i18n';
import cropsData from '../../../../knowledge_base/crops.json';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile | null;
  onSaveProfile: (updated: Partial<UserProfile>) => Promise<void>;
  lang: Language;
}

const TN_DISTRICTS = [
  'Coimbatore', 'Madurai', 'Thanjavur', 'Dindigul', 'Salem',
  'Tiruchirappalli', 'Cuddalore', 'Tirunelveli', 'Vellore', 'Kancheepuram',
  'Erode', 'Tiruppur', 'Theni', 'Virudhunagar', 'Namakkal', 'Dharmapuri',
  'Krishnagiri', 'Villupuram', 'Nagapattinam', 'Tiruvarur', 'Pudukkottai',
  'Sivaganga', 'Ramanathapuram', 'Thoothukudi', 'Kanniyakumari', 'Nilgiris'
];

const SOIL_TYPES = [
  { id: 'red_loam', nameEn: 'Red Loamy Soil', nameTa: 'செம்மண்' },
  { id: 'black_clay', nameEn: 'Black Cotton Soil', nameTa: 'கரிசல் மண்' },
  { id: 'alluvial', nameEn: 'Alluvial River Delta', nameTa: 'வண்டல் மண்' },
  { id: 'sandy_loam', nameEn: 'Sandy Loam', nameTa: 'மணல் கலந்த வண்டல்' },
  { id: 'clay_loam', nameEn: 'Clay Loam', nameTa: 'களிமண்' }
];

const IRRIGATION_TYPES = [
  { id: 'drip', nameEn: 'Drip Irrigation', nameTa: 'சொட்டு நீர் பாசனம்' },
  { id: 'borewell', nameEn: 'Borewell / Sprinkler', nameTa: 'ஆழ்துளை கிணறு / தெளிப்பான்' },
  { id: 'canal', nameEn: 'River Canal / Tank', nameTa: 'ஆற்று கால்வாய் / ஏரி' },
  { id: 'rainfed', nameEn: 'Rainfed / Dryland', nameTa: 'மானாவாரி' }
];

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  onSaveProfile,
  lang,
}) => {
  if (!isOpen || !profile) return null;

  const [name, setName] = useState(profile.name || 'Farmer');
  const [phone, setPhone] = useState(profile.phone || '');
  const [village, setVillage] = useState(profile.village || '');
  const [district, setDistrict] = useState(profile.district || 'Coimbatore');
  const [farmSizeAcres, setFarmSizeAcres] = useState<number>(profile.farmSizeAcres || 2.5);
  const [avatarInitial, setAvatarInitial] = useState(profile.avatarInitial || '🌾');
  const [plots, setPlots] = useState<FarmPlot[]>(profile.plots || []);
  const [dataSharingConsent, setDataSharingConsent] = useState(profile.dataSharingConsent || false);
  const [aiHelperOptIn, setAiHelperOptIn] = useState(profile.aiHelperOptIn || false);
  const [saving, setSaving] = useState(false);

  const cropsCatalog = cropsData.crops;

  const handleAddPlot = () => {
    const defaultCrop = cropsCatalog[0];
    const newPlot: FarmPlot = {
      id: `plot_${Date.now()}`,
      cropId: defaultCrop.id,
      cropName: defaultCrop.nameEn,
      cropNameTa: defaultCrop.nameTa,
      areaAcres: 1.0,
      sowingDate: new Date().toISOString().split('T')[0],
      irrigationType: 'drip',
      soilType: 'red_loam',
    };
    setPlots([...plots, newPlot]);
  };

  const handleRemovePlot = (id: string) => {
    setPlots(plots.filter((p) => p.id !== id));
  };

  const handleUpdatePlot = (id: string, updates: Partial<FarmPlot>) => {
    setPlots(
      plots.map((p) => {
        if (p.id !== id) return p;
        if (updates.cropId) {
          const cObj = cropsCatalog.find((c) => c.id === updates.cropId);
          if (cObj) {
            updates.cropName = cObj.nameEn;
            updates.cropNameTa = cObj.nameTa;
          }
        }
        return { ...p, ...updates };
      })
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveProfile({
        name,
        phone,
        village,
        district,
        farmSizeAcres: Number(farmSizeAcres),
        avatarInitial,
        plots,
        dataSharingConsent,
        aiHelperOptIn,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = () => {
    const dataToExport = {
      profile: {
        name,
        phone,
        village,
        district,
        farmSizeAcres,
        avatarInitial,
        plots,
      },
      exportedAt: new Date().toISOString(),
      platform: 'ArmAgri v3.0.0',
    };
    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `armagri_farmer_profile_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-agri-900 to-agri-800 text-white p-4 flex items-center justify-between border-b border-agri-700">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-full bg-agri-700 border border-agri-600 flex items-center justify-center text-white shadow-inner">
              <User className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h2 className="font-extrabold text-base leading-tight">
                {lang === 'ta' ? 'விவசாயி சுயவிவரம் & பண்ணை' : 'Farmer Profile & Farm'}
              </h2>
              <p className="text-[11px] text-agri-300">
                {lang === 'ta' ? '100% சாதனத்தில் சேமிக்கப்படுகிறது' : '100% saved locally on device'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-agri-700/60 text-agri-200 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1 text-slate-800 text-xs">
          {/* Avatar & Basic Information */}
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-3">
            <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-agri-600" />
              {lang === 'ta' ? 'அடிப்படை விவரங்கள்' : 'Farmer Details'}
            </h3>

            {/* Avatar Selector */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-600">Avatar:</span>
              {['🌾', '👨‍🌾', '👩‍🌾', '🌱', '🚜'].map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setAvatarInitial(emoji)}
                  className={`w-8 h-8 rounded-full text-base flex items-center justify-center border transition ${
                    avatarInitial === emoji ? 'border-agri-600 bg-agri-100 scale-110' : 'border-slate-300 bg-white'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  {lang === 'ta' ? 'பெயர்' : 'Farmer Name'}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-900 focus:ring-1 focus:ring-agri-500 outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  {lang === 'ta' ? 'தொலைபேசி' : 'Phone Number'}
                </label>
                <input
                  type="tel"
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full p-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-900 focus:ring-1 focus:ring-agri-500 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  {lang === 'ta' ? 'கிராமம் / ஊர்' : 'Village / Town'}
                </label>
                <input
                  type="text"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="e.g. Pollachi"
                  className="w-full p-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-900 focus:ring-1 focus:ring-agri-500 outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  {lang === 'ta' ? 'மாவட்டம்' : 'District'}
                </label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full p-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-900 focus:ring-1 focus:ring-agri-500 outline-none"
                >
                  {TN_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                {lang === 'ta' ? 'மொத்த பண்ணை பரப்பு (ஏக்கர்)' : 'Total Farm Size (Acres)'}
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={farmSizeAcres}
                onChange={(e) => setFarmSizeAcres(parseFloat(e.target.value) || 0)}
                className="w-full p-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-900 focus:ring-1 focus:ring-agri-500 outline-none"
              />
            </div>
          </div>

          {/* Farm Plots Section */}
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <Sprout className="w-3.5 h-3.5 text-agri-600" />
                {lang === 'ta' ? 'பயிரிடப்பட்டுள்ள நிலங்கள் (Plots)' : 'Cultivated Plots'} ({plots.length})
              </h3>
              <button
                type="button"
                onClick={handleAddPlot}
                className="flex items-center gap-1 bg-agri-600 hover:bg-agri-700 text-white font-bold px-2.5 py-1 rounded-lg text-[10px] transition shadow-sm"
              >
                <Plus className="w-3 h-3" />
                {lang === 'ta' ? 'நிலம் சேர்' : 'Add Plot'}
              </button>
            </div>

            {plots.length === 0 ? (
              <p className="text-center text-slate-400 py-3 text-[11px]">
                {lang === 'ta'
                  ? 'பயிரிடப்பட்டுள்ள நிலங்களை சேர்க்கவும்.'
                  : 'No plots added yet. Click Add Plot to track growth.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {plots.map((plot, idx) => (
                  <div
                    key={plot.id}
                    className="p-3 bg-white rounded-xl border border-slate-200 shadow-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-[11px] text-agri-800">
                        {lang === 'ta' ? `நிலம் ${idx + 1}` : `Plot ${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemovePlot(plot.id)}
                        className="text-rose-500 hover:text-rose-700 p-1"
                        title="Remove Plot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                          {lang === 'ta' ? 'பயிர்' : 'Crop'}
                        </label>
                        <select
                          value={plot.cropId}
                          onChange={(e) => handleUpdatePlot(plot.id, { cropId: e.target.value })}
                          className="w-full p-1.5 rounded-lg border border-slate-200 font-bold text-xs bg-slate-50"
                        >
                          {cropsCatalog.map((c) => (
                            <option key={c.id} value={c.id}>
                              {lang === 'ta' ? c.nameTa : c.nameEn}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                          {lang === 'ta' ? 'பரப்பு (ஏக்கர்)' : 'Area (Acres)'}
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="0.1"
                          value={plot.areaAcres}
                          onChange={(e) =>
                            handleUpdatePlot(plot.id, { areaAcres: parseFloat(e.target.value) || 0 })
                          }
                          className="w-full p-1.5 rounded-lg border border-slate-200 font-bold text-xs bg-slate-50"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <div>
                        <label className="text-[9px] font-bold text-slate-500 block mb-0.5">
                          {lang === 'ta' ? 'விதைத்த தேதி' : 'Sowing Date'}
                        </label>
                        <input
                          type="date"
                          value={plot.sowingDate}
                          onChange={(e) => handleUpdatePlot(plot.id, { sowingDate: e.target.value })}
                          className="w-full p-1 rounded-md border border-slate-200 text-[10px] bg-slate-50"
                        />
                      </div>

                      <div>
                        <label className="text-[9px] font-bold text-slate-500 block mb-0.5">
                          {lang === 'ta' ? 'பாசனம்' : 'Irrigation'}
                        </label>
                        <select
                          value={plot.irrigationType}
                          onChange={(e) =>
                            handleUpdatePlot(plot.id, { irrigationType: e.target.value as any })
                          }
                          className="w-full p-1 rounded-md border border-slate-200 text-[10px] bg-slate-50"
                        >
                          {IRRIGATION_TYPES.map((i) => (
                            <option key={i.id} value={i.id}>
                              {lang === 'ta' ? i.nameTa : i.nameEn}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[9px] font-bold text-slate-500 block mb-0.5">
                          {lang === 'ta' ? 'மண் வகை' : 'Soil Type'}
                        </label>
                        <select
                          value={plot.soilType}
                          onChange={(e) => handleUpdatePlot(plot.id, { soilType: e.target.value as any })}
                          className="w-full p-1 rounded-md border border-slate-200 text-[10px] bg-slate-50"
                        >
                          {SOIL_TYPES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {lang === 'ta' ? s.nameTa : s.nameEn}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Privacy & Backup Controls */}
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-2 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">
                {lang === 'ta' ? 'அநாமதேய நோய் கண்காணிப்பு அனுமதி' : 'Anonymous Disease Outbreak Sharing'}
              </span>
              <input
                type="checkbox"
                checked={dataSharingConsent}
                onChange={(e) => setDataSharingConsent(e.target.checked)}
                className="w-4 h-4 text-agri-600 rounded"
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">
                {lang === 'ta' ? 'Llama 3.2 AI உதவியாளர்' : 'On-Device Llama 3.2 AI Helper'}
              </span>
              <input
                type="checkbox"
                checked={aiHelperOptIn}
                onChange={(e) => setAiHelperOptIn(e.target.checked)}
                className="w-4 h-4 text-agri-600 rounded"
              />
            </div>

            <div className="pt-1 flex items-center justify-between">
              <button
                type="button"
                onClick={handleExportData}
                className="flex items-center gap-1.5 text-slate-600 hover:text-slate-900 font-bold p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 transition"
              >
                <Download className="w-3.5 h-3.5" />
                {lang === 'ta' ? 'விவரங்களை பதிவிறக்கு (JSON)' : 'Export Farm Data (JSON)'}
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-3 bg-slate-100 border-t border-slate-200 flex items-center justify-end space-x-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-700 font-bold hover:bg-slate-200 text-xs transition"
          >
            {lang === 'ta' ? 'மூடுக' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-agri-600 hover:bg-agri-700 active:bg-agri-800 text-white font-extrabold text-xs shadow-md shadow-agri-600/30 transition"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? (lang === 'ta' ? 'சேமிக்கிறது...' : 'Saving...') : lang === 'ta' ? 'சேமி' : 'Save Profile'}
          </button>
        </div>
      </div>
    </div>
  );
};
