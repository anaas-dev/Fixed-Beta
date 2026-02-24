import { useState, useEffect } from 'react';
import { Send, CircleCheck, CircleAlert, ArrowRight, LoaderCircle, Trophy, RefreshCw, FileText, TrendingUp } from 'lucide-react';
import { Button } from '../../ui/button';
import { Textarea } from '../../ui/textarea';
// import { motion } from 'motion/react';
import { PracticeItem } from './types';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { toast } from 'sonner';
import { DocumentViewerDialog } from '../DocumentViewerDialog';
import { useMistakes } from '../../../context/MistakeContext';
import { useMemoryEngine } from '../../../context/MemoryEngineContext';

interface WrittenResponseModeProps {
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

export function WrittenResponseMode({ items, sourceId, onComplete, onExit, onItemComplete, documents = [] }: WrittenResponseModeProps) {
  const { addMistake } = useMistakes();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [showFeedback, setShowFeedback] = useState(false);
  const [gradingResult, setGradingResult] = useState<GradingResult | null>(null);
  const [isGrading, setIsGrading] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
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

  // Stats for the end screen
  const [results, setResults] = useState<{good: number, medium: number, bad: number}>({ good: 0, medium: 0, bad: 0 });

  const currentQuestion = items[currentQuestionIndex];

  const handleViewSource = () => {
    // Try to find the specific document first
    const doc = documents.find(d => d.id === sourceId);
    if (doc) {
        setViewingDocument(doc);
    } else if (documents.length > 0) {
        // Fallback to first document
        setViewingDocument(documents[0]);
    } else {
        toast.error("Source document not available");
    }
  };

  const handleSubmit = async () => {
    if (!userAnswer.trim()) return;
    
    // We can now grade even without sourceId using fallback
    // if (!sourceId) { ... }

    setIsGrading(true);
    try {
        const res = await fetch(`${supabaseFunctionsUrl}/grading/grade-v2`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${publicAnonKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                sourceId: sourceId || "generic-context", // Allow fallback to generic
                question: currentQuestion.question,
                userAnswer,
                idealAnswer: currentQuestion.answer
            })
        });

        if (!res.ok) throw new Error("Grading failed");

        const data: GradingResult = await res.json();
        setGradingResult(data);
        setShowFeedback(true);
        
        // Track stats
        if (data.grade === 'Good') setResults(r => ({ ...r, good: r.good + 1 }));
        else if (data.grade === 'Medium') setResults(r => ({ ...r, medium: r.medium + 1 }));
        else setResults(r => ({ ...r, bad: r.bad + 1 }));

        // Record mistake if grade is not Good
        if (data.grade !== 'Good') {
            addMistake({
                question: currentQuestion.question,
                answer: currentQuestion.answer,
                userAnswer: userAnswer,
                source: 'Practice',
                subject: 'Written Response',
                feedback: data.feedback,
                grade: data.grade
            });
        }
        
        // Report item completion
        if (onItemComplete && currentQuestion?.id) {
             let grade: "BAD" | "MEDIUM" | "GOOD" = "GOOD";
             if (data.grade === 'Good') grade = "GOOD";
             else if (data.grade === 'Medium') grade = "MEDIUM";
             else grade = "BAD";
             onItemComplete(currentQuestion.id, grade);
        }

    } catch (error) {
        console.error(error);
        toast.error("Failed to grade answer. Please try again.");
    } finally {
        setIsGrading(false);
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < items.length - 1) {
      setCurrentQuestionIndex(c => c + 1);
      setUserAnswer("");
      setShowFeedback(false);
      setGradingResult(null);
    } else {
      setIsComplete(true);
      // Calculate score: Good=1, Medium=0.5
      const finalScore = results.good * 1 + results.medium * 0.5;
      onComplete(finalScore, items.length);
    }
  };
  
  const handleRestart = () => {
      setCurrentQuestionIndex(0);
      setUserAnswer("");
      setShowFeedback(false);
      setGradingResult(null);
      setIsComplete(false);
      setResults({ good: 0, medium: 0, bad: 0 });
  };

  if (!currentQuestion && !isComplete) {
      return (
          <div className="flex flex-col items-center justify-center h-full text-white/60">
              <p>No written practice items available.</p>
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
          <h2 className="text-3xl font-bold text-white mb-2">Practice Complete!</h2>
          <p className="text-white/60">You've answered all {items.length} questions.</p>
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
    <div className="max-w-3xl mx-auto h-full flex flex-col justify-center">
      <div className="mb-8 flex items-center justify-between text-sm text-white/60">
        <span>Question {currentQuestionIndex + 1} of {items.length}</span>
        <Button variant="ghost" size="sm" onClick={onExit} className="hover:text-white hover:bg-white/10">Exit</Button>
      </div>

      <div className="space-y-8">
        <h2 className="text-2xl font-medium text-white leading-relaxed">
          {currentQuestion.question}
        </h2>

        <div className="space-y-4">
            <Textarea 
                placeholder="Type your answer here..." 
                className="bg-white/5 border-white/10 text-white min-h-[200px] text-lg p-6 rounded-2xl resize-none focus:ring-2 focus:ring-purple-500/50"
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                disabled={showFeedback || isGrading}
            />
            
            {!showFeedback ? (
                <div className="flex justify-end">
                    <Button 
                        onClick={handleSubmit}
                        className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-6 rounded-full text-lg transition-all"
                        disabled={!userAnswer.trim() || isGrading}
                    >
                        {isGrading ? (
                            <>
                                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> Grading...
                            </>
                        ) : (
                            <>
                                Submit Answer <Send className="ml-2 w-4 h-4" />
                            </>
                        )}
                    </Button>
                </div>
            ) : (
                <div 
                    className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500"
                >
                    <div className="p-6 rounded-2xl bg-[#0f393b] border border-[#1a5559]">
                        <div className="flex flex-col gap-4">
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <h3 className="text-[#4ade80] font-bold flex items-center gap-2">
                                        <CircleCheck size={20} className="text-[#4ade80]" /> Ideal Answer
                                    </h3>
                                    {documents.length > 0 && (
                                        <Button 
                                            variant="ghost" 
                                            size="sm" 
                                            onClick={handleViewSource}
                                            className="text-[#4ade80]/60 hover:text-[#4ade80] hover:bg-[#134e4a] h-8 -mr-2 transition-colors"
                                        >
                                            <FileText size={14} className="mr-2" />
                                            View Source
                                        </Button>
                                    )}
                                </div>
                                <p className="text-white leading-relaxed text-lg font-medium">
                                    {currentQuestion.answer}
                                </p>
                                {currentQuestion.explanation && (
                                    <p className="text-white/80 mt-2 italic text-base">
                                        {currentQuestion.explanation}
                                    </p>
                                )}
                            </div>
                            
                            <div className="border-t border-[#1a5559] pt-4">
                                <p className="text-xs font-bold text-[#4ade80] uppercase tracking-widest mb-3">Key Concept</p>
                                <div className="flex flex-wrap gap-2">
                                    {currentQuestion.keyConcepts && currentQuestion.keyConcepts.length > 0 ? (
                                        currentQuestion.keyConcepts.map((concept, idx) => (
                                            <span key={idx} className="px-3 py-1.5 rounded-full bg-[#134e4a] text-[#4ade80] text-sm font-semibold shadow-sm border border-[#4ade80]/20">
                                                {concept}
                                            </span>
                                        ))
                                    ) : (
                                        <span className="px-3 py-1.5 rounded-full bg-[#134e4a] text-[#4ade80] text-sm font-semibold shadow-sm border border-[#4ade80]/20">
                                            {currentQuestion.type}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {gradingResult && (
                        <div className={`flex flex-col p-6 rounded-2xl border ${
                            gradingResult.grade === 'Good' ? 'bg-green-500/10 border-green-500/20' :
                            gradingResult.grade === 'Medium' ? 'bg-yellow-500/10 border-yellow-500/20' :
                            'bg-red-500/10 border-red-500/20'
                        }`}>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-white/60 uppercase text-xs font-bold tracking-widest">Growth Student Feedback</span>
                                <div className={`px-3 py-1 rounded-full text-sm font-bold ${
                                    gradingResult.grade === 'Good' ? 'bg-green-500/20 text-green-400' :
                                    gradingResult.grade === 'Medium' ? 'bg-yellow-500/20 text-yellow-400' :
                                    'bg-red-500/20 text-red-400'
                                }`}>
                                    {gradingResult.grade}
                                </div>
                            </div>
                            <p className="text-white/90 leading-relaxed">
                                {gradingResult.feedback}
                            </p>
                        </div>
                    )}

                    <div className="flex justify-end pt-4">
                         <Button 
                            onClick={handleNext}
                            className="bg-white/10 hover:bg-white/20 text-white px-8 py-6 rounded-full text-lg transition-all"
                        >
                            Next Question <ArrowRight className="ml-2 w-4 h-4" />
                        </Button>
                    </div>
                </div>
            )}
        </div>
      </div>
      <DocumentViewerDialog
        isOpen={!!viewingDocument}
        onClose={() => setViewingDocument(null)}
        document={viewingDocument}
      />
    </div>
  );
}