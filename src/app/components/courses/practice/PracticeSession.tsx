import { useState, useMemo, useEffect } from 'react';
import { QuizMode } from './QuizMode';
import { FlashcardMode } from './FlashcardMode';
import { WrittenResponseMode } from './WrittenResponseMode';
import { OralPracticeMode } from './OralPracticeMode';
import { MindMapMode } from './MindMapMode';
import { FillInTheBlankMode } from './FillInTheBlankMode';
import { ArrowLeft, LoaderCircle, BookOpen, FileText, ChevronRight, TrendingUp, Image as ImageIcon, Eye, EyeOff } from 'lucide-react';
import { Button } from '../../ui/button';
import { PracticeModeType, PracticeItem } from './types';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { toast } from 'sonner';
import { useMemoryEngine, inferItemId } from '../../../context/MemoryEngineContext';
import { ReactNode } from 'react';
import { fetchLearningAssets } from '../../../utils/learning-assets';
import { LearningAsset } from '../../../types/learning-assets';
import { SmartImage } from '../../learning/SmartImage';

interface PracticeSessionProps {
  mode: PracticeModeType;
  chapterTitle?: string;
  items?: PracticeItem[];
  sourceId?: string;
  chapters?: any[]; // Pass chapters for content lookup
  documents?: any[];
  onExit: () => void;
}

export function PracticeSession({ mode, chapterTitle, items = [], sourceId, chapters = [], documents = [], onExit }: PracticeSessionProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { recordRecall, ensureItem, getRecommendedMethod, getMemorySnapshot } = useMemoryEngine();
  
  // Interleaved State
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [initialMastery, setInitialMastery] = useState<number>(0);

  // Assets State
  const [assets, setAssets] = useState<LearningAsset[]>([]);
  const [assetModes, setAssetModes] = useState<Record<string, 'question' | 'answer'>>({});

  useEffect(() => {
    fetchLearningAssets().then(setAssets).catch(console.error);
  }, []);

  const toggleAssetMode = (assetId: string) => {
    setAssetModes(prev => ({
        ...prev,
        [assetId]: prev[assetId] === 'answer' ? 'question' : 'answer'
    }));
  };

  // Enhance items with IDs if missing
  const sessionItems = useMemo(() => {
      return items.map(item => {
          if (item.id) return item;
          // Generate stable ID
          const id = inferItemId({
              sourceId: sourceId || `practice:${chapterTitle || 'untitled'}`,
              question: item.question,
              answer: item.answer
          });
          return { ...item, id, importance: item.importance ?? 1.0 };
      });
  }, [items, sourceId, chapterTitle]);

  // Ensure items exist in memory engine and snapshot initial mastery
  useEffect(() => {
      sessionItems.forEach(item => {
          if (item.id) {
              ensureItem(item.id, item.importance ?? 1.0);
          }
      });

      // Snapshot
      const snapshot = getMemorySnapshot();
      let total = 0;
      let count = 0;
      sessionItems.forEach(item => {
          if (item.id && snapshot.items[item.id]) {
              total += snapshot.items[item.id].mastery;
              count++;
          }
      });
      setInitialMastery(count > 0 ? total / count : 0);
  }, [sessionItems, ensureItem]);

  const advanceIndex = () => {
      if (currentIndex < sessionItems.length - 1) {
          setCurrentIndex(prev => prev + 1);
      } else {
          // End of queue
          handleComplete(100, sessionItems.length);
          setSessionComplete(true);
      }
  };

  const handleItemComplete = (itemId: string, grade: "BAD" | "MEDIUM" | "GOOD") => {
      const item = sessionItems.find(i => i.id === itemId);
      // Determine method used
      let method: any = 'FLASHCARDS';
      
      if (mode === 'interleaved') {
          // In interleaved, we use the method determined by the engine
          method = getRecommendedMethod(itemId);
      } else {
        if (mode === 'quiz') method = 'MCQ';
        if (mode === 'written') method = 'WRITE';
        if (mode === 'fill-blank') method = 'WRITE';
        if (mode === 'oral') method = 'ORAL';
        if (mode === 'mindmap') method = 'MINDMAP';
        if (mode === 'course-view') method = 'COURSE_VIEW';
        if (mode === 'summary') method = 'SUMMARY';
      }

      // Map numerical grade
      let numericGrade = 0;
      if (grade === 'BAD') numericGrade = 1;
      if (grade === 'MEDIUM') numericGrade = 3;
      if (grade === 'GOOD') numericGrade = 5;

      recordRecall({
          itemId,
          grade: numericGrade,
          method,
      });

      // If in interleaved mode, we handle advancement differently based on method
      if (mode === 'interleaved') {
           // For passive modes (Course View, Summary), the "Complete" action is the "Next" action.
           // So we advance immediately.
           if (method === 'COURSE_VIEW' || method === 'SUMMARY') {
               advanceIndex();
           }
           // For active modes, we wait for onComplete to allow user to see feedback.
      } else if (mode === 'course-view' || mode === 'summary') {
           // Standalone passive modes
           advanceIndex();
      }
  };

  const handleComplete = async (score: number, total: number) => {
    setIsSubmitting(true);
    try {
        const res = await fetch(`${supabaseFunctionsUrl}/practice/complete`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${publicAnonKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                mode: mode === 'interleaved' ? 'mixed' : mode,
                score,
                total,
                chapterTitle
            })
        });

        if (!res.ok) throw new Error("Failed to save progress");

        const data = await res.json();
        
        if (data.leveledUp) {
            toast.success(`Level Up! You are now Level ${data.level}!`);
        } else {
            toast.success(`Session Complete! +${data.earnedXP} XP`);
        }
        
    } catch (error) {
        console.error("Failed to save progress:", error);
        toast.error("Failed to save progress, but great job!");
    } finally {
        setIsSubmitting(false);
        // For non-interleaved modes, they handle exit UI.
        // For interleaved, we might want to show a summary screen.
        if (mode === 'interleaved') {
             // Maybe auto-exit or show summary?
             // For now, let's call onExit after a delay or show a button
        }
    }
  };
  
  const renderInterleavedItem = () => {
      if (sessionComplete) {
          const snapshot = getMemorySnapshot();
          let finalTotal = 0;
          let finalCount = 0;
          sessionItems.forEach(item => {
              if (item.id && snapshot.items[item.id]) {
                  finalTotal += snapshot.items[item.id].mastery;
                  finalCount++;
              }
          });
          const finalMastery = finalCount > 0 ? finalTotal / finalCount : 0;
          const gain = finalMastery - initialMastery;

          return (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-6">
                  <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center text-green-400">
                      <BookOpen size={40} />
                  </div>
                  <div>
                      <h2 className="text-2xl font-bold text-white">Session Complete!</h2>
                      <p className="text-white/60">You've completed your practice queue.</p>
                  </div>

                  {/* Mastery Update */}
                  <div className="bg-purple-500/20 border border-purple-500/30 rounded-2xl p-6 w-full max-w-lg mx-auto">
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

                  <Button onClick={onExit} className="bg-white text-black hover:bg-white/90">
                      Return to Dashboard
                  </Button>
              </div>
          );
      }

      if (currentIndex >= sessionItems.length) return <div>No items</div>;

      const item = sessionItems[currentIndex];
      const method = getRecommendedMethod(item.id!);
      
      // Determine effective mode for this item
      // Mapping from backend method string to Component
      
      if (method === 'COURSE_VIEW') {
          return renderCourseView(item);
      }
      if (method === 'SUMMARY') {
          return renderSummaryView(item);
      }
      
      // Active Modes
      // Pass SINGLE item array
      const singleItemList = [item];
      const props = {
          items: singleItemList,
          onComplete: () => advanceIndex(), // Advance when sub-mode is complete
          onExit: onExit, // Pass original exit for "Return to Course" buttons
          onItemComplete: handleItemComplete,
          sourceId: sourceId
      };

      // Wrap active modes to hide their internal "Session Complete" screens if we want smooth transitions?
      // Most active modes show a result screen after the list is done.
      // Since list is length 1, it will show result screen immediately after 1 item.
      // We might need to modify active modes or use a "headless" version.
      // For now, let's use them as is, and user clicks "Continue" (which usually calls onExit, but we want next item).
      // Ah, strict Active Modes might call onExit which exits the whole session.
      // We need to override onExit to "Next Item" if interleaved?
      // Or pass a prop `autoAdvance`?
      
      // Quick fix: The Active Modes use `onComplete` to signal finished.
      // `handleComplete` is passed.
      // If I pass a no-op to `onComplete` and handle logic in `onItemComplete`, I can control flow.
      // BUT the UI will still show the "Results" screen of the sub-mode.
      // I probably need to update sub-modes to support "Single Item / Continuous" mode.
      // OR, simple mapping:
      
      if (method === 'MCQ') return <QuizMode key={item.id} {...props} documents={documents} />;
      if (method === 'FLASHCARDS') return <FlashcardMode key={item.id} {...props} documents={documents} />;
      if (method === 'WRITE') return <WrittenResponseMode key={item.id} {...props} documents={documents} />;
      if (method === 'ORAL') return <OralPracticeMode key={item.id} {...props} documents={documents} />;
      if (method === 'MINDMAP' || item.type === 'mindmap') return <MindMapMode key={item.id} {...props} documents={documents} />;
      if (method === 'FILL_BLANK' || item.type === 'fill_blank') return <FillInTheBlankMode key={item.id} {...props} documents={documents} />;
      
      return <FlashcardMode key={item.id} {...props} />; // Fallback
  };

  const renderCourseView = (item: PracticeItem) => {
      // Find chapter content
      const chapter = chapters.find(c => c.id === item.chapterId) || 
                      chapters.find(c => c.title === chapterTitle) ||
                      chapters[0]; // Fallback
      
      const relevantAssets = assets.filter(a => a.sourceType === 'pdf_extraction' || a.tags.includes(chapter?.title || ''));

      return (
          <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-500">
              <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400">
                      <BookOpen size={24} />
                  </div>
                  <div>
                      <h2 className="text-xl font-bold text-white">Course View</h2>
                      <p className="text-white/40 text-sm">Read the section to activate this knowledge.</p>
                  </div>
              </div>

              <div className="bg-[#1e1b4b] border border-white/10 rounded-2xl p-8 shadow-xl">
                  <h3 className="text-2xl font-bold text-white mb-6">{chapter?.title || "Chapter Content"}</h3>
                  <div className="prose prose-invert max-w-none">
                      <div className="text-white/80 leading-relaxed whitespace-pre-wrap">
                          {chapter?.content || "Content not available."}
                      </div>
                  </div>
              </div>

              {relevantAssets.length > 0 && (
                  <div className="space-y-4">
                      <div className="flex items-center gap-2 text-white/60">
                          <ImageIcon size={18} />
                          <h3 className="font-bold">Extracted Visuals</h3>
                      </div>
                      <div className="grid grid-cols-1 gap-6">
                          {relevantAssets.map(asset => (
                              <div key={asset.id} className="bg-[#13112b] rounded-xl border border-white/10 overflow-hidden">
                                  <div className="p-3 border-b border-white/5 flex justify-between items-center bg-[#1e1b4b]">
                                      <span className="text-sm font-medium text-white/80 truncate">{asset.fileName}</span>
                                      <Button 
                                          size="sm" 
                                          variant="ghost" 
                                          className="h-8 gap-2 text-white/60 hover:text-white"
                                          onClick={() => toggleAssetMode(asset.id)}
                                      >
                                          {assetModes[asset.id] === 'answer' ? <EyeOff size={14} /> : <Eye size={14} />}
                                          {assetModes[asset.id] === 'answer' ? 'Hide Labels' : 'Reveal Labels'}
                                      </Button>
                                  </div>
                                  <div className="aspect-video relative bg-black/20">
                                      <SmartImage 
                                          asset={asset} 
                                          mode={assetModes[asset.id] || 'question'} 
                                          className="w-full h-full"
                                      />
                                  </div>
                              </div>
                          ))}
                      </div>
                  </div>
              )}

              <div className="flex justify-end pt-4">
                  <Button 
                    onClick={() => handleItemComplete(item.id!, 'GOOD')}
                    className="bg-blue-600 hover:bg-blue-700 text-white gap-2 px-8"
                  >
                      Continue <ChevronRight size={16} />
                  </Button>
              </div>
          </div>
      );
  };

  const renderSummaryView = (item: PracticeItem) => {
      // Find summary or generate one?
      // Usually "Summary" method implies reading a summary of the concept.
      // For now, we show the explanation or a placeholder if no summary field.
      // Or find the "Summary" chapter?
      // The L-Stage Summary usually means "Read Summary of Chapter".
      
      const summaryChapter = chapters.find(c => c.title.toLowerCase().includes('summary')) || 
                             chapters.find(c => c.id === item.chapterId);

      const relevantAssets = assets.filter(a => a.sourceType === 'pdf_extraction' || a.tags.includes(summaryChapter?.title || ''));

      return (
          <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-500">
              <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 rounded-lg bg-purple-500/20 text-purple-400">
                      <FileText size={24} />
                  </div>
                  <div>
                      <h2 className="text-xl font-bold text-white">Summary</h2>
                      <p className="text-white/40 text-sm">Review the key points.</p>
                  </div>
              </div>

              <div className="bg-[#1e1b4b] border border-white/10 rounded-2xl p-8 shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                      <FileText size={100} />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-6">Key Takeaways</h3>
                  <div className="prose prose-invert max-w-none relative z-10">
                      <div className="text-white/80 leading-relaxed whitespace-pre-wrap">
                          {summaryChapter?.content || item.explanation || "Summary not available."}
                      </div>
                  </div>
              </div>

              {relevantAssets.length > 0 && (
                  <div className="space-y-4">
                      <div className="flex items-center gap-2 text-white/60">
                          <ImageIcon size={18} />
                          <h3 className="font-bold">Key Visuals</h3>
                      </div>
                      <div className="grid grid-cols-1 gap-6">
                          {relevantAssets.map(asset => (
                              <div key={asset.id} className="bg-[#13112b] rounded-xl border border-white/10 overflow-hidden">
                                  <div className="p-3 border-b border-white/5 flex justify-between items-center bg-[#1e1b4b]">
                                      <span className="text-sm font-medium text-white/80 truncate">{asset.fileName}</span>
                                      <Button 
                                          size="sm" 
                                          variant="ghost" 
                                          className="h-8 gap-2 text-white/60 hover:text-white"
                                          onClick={() => toggleAssetMode(asset.id)}
                                      >
                                          {assetModes[asset.id] === 'answer' ? <EyeOff size={14} /> : <Eye size={14} />}
                                          {assetModes[asset.id] === 'answer' ? 'Hide Labels' : 'Reveal Labels'}
                                      </Button>
                                  </div>
                                  <div className="aspect-video relative bg-black/20">
                                      <SmartImage 
                                          asset={asset} 
                                          mode={assetModes[asset.id] || 'question'} 
                                          className="w-full h-full"
                                      />
                                  </div>
                              </div>
                          ))}
                      </div>
                  </div>
              )}

              <div className="flex justify-end pt-4">
                  <Button 
                    onClick={() => handleItemComplete(item.id!, 'GOOD')}
                    className="bg-purple-600 hover:bg-purple-700 text-white gap-2 px-8"
                  >
                      Continue <ChevronRight size={16} />
                  </Button>
              </div>
          </div>
      );
  };

  const renderMode = () => {
    if (mode === 'interleaved') {
        return renderInterleavedItem();
    }
    
    // Explicit single modes (legacy or direct access)
    switch (mode) {
      case 'quiz':
        return <QuizMode items={sessionItems} sourceId={sourceId} onComplete={handleComplete} onExit={onExit} onItemComplete={handleItemComplete} documents={documents} />;
      case 'flashcards':
        return <FlashcardMode items={sessionItems} onComplete={handleComplete} onExit={onExit} onItemComplete={handleItemComplete} documents={documents} />;
      case 'written':
        return <WrittenResponseMode items={sessionItems} sourceId={sourceId} onComplete={handleComplete} onExit={onExit} onItemComplete={handleItemComplete} documents={documents} />;
      case 'oral':
        return <OralPracticeMode items={sessionItems} sourceId={sourceId} onComplete={handleComplete} onExit={onExit} onItemComplete={handleItemComplete} documents={documents} />;
      case 'fill-blank':
        return <FillInTheBlankMode items={sessionItems} sourceId={sourceId} onComplete={handleComplete} onExit={onExit} onItemComplete={handleItemComplete} documents={documents} />;
      case 'mindmap':
        return <MindMapMode items={sessionItems} sourceId={sourceId} onComplete={handleComplete} onExit={onExit} onItemComplete={handleItemComplete} documents={documents} />;
      case 'course-view': // Fallback if called directly
         return sessionItems.length > 0 ? renderCourseView(sessionItems[0]) : <div>No Items</div>;
      case 'summary':
         return sessionItems.length > 0 ? renderSummaryView(sessionItems[0]) : <div>No Items</div>;
      default:
        return <div>Unknown Mode</div>;
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#1e1b4b]">
      {/* Simple Header for Practice Session */}
      <div className="flex items-center p-6 border-b border-white/5">
        <Button variant="ghost" onClick={onExit} className="mr-4 text-white/60 hover:text-white hover:bg-white/10">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <div>
          <h1 className="text-xl font-bold text-white capitalize">
              {mode === 'interleaved' ? 'Practice Session' : 
               mode === 'written' ? 'Written Response' : 
               mode === 'oral' ? 'Oral Practice' : 
               mode.replace('-', ' ')}
          </h1>
          {chapterTitle && <p className="text-sm text-white/40">Practice for: {chapterTitle}</p>}
          {mode === 'interleaved' && !sessionComplete && (
              <p className="text-xs text-white/30 mt-1">Item {currentIndex + 1} of {sessionItems.length}</p>
          )}
        </div>
        {isSubmitting && (
            <div className="ml-auto flex items-center text-white/60 text-sm">
                <LoaderCircle className="animate-spin mr-2 h-4 w-4" /> Saving progress...
            </div>
        )}
      </div>

      <div className="flex-1 p-8 overflow-y-auto">
        {renderMode()}
      </div>
    </div>
  );
}