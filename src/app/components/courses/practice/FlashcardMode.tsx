import { useState, useEffect, useMemo } from 'react';
import { RotateCw, Undo2, Trophy, RefreshCw, CircleCheck, Volume2, FileText, TrendingUp } from 'lucide-react';
import { Button } from '../../ui/button';
// import { motion } from 'motion/react';
import { PracticeItem } from './types';
import { DocumentViewerDialog } from '../DocumentViewerDialog';
import { toast } from 'sonner';
import { useMemoryEngine } from '../../../context/MemoryEngineContext';

interface FlashcardModeProps {
  items: PracticeItem[];
  sourceId?: string;
  onComplete: (score: number, total: number) => void;
  onExit: () => void;
  onItemComplete?: (itemId: string, grade: "BAD" | "MEDIUM" | "GOOD") => void;
  documents?: any[];
}

export function FlashcardMode({ items, sourceId, onComplete, onExit, onItemComplete, documents = [] }: FlashcardModeProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [direction, setDirection] = useState(0);
  const [hardCount, setHardCount] = useState(0);
  const [mediumCount, setMediumCount] = useState(0);
  const [easyCount, setEasyCount] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [viewingDocument, setViewingDocument] = useState<any>(null);
  const [initialPage, setInitialPage] = useState(1);
  const [speakingText, setSpeakingText] = useState<string | null>(null);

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
  }, []); // Run once on mount

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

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

  const handleSpeak = (text: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if ('speechSynthesis' in window) {
      if (window.speechSynthesis.speaking && speakingText === text) {
        window.speechSynthesis.cancel();
        setSpeakingText(null);
      } else {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.onend = () => setSpeakingText(null);
        utterance.onerror = () => setSpeakingText(null);
        setSpeakingText(text);
        window.speechSynthesis.speak(utterance);
      }
    }
  };

  const handleRate = (rating: 'hard' | 'medium' | 'easy') => {
    if (rating === 'hard') setHardCount(c => c + 1);
    else if (rating === 'medium') setMediumCount(c => c + 1);
    else setEasyCount(c => c + 1);
    
    // Call onItemComplete
    if (onItemComplete && currentCard?.id) {
        let grade: "BAD" | "MEDIUM" | "GOOD" = "GOOD";
        if (rating === 'hard') grade = "BAD";
        else if (rating === 'medium') grade = "MEDIUM";
        else grade = "GOOD";
        onItemComplete(currentCard.id, grade);
    }

    setDirection(1);
    setIsFlipped(false);
    
    if (currentIndex < items.length - 1) {
      setTimeout(() => {
        setCurrentIndex(c => c + 1);
        setDirection(0);
      }, 300);
    } else {
      setTimeout(() => {
        setIsComplete(true);
        onComplete(items.length, items.length);
      }, 300);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setHardCount(0);
    setMediumCount(0);
    setEasyCount(0);
    setIsComplete(false);
    setDirection(0);
    setIsFlipped(false);
  };

  const currentCard = items[currentIndex];

  if (!currentCard && !isComplete) {
      return (
          <div className="flex flex-col items-center justify-center h-full text-white/60">
              <p>No flashcards available.</p>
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
          <p className="text-white/60">You've reviewed all {items.length} cards.</p>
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
           <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 flex flex-col items-center">
             <span className="text-3xl font-bold text-red-400 mb-1">{hardCount}</span>
             <span className="text-xs uppercase tracking-widest text-red-500/60 font-bold">Hard</span>
           </div>
           <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-2xl p-6 flex flex-col items-center">
             <span className="text-3xl font-bold text-yellow-400 mb-1">{mediumCount}</span>
             <span className="text-xs uppercase tracking-widest text-yellow-500/60 font-bold">Medium</span>
           </div>
           <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-6 flex flex-col items-center">
             <span className="text-3xl font-bold text-green-400 mb-1">{easyCount}</span>
             <span className="text-xs uppercase tracking-widest text-green-500/60 font-bold">Easy</span>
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
    <div className="flex flex-col items-center justify-center h-full max-w-4xl mx-auto">
      <div className="w-full flex justify-between items-center mb-8 px-4">
        <div className="flex items-center gap-6 text-white/60 text-sm font-medium">
            <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500" />
                <span className="text-red-400">{hardCount} Hard</span>
            </div>
            <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-yellow-500" />
                <span className="text-yellow-400">{mediumCount} Medium</span>
            </div>
            <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <span className="text-green-400">{easyCount} Easy</span>
            </div>
        </div>
        <div className="text-white/60">
          {currentIndex + 1} / {items.length}
        </div>
      </div>

      <div className="relative w-full max-w-2xl aspect-[3/2] group cursor-pointer" onClick={handleFlip} style={{ perspective: "1000px" }}>
        <div
          className="w-full h-full relative shadow-2xl rounded-3xl transition-transform duration-500 ease-in-out"
          style={{ transformStyle: "preserve-3d", transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
        >
          {/* Front */}
          <div 
            className="absolute inset-0 bg-gradient-to-br from-[#2e1065] to-[#4c1d95] rounded-3xl border border-white/10 flex flex-col items-center justify-center p-12 text-center shadow-[0_0_50px_-12px_rgba(124,58,237,0.5)]"
            style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
          >
            <span className="absolute top-8 left-8 text-xs font-bold tracking-widest text-white/40 uppercase">
                {currentCard.type || "Concept"}
            </span>
            <button 
                onClick={(e) => handleSpeak(currentCard.question, e)}
                className="absolute top-8 right-8 text-white/40 hover:text-white transition-colors p-2 rounded-full hover:bg-white/10"
                aria-label="Listen to question"
            >
                <Volume2 size={20} />
            </button>
            <h3 className="text-3xl font-bold text-white leading-tight">
              {currentCard.question}
            </h3>
            <div className="absolute bottom-8 text-white/40 text-sm flex items-center gap-2">
                <RotateCw size={14} /> Click to flip
            </div>
          </div>

          {/* Back */}
          <div 
            className="absolute inset-0 bg-gradient-to-br from-[#1e1b4b] to-[#312e81] rounded-3xl border border-white/10 flex flex-col items-center justify-center p-12 text-center shadow-[0_0_50px_-12px_rgba(79,70,229,0.5)]"
            style={{ 
                transform: "rotateY(180deg)", 
                backfaceVisibility: "hidden", 
                WebkitBackfaceVisibility: "hidden" 
            }}
          >
            <span className="absolute top-8 left-8 text-xs font-bold tracking-widest text-white/40 uppercase">Answer</span>
            <div className="absolute top-8 right-8 flex gap-2">
                 {documents.length > 0 && (
                      <button 
                          onClick={(e) => { e.stopPropagation(); handleViewSource(); }}
                          className="text-white/40 hover:text-white transition-colors p-2 rounded-full hover:bg-white/10"
                          title="View Source"
                      >
                          <FileText size={20} />
                      </button>
                 )}
                <button 
                    onClick={(e) => handleSpeak(currentCard.answer, e)}
                    className="text-white/40 hover:text-white transition-colors p-2 rounded-full hover:bg-white/10"
                    aria-label="Listen to answer"
                >
                    <Volume2 size={20} />
                </button>
            </div>
            <p className="text-xl text-white/90 leading-relaxed font-medium">
              {currentCard.answer}
            </p>
            {currentCard.explanation && (
                <p className="text-sm text-white/50 mt-4 italic">
                    "{currentCard.explanation.split(/(\[P\d+\])/g).map((part, i) => {
                        const match = part.match(/^\[P(\d+)\]$/);
                        if (match) {
                            return (
                                <button 
                                    key={i}
                                    onClick={(e) => { e.stopPropagation(); handleViewSource(parseInt(match[1])); }}
                                    className="text-blue-300 hover:text-blue-200 hover:underline font-bold mx-0.5 inline-block not-italic"
                                >
                                    {part}
                                </button>
                            );
                        }
                        return part;
                    })}"
                </p>
            )}
          </div>
        </div>
      </div>

      <DocumentViewerDialog
        isOpen={!!viewingDocument}
        onClose={() => setViewingDocument(null)}
        document={viewingDocument}
        initialPage={initialPage}
      />

      <div className="flex items-center justify-center gap-4 mt-12 w-full max-w-xl">
        <Button 
            variant="outline" 
            className="flex-1 h-14 rounded-xl border-red-500/20 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 hover:border-red-500/50 transition-all font-semibold text-lg"
            onClick={(e) => { e.stopPropagation(); handleRate('hard'); }}
        >
            Hard
        </Button>

        <Button 
            variant="outline" 
            className="flex-1 h-14 rounded-xl border-yellow-500/20 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 hover:text-yellow-300 hover:border-yellow-500/50 transition-all font-semibold text-lg"
            onClick={(e) => { e.stopPropagation(); handleRate('medium'); }}
        >
            Medium
        </Button>

        <Button 
            variant="outline" 
            className="flex-1 h-14 rounded-xl border-green-500/20 bg-green-500/10 hover:bg-green-500/20 text-green-400 hover:text-green-300 hover:border-green-500/50 transition-all font-semibold text-lg"
            onClick={(e) => { e.stopPropagation(); handleRate('easy'); }}
        >
            Easy
        </Button>
      </div>

      <div className="mt-8">
        <Button variant="ghost" onClick={onExit} className="text-white/40 hover:text-white text-sm">
            <Undo2 className="mr-2 h-4 w-4" /> End Session
        </Button>
      </div>
    </div>
  );
}