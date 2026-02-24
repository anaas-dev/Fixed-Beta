import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/app/components/ui/dialog";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Wind } from "lucide-react";

interface MiniBreathingDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MiniBreathingDialog({ isOpen, onOpenChange }: MiniBreathingDialogProps) {
  const [phase, setPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [text, setText] = useState('Breathe In');

  useEffect(() => {
    if (!isOpen) return;

    let timeoutId: any;
    
    const runCycle = () => {
      // Inhale (4s)
      setPhase('inhale');
      setText('Breathe In');
      
      timeoutId = setTimeout(() => {
        // Hold (4s)
        setPhase('hold');
        setText('Hold');
        
        timeoutId = setTimeout(() => {
          // Exhale (4s)
          setPhase('exhale');
          setText('Breathe Out');
          
          timeoutId = setTimeout(() => {
            // Loop
            runCycle();
          }, 4000);
        }, 4000);
      }, 4000);
    };

    runCycle();

    return () => clearTimeout(timeoutId);
  }, [isOpen]);

  const variants = {
    inhale: { scale: 1.5, opacity: 1, transition: { duration: 4, ease: "easeInOut" } },
    hold: { scale: 1.5, opacity: 0.8, transition: { duration: 4, ease: "linear" } },
    exhale: { scale: 1, opacity: 0.6, transition: { duration: 4, ease: "easeInOut" } }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#1e1b4b] border-white/10 sm:max-w-md text-white">
        
        <div className="flex flex-col items-center justify-center py-12 gap-8">
          <DialogTitle className="text-2xl font-bold">Box Breathing</DialogTitle>
          <DialogDescription className="sr-only">A guided breathing exercise to help you relax.</DialogDescription>
          
          <div className="relative flex items-center justify-center w-64 h-64">
            {/* Outer rings */}
            <motion.div 
              className="absolute w-32 h-32 rounded-full bg-cyan-500/20 blur-xl"
              animate={phase}
              variants={variants}
            />
            <motion.div 
              className="absolute w-32 h-32 rounded-full bg-purple-500/20 blur-md"
              animate={phase}
              variants={{
                inhale: { scale: 1.3, rotate: 180, transition: { duration: 4 } },
                hold: { scale: 1.3, rotate: 180, transition: { duration: 4 } },
                exhale: { scale: 1, rotate: 0, transition: { duration: 4 } }
              }}
            />
            
            {/* Core circle */}
            <motion.div 
              className="w-32 h-32 rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 flex items-center justify-center shadow-lg shadow-purple-500/20 z-10"
              animate={phase}
              variants={variants}
            >
              <Wind size={40} className="text-white" />
            </motion.div>
          </div>

          <div className="text-center space-y-2">
            <h3 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-400">
              {text}
            </h3>
            <p className="text-white/40 text-sm">Follow the rhythm to relax your mind</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}