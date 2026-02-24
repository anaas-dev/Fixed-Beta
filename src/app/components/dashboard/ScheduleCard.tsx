import { Calendar, Clock, ArrowRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Button } from '../ui/button';

interface ScheduleCardProps {
    onNavigate: (page: string) => void;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function ScheduleCard({ onNavigate }: ScheduleCardProps) {
    const { t } = useLanguage();
    const today = new Date();
    const dayName = DAYS[today.getDay()];
    
    // Mock Schedule for Dashboard Preview (Matching SchedulePlanner defaults)
    const schedule: any[] = [];

    // For demo purposes, if today has no blocks, show Monday's blocks so the user sees something populated
    // in the preview if they are testing on a weekend.
    // OPTIONAL: strictly show today. Let's strictly show today but maybe add a fallback hint.
    // Actually, let's force it to show "Today's Schedule" but if empty show "No items scheduled".
    // Or better, let's show ALL upcoming items for the next few days if today is empty?
    // The prompt says "Have a schedule area displayed on top of exam date".
    // Let's stick to "Today".
    
    const todayBlocks = schedule.filter(b => b.day === dayName).sort((a, b) => a.startTime.localeCompare(b.startTime));

    return (
        <div id="tour-schedule" className="bg-[#2e1065]/40 border border-white/5 p-6 rounded-3xl h-full flex flex-col">
            <div className="flex items-center justify-between mb-6 shrink-0">
                <div className="flex items-center gap-3">
                    <Calendar className="text-white/60" size={20} />
                    <h2 className="text-xl font-bold text-white">{t("Schedule")}</h2>
                </div>
                <Button variant="ghost" size="icon" onClick={() => onNavigate('Schedule')} className="h-8 w-8 text-white/40 hover:text-white">
                    <ArrowRight size={16} />
                </Button>
            </div>
            
            <div className="flex-1 space-y-3 overflow-y-auto custom-scrollbar -mr-2 pr-2">
                 {todayBlocks.length > 0 ? (
                     todayBlocks.map(block => (
                         <div key={block.id} className="flex items-center gap-4 p-4 rounded-2xl bg-[#1e1b4b]/60 border border-white/5 hover:border-white/10 transition-colors group cursor-pointer" onClick={() => onNavigate('Schedule')}>
                              <div className={`w-1 h-8 rounded-full ${block.type === 'class' ? 'bg-blue-500' : 'bg-purple-500'}`}></div>
                              <div className="flex-1 min-w-0">
                                  <h3 className="font-bold text-white truncate text-sm">{block.title}</h3>
                                  <div className="flex items-center gap-2 text-xs text-white/40 mt-1">
                                      <Clock size={12} />
                                      <span>{block.startTime} - {addDuration(block.startTime, block.duration)}</span>
                                  </div>
                              </div>
                              <div className={`px-2 py-1 rounded text-[10px] uppercase font-bold tracking-wider ${block.type === 'class' ? 'bg-blue-500/10 text-blue-400' : 'bg-purple-500/10 text-purple-400'}`}>
                                  {block.type}
                              </div>
                         </div>
                     ))
                 ) : (
                     <div className="h-full flex flex-col items-center justify-center text-white/20 text-sm italic border border-white/5 rounded-[24px] bg-[#1e1b4b]/20 p-4">
                        <p>{t("Nothing scheduled for today")}</p>
                        <Button variant="link" onClick={() => onNavigate('Schedule')} className="text-purple-400 text-xs mt-1">{t("Plan your week")}</Button>
                     </div>
                 )}
            </div>
        </div>
    );
}

function addDuration(startTime: string, durationHours: number) {
    const [h, m] = startTime.split(':').map(Number);
    const totalMin = h * 60 + m + durationHours * 60;
    const endH = Math.floor(totalMin / 60);
    const endM = Math.floor(totalMin % 60);
    return `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`;
}
