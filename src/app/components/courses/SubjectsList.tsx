import { useState, useEffect, useMemo } from 'react';
import { 
  Calculator, Monitor, Stethoscope, Atom, Brain, Globe, 
  Dna, FlaskConical, Palette, Music, Plus, BookOpen, Trash2, Pencil,
  TrendingUp, Feather, Landmark
} from 'lucide-react';
import clsx from 'clsx';
import type { StudyPeriod, Subject } from './types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { useLanguage } from '../../context/LanguageContext';

export const DEFAULT_SUBJECTS: Subject[] = [];

interface SubjectsListProps {
  periods?: StudyPeriod[];
  subjects: Subject[];
  setSubjects: (subjects: Subject[]) => void;
  courses?: any[]; // Added courses prop
  isAddOpen: boolean;
  onAddOpenChange: (open: boolean) => void;
  onCreatePeriodRequest: () => void;
  selectedPeriodId?: string;
  selectedSubject?: { name: string } | null;
  onSelectSubject?: (subject: any) => void;
  onSubjectCreated?: () => void;
  onEditSubjectRequest?: (subject: Subject) => void;
  onDeleteSubject?: (subjectName: string) => void;
  theme?: 'light' | 'dark';
}

export function SubjectsList({ 
  subjects,
  courses = [], // Default to empty array
  onAddOpenChange, 
  selectedPeriodId,
  selectedSubject,
  onSelectSubject,
  onEditSubjectRequest,
  onDeleteSubject,
  theme = 'dark'
}: SubjectsListProps) {
  const [isAllSubjectsOpen, setIsAllSubjectsOpen] = useState(false);
  const isDark = theme === 'dark';
  
  const textColor = isDark ? 'text-white' : 'text-slate-900';
  const subTextColor = isDark ? 'text-white/40' : 'text-slate-500';
  const cardBg = isDark ? 'bg-[#2e1065]/40 border-white/5 hover:bg-[#2e1065]/60' : 'bg-white border-slate-200 shadow-sm hover:bg-slate-50 hover:border-slate-300';
  const selectedCardBg = isDark ? 'bg-[#2e1065] border-purple-500 shadow-[0_0_20px_rgba(168,85,247,0.3)]' : 'bg-purple-50 border-purple-200 shadow-md ring-1 ring-purple-100';
  const buttonBg = isDark ? 'bg-[#2e1065] border-white/10 hover:bg-[#3b157a]' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm';
  const progressBg = isDark ? 'bg-white/10' : 'bg-slate-100';
  
  const { t } = useLanguage();
  
  // Helper to get course count for a subject
  const getCourseCount = (subjectName: string) => {
      return courses.filter(c => c.category?.toLowerCase() === subjectName.toLowerCase()).length;
  };

  // Helper to get average progress for a subject
  const getSubjectProgress = (subjectName: string) => {
      const subjectCourses = courses.filter(c => c.category?.toLowerCase() === subjectName.toLowerCase());
      if (subjectCourses.length === 0) return 0;
      const totalProgress = subjectCourses.reduce((sum, c) => sum + (c.progress || 0), 0);
      return Math.round(totalProgress / subjectCourses.length);
  };

  const handleDeleteSubject = (subjectName: string) => {
      if (onDeleteSubject) {
          onDeleteSubject(subjectName);
      } else {
          setSubjects(subjects.filter(s => s.name !== subjectName));
      }
  };

  // Filter subjects based on selected period
  const displaySubjects = useMemo(() => 
    selectedPeriodId 
      ? subjects.filter(s => s.periodIds?.includes(selectedPeriodId))
      : []
  , [subjects, selectedPeriodId]);

  // Auto-select first subject if none selected and subjects exist
  useEffect(() => {
    // If we have subjects but none selected, select the first one
    if (displaySubjects.length > 0 && !selectedSubject && onSelectSubject) {
      onSelectSubject(displaySubjects[0]);
    }
    
    // Validate current selection against displayed subjects
    if (selectedSubject && onSelectSubject) {
        const subjectInPeriod = displaySubjects.find(s => s.name === selectedSubject.name);
        
        if (!subjectInPeriod) {
            // Current selection is invalid for this period
            if (displaySubjects.length > 0) {
                // Switch to first available subject
                onSelectSubject(displaySubjects[0]);
            } else {
                // No subjects available, clear selection
                onSelectSubject(null);
            }
        }
    }
  }, [displaySubjects, selectedSubject, onSelectSubject]);

  return (
    <div className="mb-12">
      <div className="flex justify-between items-center mb-6">
        <h2 className={`text-xl font-bold ${textColor}`}>{t('Subjects')}</h2>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => onAddOpenChange(true)}
            className={`p-2 rounded-lg transition-colors border flex items-center justify-center ${isDark ? 'bg-[#2e1065] text-white hover:bg-[#3b157a] border-white/10' : 'bg-purple-600 text-white hover:bg-purple-700 border-transparent shadow-sm'}`}
            title="Add Subject"
          >
            <Plus size={20} />
          </button>
          <button 
            onClick={() => setIsAllSubjectsOpen(true)}
            className={`px-4 py-2 rounded-xl border text-sm font-bold transition-colors ${buttonBg}`}
          >
            All {t('Subjects')}
          </button>
        </div>
      </div>

      {/* Horizontal Scrollable List */}
      <div className="flex overflow-x-auto gap-4 pb-4 -mx-2 px-2 snap-x [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {displaySubjects.length === 0 ? (
            <div className={`${subTextColor} text-sm italic p-4`}>
                {selectedPeriodId ? `No ${t('Subjects').toLowerCase()} in this period.` : `Select a study period to view ${t('Subjects').toLowerCase()}.`}
            </div>
        ) : (
            displaySubjects.map((subject, idx) => {
              const isSelected = selectedSubject?.name === subject.name;
              return (
              <button 
                key={`${subject.name}-${idx}`}
                onClick={() => onSelectSubject && onSelectSubject(subject)}
                className={clsx(
                  "group relative border p-4 rounded-2xl text-left transition-all hover:-translate-y-1 min-w-[160px] flex-shrink-0 snap-start",
                  isSelected ? selectedCardBg : cardBg
                )}
              >
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${subject.color} flex items-center justify-center mb-3 shadow-lg opacity-80 group-hover:opacity-100 transition-opacity overflow-hidden relative`}>
                  {subject.image && (
                    <img 
                      src={subject.image} 
                      alt={subject.name} 
                      className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity mix-blend-overlay"
                    />
                  )}
                  {typeof subject.icon === 'string' ? (
                    <img src={subject.icon} alt={subject.name} className="w-5 h-5 relative z-10 drop-shadow-md invert" />
                  ) : (
                    <subject.icon size={20} className="text-white relative z-10 drop-shadow-md" />
                  )}
                </div>
                
                <h3 className={`font-bold text-sm mb-1 ${textColor}`}>{subject.name}</h3>
                <div className="flex justify-between items-center mb-2">
                    <p className={`${subTextColor} text-xs`}>{getCourseCount(subject.name)} {t('courses.title')}</p>
                    <p className={`${subTextColor} text-xs`}>{getSubjectProgress(subject.name)}%</p>
                </div>

                {/* Progress Bar */}
                <div className={`w-full h-1 rounded-full overflow-hidden ${progressBg}`}>
                    <div 
                        className="h-full bg-gradient-to-r from-purple-400 to-pink-500 rounded-full transition-all duration-1000 ease-out"
                        style={{ width: `${getSubjectProgress(subject.name)}%` }}
                    ></div>
                </div>

                {/* Hover Glow */}
                <div className={`absolute inset-0 bg-gradient-to-br ${subject.color} opacity-0 group-hover:opacity-10 rounded-2xl blur-xl -z-10 transition-opacity duration-300`}></div>
              </button>
            )})
        )}
      </div>

      {/* All Subjects Dialog */}
      <Dialog open={isAllSubjectsOpen} onOpenChange={setIsAllSubjectsOpen}>
        <DialogContent className={`sm:max-w-[800px] border-white/10 ${isDark ? 'bg-[#1e1b4b] text-white' : 'bg-white text-slate-900'}`}>
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">All {t('Subjects')}</DialogTitle>
            <DialogDescription className={subTextColor}>
              View and manage all your {t('Subjects').toLowerCase()} across different study periods.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar py-4">
             <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {subjects.map((subject, idx) => (
                  <div 
                    key={`${subject.name}-modal-${idx}`}
                    className={`group relative border p-4 rounded-2xl text-left transition-all hover:-translate-y-1 ${cardBg}`}
                  >
                    <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${subject.color} flex items-center justify-center mb-3 shadow-lg opacity-80 group-hover:opacity-100 transition-opacity overflow-hidden relative`}>
                      {subject.image && (
                        <img 
                          src={subject.image} 
                          alt={subject.name} 
                          className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity mix-blend-overlay"
                        />
                      )}
                      {typeof subject.icon === 'string' ? (
                         <img src={subject.icon} alt={subject.name} className="w-5 h-5 relative z-10 drop-shadow-md invert" />
                      ) : (
                         <subject.icon size={20} className="text-white relative z-10 drop-shadow-md" />
                      )}
                    </div>
                    
                    <h3 className={`font-bold text-sm mb-1 ${textColor}`}>{subject.name}</h3>
                    <div className="flex justify-between items-center mb-2">
                        <p className={`${subTextColor} text-xs`}>{getCourseCount(subject.name)} {t('courses.title')}</p>
                        <p className={`${subTextColor} text-xs`}>{getSubjectProgress(subject.name)}%</p>
                    </div>
                    {/* Progress Bar */}
                    <div className={`w-full h-1 rounded-full overflow-hidden ${progressBg}`}>
                        <div 
                            className="h-full bg-gradient-to-r from-purple-400 to-pink-500 rounded-full transition-all duration-1000 ease-out"
                            style={{ width: `${getSubjectProgress(subject.name)}%` }}
                        ></div>
                    </div>
                    <div className={`absolute inset-0 bg-gradient-to-br ${subject.color} opacity-0 group-hover:opacity-10 rounded-2xl blur-xl -z-10 transition-opacity duration-300`}></div>
                    
                    {/* Action Buttons */}
                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            className={`h-8 w-8 hover:bg-white/20 backdrop-blur-sm ${isDark ? 'text-white/60 hover:text-white bg-black/20' : 'text-slate-500 hover:text-slate-900 bg-white/50'}`}
                            onClick={(e) => {
                                e.stopPropagation();
                                if (onEditSubjectRequest) onEditSubjectRequest(subject);
                            }}
                        >
                            <Pencil size={14} />
                        </Button>
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            className={`h-8 w-8 hover:text-red-400 hover:bg-red-400/20 backdrop-blur-sm ${isDark ? 'text-white/60 bg-black/20' : 'text-slate-500 bg-white/50'}`}
                            onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSubject(subject.name);
                            }}
                        >
                            <Trash2 size={14} />
                        </Button>
                    </div>
                  </div>
                ))}
             </div>
          </div>
          <DialogFooter>
            <Button 
                onClick={() => setIsAllSubjectsOpen(false)}
                className={isDark ? "bg-white/10 hover:bg-white/20 text-white border-none" : "bg-slate-100 hover:bg-slate-200 text-slate-900 border-none"}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
