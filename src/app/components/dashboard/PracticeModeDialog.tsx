import { X, Shuffle, BookOpen, Play, Target, Zap } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogClose } from '../ui/dialog';
import { useUserPreferences } from '../../context/UserPreferencesContext';
import { Button } from '../ui/button';
import { differenceInDays } from 'date-fns';
import type { Subject } from '../courses/SubjectsList';
import type { StudyPeriod } from '../courses/StudyPeriods';
import { asset_5a63555940a94a8ff622bffe0ba8d27443d8ea2a as exampleImage } from '@/assets/images';

interface PracticeModeDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  selectedMode?: 'adaptive' | 'quiz' | 'flashcards' | 'written' | 'oral' | 'mindmap';
  onSelectMode?: (mode: 'adaptive' | 'quiz' | 'flashcards' | 'written' | 'oral' | 'mindmap') => void;
  periods?: StudyPeriod[];
  subjects?: Subject[];
  courses?: any[];
  onStart?: () => void;
  onExamPracticeStart?: () => void;
}

export function PracticeModeDialog({ 
  isOpen, 
  onOpenChange, 
  selectedMode = 'adaptive', 
  onSelectMode,
  periods = [],
  subjects = [],
  courses = [],
  onStart,
  onExamPracticeStart
}: PracticeModeDialogProps) {
  
  const { preferences, updatePreferences } = useUserPreferences();

  const handleStart = () => {
    if (onStart) {
      onStart();
    }
    onOpenChange(false);
  };

  const getNearestExam = () => {
      const now = new Date();
      now.setHours(0,0,0,0);
      
      let nearest: { date: Date, type: string, daysLeft: number } | null = null;
      let minDiff = Infinity;

      // Check Periods
      periods.forEach(period => {
          if (period?.endDate && new Date(period.endDate) >= now) {
              const date = new Date(period.endDate);
              const diff = differenceInDays(date, now);
              if (diff < minDiff) {
                  minDiff = diff;
                  nearest = { date, type: period.examType || 'Major exam', daysLeft: diff };
              }
          }
      });

      // Check Subjects
      subjects.forEach(s => {
          if (s.examDate) {
              const date = new Date(s.examDate);
              if (date >= now) {
                   const diff = differenceInDays(date, now);
                   if (diff < minDiff) {
                       minDiff = diff;
                       nearest = { date, type: 'Subject Exam', daysLeft: diff };
                   }
              }
          }
      });
      
      return nearest;
  };

  const exam = getNearestExam();
  let showPromo = false;
  
  if (exam) {
      let K = 30; // Default / Major exam
      if (exam.type === 'Quiz') K = 7;
      else if (exam.type === 'Midterm') K = 14;
      else if (exam.type === 'Competition') K = 60;
      
      if (exam.daysLeft <= K) {
          showPromo = true;
      }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[800px] max-h-[90vh] overflow-y-auto bg-[#1e1b4b] border-white/10 text-white p-0 gap-0 shadow-2xl [&>button]:hidden">
        <div className="flex items-center justify-between p-8 pb-4 border-b border-white/5 bg-[#1e1b4b]">
            <div>
                <DialogTitle className="text-3xl font-bold tracking-tight text-white mb-2">Configure Practice</DialogTitle>
                <DialogDescription className="text-white/60 text-lg">
                    Customize your session settings. 
                </DialogDescription>
            </div>
            <DialogClose className="rounded-full p-2 hover:bg-white/10 transition-colors">
                <X className="w-5 h-5 text-white/60" />
            </DialogClose>
        </div>

        <div className="p-8 bg-[#1e1b4b] space-y-8">

            {showPromo && exam && (
                <div 
                    onClick={() => {
                        if (onExamPracticeStart) {
                            onExamPracticeStart();
                            onOpenChange(false);
                        }
                    }}
                    className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-500/20 to-orange-600/20 border border-orange-500/30 p-1 flex items-center justify-between group cursor-pointer hover:border-orange-500/50 transition-all"
                >
                    {/* Background Image Overlay */}
                     <div className="absolute inset-0 opacity-10 pointer-events-none">
                         <img src={exampleImage} alt="Exam" className="w-full h-full object-cover grayscale" />
                     </div>
                    
                    <div className="relative z-10 flex items-center justify-between w-full p-5">
                        <div className="flex items-center gap-5">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white shadow-lg shadow-orange-500/30 group-hover:scale-105 transition-transform">
                                <Target size={28} />
                            </div>
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-orange-400 font-bold uppercase tracking-wider text-xs bg-orange-500/10 px-2 py-0.5 rounded">Recommended</span>
                                    <span className="text-white/40 text-xs font-mono">{exam.daysLeft === 0 ? 'Today' : `${exam.daysLeft}d left`}</span>
                                </div>
                                <h3 className="text-xl font-bold text-white leading-tight">Exam Pressure Rising!</h3>
                                <p className="text-white/60 text-sm mt-1 max-w-md">
                                    Your {exam.type} is approaching. Switch to Exam Practice mode?
                                </p>
                            </div>
                        </div>
                        <Button className="h-12 px-6 bg-orange-500 hover:bg-orange-600 text-white border-0 shadow-lg shadow-orange-500/20 rounded-xl font-bold text-base transition-all hover:scale-105">
                            <Zap size={20} className="mr-2 fill-white" /> Practice Now
                        </Button>
                    </div>
                </div>
            )}
            
            {/* 1. Practice Strategy */}
            <div className="space-y-4">
                <h3 className="text-sm font-bold text-white/40 uppercase tracking-widest">Practice Strategy</h3>
                
                <div className="grid grid-cols-2 gap-4">
                    <button
                        onClick={() => updatePreferences({ practiceStrategy: 'interleaved' })}
                        className={`
                            relative flex flex-col p-5 rounded-2xl border-2 text-left transition-all
                            ${preferences.practiceStrategy === 'interleaved'
                                ? 'bg-[#6d28d9]/20 border-[#6d28d9] shadow-[0_0_20px_rgba(109,40,217,0.2)]'
                                : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10'}
                        `}
                    >
                        <div className="flex items-center justify-between mb-3">
                            <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-300">
                                <Shuffle size={20} />
                            </div>
                            {preferences.practiceStrategy === 'interleaved' && (
                                <div className="bg-indigo-500 text-white text-[10px] font-bold px-2 py-1 rounded-full">ACTIVE</div>
                            )}
                        </div>
                        <h4 className="font-bold text-lg mb-1">Interleaved</h4>
                        <p className="text-sm text-white/50 leading-relaxed">Mixes different subjects and topics for better long-term retention.</p>
                    </button>

                    <button
                        onClick={() => updatePreferences({ practiceStrategy: 'subject_based' })}
                        className={`
                            relative flex flex-col p-5 rounded-2xl border-2 text-left transition-all
                            ${preferences.practiceStrategy === 'subject_based'
                                ? 'bg-[#6d28d9]/20 border-[#6d28d9] shadow-[0_0_20px_rgba(109,40,217,0.2)]'
                                : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10'}
                        `}
                    >
                        <div className="flex items-center justify-between mb-3">
                            <div className="p-2 rounded-lg bg-pink-500/20 text-pink-300">
                                <BookOpen size={20} />
                            </div>
                            {preferences.practiceStrategy === 'subject_based' && (
                                <div className="bg-pink-500 text-white text-[10px] font-bold px-2 py-1 rounded-full">ACTIVE</div>
                            )}
                        </div>
                        <h4 className="font-bold text-lg mb-1">Subject-based</h4>
                        <p className="text-sm text-white/50 leading-relaxed">Focus intensely on a single subject or specific topic block.</p>
                    </button>
                </div>
            </div>

            <Button 
                onClick={handleStart} 
                className="w-full h-14 text-lg font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-90 shadow-lg shadow-purple-500/20 rounded-2xl text-white"
            >
                <Play className="w-5 h-5 mr-2 fill-current" />
                Start Session
            </Button>

        </div>
      </DialogContent>
    </Dialog>
  );
}