import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/app/components/ui/dialog";
import { useState, useEffect } from "react";
import { X, ArrowRight, RefreshCw, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface MicroStretchDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

const STRETCHES = [
  {
    id: 1,
    title: "Neck Rolls",
    description: "Gently roll your head in a circular motion. 5 times clockwise, 5 times counter-clockwise.",
    duration: "30s",
    color: "bg-orange-500"
  },
  {
    id: 2,
    title: "Shoulder Shrugs",
    description: "Lift your shoulders up to your ears, hold for 3 seconds, then drop them down. Repeat 10 times.",
    duration: "45s",
    color: "bg-blue-500"
  },
  {
    id: 3,
    title: "Seated Twist",
    description: "Turn your torso to the right, holding the back of your chair. Hold for 15s. Repeat on left side.",
    duration: "40s",
    color: "bg-green-500"
  },
  {
    id: 4,
    title: "Wrist Relief",
    description: "Extend one arm forward, palm up. Use other hand to gently pull fingers back. Hold 15s each hand.",
    duration: "30s",
    color: "bg-purple-500"
  },
  {
    id: 5,
    title: "Overhead Reach",
    description: "Interlace fingers, reach palms up to the ceiling. Lengthen your spine. Breathe deeply for 3 breaths.",
    duration: "20s",
    color: "bg-pink-500"
  }
];

export function MicroStretchDialog({ isOpen, onOpenChange }: MicroStretchDialogProps) {
  const [currentStretch, setCurrentStretch] = useState(STRETCHES[0]);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    if (isOpen) {
        setIsDone(false);
        pickRandom();
    }
  }, [isOpen]);

  const pickRandom = () => {
    const random = STRETCHES[Math.floor(Math.random() * STRETCHES.length)];
    setCurrentStretch(random);
    setIsDone(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#1e1b4b] border-white/10 sm:max-w-md text-white">
        <DialogTitle className="sr-only">Micro-Stretch Exercises</DialogTitle>
        <DialogDescription className="sr-only">A collection of quick stretching exercises to help you relax.</DialogDescription>

        <div className="pt-6 pb-2">
            {!isDone ? (
                <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    key={currentStretch.id}
                    className="space-y-6 text-center"
                >
                    <div className="flex flex-col items-center gap-4">
                        <div className={`w-20 h-20 rounded-full ${currentStretch.color} flex items-center justify-center shadow-lg shadow-white/10`}>
                            <span className="text-3xl">🧘</span>
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold">{currentStretch.title}</h2>
                            <p className="text-white/40 font-mono text-sm mt-1">{currentStretch.duration}</p>
                        </div>
                    </div>
                    
                    <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
                        <p className="text-lg leading-relaxed text-white/90">
                            {currentStretch.description}
                        </p>
                    </div>

                    <div className="flex gap-3 justify-center">
                        <button 
                            onClick={pickRandom}
                            className="p-3 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                            title="Try another"
                        >
                            <RefreshCw size={20} />
                        </button>
                        <button 
                            onClick={() => setIsDone(true)}
                            className="flex items-center gap-2 px-8 py-3 bg-white text-[#1e1b4b] font-bold rounded-full hover:bg-gray-100 transition-colors"
                        >
                            Done <CheckCircle2 size={18} />
                        </button>
                    </div>
                </motion.div>
            ) : (
                <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center py-8 space-y-4"
                >
                    <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                        <CheckCircle2 size={40} className="text-white" />
                    </div>
                    <h2 className="text-2xl font-bold">Great Job!</h2>
                    <p className="text-white/60">Ready to get back to focus?</p>
                    <button 
                        onClick={() => onOpenChange(false)}
                        className="mt-4 px-8 py-2 bg-white/10 hover:bg-white/20 rounded-full font-bold transition-colors"
                    >
                        Close
                    </button>
                </motion.div>
            )}
        </div>
      </DialogContent>
    </Dialog>
  );
}