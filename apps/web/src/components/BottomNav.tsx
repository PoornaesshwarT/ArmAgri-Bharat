import React from 'react';
import { Home, Camera, Sprout, Landmark, HelpCircle } from 'lucide-react';
import { Language, t } from '../i18n/i18n';

export type TabId = 'home' | 'scan' | 'my_crops' | 'schemes' | 'help';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  lang: Language;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab, lang }) => {
  const items: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: t('nav.home', lang), icon: <Home className="w-5 h-5" /> },
    { id: 'my_crops', label: t('nav.my_crops', lang), icon: <Sprout className="w-5 h-5" /> },
    {
      id: 'scan',
      label: t('nav.scan', lang),
      icon: (
        <div className="w-12 h-12 -mt-5 rounded-full bg-agri-600 border-4 border-white shadow-lg flex items-center justify-center text-white active:scale-95 transition">
          <Camera className="w-6 h-6" />
        </div>
      ),
    },
    { id: 'schemes', label: t('nav.schemes', lang), icon: <Landmark className="w-5 h-5" /> },
    { id: 'help', label: t('nav.help', lang), icon: <HelpCircle className="w-5 h-5" /> },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-40 safe-bottom">
      <div className="max-w-md mx-auto flex items-center justify-around h-16 px-2">
        {items.map((item) => {
          const isActive = activeTab === item.id;
          if (item.id === 'scan') {
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className="flex flex-col items-center justify-center relative focus:outline-none"
                style={{ minWidth: '48px', minHeight: '48px' }}
                aria-label={item.label}
              >
                {item.icon}
                <span className="text-[10px] font-bold text-agri-700 mt-0.5">{item.label}</span>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center flex-1 py-1 focus:outline-none transition active:scale-95 ${
                isActive ? 'text-agri-700 font-bold' : 'text-slate-500 font-medium hover:text-slate-700'
              }`}
              style={{ minHeight: '48px' }}
              aria-label={item.label}
            >
              <div className={isActive ? 'text-agri-600' : 'text-slate-500'}>{item.icon}</div>
              <span className="text-[10px] mt-1 truncate max-w-[64px]">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
