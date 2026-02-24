import { useState, useEffect, useRef, useMemo } from 'react';
import { useMusicPlayer } from '../../context/MusicPlayerContext';
import { useUserPreferences } from '../../context/UserPreferencesContext';
import { Slider } from '../ui/slider';
import { Play, Pause, SkipForward, SkipBack, X, Radio, Zap, Brain, Cloud, AudioWaveform, Headphones, Music as MusicIcon } from 'lucide-react';
import clsx from 'clsx';
import YouTube, { YouTubeProps } from 'react-youtube';

const FOCUS_SPECTRUM = [
  {
    label: "Ambient Sounds",
    range: [0, 20],
    track: { id: 'ambient', title: 'Ambient Nature', artist: 'Relaxation', type: 'youtube' as const, src: 'bF_-RctWv7w' },
    icon: Cloud,
    image: "https://images.unsplash.com/photo-1609859750097-0b1b89ca5de9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhbWJpZW50JTIwbmF0dXJlJTIwcmVsYXhpbmd8ZW58MXx8fHwxNzY3NDc5MjI1fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
  },
  {
    label: "White Noise",
    range: [20, 40],
    track: { id: 'white-noise', title: 'White Noise', artist: 'Deep Focus', type: 'youtube' as const, src: 'D6lsugQ3UPo' },
    icon: AudioWaveform,
    image: "https://images.unsplash.com/photo-1764436404619-bba79cdf2165?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx3aGl0ZSUyMG5vaXNlJTIwYWJzdHJhY3QlMjBtaW5pbWFsfGVufDF8fHx8MTc2NzQ3OTIyNXww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
  },
  {
    label: "Chill Lofi Study",
    range: [40, 60],
    track: { id: 'lofi', title: 'Chill Lofi Study', artist: 'Balanced', type: 'youtube' as const, src: '3ztDYjkgdCo' },
    icon: Headphones,
    image: "https://images.unsplash.com/photo-1681520350078-cc6ce7b41ae5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsb2ZpJTIwc3R1ZHklMjBjaGlsbCUyMGFuaW1lJTIwYWVzdGhldGljJTIwbmlnaHR8ZW58MXx8fHwxNzY3NjQxODA4fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
  },
  {
    label: "Progressive",
    range: [60, 80],
    track: { id: 'progressive', title: 'Synthwave / Progressive', artist: 'Flow State', type: 'youtube' as const, src: '_6-_y6DTahc' },
    icon: MusicIcon,
    image: "https://images.unsplash.com/photo-1604315523775-74cee3df116c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzeW50aHdhdmUlMjBjeWJlcnB1bmslMjBuZW9uJTIwY2l0eXxlbnwxfHx8fDE3Njc0NzkyMjV8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
  },
  {
    label: "Binaural Beats",
    range: [80, 100],
    track: { id: 'binaural', title: 'Binaural Beats', artist: 'Brain Power', type: 'youtube' as const, src: '-0jOD0wVxr4' },
    icon: Brain,
    image: "https://images.unsplash.com/photo-1678931547963-ab9017fc35c6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxiaW5hdXJhbCUyMGJyYWluJTIwYWJzdHJhY3QlMjBlbmVyZ3l8ZW58MXx8fHwxNzY3NDc5MjI1fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
  }
];

export function MusicPlayerDialog() {
  const { isOpen, setIsOpen, currentTrack, setCurrentTrack, isPlaying, setIsPlaying, intensity, setIntensity } = useMusicPlayer();
  const { updatePreferences } = useUserPreferences();
  const [sliderValue, setSliderValue] = useState([intensity]); 
  const [activeZone, setActiveZone] = useState(FOCUS_SPECTRUM[2]);
  
  // Progress Persistence
  const progressMap = useRef<Record<string, number>>({});
  const playerRef = useRef<any>(null);

  // Sync with Context Intensity (Automation)
  useEffect(() => {
      setSliderValue([intensity]);
      const zone = FOCUS_SPECTRUM.find(z => intensity >= z.range[0] && intensity < z.range[1]) || FOCUS_SPECTRUM[FOCUS_SPECTRUM.length - 1];
      if (zone.label !== activeZone.label) {
          setActiveZone(zone);
      }
  }, [intensity]);

  const saveCurrentProgress = () => {
      if (playerRef.current && currentTrack) {
          try {
              const currentTime = playerRef.current.getCurrentTime();
              if (currentTime && typeof currentTime === 'number') {
                  progressMap.current[currentTrack.id] = currentTime;
              }
          } catch (e) {
              console.warn("Could not save progress", e);
          }
      }
  };

  const handleSliderChange = (value: number[]) => {
    setSliderValue(value);
    const val = value[0];
    const zone = FOCUS_SPECTRUM.find(z => val >= z.range[0] && val < z.range[1]) || FOCUS_SPECTRUM[FOCUS_SPECTRUM.length - 1];
    
    if (zone.label !== activeZone.label) {
        setActiveZone(zone);
    }
  };

  const handleSliderCommit = (value: number[]) => {
      const val = value[0];
      setIntensity(val);
      // Update Base Preference to preserve user intent and reset automation drift center
      updatePreferences({ focusMusicMood: val });
      
      const zone = FOCUS_SPECTRUM.find(z => val >= z.range[0] && val < z.range[1]) || FOCUS_SPECTRUM[FOCUS_SPECTRUM.length - 1];
      if (currentTrack?.id !== zone.track.id) {
          saveCurrentProgress();
          // Note: setIntensity in context effect will likely handle track switching, 
          // but we can ensure play state here
          if (!isPlaying) setIsPlaying(true);
      }
  };

  const handlePlayPause = () => {
    if (isPlaying) {
        saveCurrentProgress();
    }
    setIsPlaying(!isPlaying);
  };

  const handleNext = () => {
    saveCurrentProgress();
    const currentIndex = FOCUS_SPECTRUM.findIndex(z => z.label === activeZone.label);
    const nextIndex = (currentIndex + 1) % FOCUS_SPECTRUM.length;
    const nextZone = FOCUS_SPECTRUM[nextIndex];
    
    // Update slider visually to center of new zone
    const centerVal = (nextZone.range[0] + nextZone.range[1]) / 2;
    setSliderValue([centerVal]);
    setActiveZone(nextZone);
    setCurrentTrack(nextZone.track);
    setIsPlaying(true);
  };

  const handlePrev = () => {
    saveCurrentProgress();
    const currentIndex = FOCUS_SPECTRUM.findIndex(z => z.label === activeZone.label);
    const prevIndex = (currentIndex - 1 + FOCUS_SPECTRUM.length) % FOCUS_SPECTRUM.length;
    const prevZone = FOCUS_SPECTRUM[prevIndex];
    
    // Update slider visually to center of new zone
    const centerVal = (prevZone.range[0] + prevZone.range[1]) / 2;
    setSliderValue([centerVal]);
    setActiveZone(prevZone);
    setCurrentTrack(prevZone.track);
    setIsPlaying(true);
  };

  // YouTube Player Options
  const playerOptions: YouTubeProps['opts'] = useMemo(() => ({
      height: '200',
      width: '200',
      playerVars: {
          autoplay: isPlaying ? 1 : 0,
          playsinline: 1,
          start: currentTrack ? Math.floor(progressMap.current[currentTrack.id] || 0) : 0,
      },
  }), [currentTrack?.id]); // Only re-create options if track changes, we handle play state manually via ref

  const onPlayerReady: YouTubeProps['onReady'] = (event) => {
      playerRef.current = event.target;
      event.target.setVolume(50);
      if (isPlaying) {
          event.target.playVideo();
      }
  };

  const onPlayerStateChange: YouTubeProps['onStateChange'] = (event) => {
      // Save progress if paused (2) or ended (0)
      if (event.data === 2 || event.data === 0) {
          if (currentTrack) {
              progressMap.current[currentTrack.id] = event.target.getCurrentTime();
          }
      }
  };

  // Also save periodically to avoid data loss on unmount/reload without explicit action
  useEffect(() => {
      const interval = setInterval(() => {
          if (isPlaying && playerRef.current && currentTrack) {
              const time = playerRef.current.getCurrentTime();
              progressMap.current[currentTrack.id] = time;
          }
      }, 5000);
      return () => clearInterval(interval);
  }, [isPlaying, currentTrack]);

  // Sync play/pause state with player
  useEffect(() => {
      if (playerRef.current) {
          if (isPlaying) {
              playerRef.current.playVideo();
          } else {
              playerRef.current.pauseVideo();
          }
      }
  }, [isPlaying]);

  if (!isOpen && !isPlaying) return null;

  const ActiveIcon = activeZone.icon;

  return (
    <>
      {/* Hidden YouTube Player */}
      {currentTrack && currentTrack.type === 'youtube' && (
        <div className="fixed top-0 left-0 w-1 h-1 opacity-0 pointer-events-none overflow-hidden -z-50">
             <YouTube 
                videoId={currentTrack.src}
                opts={playerOptions}
                onReady={onPlayerReady}
                onStateChange={onPlayerStateChange}
                className="pointer-events-none"
             />
        </div>
      )}

      {/* Visible Popup */}
      {isOpen && (
        <div className="fixed top-24 right-8 w-[340px] z-50 transition-all duration-300 shadow-2xl border border-white/10 bg-[#1e1b4b]/95 backdrop-blur-md rounded-3xl flex flex-col overflow-hidden">
          
          {/* Header */}
          <div className="flex items-center justify-between w-full shrink-0 p-5 pb-0">
             <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Radio size={18} className="text-cyan-400" /> Focus Music
             </h2>
             <div className="flex items-center gap-1">
                <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-white/10 rounded-full text-white/60 hover:text-white transition-colors">
                    <X size={16} />
                </button>
             </div>
          </div>

          {/* Content */}
          <div className="flex-1 flex flex-col min-h-0">
              {/* Visualizer / Status */}
              <div className="flex-1 flex flex-col items-center justify-center relative p-6 pb-2">
                  {/* Dynamic Glow Background based on Zone */}
                  <div className={clsx(
                      "absolute inset-0 blur-[60px] opacity-30 transition-colors duration-700 pointer-events-none",
                      activeZone.label.includes("Motivation") ? "bg-orange-500" :
                      activeZone.label.includes("Lofi") ? "bg-purple-500" :
                      activeZone.label.includes("Binaural") ? "bg-blue-500" : "bg-cyan-500"
                  )} />

                  <div className={clsx(
                      "w-32 h-32 rounded-full flex items-center justify-center mb-5 shadow-2xl z-10 transition-all duration-500 border-[3px] border-white/10 bg-[#0f172a] overflow-hidden relative group",
                      isPlaying ? "scale-105 border-cyan-500/50" : "scale-100"
                  )}>
                      <img 
                          src={activeZone.image} 
                          alt={activeZone.label}
                          className={clsx("absolute inset-0 w-full h-full object-cover transition-all duration-700", isPlaying ? "opacity-80 scale-110" : "opacity-50 scale-100 grayscale")}
                      />
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors" />
                      <ActiveIcon size={40} className={clsx("relative z-10 drop-shadow-lg transition-colors duration-500", isPlaying ? "text-white" : "text-white/60")} />
                  </div>
                  
                  <h3 className="text-xl font-bold text-white mb-1 text-center">{activeZone.label}</h3>
                  <p className="text-white/40 text-xs font-medium mb-6 uppercase tracking-wide">{activeZone.track.artist}</p>
                  
                  {/* Controls */}
                  <div className="flex items-center gap-8 z-10 mb-4">
                      <button onClick={handlePrev} className="text-white/40 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-full">
                          <SkipBack size={24} />
                      </button>
                      <button 
                        onClick={handlePlayPause}
                        className="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform shadow-[0_0_20px_rgba(255,255,255,0.3)]"
                      >
                          {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
                      </button>
                      <button onClick={handleNext} className="text-white/40 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-full">
                          <SkipForward size={24} />
                      </button>
                  </div>
              </div>

              {/* Slider Section */}
              <div className="p-5 pt-0 mt-auto">
                  <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
                      <Slider 
                          value={sliderValue} 
                          max={100} 
                          step={1}
                          onValueChange={handleSliderChange}
                          onValueCommit={handleSliderCommit}
                          className="py-2 mb-2"
                      />
                      
                      <div className="flex justify-between items-center text-[10px] font-bold tracking-widest uppercase px-1">
                          <div className="flex items-center gap-1.5 text-orange-400/80">
                              <Zap size={10} /> Motivation
                          </div>
                          <div className="flex items-center gap-1.5 text-cyan-400/80">
                              Focus <Brain size={10} />
                          </div>
                      </div>
                  </div>
              </div>
          </div>
        </div>
      )}
    </>
  );
}