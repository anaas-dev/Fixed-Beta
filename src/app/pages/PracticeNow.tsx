import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, X, Minus, BookOpen, Mic, FileText, ListChecks, Network } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { useTheme } from "../context/ThemeContext";
import { useSidebar } from "../context/SidebarContext";
import { Header } from "../components/dashboard/Header";
import { SupportModal } from "../components/dashboard/SupportModal";
import { SupportPopup } from "../components/dashboard/SupportPopup";
import { useCourseSettings } from "../context/CourseSettingsContext";
import { useFlashcards } from "../context/FlashcardContext";
import { useUserPreferences } from "../context/UserPreferencesContext";
import { useMemoryEngine, inferItemId } from "../context/MemoryEngineContext";
import { usePracticeBank } from "../context/PracticeBankContext";
import { useMistakes } from "../context/MistakeContext";
import { useTimeTracking } from "../context/TimeTrackingContext";
import type { PracticeItem } from "../components/courses/practice/types";
import type { StudyPeriod, Subject } from "../components/courses/types";

import { CapacityConfig } from "../utils/capacity-engine";

type Grade = "BAD" | "MEDIUM" | "GOOD";

export default function PracticeNow({
  onBack,
  courses = [],
  subjects = [],
  periods = [],
  mode = 'adaptive',
  capacityConfig,
  onAddClick,
  onClockClick,
  onProfileClick,
  onFocusSessionClick,
  onWellbeingClick
}: {
  onBack: () => void;
  courses?: any[];
  subjects?: Subject[];
  periods?: StudyPeriod[];
  mode?: 'adaptive' | 'quiz' | 'flashcards' | 'written' | 'oral' | 'mindmap';
  capacityConfig?: CapacityConfig | null;
  onAddClick?: () => void;
  onClockClick?: () => void;
  onProfileClick?: () => void;
  onFocusSessionClick?: () => void;
  onWellbeingClick?: () => void;
}) {
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const { preferences } = useUserPreferences();

  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);

  const { decks } = useFlashcards();
  const { ensureItem, buildPracticeNow, recordRecall, getRecommendedMethod, evaluateAnswer } = useMemoryEngine();
  const { getAllItems } = usePracticeBank();
  const { getCourseSettings } = useCourseSettings();
  const { addMistake } = useMistakes();
  const { startTracking, stopTracking } = useTimeTracking();

  // Start tracking Active learning on mount
  useEffect(() => {
      startTracking('ACTIVE');
      return () => stopTracking();
  }, []);

  // State for Open Answer grading
  const [evaluation, setEvaluation] = useState<{ grade: Grade, coverage: number, matchedPoints: number, totalPoints: number, criticalMissing: boolean } | null>(null);
  
  // State for Exam Date Prompt
  const [showExamPrompt, setShowExamPrompt] = useState(false);

  const bankItems = useMemo(() => getAllItems(), [getAllItems]);

  // Convert all flashcards into PracticeItems (global pool)
  // Also build mapping from itemId -> courseId
  const { pool, itemCourseMap, courseSettingsMap } = useMemo(() => {
    const items: PracticeItem[] = [];
    const mapping: Record<string, string> = {};
    const settingsMap: Record<string, any> = {};

    // 1) Course/chapter items from bank
    for (const { meta, item } of bankItems) {
      const stableId =
        item.id ??
        inferItemId({
          sourceId: meta.sourceId ?? `${meta.courseId}:${meta.chapterId}`,
          question: item.question,
          answer: item.answer,
        });

      items.push({
        ...item,
        id: stableId,
        importance: item.importance ?? 1.0,
        subject: meta.subject ?? meta.courseTitle ?? "Course Practice",
      } as any);

      // Map to courseId
      mapping[stableId] = String(meta.courseId);
    }

    // 2) Flashcards
    for (const deck of decks) {
      for (const card of deck.cards) {
        const id = `flashcard:${deck.id}:${card.id}`;
        items.push({
          id,
          question: card.front,
          answer: card.back,
          options: undefined,
          importance: 1.0,
          subject: deck.subjectName || "Flashcards",
        } as any);
      }
    }

    // Preload settings for all encountered courses
    const uniqueCourseIds = Array.from(new Set(Object.values(mapping)));
    for (const cId of uniqueCourseIds) {
        let s = getCourseSettings(cId);

        // Fallback: Use Study Period settings if no exams defined
        if ((!s.exams || s.exams.length === 0) && courses.length > 0) {
             const courseObj = courses.find(c => String(c.id) === cId);
             if (courseObj) {
                 // Link course -> subject -> period
                 const subjectObj = subjects.find(sub => sub.name === courseObj.category);
                 
                 // 1. Subject Exam Date (Direct)
                 if (subjectObj && subjectObj.examDate) {
                     const dateISO = subjectObj.examDate instanceof Date 
                        ? subjectObj.examDate.toISOString() 
                        : new Date(subjectObj.examDate).toISOString();
                        
                     // Use fallback type 'Major exam' if not specified, or allow subject to have type? 
                     // Assuming 'Major exam' for subject level dates.
                     s = { ...s, exams: [{ dateISO, type: 'Major exam' }] };
                 }
                 // 2. Period End Dates (Inherited)
                 else if (subjectObj && subjectObj.periodIds) {
                     const relevantPeriods = periods.filter(p => subjectObj.periodIds.includes(p.id));
                     const syntheticExams = relevantPeriods
                        .filter(p => p.endDate && p.examType)
                        .map(p => ({
                            dateISO: p.endDate instanceof Date ? p.endDate.toISOString() : new Date(p.endDate).toISOString(),
                            type: p.examType as any
                        }));
                     
                     if (syntheticExams.length > 0) {
                         s = { ...s, exams: syntheticExams };
                     }
                 }
             }
        }

        settingsMap[cId] = {
          exams: s.exams,
          dailyNewCap: s.dailyNewCap ?? 10
        };
    }

    return { pool: items, itemCourseMap: mapping, courseSettingsMap: settingsMap };
  }, [decks, bankItems, getCourseSettings, courses, subjects, periods]);

  // Ensure everything exists in memory store
  useEffect(() => {
    if (pool.length === 0) return;
    // Batch updates if possible or ensure stable IDs
    pool.forEach(it => {
        if (it.id) ensureItem(it.id, it.importance ?? 1.0);
    });
  }, [pool, ensureItem]);

  // Build Practice Now list: Phase 1 due/overdue, else reinforcement/new learning (V1.1 behavior)
  const practiceList = useMemo(() => {
    // Pass V1.1 opts
    let ids = buildPracticeNow(pool, { itemCourseMap, courseSettingsMap });

    // --- STEP 4: INTELLIGENT REORDERING ---
    if (capacityConfig) {
        // We only reorder if we have a capacity config. 
        // Otherwise we fall back to standard strategies.
        
        ids.sort((a, b) => {
             const itemA = pool.find(p => p.id === a);
             const itemB = pool.find(p => p.id === b);
             if (!itemA || !itemB) return 0;

             // Helper scores
             const isNewA = (itemA as any).novelty_flag === 'NEW';
             const isNewB = (itemB as any).novelty_flag === 'NEW';
             const isHardA = (itemA as any).difficulty_level === 'HARD';
             const isHardB = (itemB as any).difficulty_level === 'HARD';
             const stabilityA = (itemA as any).stability_score || 0;
             const stabilityB = (itemB as any).stability_score || 0;

             if (capacityConfig.mode === 'HIGH') {
                 // 1) NEW items first
                 if (isNewA !== isNewB) return isNewA ? -1 : 1;
                 // 2) HARD items next
                 if (isHardA !== isHardB) return isHardA ? -1 : 1;
                 // 3) LOW stability first (less stable = harder)
                 return stabilityA - stabilityB;
             } 
             
             if (capacityConfig.mode === 'MEDIUM') {
                 // Balanced - Interleaved? 
                 // For now, let's prioritize MEDIUM difficulty if available, else standard mix
                 const isMedA = (itemA as any).difficulty_level === 'MEDIUM';
                 const isMedB = (itemB as any).difficulty_level === 'MEDIUM';
                 if (isMedA !== isMedB) return isMedA ? -1 : 1;
                 return 0; // Default order
             }

             if (capacityConfig.mode === 'LOW') {
                 // 1) HIGH Stability (Familiar) first
                 if (Math.abs(stabilityA - stabilityB) > 0.2) return stabilityB - stabilityA;
                 // 2) EASY/MEDIUM over HARD
                 if (isHardA !== isHardB) return isHardA ? 1 : -1;
                 // 3) Known over New
                 if (isNewA !== isNewB) return isNewA ? 1 : -1;
             }
             
             return 0;
        });
    }
    // --------------------------------------

    // Apply Strategy (Subject-based: Group items by subject)
    if (preferences.practiceStrategy === 'subject_based') {
        ids.sort((a, b) => {
            const itemA = pool.find(p => p.id === a);
            const itemB = pool.find(p => p.id === b);
            const subjectA = itemA?.subject || "";
            const subjectB = itemB?.subject || "";
            return subjectA.localeCompare(subjectB);
        });
    }

    return ids;
  }, [pool, buildPracticeNow, itemCourseMap, courseSettingsMap, preferences.practiceStrategy, capacityConfig]);

  const [idx, setIdx] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [userAnswer, setUserAnswer] = useState("");

  const currentId = practiceList[idx];
  const currentItem = useMemo(
    () => pool.find((x) => x.id === currentId) || null,
    [pool, currentId]
  );
  
  const currentMethod = useMemo(() => {
      if (!currentId) return 'FLASHCARDS';
      
      let method = 'FLASHCARDS';

      if (mode === 'quiz') method = 'MCQ';
      else if (mode === 'flashcards') method = 'FLASHCARDS';
      else if (mode === 'written') method = 'WRITE';
      else if (mode === 'oral') method = 'ORAL';
      else if (mode === 'mindmap') method = 'MINDMAP';
      else method = getRecommendedMethod(currentId);

      // --- STEP 6: INTELLIGENT FORMAT MODULATION ---
      if (capacityConfig) {
          const cfg = capacityConfig.interactionConfig;
          
          if (cfg.formats === 'ACTIVE') {
              // Upgrade Passive to Active if possible
              if (method === 'FLASHCARDS' || method === 'MCQ') method = 'WRITE';
          } 
          else if (cfg.formats === 'PASSIVE') {
              // Downgrade Active to Passive
              if (method === 'ORAL' || method === 'WRITE' || method === 'MINDMAP') method = 'FLASHCARDS';
          }
      }
      // ---------------------------------------------

      // Environment Override (Still applies as hard constraint)
      if (preferences.practiceEnvironment === 'Library' && method === 'ORAL') {
          return 'WRITE';
      }

      return method;
  }, [currentId, getRecommendedMethod, mode, preferences.practiceEnvironment, capacityConfig]);

  const isDone = practiceList.length === 0 || !currentItem;

  useEffect(() => {
      // Reset state on new item
      setShowAnswer(false);
      setUserAnswer("");
      setEvaluation(null);
  }, [currentId]);

  // Check for Exam Dates (Slide 18 UX Prompt)
  useEffect(() => {
    setShowExamPrompt(false); // Reset
    if (currentItem && courseSettingsMap[itemCourseMap[currentItem.id!]]) {
        const settings = courseSettingsMap[itemCourseMap[currentItem.id!]];
        const now = new Date();
        const exams = settings.exams || [];
        const futureExams = exams
           .map((e: any) => ({ ...e, date: new Date(e.dateISO) }))
           .filter((e: any) => e.date > now)
           .sort((a: any, b: any) => a.date.getTime() - b.date.getTime());

        if (futureExams.length > 0) {
            const nearest = futureExams[0];
            const daysUntil = Math.max(0, (nearest.date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            
            let K = 30;
            if (nearest.type === 'Quiz') K = 7;
            else if (nearest.type === 'Midterm') K = 14;
            else if (nearest.type === 'Major exam') K = 30;
            else if (nearest.type === 'Competition') K = 60;

            if (daysUntil <= K) {
                setShowExamPrompt(true);
            }
        }
    }
  }, [currentItem, courseSettingsMap, itemCourseMap]);

  const handleCheckAnswer = () => {
      if (!currentItem) return;
      setShowAnswer(true);
      
      // Run evaluation for Open Answer types
      if (currentMethod === 'WRITE' || currentMethod === 'AVATAR' || currentMethod === 'MINDMAP') {
          const result = evaluateAnswer(userAnswer, { 
              answer: currentItem.answer, 
          });
          setEvaluation(result);
      }
  };

  // --- STEP 5: COGNITIVE LOAD (HINTS) ---
  const showHints = capacityConfig?.interactionConfig?.hintsVisible ?? false;
  // -------------------------------------

  const submit = (grade: Grade) => {
    if (!currentItem) return;

    const isPassive = currentMethod === 'COURSE_VIEW' || currentMethod === 'SUMMARY';

    recordRecall({
      itemId: currentItem.id!,
      courseId: itemCourseMap[currentItem.id!],
      method: currentMethod,
      grade,
      importance: currentItem.importance ?? 1.0,
      isPassive
    });

    // Advance
    if (idx < practiceList.length - 1) setIdx((p) => p + 1);
    else setIdx(practiceList.length); // done

    // Add to Recent Mistakes if BAD
    if (grade === 'BAD') {
        let source: 'Practice' | 'Flashcard' | 'Exam' = 'Practice';
        if (currentMethod === 'FLASHCARDS') source = 'Flashcard';

        addMistake({
            question: currentItem.question,
            answer: currentItem.answer,
            userAnswer: currentMethod === 'WRITE' ? userAnswer : undefined,
            source,
            subject: currentItem.subject
        });
    }
  };

  // Render content based on method
  const renderContent = () => {
      if (!currentItem) return null;

      // Special handling for L-Sequence (CourseView, Summary) which are passive
      if (currentMethod === 'COURSE_VIEW' || currentMethod === 'SLIDE') {
          return (
              <div className="space-y-6">
                  <div className="flex items-center gap-2 text-purple-300 mb-2">
                      <BookOpen className="w-5 h-5" />
                      <span className="font-semibold tracking-wide text-xs uppercase">
                        {currentMethod === 'SLIDE' ? 'Slide Review' : 'First Learning: Step 1/3 (Course View)'}
                      </span>
                  </div>
                  <div className="text-2xl font-bold leading-snug">{currentItem.question}</div>
                  <div className="bg-white/5 rounded-xl p-6 border border-white/10 text-lg leading-relaxed">
                      {currentItem.answer}
                  </div>
                  <Button onClick={() => submit('GOOD')} className="w-full bg-purple-600 hover:bg-purple-500">
                      Done reading
                  </Button>
              </div>
          );
      }
      
      if (currentMethod === 'SUMMARY' || currentMethod === 'PODCAST') {
           return (
              <div className="space-y-6">
                  <div className="flex items-center gap-2 text-purple-300 mb-2">
                      <FileText className="w-5 h-5" />
                      <span className="font-semibold tracking-wide text-xs uppercase">
                        {currentMethod === 'PODCAST' ? 'Audio Summary' : 'First Learning: Step 2/3 (Summary)'}
                      </span>
                  </div>
                  <div className="text-xl font-bold leading-snug opacity-90">{currentItem.question}</div>
                  <div className="bg-white/5 rounded-xl p-4 border border-white/10 text-base leading-relaxed italic opacity-80">
                      {currentMethod === 'PODCAST' ? "Audio transcript: " : "Summary: "} {currentItem.answer}
                  </div>
                   <Button onClick={() => submit('GOOD')} className="w-full bg-purple-600 hover:bg-purple-500">
                      Next Step
                  </Button>
              </div>
          );
      }
      
      if (currentMethod === 'ORAL') {
           return (
              <div className="space-y-6">
                  <div className="flex items-center gap-2 text-purple-300 mb-2">
                      <Mic className="w-5 h-5" />
                      <span className="font-semibold tracking-wide text-xs uppercase">
                          {isDone ? "Oral Review" : "First Learning: Step 3/3 (Oral Check)"}
                      </span>
                  </div>
                  <div className="text-2xl font-bold leading-snug">{currentItem.question}</div>
                  
                   {/* Intelligent Hint Injection */}
                   {showHints && !showAnswer && (
                       <div className="mt-2 p-3 bg-white/5 border border-white/5 rounded-lg text-sm text-white/50 italic animate-in fade-in slide-in-from-top-1">
                           Hint: Think about keywords related to {currentItem.subject || 'this topic'}.
                       </div>
                   )}

                  <div className="text-white/50 text-sm italic">Speak the answer out loud...</div>
                  
                  {!showAnswer ? (
                       <Button onClick={() => setShowAnswer(true)} className="w-full py-8 text-lg" variant="outline">
                          Tap to reveal answer
                       </Button>
                  ) : (
                      <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                          <div className="bg-black/20 rounded-xl p-4 border border-white/10">
                              <div className="text-white/70 text-sm mb-2">Correct Answer</div>
                              <div className="text-lg">{currentItem.answer}</div>
                          </div>
                          
                          <div className="text-center text-sm text-white/60 mb-2">How well did you speak it?</div>
                          <div className="grid grid-cols-3 gap-3">
                              <Button variant="destructive" onClick={() => submit('BAD')}><X className="mr-2 h-4 w-4"/> Bad</Button>
                              <Button variant="secondary" onClick={() => submit('MEDIUM')}><Minus className="mr-2 h-4 w-4"/> Okay</Button>
                              <Button className="bg-green-600 hover:bg-green-500" onClick={() => submit('GOOD')}><Check className="mr-2 h-4 w-4"/> Perfect</Button>
                          </div>
                      </div>
                  )}
              </div>
          );
      }
      
      if (currentMethod === 'WRITE') {
           return (
              <div className="space-y-6">
                  <div className="flex items-center gap-2 text-purple-300 mb-2">
                      <FileText className="w-5 h-5" />
                      <span className="font-semibold tracking-wide text-xs uppercase">Write Answer</span>
                  </div>
                  <div className="text-2xl font-bold leading-snug">{currentItem.question}</div>

                   {/* Intelligent Hint Injection */}
                   {showHints && !showAnswer && currentItem.answer.length > 20 && (
                       <div className="mt-2 p-3 bg-white/5 border border-white/5 rounded-lg text-sm text-white/50 italic animate-in fade-in slide-in-from-top-1">
                           Hint: The answer starts with "{currentItem.answer.substring(0, 3)}..."
                       </div>
                   )}
                  
                  {!showAnswer ? (
                      <div className="space-y-3">
                           <Input 
                                placeholder="Type your answer here..." 
                                className="bg-white/10 border-white/20 text-white h-12"
                                value={userAnswer}
                                onChange={e => setUserAnswer(e.target.value)}
                                onKeyDown={e => {
                                    if(e.key === 'Enter') handleCheckAnswer();
                                }}
                           />
                           <Button onClick={handleCheckAnswer} className="w-full">
                               Check Answer
                           </Button>
                      </div>
                  ) : (
                      <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                          <div className="bg-black/20 rounded-xl p-4 border border-white/10">
                              <div className="text-white/70 text-sm mb-1">Your Answer</div>
                              <div className="text-lg mb-4 text-white/90">{userAnswer || "(No answer typed)"}</div>
                              <div className="h-px bg-white/10 w-full mb-4"></div>
                              <div className="text-white/70 text-sm mb-1">Correct Answer</div>
                              <div className="text-lg text-green-400">{currentItem.answer}</div>

                              {evaluation && (
                                  <div className="mt-4 pt-4 border-t border-white/10">
                                      <div className="flex items-center justify-between mb-2">
                                          <div className="text-sm text-white/60">AI Coverage Analysis</div>
                                          <div className={`text-sm font-bold ${evaluation.grade === 'GOOD' ? 'text-green-400' : evaluation.grade === 'MEDIUM' ? 'text-yellow-400' : 'text-red-400'}`}>
                                              {Math.round(evaluation.coverage * 100)}% Coverage ({evaluation.grade})
                                          </div>
                                      </div>
                                      <div className="text-xs text-white/40">
                                          Matched {evaluation.matchedPoints}/{evaluation.totalPoints} key points.
                                          {evaluation.criticalMissing && <span className="text-red-400 ml-2 font-bold">Critical point missing! (Capped at Medium)</span>}
                                      </div>
                                  </div>
                              )}
                          </div>
                          
                          <div className="grid grid-cols-3 gap-3">
                              <Button 
                                variant={evaluation?.grade === 'BAD' ? 'destructive' : 'secondary'} 
                                className={evaluation?.grade === 'BAD' ? "ring-2 ring-white/50" : ""}
                                onClick={() => submit('BAD')}
                              >
                                <X className="mr-2 h-4 w-4"/> Wrong
                              </Button>
                              <Button 
                                variant={evaluation?.grade === 'MEDIUM' ? 'default' : 'secondary'} 
                                className={evaluation?.grade === 'MEDIUM' ? "bg-yellow-600 hover:bg-yellow-500 ring-2 ring-white/50 text-white" : ""}
                                onClick={() => submit('MEDIUM')}
                              >
                                <Minus className="mr-2 h-4 w-4"/> Close
                              </Button>
                              <Button 
                                variant={evaluation?.grade === 'GOOD' ? 'default' : 'secondary'}
                                className={evaluation?.grade === 'GOOD' ? "bg-green-600 hover:bg-green-500 ring-2 ring-white/50 text-white" : ""} 
                                onClick={() => submit('GOOD')}
                              >
                                <Check className="mr-2 h-4 w-4"/> Correct
                              </Button>
                          </div>
                      </div>
                  )}
              </div>
          );
      }
      
      if (currentMethod === 'MCQ') {
           return (
              <div className="space-y-6">
                  <div className="flex items-center gap-2 text-purple-300 mb-2">
                      <ListChecks className="w-5 h-5" />
                      <span className="font-semibold tracking-wide text-xs uppercase">Multiple Choice</span>
                  </div>
                  <div className="text-2xl font-bold leading-snug">{currentItem.question}</div>
                  
                   {/* Intelligent Hint Injection */}
                   {showHints && !showAnswer && (
                       <div className="mt-2 p-3 bg-white/5 border border-white/5 rounded-lg text-sm text-white/50 italic animate-in fade-in slide-in-from-top-1">
                           Hint: One of the options is definitely wrong.
                       </div>
                   )}

                  {!showAnswer ? (
                       <div className="space-y-3">
                           {/* Simulation of options */}
                           <Button variant="outline" className="w-full justify-start h-auto py-3 text-left border-white/20 hover:bg-white/10 text-white/60" onClick={() => setShowAnswer(true)}>
                               A. (Simulated incorrect option)
                           </Button>
                           <Button variant="outline" className="w-full justify-start h-auto py-3 text-left border-white/20 hover:bg-white/10 text-white" onClick={() => setShowAnswer(true)}>
                               B. {currentItem.answer}
                           </Button>
                           <Button variant="outline" className="w-full justify-start h-auto py-3 text-left border-white/20 hover:bg-white/10 text-white/60" onClick={() => setShowAnswer(true)}>
                               C. (Simulated incorrect option)
                           </Button>
                       </div>
                  ) : (
                      <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                           <div className="bg-black/20 rounded-xl p-4 border border-white/10">
                              <div className="text-white/70 text-sm mb-2">Correct Answer</div>
                              <div className="text-lg text-green-400">{currentItem.answer}</div>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                              <Button variant="destructive" onClick={() => submit('BAD')}>I missed it</Button>
                              <Button className="bg-green-600 hover:bg-green-500" onClick={() => submit('GOOD')}>I got it right</Button>
                          </div>
                      </div>
                  )}
              </div>
          );
      }

      if (currentMethod === 'MINDMAP') {
           return (
              <div className="space-y-6">
                  <div className="flex items-center gap-2 text-purple-300 mb-2">
                      <Network className="w-5 h-5" />
                      <span className="font-semibold tracking-wide text-xs uppercase">Mind Map Completion</span>
                  </div>
                  
                  <div className="text-sm text-white/60 mb-4">Complete the missing node in the map below:</div>

                  {/* Visual Mind Map Tree */}
                  <div className="flex flex-col items-center justify-center p-8 bg-[#1e1b4b] border border-white/10 rounded-xl relative overflow-hidden">
                       {/* Subject Node */}
                       <div className="z-10 px-4 py-2 bg-purple-600 rounded-lg text-white font-bold text-sm shadow-lg mb-8 relative">
                           {currentItem.subject || "Topic"}
                           {/* Connector Line */}
                           <div className="absolute left-1/2 top-full w-px h-8 bg-white/20 -translate-x-1/2"></div>
                       </div>
                       
                       {/* Context/Question Node */}
                       <div className="z-10 px-6 py-3 bg-[#2e1065] border border-purple-500/30 rounded-lg text-purple-200 font-medium text-base shadow-lg mb-8 max-w-md text-center relative">
                           {currentItem.question}
                            {/* Connector Line */}
                           <div className="absolute left-1/2 top-full w-px h-8 bg-white/20 -translate-x-1/2"></div>
                       </div>

                       {/* Target Node (Blank or Answer) */}
                       <div className={`
                            z-10 px-6 py-4 rounded-xl border-2 transition-all min-w-[200px] text-center
                            ${!showAnswer ? 'border-dashed border-white/30 bg-white/5' : 'border-solid border-green-500/50 bg-green-900/20'}
                       `}>
                           {!showAnswer ? (
                               <div className="flex flex-col gap-2">
                                   <span className="text-white/40 text-xs uppercase font-bold tracking-widest">MISSING NODE</span>
                                   <Input 
                                        placeholder="Type content..." 
                                        className="bg-transparent border-none text-center text-white placeholder:text-white/20 focus-visible:ring-0 h-auto p-0"
                                        value={userAnswer}
                                        onChange={e => setUserAnswer(e.target.value)}
                                        onKeyDown={e => {
                                            if(e.key === 'Enter') handleCheckAnswer();
                                        }}
                                        autoFocus
                                   />
                               </div>
                           ) : (
                               <div className="text-lg font-bold text-green-400 animate-in fade-in zoom-in">
                                   {currentItem.answer}
                               </div>
                           )}
                       </div>
                  </div>

                  {!showAnswer ? (
                       <Button onClick={handleCheckAnswer} className="w-full">
                           Check Answer
                       </Button>
                  ) : (
                      <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                           {/* 1. YOUR INPUT Box */}
                           <div className="bg-[#1e1b4b] rounded-xl p-4 border border-white/10">
                               <div className="flex items-center justify-between mb-2">
                                    <div className="text-xs font-bold text-white/40 uppercase tracking-wider">Your Input</div>
                                    {evaluation && (
                                        <div className={`px-2 py-1 rounded text-xs font-bold ${
                                            evaluation.grade === 'GOOD' ? 'bg-green-500/20 text-green-400' : 
                                            evaluation.grade === 'MEDIUM' ? 'bg-yellow-500/20 text-yellow-400' : 
                                            'bg-red-500/20 text-red-400'
                                        }`}>
                                            {Math.round(evaluation.coverage * 100)}% Match
                                        </div>
                                    )}
                               </div>
                               <div className="text-lg text-white/90 font-medium">
                                   "{userAnswer}"
                               </div>
                           </div>

                           {/* 2. IDEAL ANSWER Box */}
                           <div className="bg-[#022c22] rounded-xl border border-green-500/20 overflow-hidden">
                               <div className="p-4 border-b border-green-500/10 flex justify-between items-center">
                                   <div className="flex items-center gap-2 text-green-400 font-bold">
                                       <div className="w-5 h-5 rounded-full bg-green-500/20 flex items-center justify-center">
                                           <Check size={12} strokeWidth={3} />
                                       </div>
                                       Ideal Answer
                                   </div>
                                   <button className="flex items-center gap-1 text-green-400/50 text-xs hover:text-green-400">
                                       <FileText size={12} /> View Source
                                   </button>
                               </div>
                               <div className="p-4 space-y-4">
                                   <div className="text-lg font-medium text-white/90">
                                       {currentItem.answer}
                                   </div>
                                   {/* Key Concepts Simulation */}
                                   <div>
                                       <div className="text-xs font-bold text-green-400/50 uppercase tracking-wider mb-2">Key Concepts</div>
                                       <div className="flex flex-wrap gap-2">
                                            {currentItem.answer.split(' ').slice(0, 3).map((word, i) => (
                                                <div key={i} className="px-3 py-1 rounded-full bg-green-500/10 text-green-400 text-xs font-bold border border-green-500/20">
                                                    {word.replace(/[^a-zA-Z]/g, '')}
                                                </div>
                                            ))}
                                       </div>
                                   </div>
                               </div>
                           </div>

                           {/* 3. GROWTH STUDENT FEEDBACK Box */}
                           <div className="bg-[#2e1065]/40 rounded-xl border border-purple-500/20 p-4">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="text-xs font-bold text-purple-300 uppercase tracking-wider">Growth Student Feedback</div>
                                    <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                         evaluation?.grade === 'BAD' ? 'bg-red-500/20 text-red-400' :
                                         evaluation?.grade === 'MEDIUM' ? 'bg-yellow-500/20 text-yellow-400' :
                                         'bg-green-500/20 text-green-400'
                                    }`}>
                                        {evaluation?.grade || "Pending"}
                                    </div>
                                </div>
                                <div className="text-sm text-white/80 leading-relaxed">
                                    {evaluation?.grade === 'BAD' ? (
                                        "Your answer is missing key concepts. Review the ideal answer above and try to incorporate the specific terminology used."
                                    ) : evaluation?.grade === 'MEDIUM' ? (
                                        "You are on the right track, but missed some specific details. Compare your input with the ideal answer to see what's missing."
                                    ) : (
                                        "Excellent work! Your answer covers the core concepts accurately."
                                    )}
                                </div>
                           </div>

                           <div className="grid grid-cols-3 gap-3">
                              <Button 
                                variant={evaluation?.grade === 'BAD' ? 'destructive' : 'secondary'} 
                                className={evaluation?.grade === 'BAD' ? "ring-2 ring-white/50" : ""}
                                onClick={() => submit('BAD')}
                              >
                                <X className="mr-2 h-4 w-4"/> Wrong
                              </Button>
                              <Button 
                                variant={evaluation?.grade === 'MEDIUM' ? 'default' : 'secondary'} 
                                className={evaluation?.grade === 'MEDIUM' ? "bg-yellow-600 hover:bg-yellow-500 ring-2 ring-white/50 text-white" : ""}
                                onClick={() => submit('MEDIUM')}
                              >
                                <Minus className="mr-2 h-4 w-4"/> Close
                              </Button>
                              <Button 
                                variant={evaluation?.grade === 'GOOD' ? 'default' : 'secondary'}
                                className={evaluation?.grade === 'GOOD' ? "bg-green-600 hover:bg-green-500 ring-2 ring-white/50 text-white" : ""} 
                                onClick={() => submit('GOOD')}
                              >
                                <Check className="mr-2 h-4 w-4"/> Correct
                              </Button>
                          </div>
                      </div>
                  )}
              </div>
          );
      }

      // Default: Flashcards
      return (
          <>
               <div className="flex items-center gap-2 text-purple-300 mb-2">
                  <BookOpen className="w-5 h-5" />
                  <span className="font-semibold tracking-wide text-xs uppercase">Flashcard Review</span>
              </div>
              
              <div className="text-white/80 text-sm mb-3">
                Source: {currentItem.subject || "Flashcards"}
              </div>

              <div className="text-2xl font-bold leading-snug">
                {currentItem.question}
              </div>

              <div className="mt-6">
                {!showAnswer ? (
                  <Button
                    onClick={() => setShowAnswer(true)}
                    className="w-full"
                  >
                    Show answer
                  </Button>
                ) : (
                  <div className="space-y-4">
                    <div className="bg-black/20 rounded-xl p-4 border border-white/10">
                      <div className="text-white/70 text-sm mb-2">
                        Answer
                      </div>
                      <div className="text-lg">{currentItem.answer}</div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <Button
                        variant="destructive"
                        onClick={() => submit("BAD")}
                        className="w-full"
                      >
                        <X className="w-4 h-4 mr-2" />
                        Bad
                      </Button>

                      <Button
                        variant="secondary"
                        onClick={() => submit("MEDIUM")}
                        className="w-full"
                      >
                        <Minus className="w-4 h-4 mr-2" />
                        Medium
                      </Button>

                      <Button
                        onClick={() => submit("GOOD")}
                        className="w-full"
                      >
                        <Check className="w-4 h-4 mr-2" />
                        Good
                      </Button>
                    </div>
                  </div>
                )}
              </div>
          </>
      );
  };

  return (
    <div
      className={`min-h-screen text-white font-sans transition-colors duration-500 ${
        isDarkTheme ? "bg-[#1e1b4b]" : "bg-[#5b21b6]"
      }`}
    >
      {/* Fixed Header with Toolbar */}
      <div className="sticky top-0 z-30 bg-gradient-to-b from-[#1e1b4b] to-transparent backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Back Button - Left Side */}
            <button
              onClick={onBack}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-all group"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-5 h-5 transition-transform group-hover:-translate-x-1" />
              <span className="font-medium">Back</span>
            </button>

            {/* Spacer to push toolbar to the right */}
            <div className="flex-1" />

            {/* Toolbar - Right Side */}
            <div className="flex items-center gap-4">
              <Header 
                  showGreeting={false} 
                  onAddClick={onAddClick}
                  onClockClick={onClockClick}
                  onProfileClick={onProfileClick}
                  onWellbeingClick={onWellbeingClick}
                  onFocusSessionClick={onFocusSessionClick}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex">
        <main
          className="flex-1 transition-all duration-300"
        >
          <div className="max-w-4xl mx-auto px-6 pb-6">
            {/* Progress Indicator */}
            <div className="flex items-center justify-center mb-6">
              <div className="text-white/80 text-sm font-medium bg-white/5 px-4 py-2 rounded-full border border-white/10">
                Practice Now (V1.1) — {Math.min(idx + 1, practiceList.length)} / {practiceList.length}
              </div>
            </div>

            {showExamPrompt && (
                <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 mb-6 flex items-center justify-between animate-in fade-in slide-in-from-top-2">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-yellow-500/20 rounded-lg">
                            <ListChecks className="w-5 h-5 text-yellow-400" />
                        </div>
                        <div>
                            <div className="text-sm font-bold text-yellow-100">Exam Approaching</div>
                            <div className="text-xs text-yellow-200/70">Please verify your exam date is precise.</div>
                        </div>
                    </div>
                    <Button size="sm" variant="outline" className="border-yellow-500/30 text-yellow-200 hover:bg-yellow-500/20">
                        Update Date
                    </Button>
                </div>
            )}

            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
              {practiceList.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-xl font-semibold mb-2">Nothing due</div>
                  <div className="text-white/70 mb-8">
                    You have no due/overdue reviews right now.
                  </div>
                  <Button onClick={onBack} variant="secondary" className="bg-white/10 hover:bg-white/20 border border-white/10 text-white min-w-[200px]">
                      Back to Dashboard
                  </Button>
                </div>
              ) : idx >= practiceList.length || isDone ? (
                <div className="text-center py-12">
                  <div className="text-xl font-semibold mb-2">Session done</div>
                  <div className="text-white/70 mb-8">
                    All selected items reviewed and updated in memory engine.
                  </div>
                  <Button onClick={onBack} variant="secondary" className="bg-white/10 hover:bg-white/20 border border-white/10 text-white min-w-[200px]">
                      Back to Dashboard
                  </Button>
                </div>
              ) : (
                renderContent()
              )}
            </div>
          </div>
        </main>
      </div>

      <SupportModal
        isOpen={isSupportModalOpen}
        onOpenChange={setIsSupportModalOpen}
      />
    </div>
  );
}