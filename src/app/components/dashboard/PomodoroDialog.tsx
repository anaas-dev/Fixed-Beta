import { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, X, Settings, Check, ChevronLeft, Coffee, Armchair, Brain, Timer } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import clsx from 'clsx';
import { useTheme } from '../../context/ThemeContext';
import { usePomodoro } from '../../context/PomodoroContext';

interface PomodoroDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PomodoroDialog({ isOpen, onOpenChange }: PomodoroDialogProps) {
  const { isDarkTheme } = useTheme();
  const { 
    mode, 
    timeLeft, 
    isActive, 
    toggleTimer, 
    resetTimer, 
    switchMode,
    getProgress,
    formatTime,
    focusDuration,
    shortBreakDuration,
    longBreakDuration,
    focusBeforeLongBreak,
    setFocusDuration,
    setShortBreakDuration,
    setLongBreakDuration,
    setFocusBeforeLongBreak,
    sessionsCompleted,
    timerCompleteTrigger
  } = usePomodoro();
  
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [viewMode, setViewMode] = useState(mode);
  const [completionPrompt, setCompletionPrompt] = useState<'short' | 'long' | 'focus' | null>(null);
  const [lastHandledTrigger, setLastHandledTrigger] = useState(0);
  
  // Local settings state for editing
  const [localFocus, setLocalFocus] = useState(focusDuration);
  const [localShortBreak, setLocalShortBreak] = useState(shortBreakDuration);
  const [localLongBreak, setLocalLongBreak] = useState(longBreakDuration);
  const [localFocusBeforeLongBreak, setLocalFocusBeforeLongBreak] = useState(focusBeforeLongBreak);

  // Sync local state with context when settings open or values change externally
  useEffect(() => {
    if (isOpen) {
        setLocalFocus(focusDuration);
        setLocalShortBreak(shortBreakDuration);
        setLocalLongBreak(longBreakDuration);
        setLocalFocusBeforeLongBreak(focusBeforeLongBreak);
        setViewMode(mode);
    }
  }, [isOpen, focusDuration, shortBreakDuration, longBreakDuration, focusBeforeLongBreak, mode]);

  // Handle Timer Completion Prompt
  useEffect(() => {
    if (timerCompleteTrigger > lastHandledTrigger && timerCompleteTrigger > 0) {
      setLastHandledTrigger(timerCompleteTrigger);
      
      if (mode === 'focus') {
          // Check if we reached the long break threshold
          if (sessionsCompleted > 0 && sessionsCompleted % focusBeforeLongBreak === 0) {
              setCompletionPrompt('long');
          } else {
              setCompletionPrompt('short');
          }
      } else if (mode === 'shortBreak' || mode === 'longBreak') {
          setCompletionPrompt('focus');
      }
    }
  }, [timerCompleteTrigger, mode, sessionsCompleted, focusBeforeLongBreak, lastHandledTrigger]);

  const handleStartBreak = () => {
      if (completionPrompt === 'short') {
          switchMode('shortBreak');
          toggleTimer();
      } else if (completionPrompt === 'long') {
          switchMode('longBreak');
          toggleTimer();
      } else if (completionPrompt === 'focus') {
          switchMode('focus');
          toggleTimer();
      }
      setCompletionPrompt(null);
  };

  const handleModeClick = (newMode: typeof mode) => {
      setViewMode(newMode);
  };

  const handleMainAction = () => {
      if (viewMode === mode) {
          toggleTimer();
      } else {
          switchMode(viewMode);
          if (!isActive) {
              toggleTimer();
          }
      }
  };
  
  const getDisplayTime = () => {
      if (viewMode === mode) return formatTime(timeLeft);
      
      switch (viewMode) {
          case 'focus': return formatTime(focusDuration * 60);
          case 'shortBreak': return formatTime(shortBreakDuration * 60);
          case 'longBreak': return formatTime(longBreakDuration * 60);
          default: return "00:00";
      }
  };

  const saveSettings = () => {
      setFocusDuration(localFocus);
      setShortBreakDuration(localShortBreak);
      setLongBreakDuration(localLongBreak);
      setFocusBeforeLongBreak(localFocusBeforeLongBreak);
      
      setIsSettingsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent 
        className={`sm:max-w-[400px] p-0 overflow-hidden border-white/10 ${isDarkTheme ? 'bg-[#1e1b4b]' : 'bg-[#5b21b6]'} text-white shadow-2xl`}
      >
        <DialogDescription className="sr-only">
            Pomodoro Timer and Settings
        </DialogDescription>
        <div className="relative p-6 flex flex-col items-center min-h-[400px]">
            {/* Background Progress Bar (Top) - Only show in timer mode */}
            {!isSettingsOpen && !completionPrompt && (
                <div className="absolute top-0 left-0 w-full h-1 bg-white/10">
                    <div 
                        className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-1000"
                        style={{ width: `${getProgress()}%` }}
                    />
                </div>
            )}

            <DialogHeader className="mb-6 w-full flex flex-row items-center justify-between z-10">
                <div className="flex items-center gap-2">
                    {isSettingsOpen && (
                        <button 
                            onClick={() => setIsSettingsOpen(false)}
                            className="p-1 -ml-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                        >
                            <ChevronLeft size={20} />
                        </button>
                    )}
                    <DialogTitle className="text-lg font-bold flex items-center gap-2">
                        {!completionPrompt && !isSettingsOpen && <Timer size={20} className="text-purple-400" />}
                        {completionPrompt ? 'Session Complete!' : (isSettingsOpen ? 'Timer Settings' : 'Pomodoro Timer')}
                    </DialogTitle>
                </div>
                {/* Close button handled by DialogContent */}
            </DialogHeader>

            {completionPrompt ? (
                // Completion Prompt View
                <div className="flex flex-col items-center justify-center w-full h-full animate-in fade-in zoom-in-95 duration-300 flex-1">
                    <div className="bg-white/10 p-6 rounded-full mb-6 relative">
                        {completionPrompt === 'long' ? (
                             <Armchair size={48} className="text-indigo-400" />
                        ) : completionPrompt === 'short' ? (
                             <Coffee size={48} className="text-blue-400" />
                        ) : (
                             <Brain size={48} className="text-purple-400" />
                        )}
                        <div className="absolute inset-0 bg-white/20 blur-xl rounded-full -z-10 animate-pulse"></div>
                    </div>
                    
                    <h3 className="text-2xl font-bold mb-2">
                        {completionPrompt === 'long' ? 'Long Break' : completionPrompt === 'short' ? 'Short Break' : 'Focus Time'}
                    </h3>
                    <p className="text-white/60 text-center mb-8 max-w-[260px]">
                        {completionPrompt === 'long' 
                            ? "Great job! You've earned a long break. Take some time to recharge." 
                            : completionPrompt === 'short'
                                ? "Good focus! Time for a quick break to refresh your mind."
                                : "Break time is over. Ready to get back in the zone?"}
                    </p>

                    <div className="flex flex-col gap-3 w-full max-w-[260px]">
                        <Button 
                            onClick={handleStartBreak}
                            className={`w-full font-bold h-12 text-lg shadow-lg hover:scale-105 transition-transform ${
                                completionPrompt === 'long' 
                                    ? 'bg-indigo-500 hover:bg-indigo-600' 
                                    : completionPrompt === 'short'
                                        ? 'bg-blue-500 hover:bg-blue-600'
                                        : 'bg-purple-500 hover:bg-purple-600'
                            }`}
                        >
                            <Play size={18} className="mr-2" fill="currentColor" />
                            {completionPrompt === 'focus' ? 'Start Focus' : 'Start Break'}
                        </Button>
                        <Button 
                            variant="ghost" 
                            onClick={() => setCompletionPrompt(null)}
                            className="w-full text-white/40 hover:text-white hover:bg-white/5"
                        >
                            Skip for now
                        </Button>
                    </div>
                </div>
            ) : isSettingsOpen ? (
                // Settings View
                <div className="w-full flex flex-col gap-6 animate-in fade-in slide-in-from-right-10 duration-200">
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label className="text-white/80">Focus Duration (minutes)</Label>
                            <div className="flex items-center gap-4">
                                <Input 
                                    type="number" 
                                    value={localFocus}
                                    onChange={(e) => setLocalFocus(Number(e.target.value))}
                                    className="bg-white/5 border-white/10 text-white focus:border-purple-500"
                                />
                            </div>
                        </div>
                        
                        <div className="space-y-2">
                            <Label className="text-white/80">Short Break (minutes)</Label>
                            <div className="flex items-center gap-4">
                                <Input 
                                    type="number" 
                                    value={localShortBreak}
                                    onChange={(e) => setLocalShortBreak(Number(e.target.value))}
                                    className="bg-white/5 border-white/10 text-white focus:border-blue-500"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-white/80">Long Break (minutes)</Label>
                            <div className="flex items-center gap-4">
                                <Input 
                                    type="number" 
                                    value={localLongBreak}
                                    onChange={(e) => setLocalLongBreak(Number(e.target.value))}
                                    className="bg-white/5 border-white/10 text-white focus:border-indigo-500"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-white/80">Sessions before Long Break</Label>
                            <div className="flex items-center gap-4">
                                <Input 
                                    type="number" 
                                    value={localFocusBeforeLongBreak}
                                    onChange={(e) => setLocalFocusBeforeLongBreak(Number(e.target.value))}
                                    className="bg-white/5 border-white/10 text-white focus:border-pink-500"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="mt-auto pt-4">
                        <Button 
                            onClick={saveSettings}
                            className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold"
                        >
                            Save Changes
                        </Button>
                    </div>
                </div>
            ) : (
                // Timer View
                <div className="flex flex-col items-center w-full animate-in fade-in slide-in-from-left-10 duration-200">
                    {/* Mode Switcher */}
                    <div className="flex gap-1 mb-10 bg-black/20 p-1 rounded-full border border-white/5 w-full justify-center">
                        <button
                            onClick={() => handleModeClick('focus')}
                            className={clsx(
                                "px-3 py-1.5 rounded-full text-xs font-medium transition-all flex-1",
                                viewMode === 'focus' ? "bg-purple-500 text-white shadow-lg" : "text-white/60 hover:text-white"
                            )}
                        >
                            Focus
                        </button>
                        <button
                            onClick={() => handleModeClick('shortBreak')}
                            className={clsx(
                                "px-3 py-1.5 rounded-full text-xs font-medium transition-all flex-1",
                                viewMode === 'shortBreak' ? "bg-blue-500 text-white shadow-lg" : "text-white/60 hover:text-white"
                            )}
                        >
                            Short
                        </button>
                        <button
                            onClick={() => handleModeClick('longBreak')}
                            className={clsx(
                                "px-3 py-1.5 rounded-full text-xs font-medium transition-all flex-1",
                                viewMode === 'longBreak' ? "bg-indigo-500 text-white shadow-lg" : "text-white/60 hover:text-white"
                            )}
                        >
                            Long
                        </button>
                    </div>

                    {/* Timer Display */}
                    <div className="relative mb-10">
                        <div className="text-8xl font-bold tracking-tighter tabular-nums leading-none drop-shadow-2xl">
                            {getDisplayTime()}
                        </div>
                        <div className="absolute -inset-8 bg-purple-500/20 blur-[60px] -z-10 rounded-full animate-pulse"></div>
                    </div>

                    {/* Controls */}
                    <div className="flex items-center gap-6">
                        <button
                            onClick={handleMainAction}
                            className={clsx(
                                "h-20 w-20 rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95 shadow-2xl border-4 border-white/10",
                                (isActive && viewMode === mode) ? "bg-white/10 text-white hover:bg-white/20" : "bg-white text-purple-900 hover:bg-purple-50"
                            )}
                        >
                            {(isActive && viewMode === mode) ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
                        </button>
                        <button
                            onClick={resetTimer}
                            disabled={viewMode !== mode}
                            className={clsx(
                                "h-12 w-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center transition-all duration-500",
                                viewMode !== mode ? "opacity-30 cursor-not-allowed" : "text-white/60 hover:text-white hover:bg-white/10 hover:rotate-180"
                            )}
                        >
                            <RotateCcw size={20} />
                        </button>
                    </div>

                    {/* Settings Button (Bottom Right Absolute) */}
                    <div className="absolute bottom-6 right-6">
                         <button 
                            onClick={() => setIsSettingsOpen(true)}
                            className="text-white/20 hover:text-white transition-colors"
                        >
                            <Settings size={20} />
                        </button>
                    </div>
                </div>
            )}
        </div>
      </DialogContent>
    </Dialog>
  );
}