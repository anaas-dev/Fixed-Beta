import { Headphones, Volume2, VolumeX, X, Maximize2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useRelaxSound } from '@/app/context/RelaxSoundContext';
import { Slider } from '@/app/components/ui/slider';

interface RelaxSoundMiniPlayerProps {
  onMaximize: () => void;
}

const SOUND_LABELS: Record<string, string> = {
  white: 'White Noise',
  pink: 'Pink Noise',
  brown: 'Brown Noise',
  ocean: 'Ocean Waves',
  rain: 'Rain Sound',
};

export function RelaxSoundMiniPlayer({ onMaximize }: RelaxSoundMiniPlayerProps) {
  const { activeSound, isPlaying, volume, stopSound, setVolume } = useRelaxSound();

  if (!isPlaying || !activeSound) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 100 }}
        className="fixed bottom-24 right-6 z-40 bg-[#1e1b4b] border border-white/10 rounded-2xl shadow-2xl p-4 min-w-[280px]"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-sky-400/10 flex items-center justify-center">
              <Headphones size={16} className="text-sky-400" />
            </div>
            <div>
              <p className="text-xs font-medium text-white">Playing</p>
              <p className="text-[10px] text-white/40">{SOUND_LABELS[activeSound]}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onMaximize}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white/40 hover:text-white hover:bg-white/5 transition-colors"
              title="Open full controls"
            >
              <Maximize2 size={14} />
            </button>
            <button
              onClick={stopSound}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white/40 hover:text-white hover:bg-white/5 transition-colors"
              title="Stop sound"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Volume Control */}
        <div className="flex items-center gap-2">
          <VolumeX size={12} className="text-white/40 flex-shrink-0" />
          <Slider
            value={[volume]}
            onValueChange={(val) => setVolume(val[0])}
            max={1}
            step={0.05}
            className="flex-1"
          />
          <Volume2 size={12} className="text-white/40 flex-shrink-0" />
          <span className="text-[10px] text-white/40 w-8 text-right">
            {Math.round(volume * 100)}%
          </span>
        </div>

        {/* Active Indicator */}
        <div className="flex items-center justify-center gap-1 mt-2">
          <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></div>
          <span className="text-[9px] text-green-400/80 font-medium">Active</span>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
