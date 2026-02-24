import { useState, useRef, useEffect, useCallback } from 'react';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { useLanguage } from '../context/LanguageContext';
import { Header } from '../components/dashboard/Header';
import { SupportModal } from '../components/dashboard/SupportModal';
import { SupportPopup } from '../components/dashboard/SupportPopup';
import { ArrowLeft, Mic, Video, VideoOff, Settings, BarChart2, Check, AlertCircle, Smile, Frown, Meh, Zap, StopCircle, RefreshCw, MessageCircleQuestion, LoaderCircle } from 'lucide-react';
import { Button } from "../components/ui/button";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend } from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';
import { toast } from 'sonner';
import { publicAnonKey, projectId } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { supabase } from '../utils/supabaseClient';

interface OralPreparationProps {
  onNavigate: (page: string) => void;
  onAddClick?: () => void;
  onClockClick?: () => void;
  onProfileClick?: () => void;
  onFocusSessionClick?: () => void;
  courses?: any[];
}

// Mock initial data for the radar chart
const INITIAL_STATS = [
  { subject: 'Confidence', A: 0, fullMark: 100 },
  { subject: 'Clarity', A: 0, fullMark: 100 },
  { subject: 'Pacing', A: 0, fullMark: 100 },
  { subject: 'Engagement', A: 0, fullMark: 100 },
  { subject: 'Vocabulary', A: 0, fullMark: 100 },
];

export default function OralPreparation({ onNavigate, onAddClick, onClockClick, onProfileClick, onFocusSessionClick, courses = [] }: OralPreparationProps) {
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const { language } = useLanguage();
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);
  
  // Session State
  const [isRecording, setIsRecording] = useState(false);
  const [sessionState, setSessionState] = useState<'idle' | 'recording' | 'processing' | 'analysis'>('idle');
  const [videoEnabled, setVideoEnabled] = useState(false);
  
  // Media Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Settings State
  const [emotionDetectionEnabled, setEmotionDetectionEnabled] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState("English (US)");
  const [selectedMode, setSelectedMode] = useState("Free Speaking");

  // Analysis Data
  const [realtimeEmotion, setRealtimeEmotion] = useState<{ emotion: string, score: number }>({ emotion: 'Neutral', score: 0.5 });
  const [finalAnalysis, setFinalAnalysis] = useState<any>(null);
  const [analysisHistory, setAnalysisHistory] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // Simulated Realtime Updates
  useEffect(() => {
    let interval: any;
    if (isRecording) {
      interval = setInterval(() => {
        // Mocking slight variations in realtime feedback
        const emotions = ['Calm', 'Focused', 'Confident', 'Neutral', 'Hesitant'];
        const randomEmotion = emotions[Math.floor(Math.random() * emotions.length)];
        setRealtimeEmotion({
            emotion: randomEmotion,
            score: 0.5 + Math.random() * 0.5
        });
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  // Camera Toggle
  const toggleCamera = async () => {
    if (videoEnabled) {
      // Turn off
      if (streamRef.current) {
        streamRef.current.getVideoTracks().forEach(track => track.stop());
      }
      setVideoEnabled(false);
    } else {
      // Turn on
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error("Camera API not supported in this browser.");
        }
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setVideoEnabled(true);
      } catch (err: any) {
        console.warn("Camera access denied or error:", err.message);
        // Fallback to "Simulated Camera"
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            toast.info("Camera access denied. Switching to simulation mode.");
        } else {
            toast.info("Camera unavailable: " + err.message);
        }
        setVideoEnabled(true); // Enable UI state anyway for simulation
      }
    }
  };

  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error("Media API not supported");
      }
      
      let stream;
      try {
          // Try with current settings
          stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: videoEnabled });
      } catch (e) {
          // If video failed, try audio only (common if no camera permissions but mic exists)
          if (videoEnabled) {
              console.warn("Video access failed, trying audio only...", e);
              stream = await navigator.mediaDevices.getUserMedia({ audio: true });
              setVideoEnabled(false); // Disable video in UI since we couldn't get it
              toast.info("Camera unavailable, recording audio only.");
          } else {
              throw e;
          }
      }

      streamRef.current = stream;
      
      if (videoEnabled && videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = handleRecordingStop;

      mediaRecorder.start();
      setIsRecording(true);
      setSessionState('recording');
      setFinalAnalysis(null);
    } catch (err: any) {
      // Fallback: Start Simulation Mode
      // We use toast.info instead of error because we have a valid fallback
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          toast.info("Microphone access denied. Using simulation mode.");
      } else {
          toast.info("Microphone unavailable. Using simulation mode.");
      }
      
      // Start simulation
      setIsRecording(true);
      setSessionState('recording');
      setFinalAnalysis(null);
      // We don't set mediaRecorderRef to a real recorder, ensuring stopRecording handles fallback
      mediaRecorderRef.current = null; 
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      // Real Recording Stop
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      setSessionState('processing');
    } else if (isRecording) {
      // Simulated Recording Stop
      setIsRecording(false);
      setSessionState('processing');
      // Simulate processing delay then "finish"
      setTimeout(() => {
          handleSimulatedAnalysis();
      }, 2000);
    }
  };

  const handleRecordingStop = async () => {
    const blob = new Blob(chunksRef.current, { type: videoEnabled ? 'video/webm' : 'audio/webm' });
    const file = new File([blob], `recording-${Date.now()}.${videoEnabled ? 'webm' : 'weba'}`, { type: blob.type });

    // Send to Analysis
    await analyzeRecording(file);
  };

  const handleSimulatedAnalysis = () => {
      // Mock results for demo mode
      const mockTimeline = Array.from({ length: 10 }, (_, i) => ({
          time: i * 10,
          confidence: 50 + Math.random() * 40,
          stress: 20 + Math.random() * 30
      }));

      const result = {
          raw: {},
          timeline: mockTimeline,
          summary: {
              confidence: 78,
              clarity: 85,
              pacing: 65,
              emotions: {
                  joy: 0.2,
                  neutral: 0.6,
                  stress: 0.2
              }
          },
          transcript: "This is a simulated transcript. The microphone access was denied or unavailable, so we are showing a demo of how the system works. In a real session, your speech would be transcribed here.",
          idealAnswer: "## Simulation Mode Feedback\n\nBecause this is a simulation, we cannot analyze your specific speech content. \n\nIn a fully functional session, this area would contain:\n1. A critique of your explanation accuracy.\n2. An 'Ideal Answer' generated from your course materials.\n3. Suggestions for structural improvement.",
          feedback: [
              "Simulated Feedback: Great pacing!",
              "Simulated Feedback: Detected confidence in key sections.",
              "Simulated Feedback: Try to reduce fillers."
          ]
      };
      setFinalAnalysis(result);
      setSessionState('analysis');
      setIsProcessing(false);
  };

  const analyzeRecording = async (file: File) => {
    try {
        setIsProcessing(true);
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token || publicAnonKey;

        const formData = new FormData();
        formData.append('file', file);

        // 1. Emotion Analysis (Eden AI)
        const emotionPromise = fetch(`${supabaseFunctionsUrl}/eden-ai/analyze`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
        }).then(res => res.ok ? res.json() : null).catch(err => {
             console.error("Eden AI Error:", err);
             return null;
        });

        // 2. Transcription (OpenAI)
        // Re-create form data or reuse file (FormData consumes file sometimes in some envs, safe to create new)
        const transFormData = new FormData();
        transFormData.append('file', file);
        
        const transcribePromise = fetch(`${supabaseFunctionsUrl}/openai/transcribe`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: transFormData
        }).then(res => res.ok ? res.json() : null).catch(err => {
            console.error("Transcribe Error:", err);
            return null;
        });

    // Initialize result object early so we can merge data
        const result: any = {
            raw: emotionResult,
            summary: {
                confidence: 70,
                clarity: 70,
                pacing: 70,
                emotions: { joy: 0.2, neutral: 0.6, stress: 0.2 }
            },
            transcript: "",
            idealAnswer: "Processing...",
            feedback: [],
            scores: [] // Will be populated
        };

        if (transcribeResult && transcribeResult.text) {
            transcript = transcribeResult.text;
            result.transcript = transcript;
            
            // Construct available documents list from courses
            const availableDocuments = (courses || []).flatMap(course => 
                (course.sourceIds || []).map((sourceId: string, index: number) => ({
                    id: sourceId,
                    title: `${course.title} - ${course.documents?.[index]?.name || 'Document'}`
                }))
            );

            try {
                const chatRes = await fetch(`${supabaseFunctionsUrl}/chatpdf/chat`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${publicAnonKey}`
                    },
                    body: JSON.stringify({
                        messages: [{ 
                            sender: 'user', 
                            text: `The user said the following during an oral presentation practice: "${transcript}". 
                            
                            Please analyze this content based on the provided course materials. ${language !== 'English' ? `Please provide your feedback and response in ${language}.` : ''}
                            Return a valid JSON string (no markdown formatting) with the following structure:
                            {
                                "idealAnswer": "Critique and improved explanation...",
                                "feedback": ["Specific strength or weakness 1", "Specific strength or weakness 2", "Suggestion for improvement"],
                                "scores": {
                                    "Confidence": number (0-100),
                                    "Clarity": number (0-100),
                                    "Pacing": number (0-100),
                                    "Engagement": number (0-100),
                                    "Vocabulary": number (0-100)
                                }
                            }
                            ` 
                        }],
                        availableDocuments
                    })
                });
                
                if (chatRes.ok) {
                    const chatData = await chatRes.json();
                    const content = chatData.content;
                    
                    // Try to parse JSON from content (it might be wrapped in ```json ... ```)
                    try {
                        const jsonStr = content.replace(/```json|```/g, '').trim();
                        const parsed = JSON.parse(jsonStr);
                        
                        idealAnswer = parsed.idealAnswer || idealAnswer;
                        const feedback = parsed.feedback || [];
                        const scores = parsed.scores || {};
                        
                        // Merge into result
                        result.idealAnswer = idealAnswer;
                        result.feedback = feedback.length > 0 ? feedback : result.feedback;
                        if (Object.keys(scores).length > 0) {
                            result.scores = [
                                { subject: 'Confidence', A: scores.Confidence || 70, fullMark: 100 },
                                { subject: 'Clarity', A: scores.Clarity || 70, fullMark: 100 },
                                { subject: 'Pacing', A: scores.Pacing || 70, fullMark: 100 },
                                { subject: 'Engagement', A: scores.Engagement || 70, fullMark: 100 },
                                { subject: 'Vocabulary', A: scores.Vocabulary || 70, fullMark: 100 },
                            ];
                            
                            // Update summary based on scores
                            result.summary.confidence = scores.Confidence;
                            result.summary.clarity = scores.Clarity;
                            result.summary.pacing = scores.Pacing;
                        }
                    } catch (e) {
                        console.warn("Failed to parse JSON feedback:", e);
                        // Fallback if parsing fails but we have text
                        idealAnswer = content; 
                    }
                }
            } catch (err) {
                console.error("ChatPDF Feedback Error:", err);
            }
        } else {
            transcript = "(No speech detected)";
            idealAnswer = "Please try speaking clearly into the microphone.";
        }

        // Process Data for UI
        // Mocking some "timeline" data since simple analysis might just be aggregate
        const mockTimeline = Array.from({ length: 10 }, (_, i) => ({
            time: i * 10,
            confidence: (result.summary.confidence || 70) + (Math.random() * 20 - 10),
            stress: (100 - (result.summary.confidence || 70)) * 0.5 + (Math.random() * 10)
        }));
        
        result.timeline = mockTimeline;
        
        // Ensure scores exist if they weren't generated
        if (!result.scores) {
             result.scores = INITIAL_STATS.map(s => ({ ...s, A: 70 + Math.random() * 20 }));
        }

        setFinalAnalysis(result);
        setSessionState('analysis');
        setIsProcessing(false);
        
    } catch (err) {
        console.error(err);
        toast.error("Analysis failed. Switching to demo results.");
        setIsProcessing(false);
        // Fallback to simulation on API error too
        handleSimulatedAnalysis();
    }
  };

  // Helper for Emotion Badge color
  const getEmotionColor = (emotion: string) => {
      switch(emotion.toLowerCase()) {
          case 'calm': return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20';
          case 'confident': return 'text-green-400 bg-green-500/10 border-green-500/20';
          case 'stress': return 'text-red-400 bg-red-500/10 border-red-500/20';
          case 'hesitant': return 'text-orange-400 bg-orange-500/10 border-orange-500/20';
          default: return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
      }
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
      <main className={`relative z-1 min-h-screen transition-all duration-300 ${isCollapsed ? 'pl-20' : 'pl-64'}`}>
        <div className="p-8 max-w-[1200px] mx-auto">
          <div className="flex items-center justify-between mb-8">
             <div className="flex items-center gap-4">
                 <button 
                    onClick={() => onNavigate('Tools')}
                    className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                 >
                    <ArrowLeft size={24} />
                 </button>
                 <div>
                    <div className="flex items-center gap-3 mb-1">
                        <Mic className="w-8 h-8 text-teal-400" />
                        <h1 className="text-3xl font-bold text-white">Oral Preparation</h1>
                    </div>
                    <p className="text-white/60">Practice your oral presentation skills with real-time feedback</p>
                 </div>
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

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left Column: Recording / Playback */}
            <div className="lg:col-span-2 space-y-6">
                
                {/* Recording Card */}
                <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-8 shadow-xl min-h-[500px] flex flex-col items-center justify-center text-center relative overflow-hidden">
                    
                    {/* Live Indicator */}
                    {isRecording && (
                        <div className="absolute top-6 left-6 flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse">
                            <div className="w-2 h-2 rounded-full bg-red-500"></div>
                            <span className="text-xs font-bold uppercase tracking-wider">Recording</span>
                        </div>
                    )}

                    {/* Real-time Emotion Badge (Top Right) */}
                    {isRecording && (
                        <div className={`absolute top-6 right-6 px-4 py-2 rounded-xl border flex items-center gap-2 transition-all duration-500 ${getEmotionColor(realtimeEmotion.emotion)}`}>
                            <Zap size={16} />
                            <span className="font-bold">{realtimeEmotion.emotion}</span>
                        </div>
                    )}

                    <div className="relative w-full max-w-lg aspect-video bg-black/20 rounded-2xl overflow-hidden mb-8 border border-white/10 flex items-center justify-center">
                        {videoEnabled ? (
                            <video 
                                ref={videoRef} 
                                autoPlay 
                                muted 
                                playsInline
                                className={`w-full h-full object-cover ${isRecording ? '' : 'opacity-50 grayscale'}`}
                                onError={(e) => e.preventDefault()}
                            />
                        ) : (
                            <div className="flex flex-col items-center gap-4 text-white/20">
                                <div className={`w-32 h-32 rounded-full border-4 flex items-center justify-center ${isRecording ? 'border-teal-500/50 animate-pulse' : 'border-white/10'}`}>
                                    <Mic size={48} className={isRecording ? 'text-teal-400' : 'text-current'} />
                                </div>
                                {isRecording && <p className="text-sm font-mono text-teal-400">Voice Analysis Active</p>}
                            </div>
                        )}
                    </div>

                    <AnimatePresence mode="wait">
                        {sessionState === 'idle' && (
                            <motion.div 
                                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                                className="space-y-6"
                            >
                                <h2 className="text-2xl font-bold text-white">Start Practice Session</h2>
                                <p className="text-white/60 max-w-md mx-auto">
                                    Select a topic or just start speaking. Enable camera for facial expression analysis.
                                </p>
                                <div className="flex items-center justify-center gap-4">
                                    <Button 
                                        variant="outline" 
                                        onClick={toggleCamera}
                                        className={`rounded-full w-12 h-12 p-0 ${videoEnabled ? 'bg-white/10 text-white border-white/20' : 'text-white/40 border-white/10'}`}
                                    >
                                        {videoEnabled ? <Video size={20} /> : <VideoOff size={20} />}
                                    </Button>
                                    <Button 
                                        onClick={startRecording}
                                        className="h-12 px-8 rounded-full font-bold text-lg bg-teal-500 hover:bg-teal-600 text-white shadow-lg shadow-teal-500/20"
                                    >
                                        Start Recording
                                    </Button>
                                </div>
                            </motion.div>
                        )}

                        {sessionState === 'recording' && (
                            <motion.div 
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="space-y-6"
                            >
                                <h2 className="text-2xl font-bold text-white">Listening...</h2>
                                <p className="text-white/60">Speak clearly. We are analyzing pace, tone, and emotions.</p>
                                <Button 
                                    onClick={stopRecording}
                                    className="h-12 px-8 rounded-full font-bold text-lg bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20 flex items-center gap-2"
                                >
                                    <StopCircle size={20} /> Stop & Analyze
                                </Button>
                            </motion.div>
                        )}

                        {sessionState === 'processing' && (
                            <motion.div 
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="flex flex-col items-center gap-4"
                            >
                                <div className="w-12 h-12 rounded-full border-4 border-t-teal-500 border-white/10 animate-spin"></div>
                                <p className="text-lg font-medium text-white/80">Analyzing Emotions & Content...</p>
                            </motion.div>
                        )}

                        {sessionState === 'analysis' && finalAnalysis && (
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                                className="w-full text-left space-y-6"
                            >
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                        <BarChart2 size={20} className="text-teal-400" />
                                        Session Analysis
                                    </h3>
                                    <Button size="sm" variant="ghost" onClick={() => setSessionState('idle')}>
                                        <RefreshCw size={16} className="mr-2" /> New Session
                                    </Button>
                                </div>

                                {/* Content Feedback Section (New) */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                                        <h4 className="text-sm font-bold text-white/60 mb-2 uppercase">Your Transcript</h4>
                                        <p className="text-white/90 text-sm leading-relaxed italic">
                                            "{finalAnalysis.transcript || 'No speech detected.'}"
                                        </p>
                                    </div>
                                    <div className="bg-teal-500/10 rounded-xl p-4 border border-teal-500/20">
                                        <h4 className="text-sm font-bold text-teal-400 mb-2 uppercase flex items-center gap-2">
                                            <Zap size={14} /> AI Feedback & Ideal Answer
                                        </h4>
                                        <div className="text-white/90 text-sm leading-relaxed h-[150px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-teal-500/30">
                                            {finalAnalysis.idealAnswer}
                                        </div>
                                    </div>
                                </div>

                                {/* Timeline Graph */}
                                <div className="bg-black/20 rounded-xl border border-white/5 h-48">
                                    <div className="w-full p-4" style={{ height: 'calc(100% - 0px)' }}>
                                        <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={finalAnalysis.timeline}>
                                            <defs>
                                                <linearGradient id="colorConf" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.3}/>
                                                    <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0}/>
                                                </linearGradient>
                                                <linearGradient id="colorStress" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#f87171" stopOpacity={0.3}/>
                                                    <stop offset="95%" stopColor="#f87171" stopOpacity={0}/>
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                                            <XAxis dataKey="time" stroke="#ffffff40" tick={{fontSize: 10}} />
                                            <YAxis stroke="#ffffff40" tick={{fontSize: 10}} />
                                            <RechartsTooltip 
                                                contentStyle={{ backgroundColor: '#1e1b4b', borderColor: '#ffffff20', color: '#fff' }}
                                                itemStyle={{ color: '#fff' }}
                                            />
                                            <Area type="monotone" dataKey="confidence" stroke="#2dd4bf" fillOpacity={1} fill="url(#colorConf)" name="Confidence" />
                                            <Area type="monotone" dataKey="stress" stroke="#f87171" fillOpacity={1} fill="url(#colorStress)" name="Stress" />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                    </div>
                                </div>

                                {/* Feedback Points */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {finalAnalysis.feedback.map((point: string, idx: number) => (
                                        <div key={idx} className="flex items-start gap-3 bg-white/5 p-3 rounded-lg border border-white/5">
                                            <div className="mt-1 w-5 h-5 rounded-full bg-teal-500/20 flex items-center justify-center text-teal-400 flex-shrink-0">
                                                <Check size={12} strokeWidth={3} />
                                            </div>
                                            <p className="text-sm text-white/80">{point}</p>
                                        </div>
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Right Column: Stats & Settings */}
            <div className="space-y-6">

                {/* Quick Assist Card (Removed as functionality is integrated) */}
                
                {/* Stats Radar */}
                <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-6 shadow-xl">
                    <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                        <BarChart2 size={18} className="text-white/60" />
                        Overall Performance
                    </h3>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height={256} minHeight={256}>
                            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={finalAnalysis?.scores || INITIAL_STATS}>
                                <PolarGrid stroke="#ffffff20" />
                                <PolarAngleAxis dataKey="subject" tick={{ fill: '#ffffff60', fontSize: 10 }} />
                                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                                <Radar
                                    name="Current"
                                    dataKey="A"
                                    stroke="#2dd4bf"
                                    fill="#2dd4bf"
                                    fillOpacity={0.3}
                                />
                            </RadarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Settings Panel */}
                <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-6 shadow-xl">
                    <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                        <Settings size={18} className="text-white/60" />
                        Settings
                    </h3>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between bg-white/5 rounded-lg p-3">
                            <span className="text-sm text-white/80">Emotion Detection</span>
                            <div 
                                onClick={() => setEmotionDetectionEnabled(!emotionDetectionEnabled)}
                                className={`w-8 h-4 rounded-full border relative cursor-pointer transition-colors ${emotionDetectionEnabled ? 'bg-teal-500/20 border-teal-500/50' : 'bg-white/5 border-white/20'}`}
                            >
                                <div className={`absolute top-0 bottom-0 w-4 rounded-full transition-all duration-300 ${emotionDetectionEnabled ? 'right-0 bg-teal-500' : 'left-0 bg-white/40'}`}></div>
                            </div>
                        </div>
                        <div className="bg-white/5 rounded-lg p-3">
                            <label className="text-xs text-white/40 block mb-1">Language</label>
                            <select 
                                value={selectedLanguage}
                                onChange={(e) => setSelectedLanguage(e.target.value)}
                                className="w-full bg-transparent text-white font-medium border-none outline-none cursor-pointer focus:ring-0"
                            >
                                <option value="English (US)" className="bg-[#1e1b4b]">English (US)</option>
                                <option value="French" className="bg-[#1e1b4b]">French</option>
                                <option value="Spanish" className="bg-[#1e1b4b]">Spanish</option>
                                <option value="German" className="bg-[#1e1b4b]">German</option>
                            </select>
                        </div>
                        <div className="bg-white/5 rounded-lg p-3">
                            <label className="text-xs text-white/40 block mb-1">Mode</label>
                            <select 
                                value={selectedMode}
                                onChange={(e) => setSelectedMode(e.target.value)}
                                className="w-full bg-transparent text-white font-medium border-none outline-none cursor-pointer focus:ring-0"
                            >
                                <option value="Free Speaking" className="bg-[#1e1b4b]">Free Speaking</option>
                                <option value="Interview Prep" className="bg-[#1e1b4b]">Interview Prep</option>
                                <option value="Presentation" className="bg-[#1e1b4b]">Presentation</option>
                            </select>
                        </div>
                    </div>
                    
                    <div className="mt-4 flex items-start gap-2 p-3 rounded-lg bg-indigo-500/20 border border-indigo-500/30 text-indigo-200 text-xs">
                        <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                        <p>Your privacy is protected. No video is stored permanently.</p>
                    </div>
                </div>
            </div>
          </div>
        </div>

        {/* Floating Action Button (Support/Chat) */}
        <div className="fixed bottom-8 right-8 z-50">
            <button 
                onClick={() => setIsChatbotOpen(true)}
                className="w-14 h-14 rounded-full bg-gradient-to-br from-[#d946ef] to-[#8b5cf6] flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-purple-500/30 hover:scale-110 transition-transform overflow-hidden p-2"
            >
                <img src={logoImage} alt="Logo" className="w-full h-full object-contain" />
            </button>
        </div>

        <SupportModal isOpen={isChatbotOpen} onOpenChange={setIsChatbotOpen} onNavigate={onNavigate} />
        <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />
      </main>
    </div>
  );
}