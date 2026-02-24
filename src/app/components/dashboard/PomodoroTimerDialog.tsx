import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Play, Pause, RotateCcw, Coffee, Brain, Armchair } from 'lucide-react';
import { cn } from "../ui/utils";
import { usePomodoro } from '../../context/PomodoroContext';

interface PomodoroTimerDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

// Map context modes to UI configuration
const MODE_CONFIG = {
  focus: { 
    label: 'Focus', 
    icon: Brain,
    color: 'text-purple-400',
    bgColor: 'bg-purple-500',
    shadowColor: 'shadow-purple-900/40',
    buttonColor: 'bg-purple-600 hover:bg-purple-500'
  },
  shortBreak: { 
    label: 'Short Break', 
    icon: Coffee,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500',
    shadowColor: 'shadow-emerald-900/40',
    buttonColor: 'bg-emerald-600 hover:bg-emerald-500'
  },
  longBreak: { 
    label: 'Long Break', 
    icon: Armchair,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500',
    shadowColor: 'shadow-blue-900/40',
    buttonColor: 'bg-blue-600 hover:bg-blue-500'
  }
};

export function PomodoroTimerDialog({ isOpen, onClose }: PomodoroTimerDialogProps) {
  const { 
    mode, 
    timeLeft, 
    isActive, 
    toggleTimer, 
    resetTimer, 
    switchMode,
    formatTime,
    getProgress
  } = usePomodoro();

  const currentConfig = MODE_CONFIG[mode];
  const progress = getProgress();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#1a103c]/90 backdrop-blur-xl border-white/10 text-white sm:max-w-md p-0 overflow-hidden shadow-2xl shadow-purple-900/40">
        <div className="absolute top-0 left-0 w-full h-1 bg-white/10">
          <div 
            className={`h-full transition-all duration-1000 ease-linear ${currentConfig.bgColor}`} 
            style={{ width: `${progress}%` }}
          />
        </div>
        
        <div className="p-6 pb-8">
          <DialogHeader className="mb-6">
            <DialogTitle className="text-xl font-bold flex items-center justify-center gap-2">
              <currentConfig.icon size={20} className={currentConfig.color} />
              {currentConfig.label} Timer
            </DialogTitle>
            <DialogDescription className="text-white/40 text-center">
              {mode === 'focus' ? 'Stay focused on your task.' : 'Take a break and recharge.'}
            </DialogDescription>
          </DialogHeader>

          <div className="flex justify-center mb-8">
            <div className="relative">
              {/* Timer Circle Effect */}
              <div className={cn(
                "absolute -inset-4 rounded-full blur-xl opacity-20 transition-colors duration-500",
                currentConfig.bgColor
              )}></div>
              
              <div className="text-7xl font-mono font-bold tracking-tighter tabular-nums relative z-10 drop-shadow-lg">
                {formatTime(timeLeft)}
              </div>
            </div>
          </div>

          <div className="flex justify-center gap-3 mb-8">
            <button
              onClick={() => switchMode('focus')}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border",
                mode === 'focus'
                  ? "bg-white/10 border-white/20 text-white shadow-lg shadow-white/5" 
                  : "bg-transparent border-transparent text-white/40 hover:text-white/80 hover:bg-white/5"
              )}
            >
              Focus
            </button>
            <button
              onClick={() => switchMode('shortBreak')}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border",
                mode === 'shortBreak'
                  ? "bg-white/10 border-white/20 text-white shadow-lg shadow-white/5" 
                  : "bg-transparent border-transparent text-white/40 hover:text-white/80 hover:bg-white/5"
              )}
            >
              Short
            </button>
            <button
              onClick={() => switchMode('longBreak')}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border",
                mode === 'longBreak'
                  ? "bg-white/10 border-white/20 text-white shadow-lg shadow-white/5" 
                  : "bg-transparent border-transparent text-white/40 hover:text-white/80 hover:bg-white/5"
              )}
            >
              Long
            </button>
          </div>

          <div className="flex justify-center gap-4">
            <Button
              size="lg"
              onClick={toggleTimer}
              className={cn(
                "w-32 h-12 rounded-full font-bold text-lg transition-all duration-300 shadow-lg border-0",
                isActive 
                  ? "bg-white/10 hover:bg-white/20 text-white" 
                  : `${currentConfig.buttonColor} ${currentConfig.shadowColor}`
              )}
            >
              {isActive ? (
                <>
                  <Pause className="mr-2" size={20} /> Pause
                </>
              ) : (
                <>
                  <Play className="mr-2" size={20} /> Start
                </>
              )}
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={resetTimer}
              className="h-12 w-12 rounded-full border-white/10 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
            >
              <RotateCcw size={20} />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}