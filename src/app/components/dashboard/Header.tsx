import { Search } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { ToolsBar } from './ToolsBar';

interface HeaderProps {
  onSearchClick?: () => void;
  onAddClick?: () => void;
  onProfileClick?: () => void;
  onClockClick?: () => void;
  onWellbeingClick?: () => void;
  onFocusSessionClick?: () => void;
  onTutorialClick?: () => void;
  showGreeting?: boolean;
  theme?: 'light' | 'dark';
  streak?: number;
}

export function Header({ onSearchClick, onAddClick, onProfileClick, onClockClick, onWellbeingClick, onFocusSessionClick, onTutorialClick, showGreeting = true, theme = 'dark', streak = 0 }: HeaderProps) {
  const [firstName, setFirstName] = useState("John");
  const { t } = useLanguage();

  const isDark = theme === 'dark';
  const textColor = isDark ? 'text-white' : 'text-slate-900';
  const subTextColor = isDark ? 'text-white/60' : 'text-slate-500';
  const searchBg = isDark ? 'bg-[#2e1065]/30 border-white/10 text-white/40 hover:bg-[#2e1065]/60 hover:text-white hover:border-white/20' : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-600 shadow-sm';
  const kbdBg = isDark ? 'bg-white/5 border-white/5' : 'bg-slate-100 border-slate-200 text-slate-500';

  useEffect(() => {
    const loadProfile = () => {
      const savedProfile = localStorage.getItem('userProfile');
      if (savedProfile) {
        try {
            const parsed = JSON.parse(savedProfile);
            if (parsed.firstName) setFirstName(parsed.firstName);
        } catch (e) {
            console.error("Failed to parse user profile", e);
        }
      }
    };

    loadProfile();
    window.addEventListener('userProfileUpdated', loadProfile);
    return () => {
      window.removeEventListener('userProfileUpdated', loadProfile);
    };
  }, []);

  return (
    <div className={`flex flex-col md:flex-row md:items-center ${showGreeting || onSearchClick ? 'justify-between' : 'justify-end'} mb-6 md:mb-8 gap-4 md:gap-0`}>
      {onSearchClick ? (
        <div className="flex-1 w-full md:max-w-xl md:mr-8">
          <button 
            onClick={onSearchClick}
            className={`w-full flex items-center gap-3 px-6 py-4 rounded-2xl border transition-all group text-left backdrop-blur-sm ${searchBg} ${isDark ? 'shadow-lg shadow-purple-900/10' : ''}`}
          >
            <Search size={22} className={`transition-transform group-hover:scale-110 ${isDark ? 'text-purple-400' : 'text-slate-400 group-hover:text-purple-500'}`} />
            <span className="font-medium text-lg">{t("Search for a course...")}</span>
            <div className="ml-auto flex gap-1">
               <span className={`text-xs px-2 py-1 rounded border font-mono ${kbdBg}`}>Cmd</span>
               <span className={`text-xs px-2 py-1 rounded border font-mono ${kbdBg}`}>K</span>
            </div>
          </button>
        </div>
      ) : showGreeting ? (
        <div>
          <h1 className={`text-3xl font-bold mb-1 flex items-center gap-2 ${textColor}`}>
            {t("Welcome back,")} {firstName}! <span className="text-3xl">👋</span>
          </h1>
          <p className={`${subTextColor} font-medium`}>{t("Let's continue your learning journey")}</p>
        </div>
      ) : null}

      <ToolsBar 
        onAddClick={onAddClick}
        onClockClick={onClockClick}
        onWellbeingClick={onWellbeingClick}
        onProfileClick={onProfileClick}
        onFocusSessionClick={onFocusSessionClick}
        onTutorialClick={onTutorialClick}
        theme={theme}
      />
    </div>
  );
}