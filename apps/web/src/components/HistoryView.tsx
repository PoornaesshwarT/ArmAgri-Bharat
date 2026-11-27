import React, { useEffect, useState } from 'react';
import { HistoryStore, HistoryScanRecord } from '@armagri/core';
import { ArrowLeft, Download, Trash2, Calendar, ShieldCheck, AlertTriangle } from 'lucide-react';

interface HistoryViewProps {
  historyStore: HistoryStore;
  onBack: () => void;
  lang: 'en' | 'ta';
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  historyStore,
  onBack,
  lang,
}) => {
  const [scans, setScans] = useState<HistoryScanRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const list = await historyStore.getScans();
        setScans(list);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [historyStore]);

  const handleExport = async () => {
    const jsonStr = await historyStore.exportJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `armagri_history_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClear = async () => {
    if (confirm(lang === 'ta' ? 'அனைத்து பதிவுகளையும் அழிக்கவா?' : 'Clear all history scans?')) {
      await historyStore.clear();
      setScans([]);
    }
  };

  return (
    <div className="max-w-md mx-auto p-4 space-y-4 pb-12">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="p-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-bold text-sm text-slate-800">
          {lang === 'ta' ? 'கடந்த கால ஸ்கேன்கள்' : 'Local Scan History'}
        </span>
        <div className="flex items-center gap-1">
          {scans.length > 0 && (
            <>
              <button
                onClick={handleExport}
                className="p-2 rounded-xl bg-agri-100 hover:bg-agri-200 text-agri-800 transition"
                title="Export JSON"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                onClick={handleClear}
                className="p-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 transition"
                title="Clear"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400 text-xs">
          Loading scans...
        </div>
      ) : scans.length === 0 ? (
        <div className="text-center py-16 text-slate-400 space-y-2">
          <Calendar className="w-10 h-10 mx-auto text-slate-300" />
          <p className="text-sm font-medium text-slate-600">
            {lang === 'ta' ? 'பதிவுகள் எதுவும் இல்லை' : 'No scans recorded yet'}
          </p>
          <p className="text-xs text-slate-400">
            {lang === 'ta' ? 'முதல் இலையை ஸ்கேன் செய்து தொடங்கவும்' : 'Take your first leaf photo to record diagnosis'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {scans.map((item) => {
            const dateStr = new Date(item.timestamp).toLocaleString();
            const isDiagnosed = item.gateDecision === 'DIAGNOSED';

            return (
              <div
                key={item.id}
                className="p-3.5 bg-white border border-slate-200 rounded-2xl shadow-sm flex items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    {isDiagnosed ? (
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                        {item.crop}
                      </span>
                    ) : (
                      <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Referral
                      </span>
                    )}
                    <span className="text-[10px] text-slate-400">{dateStr}</span>
                    {item.modelVersion && (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        {item.modelVersion}
                      </span>
                    )}
                  </div>

                  <h4 className="font-bold text-sm text-slate-900 leading-snug">
                    {item.prediction}
                  </h4>

                  <div className="text-xs text-slate-500 flex items-center gap-3">
                    <span>Conf: {Math.round(item.confidence * 100)}%</span>
                    <span>Sev: {item.severityPercent}% ({item.severityBand})</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-mono text-slate-400 block">
                    {item.metrics?.totalLatencyMs ? `${item.metrics.totalLatencyMs}ms` : ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

