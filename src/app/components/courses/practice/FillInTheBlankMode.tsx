import { useState, useEffect } from 'react';
import { Send, CircleCheck, CircleAlert, ArrowRight, LoaderCircle, Trophy, RefreshCw, TrendingUp } from 'lucide-react';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
// import { motion } from 'motion/react';
import { PracticeItem } from './types';
import { useMistakes } from '../../../context/MistakeContext';
import { useMemoryEngine } from '../../../context/MemoryEngineContext';

interface FillInTheBlankModeProps {
  items: PracticeItem[];
  sourceId?: string;
  onComplete: (score: number, total: number) => void;
  onExit: () => void;
  onItemComplete?: (itemId: string, grade: "BAD" | "MEDIUM" | "GOOD") => void;
  documents?: any[];
}

export function FillInTheBlankMode({ items, sourceId, onComplete, onExit, onItemComplete, documents = [] }: FillInTheBlankModeProps) {
  const { addMistake } = useMistakes();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [showFeedback, setShowFeedback] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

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

  // Stats
  const [results, setResults] = useState<{good: number, medium: number, bad: number}>({ good: 0, medium: 0, bad: 0 });

  const currentQuestion = items[currentQuestionIndex];

  // Helper to split question into parts for rendering with input
  const getQuestionParts = (question: string, answer: string) => {
      // If question contains underscores/blanks, split by them
      if (question.includes('_____') || question.includes('[...]')) {
          const parts = question.split(/_____|\[\.\.\.\]/);
          return { parts, type: 'explicit' };
      }
      
      // Otherwise, try to find the answer in the question and replace it
      // Case insensitive check
      const regex = new RegExp(answer, 'i');
      if (regex.test(question)) {
          const parts = question.split(regex);
          return { parts, type: 'implicit' };
      }

      // Fallback: Just show question and ask for answer
      return { parts: [question], type: 'fallback' };
  };

  const { parts, type } = currentQuestion ? getQuestionParts(currentQuestion.question, currentQuestion.answer) : { parts: [], type: '' };

  const handleSubmit = () => {
    if (!userAnswer.trim()) return;
    
    const isAnsCorrect = userAnswer.toLowerCase().trim() === currentQuestion.answer.toLowerCase().trim();
    setIsCorrect(isAnsCorrect);
    setShowFeedback(true);

    if (isAnsCorrect) {
        setResults(r => ({ ...r, good: r.good + 1 }));
    } else {
        setResults(r => ({ ...r, bad: r.bad + 1 }));
        addMistake({
            question: currentQuestion.question,
            answer: currentQuestion.answer,
            userAnswer: userAnswer,
            source: 'Practice',
            subject: 'Fill in the Blank',
            feedback: `Correct answer was: ${currentQuestion.answer}`,
            grade: 'Bad'
        });
    }

    if (onItemComplete && currentQuestion?.id) {
        onItemComplete(currentQuestion.id, isAnsCorrect ? "GOOD" : "BAD");
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < items.length - 1) {
      setCurrentQuestionIndex(c => c + 1);
      setUserAnswer("");
      setShowFeedback(false);
      setIsCorrect(false);
    } else {
      setIsComplete(true);
      const finalScore = results.good * 1; // Strict scoring
      onComplete(finalScore, items.length);
    }
  };
  
  const handleRestart = () => {
      setCurrentQuestionIndex(0);
      setUserAnswer("");
      setShowFeedback(false);
      setIsCorrect(false);
      setIsComplete(false);
      setResults({ good: 0, medium: 0, bad: 0 });
  };

  if (!currentQuestion && !isComplete) {
      return (
          <div className="flex flex-col items-center justify-center h-full text-white/60">
              <p>No practice items available.</p>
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
        <div className="w-24 h-24 rounded-full bg-blue-500/20 flex items-center justify-center mb-4 shadow-[0_0_40px_-10px_rgba(59,130,246,0.3)]">
          <Trophy className="w-12 h-12 text-blue-500" />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">Practice Complete!</h2>
          <p className="text-white/60">You've completed all {items.length} items.</p>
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

        <div className="grid grid-cols-2 gap-4 w-full max-w-md">
           <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-6 flex flex-col items-center">
             <span className="text-3xl font-bold text-green-400 mb-1">{results.good}</span>
             <span className="text-xs uppercase tracking-widest text-green-500/60 font-bold">Correct</span>
           </div>
           <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 flex flex-col items-center">
             <span className="text-3xl font-bold text-red-400 mb-1">{results.bad}</span>
             <span className="text-xs uppercase tracking-widest text-red-500/60 font-bold">Incorrect</span>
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
        <div className="bg-[#13112b] border border-white/10 rounded-2xl p-8 shadow-xl">
            {type === 'fallback' ? (
                <div className="space-y-4">
                    <h2 className="text-2xl font-medium text-white leading-relaxed">
                        {currentQuestion.question}
                    </h2>
                    <Input 
                        placeholder="Type your answer..." 
                        className="bg-white/5 border-white/10 text-white text-lg p-6 h-14 rounded-xl"
                        value={userAnswer}
                        onChange={(e) => setUserAnswer(e.target.value)}
                        disabled={showFeedback}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !showFeedback && userAnswer.trim()) {
                                handleSubmit();
                            }
                        }}
                    />
                </div>
            ) : (
                <div className="text-2xl font-medium text-white leading-relaxed">
                    {parts.map((part, i) => (
                        <span key={i}>
                            {part}
                            {i < parts.length - 1 && (
                                <span className="inline-block mx-2 align-middle">
                                    <Input 
                                        className={`w-48 bg-white/5 border-b-2 border-x-0 border-t-0 border-white/20 rounded-none text-center text-white text-xl px-2 h-10 focus:ring-0 focus:border-purple-500 transition-colors ${
                                            showFeedback 
                                                ? isCorrect 
                                                    ? 'border-green-500 text-green-400' 
                                                    : 'border-red-500 text-red-400'
                                                : ''
                                        }`}
                                        value={userAnswer}
                                        onChange={(e) => setUserAnswer(e.target.value)}
                                        disabled={showFeedback}
                                        placeholder="?"
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !showFeedback && userAnswer.trim()) {
                                                handleSubmit();
                                            }
                                        }}
                                        autoFocus
                                    />
                                </span>
                            )}
                        </span>
                    ))}
                </div>
            )}
        </div>

        {!showFeedback ? (
            <div className="flex justify-end">
                <Button 
                    onClick={handleSubmit}
                    className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-6 rounded-full text-lg transition-all"
                    disabled={!userAnswer.trim()}
                >
                    Check Answer <Send className="ml-2 w-4 h-4" />
                </Button>
            </div>
        ) : (
            <div 
                className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300"
            >
                <div className={`p-6 rounded-2xl border ${isCorrect ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                    <div className="flex items-center gap-3 mb-2">
                        {isCorrect ? (
                            <CircleCheck className="text-green-400 w-6 h-6" />
                        ) : (
                            <CircleAlert className="text-red-400 w-6 h-6" />
                        )}
                        <h3 className={`text-lg font-bold ${isCorrect ? 'text-green-400' : 'text-red-400'}`}>
                            {isCorrect ? 'Correct!' : 'Incorrect'}
                        </h3>
                    </div>
                    
                    {!isCorrect && (
                        <div className="mt-2 text-white/90">
                            The correct answer was: <span className="font-bold text-white">{currentQuestion.answer}</span>
                        </div>
                    )}
                    
                    {currentQuestion.explanation && (
                        <div className="mt-4 pt-4 border-t border-white/5 text-white/70">
                            {currentQuestion.explanation}
                        </div>
                    )}
                </div>

                <div className="flex justify-end">
                     <Button 
                        onClick={handleNext}
                        className="bg-white/10 hover:bg-white/20 text-white px-8 py-6 rounded-full text-lg transition-all"
                    >
                        Next <ArrowRight className="ml-2 w-4 h-4" />
                    </Button>
                </div>
            </div>
        )}
      </div>
    </div>
  );
}