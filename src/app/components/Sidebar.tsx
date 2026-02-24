import { House, BookOpen, Calendar, Settings, MessageCircle, Zap, ChevronLeft, ChevronRight, Wrench, CircleHelp, Heart } from 'lucide-react';
import clsx from 'clsx';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';
import { useState } from 'react';
import { SubscriptionDialog } from './dashboard/SubscriptionDialog';
import { useSidebar } from '../context/SidebarContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useSubscription } from '../context/SubscriptionContext';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onSupportClick?: () => void;
}

const navItems = [
  { icon: House, label: 'Home' },
  { icon: BookOpen, label: 'Courses' },
  { icon: Calendar, label: 'Schedule' },
  { icon: Heart, label: 'Wellbeing' },
  { icon: Wrench, label: 'Tools' },
  { icon: Settings, label: 'Settings' },
  { icon: CircleHelp, label: 'Support' },
];

export function Sidebar({ currentPage, onNavigate, onSupportClick }: SidebarProps) {
  const [isSubscriptionOpen, setIsSubscriptionOpen] = useState(false);
  const { isCollapsed, toggleSidebar } = useSidebar();
  const { isDarkTheme } = useTheme();
  const { t } = useLanguage();
  const { status, daysRemaining } = useSubscription();
  const [toggleTop, setToggleTop] = useState(0);

  return (
    <div className={clsx(
        "hidden md:flex h-screen backdrop-blur-xl border-r flex-col fixed left-0 top-0 z-40 font-sans transition-all duration-300",
        "bg-[#2e2b5b]/40 border-white/5 text-white",
        isCollapsed ? "w-20 p-4" : "w-64 p-6"
    )}>
      {/* Edge Sensor and Toggle Button */}
      <div 
        className="absolute top-0 -right-3 bottom-0 w-6 z-50 hover:bg-white/0 group flex justify-center cursor-col-resize"
        onMouseMove={(e) => {
            setToggleTop(e.clientY);
        }}
        onClick={(e) => {
          // Prevent clicking the strip from toggling unless it's on the button
          if (e.target === e.currentTarget) return;
        }}
      >
         <button 
             onClick={(e) => {
               e.stopPropagation();
               toggleSidebar();
             }}
             style={{ top: `${toggleTop}px` }}
             className="absolute w-6 h-6 bg-[#6d28d9] rounded-full flex items-center justify-center text-white shadow-lg transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:scale-110"
         >
             {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
         </button>
      </div>

      {/* Logo */}
      <div className={clsx("mb-10 flex items-center transition-all", isCollapsed ? "justify-center" : "gap-3")}>
        <img src={logoImage} alt="Logo" className="w-10 h-10 object-contain" />
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-2">
        {navItems.map((item) => {
          const isActive = currentPage === item.label;
          return (
          <button
            key={item.label}
            id={`tour-nav-${item.label.toLowerCase()}`}
            onClick={() => {
                if (item.label === 'Support' && onSupportClick) {
                    onSupportClick();
                } else {
                    onNavigate(item.label);
                }
            }}
            title={isCollapsed ? t(item.label) : undefined}
            className={clsx(
              "w-full flex items-center rounded-xl transition-colors text-sm font-medium",
              isCollapsed ? "justify-center p-3" : "gap-4 px-4 py-3",
              isActive
                ? "bg-white/10 text-white shadow-lg shadow-purple-500/10" 
                : "text-white/60 hover:text-white hover:bg-white/5"
            )}
          >
            <item.icon size={20} />
            {!isCollapsed && <span>{t(item.label)}</span>}
          </button>
        )})}
      </nav>

      {/* Bottom Actions */}
      <div className="space-y-6 mt-auto">
        {!isCollapsed ? (
             <div className={clsx(
                "p-5 rounded-2xl border relative overflow-hidden transition-all duration-300 opacity-100",
                "bg-[#2e1065]/50 border-white/5"
             )}>
             {/* Glow effect */}
             <div className="absolute -top-10 -right-10 w-24 h-24 bg-purple-500 blur-3xl opacity-20 rounded-full pointer-events-none"></div>
             
             {status === 'trial' ? (
                <>
                  <h4 className="font-bold mb-1 whitespace-nowrap text-white">Free Trial</h4>
                  <p className="text-xs text-white/60 mb-2">{daysRemaining} days left</p>
                  <p className="text-[10px] text-white/40 mb-3">No credit card required</p>
                </>
             ) : (
                <h4 className="font-bold mb-1 whitespace-nowrap text-white">Go unlimited!</h4>
             )}

             <button 
                onClick={() => setIsSubscriptionOpen(true)}
                className="w-full mt-1 py-2 px-4 bg-gradient-to-r from-[#8b5cf6] to-[#d946ef] rounded-lg text-xs font-bold text-white flex items-center justify-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap"
             >
               <Zap size={14} fill="currentColor" />
               {status === 'trial' ? 'Upgrade Now' : 'Upgrade'}
             </button>
        </div>
        ) : (
            <div className="flex justify-center">
                 <button 
                    onClick={() => setIsSubscriptionOpen(true)}
                    className="w-10 h-10 bg-gradient-to-r from-[#8b5cf6] to-[#d946ef] rounded-lg flex items-center justify-center hover:opacity-90 transition-opacity"
                    title={status === 'trial' ? `${daysRemaining} days left` : "Upgrade"}
                 >
                   <Zap size={16} fill="currentColor" />
                 </button>
            </div>
        )}
      </div>

      <SubscriptionDialog 
        isOpen={isSubscriptionOpen} 
        onOpenChange={setIsSubscriptionOpen} 
      />
    </div>
  );
}
