import clsx from 'clsx';
import { Book, Trash2 } from 'lucide-react';

interface CourseCardProps {
  title: string;
  category: string;
  icon?: React.ElementType | string;
  progress?: number;
  difficulty: 'Hard' | 'Medium' | 'Easy';
  status: 'To Review' | 'Learned';
  onViewClick?: () => void;
  onDelete?: () => void;
  theme?: 'light' | 'dark';
}

export function CourseCard({ title, category, icon: IconProp, progress, difficulty, status, onViewClick, onDelete, theme = 'dark' }: CourseCardProps) {
  // Default to Book if no icon provided
  const Icon = IconProp || Book;
  const isDark = theme === 'dark';
  
  const cardBg = isDark ? 'bg-[#2e1065]/40 border-white/5 hover:bg-[#2e1065]/60' : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md';
  const iconBg = isDark ? 'bg-white/5 text-white/80' : 'bg-slate-100 text-slate-600';
  const textColor = isDark ? 'text-white' : 'text-slate-900';
  const subTextColor = isDark ? 'text-white/40' : 'text-slate-500';
  const progressTrackBg = isDark ? 'bg-[#0f0e24]' : 'bg-slate-100';
  const borderTop = isDark ? 'border-white/5' : 'border-slate-100';
  const buttonBg = isDark ? 'bg-[#2e1065] hover:bg-[#3b157a] text-white border-white/5 shadow-purple-900/20' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-sm';

  const getStatusColor = (stat: string) => {
    if (stat === 'To Review') return 'text-orange-400 bg-orange-400/10 border-orange-400/20';
    if (stat === 'Learned') return 'text-green-400 bg-green-400/10 border-green-400/20';
    return isDark ? 'text-white/60 bg-white/10 border-white/10' : 'text-slate-500 bg-slate-100 border-slate-200';
  };

  return (
    <div className={`${cardBg} p-5 rounded-[24px] flex flex-col h-full transition-all duration-300 group relative overflow-hidden border`}>
      <div className="flex justify-between items-start mb-4">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBg}`}>
          {typeof Icon === 'string' ? (
             <img src={Icon} alt={category} className={`w-5 h-5 ${isDark ? 'invert opacity-80' : ''}`} />
          ) : (
             <Icon size={20} />
          )}
        </div>
        <span className={clsx("px-2.5 py-0.5 rounded-full text-[10px] font-bold border tracking-wide uppercase", getStatusColor(status))}>
          {status}
        </span>
      </div>

      <div className="mb-4 flex-1">
        <h3 className={`${textColor} font-bold text-base mb-1 leading-snug line-clamp-2`}>{title}</h3>
        <p className={`${subTextColor} text-xs`}>{category}</p>
      </div>

      <div className="mb-6">
        <div className={`flex justify-between items-center text-[10px] font-bold mb-1.5 ${isDark ? 'text-white/60' : 'text-slate-500'}`}>
            <span>Knowledge</span>
            {progress !== undefined && <span>{progress}%</span>}
        </div>
        <div className={`h-1 w-full rounded-full overflow-hidden ${progressTrackBg}`}>
            <div 
                className="h-full bg-[#a855f7] rounded-full shadow-[0_0_8px_rgba(168,85,247,0.4)]" 
                style={{ width: `${progress || 0}%` }}
            ></div>
        </div>
      </div>

      <div className={`flex items-center justify-between mt-auto pt-2 border-t ${borderTop}`}>
        {onDelete ? (
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    onDelete();
                }}
                className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors ${isDark ? 'text-white/20 hover:text-red-400 hover:bg-white/5' : 'text-slate-400 hover:text-red-500 hover:bg-slate-100'}`}
                title="Delete Course"
            >
                <Trash2 size={14} />
            </button>
        ) : <div></div>}
        <button 
            onClick={onViewClick}
            className={`px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all border shadow-lg ${buttonBg}`}
        >
            View Course
        </button>
      </div>
    </div>
  );
}
