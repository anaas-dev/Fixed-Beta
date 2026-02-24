import { useSchedule } from '../../context/ScheduleContext';
import { format, isSameDay, parseISO } from 'date-fns';
import { Calendar, Clock, EllipsisVertical, Book } from 'lucide-react';
import { Button } from "../ui/button";

export function ScheduleWidget({ onNavigate }: { onNavigate?: (page: string) => void }) {
    const { schedule } = useSchedule();
    const today = new Date();
    const todayStr = format(today, 'yyyy-MM-dd');

    const todayBlocks = schedule
        .filter(b => b.date === todayStr)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const getBlockColor = (type: string) => {
        switch (type) {
            case 'class': return 'border-l-4 border-l-blue-500 bg-blue-500/10';
            case 'study': return 'border-l-4 border-l-purple-500 bg-purple-500/10';
            default: return 'border-l-4 border-l-gray-500 bg-gray-500/10';
        }
    };

    return (
        <div className="bg-[#1e1b4b]/60 backdrop-blur-md rounded-2xl border border-white/5 p-6 shadow-xl h-full flex flex-col">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400">
                        <Calendar size={18} />
                    </div>
                    <h2 className="text-lg font-bold text-white">Today's Schedule</h2>
                </div>
                <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-xs text-white/40 hover:text-white hover:bg-white/5 h-auto py-1 px-2"
                    onClick={() => onNavigate && onNavigate('Schedule')}
                >
                    View All
                </Button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                {todayBlocks.length > 0 ? (
                    todayBlocks.map(block => (
                        <div key={block.id} className={`p-3 rounded-lg ${getBlockColor(block.type)} border border-white/5`}>
                            <div className="flex justify-between items-start mb-1">
                                <span className="font-bold text-sm text-white">{block.title}</span>
                                <span className="text-xs text-white/40 bg-black/20 px-1.5 py-0.5 rounded flex items-center gap-1">
                                    <Clock size={10} />
                                    {block.startTime}
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-white/60 mb-2">
                                <span className="capitalize">{block.type}</span>
                                <span>•</span>
                                <span>{block.duration}h</span>
                            </div>
                            
                            {block.tasks && block.tasks.length > 0 && (
                                <div className="space-y-1 mt-2 pt-2 border-t border-white/5">
                                    {block.tasks.map((task, i) => (
                                        <div key={i} className="flex items-center gap-2 text-[10px] text-white/70">
                                            <Book size={10} className="text-purple-400" />
                                            <span className="truncate">{task.title}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))
                ) : (
                    <div className="flex flex-col items-center justify-center h-32 text-white/30 text-center">
                        <Calendar size={32} className="mb-2 opacity-50" />
                        <p className="text-sm">No events scheduled for today</p>
                        <Button 
                            variant="link" 
                            className="text-purple-400 text-xs h-auto p-0 mt-1"
                            onClick={() => onNavigate && onNavigate('Schedule')}
                        >
                            Plan your day
                        </Button>
                    </div>
                )}
            </div>
            
            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-white/40">
                <span>{format(today, 'EEEE, MMM d')}</span>
                <span>{todayBlocks.length} events</span>
            </div>
        </div>
    );
}