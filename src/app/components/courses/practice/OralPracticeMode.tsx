import { useState, useEffect, useRef } from 'react';
import { Mic, RefreshCw, ArrowRight, Volume2, Trophy, LoaderCircle, FileText, TrendingUp } from 'lucide-react';
import { Button } from '../../ui/button';
// import { motion } from 'motion/react';
import { PracticeItem } from './types';
import { useLanguage } from '../../../context/LanguageContext';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { toast } from 'sonner';
import { DocumentViewerDialog } from '../DocumentViewerDialog';
import { useMemoryEngine } from '../../../context/MemoryEngineContext';

interface OralPracticeModeProps {
  items: PracticeItem[];
  sourceId?: string;
  onComplete: (score: number, total: number) => void;
  onExit: () => void;
  onItemComplete?: (itemId: string, grade: "BAD" | "MEDIUM" | "GOOD") => void;
  documents?: any[];
}

interface GradingResult {
    grade: 'Bad' | 'Medium' | 'Good';
    percentage: number;
    feedback: string;
}

export function OralPracticeMode({ items, sourceId, onComplete, onExit, onItemComplete, documents = [] }: OralPracticeModeProps) {
  const { language } = useLanguage();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [hasRecorded, setHasRecorded] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcribedText, setTranscribedText] = useState("");
  const [textInputMode, setTextInputMode] = useState(false);
  const [userTextInput, setUserTextInput] = useState("");
  const [gradingResult, setGradingResult] = useState<GradingResult | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [results, setResults] = useState<{good: number, medium: number, bad: number}>({ good: 0, medium: 0, bad: 0 });
  const [viewingDocument, setViewingDocument] = useState<any>(null);

  const { getMemorySnapshot } = useMemoryEngine();
  const [initialMastery, setInitialMastery] = useState<number>(0);

  // Snapshot initial mastery
  useEffect(() => {
      const snapshot = getMemorySnapshot();
      let total = 0;
      let count = 0;
      items.forEach(item => {
          if (item.id && snapshot.items[item.id]) {
              total += snapshot.items[item.id].mastery;
              count++;
          }
      });
      setInitialMastery(count > 0 ? total / count : 0);
  }, []);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const currentQuestion = items[currentQuestionIndex];

  const handleViewSource = () => {
    const doc = documents.find(d => d.id === sourceId);
    if (doc) {
        setViewingDocument(doc);
    } else if (documents.length > 0) {
        setViewingDocument(documents[0]);
    } else {
        toast.error("Source document not available");
    }
  };

  useEffect(() => {
    let interval: any;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime(t => t + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const startRecording = async () => {
    try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            setTextInputMode(true);
            toast.error("Microphone not supported. Switched to text mode.");
            return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                audioChunksRef.current.push(event.data);
            }
        };

        mediaRecorder.onstop = async () => {
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
            await processAudio(audioBlob);
            
            // Stop all tracks
            stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorder.start();
        setIsRecording(true);
        setRecordingTime(0);
        setHasRecorded(false);
        setTranscribedText("");
        setGradingResult(null);
    } catch (err: any) {
        // Fallback to text input mode if mic is not allowed/found
        setTextInputMode(true);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
             toast.error("Microphone permission denied. Switched to text mode.");
        } else if (err.name === 'NotFoundError') {
             toast.error("No microphone found. Switched to text mode.");
        } else {
             toast.error("Microphone unavailable. Switched to text mode.");
        }
        console.log("Mic access failed, using text mode:", err.name);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
        mediaRecorderRef.current.stop();
        setIsRecording(false);
        setIsProcessing(true);
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleTextSubmit = async () => {
      if (!userTextInput.trim()) return;
      
      setIsProcessing(true);
      setTranscribedText(userTextInput); // Treat typed text as "transcribed"
      
      try {
           const gradeRes = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/grading/grade-v2`, {
              method: 'POST',
              headers: {
                  'Authorization': `Bearer ${publicAnonKey}`,
                  'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                  sourceId: "generic-context",
                  question: currentQuestion.question + (language !== 'English' ? ` (IMPORTANT: Please provide the feedback text in ${language} language)` : ''),
                  userAnswer: userTextInput,
                  idealAnswer: currentQuestion.answer
              })
          });

          if (gradeRes.ok) {
            const gradeData = await gradeRes.json();
            setGradingResult(gradeData);
            
            // Update stats
            if (gradeData.grade === 'Good') setResults(r => ({ ...r, good: r.good + 1 }));
            else if (gradeData.grade === 'Medium') setResults(r => ({ ...r, medium: r.medium + 1 }));
            else setResults(r => ({ ...r, bad: r.bad + 1 }));

            // Report completion
            if (onItemComplete && currentQuestion?.id) {
                 let grade: "BAD" | "MEDIUM" | "GOOD" = "GOOD";
                 if (gradeData.grade === 'Good') grade = "GOOD";
                 else if (gradeData.grade === 'Medium') grade = "MEDIUM";
                 else grade = "BAD";
                 onItemComplete(currentQuestion.id, grade);
            }

          } else {
             setGradingResult({ grade: 'Good', percentage: 100, feedback: "Response recorded. (AI grading unavailable without context)" });
             if (onItemComplete && currentQuestion?.id) {
                 onItemComplete(currentQuestion.id, "GOOD");
             }
          }

          setHasRecorded(true);

      } catch (error) {
          console.error(error);
          toast.error("Error processing response");
      } finally {
          setIsProcessing(false);
      }
  };

  const processAudio = async (audioBlob: Blob) => {
      try {
          // 1. Transcribe
          const formData = new FormData();
          formData.append('file', audioBlob, 'recording.webm');
          
          const transcribeRes = await fetch(`${supabaseFunctionsUrl}/openai/transcribe`, {
              method: 'POST',
              headers: {
                  'Authorization': `Bearer ${publicAnonKey}`,
              },
              body: formData
          });

          if (!transcribeRes.ok) {
              const err = await transcribeRes.text();
              console.error("Transcription failed:", err);
              
              // Check for quota error or other specific API errors
              if (err.includes("insufficient_quota")) {
                  throw new Error("QUOTA_EXCEEDED");
              }
              
              throw new Error("Failed to transcribe audio");
          }

          const { text } = await transcribeRes.json();
          setTranscribedText(text);

          if (!text.trim()) {
              toast.error("No speech detected. Please try again.");
              setIsProcessing(false);
              return;
          }

          // 2. Grade (Reuse Grading logic)
           const gradeRes = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/grading/grade-v2`, {
              method: 'POST',
              headers: {
                  'Authorization': `Bearer ${publicAnonKey}`,
                  'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                  sourceId: sourceId || "generic-context",
                  question: currentQuestion.question + (language !== 'English' ? ` (IMPORTANT: Please provide the feedback text in ${language} language)` : ''),
                  userAnswer: text,
                  idealAnswer: currentQuestion.answer
              })
          });

          if (gradeRes.ok) {
            const gradeData = await gradeRes.json();
            setGradingResult(gradeData);
            
            // Update stats
            if (gradeData.grade === 'Good') setResults(r => ({ ...r, good: r.good + 1 }));
            else if (gradeData.grade === 'Medium') setResults(r => ({ ...r, medium: r.medium + 1 }));
            else setResults(r => ({ ...r, bad: r.bad + 1 }));
            
            // Report completion
            if (onItemComplete && currentQuestion?.id) {
                 let grade: "BAD" | "MEDIUM" | "GOOD" = "GOOD";
                 if (gradeData.grade === 'Good') grade = "GOOD";
                 else if (gradeData.grade === 'Medium') grade = "MEDIUM";
                 else grade = "BAD";
                 onItemComplete(currentQuestion.id, grade);
            }

          } else {
             // If grading fails (e.g. invalid sourceId), just show text and generic success
             setGradingResult({ grade: 'Good', percentage: 100, feedback: "Response recorded. (AI grading unavailable without context)" });
             if (onItemComplete && currentQuestion?.id) {
                 onItemComplete(currentQuestion.id, "GOOD");
             }
          }

          setHasRecorded(true);

      } catch (error: any) {
          console.error(error);
          
          if (error.message === "QUOTA_EXCEEDED") {
              toast.error("Voice service quota exceeded. Switching to text mode.");
              setTextInputMode(true);
          } else {
              toast.error("Error processing response");
          }
      } finally {
          setIsProcessing(false);
      }
  };

  const playQuestionAudio = async () => {
      if (isPlayingAudio) return;
      setIsPlayingAudio(true);
      
      try {
          const res = await fetch(`${supabaseFunctionsUrl}/openai/speak`, {
              method: 'POST',
              headers: {
                  'Authorization': `Bearer ${publicAnonKey}`,
                  'Content-Type': 'application/json'
              },
              body: JSON.stringify({ text: currentQuestion.question })
          });

          if (!res.ok) {
              const errText = await res.text();
              if (errText.includes("insufficient_quota")) {
                  throw new Error("QUOTA_EXCEEDED");
              }
              throw new Error("TTS failed");
          }

          const { audio } = await res.json();
          const audioSrc = `data:audio/mp3;base64,${audio}`;
          
          // Create audio element only when needed with valid source
          if (!audioRef.current) {
              audioRef.current = new Audio();
          }
          audioRef.current.src = audioSrc;
          audioRef.current.play().catch(e => console.error("Play error:", e));
          audioRef.current.onended = () => setIsPlayingAudio(false);
      } catch (err: any) {
          console.error(err);
          if (err.message === "QUOTA_EXCEEDED") {
              toast.error("Voice output unavailable (Quota Exceeded)");
          } else {
              toast.error("Failed to play audio");
          }
          setIsPlayingAudio(false);
      }
  };

  const handleNext = () => {
    if (currentQuestionIndex < items.length - 1) {
      setCurrentQuestionIndex(c => c + 1);
      setHasRecorded(false);
      setTranscribedText("");
      setUserTextInput("");
      setGradingResult(null);
      setRecordingTime(0);
      // Keep text mode if it was enabled, or reset? 
      // Resetting gives chance to try mic again if it was a temporary glitch, but if blocked it's annoying.
      // Let's keep it if blocked. But simple reset is fine for now.
    } else {
      setIsComplete(true);
      // Calculate score: Good=1, Medium=0.5
      const finalScore = results.good * 1 + results.medium * 0.5;
      onComplete(finalScore, items.length);
    }
  };

  const handleRestart = () => {
      setCurrentQuestionIndex(0);
      setHasRecorded(false);
      setTranscribedText("");
      setUserTextInput("");
      setGradingResult(null);
      setRecordingTime(0);
      setIsComplete(false);
      setResults({ good: 0, medium: 0, bad: 0 });
      setTextInputMode(false); // Reset to try mic again
  };

  if (!currentQuestion && !isComplete) {
      return (
          <div className="flex flex-col items-center justify-center h-full text-white/60">
              <p>No oral practice items available.</p>
              <Button onClick={onExit} variant="outline" className="mt-4">Back</Button>
          </div>
      )
  }
  
  if (isComplete) {
    const snapshot = getMemorySnapshot();
    let finalTotal = 0;
    let finalCount = 0;
    items.forEach(item => {
        if (item.id && snapshot.items[item.id]) {
            finalTotal += snapshot.items[item.id].mastery;
            finalCount++;
        }
    });
    const finalMastery = finalCount > 0 ? finalTotal / finalCount : 0;
    const gain = finalMastery - initialMastery;

    return (
      <div className="flex flex-col items-center justify-center h-full max-w-2xl mx-auto text-center space-y-8 animate-in fade-in zoom-in duration-300">
        <div className="w-24 h-24 rounded-full bg-yellow-500/20 flex items-center justify-center mb-4 shadow-[0_0_40px_-10px_rgba(234,179,8,0.3)]">
          <Trophy className="w-12 h-12 text-yellow-500" />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">Oral Practice Complete!</h2>
          <p className="text-white/60">You've responded to all {items.length} questions.</p>
        </div>
        
        {/* Mastery Update */}
        <div className="bg-purple-500/20 border border-purple-500/30 rounded-2xl p-6 w-full max-w-lg">
             <div className="flex items-center justify-between mb-2">
                 <span className="text-purple-200 font-medium flex items-center gap-2">
                     <TrendingUp size={18} /> Knowledge Level
                 </span>
                 <span className="text-2xl font-bold text-white">
                     {Math.round(finalMastery)}%
                     {gain > 0 && <span className="text-green-400 text-sm ml-2">(+{Math.round(gain)}%)</span>}
                 </span>
             </div>
             <div className="w-full bg-black/20 rounded-full h-3 overflow-hidden">
                 <div 
                    className="bg-gradient-to-r from-purple-600 to-pink-500 h-full rounded-full transition-all duration-1000"
                    style={{ width: `${finalMastery}%` }}
                 />
             </div>
        </div>

        <div className="grid grid-cols-3 gap-4 w-full max-w-lg">
           <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-6 flex flex-col items-center">
             <span className="text-3xl font-bold text-green-400 mb-1">{results.good}</span>
             <span className="text-xs uppercase tracking-widest text-green-500/60 font-bold">Good</span>
           </div>
           <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-2xl p-6 flex flex-col items-center">
             <span className="text-3xl font-bold text-yellow-400 mb-1">{results.medium}</span>
             <span className="text-xs uppercase tracking-widest text-yellow-500/60 font-bold">Medium</span>
           </div>
           <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 flex flex-col items-center">
             <span className="text-3xl font-bold text-red-400 mb-1">{results.bad}</span>
             <span className="text-xs uppercase tracking-widest text-red-500/60 font-bold">Bad</span>
           </div>
        </div>

        <div className="flex gap-4 mt-8 w-full max-w-md">
          <Button variant="outline" onClick={onExit} className="flex-1 h-12 border-white/10 text-white hover:bg-white/10">
            Return to Course
          </Button>
          <Button onClick={handleRestart} className="flex-1 h-12 bg-purple-600 hover:bg-purple-700 text-white">
            <RefreshCw className="mr-2 h-4 w-4" /> Practice Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto h-full flex flex-col justify-center items-center text-center">
      
      <div className="mb-12 text-white/60 text-sm">
        Question {currentQuestionIndex + 1} of {items.length}
      </div>

      <div className="relative mb-12 w-full max-w-2xl">
          <h2 className="text-3xl font-bold text-white leading-relaxed inline-block">
            {currentQuestion.question}
          </h2>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={playQuestionAudio} 
            disabled={isPlayingAudio}
            className="absolute -right-12 top-1/2 -translate-y-1/2 text-white/40 hover:text-white hover:bg-white/10 rounded-full"
          >
            {isPlayingAudio ? <LoaderCircle className="w-6 h-6 animate-spin" /> : <Volume2 className="w-6 h-6" />}
          </Button>
      </div>

      <div className="relative mb-12">
        {/* Visualizer Ring */}
        {!textInputMode && isRecording && (
          <div
            className="absolute inset-0 rounded-full bg-purple-500 blur-xl animate-pulse"
          />
        )}
        
        {!textInputMode ? (
            <Button
            onClick={toggleRecording}
            disabled={isProcessing}
            className={`
                w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 relative z-10
                ${isRecording 
                    ? 'bg-red-500 hover:bg-red-600 shadow-[0_0_30px_rgba(239,68,68,0.4)]' 
                    : 'bg-purple-600 hover:bg-purple-700 shadow-[0_0_30px_rgba(147,51,234,0.4)]'
                }
            `}
            >
            {isRecording ? (
                <div className="h-10 w-10 rounded-sm bg-white" /> // Stop Icon
            ) : (
                <Mic size={48} className="text-white" />
            )}
            </Button>
        ) : (
            <div className="w-full max-w-xl mx-auto space-y-4">
                <textarea
                    value={userTextInput}
                    onChange={(e) => setUserTextInput(e.target.value)}
                    placeholder="Type your oral response here..."
                    className="w-full h-32 bg-white/5 border border-white/10 rounded-xl p-4 text-white resize-none focus:outline-none focus:border-purple-500/50"
                    disabled={hasRecorded || isProcessing}
                />
                {!hasRecorded && (
                    <Button 
                        onClick={handleTextSubmit} 
                        disabled={!userTextInput.trim() || isProcessing}
                        className="w-full bg-purple-600 hover:bg-purple-700 text-white"
                    >
                        {isProcessing ? <LoaderCircle className="animate-spin mr-2 h-4 w-4" /> : null}
                        Submit Response
                    </Button>
                )}
            </div>
        )}
      </div>

      <div className="h-8 mb-8 min-h-[32px]">
        {isRecording && !textInputMode && (
            <span className="text-red-400 font-mono text-xl animate-pulse">
                Recording {formatTime(recordingTime)}
            </span>
        )}
        {isProcessing && !textInputMode && (
            <span className="text-purple-400 animate-pulse flex items-center justify-center gap-2">
                <LoaderCircle className="w-4 h-4 animate-spin" /> Processing audio...
            </span>
        )}
        {hasRecorded && !isRecording && !isProcessing && (
            <span className="text-green-400 font-medium flex items-center gap-2 justify-center">
                Response Saved <CheckCircle2Icon className="w-4 h-4" />
            </span>
        )}
      </div>

      {hasRecorded && (
        <div 
            className="w-full max-w-xl bg-[#0f393b] rounded-2xl p-6 border border-[#1a5559] text-left mb-8 mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500"
        >
            <div className="flex flex-col gap-4">
                <div className="mb-2">
                    <h3 className="text-white/40 text-xs font-bold uppercase tracking-wider mb-1">Your Answer</h3>
                    <p className="text-white/80 italic">"{transcribedText}"</p>
                </div>

                {gradingResult && (
                    <div className="mt-2 pt-4 border-t border-[#1a5559]">
                        <div className="flex items-center justify-between mb-2">
                             <h3 className="text-[#4ade80] font-bold flex items-center gap-2">
                                Growth Student Feedback
                            </h3>
                            <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${
                                gradingResult.grade === 'Good' ? 'bg-green-500/20 text-green-400' :
                                gradingResult.grade === 'Medium' ? 'bg-yellow-500/20 text-yellow-400' :
                                'bg-red-500/20 text-red-400'
                            }`}>
                                {gradingResult.grade}
                            </span>
                        </div>
                       
                        <p className="text-white leading-relaxed text-sm">
                            {gradingResult.feedback}
                        </p>
                    </div>
                )}
                
                <div className="mt-2 pt-4 border-t border-[#1a5559]">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-white/40 text-xs font-bold uppercase tracking-wider">Ideal Answer</h3>
                        {documents.length > 0 && (
                            <button 
                                onClick={handleViewSource}
                                className="text-white/40 hover:text-white transition-colors text-xs flex items-center gap-1"
                            >
                                <FileText size={12} /> View Source
                            </button>
                        )}
                    </div>
                    <p className="text-white/90 font-medium mb-4">{currentQuestion.answer}</p>

                    <h3 className="text-white/40 text-xs font-bold uppercase tracking-wider mb-2">Key Concepts</h3>
                    <div className="flex flex-wrap gap-2">
                        {currentQuestion.keyConcepts && currentQuestion.keyConcepts.length > 0 ? (
                            currentQuestion.keyConcepts.map((concept, idx) => (
                                <span key={idx} className="px-3 py-1.5 rounded-full bg-[#134e4a] text-[#4ade80] text-sm font-semibold shadow-sm border border-[#4ade80]/20">
                                    {concept}
                                </span>
                            ))
                        ) : (
                            <span className="px-3 py-1.5 rounded-full bg-[#134e4a] text-[#4ade80] text-sm font-semibold shadow-sm border border-[#4ade80]/20">
                                {currentQuestion.type || "Core"}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </div>
      )}

      <div className="flex gap-4">
        {hasRecorded && (
            <Button variant="outline" onClick={() => { setHasRecorded(false); toggleRecording(); setUserTextInput(""); }} className="border-white/10 text-white hover:bg-white/10">
                <RefreshCw className="mr-2 h-4 w-4" /> {textInputMode ? "Edit Response" : "Record Again"}
            </Button>
        )}
        <Button 
            onClick={handleNext}
            disabled={!hasRecorded && !isRecording}
            className={`
                px-8 rounded-full transition-all
                ${hasRecorded 
                    ? 'bg-white text-purple-900 hover:bg-white/90' 
                    : 'bg-white/5 text-white/40 cursor-not-allowed'}
            `}
        >
            Next Question <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
      
      <div className="mt-12">
        <Button variant="ghost" onClick={onExit} className="text-white/30 hover:text-white">Exit Session</Button>
      </div>
      <DocumentViewerDialog
        isOpen={!!viewingDocument}
        onClose={() => setViewingDocument(null)}
        document={viewingDocument}
      />
    </div>
  );
}

function CheckCircle2Icon({ className }: { className?: string }) {
    return (
        <svg 
            xmlns="http://www.w3.org/2000/svg" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            className={className}
        >
            <circle cx="12" cy="12" r="10" />
            <path d="m9 12 2 2 4-4" />
        </svg>
    )
}

// Helper to format time
const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
};