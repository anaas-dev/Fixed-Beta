import { useState, useEffect, useRef } from 'react';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { usePomodoro } from '../context/PomodoroContext';
import { Header } from '../components/dashboard/Header';
import { ArrowLeft, Play, Pause, RotateCcw, Settings, CircleCheck, Timer, Maximize2, Minimize2, Shield, AlertTriangle, Lock } from 'lucide-react';
import { Button } from "../components/ui/button";
import { Slider } from "../components/ui/slider";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import clsx from 'clsx';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';
import { SupportModal } from '../components/dashboard/SupportModal';
import { SupportPopup } from '../components/dashboard/SupportPopup';

interface PomodoroTimerProps {
  onNavigate: (page: string) => void;
  onAddClick?: () => void;
  onClockClick?: () => void;
  onProfileClick?: () => void;
  onFocusSessionClick?: () => void;
}

export default function PomodoroTimer({ onNavigate, onAddClick, onClockClick, onProfileClick, onFocusSessionClick }: PomodoroTimerProps) {
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  
  // Web Blocker State
  const [isDistractionModalOpen, setIsDistractionModalOpen] = useState(false);
  const [blockedSites, setBlockedSites] = useState<string[]>(() => {
      if (typeof window !== 'undefined') {
          const saved = localStorage.getItem('pomodoroBlockedSites');
          return saved ? JSON.parse(saved) : [];
      }
      return [];
  });
  const [isStrictMode, setIsStrictMode] = useState(() => {
      if (typeof window !== 'undefined') {
          return localStorage.getItem('pomodoroStrictMode') === 'true';
      }
      return false;
  });

  useEffect(() => {
      localStorage.setItem('pomodoroBlockedSites', JSON.stringify(blockedSites));
  }, [blockedSites]);

  useEffect(() => {
      localStorage.setItem('pomodoroStrictMode', String(isStrictMode));
  }, [isStrictMode]);

  // Handle Fullscreen Changes
  useEffect(() => {
    const handleFullScreenChange = () => {
      setIsFullScreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullScreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullScreenChange);
  }, []);

  const toggleFullScreen = async () => {
    try {
        if (!isFullScreen) {
            await document.documentElement.requestFullscreen();
        } else {
            await document.exitFullscreen();
        }
    } catch (e) {
        console.error("Fullscreen toggle failed:", e);
        // Fallback for UI state if API fails
        setIsFullScreen(!isFullScreen);
    }
  };

  // Consume Context
  const {
    mode,
    timeLeft,
    isActive,
    focusDuration,
    shortBreakDuration,
    longBreakDuration,
    focusBeforeLongBreak,
    setFocusDuration,
    setShortBreakDuration,
    setLongBreakDuration,
    setFocusBeforeLongBreak,
    toggleTimer,
    resetTimer,
    switchMode,
    formatTime,
    getProgress,
    getStats,
    getChartData,
    timerCompleteTrigger
  } = usePomodoro();

  const [timeframe, setTimeframe] = useState<'today' | 'week' | 'month' | 'year' | 'all'>('today');
  const stats = getStats(timeframe);
  const chartData = getChartData(timeframe);

  // Distraction Detection (Strict Mode)
  useEffect(() => {
      const handleVisibilityChange = () => {
          if (document.hidden && isStrictMode && isActive && mode === 'focus') {
              // User left the tab while timer was running in strict mode!
              toggleTimer(); // Pause the timer
              setIsDistractionModalOpen(true);
              
              // If in fullscreen, exit it so they see the modal clearly upon return
              if (document.fullscreenElement) {
                  document.exitFullscreen().catch(() => {});
              }
          }
      };
      
      document.addEventListener("visibilitychange", handleVisibilityChange);
      return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [isStrictMode, isActive, toggleTimer, mode]);

  // Auto-exit fullscreen when timer completes
  const isFullScreenRef = useRef(isFullScreen);
  useEffect(() => { isFullScreenRef.current = isFullScreen; }, [isFullScreen]);

  useEffect(() => {
    if (timerCompleteTrigger > 0 && isFullScreenRef.current) {
        // Delay slightly to allow the timer to hit 00:00 visually
        setTimeout(() => {
            document.exitFullscreen().catch(() => {});
        }, 500);
    }
  }, [timerCompleteTrigger]);

  return (
    <div className={`min-h-screen text-white font-sans selection:bg-purple-500/30 transition-colors duration-500`}>
      {/* Background is now global in App.tsx via AnimatedBackground component */}

      {/* Global Progress Bar at Top of Screen */}
      <div className="fixed top-0 left-0 w-full h-1.5 z-[9999] pointer-events-none">
          <div 
             className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-1000 ease-linear shadow-[0_0_10px_rgba(168,85,247,0.5)]"
             style={{ width: `${getProgress()}%`, opacity: getProgress() > 0 ? 1 : 0 }}
          />
      </div>

      {/* Sidebar */}
      <Sidebar 
        currentPage="Tools" 
        onNavigate={onNavigate} 
        onSupportClick={() => setIsSupportPopupOpen(true)}
      />

      {/* Main Content */}
      <main className={`relative z-1 min-h-screen transition-all duration-300 ${isCollapsed ? 'pl-20' : 'pl-64'}`}>
        <div className="p-8 max-w-[1000px] mx-auto">
          <div className="flex items-center justify-between mb-8">
             <div className="flex items-center gap-4">
                 <button 
                    onClick={() => onNavigate('Tools')}
                    className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                 >
                    <ArrowLeft size={24} />
                 </button>
                 <div>
                    <div className="flex items-center gap-3 mb-1">
                        <Timer className="w-8 h-8 text-purple-400" />
                        <h1 className="text-3xl font-bold text-white">Pomodoro Timer</h1>
                    </div>
                    <p className="text-white/60">Stay focused and productive</p>
                 </div>
             </div>
             <div className="[&>div]:mb-0">
               <Header 
                   showGreeting={false} 
                   onAddClick={onAddClick}
                   onClockClick={onClockClick}
                   onWellbeingClick={() => onNavigate('Wellbeing')}
                   onProfileClick={onProfileClick}
                   onFocusSessionClick={onFocusSessionClick}
               />
             </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Timer Section */}
            <div className="lg:col-span-2 space-y-6">
                <div className={clsx(
                    "relative overflow-hidden flex flex-col items-center justify-center transition-all duration-300",
                    isFullScreen 
                        ? "fixed inset-0 z-[9999] bg-[#0f0e2e]" 
                        : "bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-8 shadow-xl min-h-[400px]"
                )}>
                    {/* Full Screen Background Gradient */}
                    {isFullScreen && (
                        <div className="absolute inset-0 pointer-events-none">
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-purple-600/10 blur-[120px] rounded-full"></div>
                            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#0f0e2e]/50"></div>
                        </div>
                    )}
                    <div className="absolute top-0 left-0 w-full h-1 bg-white/10">
                        <div 
                            className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-1000"
                            style={{ width: `${getProgress()}%` }}
                        />
                    </div>
                    
                    {/* Controls Overlay */}
                    <div className="absolute top-6 right-6 flex items-center gap-2 z-20">
                         {/* Deep Focus Toggle */}
                        <button
                            onClick={toggleFullScreen}
                            className={clsx(
                                "p-2 rounded-xl transition-all group",
                                isFullScreen 
                                    ? "bg-white/10 text-white hover:bg-red-500/20 hover:text-red-400" 
                                    : "text-white/40 hover:text-white hover:bg-white/10"
                            )}
                            title={isFullScreen ? "Exit Deep Focus" : "Enter Deep Focus"}
                        >
                            {isFullScreen ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
                            <span className="sr-only">{isFullScreen ? "Exit Focus Mode" : "Deep Focus Mode"}</span>
                        </button>
                    </div>

                    <div className="flex gap-2 mb-8 bg-black/20 p-1 rounded-full border border-white/5">
                        <button
                            onClick={() => switchMode('focus')}
                            className={clsx(
                                "px-4 py-2 rounded-full text-sm font-medium transition-all",
                                mode === 'focus' 
                                    ? "bg-purple-500 text-white shadow-lg cursor-default" 
                                    : "text-white/60 hover:text-white"
                            )}
                        >
                            Focus
                        </button>
                        <button
                            onClick={() => switchMode('shortBreak')}
                            className={clsx(
                                "px-4 py-2 rounded-full text-sm font-medium transition-all",
                                mode === 'shortBreak' 
                                    ? "bg-blue-500 text-white shadow-lg cursor-default" 
                                    : "text-white/60 hover:text-white"
                            )}
                        >
                            Short Break
                        </button>
                        <button
                            onClick={() => switchMode('longBreak')}
                            className={clsx(
                                "px-4 py-2 rounded-full text-sm font-medium transition-all",
                                mode === 'longBreak' 
                                    ? "bg-indigo-500 text-white shadow-lg cursor-default" 
                                    : "text-white/60 hover:text-white"
                            )}
                        >
                            Long Break
                        </button>
                    </div>

                    <div className="relative mb-8">
                        <div className="text-[8rem] font-bold tracking-tighter tabular-nums leading-none">
                            {formatTime(timeLeft)}
                        </div>
                        <div className="absolute -inset-8 bg-purple-500/20 blur-[100px] -z-10 rounded-full animate-pulse"></div>
                    </div>

                    <div className="flex items-center gap-4">
                        <button
                            onClick={toggleTimer}
                            className={clsx(
                                "h-16 w-16 rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95 shadow-xl",
                                isActive ? "bg-white/10 text-white hover:bg-white/20" : "bg-white text-purple-900 hover:bg-purple-50"
                            )}
                        >
                            {isActive ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
                        </button>
                        <button
                            onClick={resetTimer}
                            className="h-12 w-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-all"
                        >
                            <RotateCcw size={20} />
                        </button>
                    </div>
                </div>

                <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-6 shadow-xl">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-white">Session Stats</h3>
                    </div>

                    <div className="flex bg-black/20 rounded-lg p-1 mb-4">
                        {(['today', 'week', 'month', 'year', 'all'] as const).map((t) => (
                            <button
                                key={t}
                                onClick={() => setTimeframe(t)}
                                className={clsx(
                                    "flex-1 py-1 px-2 text-xs font-medium rounded-md transition-all capitalize",
                                    timeframe === t ? "bg-purple-500 text-white shadow" : "text-white/40 hover:text-white hover:bg-white/5"
                                )}
                            >
                                {t}
                            </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                        <div className="text-center p-4 bg-white/5 rounded-xl">
                            <div className="text-3xl font-bold text-white mb-1">{stats.sessions}</div>
                            <p className="text-white/40 text-xs uppercase tracking-wider">Sessions</p>
                        </div>
                        <div className="text-center p-4 bg-white/5 rounded-xl">
                            <div className="text-3xl font-bold text-white mb-1">
                                {Math.floor(stats.minutes / 60)}<span className="text-lg text-white/40 font-normal ml-0.5">h</span> {stats.minutes % 60}<span className="text-lg text-white/40 font-normal ml-0.5">m</span>
                            </div>
                            <p className="text-white/40 text-xs uppercase tracking-wider">Focus Time</p>
                        </div>
                    </div>
                    
                    <div className="h-48 w-full">
                        <ResponsiveContainer width="100%" height={192} minHeight={192}>
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#a855f7" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <XAxis 
                                    dataKey="label" 
                                    tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 10 }}
                                    axisLine={false}
                                    tickLine={false}
                                    interval={timeframe === 'month' ? 4 : timeframe === 'today' ? 3 : 0} // Skip labels to fit
                                />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#1e1b4b', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }}
                                    itemStyle={{ color: '#fff' }}
                                    cursor={{ stroke: 'rgba(255,255,255,0.1)' }}
                                    formatter={(value: number) => [`${Math.floor(value / 60)}h ${value % 60}m`, 'Focus']}
                                />
                                <Area 
                                    type="monotone" 
                                    dataKey="value" 
                                    stroke="#a855f7" 
                                    fillOpacity={1} 
                                    fill="url(#colorValue)" 
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Sidebar/Stats Section */}
            <div className="space-y-6">

                <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-6 shadow-xl">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="font-bold text-white">Settings</h3>
                    </div>

                    <div className="space-y-6">
                        <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                                <span className="text-white/60">Focus Duration</span>
                                <span className="text-white font-medium">{focusDuration} min</span>
                            </div>
                            <Slider 
                                value={[focusDuration]} 
                                onValueChange={(vals) => setFocusDuration(vals[0])}
                                max={240} 
                                min={1}
                                step={1}
                                className="py-2"
                            />
                        </div>

                        <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                                <span className="text-white/60">Short Break</span>
                                <span className="text-white font-medium">{shortBreakDuration} min</span>
                            </div>
                            <Slider 
                                value={[shortBreakDuration]} 
                                onValueChange={(vals) => setShortBreakDuration(vals[0])}
                                max={60} 
                                min={1}
                                step={1}
                                className="py-2"
                            />
                        </div>

                        <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                                <span className="text-white/60">Long Break</span>
                                <span className="text-white font-medium">{longBreakDuration} min</span>
                            </div>
                            <Slider 
                                value={[longBreakDuration]} 
                                onValueChange={(vals) => setLongBreakDuration(vals[0])}
                                max={180} 
                                min={5}
                                step={1}
                                className="py-2"
                            />
                        </div>

                        <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                                <span className="text-white/60">Sessions before Long Break</span>
                                <span className="text-white font-medium">{focusBeforeLongBreak}</span>
                            </div>
                            <Slider 
                                value={[focusBeforeLongBreak]} 
                                onValueChange={(vals) => setFocusBeforeLongBreak(vals[0])}
                                max={12} 
                                min={1}
                                step={1}
                                className="py-2"
                            />
                        </div>
                    </div>
                </div>
            </div>
          </div>
        </div>

        {/* Floating Action Button (Support/Chat) */}
        <div className="fixed bottom-8 right-8 z-50">
            <button 
                onClick={() => setIsChatbotOpen(true)}
                className="w-14 h-14 rounded-full bg-gradient-to-br from-[#d946ef] to-[#8b5cf6] flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-purple-500/30 hover:scale-110 transition-transform overflow-hidden p-2"
            >
                <img src={logoImage} alt="Logo" className="w-full h-full object-contain" />
            </button>
        </div>

        <SupportModal isOpen={isChatbotOpen} onOpenChange={setIsChatbotOpen} />
        <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />
        
        {/* Distraction Alert Overlay */}
        {isDistractionModalOpen && (
            <div className="fixed inset-0 z-[99999] bg-[#1e1b4b]/95 backdrop-blur-xl flex flex-col items-center justify-center p-8 animate-in fade-in duration-300">
                <div className="w-24 h-24 rounded-full bg-red-500/20 flex items-center justify-center mb-6 animate-pulse">
                    <AlertTriangle size={48} className="text-red-500" />
                </div>
                <h2 className="text-4xl font-bold text-white mb-4 text-center">Distraction Detected!</h2>
                <p className="text-xl text-white/60 mb-8 max-w-xl text-center leading-relaxed">
                    You left your focus zone. Remember your goal is to stay focused.
                </p>
                
                {blockedSites.length > 0 && (
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-8 w-full max-w-md">
                        <h4 className="text-xs font-bold text-white/40 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <Lock size={12} /> Sites you promised to avoid
                        </h4>
                        <div className="flex flex-wrap gap-2">
                            {blockedSites.map(site => (
                                <span key={site} className="px-3 py-1 bg-red-500/10 text-red-300 border border-red-500/20 rounded-full text-sm font-mono">
                                    {site}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                <Button 
                    onClick={() => {
                        setIsDistractionModalOpen(false);
                        toggleTimer(); // Resume
                        if (isFullScreen) document.documentElement.requestFullscreen().catch(() => {});
                    }}
                    className="h-14 px-8 rounded-full bg-white text-[#1e1b4b] hover:bg-white/90 font-bold text-lg shadow-2xl shadow-white/10"
                >
                    Resume Focus
                </Button>
            </div>
        )}
      </main>
    </div>
  );
}