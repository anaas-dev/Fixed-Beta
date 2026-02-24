import { TrendingUp } from 'lucide-react';
import { toast } from "sonner";
import type { Subject } from '../courses/types';
import type { StudyPeriod } from '../courses/types';
import { useLanguage } from '../../context/LanguageContext';
import { usePracticeStats } from '../../hooks/usePracticeStats';

interface PracticeCardProps {
  periods?: StudyPeriod[];
  subjects?: Subject[];
  courses?: any[];
  onSettingsClick?: () => void;
  onStartPractice?: () => void;
  onAddCourse?: () => void;
  onMistakesClick?: () => void;
}

export function PracticeCard({ periods = [], subjects = [], courses = [], onSettingsClick, onStartPractice, onAddCourse, onMistakesClick }: PracticeCardProps) {
  const { t } = useLanguage();
  
  // Use shared hook for stats
  const stats = usePracticeStats(periods, subjects, courses);

  const handleStartClick = () => {
    if (courses.length === 0) {
        toast.error(t("No active courses available."));
        return;
    }
    // Directly start practice in adaptive mode
    onStartPractice?.();
  };

  // If no content in pool, show empty state
  if (stats.poolSize === 0 && courses.length === 0) {
     return (
        <div id="tour-start-practice" className="w-full bg-[#2e1065]/40 border border-white/5 rounded-[32px] p-8 mb-6 relative overflow-hidden">
            <div className="relative z-10">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-white">{t("Practice Now")}</h2>
                    <button 
                        onClick={onSettingsClick}
                        className="p-1 hover:bg-white/10 rounded-full transition-colors cursor-pointer"
                        title="Practice Options"
                    >
                        <TrendingUp className="text-white/40" size={24} />
                    </button>
                </div>
                <div className="bg-[#1e1b4b] border border-white/5 p-8 rounded-[24px] text-center py-12 flex flex-col items-center justify-center gap-4">
                    <button 
                        onClick={handleStartClick}
                        className="w-full py-4 bg-gradient-to-r from-[#8b5cf6] to-[#d946ef] hover:opacity-90 rounded-xl text-white font-bold text-base shadow-lg shadow-purple-500/25 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
                    >
                       <span>{t("Start Practice")}</span>
                    </button>
                </div>
            </div>
        </div>
     );
  }

  return (
    <div id="tour-start-practice" className="w-full bg-[#2e1065]/40 border border-white/5 rounded-[32px] p-8 mb-6 relative overflow-hidden group hover:bg-[#2e1065]/60 transition-colors">
      
      <div className="relative z-10">
          <div className="flex justify-between items-center mb-6">
            <div>
                <h2 className="text-xl font-bold text-white tracking-tight">{t("Practice Now")} <span className="text-xs font-normal text-white/50 ml-2">(V1.1)</span></h2>
            </div>
            <button 
                onClick={onSettingsClick}
                className="p-1 hover:bg-white/10 rounded-full transition-colors cursor-pointer z-20 relative"
                title="Practice Options"
            >
                <TrendingUp className="text-white/40 group-hover:text-white/60 transition-colors" size={24} />
            </button>
          </div>

          {/* Content */}
          <div className="bg-[#1e1b4b] border border-white/5 p-6 rounded-[24px]">
            
            <div className="flex flex-col gap-3">
                <button 
                    onClick={handleStartClick}
                    className="w-full py-4 bg-gradient-to-r from-[#8b5cf6] to-[#d946ef] hover:opacity-90 rounded-xl text-white font-bold text-base shadow-lg shadow-purple-500/25 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
                >
                   {/* Icon? */}
                   <span>{t("Start Practice")}</span>
                </button>
                
                 <div className="text-center text-[10px] text-white/30">
                    {t("Rule: New learning is introduced only when Due/Overdue is cleared.")}
                 </div>
            </div>

          </div>
      </div>
    </div>
  );
}
