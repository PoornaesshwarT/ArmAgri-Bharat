import React, { useRef } from 'react';
import { Globe, User } from 'lucide-react';
import { Language } from '../i18n/i18n';

interface HeaderProps {
  lang: Language;
  onToggleLang: () => void;
  onOpenDebug: () => void;
  onOpenProfile?: () => void;
  avatarInitial?: string;
  currentScreen: string;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  onToggleLang,
  onOpenDebug,
  onOpenProfile,
  avatarInitial = '🌾',
  currentScreen,
}) => {
  const timerRef = useRef<any>(null);

  const handleTouchStart = () => {
    timerRef.current = setTimeout(() => {
      onOpenDebug();
    }, 700); // 700ms long-press triggers debug panel
  };

  const handleTouchEnd = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-agri-950 text-white shadow-md select-none border-b border-agri-800 w-full max-w-full">
      <div className="max-w-md mx-auto px-3 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between w-full min-w-0">
        {/* App Title & Long-press trigger for Debug */}
        <div
          className="flex items-center space-x-2 cursor-pointer active:opacity-75 min-w-0 flex-1 mr-2"
          onMouseDown={handleTouchStart}
          onMouseUp={handleTouchEnd}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          title="Long press for developer debug"
        >
          <div className="w-8 h-8 rounded-full bg-agri-700 flex items-center justify-center font-bold text-white shadow-inner text-base shrink-0">
            🌱
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-extrabold text-sm sm:text-base leading-tight tracking-wide flex items-center gap-1 sm:gap-1.5 truncate">
              <span>ArmAgri</span>
              <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] bg-agri-800 text-emerald-300 px-1.5 py-0.5 rounded-full font-medium shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {lang === 'ta' ? 'ஆஃப்லைன்' : 'Offline'}
              </span>
            </h1>
            <p className="text-[9px] sm:text-[10px] text-agri-300 truncate">
              {lang === 'ta' ? 'TNAU & ICAR வழிகாட்டல்' : 'Based on TNAU / ICAR guidance'}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-1.5 shrink-0">
          {/* Language Toggle */}
          <button
            onClick={onToggleLang}
            className="flex items-center space-x-1 bg-agri-800 hover:bg-agri-700 active:bg-agri-600 border border-agri-700 px-2 py-1.5 rounded-xl text-xs font-bold text-agri-100 transition shrink-0"
            aria-label="Toggle language"
            style={{ minHeight: '36px' }}
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>{lang === 'ta' ? 'EN' : 'தமிழ்'}</span>
          </button>

          {/* Farmer Profile Avatar Button */}
          {onOpenProfile && (
            <button
              onClick={onOpenProfile}
              className="flex items-center justify-center bg-agri-800 hover:bg-agri-700 active:bg-agri-600 border border-agri-600 w-9 h-9 rounded-xl text-white shadow-sm transition shrink-0"
              aria-label={lang === 'ta' ? 'விவசாயி சுயவிவரம்' : 'Farmer profile'}
              title={lang === 'ta' ? 'விவசாயி சுயவிவரம் & பண்ணை' : 'Farmer Profile & Farm'}
            >
              <User className="w-4 h-4 text-emerald-300" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
