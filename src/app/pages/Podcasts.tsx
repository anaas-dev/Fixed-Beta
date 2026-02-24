import { useState, useRef, useEffect, useMemo } from 'react';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { Header } from '../components/dashboard/Header';
import { ArrowLeft, Play, Pause, SkipForward, SkipBack, Volume2, Search, Clock, Calendar, Headphones, Plus, Mic, CircleHelp, Music, Flame } from 'lucide-react';
import { Input } from "../components/ui/input";
import clsx from 'clsx';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';
import { SupportModal } from '../components/dashboard/SupportModal';
import { SupportPopup } from '../components/dashboard/SupportPopup';
import { type Subject } from '../components/courses/types';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
import { toast } from 'sonner';

interface PodcastsProps {
  onNavigate: (page: string) => void;
  subjects?: Subject[];
  onAddSubject?: () => void;
  onAddClick?: () => void;
  onClockClick?: () => void;
  onProfileClick?: () => void;
  onFocusSessionClick?: () => void;
}

interface Episode {
  id: string;
  title: string;
  author: string;
  description: string;
  duration: string;
  date: string;
  category: string;
  imageUrl?: string;
  audioUrl?: string; // Standard audio
  type?: 'podcast' | 'quiz' | 'standard';
  data?: any[]; // For generated content
}

export default function Podcasts({ onNavigate, subjects = [], onAddSubject, onAddClick, onClockClick, onProfileClick, onFocusSessionClick }: PodcastsProps) {
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);
  
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [currentEpisode, setCurrentEpisode] = useState<Episode | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  
  // TTS State
  const [ttsSegmentIndex, setTtsSegmentIndex] = useState(0);
  const [isTtsLoading, setIsTtsLoading] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Fetch real episodes
  useEffect(() => {
      const fetchEpisodes = async () => {
          try {
              const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/podcasts/list`);
              if (res.ok) {
                  const data = await res.json();
                  if (data.episodes && Array.isArray(data.episodes)) {
                      // Merge with mock
                      setEpisodes(prev => {
                          const existingIds = new Set(prev.map(e => e.id));
                          const newEpisodes = data.episodes.filter((e: Episode) => !existingIds.has(e.id));
                          return [...newEpisodes, ...prev];
                      });
                  }
              }
          } catch (err) {
              console.error("Failed to fetch podcasts", err);
          }
      };
      fetchEpisodes();
  }, []);

  // Derive categories strictly from passed subjects
  const categories = useMemo(() => {
    return ['All', ...subjects.map(s => s.name)];
  }, [subjects]);

  // Reset selected category if it no longer exists
  useEffect(() => {
    if (selectedCategory !== 'All' && !categories.includes(selectedCategory)) {
        setSelectedCategory('All');
    }
  }, [categories, selectedCategory]);

  // Standard Audio Effect
  useEffect(() => {
    if (currentEpisode?.type === 'standard' && currentEpisode.audioUrl && currentEpisode.audioUrl.trim() !== '') {
        // Create audio element if it doesn't exist or if source changed
        if (!audioRef.current || audioRef.current.src !== currentEpisode.audioUrl) {
            // Clean up existing audio
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
            
            try {
                // Create new audio with source
                const audio = new Audio(currentEpisode.audioUrl);
                
                // Add error handler before attempting play
                audio.onerror = (e) => {
                    console.error("Audio source load error:", e);
                    setIsPlaying(false);
                    toast.error("Failed to load audio");
                };
                
                audio.ontimeupdate = handleTimeUpdate;
                audio.onended = () => setIsPlaying(false);
                audio.volume = volume;
                audioRef.current = audio;
                
                setProgress(0);
                if (isPlaying) {
                    audio.play().catch(e => {
                        console.error("Play error:", e);
                        setIsPlaying(false);
                    });
                }
            } catch (err) {
                console.error("Failed to create audio element:", err);
                setIsPlaying(false);
                toast.error("Invalid audio source");
            }
        }
    }
  }, [currentEpisode]);

  // Handle Play/Pause Toggle
  useEffect(() => {
      if (audioRef.current && currentEpisode?.type === 'standard' && currentEpisode.audioUrl && currentEpisode.audioUrl.trim() !== '') {
          if (isPlaying) audioRef.current.play().catch(e => console.error("Play error:", e));
          else audioRef.current.pause();
      } else if (currentEpisode?.type !== 'standard' && isPlaying) {
          // Trigger TTS loop if not already running
          if (!audioRef.current || audioRef.current.ended || audioRef.current.paused) {
             playNextTtsSegment();
          }
      } else if (currentEpisode?.type !== 'standard' && !isPlaying && audioRef.current) {
          audioRef.current.pause();
      }
  }, [isPlaying]);

  // Volume
  useEffect(() => {
      if (audioRef.current) {
          audioRef.current.volume = volume;
      }
  }, [volume]);

  // TTS Playback Logic
  const playNextTtsSegment = async () => {
      if (!currentEpisode || !currentEpisode.data) return;
      
      let textToSpeak = "";
      let nextIndex = ttsSegmentIndex;

      if (currentEpisode.type === 'podcast') {
          if (nextIndex >= currentEpisode.data.length) {
              setIsPlaying(false);
              setTtsSegmentIndex(0);
              return;
          }
          const segment = currentEpisode.data[nextIndex];
          textToSpeak = segment.text;
      } else if (currentEpisode.type === 'quiz') {
           if (nextIndex >= currentEpisode.data.length) {
              setIsPlaying(false);
              setTtsSegmentIndex(0);
              return;
          }
          // Simple linear playback: Question -> Silence -> Answer
          // To simplify, we just read Question then Answer
          const item = currentEpisode.data[nextIndex];
          textToSpeak = `Question: ${item.question}. ... The answer is: ${item.answer}.`;
      }

      setIsTtsLoading(true);
      try {
          const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/openai/speak`, {
              method: 'POST',
              headers: { 
                  'Authorization': `Bearer ${publicAnonKey}`,
                  'Content-Type': 'application/json' 
              },
              body: JSON.stringify({ text: textToSpeak, voice: 'alloy' })
          });
          
          if (!res.ok) throw new Error("TTS Failed");
          const data = await res.json();
          
          if (!data.audio) {
              throw new Error("No audio data received");
          }
          
          const audio = new Audio(`data:audio/mp3;base64,${data.audio}`);
          audio.volume = volume;
          
          // Add error handler before attempting play
          audio.onerror = (e) => {
              console.error("TTS audio load error:", e);
              setIsPlaying(false);
              setIsTtsLoading(false);
          };
          
          audioRef.current = audio;
          
          audio.onended = () => {
              setTtsSegmentIndex(prev => prev + 1);
              // Recursively play next (needs a small delay or state update trigger)
              // We'll rely on the effect or just call it directly
              setTimeout(() => {
                  if (isPlaying) playNextTtsSegment();
              }, 500);
          };
          
          // Time update simulation for progress bar
          audio.ontimeupdate = () => {
              // Rough progress estimation based on segment index
              const totalSegments = currentEpisode.data?.length || 1;
              const baseProgress = (nextIndex / totalSegments) * 100;
              const segProgress = (audio.currentTime / audio.duration) * (100 / totalSegments);
              setProgress(baseProgress + segProgress);
          };

          await audio.play().catch(e => {
              console.error("TTS play error:", e);
              setIsPlaying(false);
              setIsTtsLoading(false);
          });
          setIsTtsLoading(false);

      } catch (err) {
          console.error("TTS Error", err);
          setIsPlaying(false);
          setIsTtsLoading(false);
      }
  };

  const handleTimeUpdate = () => {
      if (audioRef.current && currentEpisode?.type === 'standard') {
          const current = audioRef.current.currentTime;
          const total = audioRef.current.duration;
          setProgress((current / total) * 100);
      }
  };

  const handleEpisodeClick = (episode: Episode) => {
      // Validate episode has valid audio source
      if (episode.type === 'standard' && (!episode.audioUrl || episode.audioUrl.trim() === '')) {
          toast.error("This episode doesn't have an audio file yet");
          return;
      }
      
      // Validate podcast/quiz types have data
      if ((episode.type === 'podcast' || episode.type === 'quiz') && (!episode.data || episode.data.length === 0)) {
          toast.error("This episode doesn't have any content yet");
          return;
      }
      
      if (currentEpisode?.id === episode.id) {
          setIsPlaying(!isPlaying);
      } else {
          // New episode
          if (audioRef.current) {
              audioRef.current.pause();
              audioRef.current = null;
          }
          setCurrentEpisode(episode);
          setTtsSegmentIndex(0);
          setProgress(0);
          setIsPlaying(true);
          
          if (episode.type !== 'standard') {
              // Trigger TTS start via effect or direct call? 
              // Effect will pick it up because isPlaying becomes true
              // But we need to reset tts index first, done above.
              setTimeout(() => playNextTtsSegment(), 100);
          }
      }
  };

  const filteredEpisodes = episodes.filter(episode => {
      const isSubjectActive = subjects.some(s => s.name === episode.category) || episode.category === 'Education' || episode.category === 'General';
      // if (!isSubjectActive) return false; // Optional: show all or filter?

      const matchesCategory = selectedCategory === 'All' || episode.category === selectedCategory;
      const matchesSearch = episode.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            episode.author.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
  });

  const getCategoryIcon = (categoryName: string, type?: string) => {
    if (type === 'podcast') return Mic;
    if (type === 'quiz') return CircleHelp;

    const subject = subjects.find(s => s.name === categoryName);
    return subject?.icon || Headphones;
  };

  const getSubjectColor = (categoryName: string) => {
    const subject = subjects.find(s => s.name === categoryName);
    if (!subject) return "text-white/40";
    
    if (subject.color.includes('blue')) return 'text-blue-400';
    if (subject.color.includes('cyan')) return 'text-cyan-400';
    if (subject.color.includes('purple')) return 'text-purple-400';
    if (subject.color.includes('green')) return 'text-green-400';
    if (subject.color.includes('orange')) return 'text-orange-400';
    if (subject.color.includes('pink')) return 'text-pink-400';
    if (subject.color.includes('yellow')) return 'text-yellow-400';
    
    return "text-purple-400";
  };

  const formatTime = (seconds: number) => {
      if (!seconds || isNaN(seconds)) return "00:00";
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className={`min-h-screen text-white font-sans selection:bg-purple-500/30 transition-colors duration-500`}>
      {/* Background is now global in App.tsx via AnimatedBackground component */}

      {/* Sidebar */}
      <Sidebar 
        currentPage="Tools" 
        onNavigate={onNavigate} 
        onSupportClick={() => setIsSupportPopupOpen(true)}
      />

      {/* Main Content */}
      <main className={`relative z-1 min-h-screen transition-all duration-300 ${isCollapsed ? 'pl-20' : 'pl-64'} pb-32`}>
        <div className="p-8 max-w-[1600px] mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
             <div className="flex items-center gap-4">
                <button 
                   onClick={() => onNavigate('Tools')}
                   className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                >
                   <ArrowLeft size={24} />
                </button>
                <div>
                   <h1 className="text-3xl font-bold text-white mb-1">Podcasts</h1>
                   <p className="text-white/60">Listen and learn on the go</p>
                </div>
             </div>
             
             <div className="flex items-center gap-4">
                 {/* Search */}
                 <div className="relative w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" size={16} />
                    <Input 
                       type="text" 
                       placeholder="Search episodes..." 
                       value={searchQuery}
                       onChange={(e) => setSearchQuery(e.target.value)}
                       className="pl-10 bg-white/5 border-white/10 text-white focus:border-cyan-400/50"
                    />
                 </div>
                 <div className="[&>div]:mb-0">
                    <Header 
                        showGreeting={false} 
                        onAddClick={onAddClick} 
                        onClockClick={onClockClick}
                        onWellbeingClick={() => onNavigate('Wellbeing')}
                        onProfileClick={onProfileClick}
                        onFocusSessionClick={onFocusSessionClick}
                    />
                 </div>
             </div>
          </div>
          
          {/* Featured / Currently Playing */}
          {episodes.length > 0 && (
            <div className="mb-10 w-full bg-[#1a237e] border border-white/10 rounded-3xl p-0 relative overflow-hidden group">
              {/* Background gradient effect matching design */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#0d47a1] to-[#1565c0]"></div>
              
              <div className="relative z-10 p-10 flex flex-col justify-center h-[300px]">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-blue-200 text-xs font-bold mb-6 w-fit backdrop-blur-sm border border-white/10">
                      <span className="w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_8px_#60a5fa]"></span>
                      FEATURED SERIES
                  </div>
                  <h2 className="text-5xl font-bold text-white mb-4 tracking-tight line-clamp-2">{episodes[0].title}</h2>
                  <p className="text-blue-100/80 text-xl mb-10 max-w-2xl leading-relaxed line-clamp-2">
                      {episodes[0].description}
                  </p>
                  <div className="flex items-center gap-4">
                      <button 
                        onClick={() => handleEpisodeClick(episodes[0])}
                        className="px-8 py-4 bg-white text-blue-900 rounded-xl font-bold hover:bg-white/90 transition-all flex items-center gap-3 shadow-xl hover:scale-105 active:scale-95 text-lg"
                      >
                          <Play size={24} fill="currentColor" /> Play Latest Episode
                      </button>
                      <button className="px-8 py-4 bg-white/10 text-white rounded-xl font-bold hover:bg-white/20 transition-all border border-white/10 text-lg flex items-center gap-2">
                          <Plus size={20} /> Follow
                      </button>
                  </div>
              </div>
          </div>
          )}

          {/* Categories */}
          <div className="flex items-center gap-3 overflow-x-auto pb-4 mb-6 custom-scrollbar">
              {categories.map(cat => (
                  <button 
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={clsx(
                        "px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all",
                        selectedCategory === cat 
                            ? "bg-cyan-500 text-white shadow-lg shadow-cyan-500/20" 
                            : "bg-[#2e2b5b]/40 border border-white/5 text-white/60 hover:bg-white/10 hover:text-white"
                    )}
                  >
                      {cat}
                  </button>
              ))}
          </div>

          {/* Episode List */}
          {episodes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-6">
                    <Headphones className="w-12 h-12 text-white/20" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">No Podcasts Yet</h3>
                <p className="text-white/40 max-w-md">
                    Generated audio content from your courses will appear here.
                </p>
            </div>
          ) : filteredEpisodes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
                <Search className="w-12 h-12 text-white/20 mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">No episodes found</h3>
                <p className="text-white/40">
                    Try adjusting your search or category filter.
                </p>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEpisodes.map((episode) => {
                  const EpisodeIcon = getCategoryIcon(episode.category, episode.type);
                  const isActive = currentEpisode?.id === episode.id;
                  
                  return (
                  <div 
                    key={episode.id}
                    className={clsx(
                        "group relative bg-[#2e2b5b]/40 border rounded-2xl p-5 hover:bg-[#2e2b5b]/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer backdrop-blur-md",
                        isActive ? "border-cyan-500/50 ring-1 ring-cyan-500/20" : "border-white/5 hover:border-white/10"
                    )}
                    onClick={() => handleEpisodeClick(episode)}
                  >
                      <div className="flex gap-4 mb-4">
                          <div className={clsx(
                              "w-16 h-16 rounded-lg flex items-center justify-center shrink-0 shadow-inner group-hover:scale-105 transition-transform",
                              episode.type === 'podcast' ? "bg-purple-900/50" : episode.type === 'quiz' ? "bg-blue-900/50" : "bg-gradient-to-br from-gray-700 to-gray-900"
                          )}>
                              <EpisodeIcon 
                                size={24} 
                                className={clsx(
                                    "transition-colors duration-300",
                                    isActive ? getSubjectColor(episode.category) : "text-white/40 group-hover:text-white/80"
                                )} 
                              />
                          </div>
                          <div className="min-w-0 flex-1">
                              <h3 className="font-bold text-white mb-1 truncate pr-2">{episode.title}</h3>
                              <p className={clsx("text-xs font-medium mb-3 transition-colors", isActive ? getSubjectColor(episode.category) : "text-cyan-400")}>{episode.author}</p>
                              <div className="flex items-center gap-3 text-xs text-white/40">
                                  <span className="flex items-center gap-1"><Clock size={12} /> {episode.duration}</span>
                                  <span className="flex items-center gap-1"><Calendar size={12} /> {episode.date}</span>
                              </div>
                          </div>
                      </div>
                      
                      <p className="text-white/60 text-sm line-clamp-2 mb-4 h-10">
                          {episode.description}
                      </p>

                      <div className="flex items-center justify-between">
                          <span className="px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-white/5 text-white/40 border border-white/5">
                              {episode.category}
                          </span>
                          {episode.type === 'standard' && (!episode.audioUrl || episode.audioUrl.trim() === '') ? (
                              <div className="text-xs text-white/30 italic">No audio</div>
                          ) : (
                          <button className={clsx(
                              "w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-lg",
                              isActive 
                                ? "bg-cyan-500 text-white hover:scale-110" 
                                : "bg-white/10 text-white hover:bg-white/20 hover:scale-110"
                          )}>
                              {isActive && isPlaying ? (
                                  <Pause size={18} fill="currentColor" />
                              ) : (
                                  <Play size={18} fill="currentColor" className="ml-0.5" />
                              )}
                          </button>
                          )}
                      </div>
                  </div>
              ); })}
          </div>
          )}
        </div>

        {/* Floating Player Bar (Sticky Bottom) */}
        {currentEpisode && (
            <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#1a1744]/90 backdrop-blur-xl border-t border-white/10 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] transition-transform duration-500 animate-in slide-in-from-bottom">
                <div className={clsx("max-w-[1600px] mx-auto px-8 py-4 flex items-center gap-8", isCollapsed ? "pl-32" : "pl-72")}>
                    {/* Track Info */}
                    <div className="flex items-center gap-4 w-64 shrink-0">
                        <div className="w-12 h-12 rounded bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center shrink-0 border border-white/10">
                            {(() => {
                                const CurrentIcon = getCategoryIcon(currentEpisode.category, currentEpisode.type);
                                return <CurrentIcon size={20} className={getSubjectColor(currentEpisode.category)} />;
                            })()}
                        </div>
                        <div className="min-w-0">
                            <h4 className="font-bold text-white text-sm truncate">{currentEpisode.title}</h4>
                            <p className={clsx("text-xs truncate", getSubjectColor(currentEpisode.category))}>
                                {isTtsLoading ? "Generating Audio..." : currentEpisode.author}
                            </p>
                        </div>
                    </div>

                    {/* Controls */}
                    <div className="flex-1 flex flex-col items-center max-w-2xl mx-auto">
                        <div className="flex items-center gap-6 mb-2">
                            <button className="text-white/40 hover:text-white transition-colors">
                                <SkipBack size={20} />
                            </button>
                            <button 
                                onClick={() => setIsPlaying(!isPlaying)}
                                className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center hover:scale-110 transition-transform shadow-lg shadow-white/20"
                            >
                                {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-1" />}
                            </button>
                            <button className="text-white/40 hover:text-white transition-colors">
                                <SkipForward size={20} />
                            </button>
                        </div>
                        <div className="w-full flex items-center gap-3 text-xs font-medium text-white/40">
                            <span>{audioRef.current && !isNaN(audioRef.current.currentTime) ? formatTime(audioRef.current.currentTime) : "0:00"}</span>
                            <div className="flex-1 h-1.5 bg-white/10 rounded-full cursor-pointer overflow-hidden group/bar relative">
                                <div 
                                    className="absolute top-0 left-0 h-full bg-cyan-400 group-hover/bar:bg-cyan-300 transition-all rounded-full"
                                    style={{ width: `${progress}%` }}
                                ></div>
                                {/* Seek bar logic would go here ideally */}
                            </div>
                            <span>{currentEpisode.duration}</span>
                        </div>
                    </div>

                    {/* Volume */}
                    <div className="flex items-center gap-3 w-40 shrink-0 justify-end">
                        <Volume2 size={18} className="text-white/40" />
                        <input 
                            type="range" 
                            min="0" 
                            max="1" 
                            step="0.05" 
                            value={volume}
                            onChange={(e) => setVolume(parseFloat(e.target.value))}
                            className="w-24 accent-cyan-400 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>
                </div>
            </div>
        )}

        {/* Floating Action Button (Support/Chat) */}
        <div className="fixed bottom-8 right-8 z-50">
            <button 
                onClick={() => setIsChatbotOpen(true)}
                className="w-14 h-14 rounded-full bg-gradient-to-br from-[#d946ef] to-[#8b5cf6] flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-purple-500/30 hover:scale-110 transition-transform overflow-hidden p-2"
            >
                <img src={logoImage} alt="Logo" className="w-full h-full object-contain" />
            </button>
        </div>

        <SupportModal isOpen={isChatbotOpen} onOpenChange={setIsChatbotOpen} />
        <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />
      </main>
    </div>
  );
}