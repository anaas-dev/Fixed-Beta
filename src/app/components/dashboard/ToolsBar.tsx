import { Plus, Clock, Music, Users, HelpCircle, Heart, Wind, Headphones, PenLine, MoveDiagonal, Moon, Target, Sparkles } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useMusicPlayer } from '../../context/MusicPlayerContext';
import { useRelaxSound } from '../../context/RelaxSoundContext';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { toast } from "sonner";
import { MiniBreathingDialog } from '../wellbeing/MiniBreathingDialog';
import { QuickJournalDialog } from '../wellbeing/QuickJournalDialog';
import { MicroStretchDialog } from '../wellbeing/MicroStretchDialog';
import { CalmResetDialog } from '../wellbeing/CalmResetDialog';
import { MyWhyDialog } from '../wellbeing/MyWhyDialog';
import { RelaxSoundsDialog } from '../wellbeing/RelaxSoundsDialog';

interface ToolsBarProps {
  onAddClick?: () => void;
  onClockClick?: () => void;
  onWellbeingClick?: () => void;
  onProfileClick?: () => void;
  onFocusSessionClick?: () => void;
  onTutorialClick?: () => void;
  theme?: 'light' | 'dark';
}

export function ToolsBar({ 
  onAddClick, 
  onClockClick, 
  onWellbeingClick,
  onProfileClick, 
  onFocusSessionClick,
  onTutorialClick,
  theme = 'dark', 
}: ToolsBarProps) {
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [firstName, setFirstName] = useState("John");
  const { togglePlayer, isPlaying } = useMusicPlayer();
  const { isPlaying: isSoundPlaying } = useRelaxSound();
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  // Dialog States
  const [isBreathingOpen, setIsBreathingOpen] = useState(false);
  const [isJournalOpen, setIsJournalOpen] = useState(false);
  const [isStretchOpen, setIsStretchOpen] = useState(false);
  const [isCalmResetOpen, setIsCalmResetOpen] = useState(false);
  const [isMyWhyOpen, setIsMyWhyOpen] = useState(false);
  const [isRelaxSoundsOpen, setIsRelaxSoundsOpen] = useState(false);

  const isDark = theme === 'dark';
  const buttonBg = isDark ? 'text-white/60 hover:bg-white/10' : 'text-slate-500 hover:bg-slate-100';

  useEffect(() => {
    const loadProfile = () => {
      const savedImage = localStorage.getItem('profileImage');
      if (savedImage) {
        setProfileImage(savedImage);
      }
      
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

    window.addEventListener('profileImageUpdated', loadProfile);
    window.addEventListener('userProfileUpdated', loadProfile);
    return () => {
      window.removeEventListener('profileImageUpdated', loadProfile);
      window.removeEventListener('userProfileUpdated', loadProfile);
    };
  }, []);

  const handleToolClick = (tool: string) => {
      setIsPopoverOpen(false); // Close popover on selection
      
      // Save usage for "Surprise Me" logic
      if (tool !== 'Surprise Me') {
          localStorage.setItem('last_wellbeing_tool', tool);
      }

      switch(tool) {
          case 'Relax Sounds':
              setIsRelaxSoundsOpen(true);
              break;
          case 'Calm Reset':
              setIsCalmResetOpen(true);
              break;
          case 'My Why':
              setIsMyWhyOpen(true);
              break;
          case 'Mini-Breathing':
              setIsBreathingOpen(true);
              break;
          case 'Quick Journal':
              setIsJournalOpen(true);
              break;
          case 'Micro-Stretch':
              setIsStretchOpen(true);
              break;
          case 'Surprise Me':
              // Smart suggestion algorithm
              const lastUsed = localStorage.getItem('last_wellbeing_tool');
              const hour = new Date().getHours();
              let suggestion = 'Mini-Breathing';

              // 1. Time based
              if (hour >= 20 || hour <= 5) suggestion = 'Calm Reset'; // Night -> Calm
              else if (hour >= 6 && hour <= 10) suggestion = 'Quick Journal'; // Morning -> Intention
              else if (hour >= 14 && hour <= 16) suggestion = 'Micro-Stretch'; // Afternoon slump -> Move
              
              // 2. Variety check (don't recommend same thing twice)
              if (lastUsed === suggestion) {
                  const options = ['Mini-Breathing', 'Micro-Stretch', 'Relax Sounds'];
                  suggestion = options[Math.floor(Math.random() * options.length)];
              }

              // 3. Random fallback factor (30% chance to just pick random to keep it fresh)
              if (Math.random() > 0.7) {
                   const allOptions = ['Mini-Breathing', 'Quick Journal', 'Micro-Stretch', 'Relax Sounds', 'Calm Reset'];
                   suggestion = allOptions[Math.floor(Math.random() * allOptions.length)];
              }
              
              toast.info(`Surprise! We picked: ${suggestion}`);
              setTimeout(() => handleToolClick(suggestion), 100);
              break;
          default:
              toast.info(`Selected: ${tool}`);
      }
  };

  const wellbeingTools = [
      { id: 'Mini-Breathing', icon: <Wind size={24} className="text-rose-400" />, label: 'Mini-Breathing' },
      { id: 'Relax Sounds', icon: <Headphones size={24} className="text-sky-400" />, label: 'Relax Sounds' },
      { id: 'Quick Journal', icon: <PenLine size={24} className="text-amber-400" />, label: 'Quick Journal' },
      { id: 'Micro-Stretch', icon: <MoveDiagonal size={24} className="text-orange-400" />, label: 'Micro-Stretch' },
      { id: 'Calm Reset', icon: <Moon size={24} className="text-indigo-400" />, label: 'Calm Reset' },
      { id: 'My Why', icon: <Target size={24} className="text-red-400" />, label: 'My Why' },
      { id: 'Surprise Me', icon: <Sparkles size={24} className="text-yellow-200" />, label: 'Surprise Me' },
  ];

  return (
    <>
    <div className="flex items-center gap-4">
      {onAddClick && (
        <button 
            id="tour-add-button"
            onClick={onAddClick}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${buttonBg}`}
            title="Add New..."
        >
            <Plus size={20} />
        </button>
      )}

      {onWellbeingClick && (
        <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
            <PopoverTrigger asChild>
                <button 
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${buttonBg}`}
                    title="Wellbeing Tools"
                >
                    <Heart size={20} />
                </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-5 bg-[#1A1635] border border-white/5 shadow-2xl rounded-[32px]" sideOffset={12}>
                <div className="flex gap-4">
                    {wellbeingTools.map((tool) => (
                        <button
                            key={tool.id}
                            onClick={() => handleToolClick(tool.id)}
                            className="flex flex-col items-center gap-3 group w-24"
                        >
                            <div className="relative w-16 h-16 rounded-[24px] bg-[#2E2C50] group-hover:bg-[#3E3B68] border-2 border-transparent group-hover:border-white/10 flex items-center justify-center transition-all group-hover:scale-110 shadow-lg group-active:scale-95">
                                {tool.icon}
                                {/* Active Sound Indicator */}
                                {tool.id === 'Relax Sounds' && isSoundPlaying && (
                                    <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-green-400 border-2 border-[#1A1635] animate-pulse"></div>
                                )}
                            </div>
                            <span className="text-[11px] font-bold text-white/80 group-hover:text-white text-center leading-tight tracking-wide">
                                {tool.label}
                            </span>
                        </button>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
      )}
      
      {/* Rest of the buttons... */}

      {onClockClick && (
        <button 
            onClick={onClockClick}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${buttonBg}`}
            title="Pomodoro Timer"
        >
            <Clock size={20} />
        </button>
      )}
      
      <button 
          onClick={togglePlayer}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${isPlaying ? "text-cyan-400 bg-cyan-400/10" : buttonBg}`}
          title="Music Player"
      >
          <Music size={20} className={isPlaying ? "animate-pulse" : ""} />
      </button>

      {onFocusSessionClick && (
        <button 
            onClick={onFocusSessionClick}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${buttonBg}`}
            title="Social"
        >
            <Users size={20} />
        </button>
      )}
      
      {onTutorialClick && (
        <button 
            onClick={onTutorialClick}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${buttonBg}`}
            title="App Guide"
        >
            <HelpCircle size={20} />
        </button>
      )}

      {onProfileClick && (
        <button 
            onClick={onProfileClick}
            className="transition-transform hover:scale-105 active:scale-95 ml-2 cursor-pointer"
            title="Profile & Settings"
        >
            {profileImage ? (
                <img src={profileImage} alt="Profile" className={`w-10 h-10 rounded-full object-cover ${isDark ? 'border border-white/10' : 'border border-slate-200'}`} />
            ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-indigo-500 flex items-center justify-center text-white font-bold">
                    {firstName ? firstName[0].toUpperCase() : 'J'}
                </div>
            )}
        </button>
      )}
    </div>

    {/* Wellbeing Tool Dialogs */}
    <MiniBreathingDialog isOpen={isBreathingOpen} onOpenChange={setIsBreathingOpen} />
    <QuickJournalDialog isOpen={isJournalOpen} onOpenChange={setIsJournalOpen} />
    <MicroStretchDialog isOpen={isStretchOpen} onOpenChange={setIsStretchOpen} />
    <CalmResetDialog isOpen={isCalmResetOpen} onOpenChange={setIsCalmResetOpen} />
    <MyWhyDialog isOpen={isMyWhyOpen} onOpenChange={setIsMyWhyOpen} />
    <RelaxSoundsDialog isOpen={isRelaxSoundsOpen} onOpenChange={setIsRelaxSoundsOpen} />
    </>
  );
}