import { Target, Calendar as CalendarIcon } from 'lucide-react';
import type { Subject, StudyPeriod } from '../courses/types';
import { useMemo } from 'react';
import { cn } from "../ui/utils";
import { useLanguage } from '../../context/LanguageContext';

interface ExamCardProps {
    subjects?: Subject[];
    period?: StudyPeriod | null;
}

export function ExamCard({ subjects = [], period }: ExamCardProps) {
  const { t } = useLanguage();

  const exams = useMemo(() => {
      const list = [];
      const now = new Date();
      now.setHours(0,0,0,0);

      // Add Subject Exams
      subjects.forEach(s => {
          const date = s.examDate || period?.endDate;
          if (date) {
              list.push({
                  id: 'subject-' + s.name,
                  name: s.name,
                  type: t('Subject Exam'),
                  date: date,
                  isPeriod: false
              });
          }
      });

      // Filter and Sort
      return list
        .filter(e => new Date(e.date) >= now)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [subjects, period, t]);

  const getDaysLeft = (date: Date) => {
      const diff = new Date(date).getTime() - new Date().getTime();
      const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
      return days;
  };

  return (
    <div className="bg-[#2e1065]/40 border border-white/5 p-6 rounded-3xl h-full flex flex-col">
      <div className="flex items-center gap-3 mb-6 shrink-0">
        <Target className="text-white/60" size={20} />
        <h2 className="text-xl font-bold text-white">{t("Exam Dates")}</h2>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar -mr-2 pr-2 space-y-4">
        {exams.length > 0 ? (
            exams.map((exam, idx) => {
                const daysLeft = getDaysLeft(exam.date);
                const isUrgent = daysLeft <= 14; // Urgent if less than 2 weeks
                
                return (
                    <div key={exam.id} className={cn(
                        "p-5 rounded-[24px] border relative overflow-hidden group transition-all",
                        exam.isPeriod 
                            ? "bg-gradient-to-br from-[#1e1b4b] to-[#2e1065] border-purple-500/30 shadow-[0_0_15px_rgba(168,85,247,0.15)]" 
                            : "bg-[#1e1b4b]/60 border-white/5 hover:border-white/10"
                    )}>
                        {/* Decorative Glow for Period Exam */}
                        {exam.isPeriod && (
                            <div className="absolute top-0 right-0 w-48 h-48 bg-purple-500/10 blur-3xl rounded-full translate-x-1/3 -translate-y-1/3 pointer-events-none"></div>
                        )}
                        
                        <div className="relative z-10">
                            <div className="flex justify-between items-start mb-1">
                                <h3 className={cn(
                                    "font-bold text-base truncate pr-2",
                                    exam.isPeriod ? "text-white" : "text-white/90"
                                )}>{exam.name}</h3>
                                {exam.isPeriod && (
                                    <Target size={16} className="text-purple-400 mt-1 shrink-0" />
                                )}
                            </div>
                            
                            <p className="text-white/40 text-xs mb-4">{exam.type}</p>
                            
                            <div className="flex items-center justify-between mt-auto">
                                <div className="flex items-center gap-2 text-white/60 text-xs font-mono tracking-wide bg-black/20 px-2 py-1 rounded-lg">
                                    <CalendarIcon size={12} />
                                    {new Date(exam.date).toISOString().split('T')[0]}
                                </div>
                                
                                <p className={cn(
                                    "text-xs font-bold",
                                    exam.type === t('Subject Exam') ? "text-red-400" : (isUrgent ? "text-orange-400" : "text-emerald-400")
                                )}>
                                    {daysLeft <= 0 ? t('Today') : `${daysLeft} ${t('days left')}`}
                                </p>
                            </div>
                        </div>
                    </div>
                );
            })
        ) : (
            <div className="h-32 flex flex-col items-center justify-center text-white/20 text-sm italic border border-white/5 rounded-[24px] bg-[#1e1b4b]/20">
                <p>{t("No upcoming exams")}</p>
            </div>
        )}
      </div>
    </div>
  );
}
