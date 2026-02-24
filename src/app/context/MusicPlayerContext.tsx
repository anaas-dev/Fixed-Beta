import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';

type Track = {
  id: string;
  title: string;
  artist: string;
  src: string; // YouTube ID or Audio URL
  type: 'youtube' | 'audio';
};

interface MusicPlayerContextType {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  togglePlayer: () => void;
  currentTrack: Track | null;
  setCurrentTrack: (track: Track | null) => void;
  isPlaying: boolean;
  setIsPlaying: (isPlaying: boolean) => void;
  // Intensity System
  intensity: number; // 0-100
  setIntensity: (intensity: number) => void;
}

const MusicPlayerContext = createContext<MusicPlayerContextType | undefined>(undefined);

// Track Database
const TRACKS_BY_INTENSITY = {
  AMBIENT: { id: 'ambient', title: 'Ambient Nature', artist: 'Relaxation', src: 'bF_-RctWv7w', type: 'youtube' },
  WHITE_NOISE: { id: 'white-noise', title: 'White Noise', artist: 'Deep Focus', src: 'D6lsugQ3UPo', type: 'youtube' },
  LOFI: { id: 'lofi', title: 'Chill Lofi Study', artist: 'Balanced', src: '3ztDYjkgdCo', type: 'youtube' },
  PROGRESSIVE: { id: 'progressive', title: 'Synthwave / Progressive', artist: 'Flow State', src: '_6-_y6DTahc', type: 'youtube' },
  BINAURAL: { id: 'binaural', title: 'Binaural Beats', artist: 'Brain Power', src: '-0jOD0wVxr4', type: 'youtube' }
} as const;

export function MusicPlayerProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [intensity, setIntensity] = useState(50); // Default Lofi

  const togglePlayer = () => setIsOpen(prev => !prev);

  // Auto-map intensity to track type
  useEffect(() => {
    // Only auto-switch if we are in "Intensity Mode" (implied if using setIntensity)
    // We'll update the track if the *category* changes to avoid restarting track on minor adjustments
    // Unless currentTrack is null (startup)
    
    let targetTrack: Track = TRACKS_BY_INTENSITY.LOFI;

    if (intensity < 20) targetTrack = TRACKS_BY_INTENSITY.AMBIENT;
    else if (intensity < 40) targetTrack = TRACKS_BY_INTENSITY.WHITE_NOISE;
    else if (intensity < 60) targetTrack = TRACKS_BY_INTENSITY.LOFI;
    else if (intensity < 80) targetTrack = TRACKS_BY_INTENSITY.PROGRESSIVE;
    else targetTrack = TRACKS_BY_INTENSITY.BINAURAL;

    // Determine if we need to switch
    // Switch if:
    // 1. No current track
    // 2. Current track is one of our intensity tracks AND it's different from target
    // We don't want to override if user manually selected a specific song not in our intensity map (if that's possible)
    // For now, let's assume automation controls the track when enabled.
    
    // We check if current track is one of the auto-tracks
    const isAutoTrack = Object.values(TRACKS_BY_INTENSITY).some(t => t.id === currentTrack?.id);
    
    if (!currentTrack || (isAutoTrack && currentTrack.id !== targetTrack.id)) {
        // Smooth transition logic would go here (requires advanced audio player)
        // For YouTube embed, we just switch
        const wasPlaying = isPlaying;
        setCurrentTrack(targetTrack);
        // Maintain play state if possible, but usually swapping source stops it or auto-plays depending on embed
        // We'll let the player component handle auto-play on track change if isPlaying is true
    }
  }, [intensity, currentTrack?.id]);

  return (
    <MusicPlayerContext.Provider value={{
      isOpen,
      setIsOpen,
      togglePlayer,
      currentTrack,
      setCurrentTrack,
      isPlaying,
      setIsPlaying,
      intensity,
      setIntensity
    }}>
      {children}
    </MusicPlayerContext.Provider>
  );
}

export function useMusicPlayer() {
  const context = useContext(MusicPlayerContext);
  if (context === undefined) {
    throw new Error('useMusicPlayer must be used within a MusicPlayerProvider');
  }
  return context;
}
