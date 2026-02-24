import { useState, useEffect } from 'react';
import { Check, X, Minus, Network, ArrowRight } from 'lucide-react';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
// import { motion } from 'motion/react';
import { PracticeItem } from './types';
import { useMistakes } from '../../../context/MistakeContext';
import { useMemoryEngine } from '../../../context/MemoryEngineContext';

interface MindMapModeProps {
  items: PracticeItem[];
  sourceId?: string;
  onComplete: (score: number, total: number) => void;
  onExit: () => void;
  onItemComplete?: (itemId: string, grade: "BAD" | "MEDIUM" | "GOOD") => void;
  documents?: any[];
}

export function MindMapMode({ items, sourceId, onComplete, onExit, onItemComplete, documents = [] }: MindMapModeProps) {
  const { addMistake } = useMistakes();
  const { evaluateAnswer } = useMemoryEngine();
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [showAnswer, setShowAnswer] = useState(false);
  const [evaluation, setEvaluation] = useState<{ grade: "BAD" | "MEDIUM" | "GOOD", coverage: number, matchedPoints: number, totalPoints: number, criticalMissing: boolean } | null>(null);
  
  // Stats
  const [results, setResults] = useState<{good: number, medium: number, bad: number}>({ good: 0, medium: 0, bad: 0 });
  const [isComplete, setIsComplete] = useState(false);

  const currentItem = items[currentIndex];

  useEffect(() => {
    setUserAnswer("");
    setShowAnswer(false);
    setEvaluation(null);
  }, [currentIndex]);

  const handleCheckAnswer = () => {
      if (!currentItem) return;
      setShowAnswer(true);
      
      const result = evaluateAnswer(userAnswer, { 
          answer: currentItem.answer, 
      });
      setEvaluation(result);
  };

  const submit = (grade: "BAD" | "MEDIUM" | "GOOD") => {
    if (!currentItem) return;

    // Record Stats
    if (grade === 'GOOD') setResults(r => ({ ...r, good: r.good + 1 }));
    else if (grade === 'MEDIUM') setResults(r => ({ ...r, medium: r.medium + 1 }));
    else setResults(r => ({ ...r, bad: r.bad + 1 }));

    // Record Mistake
    if (grade === 'BAD') {
        addMistake({
            question: currentItem.question,
            answer: currentItem.answer,
            userAnswer: userAnswer,
            source: 'Practice',
            subject: 'Mind Map',
            grade
        });
    }

    if (onItemComplete && currentItem.id) {
        onItemComplete(currentItem.id, grade);
    } else {
        handleNext();
    }
  };

  const handleNext = () => {
    if (currentIndex < items.length - 1) {
      setCurrentIndex(c => c + 1);
    } else {
      setIsComplete(true);
      const finalScore = results.good * 1 + results.medium * 0.5;
      onComplete(finalScore, items.length);
    }
  };

  if (!currentItem && !isComplete) return <div>No items</div>;

  if (isComplete) return (
      <div className="flex flex-col items-center justify-center h-full text-center">
          <h2 className="text-2xl font-bold text-white mb-4">Mind Map Practice Complete!</h2>
          <Button onClick={onExit}>Return to Course</Button>
      </div>
  );

  return (
    <div className="max-w-4xl mx-auto h-full flex flex-col justify-center">
      <div className="mb-8 flex items-center justify-between text-sm text-white/60">
         <div className="flex items-center gap-2">
            <Network className="w-4 h-4 text-blue-400" />
            <span>Node {currentIndex + 1} of {items.length}</span>
         </div>
         <Button variant="ghost" size="sm" onClick={onExit} className="hover:text-white hover:bg-white/10">Exit</Button>
      </div>

      <div className="space-y-6">
          <div className="text-sm text-white/60 mb-4 text-center">Complete the missing node in the map below:</div>

          {/* Visual Mind Map Tree */}
          <div className="flex flex-col items-center justify-center p-12 bg-[#1e1b4b] border border-white/10 rounded-2xl relative overflow-hidden shadow-2xl">
               
               {/* Background Grid/Lines Effect */}
               <div className="absolute inset-0 opacity-10" 
                    style={{ backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)', backgroundSize: '20px 20px' }} 
               />

               {/* Subject Node (Grandparent) */}
               {currentItem.type && (
                   <div className="z-10 px-4 py-2 bg-blue-900/40 border border-blue-500/30 rounded-lg text-blue-200 font-bold text-xs uppercase tracking-wider shadow-lg mb-8 relative animate-in fade-in slide-in-from-top-4 duration-500">
                       {currentItem.type || "Concept"}
                       <div className="absolute left-1/2 top-full w-px h-8 bg-gradient-to-b from-blue-500/50 to-purple-500/50 -translate-x-1/2"></div>
                   </div>
               )}

               {/* Question Node (Parent) */}
               <div className="z-10 px-6 py-4 bg-[#2e1065] border border-purple-500/30 rounded-xl text-purple-100 font-medium text-lg shadow-xl mb-12 max-w-lg text-center relative animate-in fade-in zoom-in duration-500 delay-100">
                   {currentItem.question}
                    {/* Connector Line */}
                   <div className="absolute left-1/2 top-full w-px h-12 bg-gradient-to-b from-purple-500/50 to-white/20 -translate-x-1/2"></div>
                   <div className="absolute left-1/2 top-full mt-12 w-3 h-3 rounded-full bg-white/20 -translate-x-1/2 -translate-y-1/2"></div>
               </div>

               {/* Target Node (Blank or Answer) */}
               <div className={`
                    z-10 px-8 py-6 rounded-2xl border-2 transition-all min-w-[300px] text-center relative
                    ${!showAnswer 
                        ? 'border-dashed border-white/30 bg-white/5 hover:bg-white/10 hover:border-white/50' 
                        : 'border-solid border-green-500/50 bg-green-900/20'
                    }
                    animate-in fade-in slide-in-from-bottom-4 duration-500 delay-200
               `}>
                   {!showAnswer ? (
                       <div className="flex flex-col gap-4">
                           <span className="text-white/40 text-xs uppercase font-bold tracking-widest flex items-center justify-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                                MISSING NODE
                           </span>
                           <Input 
                                placeholder="Type the missing concept..." 
                                className="bg-transparent border-none text-center text-white text-xl placeholder:text-white/20 focus-visible:ring-0 h-auto p-0 font-medium"
                                value={userAnswer}
                                onChange={e => setUserAnswer(e.target.value)}
                                onKeyDown={e => {
                                    if(e.key === 'Enter') handleCheckAnswer();
                                }}
                                autoFocus
                           />
                       </div>
                   ) : (
                       <div className="space-y-2">
                           <div className="text-xl font-bold text-green-400 animate-in fade-in zoom-in">
                               {currentItem.answer}
                           </div>
                           {currentItem.explanation && (
                               <p className="text-sm text-green-200/60 italic">{currentItem.explanation}</p>
                           )}
                       </div>
                   )}
               </div>
          </div>

          {!showAnswer ? (
               <div className="flex justify-center mt-8">
                   <Button onClick={handleCheckAnswer} className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-6 rounded-full text-lg shadow-lg shadow-blue-900/20 w-full max-w-sm">
                       Check Answer
                   </Button>
               </div>
          ) : (
              <div 
                   className="space-y-4 max-w-2xl mx-auto mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500"
              >
                   {/* Evaluation Panel */}
                   {evaluation && (
                          <div className="bg-black/20 rounded-xl p-4 border border-white/10 flex items-center justify-between">
                              <div className="flex flex-col">
                                  <span className="text-xs text-white/40 uppercase font-bold tracking-wider mb-1">Your Input</span>
                                  <span className="text-white/80">"{userAnswer}"</span>
                              </div>
                              <div className={`text-sm font-bold px-3 py-1 rounded-full ${evaluation.grade === 'GOOD' ? 'bg-green-500/20 text-green-400' : evaluation.grade === 'MEDIUM' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-red-500/20 text-red-400'}`}>
                                  {Math.round(evaluation.coverage * 100)}% Match
                              </div>
                          </div>
                   )}

                   <div className="grid grid-cols-3 gap-3">
                      <Button 
                        variant={evaluation?.grade === 'BAD' ? 'destructive' : 'secondary'} 
                        className={`h-14 text-lg ${evaluation?.grade === 'BAD' ? "ring-2 ring-white/50" : ""}`}
                        onClick={() => submit('BAD')}
                      >
                        <X className="mr-2 h-5 w-5"/> Wrong
                      </Button>
                      <Button 
                        variant={evaluation?.grade === 'MEDIUM' ? 'default' : 'secondary'} 
                        className={`h-14 text-lg ${evaluation?.grade === 'MEDIUM' ? "bg-yellow-600 hover:bg-yellow-500 ring-2 ring-white/50 text-white" : ""}`}
                        onClick={() => submit('MEDIUM')}
                      >
                        <Minus className="mr-2 h-5 w-5"/> Close
                      </Button>
                      <Button 
                        variant={evaluation?.grade === 'GOOD' ? 'default' : 'secondary'}
                        className={`h-14 text-lg ${evaluation?.grade === 'GOOD' ? "bg-green-600 hover:bg-green-500 ring-2 ring-white/50 text-white" : ""}`} 
                        onClick={() => submit('GOOD')}
                      >
                        <Check className="mr-2 h-5 w-5"/> Correct
                      </Button>
                  </div>
              </div>
          )}
      </div>
    </div>
  );
}