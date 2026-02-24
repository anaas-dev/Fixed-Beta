import { useLanguage } from '../../context/LanguageContext';

export interface ReviewItem {
  id: number | string;
  title: string;
  category: string;
  primaryStat: string; 
  secondaryStat?: React.ReactNode;
}

interface ReviewListProps {
  title?: string;
  items?: ReviewItem[];
  onViewCourse?: (item: ReviewItem) => void;
  onAddCourse?: () => void;
}

export function ReviewList({ title = "To Learn", items = [], onViewCourse, onAddCourse }: ReviewListProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-[#2e1065]/40 border border-white/5 p-6 rounded-3xl">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-white">{title}</h2>
      </div>

      <div className="space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
        {items.map((item) => (
          <div key={item.id} className="p-4 rounded-2xl bg-[#1e1b4b]/60 border border-white/5 flex items-center justify-between group hover:bg-[#1e1b4b]/80 transition-colors">
            <div>
              <h3 className="text-white font-bold text-sm mb-1">{item.title}</h3>
              <p className="text-white/40 text-xs mb-3">{item.category}</p>
              <div className="text-xs text-white/40 font-medium flex gap-3">
                <span>{item.primaryStat}</span>
                {item.secondaryStat && <span className="text-white/60">{item.secondaryStat}</span>}
              </div>
            </div>
            
            <button 
                onClick={() => onViewCourse?.(item)}
                className="px-4 py-2 bg-[#2e1065] text-white/80 text-xs font-bold rounded-lg hover:bg-[#3b157a] hover:text-white transition-colors"
            >
                {t("View Course")}
            </button>
          </div>
        ))}
        {items.length === 0 && (
           <div className="flex flex-col items-center justify-center py-8 text-center space-y-4">
               <div className="text-white/40 text-sm">{t("No items found.")}</div>
               {onAddCourse && (
                   <button 
                       onClick={onAddCourse}
                       className="px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-purple-500/20"
                   >
                       {t("Add courses")}
                   </button>
               )}
           </div>
        )}
      </div>
    </div>
  );
}