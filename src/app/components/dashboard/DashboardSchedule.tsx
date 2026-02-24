import { useMemo } from 'react';
import { Calendar, ArrowRight, Book } from 'lucide-react';
import { isSameDay } from 'date-fns';
import { cn } from '../ui/utils';
import type { ScheduleBlock } from '../../types/schedule';

interface DashboardScheduleProps {
    schedule: ScheduleBlock[];
    onNavigate: (page: string) => void;
}

export function DashboardSchedule({ schedule, onNavigate }: DashboardScheduleProps) {
    const today = new Date();
    
    const todayBlocks = useMemo(() => {
        return schedule
            .filter(block => isSameDay(new Date(block.date), today))
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
    }, [schedule]);

    return (
        <div className="bg-[#2e1065]/40 border border-white/5 p-6 rounded-3xl flex flex-col h-[300px]">
             <div className="flex items-center justify-between mb-4 shrink-0">
                <div className="flex items-center gap-3">
                    <Calendar className="text-white/60" size={20} />
                    <h2 className="text-xl font-bold text-white">Today's Schedule</h2>
                </div>
                <button 
                    onClick={() => onNavigate('Schedule')}
                    className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/40 hover:text-white"
                >
                    <ArrowRight size={18} />
                </button>
             </div>
             
             <div className="flex-1 overflow-y-auto custom-scrollbar -mr-2 pr-2 space-y-3">
                 {todayBlocks.length > 0 ? (
                     todayBlocks.map(block => {
                         const colorClass = block.type === 'class' ? 'bg-blue-500/10 border-blue-500/20' : 
                                            block.type === 'study' ? 'bg-purple-500/10 border-purple-500/20' : 
                                            'bg-white/5 border-white/10';
                         
                         return (
                             <div key={block.id} className={cn("p-3 rounded-xl border flex gap-3", colorClass)}>
                                  <div className="flex flex-col items-center justify-center px-2 border-r border-white/5 min-w-[60px]">
                                      <span className="text-sm font-bold text-white">{block.startTime}</span>
                                      <span className="text-[10px] text-white/40">{block.duration}h</span>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                      <h3 className="font-bold text-sm text-white truncate">{block.title}</h3>
                                      <div className="flex items-center gap-2 mt-1">
                                          <span className={cn(
                                              "text-[10px] uppercase font-bold px-1.5 py-0.5 rounded",
                                              block.type === 'class' ? "bg-blue-500/20 text-blue-300" :
                                              block.type === 'study' ? "bg-purple-500/20 text-purple-300" :
                                              "bg-white/10 text-white/50"
                                          )}>
                                              {block.type}
                                          </span>
                                          {block.tasks && block.tasks.length > 0 && (
                                              <span className="text-[10px] text-white/40 flex items-center gap-1">
                                                  <Book size={10} /> {block.tasks.length} items
                                              </span>
                                          )}
                                      </div>
                                  </div>
                             </div>
                         );
                     })
                 ) : (
                     <div className="h-full flex flex-col items-center justify-center text-white/20 text-sm italic">
                         <p>No events scheduled for today</p>
                         <button 
                            onClick={() => onNavigate('Schedule')} 
                            className="mt-2 text-purple-400 hover:text-purple-300 text-xs not-italic"
                         >
                            Plan your day
                         </button>
                     </div>
                 )}
             </div>
        </div>
    );
}