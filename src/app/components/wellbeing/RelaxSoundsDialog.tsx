import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { X, CloudRain, Trees, Waves, Flame, Moon, Volume2, VolumeX } from "lucide-react";
import { Slider } from "@/app/components/ui/slider";
import clsx from "clsx";
import { useRelaxSound } from "@/app/context/RelaxSoundContext";

interface RelaxSoundsDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

const SOUNDS = [
  { id: 'white', label: 'White Noise', icon: CloudRain, color: 'text-blue-400', bg: 'bg-blue-400/10' },
  { id: 'pink', label: 'Pink Noise', icon: Trees, color: 'text-green-400', bg: 'bg-green-400/10' },
  { id: 'brown', label: 'Brown Noise', icon: Waves, color: 'text-cyan-400', bg: 'bg-cyan-400/10' },
  { id: 'ocean', label: 'Ocean Waves', icon: Flame, color: 'text-orange-400', bg: 'bg-orange-400/10' },
  { id: 'rain', label: 'Rain Sound', icon: Moon, color: 'text-indigo-400', bg: 'bg-indigo-400/10' },
];

export function RelaxSoundsDialog({ isOpen, onOpenChange }: RelaxSoundsDialogProps) {
  const { activeSound, isPlaying, volume, toggleSound, setVolume } = useRelaxSound();

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#1e1b4b] border-white/10 sm:max-w-lg text-white">
        <button 
          className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
          onClick={() => onOpenChange(false)}
        >
          <X size={20} />
        </button>
        
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-white mb-2">Relaxation Sounds</DialogTitle>
          <DialogDescription className="text-white/60">
            Choose a calming sound to help you focus or relax
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-6">
          {/* Sound Grid */}
          <div className="grid grid-cols-2 gap-3">
            {SOUNDS.map((sound) => {
              const Icon = sound.icon;
              const isActive = activeSound === sound.id;
              const isCurrentlyPlaying = isActive && isPlaying;

              return (
                <button
                  key={sound.id}
                  onClick={() => toggleSound(sound.id)}
                  className={clsx(
                    "relative p-4 rounded-xl border transition-all duration-200",
                    isActive 
                      ? `${sound.bg} border-white/20 ring-2 ring-white/10` 
                      : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20"
                  )}
                >
                  <div className="flex flex-col items-center gap-2">
                    <div className={clsx(
                      "w-12 h-12 rounded-full flex items-center justify-center",
                      isActive ? sound.bg : "bg-white/10"
                    )}>
                      <Icon size={24} className={isActive ? sound.color : "text-white/40"} />
                    </div>
                    <span className={clsx(
                      "text-sm font-medium",
                      isActive ? "text-white" : "text-white/60"
                    )}>
                      {sound.label}
                    </span>
                  </div>

                  {/* Playing Indicator */}
                  {isCurrentlyPlaying && (
                    <div className="absolute top-2 right-2">
                      <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Volume Control */}
          <div className="space-y-3 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-white/80">Volume</span>
              <span className="text-xs text-white/40">{Math.round(volume * 100)}%</span>
            </div>
            <div className="flex items-center gap-3">
              <VolumeX size={16} className="text-white/40" />
              <Slider
                value={[volume]}
                onValueChange={(val) => setVolume(val[0])}
                max={1}
                step={0.05}
                className="flex-1"
              />
              <Volume2 size={16} className="text-white/40" />
            </div>
          </div>

          {/* Info */}
          <div className="text-xs text-white/40 text-center pt-2">
            {isPlaying 
              ? "Sound will continue playing when you close this dialog" 
              : "Select a sound to begin"}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
