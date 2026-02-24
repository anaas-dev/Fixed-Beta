import { useState, useMemo } from 'react';
import { Clock, Calendar as CalendarIcon, Trash2, Plus, Pencil } from 'lucide-react';
import { format, isWithinInterval, compareAsc } from "date-fns";
import { cn } from "../ui/utils";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { type StudyPeriod, type Subject } from './types';

interface StudyPeriodsProps {
  periods: StudyPeriod[];
  setPeriods: (periods: StudyPeriod[]) => void;
  subjects?: Subject[];
  courses?: any[];
  isCreateOpen: boolean;
  onCreateOpenChange: (open: boolean) => void;
  onPeriodCreated?: () => void;
  selectedPeriodId?: string;
  onSelectPeriod?: (id: string) => void;
  onEditPeriod?: (period: StudyPeriod) => void;
  onDeletePeriod?: (periodId: string) => void;
  theme?: 'light' | 'dark';
}

export function StudyPeriods({ 
  periods, 
  setPeriods, 
  subjects = [],
  courses = [],
  isCreateOpen, 
  onCreateOpenChange, 
  selectedPeriodId,
  onSelectPeriod,
  onEditPeriod,
  onDeletePeriod,
  theme = 'dark'
}: StudyPeriodsProps) {
  const [isShowAllOpen, setIsShowAllOpen] = useState(false);
  const isDark = theme === 'dark';
  
  const textColor = isDark ? 'text-white' : 'text-slate-900';
  const subTextColor = isDark ? 'text-white/60' : 'text-slate-500';
  const cardBg = isDark ? 'bg-[#2e1065]/20 border-white/5' : 'bg-white border-slate-200 shadow-sm';
  const buttonBg = isDark ? 'border-white/10 text-white hover:bg-white/5' : 'border-slate-200 text-slate-600 hover:bg-slate-50';
  const activeLabelBg = isDark ? 'bg-purple-500/20 text-purple-200' : 'bg-purple-50 border-purple-100 text-purple-600';
  const progressBg = isDark ? 'text-purple-500/20' : 'text-slate-100';
  const emptyStateBg = isDark ? 'bg-white/5 border-white/10 text-white/40' : 'bg-slate-50 border-slate-200 text-slate-400';
  
  const handleDelete = (id: string) => {
    if (onDeletePeriod) {
        onDeletePeriod(id);
    } else {
        setPeriods(periods.filter(p => p.id !== id));
    }
  };

  const handleEdit = (period: StudyPeriod) => {
      if (onEditPeriod) {
          onEditPeriod(period);
      }
  };

  // Calculate mastery percentage for a period
  const getPeriodProgress = (periodId: string) => {
    // 1. Find all subjects linked to this period
    const periodSubjects = subjects.filter(s => s.periodIds?.includes(periodId));
    
    if (periodSubjects.length === 0) return 0;

    // 2. Find all courses for these subjects
    const subjectNames = periodSubjects.map(s => s.name);
    const relevantCourses = courses.filter(c => subjectNames.includes(c.category));

    if (relevantCourses.length === 0) return 0;

    // 3. Calculate average progress
    const totalProgress = relevantCourses.reduce((sum, course) => sum + (course.progress || 0), 0);
    return Math.round(totalProgress / relevantCourses.length);
  };

  // Logic to determine which period to display in the main card
  const displayPeriod = useMemo(() => {
    if (periods.length === 0) return null;
    
    // Explicit selection
    if (selectedPeriodId) {
        const found = periods.find(p => p.id === selectedPeriodId);
        if (found) return found;
    }

    if (periods.length === 1) return periods[0];

    const now = new Date();
    
    // Filter for ongoing periods
    const ongoingPeriods = periods.filter(period => 
      isWithinInterval(now, { start: period.startDate, end: period.endDate })
    );

    if (ongoingPeriods.length > 0) {
      // Sort ongoing periods by end date (finishing sooner comes first)
      return ongoingPeriods.sort((a, b) => compareAsc(a.endDate, b.endDate))[0];
    }

    // Fallback: If no ongoing periods, show the upcoming one (start date closest to now)
    const upcomingPeriods = periods.filter(period => period.startDate > now);
    if (upcomingPeriods.length > 0) {
        return upcomingPeriods.sort((a, b) => compareAsc(a.startDate, b.startDate))[0];
    }
    
    // Fallback: Show the most recently ended one
    return periods.sort((a, b) => compareAsc(b.endDate, a.endDate))[0];

  }, [periods, selectedPeriodId]);

  const displayPeriodProgress = displayPeriod ? getPeriodProgress(displayPeriod.id) : 0;
  const circumference = 364;
  const strokeDashoffset = circumference - (displayPeriodProgress / 100) * circumference;

  return (
    <div className="mb-12">
      <div className="flex justify-between items-center mb-6">
        <h2 className={`text-xl font-bold ${textColor}`}>Study Period</h2>
        <div className="flex gap-4">
          <button 
            onClick={() => onCreateOpenChange(true)}
            className="w-10 h-10 flex items-center justify-center bg-gradient-to-b from-[#d946ef] to-[#8b5cf6] rounded-xl text-white font-bold shadow-lg shadow-purple-500/20 hover:shadow-purple-500/40 transition-all hover:-translate-y-0.5"
            title="Add Period"
          >
            <Plus size={20} />
          </button>
          <button 
            onClick={() => setIsShowAllOpen(true)}
            className={`px-5 py-2 rounded-xl border text-sm font-bold transition-colors ${buttonBg}`}
          >
            All Periods
          </button>
        </div>
      </div>

      {/* Main Display Area */}
      <div className={`w-full rounded-3xl h-64 relative overflow-hidden group ${cardBg}`}>
         {/* Background decoration */}
         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-500/10 blur-[120px] rounded-full pointer-events-none"></div>

         {displayPeriod ? (
           <div className="relative z-10 w-full h-full px-10 py-8 flex flex-col justify-center">
             <div className="flex items-center justify-between">
                <div>
                    <div className={cn(
                        "inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full text-xs font-bold mb-5 transition-all",
                        activeLabelBg,
                        !isWithinInterval(new Date(), { start: displayPeriod.startDate, end: displayPeriod.endDate }) && "opacity-50 grayscale"
                    )}>
                        <div className="relative flex h-2.5 w-2.5">
                            {isWithinInterval(new Date(), { start: displayPeriod.startDate, end: displayPeriod.endDate }) && (
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                            )}
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-purple-400"></span>
                        </div>
                        {isWithinInterval(new Date(), { start: displayPeriod.startDate, end: displayPeriod.endDate }) ? "Active Period" : "Inactive Period"}
                    </div>
                    
                    <h3 className={`text-4xl font-bold mb-3 tracking-tight ${textColor}`}>{displayPeriod.name}</h3>
                    
                    <div className={`flex items-center gap-8 text-sm font-medium ${subTextColor}`}>
                        <div className="flex items-center gap-2.5">
                            <CalendarIcon size={18} className="text-purple-300" />
                            <span>Start: <span className={textColor}>{format(displayPeriod.startDate, "MMMM do, yyyy")}</span></span>
                        </div>
                        <div className="flex items-center gap-2.5">
                            <Clock size={18} className="text-pink-300" />
                            <span>Exam: <span className={textColor}>{format(displayPeriod.endDate, "MMMM do, yyyy")}</span></span>
                        </div>
                    </div>
                </div>
                
                {/* Visual Progress Circle */}
                <div className={`w-36 h-36 rounded-full flex items-center justify-center relative`}>
                    {/* Background Circle */}
                    <svg className="w-full h-full -rotate-90 absolute top-0 left-0 drop-shadow-2xl" viewBox="0 0 128 128">
                        <defs>
                            <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#d946ef" />
                                <stop offset="100%" stopColor="#8b5cf6" />
                            </linearGradient>
                        </defs>
                        {/* Track */}
                        <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="6" fill="transparent" className={progressBg} />
                        {/* Progress */}
                        <circle 
                            cx="64" 
                            cy="64" 
                            r="58" 
                            stroke="url(#progressGradient)" 
                            strokeWidth="6" 
                            fill="transparent" 
                            strokeDasharray={circumference} 
                            strokeDashoffset={strokeDashoffset} 
                            strokeLinecap="round" 
                            className="transition-all duration-1000 ease-out" 
                        />
                    </svg>
                    <div className="text-center relative z-10">
                        <span className={`text-3xl font-bold block mb-0.5 ${textColor} drop-shadow-lg`}>{displayPeriodProgress}%</span>
                        <span className={`text-[10px] font-bold uppercase tracking-widest ${subTextColor}`}>Complete</span>
                    </div>
                </div>
             </div>
           </div>
         ) : (
           <div className="w-full h-full flex flex-col items-center justify-center">
             <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 border ${emptyStateBg}`}>
                <Clock size={32} className="opacity-50" />
             </div>
             <p className={`${subTextColor} font-medium mb-6`}>No periods created yet</p>
             <button 
                onClick={() => onCreateOpenChange(true)}
                className="px-8 py-3 bg-[#2e1065] border border-white/10 rounded-xl text-white text-sm font-bold hover:bg-[#3b157a] transition-all hover:scale-105 active:scale-95 shadow-lg"
             >
                Create your first period
             </button>
           </div>
         )}
      </div>

      {/* Show All Periods Dialog */}
      <Dialog open={isShowAllOpen} onOpenChange={setIsShowAllOpen}>
        <DialogContent className="sm:max-w-[600px] bg-[#1e1b4b] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">All Study Periods</DialogTitle>
            <DialogDescription className="text-white/60">
              Manage all your created academic periods.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
             {periods.length === 0 ? (
                 <div className="text-center py-8 text-white/40">
                     No periods found.
                 </div>
             ) : (
                 <div className="space-y-3">
                     {periods.map((period) => (
                         <div 
                            key={period.id} 
                            onClick={() => {
                                if (onSelectPeriod) onSelectPeriod(period.id);
                                setIsShowAllOpen(false);
                            }}
                            className={cn(
                                "flex items-center justify-between p-4 rounded-xl border transition-all group cursor-pointer",
                                selectedPeriodId === period.id 
                                    ? "bg-[#2e1065] border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.2)]" 
                                    : "bg-white/5 border-white/5 hover:bg-white/10"
                            )}
                        >
                             <div>
                                 <h4 className="font-bold text-white mb-1 flex items-center">
                                     {period.name}
                                     {isWithinInterval(new Date(), { start: period.startDate, end: period.endDate }) && (
                                         <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-500/20 text-purple-300">
                                             Active
                                         </span>
                                     )}
                                 </h4>
                                 <div className="flex gap-4 text-xs text-white/50">
                                     <span>{format(period.startDate, "MMM d, yyyy")}</span>
                                     <span>-</span>
                                     <span>{format(period.endDate, "MMM d, yyyy")}</span>
                                     {period.examType && (
                                       <>
                                         <span className="ml-2 text-purple-400">•</span>
                                         <span className="text-purple-300 ml-1">{period.examType}</span>
                                       </>
                                     )}
                                 </div>
                             </div>
                             <div className="flex items-center gap-2">
                                 <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-8 w-8 text-white/40 hover:text-white hover:bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleEdit(period);
                                    }}
                                 >
                                     <Pencil size={16} />
                                 </Button>
                                 <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-8 w-8 text-white/40 hover:text-red-400 hover:bg-red-400/10 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleDelete(period.id);
                                    }}
                                 >
                                     <Trash2 size={16} />
                                 </Button>
                             </div>
                         </div>
                     ))}
                 </div>
             )}
          </div>
          <DialogFooter>
            <Button 
                onClick={() => setIsShowAllOpen(false)}
                className="bg-white/10 hover:bg-white/20 text-white border-none"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
