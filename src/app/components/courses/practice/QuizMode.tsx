import { useState, useMemo, useEffect } from 'react';
import { Check, X, ArrowRight, RefreshCw, Trophy, FileText, TrendingUp } from 'lucide-react';
import { Button } from '../../ui/button';
// import { motion, AnimatePresence } from 'motion/react';
import { PracticeItem } from './types';
import { DocumentViewerDialog } from '../DocumentViewerDialog';
import { toast } from 'sonner';
import { useMemoryEngine } from '../../../context/MemoryEngineContext';

interface QuizModeProps {
  items: PracticeItem[];
  sourceId?: string;
  onComplete: (score: number, total: number) => void;
  onExit: () => void;
  onItemComplete?: (itemId: string, grade: "BAD" | "MEDIUM" | "GOOD") => void;
  documents?: any[];
}

export function QuizMode({ items, sourceId, onComplete, onExit, onItemComplete, documents = [] }: QuizModeProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [viewingDocument, setViewingDocument] = useState<any>(null);
  const [initialPage, setInitialPage] = useState(1);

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

  const handleViewSource = (pageNum: number = 1) => {
    const doc = documents.find(d => d.id === sourceId);
    if (doc) {
        setInitialPage(pageNum);
        setViewingDocument(doc);
    } else if (documents.length > 0) {
        setInitialPage(pageNum);
        setViewingDocument(documents[0]);
    } else {
        toast.error("Source document not available");
    }
  };

  // Prepare questions with shuffled options
  const questions = useMemo(() => {
    return items.map((item) => {
      const options = [item.answer, ...(item.distractors || [])];
      // Simple shuffle
      const shuffledOptions = options
        .map(value => ({ value, sort: Math.random() }))
        .sort((a, b) => a.sort - b.sort)
        .map(({ value }) => value);
      
      return {
        id: item.id, // Use real ID
        text: item.question,
        options: shuffledOptions,
        correctAnswer: shuffledOptions.indexOf(item.answer),
        explanation: item.explanation || "No explanation provided."
      };
    });
  }, [items]);

  const currentQuestion = questions[currentQuestionIndex];

  const handleOptionSelect = (index: number) => {
    if (isAnswered) return;
    setSelectedOption(index);
    setIsAnswered(true);
    
    const isCorrect = index === currentQuestion.correctAnswer;
    if (isCorrect) {
      setScore(score + 1);
    }
    
    if (onItemComplete && currentQuestion.id) {
        onItemComplete(currentQuestion.id, isCorrect ? "GOOD" : "BAD");
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      setShowResult(true);
      onComplete(score, questions.length);
    }
  };

  if (!currentQuestion) {
      return (
          <div className="flex flex-col items-center justify-center h-full text-white/60">
              <p>No quiz items available.</p>
              <Button onClick={onExit} variant="outline" className="mt-4">Back</Button>
          </div>
      )
  }

  if (showResult) {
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
        <div className="w-24 h-24 rounded-full bg-yellow-500/20 flex items-center justify-center mb-4">
          <Trophy className="w-12 h-12 text-yellow-500" />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">Quiz Complete!</h2>
          <p className="text-white/60">You scored {score} out of {questions.length}</p>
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

        <div className="w-full bg-white/5 rounded-full h-4 overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-yellow-500 to-orange-500 transition-all duration-1000"
            style={{ width: `${(score / questions.length) * 100}%` }}
          />
        </div>

        <div className="flex gap-4 mt-8">
          <Button variant="outline" onClick={onExit} className="border-white/10 text-white hover:bg-white/10">
            Return to Chapter
          </Button>
          <Button onClick={() => {
            setCurrentQuestionIndex(0);
            setScore(0);
            setShowResult(false);
            setSelectedOption(null);
            setIsAnswered(false);
          }} className="bg-purple-600 hover:bg-purple-700 text-white">
            <RefreshCw className="mr-2 h-4 w-4" /> Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto h-full flex flex-col justify-center">
      {/* Progress Bar */}
      <div className="mb-8 flex items-center justify-between text-sm text-white/60">
        <span>Question {currentQuestionIndex + 1} of {questions.length}</span>
        <span>Score: {score}</span>
      </div>
      <div className="w-full bg-white/5 h-1 rounded-full mb-8 overflow-hidden">
        <div 
          className="h-full bg-purple-500 transition-all duration-300"
          style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
        />
      </div>

      <div
          key={currentQuestion.id}
          className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-300"
        >
          <h2 className="text-2xl font-medium text-white leading-relaxed">
            {currentQuestion.text}
          </h2>

          <div className="grid gap-4">
            {currentQuestion.options.map((option, index) => {
              let stateStyles = "bg-white/5 border-white/10 hover:bg-white/10";
              
              if (isAnswered) {
                if (index === currentQuestion.correctAnswer) {
                  stateStyles = "bg-green-500/20 border-green-500 text-green-200";
                } else if (index === selectedOption) {
                  stateStyles = "bg-red-500/20 border-red-500 text-red-200";
                } else {
                  stateStyles = "opacity-50 bg-white/5 border-transparent";
                }
              } else if (selectedOption === index) {
                stateStyles = "bg-purple-500/20 border-purple-500";
              }

              return (
                <button
                  key={index}
                  onClick={() => handleOptionSelect(index)}
                  disabled={isAnswered}
                  className={`w-full p-4 rounded-xl border text-left transition-all duration-200 flex items-center justify-between group ${stateStyles}`}
                >
                  <span className="text-lg">{option}</span>
                  {isAnswered && index === currentQuestion.correctAnswer && (
                    <Check className="text-green-500" />
                  )}
                  {isAnswered && index === selectedOption && index !== currentQuestion.correctAnswer && (
                    <X className="text-red-500" />
                  )}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div 
              className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-200 animate-in fade-in slide-in-from-bottom-2 duration-300"
            >
              <div className="flex justify-between items-start mb-1">
                  <p className="font-medium">Explanation</p>
                  {documents.length > 0 && (
                      <button 
                          onClick={() => handleViewSource()}
                          className="text-xs flex items-center gap-1 hover:text-white transition-colors opacity-60 hover:opacity-100"
                      >
                          <FileText size={12} /> View Source
                      </button>
                  )}
              </div>
              <p className="text-sm opacity-90">
                {currentQuestion.explanation.split(/(\[P\d+\])/g).map((part, i) => {
                    const match = part.match(/^\[P(\d+)\]$/);
                    if (match) {
                        return (
                            <button 
                                key={i}
                                onClick={() => handleViewSource(parseInt(match[1]))}
                                className="text-blue-300 hover:text-blue-200 hover:underline font-bold mx-0.5 inline-block"
                            >
                                {part}
                            </button>
                        );
                    }
                    return part;
                })}
              </p>
            </div>
          )}

          <div className="flex justify-end pt-4">
            <Button 
              onClick={handleNext} 
              disabled={!isAnswered}
              className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-6 text-lg rounded-full disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {currentQuestionIndex < questions.length - 1 ? 'Next Question' : 'Finish Quiz'}
              <ArrowRight className="ml-2" />
            </Button>
          </div>
        </div>

      <DocumentViewerDialog
        isOpen={!!viewingDocument}
        onClose={() => setViewingDocument(null)}
        document={viewingDocument}
        initialPage={initialPage}
      />
    </div>
  );
}