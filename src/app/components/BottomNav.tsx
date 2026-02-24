import { House, BookOpen, Calendar, Settings, Wrench, Heart } from 'lucide-react';
import clsx from 'clsx';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

interface BottomNavProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

const navItems = [
  { icon: House, label: 'Home' },
  { icon: BookOpen, label: 'Courses' },
  { icon: Calendar, label: 'Schedule' },
  { icon: Heart, label: 'Wellbeing' },
  { icon: Wrench, label: 'Tools' },
  { icon: Settings, label: 'Settings' },
];

export function BottomNav({ currentPage, onNavigate }: BottomNavProps) {
  const { isDarkTheme } = useTheme();
  const { t } = useLanguage();

  return (
    <div className={clsx(
        "fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around pb-safe pt-3 pb-3 px-2 border-t md:hidden backdrop-blur-xl transition-colors duration-300",
        isDarkTheme ? "bg-[#1e1b4b]/90 border-white/10 text-white" : "bg-white/90 border-slate-200 text-slate-600"
    )}>
      {navItems.slice(0, 5).map((item) => {
        const isActive = currentPage === (item.target || item.label);
        return (
          <button
            key={item.label}
            onClick={() => onNavigate(item.target || item.label)}
            className={clsx(
              "flex flex-col items-center justify-center p-1 rounded-xl transition-all w-14 gap-1",
              isActive 
                ? (isDarkTheme ? "text-purple-400" : "text-purple-600") 
                : "text-current opacity-60 hover:opacity-100"
            )}
          >
            <item.icon size={22} className={isActive ? "fill-current/20" : ""} />
            <span className="text-[9px] font-medium truncate w-full text-center">{t(item.label)}</span>
          </button>
        )
      })}
    </div>
  );
}
