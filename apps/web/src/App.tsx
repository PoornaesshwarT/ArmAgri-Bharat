import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  FullScanResult,
  runFullPipeline,
  ImageBuffer,
  UserProfile,
  HistoryScanRecord,
  AskExpertCase,
  OutboxItem,
  FarmPlot,
  PipelineOptions,
  CropHeadMetadata,
  CropHeadWeights,
  parseCropHeadWeights,
} from '@armagri/core';

import { createEngines } from './engines/createEngines';
import { LlamaModelSize } from './engines/WebLlmEngine';
import { Language } from './i18n/i18n';

import { Header } from './components/Header';
import { BottomNav, TabId } from './components/BottomNav';
import { OnboardingView } from './components/OnboardingView';
import { HomeView } from './components/HomeView';
import { CaptureView } from './components/CaptureView';
import { AnalysingView } from './components/AnalysingView';
import { ResultView } from './components/ResultView';
import { ReferView } from './components/ReferView';
import { AdvisoryCropView } from './components/AdvisoryCropView';
import { ErrorView } from './components/ErrorView';
import { MyCropsView } from './components/MyCropsView';
import { SchemesView } from './components/SchemesView';
import { HelpView } from './components/HelpView';
import { SettingsModal } from './components/SettingsModal';
import { DebugModal } from './components/DebugModal';
import { ProfileModal } from './components/ProfileModal';

interface SelectedCropInfo {
  id: string;
  nameEn: string;
  nameTa: string;
  tier: 'VERIFIED' | 'BETA' | 'ADVISORY';
  icon?: string;
}

// Deterministic FNV-1a 32-bit hash function for image buffer tracking
function computeFnv1aHex(data: Uint8ClampedArray | Uint8Array): string {
  let hash = 0x811c9dc5;
  const step = Math.max(1, Math.floor(data.length / 4096));
  for (let i = 0; i < data.length; i += step) {
    hash ^= data[i];
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [pipelineScreen, setPipelineScreen] = useState<
    'idle' | 'capture' | 'analysing' | 'result' | 'refer' | 'advisory' | 'error'
  >('idle');
  const [onboardingNeeded, setOnboardingNeeded] = useState<boolean | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [lang, setLang] = useState<Language>('en');
  const [modelSize, setModelSize] = useState<LlamaModelSize>('1B');
  
  // Independent scan vs advisory crop state (browsing advisory never taints scan crop)
  const [scanCropId, setScanCropId] = useState<string>('rice');
  const [advisoryCropId, setAdvisoryCropId] = useState<string>('rice');
  const [activeAdvisoryCrop, setActiveAdvisoryCrop] = useState<SelectedCropInfo | null>(null);
  const [pipelineError, setPipelineError] = useState<string | null>(null);

  // Engines
  const engines = useMemo(() => createEngines(modelSize), [modelSize]);
  const { visionEngine, llmEngine, ttsEngine, historyStore, productStore, cameraEngine } = engines;

  // Analysis & Scan state
  const [analysingStage, setAnalysingStage] = useState('Starting pipeline...');
  const [analysingPercent, setAnalysingPercent] = useState(0);
  const [streamingToken, setStreamingToken] = useState('');
  const [capturedDataUrl, setCapturedDataUrl] = useState<string | undefined>();
  const [currentScanResult, setCurrentScanResult] = useState<FullScanResult | null>(null);
  const [recentScans, setRecentScans] = useState<HistoryScanRecord[]>([]);
  const [cases, setCases] = useState<AskExpertCase[]>([]);

  // Modals
  const [showSettings, setShowSettings] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // In-memory cache for dynamic crop heads & crop verifier
  const headsCacheRef = useRef<Map<string, { weights: CropHeadWeights; metadata: CropHeadMetadata }>>(new Map());

  // Helper to fetch and parse binary crop heads
  const loadHead = async (
    modelName: string
  ): Promise<{ weights: CropHeadWeights; metadata: CropHeadMetadata } | null> => {
    if (headsCacheRef.current.has(modelName)) {
      return headsCacheRef.current.get(modelName)!;
    }
    try {
      const [metaRes, binRes] = await Promise.all([
        fetch(`/models/heads/${modelName}.json`),
        fetch(`/models/heads/${modelName}.bin`),
      ]);
      if (!metaRes.ok || !binRes.ok) return null;
      const metadata: CropHeadMetadata = await metaRes.json();
      const arrayBuf = await binRes.arrayBuffer();
      const weights = parseCropHeadWeights(arrayBuf, metadata);
      const parsed = { weights, metadata };
      headsCacheRef.current.set(modelName, parsed);
      return parsed;
    } catch (e) {
      return null;
    }
  };

  // Global Shift+D keyboard shortcut for dev tools
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.shiftKey && (e.key === 'D' || e.key === 'd')) {
        e.preventDefault();
        setShowDebug((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Initialize product storage and load user profile & history
  useEffect(() => {
    async function initProfileAndEngines() {
      await productStore.init();
      const p = await productStore.getProfile();
      setUserProfile(p);
      setLang(p.language);
      setOnboardingNeeded(!p.onboarded);

      if (p.plots && p.plots.length > 0) {
        setScanCropId(p.plots[0].cropId);
        setAdvisoryCropId(p.plots[0].cropId);
      }

      const scans = await productStore.getScans();
      setRecentScans(scans);

      const userCases = await productStore.getCases();
      setCases(userCases);

      // Initialize vision engine and TTS
      try {
        await visionEngine.init();
        await ttsEngine.init();
      } catch (e) {
        console.warn('Vision engine non-blocking init notice:', e);
      }

      // Pre-warm CropVerifier head in background
      loadHead('crop_verifier').catch(() => {});

      // Initialize Llama in background worker only if opted in and device capable
      if (p.aiHelperOptIn) {
        llmEngine.init(() => {}).catch(() => {});
      }
    }

    initProfileAndEngines();
  }, [productStore, visionEngine, ttsEngine, llmEngine]);

  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    if (!userProfile) return;
    const updated = { ...userProfile, ...updates };
    setUserProfile(updated);
    if (updates.language) setLang(updates.language);
    await productStore.saveProfile(updated);
  };

  const handleOnboardingComplete = async (onboardingData: Partial<UserProfile>) => {
    if (!userProfile) return;
    const updated: UserProfile = {
      ...userProfile,
      ...onboardingData,
      onboarded: true,
      updatedAt: Date.now(),
    };
    setUserProfile(updated);
    if (updated.language) setLang(updated.language);
    if (updated.plots && updated.plots.length > 0) {
      setScanCropId(updated.plots[0].cropId);
      setAdvisoryCropId(updated.plots[0].cropId);
    }
    setOnboardingNeeded(false);
    await productStore.saveProfile(updated);
  };

  // Run full pipeline
  const executePipelineOnImage = async (
    buffer: ImageBuffer,
    dataUrl?: string,
    selectedCrop?: SelectedCropInfo
  ) => {
    setCapturedDataUrl(dataUrl);
    setPipelineError(null);

    const cropId = (selectedCrop?.id || scanCropId || 'rice').toLowerCase();
    const cropTier =
      selectedCrop?.tier ||
      (['rice', 'tomato', 'potato'].includes(cropId)
        ? 'VERIFIED'
        : ['sugarcane', 'groundnut', 'cotton', 'maize'].includes(cropId)
        ? 'BETA'
        : 'ADVISORY');

    // Dedicated ADVISORY flow: skip vision model execution completely
    if (cropTier === 'ADVISORY') {
      setActiveAdvisoryCrop(
        selectedCrop || {
          id: cropId,
          nameEn: cropId,
          nameTa: cropId,
          tier: 'ADVISORY',
          icon: '🌾',
        }
      );
      setPipelineScreen('advisory');
      return;
    }

    setPipelineScreen('analysing');
    setStreamingToken('');
    setAnalysingPercent(5);
    setAnalysingStage('Checking image quality...');

    try {
      const imageHash = computeFnv1aHex(buffer.data);

      // Attempt to load CropVerifier and crop head
      let cropVerifierHead: any = undefined;
      let cropHead: any = undefined;

      try {
        const verifier = await loadHead('crop_verifier');
        if (verifier) cropVerifierHead = verifier;

        const head = await loadHead(cropId);
        if (head) cropHead = head;
      } catch (headErr) {
        console.warn('Head loading notice:', headErr);
      }

      const pipelineOpts: PipelineOptions = {
        selectedCropId: cropId,
        selectedCropName: selectedCrop?.nameEn || cropId,
        selectedCropNameTa: selectedCrop?.nameTa,
        cropTier,
        cropVerifierHead,
        cropHead,
        imageHash,
        engineUsed: 'WebVisionEngine (ONNX Runtime WASM SIMD)',
      };

      const result = await runFullPipeline(
        buffer,
        {
          vision: visionEngine,
          llm: llmEngine,
          history: historyStore,
        },
        (stageText: string, pct: number) => {
          setAnalysingStage(stageText);
          setAnalysingPercent(pct);
        },
        (token: string) => {
          setStreamingToken((prev) => prev + token);
        },
        pipelineOpts
      );

      setCurrentScanResult(result);

      if (result.gate.passed && result.gate.decision === 'DIAGNOSED') {
        setPipelineScreen('result');
      } else {
        setPipelineScreen('refer');
      }

      // Refresh recent scans
      const updated = await productStore.getScans();
      setRecentScans(updated);
    } catch (err: any) {
      console.error('Pipeline execution error:', err);
      setPipelineError(err?.message || 'Vision pipeline execution failure');
      setPipelineScreen('error');
    }
  };

  // Quick Test image handler (for offline, Playwright and matrix verification)
  const handleQuickTest = (imagePath: string, testName: string, cropOverride?: string) => {
    const cropId = (cropOverride || scanCropId || 'rice').toLowerCase();
    const tier = ['rice', 'tomato', 'potato'].includes(cropId)
      ? 'VERIFIED'
      : ['sugarcane', 'groundnut', 'cotton', 'maize'].includes(cropId)
      ? 'BETA'
      : 'ADVISORY';

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width || 224;
      canvas.height = img.height || 224;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        executePipelineOnImage(
          { width: canvas.width, height: canvas.height, data: imgData.data },
          imagePath,
          {
            id: cropId,
            nameEn: cropId,
            nameTa: cropId,
            tier,
          }
        );
      }
    };
    img.onerror = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 224;
      canvas.height = 224;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        if (imagePath.includes('non_leaf')) {
          ctx.fillStyle = '#5c4033';
          ctx.fillRect(0, 0, 224, 224);
        } else if (imagePath.includes('blurry')) {
          ctx.fillStyle = '#34d399';
          ctx.fillRect(0, 0, 224, 224);
        } else {
          ctx.fillStyle = '#15803d';
          ctx.fillRect(0, 0, 224, 224);
          ctx.fillStyle = imagePath.includes('severe') ? '#451a03' : '#92400e';
          ctx.beginPath();
          ctx.ellipse(112, 112, imagePath.includes('severe') ? 60 : 35, 28, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        const imgData = ctx.getImageData(0, 0, 224, 224);
        executePipelineOnImage(
          { width: 224, height: 224, data: imgData.data },
          canvas.toDataURL(),
          {
            id: cropId,
            nameEn: cropId,
            nameTa: cropId,
            tier,
          }
        );
      }
    };
    img.src = imagePath;
  };

  // Expose global test trigger on window for Playwright automated verification
  useEffect(() => {
    (window as any).armagriTestScan = (imagePath: string, label: string, crop?: string) => {
      handleQuickTest(imagePath, label, crop);
    };
    (window as any).armagriSetTab = (tab: TabId) => {
      setActiveTab(tab);
      setPipelineScreen('idle');
    };
  }, [scanCropId]);

  const handleSaveToCrop = async () => {
    if (currentScanResult?.vision && userProfile) {
      const crop = currentScanResult.vision.crop;
      if (!userProfile.selectedCrops.includes(crop) && !userProfile.selectedCrops.includes(crop.toLowerCase())) {
        await handleUpdateProfile({ selectedCrops: [...userProfile.selectedCrops, crop] });
      }
    }
  };

  const handleSubmitExpertCase = async (notes: string) => {
    if (!userProfile) return;
    const newCase: AskExpertCase = {
      id: `case_${Date.now()}`,
      deviceId: userProfile.deviceId,
      timestamp: Date.now(),
      crop: activeAdvisoryCrop?.nameEn || currentScanResult?.vision?.crop || 'Field Crop',
      cropTa: activeAdvisoryCrop?.nameTa || currentScanResult?.retrievedFacts?.cropTa || 'பயிர்',
      district: userProfile.district,
      farmerNotes: notes,
      photoDataUrl: capturedDataUrl,
      top1Class: currentScanResult?.vision?.label,
      confidence: currentScanResult?.vision?.confidence,
      status: 'pending',
    };

    await productStore.saveCase(newCase);
    await productStore.addToOutbox({
      id: `outbox_${newCase.id}`,
      type: 'ask_expert_case',
      payload: newCase,
      createdAt: Date.now(),
      status: 'queued',
      retries: 0,
    });

    const updatedCases = await productStore.getCases();
    setCases(updatedCases);
  };

  const handleRequestCrop = async (cropName: string) => {
    if (!userProfile) return;
    await productStore.addToOutbox({
      id: `outbox_crop_${cropName}_${Date.now()}`,
      type: 'crop_request',
      payload: { crop: cropName, district: userProfile.district, deviceId: userProfile.deviceId },
      createdAt: Date.now(),
      status: 'queued',
      retries: 0,
    });
  };

  const handleOpenAdvisory = (cropId?: string) => {
    if (cropId) {
      setAdvisoryCropId(cropId.toLowerCase());
    }
    setActiveTab('my_crops');
    setPipelineScreen('idle');
  };

  if (onboardingNeeded === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 rounded-full border-4 border-agri-600 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (onboardingNeeded) {
    return (
      <OnboardingView
        onComplete={handleOnboardingComplete}
        lang={lang}
        onSetLang={(l) => {
          setLang(l);
          if (userProfile) handleUpdateProfile({ language: l });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans">
      <Header
        lang={lang}
        onToggleLang={() => {
          const next = lang === 'en' ? 'ta' : 'en';
          setLang(next);
          handleUpdateProfile({ language: next });
        }}
        onOpenDebug={() => setShowDebug(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        avatarInitial={userProfile?.avatarInitial || '🌾'}
        currentScreen={pipelineScreen !== 'idle' ? pipelineScreen : activeTab}
      />

      <main className="flex-1 flex flex-col">
        {/* PIPELINE SCREENS */}
        {pipelineScreen === 'capture' && (
          <CaptureView
            cameraEngine={cameraEngine}
            initialCropId={scanCropId}
            userPlots={userProfile?.plots || []}
            onImageCaptured={(buf, url, crop) => {
              if (crop) setScanCropId(crop.id);
              executePipelineOnImage(buf, url, crop);
            }}
            onCancel={() => setPipelineScreen('idle')}
            onOpenAdvisory={handleOpenAdvisory}
            lang={lang}
          />
        )}

        {pipelineScreen === 'analysing' && (
          <AnalysingView
            stage={analysingStage}
            percent={analysingPercent}
            streamingToken={streamingToken}
            thumbnailUrl={capturedDataUrl}
            lang={lang}
          />
        )}

        {pipelineScreen === 'result' && currentScanResult && (
          <ResultView
            scanResult={currentScanResult}
            originalDataUrl={capturedDataUrl}
            ttsEngine={ttsEngine}
            lang={lang}
            onSaveToCrop={handleSaveToCrop}
            onAskExpert={() => {
              setActiveTab('help');
              setPipelineScreen('idle');
            }}
            onNewScan={() => setPipelineScreen('capture')}
          />
        )}

        {pipelineScreen === 'refer' && currentScanResult && (
          <ReferView
            gateReport={currentScanResult.gate}
            qualityReport={currentScanResult.quality}
            onRetake={() => setPipelineScreen('capture')}
            onViewAdvisory={handleOpenAdvisory}
            lang={lang}
          />
        )}

        {pipelineScreen === 'advisory' && (
          <AdvisoryCropView
            cropId={activeAdvisoryCrop?.id || scanCropId}
            cropNameEn={activeAdvisoryCrop?.nameEn || scanCropId}
            cropNameTa={activeAdvisoryCrop?.nameTa || activeAdvisoryCrop?.nameEn || scanCropId}
            cropIcon={activeAdvisoryCrop?.icon || '🌾'}
            photoDataUrl={capturedDataUrl}
            onAskExpert={handleSubmitExpertCase}
            onRetake={() => setPipelineScreen('capture')}
            lang={lang}
          />
        )}

        {pipelineScreen === 'error' && (
          <ErrorView
            errorMessage={pipelineError || undefined}
            onRetry={() => setPipelineScreen('capture')}
            onHome={() => {
              setPipelineScreen('idle');
              setActiveTab('home');
            }}
            lang={lang}
          />
        )}

        {/* 5 TAB SCREENS */}
        {pipelineScreen === 'idle' && activeTab === 'home' && (
          <HomeView
            onScanClick={() => setPipelineScreen('capture')}
            onOpenCrop={(c) => handleOpenAdvisory(c)}
            onSelectScan={(scan) => {
              // Can inspect scan
            }}
            plots={userProfile?.plots || []}
            onScanPlot={(plot) => {
              setScanCropId(plot.cropId);
              setPipelineScreen('capture');
            }}
            onOpenProfile={() => setIsProfileOpen(true)}
            recentScans={recentScans}
            selectedCrops={userProfile?.selectedCrops || ['rice', 'tomato', 'potato']}
            lang={lang}
          />
        )}

        {pipelineScreen === 'idle' && activeTab === 'scan' && (
          <CaptureView
            cameraEngine={cameraEngine}
            initialCropId={scanCropId}
            userPlots={userProfile?.plots || []}
            onImageCaptured={(buf, url, crop) => {
              if (crop) setScanCropId(crop.id);
              executePipelineOnImage(buf, url, crop);
            }}
            onCancel={() => setActiveTab('home')}
            onOpenAdvisory={handleOpenAdvisory}
            lang={lang}
          />
        )}

        {pipelineScreen === 'idle' && activeTab === 'my_crops' && (
          <MyCropsView
            selectedCrops={userProfile?.selectedCrops || ['rice', 'tomato', 'potato']}
            recentScans={recentScans}
            onSelectScan={() => {}}
            onRequestCrop={handleRequestCrop}
            initialCropId={advisoryCropId}
            lang={lang}
          />
        )}

        {pipelineScreen === 'idle' && activeTab === 'schemes' && <SchemesView lang={lang} />}

        {pipelineScreen === 'idle' && activeTab === 'help' && (
          <HelpView
            userDistrict={userProfile?.district || 'Coimbatore'}
            cases={cases}
            onSubmitCase={handleSubmitExpertCase}
            onOpenSettings={() => setShowSettings(true)}
            lang={lang}
          />
        )}
      </main>

      {/* 5-Tab Bottom Navigation Bar (visible during idle view) */}
      {pipelineScreen === 'idle' && (
        <BottomNav
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            setPipelineScreen('idle');
          }}
          lang={lang}
        />
      )}

      {/* Settings Modal */}
      {showSettings && userProfile && (
        <SettingsModal
          profile={userProfile}
          onUpdateProfile={handleUpdateProfile}
          onClose={() => setShowSettings(false)}
          lang={lang}
        />
      )}

      {/* Farmer Profile Modal */}
      {isProfileOpen && userProfile && (
        <ProfileModal
          isOpen={isProfileOpen}
          onClose={() => setIsProfileOpen(false)}
          profile={userProfile}
          onSaveProfile={handleUpdateProfile}
          lang={lang}
        />
      )}

      {/* Hidden Metrics / Debug Panel */}
      {showDebug && (
        <DebugModal
          lastScan={currentScanResult || undefined}
          onClose={() => setShowDebug(false)}
          lang={lang}
        />
      )}
    </div>
  );
};
