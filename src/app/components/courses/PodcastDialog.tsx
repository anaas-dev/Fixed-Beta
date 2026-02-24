import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { Mic, Play, Pause, Headphones, LoaderCircle, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { useLanguage } from '../../context/LanguageContext';

interface PodcastDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  courseTitle: string;
  subject?: string;
  sourceId?: string; // Required for generation
  chapterContext?: string;
  chapters?: any[];
}

type Mode = 'menu' | 'podcast' | 'audio-questions';

export function PodcastDialog({ isOpen, onOpenChange, courseTitle, subject = "Education", sourceId, chapterContext, chapters }: PodcastDialogProps) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<Mode>('menu');
  
  // Podcast State
  const [podcastSegments, setPodcastSegments] = useState<any[]>([]);
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [isPlayingPodcast, setIsPlayingPodcast] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<any>(null);
  const gapTimeoutRef = useRef<number | null>(null);

  // Audio Questions State
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [qState, setQState] = useState<'idle' | 'asking' | 'thinking' | 'answering' | 'finished'>('idle');
  const [timeLeft, setTimeLeft] = useState(8);
  const [isFetchingQuestions, setIsFetchingQuestions] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [isQuestionPaused, setIsQuestionPaused] = useState(false);
  
  const stopAudio = () => {
      if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current = null;
      }
      if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
      }
      if (gapTimeoutRef.current) {
          clearTimeout(gapTimeoutRef.current);
          gapTimeoutRef.current = null;
      }
      setIsPlayingPodcast(false);
      setIsQuestionPaused(false);
  };
  
  const saveToLibrary = async (type: 'podcast' | 'quiz', contentData: any[]) => {
      try {
          const episode = {
              id: Math.random().toString(36).substring(7),
              title: type === 'podcast' ? `${courseTitle} Summary` : `${courseTitle} Quiz`,
              author: "AI Host",
              description: type === 'podcast' 
                  ? `AI-generated summary of ${courseTitle}.` 
                  : `Interactive audio quiz for ${courseTitle}.`,
              duration: type === 'podcast' ? "~10 min" : "Interactive",
              date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
              category: subject, // Use passed subject
              type: type, // 'podcast' | 'quiz'
              data: contentData,
              audioUrl: "" // Marker for generated content
          };

          await fetch(`${supabaseFunctionsUrl}/podcasts/save`, {
              method: 'POST',
              headers: {
                  'Authorization': `Bearer ${publicAnonKey}`,
                  'Content-Type': 'application/json'
              },
              body: JSON.stringify(episode)
          });
          
          toast.success("Saved to Podcast Library");
      } catch (err) {
          console.error("Failed to save to library:", err);
      }
  };

  // Reset on open
  useEffect(() => {
    if (isOpen) {
      setMode('menu');
      setPodcastSegments([]);
      setCurrentSegmentIndex(0);
      setAudioUrl(null);
      setQuestions([]);
      setQState('idle');
      setPlaybackSpeed(1.0);
      setIsQuestionPaused(false);
    } else {
        stopAudio();
    }
  }, [isOpen]);

  // Handle speed change
  useEffect(() => {
      if (audioRef.current) {
          audioRef.current.playbackRate = playbackSpeed;
      }
  }, [playbackSpeed]);

  const cycleSpeed = () => {
      const speeds = [1.0, 1.25, 1.5, 2.0];
      const nextIndex = (speeds.indexOf(playbackSpeed) + 1) % speeds.length;
      setPlaybackSpeed(speeds[nextIndex]);
  };

  // --- PODCAST LOGIC ---

  const handleStartPodcast = async () => {
    setMode('podcast');
    setIsGeneratingScript(true);
    
    try {
        // 0. Check for existing podcast first
        const listRes = await fetch(`${supabaseFunctionsUrl}/podcasts/list`);
        if (listRes.ok) {
            const listData = await listRes.json();
            const existing = listData.episodes?.find((e: any) => e.title === `${courseTitle} Summary`);
            
            if (existing && existing.data) {
                setPodcastSegments(existing.data);
                setCurrentSegmentIndex(0);
                setIsGeneratingScript(false);
                if (existing.data.length > 0) {
                    playPodcastSegment(0, existing.data);
                }
                return;
            }
        }
    } catch (e) { console.error("Check existing failed", e); }

    if (!sourceId) {
        toast.error("No analyzed document found. Please add a document via 'Add Course' to enable AI features.");
        setIsGeneratingScript(false);
        setMode('menu');
        return;
    }
    
    try {
        // 1. Generate Script
        const res = await fetch(`${supabaseFunctionsUrl}/chatpdf/generate-podcast-script`, {
            method: 'POST',
            headers: { 
                'Authorization': `Bearer ${publicAnonKey}`,
                'Content-Type': 'application/json' 
            },
            body: JSON.stringify({ sourceId, chapterContext })
        });
        
        if (!res.ok) throw new Error("Failed to generate script");
        const data = await res.json();
        
        let scriptData = data.script;
        // Handle legacy string format
        if (typeof scriptData === 'string') {
            scriptData = [{ speaker: 'Expert', text: scriptData }];
        }
        
        setPodcastSegments(scriptData);
        setCurrentSegmentIndex(0);
        setIsGeneratingScript(false);
        
        // Save to library
        saveToLibrary('podcast', scriptData);

        // 2. Start Playing
        if (scriptData.length > 0) {
            playPodcastSegment(0, scriptData);
        }

    } catch (err) {
        console.error(err);
        toast.error("Failed to load podcast. Please try again.");
        setIsGeneratingScript(false);
        setMode('menu');
    }
  };

  const playPodcastSegment = async (index: number, segments: any[]) => {
      if (index >= segments.length) {
          setIsPlayingPodcast(false);
          return;
      }

      const segment = segments[index];
      setCurrentSegmentIndex(index);
      setIsPlayingPodcast(true);

      // Clear any existing gap timeout
      if (gapTimeoutRef.current) {
          clearTimeout(gapTimeoutRef.current);
          gapTimeoutRef.current = null;
      }

      try {
          const voice = segment.speaker === 'Host' ? 'alloy' : 'onyx';
          
          const audioRes = await fetch(`${supabaseFunctionsUrl}/openai/speak`, {
            method: 'POST',
            headers: { 
                'Authorization': `Bearer ${publicAnonKey}`,
                'Content-Type': 'application/json' 
            },
            body: JSON.stringify({ text: segment.text, voice })
        });

        if (!audioRes.ok) throw new Error("Failed to generate audio");
        const audioData = await audioRes.json();
        
        if (!audioData.audio) {
            throw new Error("No audio data received");
        }
        
        const audio = new Audio(`data:audio/mp3;base64,${audioData.audio}`);
        audio.playbackRate = playbackSpeed;
        
        // Add error handler
        audio.onerror = (e) => {
            console.error("Podcast audio load error:", e);
            setIsPlayingPodcast(false);
        };
        
        audioRef.current = audio;
        
        audio.onended = () => {
            // Add 2 second gap between speakers
            gapTimeoutRef.current = window.setTimeout(() => {
                playPodcastSegment(index + 1, segments);
            }, 2000);
        };
        
        audio.play().catch(e => {
            console.error("Playback failed:", e);
            setIsPlayingPodcast(false);
        });

      } catch (err) {
          console.error("Segment playback error:", err);
          setIsPlayingPodcast(false);
      }
  };

  const handleJumpToSegment = (index: number) => {
      // Stop current playback
      if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current = null;
      }
      
      // Clear any pending gap transition
      if (gapTimeoutRef.current) {
          clearTimeout(gapTimeoutRef.current);
          gapTimeoutRef.current = null;
      }

      // Play selected segment
      playPodcastSegment(index, podcastSegments);
  };

  const togglePodcastPlay = () => {
    if (!audioRef.current) return;
    if (isPlayingPodcast) {
        audioRef.current.pause();
    } else {
        audioRef.current.play().catch(e => console.error("Play error:", e));
    }
    setIsPlayingPodcast(!isPlayingPodcast);
  };

  // --- AUDIO QUESTIONS LOGIC ---

  const handleStartQuestions = async () => {
      setMode('audio-questions');
      setIsFetchingQuestions(true);
      setIsQuestionPaused(false);

      try {
          // 0. Check for existing quiz first
          const listRes = await fetch(`${supabaseFunctionsUrl}/podcasts/list`);
          if (listRes.ok) {
              const listData = await listRes.json();
              const existing = listData.episodes?.find((e: any) => e.title === `${courseTitle} Quiz`);
              
              if (existing && existing.data) {
                  setQuestions(existing.data);
                  setCurrentQuestionIndex(0);
                  setIsFetchingQuestions(false);
                  
                  if (existing.data.length > 0) {
                      playQuestionSequence(0, existing.data);
                  }
                  return;
              }
          }
      } catch (e) { console.error("Check existing failed", e); }

      if (!sourceId) {
          toast.error("No analyzed document found. Please add a document via 'Add Course' to enable AI features.");
          setIsFetchingQuestions(false);
          setMode('menu');
          return;
      }
      
      try {
          // Reuse existing practice items endpoint
          const res = await fetch(`${supabaseFunctionsUrl}/chatpdf/generate-practice-items`, {
              method: 'POST',
              headers: { 
                  'Authorization': `Bearer ${publicAnonKey}`,
                  'Content-Type': 'application/json' 
              },
              body: JSON.stringify({ 
                  sourceId, 
                  chapterContext,
                  chapters: chapters?.map(c => ({ id: c.id, title: c.title })) // Pass simplified chapter list
              })
          });

          if (!res.ok) throw new Error("Failed to fetch questions");
          const data = await res.json();
          setQuestions(data.items || []);
          setCurrentQuestionIndex(0);
          setIsFetchingQuestions(false);
          
          if (data.items && data.items.length > 0) {
              // Save to library
              saveToLibrary('quiz', data.items);
              
              playQuestionSequence(0, data.items);
          }

      } catch (err) {
          console.error(err);
          toast.error("Failed to load questions.");
          setMode('menu');
      }
  };

  const toggleQuestionPause = () => {
      if (isQuestionPaused) {
          // RESUME
          setIsQuestionPaused(false);
          
          if (qState === 'thinking') {
              // Resume timer
              startThinkingTimer(currentQuestionIndex, questions, timeLeft);
          } else {
              // Resume audio
              if (audioRef.current) {
                  audioRef.current.play().catch(e => console.error("Play error:", e));
              }
          }
      } else {
          // PAUSE
          setIsQuestionPaused(true);
          
          if (qState === 'thinking') {
              // Pause timer
              if (timerRef.current) {
                  clearInterval(timerRef.current);
                  timerRef.current = null;
              }
          } else {
              // Pause audio
              if (audioRef.current) {
                  audioRef.current.pause();
              }
          }
      }
  };

  const playQuestionSequence = async (index: number, itemsList?: any[]) => {
      // Use provided list or state
      const currentItems = itemsList || questions;
      const item = currentItems[index];
      
      if (!item) return;

      setQState('asking');
      setCurrentQuestionIndex(index);
      setIsQuestionPaused(false);

      try {
          // 1. Speak Question
          const qAudioRes = await fetch(`${supabaseFunctionsUrl}/openai/speak`, {
              method: 'POST',
              headers: { 
                  'Authorization': `Bearer ${publicAnonKey}`,
                  'Content-Type': 'application/json' 
              },
              body: JSON.stringify({ text: `Question: ${item.question}` })
          });
          const qData = await qAudioRes.json();
          
          if (!qData.audio) {
              throw new Error("No audio data for question");
          }
          
          const qAudio = new Audio(`data:audio/mp3;base64,${qData.audio}`);
          qAudio.playbackRate = playbackSpeed;
          qAudio.onerror = (e) => {
              console.error("Question audio load error:", e);
              setQState('idle');
          };
          audioRef.current = qAudio;
          
          qAudio.onended = () => {
              // 2. Start Timer
              startThinkingTimer(index, currentItems);
          };
          qAudio.play().catch(e => console.error("Play error:", e));

      } catch (err) {
          console.error(err);
          toast.error("Audio generation failed");
          setQState('idle');
      }
  };

  const startThinkingTimer = (index: number, currentItems: any[], startFrom = 8) => {
      setQState('thinking');
      setTimeLeft(startFrom);
      
      let timer = startFrom;
      if (timerRef.current) clearInterval(timerRef.current);

      timerRef.current = window.setInterval(() => {
          timer -= 1;
          setTimeLeft(timer);
          if (timer <= 0) {
              if (timerRef.current) clearInterval(timerRef.current);
              playAnswer(index, currentItems);
          }
      }, 1000);
  };

  const playAnswer = async (index: number, currentItems: any[]) => {
      setQState('answering');
      const item = currentItems[index];
      setIsQuestionPaused(false);

      try {
          const text = `The answer is: ${item.answer}. ${item.explanation}`;
          const aAudioRes = await fetch(`${supabaseFunctionsUrl}/openai/speak`, {
              method: 'POST',
              headers: { 
                  'Authorization': `Bearer ${publicAnonKey}`,
                  'Content-Type': 'application/json' 
              },
              body: JSON.stringify({ text })
          });
          const aData = await aAudioRes.json();
          
          if (!aData.audio) {
              throw new Error("No audio data for answer");
          }
          
          const aAudio = new Audio(`data:audio/mp3;base64,${aData.audio}`);
          aAudio.playbackRate = playbackSpeed;
          aAudio.onerror = (e) => {
              console.error("Answer audio load error:", e);
              setQState('idle');
          };
          audioRef.current = aAudio;
          
          aAudio.onended = () => {
             // Go to next question or finish
             if (index < currentItems.length - 1) {
                 playQuestionSequence(index + 1, currentItems);
             } else {
                 setQState('finished');
             }
          };
          aAudio.play().catch(e => console.error("Play error:", e));

      } catch (err) {
          console.error(err);
          setQState('idle');
      }
  };

  const handleNext = () => {
      // Manual skip
      if (audioRef.current) audioRef.current.pause();
      if (timerRef.current) clearInterval(timerRef.current);
      
      if (currentQuestionIndex < questions.length - 1) {
          playQuestionSequence(currentQuestionIndex + 1);
      } else {
          setQState('finished');
      }
  };

  // --- RENDER ---

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] bg-[#1e1b4b] border-white/10 text-white p-0 overflow-hidden shadow-2xl">
        <div className="p-6 pb-0">
            <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                    <Headphones className="text-white" size={18} />
                </div>
                {courseTitle} - Audio Learning
            </DialogTitle>
            <DialogDescription className="text-white/60 text-base mt-2">
                Choose an audio mode to enhance your learning.
            </DialogDescription>
            </DialogHeader>
        </div>

        <div className="p-6">
            {mode === 'menu' && (
                <div className="grid grid-cols-1 gap-4">
                    <button 
                        onClick={handleStartPodcast}
                        className="relative group overflow-hidden rounded-3xl bg-[#2e1065]/40 border border-white/10 p-6 hover:bg-[#2e1065]/60 hover:border-purple-500/30 transition-all text-left"
                    >
                        <div className="relative z-10 flex flex-col gap-4">
                            <div className="w-14 h-14 rounded-full bg-[#581c87] flex items-center justify-center text-purple-300 group-hover:scale-110 transition-transform shadow-lg shadow-purple-900/40">
                                <Mic size={28} />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-white mb-2 group-hover:text-purple-200 transition-colors">Podcast Summary</h3>
                                <p className="text-sm text-white/50 group-hover:text-white/70 transition-colors leading-relaxed">
                                    Listen to a 15-min AI-generated discussion summarizing this topic.
                                </p>
                            </div>
                        </div>
                    </button>

                    <button 
                        onClick={handleStartQuestions}
                        className="relative group overflow-hidden rounded-3xl bg-[#1e3a8a]/20 border border-white/10 p-6 hover:bg-[#1e3a8a]/40 hover:border-blue-500/30 transition-all text-left"
                    >
                        <div className="relative z-10 flex flex-col gap-4">
                            <div className="w-14 h-14 rounded-full bg-[#1e3a8a] flex items-center justify-center text-blue-300 group-hover:scale-110 transition-transform shadow-lg shadow-blue-900/40">
                                <Headphones size={28} />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-white mb-2 group-hover:text-blue-200 transition-colors">Audio Questions</h3>
                                <p className="text-sm text-white/50 group-hover:text-white/70 transition-colors leading-relaxed">
                                    Test your knowledge with spoken questions and answers.
                                </p>
                            </div>
                        </div>
                    </button>
                </div>
            )}

            {mode === 'podcast' && (
                <div className="py-6 text-center">
                    {isGeneratingScript ? (
                        <div className="flex flex-col items-center gap-6 py-8">
                            <div className="relative">
                                <div className="absolute inset-0 bg-purple-500/20 blur-xl rounded-full" />
                                <LoaderCircle className="animate-spin text-purple-400 relative z-10" size={48} />
                            </div>
                            <div className="space-y-2">
                                <h3 className="text-lg font-bold text-white">Creating your podcast</h3>
                                <p className="text-white/40 text-sm max-w-[200px] mx-auto">Analyzing content and generating audio script...</p>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center gap-8">
                             <div className="relative w-40 h-40">
                                <div className="absolute inset-0 bg-purple-500/20 blur-2xl rounded-full animate-pulse" />
                                <div className="w-full h-full rounded-full bg-gradient-to-br from-[#581c87] to-[#be185d] flex items-center justify-center shadow-2xl relative z-10 border border-white/10">
                                    <Mic size={64} className="text-white drop-shadow-md" />
                                </div>
                             </div>
                             
                             <div className="space-y-2">
                                 <h3 className="font-bold text-2xl tracking-tight">Podcast Active</h3>
                                 <p className="text-white/40 text-sm">Now playing summary for <span className="text-purple-300">{courseTitle}</span></p>
                             </div>

                             <div className="flex gap-6 items-center">
                                 <Button 
                                     variant="ghost" 
                                     className="text-white/60 hover:text-white hover:bg-white/10 font-mono w-12"
                                     onClick={cycleSpeed}
                                 >
                                     {playbackSpeed}x
                                 </Button>

                                 <Button 
                                    size="icon" 
                                    className="h-16 w-16 rounded-full bg-white text-purple-950 hover:bg-gray-200 hover:scale-105 transition-all shadow-[0_0_20px_rgba(255,255,255,0.3)]"
                                    onClick={togglePodcastPlay}
                                 >
                                     {isPlayingPodcast ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
                                 </Button>
                             </div>
                             
                             <div className="w-full bg-black/20 p-4 rounded-xl text-left max-h-[300px] overflow-y-auto custom-scrollbar border border-white/5 space-y-4">
                                 {podcastSegments.map((seg, idx) => (
                                     <div 
                                        key={idx} 
                                        onClick={() => handleJumpToSegment(idx)}
                                        className={`p-3 rounded-lg transition-all duration-300 cursor-pointer ${idx === currentSegmentIndex ? 'bg-white/10 border border-white/20 scale-[1.02] shadow-lg' : 'opacity-40 hover:opacity-60'}`}
                                     >
                                         <p className={`text-xs font-bold mb-1 uppercase tracking-wider ${seg.speaker === 'Host' ? 'text-purple-300' : 'text-blue-300'}`}>
                                             {seg.speaker}
                                         </p>
                                         <p className="text-sm text-white/90 leading-relaxed font-mono">{seg.text}</p>
                                     </div>
                                 ))}
                             </div>
                        </div>
                    )}
                    <div className="mt-8 flex justify-center">
                        <Button variant="ghost" onClick={() => setMode('menu')} className="text-white/40 hover:text-white hover:bg-white/5">
                            Back to Menu
                        </Button>
                    </div>
                </div>
            )}

            {mode === 'audio-questions' && (
                <div className="py-6 text-center">
                    {isFetchingQuestions ? (
                         <div className="flex flex-col items-center gap-6 py-8">
                            <div className="relative">
                                <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full" />
                                <LoaderCircle className="animate-spin text-blue-400 relative z-10" size={48} />
                            </div>
                            <div className="space-y-2">
                                <h3 className="text-lg font-bold text-white">Preparing questions</h3>
                                <p className="text-white/40 text-sm">Generating interactive audio quiz...</p>
                            </div>
                        </div>
                    ) : qState === 'finished' ? (
                         <div className="flex flex-col items-center gap-6 py-8">
                            <div className="w-24 h-24 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center border border-green-500/30">
                                <RotateCcw size={40} />
                            </div>
                            <div className="space-y-2">
                                <h3 className="font-bold text-2xl">Session Complete!</h3>
                                <p className="text-white/50">You've completed all audio questions.</p>
                            </div>
                            <Button onClick={() => setMode('menu')} className="bg-white text-black hover:bg-gray-200 min-w-[150px]">Done</Button>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center gap-8 relative w-full">
                            {/* Speed Control */}
                            <div className="absolute top-0 right-4 z-20">
                                <Button 
                                     variant="ghost" 
                                     size="sm"
                                     className="text-white/60 hover:text-white hover:bg-white/10 font-mono"
                                     onClick={cycleSpeed}
                                 >
                                     {playbackSpeed}x
                                 </Button>
                            </div>

                            <div className="flex items-center gap-3 px-4 py-2 bg-white/5 rounded-full border border-white/5">
                                <span className="text-xs font-bold text-white/60 uppercase tracking-widest">Question {currentQuestionIndex + 1} / {questions.length}</span>
                            </div>

                            {qState === 'thinking' ? (
                                <div className="relative w-40 h-40 flex items-center justify-center">
                                    <div className="absolute inset-0 bg-blue-500/10 blur-2xl rounded-full" />
                                    <svg className="w-full h-full -rotate-90 drop-shadow-lg relative z-10">
                                        <circle cx="80" cy="80" r="70" stroke="#1e293b" strokeWidth="8" fill="transparent" />
                                        <circle 
                                            cx="80" cy="80" r="70" 
                                            stroke="#3b82f6" strokeWidth="8" fill="transparent" 
                                            strokeDasharray={440} 
                                            strokeDashoffset={440 - (timeLeft / 8) * 440}
                                            strokeLinecap="round"
                                            className="transition-all duration-1000 linear"
                                        />
                                    </svg>
                                    <span className="absolute text-5xl font-bold text-white z-20">{timeLeft}</span>
                                </div>
                            ) : (
                                 <div className={`w-40 h-40 rounded-full flex items-center justify-center transition-all duration-500 border border-white/10 shadow-2xl relative ${qState === 'asking' ? 'bg-[#1e3a8a] text-blue-300' : 'bg-[#064e3b] text-green-300'}`}>
                                     <div className={`absolute inset-0 blur-2xl opacity-50 ${qState === 'asking' ? 'bg-blue-600' : 'bg-green-600'}`} />
                                     <Headphones size={64} className={`relative z-10 ${qState === 'asking' || qState === 'answering' ? 'animate-pulse' : ''}`} />
                                 </div>
                            )}

                            <div className="space-y-4 max-w-[90%] min-h-[80px] flex items-center justify-center">
                                <h3 className="font-bold text-2xl transition-all duration-300 leading-tight">
                                    {qState === 'thinking' ? "Think about the answer..." : qState === 'answering' ? "Listen to the answer" : "Listen to the question"}
                                </h3>
                            </div>
                            
                            <div className="flex flex-col gap-4 w-full">
                                <div className="h-16 flex items-center justify-center gap-4">
                                    <Button 
                                        size="icon" 
                                        className="h-12 w-12 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all border border-white/10"
                                        onClick={toggleQuestionPause}
                                    >
                                        {isQuestionPaused ? <Play size={20} fill="currentColor" className="ml-1" /> : <Pause size={20} fill="currentColor" />}
                                    </Button>

                                    {qState === 'thinking' && (
                                         <Button 
                                            onClick={() => {
                                                if (timerRef.current) clearInterval(timerRef.current);
                                                if (questions[currentQuestionIndex]) playAnswer(currentQuestionIndex, questions);
                                            }}
                                            className="bg-white/10 hover:bg-white/20 text-white border border-white/10 backdrop-blur-sm h-12 px-6"
                                         >
                                             Reveal Answer Now
                                         </Button>
                                    )}
                                    
                                     {qState === 'answering' && (
                                         <div className="flex flex-col items-center gap-2 animate-pulse">
                                             <p className="text-xs text-white/40 font-mono">Next question...</p>
                                         </div>
                                    )}
                                </div>

                                <div className="w-full bg-black/20 p-4 rounded-xl text-left max-h-[200px] overflow-y-auto custom-scrollbar border border-white/5 space-y-2">
                                     {questions.map((q, idx) => (
                                         <div 
                                            key={idx} 
                                            onClick={() => {
                                                if (audioRef.current) audioRef.current.pause();
                                                if (timerRef.current) clearInterval(timerRef.current);
                                                playQuestionSequence(idx);
                                            }}
                                            className={`p-3 rounded-lg transition-all duration-300 cursor-pointer flex items-center gap-3 ${idx === currentQuestionIndex ? 'bg-white/10 border border-white/20' : 'opacity-40 hover:opacity-60 hover:bg-white/5'}`}
                                         >
                                             <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${idx === currentQuestionIndex ? 'bg-blue-500 text-white' : 'bg-white/10 text-white/60'}`}>
                                                 {idx + 1}
                                             </div>
                                             <p className="text-sm text-white/90 line-clamp-1 font-medium">{q.question}</p>
                                         </div>
                                     ))}
                                </div>
                            </div>
                        </div>
                    )}
                     <div className="mt-4 flex justify-center">
                        <Button variant="ghost" onClick={() => { stopAudio(); setMode('menu'); }} className="text-white/40 hover:text-white hover:bg-white/5">
                            Back to Menu
                        </Button>
                    </div>
                </div>
            )}
        </div>
      </DialogContent>
    </Dialog>
  );
}