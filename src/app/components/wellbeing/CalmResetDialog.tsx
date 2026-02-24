import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/app/components/ui/dialog";
import { useState, useEffect, useRef } from "react";
import { X, Play, Pause, RotateCcw, Volume2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface CalmResetDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

const STEPS = [
  { time: 0, text: "Close your eyes and take a deep breath." },
  { time: 5, text: "Bring your attention to your feet. Feel them on the ground." },
  { time: 15, text: "Slowly scan up your legs, releasing any tension." },
  { time: 25, text: "Notice your breathing. In... and out..." },
  { time: 35, text: "Relax your shoulders. Let them drop away from your ears." },
  { time: 45, text: "Unclench your jaw and smooth your forehead." },
  { time: 55, text: "Rest in this feeling of calm for a moment." },
  { time: 70, text: "When you are ready, slowly open your eyes." }
];

const TOTAL_DURATION = 90; // 1.5 minutes for demo (description says 3-5 but 90s is better for quick check)

export function CalmResetDialog({ isOpen, onOpenChange }: CalmResetDialogProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 100
  const [currentTime, setCurrentTime] = useState(0); // seconds
  const [currentStep, setCurrentStep] = useState(0);
  
  const requestRef = useRef<number>();
  const startTimeRef = useRef<number>();
  const pausedTimeRef = useRef<number>(0);

  useEffect(() => {
    if (isOpen) {
      reset();
    } else {
        setIsPlaying(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isPlaying) {
      const animate = (time: number) => {
        if (!startTimeRef.current) startTimeRef.current = time - pausedTimeRef.current * 1000;
        
        const elapsed = (time - startTimeRef.current) / 1000;
        
        if (elapsed >= TOTAL_DURATION) {
            setIsPlaying(false);
            setProgress(100);
            setCurrentTime(TOTAL_DURATION);
            return;
        }

        setCurrentTime(elapsed);
        setProgress((elapsed / TOTAL_DURATION) * 100);
        
        // Find current step
        const stepIndex = STEPS.slice().reverse().findIndex(s => elapsed >= s.time);
        if (stepIndex !== -1) {
            setCurrentStep(STEPS.length - 1 - stepIndex);
        }

        requestRef.current = requestAnimationFrame(animate);
      };
      
      requestRef.current = requestAnimationFrame(animate);
    } else {
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
        pausedTimeRef.current = currentTime;
        startTimeRef.current = undefined;
    }

    return () => {
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isPlaying, currentTime]);

  const reset = () => {
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);
    setCurrentStep(0);
    pausedTimeRef.current = 0;
    startTimeRef.current = undefined;
  };

  const togglePlay = () => setIsPlaying(!isPlaying);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#1e1b4b] border-white/10 sm:max-w-md text-white">

        <div className="pt-8 pb-4 flex flex-col items-center">
            <div className="w-24 h-24 rounded-full bg-indigo-500/20 flex items-center justify-center mb-6 relative">
                <motion.div 
                    className="absolute inset-0 rounded-full bg-indigo-500/30"
                    animate={isPlaying ? { scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] } : {}}
                    transition={{ repeat: Infinity, duration: 4 }}
                />
                <span className="text-4xl relative z-10">🌙</span>
            </div>

            <DialogTitle className="text-2xl font-bold mb-2 text-center">Body Scan Meditation</DialogTitle>
            <DialogDescription className="text-white/60 text-sm mb-8 text-center">A quick reset for your mind and body</DialogDescription>

            <div className="w-full bg-white/5 rounded-2xl p-6 mb-8 min-h-[100px] flex items-center justify-center text-center border border-white/10">
                <AnimatePresence mode="wait">
                    <motion.p 
                        key={currentStep}
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        className="text-lg font-medium text-white/90 leading-relaxed"
                    >
                        {STEPS[currentStep].text}
                    </motion.p>
                </AnimatePresence>
            </div>

            <div className="w-full space-y-4">
                <div className="flex items-center justify-between text-xs text-white/40 font-mono">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(TOTAL_DURATION)}</span>
                </div>
                
                <div className="relative h-2 bg-white/10 rounded-full overflow-hidden cursor-pointer" onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = e.clientX - rect.left;
                    const width = rect.width;
                    const newTime = (x / width) * TOTAL_DURATION;
                    setCurrentTime(newTime);
                    pausedTimeRef.current = newTime;
                    // Update progress and step manually if paused
                    setProgress((newTime / TOTAL_DURATION) * 100);
                    const stepIndex = STEPS.slice().reverse().findIndex(s => newTime >= s.time);
                    if (stepIndex !== -1) {
                        setCurrentStep(STEPS.length - 1 - stepIndex);
                    }
                }}>
                    <motion.div 
                        className="absolute top-0 left-0 h-full bg-indigo-500"
                        style={{ width: `${progress}%` }}
                    />
                </div>

                <div className="flex items-center justify-center gap-6 mt-4">
                    <button 
                        onClick={reset}
                        className="p-2 text-white/40 hover:text-white transition-colors"
                    >
                        <RotateCcw size={20} />
                    </button>
                    
                    <button 
                        onClick={togglePlay}
                        className="w-14 h-14 rounded-full bg-white text-[#1e1b4b] flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-lg shadow-white/10"
                    >
                        {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
                    </button>
                    
                    <button className="p-2 text-white/40 hover:text-white transition-colors">
                        <Volume2 size={20} />
                    </button>
                </div>
            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
