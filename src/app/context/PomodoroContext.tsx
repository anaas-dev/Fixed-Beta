import React, { createContext, useContext, useState, useEffect, useRef, useMemo } from 'react';
import { playFocusEndSound, playShortBreakEndSound, playLongBreakEndSound } from '@/utils/sound';
import { toast } from 'sonner';

type TimerMode = 'focus' | 'shortBreak' | 'longBreak';

interface SessionRecord {
  timestamp: number;
  durationMinutes: number;
}

export type StatsTimeframe = 'today' | 'week' | 'month' | 'year' | 'all';

interface PomodoroContextType {
  mode: TimerMode;
  timeLeft: number;
  isActive: boolean;
  focusDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  focusBeforeLongBreak: number;
  sessionsCompleted: number;
  timerCompleteTrigger: number;
  setFocusDuration: (duration: number) => void;
  setShortBreakDuration: (duration: number) => void;
  setLongBreakDuration: (duration: number) => void;
  setFocusBeforeLongBreak: (count: number) => void;
  toggleTimer: () => void;
  resetTimer: () => void;
  switchMode: (newMode: TimerMode) => void;
  formatTime: (seconds: number) => string;
  getProgress: () => number;
  getStats: (timeframe: StatsTimeframe) => { sessions: number; minutes: number };
  getChartData: (timeframe: StatsTimeframe) => { label: string; value: number }[];
  
  // Strict Mode
  isStrictMode: boolean;
  setStrictMode: (enabled: boolean) => void;
  blockedSites: string[];
  setBlockedSites: (sites: string[]) => void;
}

const PomodoroContext = createContext<PomodoroContextType | undefined>(undefined);

export function PomodoroProvider({ children }: { children: React.ReactNode }) {
  // Provider for Pomodoro timer state and logic
  // Settings State (Initialize from localStorage)
  // Force update v2
  const [focusDuration, setFocusDuration] = useState(() => {
    if (typeof window !== 'undefined') {
      return parseInt(localStorage.getItem('pomodoroFocusDuration') || "25");
    }
    return 25;
  });
  const [shortBreakDuration, setShortBreakDuration] = useState(() => {
    if (typeof window !== 'undefined') {
      return parseInt(localStorage.getItem('pomodoroShortBreakDuration') || "5");
    }
    return 5;
  });
  const [longBreakDuration, setLongBreakDuration] = useState(() => {
    if (typeof window !== 'undefined') {
      return parseInt(localStorage.getItem('pomodoroLongBreakDuration') || "15");
    }
    return 15;
  });
  const [focusBeforeLongBreak, setFocusBeforeLongBreak] = useState(() => {
    if (typeof window !== 'undefined') {
      return parseInt(localStorage.getItem('pomodoroFocusBeforeLongBreak') || "4");
    }
    return 4;
  });

  // Strict Mode State
  const [isStrictMode, setIsStrictMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('pomodoroStrictMode') === 'true';
    }
    return false;
  });

  const [blockedSites, setBlockedSites] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('pomodoroBlockedSites');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });

  // History State
  const [sessionHistory, setSessionHistory] = useState<SessionRecord[]>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('pomodoroHistory');
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch (e) {
          console.error("Failed to parse pomodoro history", e);
          return [];
        }
      }
    }
    return [];
  });

  // Timer State
  const [viewMode, setViewMode] = useState<TimerMode>('focus');
  const [activeMode, setActiveMode] = useState<TimerMode>('focus');
  const [activeTimeLeft, setActiveTimeLeft] = useState(focusDuration * 60);
  const [isActive, setIsActive] = useState(false); // Controls the RUNNING timer (activeMode)
  const [sessionsCompleted, setSessionsCompleted] = useState(0); 
  const [timerCompleteTrigger, setTimerCompleteTrigger] = useState(0);

  const timerRef = useRef<number | null>(null);

  // Sync settings to localStorage
  useEffect(() => {
    localStorage.setItem('pomodoroFocusDuration', focusDuration.toString());
  }, [focusDuration]);

  useEffect(() => {
    localStorage.setItem('pomodoroShortBreakDuration', shortBreakDuration.toString());
  }, [shortBreakDuration]);

  useEffect(() => {
    localStorage.setItem('pomodoroLongBreakDuration', longBreakDuration.toString());
  }, [longBreakDuration]);

  useEffect(() => {
    localStorage.setItem('pomodoroFocusBeforeLongBreak', focusBeforeLongBreak.toString());
  }, [focusBeforeLongBreak]);

  useEffect(() => {
    localStorage.setItem('pomodoroStrictMode', String(isStrictMode));
  }, [isStrictMode]);

  useEffect(() => {
    localStorage.setItem('pomodoroBlockedSites', JSON.stringify(blockedSites));
  }, [blockedSites]);

  // Sync history to localStorage
  useEffect(() => {
    localStorage.setItem('pomodoroHistory', JSON.stringify(sessionHistory));
  }, [sessionHistory]);

  // Initialize sessionsCompleted for today based on history
  useEffect(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStats = sessionHistory.filter(s => s.timestamp >= today.getTime());
    setSessionsCompleted(todayStats.length);
  }, [sessionHistory]); 

  // Update activeTimeLeft when duration settings change IF the timer is NOT active
  // This updates the *pending* duration for the active mode
  useEffect(() => {
    if (!isActive) {
      if (activeMode === 'focus') setActiveTimeLeft(focusDuration * 60);
      else if (activeMode === 'shortBreak') setActiveTimeLeft(shortBreakDuration * 60);
      else if (activeMode === 'longBreak') setActiveTimeLeft(longBreakDuration * 60);
    }
  }, [focusDuration, shortBreakDuration, longBreakDuration, activeMode, isActive]);

  // Timer Logic (Background Engine)
  useEffect(() => {
    // Strict Mode Visibility/Blur Detection
    const handleVisibilityChange = () => {
      if (document.hidden && isStrictMode && isActive && activeMode === 'focus') {
        setIsActive(false);
        const sitesList = blockedSites.length > 0 
           ? blockedSites.join(', ')
           : "No specific sites blocked, but focus is enforced.";
           
        toast.warning("Strict Mode Enforced", {
          description: "Timer paused because you left the app. Stay focused! Blocked: " + sitesList,
          duration: 5000,
        });
      }
    };

    const handleWindowBlur = () => {
      if (isStrictMode && isActive && activeMode === 'focus') {
        setIsActive(false);
         const sitesList = blockedSites.length > 0 
           ? blockedSites.join(', ')
           : "No specific sites blocked, but focus is enforced.";

        toast.warning("Strict Mode Enforced", {
          description: "Timer paused because you switched windows. Stay focused! Blocked: " + sitesList,
          duration: 5000,
        });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [isStrictMode, isActive, activeMode, blockedSites]);

  useEffect(() => {
    if (isActive && activeTimeLeft > 0) {
      timerRef.current = window.setInterval(() => {
        setActiveTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (activeTimeLeft === 0 && isActive) {
      // Timer Finished
      setIsActive(false);
      if (timerRef.current) clearInterval(timerRef.current);
      
      if (activeMode === 'focus') {
        const newRecord: SessionRecord = {
            timestamp: Date.now(),
            durationMinutes: focusDuration
        };
        setSessionHistory(prev => [...prev, newRecord]);
        setSessionsCompleted(prev => prev + 1);
        playFocusEndSound();
      } else if (activeMode === 'shortBreak') {
        playShortBreakEndSound();
      } else if (activeMode === 'longBreak') {
        playLongBreakEndSound();
      }
      
      setTimerCompleteTrigger(Date.now());
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, activeTimeLeft, activeMode, focusDuration]);

  // Derived State for UI
  const timeLeft = useMemo(() => {
      if (viewMode === activeMode) return activeTimeLeft;
      // If viewing a different mode, show its full duration (waiting to start)
      if (viewMode === 'focus') return focusDuration * 60;
      if (viewMode === 'shortBreak') return shortBreakDuration * 60;
      return longBreakDuration * 60;
  }, [viewMode, activeMode, activeTimeLeft, focusDuration, shortBreakDuration, longBreakDuration]);

  const toggleTimer = () => {
      // If viewing the running timer, toggle it
      if (viewMode === activeMode) {
          // If finished, restart
          if (activeTimeLeft <= 0) {
             const duration = activeMode === 'focus' ? focusDuration : activeMode === 'shortBreak' ? shortBreakDuration : longBreakDuration;
             setActiveTimeLeft(duration * 60);
             setIsActive(true);
          } else {
             setIsActive(!isActive);
          }
      } else {
          // If viewing a different mode, START it (launch new timer)
          setActiveMode(viewMode);
          const duration = viewMode === 'focus' ? focusDuration : viewMode === 'shortBreak' ? shortBreakDuration : longBreakDuration;
          setActiveTimeLeft(duration * 60);
          setIsActive(true);
      }
  };

  const resetTimer = () => {
    if (viewMode === activeMode) {
        setIsActive(false);
        const duration = viewMode === 'focus' ? focusDuration : viewMode === 'shortBreak' ? shortBreakDuration : longBreakDuration;
        setActiveTimeLeft(duration * 60);
    }
    // If viewing different mode, it's already "reset" (showing full duration)
  };

  const switchMode = (newMode: TimerMode) => {
    setViewMode(newMode);
    // Does NOT stop the active timer.
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getProgress = () => {
    // Always show progress of the ACTIVE timer based on activeTimeLeft
    const totalSeconds = activeMode === 'focus' 
      ? focusDuration * 60 
      : activeMode === 'shortBreak' 
        ? shortBreakDuration * 60 
        : longBreakDuration * 60;
    
    if (totalSeconds === 0) return 0;
    return ((totalSeconds - activeTimeLeft) / totalSeconds) * 100;
  };

  const getStats = (timeframe: StatsTimeframe) => {
    const now = new Date();
    let startTime = 0;

    // Reset to start of period
    if (timeframe === 'today') {
        now.setHours(0, 0, 0, 0);
        startTime = now.getTime();
    } else if (timeframe === 'week') {
        // Start of week (Sunday or Monday, let's say Monday)
        const day = now.getDay(); // 0 is Sunday
        const diff = now.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
        now.setDate(diff);
        now.setHours(0, 0, 0, 0);
        startTime = now.getTime();
    } else if (timeframe === 'month') {
        now.setDate(1);
        now.setHours(0, 0, 0, 0);
        startTime = now.getTime();
    } else if (timeframe === 'year') {
        now.setMonth(0, 1);
        now.setHours(0, 0, 0, 0);
        startTime = now.getTime();
    } else if (timeframe === 'all') {
        startTime = 0;
    }

    const filtered = sessionHistory.filter(s => s.timestamp >= startTime);
    const minutes = filtered.reduce((acc, curr) => acc + curr.durationMinutes, 0);
    
    return {
        sessions: filtered.length,
        minutes
    };
  };

  const getChartData = (timeframe: StatsTimeframe) => {
      const now = new Date();
      const data: { label: string; value: number }[] = [];
      
      if (timeframe === 'week') {
          // Monday to Sunday
          const day = now.getDay();
          const startOfWeek = new Date(now);
          const diff = now.getDate() - day + (day === 0 ? -6 : 1);
          startOfWeek.setDate(diff);
          startOfWeek.setHours(0, 0, 0, 0);
          
          for (let i = 0; i < 7; i++) {
              const currentDay = new Date(startOfWeek);
              currentDay.setDate(startOfWeek.getDate() + i);
              const nextDay = new Date(currentDay);
              nextDay.setDate(currentDay.getDate() + 1);
              
              const dayStats = sessionHistory.filter(s => 
                  s.timestamp >= currentDay.getTime() && 
                  s.timestamp < nextDay.getTime()
              );
              
              const minutes = dayStats.reduce((acc, curr) => acc + curr.durationMinutes, 0);
              const label = currentDay.toLocaleDateString('en-US', { weekday: 'short' });
              data.push({ label, value: minutes });
          }
      } else if (timeframe === 'month') {
          // Days of the month
          const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
          const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
          
          for (let i = 1; i <= daysInMonth; i++) {
              const currentDay = new Date(now.getFullYear(), now.getMonth(), i);
              const nextDay = new Date(now.getFullYear(), now.getMonth(), i + 1);
              
              const dayStats = sessionHistory.filter(s => 
                  s.timestamp >= currentDay.getTime() && 
                  s.timestamp < nextDay.getTime()
              );
              
              const minutes = dayStats.reduce((acc, curr) => acc + curr.durationMinutes, 0);
              data.push({ label: `${i}`, value: minutes });
          }
      } else if (timeframe === 'year') {
          // Months of the year
          for (let i = 0; i < 12; i++) {
              const currentMonth = new Date(now.getFullYear(), i, 1);
              const nextMonth = new Date(now.getFullYear(), i + 1, 1);
              
              const monthStats = sessionHistory.filter(s => 
                  s.timestamp >= currentMonth.getTime() && 
                  s.timestamp < nextMonth.getTime()
              );
              
              const minutes = monthStats.reduce((acc, curr) => acc + curr.durationMinutes, 0);
              const label = currentMonth.toLocaleDateString('en-US', { month: 'short' });
              data.push({ label, value: minutes });
          }
      } else if (timeframe === 'today') {
           // Hourly breakdown
           const startOfDay = new Date(now);
           startOfDay.setHours(0, 0, 0, 0);
           
           for (let i = 0; i < 24; i++) {
               const intervalStart = new Date(startOfDay);
               intervalStart.setHours(i);
               const intervalEnd = new Date(startOfDay);
               intervalEnd.setHours(i + 1);
               
               const stats = sessionHistory.filter(s => 
                   s.timestamp >= intervalStart.getTime() && 
                   s.timestamp < intervalEnd.getTime()
               );
               
               const minutes = stats.reduce((acc, curr) => acc + curr.durationMinutes, 0);
               const label = `${i}:00`;
               data.push({ label, value: minutes });
           }
      } else if (timeframe === 'all') {
            // Yearly breakdown
            // Find earliest year
            const earliestSession = sessionHistory.reduce((min, p) => p.timestamp < min ? p.timestamp : min, now.getTime());
            const startYear = new Date(earliestSession).getFullYear();
            const currentYear = now.getFullYear();

            for (let y = startYear; y <= currentYear; y++) {
                const startOfYear = new Date(y, 0, 1);
                const startOfNextYear = new Date(y + 1, 0, 1);

                const yearStats = sessionHistory.filter(s => 
                    s.timestamp >= startOfYear.getTime() && 
                    s.timestamp < startOfNextYear.getTime()
                );

                const minutes = yearStats.reduce((acc, curr) => acc + curr.durationMinutes, 0);
                data.push({ label: `${y}`, value: minutes });
            }
      }

      return data;
  };

  const updateFocusDuration = (duration: number) => {
    setFocusDuration(duration);
    setShortBreakDuration(Math.max(1, Math.round(duration * 0.25)));
    setLongBreakDuration(Math.max(1, Math.round(duration * 0.75)));
  };

  const value = useMemo(() => ({
    mode: viewMode,
    timeLeft,
    isActive: isActive && (viewMode === activeMode), // Only report active if we are viewing the running timer
    focusDuration,
    shortBreakDuration,
    longBreakDuration,
    focusBeforeLongBreak,
    sessionsCompleted,
    timerCompleteTrigger,
    setFocusDuration: updateFocusDuration,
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
    isStrictMode,
    setStrictMode: setIsStrictMode,
    blockedSites,
    setBlockedSites
  }), [
    viewMode,
    activeMode,
    timeLeft,
    isActive,
    focusDuration,
    shortBreakDuration,
    longBreakDuration,
    focusBeforeLongBreak,
    sessionsCompleted,
    timerCompleteTrigger,
    sessionHistory,
    isStrictMode,
    blockedSites
  ]);

  return (
    <PomodoroContext.Provider value={value}>
      {children}
    </PomodoroContext.Provider>
  );
}

export function usePomodoro() {
  const context = useContext(PomodoroContext);
  if (context === undefined) {
    throw new Error('usePomodoro must be used within a PomodoroProvider');
  }
  return context;
}
