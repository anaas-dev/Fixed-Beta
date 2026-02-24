import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Clock, TrendingUp, Calendar, ChartBar } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface TimeReviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const data = [
  { name: 'Mon', hours: 2.5 },
  { name: 'Tue', hours: 3.8 },
  { name: 'Wed', hours: 1.5 },
  { name: 'Thu', hours: 4.2 },
  { name: 'Fri', hours: 3.0 },
  { name: 'Sat', hours: 5.5 },
  { name: 'Sun', hours: 2.0 },
];

export function TimeReviewDialog({ isOpen, onClose }: TimeReviewDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="bg-[#1e1b4b] border-white/10 text-white sm:max-w-3xl shadow-2xl shadow-purple-900/20">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-xl">
                    <ChartBar className="text-purple-400" />
                    Time Review
                </DialogTitle>
                <DialogDescription className="text-white/60">
                    Your study activity analysis for the past week.
                </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 mt-2">
                <div className="bg-white/5 p-5 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors">
                    <div className="text-white/40 text-xs font-bold tracking-wider mb-2 flex items-center gap-1.5 uppercase">
                        <Clock size={12} />
                        Total Time
                    </div>
                    <div className="text-3xl font-bold font-mono">22.5<span className="text-lg text-white/40 ml-1">h</span></div>
                    <div className="text-emerald-400 text-xs flex items-center gap-1 mt-2 bg-emerald-500/10 w-fit px-2 py-0.5 rounded-full font-medium">
                        <TrendingUp size={12} />
                        +12% vs last week
                    </div>
                </div>
                 <div className="bg-white/5 p-5 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors">
                    <div className="text-white/40 text-xs font-bold tracking-wider mb-2 flex items-center gap-1.5 uppercase">
                        <Calendar size={12} />
                        Current Streak
                    </div>
                    <div className="text-3xl font-bold font-mono">5<span className="text-lg text-white/40 ml-1">days</span></div>
                    <div className="text-purple-400 text-xs mt-2 bg-purple-500/10 w-fit px-2 py-0.5 rounded-full font-medium">
                        Keep the momentum!
                    </div>
                </div>
                 <div className="bg-white/5 p-5 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors">
                    <div className="text-white/40 text-xs font-bold tracking-wider mb-2 flex items-center gap-1.5 uppercase">
                        <TrendingUp size={12} />
                        Daily Average
                    </div>
                    <div className="text-3xl font-bold font-mono">3.2<span className="text-lg text-white/40 ml-1">h</span></div>
                    <div className="text-white/40 text-xs mt-2 bg-white/5 w-fit px-2 py-0.5 rounded-full font-medium">
                        Target: 4.0h
                    </div>
                </div>
            </div>

            <div className="h-72 w-full bg-white/5 rounded-2xl border border-white/5 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <div className="text-xs text-white/40 font-mono">WEEKLY ACTIVITY</div>
                </div>
                <div className="w-full p-6" style={{ height: 'calc(100% - 0px)' }}>
                    <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#d946ef" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#d946ef" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis 
                            dataKey="name" 
                            stroke="rgba(255,255,255,0.2)" 
                            fontSize={12} 
                            tickLine={false}
                            axisLine={false}
                            dy={10}
                        />
                        <YAxis 
                            stroke="rgba(255,255,255,0.2)" 
                            fontSize={12} 
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={(value) => `${value}h`}
                        />
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#1e1b4b', borderColor: 'rgba(255,255,255,0.1)', color: '#fff', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.5)' }}
                            itemStyle={{ color: '#fff' }}
                            cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 2 }}
                        />
                        <Area 
                            type="monotone" 
                            dataKey="hours" 
                            stroke="#d946ef" 
                            strokeWidth={3}
                            fillOpacity={1} 
                            fill="url(#colorHours)" 
                            animationDuration={1500}
                        />
                    </AreaChart>
                </ResponsiveContainer>
                </div>
            </div>
        </DialogContent>
    </Dialog>
  );
}