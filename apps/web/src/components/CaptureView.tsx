import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Camera, Image as ImageIcon, ArrowLeft, AlertCircle, Sparkles, Sprout, Search, BookOpen, Info, Check, RotateCcw } from 'lucide-react';
import { CameraEngine, ImageBuffer, FarmPlot, CROPS_CATALOG } from '@armagri/core';
import { Language, t } from '../i18n/i18n';
import { Camera as CapCamera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';

interface CropItem {
  id: string;
  nameEn: string;
  nameTa: string;
  icon: string;
  tier: 'VERIFIED' | 'BETA' | 'ADVISORY';
}

interface CaptureViewProps {
  cameraEngine: CameraEngine;
  onImageCaptured: (
    image: ImageBuffer,
    dataUrl: string,
    selectedCrop?: CropItem
  ) => void;
  onCancel: () => void;
  lang: Language;
  initialCropId?: string;
  userPlots?: FarmPlot[];
  onOpenAdvisory?: (cropId: string) => void;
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
  { id: 'all', nameEn: 'All Crops', nameTa: 'அனைத்தும்' },
  { id: 'cereals', nameEn: 'Cereals', nameTa: 'தானியங்கள்' },
  { id: 'pulses_oilseeds', nameEn: 'Pulses & Oilseeds', nameTa: 'பருப்பு & எண்ணெய்' },
  { id: 'cash_crops', nameEn: 'Cash Crops', nameTa: 'பணப்பயிர்கள்' },
  { id: 'vegetables', nameEn: 'Vegetables', nameTa: 'காய்கறிகள்' },
  { id: 'fruits_plantation', nameEn: 'Fruits & Orchard', nameTa: 'பழங்கள் & தோட்டம்' },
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

export const CaptureView: React.FC<CaptureViewProps> = ({
  cameraEngine,
  onImageCaptured,
  onCancel,
  lang,
  initialCropId,
  userPlots = [],
  onOpenAdvisory,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [streamActive, setStreamActive] = useState(false);
  const [streamNotice, setStreamNotice] = useState<string | null>(null);

  // Flow step: start with 'select_crop' unless a specific initialCropId was provided
  const [flowStep, setFlowStep] = useState<'select_crop' | 'capture' | 'preview'>(() => {
    return initialCropId ? 'capture' : 'select_crop';
  });

  // Preview confirmation states
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [previewBuffer, setPreviewBuffer] = useState<ImageBuffer | null>(null);

  // Search & filter state for crop picker
  const [cropSearch, setCropSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Build unified crops list
  const cropsCatalog = (CROPS_CATALOG || []) as Array<{
    id: string;
    nameEn: string;
    nameTa: string;
    icon: string;
    category: string;
  }>;

  // Selected crop state
  const [selectedCropId, setSelectedCropId] = useState<string>(() => {
    if (initialCropId) return initialCropId.toLowerCase();
    if (userPlots.length > 0) return userPlots[0].cropId.toLowerCase();
    return 'rice';
  });

  const selectedCrop = cropsCatalog.find((c) => c.id.toLowerCase() === selectedCropId.toLowerCase()) || {
    id: 'rice',
    nameEn: 'Rice (Paddy)',
    nameTa: 'நெல்',
    icon: '🌾',
    category: 'cereals',
  };

  const selectedCropTier: 'VERIFIED' | 'BETA' | 'ADVISORY' =
    CROP_TIERS[selectedCrop.id.toLowerCase()] || 'ADVISORY';

  const fullSelectedCrop: CropItem = {
    id: selectedCrop.id,
    nameEn: selectedCrop.nameEn,
    nameTa: selectedCrop.nameTa,
    icon: selectedCrop.icon,
    tier: selectedCropTier,
  };

  // Filter crops in 'select_crop' step
  const filteredCrops = useMemo(() => {
    return cropsCatalog.filter((c) => {
      const normCat = normalizeCategory(c.category);
      if (selectedCategory !== 'all' && normCat !== selectedCategory) return false;
      if (cropSearch.trim()) {
        const q = cropSearch.toLowerCase().trim();
        return (
          c.nameEn.toLowerCase().includes(q) ||
          c.nameTa.includes(q) ||
          c.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [cropsCatalog, selectedCategory, cropSearch]);

  // Attempt live camera stream if available in 'capture' step
  useEffect(() => {
    let isMounted = true;

    async function initLivePreview() {
      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setStreamNotice(t('capture.webcam_preview_error', lang));
        return;
      }

      try {
        if (videoRef.current) {
          await cameraEngine.start(videoRef.current);
          if (isMounted) setStreamActive(true);
        }
      } catch (err: any) {
        if (isMounted) {
          setStreamActive(false);
          setStreamNotice(t('capture.webcam_preview_error', lang));
        }
      }
    }

    if (flowStep === 'capture') {
      initLivePreview();
    }

    return () => {
      isMounted = false;
      cameraEngine.stop();
    };
  }, [cameraEngine, lang, flowStep]);

  // Downscale and process image to ImageBuffer (max 1024px to prevent mobile OOM)
  const processImageSource = (dataUrl: string) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1024;
      let targetW = img.width;
      let targetH = img.height;
      if (targetW > maxDim || targetH > maxDim) {
        if (targetW > targetH) {
          targetH = Math.round((targetH * maxDim) / targetW);
          targetW = maxDim;
        } else {
          targetW = Math.round((targetW * maxDim) / targetH);
          targetH = maxDim;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const imgData = ctx.getImageData(0, 0, targetW, targetH);
        const buffer: ImageBuffer = {
          width: targetW,
          height: targetH,
          data: imgData.data,
        };
        setPreviewBuffer(buffer);
        setPreviewDataUrl(dataUrl);
        setFlowStep('preview');
      }
    };
    img.src = dataUrl;
  };

  // Launch real native camera (Capacitor) or fallback to file input
  const handleTakePhoto = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        const photo = await CapCamera.getPhoto({
          quality: 90,
          allowEditing: false,
          resultType: CameraResultType.DataUrl,
          source: CameraSource.Camera,
        });
        if (photo.dataUrl) {
          processImageSource(photo.dataUrl);
          return;
        }
      } catch (err: any) {
        console.warn('Native camera capture notice:', err);
        if (err?.message?.toLowerCase().includes('cancel')) {
          return;
        }
      }
    }
    nativeCameraInputRef.current?.click();
  };

  // Launch gallery/file picker (Capacitor or web input)
  const handleGalleryUpload = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        const photo = await CapCamera.getPhoto({
          quality: 90,
          allowEditing: false,
          resultType: CameraResultType.DataUrl,
          source: CameraSource.Photos,
        });
        if (photo.dataUrl) {
          processImageSource(photo.dataUrl);
          return;
        }
      } catch (err: any) {
        console.warn('Gallery pick notice:', err);
        if (err?.message?.toLowerCase().includes('cancel')) {
          return;
        }
      }
    }
    galleryInputRef.current?.click();
  };

  // Handle capture from live stream
  const handleLiveCapture = async () => {
    if (!streamActive) return;
    try {
      const buffer = await cameraEngine.captureFrame();
      const canvas = document.createElement('canvas');
      canvas.width = buffer.width;
      canvas.height = buffer.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const imgData = ctx.createImageData(buffer.width, buffer.height);
        imgData.data.set(buffer.data);
        ctx.putImageData(imgData, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        setPreviewBuffer(buffer);
        setPreviewDataUrl(dataUrl);
        setFlowStep('preview');
      }
    } catch (err) {
      console.error('Live frame capture error:', err);
    }
  };

  // Handle file input changes
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        processImageSource(dataUrl);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Confirm photo and proceed to AI diagnosis pipeline
  const handleConfirmPhoto = () => {
    if (previewBuffer && previewDataUrl) {
      onImageCaptured(previewBuffer, previewDataUrl, fullSelectedCrop);
    }
  };

  // Retake / discard photo and return to camera view
  const handleRetakePhoto = () => {
    setPreviewDataUrl(null);
    setPreviewBuffer(null);
    setFlowStep('capture');
  };

  // STEP 1: "WHICH CROP IS THIS?" SELECTION SCREEN
  if (flowStep === 'select_crop') {
    return (
      <div className="max-w-md mx-auto p-4 space-y-4 pb-28 min-w-0 max-w-full">
        {/* Header */}
        <div className="flex items-center justify-between">
          <button
            onClick={onCancel}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 transition active:scale-95"
            aria-label={t('common.back', lang)}
            style={{ minWidth: '48px', minHeight: '48px' }}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="font-extrabold text-base text-slate-900">
            {lang === 'ta' ? 'பயிர் தேர்வு' : 'Select Crop'}
          </span>
          <div className="w-12" />
        </div>

        {/* Title */}
        <div className="space-y-1">
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Sprout className="w-5 h-5 text-agri-600" />
            <span>{lang === 'ta' ? 'இது எந்த பயிர்?' : 'Which crop is this?'}</span>
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {lang === 'ta'
              ? 'துல்லியமான நோயறிதலுக்கு நீங்கள் ஆய்வு செய்யும் பயிரைத் தேர்வு செய்யவும்.'
              : 'Select the crop you are photographing for calibrated AI diagnosis.'}
          </p>
        </div>

        {/* Farmer's Plots Section (1-tap quick select) */}
        {userPlots.length > 0 && (
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
              🌱 {lang === 'ta' ? 'என் வயல் பயிர்கள்' : 'My Farm Plots'}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {userPlots.map((plot) => (
                <button
                  key={plot.id}
                  onClick={() => {
                    setSelectedCropId(plot.cropId.toLowerCase());
                    setFlowStep('capture');
                  }}
                  className="p-3 bg-agri-50/70 hover:bg-agri-100/80 active:bg-agri-200 border border-agri-200 rounded-2xl text-left transition flex items-center gap-2.5"
                >
                  <span className="text-2xl shrink-0">🌾</span>
                  <div className="min-w-0">
                    <span className="font-extrabold text-xs text-agri-950 block truncate">
                      {lang === 'ta' ? plot.cropNameTa : plot.cropName}
                    </span>
                    <span className="text-[10px] text-agri-700 block">
                      {plot.areaAcres} {lang === 'ta' ? 'ஏக்கர்' : 'ac'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={cropSearch}
            onChange={(e) => setCropSearch(e.target.value)}
            placeholder={lang === 'ta' ? 'அனைத்து 25 பயிர்களிலும் தேடுக...' : 'Search all 25 crops (e.g. Rice, Chilli, வாழை)...'}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-agri-500 shadow-sm"
          />
        </div>

        {/* Category Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none min-w-0 max-w-full">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 whitespace-nowrap ${
                selectedCategory === cat.id
                  ? 'bg-agri-700 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {lang === 'ta' ? cat.nameTa : cat.nameEn}
            </button>
          ))}
        </div>

        {/* 25 Crops Grid */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
            {lang === 'ta' ? 'அனைத்து பயிர்கள்' : 'All Crops'} ({filteredCrops.length})
          </span>
          <div className="grid grid-cols-2 gap-2">
            {filteredCrops.map((c) => {
              const tier = CROP_TIERS[c.id.toLowerCase()] || 'ADVISORY';
              return (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedCropId(c.id.toLowerCase());
                    setFlowStep('capture');
                  }}
                  className="p-3 bg-white hover:bg-slate-50 active:bg-slate-100 border border-slate-200 rounded-2xl text-left transition flex items-center justify-between gap-1 shadow-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xl shrink-0">{c.icon}</span>
                    <div className="min-w-0">
                      <span className="font-extrabold text-xs text-slate-900 block truncate">
                        {lang === 'ta' ? c.nameTa : c.nameEn}
                      </span>
                      <span className="text-[10px] text-slate-500 block truncate capitalize">
                        {c.nameEn}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase shrink-0 ${
                      tier === 'VERIFIED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : tier === 'BETA'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {tier === 'VERIFIED' ? 'VERIFIED' : tier === 'BETA' ? 'BETA' : 'ADVISORY'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // STEP 2: CAMERA CAPTURE OR PREVIEW
  return (
    <div className="max-w-md mx-auto p-4 space-y-3 pb-24 min-w-0 max-w-full">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={flowStep === 'preview' ? handleRetakePhoto : () => setFlowStep('select_crop')}
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 transition active:scale-95"
          aria-label={t('common.back', lang)}
          style={{ minWidth: '48px', minHeight: '48px' }}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-extrabold text-base text-slate-900">
          {flowStep === 'preview'
            ? (lang === 'ta' ? 'இலை படம் உறுதிப்படுத்தல்' : 'Confirm Leaf Photo')
            : t('capture.title', lang)}
        </span>
        <div className="w-12" />
      </div>

      {/* Prominent Active Crop Chip Banner */}
      <div className="flex items-center justify-between bg-white border border-slate-200 rounded-2xl p-3 shadow-xs min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-2xl shrink-0">{selectedCrop.icon}</span>
          <div className="min-w-0">
            <span className="font-extrabold text-sm text-slate-900 truncate block">
              {lang === 'ta' ? selectedCrop.nameTa : selectedCrop.nameEn}
            </span>
            <span
              className={`inline-block text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${
                selectedCropTier === 'VERIFIED'
                  ? 'bg-emerald-100 text-emerald-800'
                  : selectedCropTier === 'BETA'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-blue-100 text-blue-800'
              }`}
            >
              {selectedCropTier === 'VERIFIED'
                ? lang === 'ta' ? '✓ சரிபார்க்கப்பட்டது (Verified)' : '✓ Verified AI'
                : selectedCropTier === 'BETA'
                ? lang === 'ta' ? '⚡ பீட்டா மாதிரி (Beta)' : '⚡ Beta AI'
                : lang === 'ta' ? '📖 வழிகாட்டல் கையேடு (Advisory)' : '📖 Advisory Guide'}
            </span>
          </div>
        </div>

        <button
          onClick={() => setFlowStep('select_crop')}
          className="shrink-0 text-xs font-bold text-agri-700 bg-agri-50 border border-agri-200 px-2.5 py-1.5 rounded-xl hover:bg-agri-100 transition active:scale-95"
        >
          {lang === 'ta' ? 'மாற்று' : 'Change Crop'}
        </button>
      </div>

      {/* Advisory Crop Notice Banner */}
      {selectedCropTier === 'ADVISORY' && (
        <div className="bg-blue-50 border border-blue-200 p-3 rounded-2xl space-y-1.5">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="text-[11px] text-blue-900 leading-snug">
              <p className="font-bold">
                {lang === 'ta'
                  ? `${selectedCrop.nameTa} — வழிகாட்டல் முறை (AI மாதிரி இல்லை)`
                  : `${selectedCrop.nameEn} — Advisory Mode (No AI Diagnosis)`}
              </p>
              <p className="text-blue-800 mt-0.5">
                {lang === 'ta'
                  ? 'இந்த பயிருக்கு நேரடி AI மாதிரி இல்லை. புகைப்படம் எடுத்த பிறகு சான்றளிக்கப்பட்ட நோய் வழிகாட்டல் மற்றும் உதவி எண்கள் வழங்கப்படும்.'
                  : 'No trained AI model exists yet for this crop. Capturing a leaf will provide certified TNAU/ICAR management guidance and expert contact options.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Hidden File Inputs for Native Camera and Gallery Fallbacks */}
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* VIEW: PREVIEW & CONFIRMATION */}
      {flowStep === 'preview' && previewDataUrl ? (
        <div className="space-y-3">
          <div className="relative aspect-[4/3] bg-slate-900 rounded-2xl overflow-hidden shadow-lg border border-slate-200">
            <img
              src={previewDataUrl}
              alt="Leaf Preview"
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-2 left-2 right-2 bg-black/60 backdrop-blur-md rounded-xl p-2.5 text-white flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <span>{selectedCrop.icon}</span>
                <span>{lang === 'ta' ? selectedCrop.nameTa : selectedCrop.nameEn}</span>
              </span>
              <span className="text-[10px] font-extrabold bg-agri-600 px-2 py-0.5 rounded-full">
                {lang === 'ta' ? 'படம் தயார்' : 'Ready'}
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <button
              onClick={handleConfirmPhoto}
              className="w-full bg-agri-600 hover:bg-agri-700 active:bg-agri-800 text-white font-extrabold text-base py-4 px-6 rounded-2xl shadow-lg flex items-center justify-center space-x-2 transition transform active:scale-98"
              style={{ minHeight: '52px' }}
            >
              <Check className="w-6 h-6 text-white" />
              <span>
                {selectedCropTier === 'ADVISORY'
                  ? (lang === 'ta' ? '📖 வழிகாட்டலைத் திற (View Guide)' : '📖 Open Advisory Guide')
                  : (lang === 'ta' ? '✓ நோயறிதல் செய் (Diagnose)' : '✓ Diagnose Leaf Now')}
              </span>
            </button>

            <button
              onClick={handleRetakePhoto}
              className="w-full bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-800 font-bold text-sm py-3 px-6 rounded-2xl border border-slate-300 shadow-sm flex items-center justify-center space-x-2 transition active:scale-98"
              style={{ minHeight: '46px' }}
            >
              <RotateCcw className="w-4 h-4 text-slate-600" />
              <span>{lang === 'ta' ? '🔄 மீண்டும் படம் எடு / மாற்று' : '🔄 Retake / Change Photo'}</span>
            </button>
          </div>
        </div>
      ) : (
        /* VIEW: CAMERA CAPTURE */
        <div className="space-y-3">
          {/* Camera Viewport Frame with Leaf Outline Guide */}
          <div className="relative aspect-[4/3] bg-slate-950 rounded-2xl overflow-hidden shadow-inner flex items-center justify-center">
            {streamActive ? (
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
            ) : (
              <div className="p-6 text-center text-slate-300 space-y-3">
                <AlertCircle className="w-8 h-8 mx-auto text-amber-400" />
                <p className="text-xs max-w-xs mx-auto leading-relaxed text-slate-300">
                  {streamNotice || t('capture.webcam_preview_error', lang)}
                </p>
              </div>
            )}

            {/* Guided Leaf Outline Overlay */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
              <div className="w-48 h-60 border-2 border-dashed border-emerald-400/90 rounded-[45%] flex items-center justify-center shadow-lg">
                <span className="text-[10px] font-bold bg-black/60 text-white px-2.5 py-1 rounded-full backdrop-blur-sm">
                  {lang === 'ta' ? 'இலையை நடுவில் வைக்கவும்' : 'Center Leaf Here'}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Actions: Native Camera & Gallery */}
          <div className="space-y-2.5 pt-1">
            {streamActive && (
              <button
                onClick={handleLiveCapture}
                className="w-full bg-agri-600 hover:bg-agri-700 active:bg-agri-800 text-white font-extrabold text-base py-3.5 px-6 rounded-2xl shadow-lg flex items-center justify-center space-x-2 transition transform active:scale-98"
                style={{ minHeight: '50px' }}
              >
                <Camera className="w-6 h-6" />
                <span>{lang === 'ta' ? 'நேரடி படமெடு' : 'Snap Live Photo'}</span>
              </button>
            )}

            {/* Real Phone Camera Launch Button */}
            <button
              onClick={handleTakePhoto}
              className="w-full bg-agri-700 hover:bg-agri-800 active:bg-agri-900 text-white font-extrabold text-base py-3.5 px-6 rounded-2xl shadow-md flex items-center justify-center space-x-3 transition transform active:scale-98"
              style={{ minHeight: '50px' }}
            >
              <Camera className="w-6 h-6 text-white" />
              <span>{t('capture.take_photo', lang)}</span>
            </button>

            {/* Gallery Upload Button */}
            <button
              onClick={handleGalleryUpload}
              className="w-full bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-800 font-bold text-sm py-3 px-6 rounded-2xl border border-slate-300 shadow-sm flex items-center justify-center space-x-2 transition active:scale-98"
              style={{ minHeight: '46px' }}
            >
              <ImageIcon className="w-5 h-5 text-agri-700" />
              <span>{t('capture.gallery_upload', lang)}</span>
            </button>
          </div>

          {/* Guided Scan Tips */}
          <div className="bg-emerald-50/70 border border-emerald-200 p-3.5 rounded-2xl space-y-1.5 text-xs text-emerald-950">
            <h4 className="font-bold text-[11px] uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              {t('capture.tips_title', lang)}
            </h4>
            <ul className="space-y-1 text-[11px] text-emerald-900">
              <li>🌿 {t('capture.tip_single_leaf', lang)}</li>
              <li>☀️ {t('capture.tip_daylight', lang)}</li>
              <li>🖐️ {t('capture.tip_steady', lang)}</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
