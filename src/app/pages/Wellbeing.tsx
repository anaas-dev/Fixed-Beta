import { format, subDays, isSameDay, parseISO, subMonths, isSameMonth, startOfMonth, endOfMonth, eachDayOfInterval, subYears, isSameYear } from 'date-fns';
import { useState, useEffect } from 'react';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { Header } from '../components/dashboard/Header';
import { SupportModal } from '../components/dashboard/SupportModal';
import { SupportPopup } from '../components/dashboard/SupportPopup';
import { BottomNav } from '../components/BottomNav';


import { MEQAssessmentDialog } from '../components/wellbeing/MEQAssessmentDialog';
import { SunriseAlarmDialog } from '../components/wellbeing/SunriseAlarmDialog';
import { RoutineConfigDialog } from '../components/wellbeing/RoutineConfigDialog';
import { ResourcesDialog } from '../components/wellbeing/ResourcesDialog';
import { DailyCheckInDialog } from '../components/wellbeing/DailyCheckInDialog';
import { WellbeingCheckInCard } from '../components/wellbeing/WellbeingCheckInCard';
import { TrendingUp, Brain, Wind, Sun, Moon, Activity, Smile, MoreHorizontal, Clock, LayoutGrid, ListChecks, BookHeart, Info, Battery, Zap } from 'lucide-react';
import { Button } from "../components/ui/button";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { motion } from 'motion/react';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
import { toast } from 'sonner';
import { auth } from '../utils/auth';

interface WellbeingProps {
  onNavigate: (page: string) => void;
  onAddClick?: () => void;
  onClockClick?: () => void;
  onProfileClick?: () => void;
  onFocusSessionClick?: () => void;
  onOpenMentalCheck?: () => void;
}

export default function Wellbeing({ onNavigate, onAddClick, onClockClick, onProfileClick, onFocusSessionClick, onOpenMentalCheck }: WellbeingProps) {
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);
  const [stats, setStats] = useState<any>({});


  const [isMEQOpen, setIsMEQOpen] = useState(false);
  const [isSunriseOpen, setIsSunriseOpen] = useState(false);
  const [isMorningRoutineOpen, setIsMorningRoutineOpen] = useState(false);
  const [isNightRoutineOpen, setIsNightRoutineOpen] = useState(false);
  const [isResourcesOpen, setIsResourcesOpen] = useState(false);
  const [isDailyCheckInOpen, setIsDailyCheckInOpen] = useState(false);
  const [userChronotype, setUserChronotype] = useState<{ type: string, animal: string } | null>(null);

  // New State for Weekly Trends
  const [weeklyData, setWeeklyData] = useState<any[]>([]);
  const [latestStats, setLatestStats] = useState({ energy: 0, focus: 0, calmness: 0 });
  const [trendTimeRange, setTrendTimeRange] = useState<'week' | 'month' | 'year' | 'all'>('week');
  const [visibleMetrics, setVisibleMetrics] = useState<Record<string, boolean>>({
    energy: true,
    focus: true,
    calmness: true
  });

  const toggleMetric = (metric: string) => {
    setVisibleMetrics(prev => ({ ...prev, [metric]: !prev[metric] }));
  };

  const loadStats = () => {
    // Load data from localStorage
    const logs: any[] = JSON.parse(localStorage.getItem('daily_mood_logs') || '[]');
    
    // Determine the first usage date
    const sortedLogs = [...logs].sort((a: any, b: any) => a.date.localeCompare(b.date));
    const firstLogDateStr = sortedLogs.length > 0 ? sortedLogs[0].date : null;
    
    let chartData: any[] = [];
    const today = new Date();

    if (trendTimeRange === 'week') {
        // Generate last 7 days
        const last7Days = Array.from({ length: 7 }, (_, i) => subDays(today, 6 - i));
        chartData = last7Days.map(date => {
            const dayStr = format(date, 'yyyy-MM-dd');
            const log = logs.find((l: any) => l.date === dayStr);
            
            if (!log) {
                const isBeforeUsage = !firstLogDateStr || dayStr < firstLogDateStr;
                return {
                    day: format(date, 'EEE'),
                    energy: isBeforeUsage ? 0 : null,
                    focus: isBeforeUsage ? 0 : null,
                    calmness: isBeforeUsage ? 0 : null,
                };
            }

            const tiredVal = log.tired * 20; // 0-100
            return {
                day: format(date, 'EEE'), // Mon, Tue...
                energy: 100 - tiredVal, // Inverse of tired
                focus: log.focus * 20,
                calmness: log.calm ? log.calm * 20 : (100 - (log.stressed * 20)), // Prefer calm, fallback to inverse stress
            };
        });
    } else if (trendTimeRange === 'month') {
        // Generate last 30 days
        const last30Days = Array.from({ length: 30 }, (_, i) => subDays(today, 29 - i));
        chartData = last30Days.map(date => {
            const dayStr = format(date, 'yyyy-MM-dd');
            const log = logs.find((l: any) => l.date === dayStr);
            
            if (!log) {
                const isBeforeUsage = !firstLogDateStr || dayStr < firstLogDateStr;
                return {
                    day: format(date, 'dd'),
                    energy: isBeforeUsage ? 0 : null,
                    focus: isBeforeUsage ? 0 : null,
                    calmness: isBeforeUsage ? 0 : null,
                };
            }

            const tiredVal = log.tired * 20;
            return {
                day: format(date, 'dd'),
                energy: 100 - tiredVal,
                focus: log.focus * 20,
                calmness: log.calm ? log.calm * 20 : (100 - (log.stressed * 20)),
            };
        });
    } else if (trendTimeRange === 'year') {
        // Generate last 12 months
        const last12Months = Array.from({ length: 12 }, (_, i) => subMonths(today, 11 - i));
        chartData = last12Months.map(date => {
            const monthLogs = logs.filter((l: any) => isSameMonth(parseISO(l.date), date));
            
            if (monthLogs.length === 0) {
                 const currentMonthStr = format(date, 'yyyy-MM');
                 const firstLogMonthStr = firstLogDateStr ? firstLogDateStr.substring(0, 7) : null;
                 const isBeforeUsage = !firstLogMonthStr || currentMonthStr < firstLogMonthStr;
                 return {
                    day: format(date, 'MMM'),
                    energy: isBeforeUsage ? 0 : null,
                    focus: isBeforeUsage ? 0 : null,
                    calmness: isBeforeUsage ? 0 : null,
                 };
            }

            const totalEnergy = monthLogs.reduce((acc: number, log: any) => acc + (100 - (log.tired * 20)), 0);
            const totalFocus = monthLogs.reduce((acc: number, log: any) => acc + (log.focus * 20), 0);
            const totalCalmness = monthLogs.reduce((acc: number, log: any) => {
                    const calmVal = log.calm ? log.calm * 20 : (100 - (log.stressed * 20));
                    return acc + calmVal;
            }, 0);
            
            const avgEnergy = totalEnergy / monthLogs.length;
            const avgFocus = totalFocus / monthLogs.length;
            const avgCalmness = totalCalmness / monthLogs.length;

            return {
                day: format(date, 'MMM'),
                energy: Math.round(avgEnergy),
                focus: Math.round(avgFocus),
                calmness: Math.round(avgCalmness),
            };
        });
    } else if (trendTimeRange === 'all') {
        // Generate last 5 years
        const last5Years = Array.from({ length: 5 }, (_, i) => subYears(today, 4 - i));
        chartData = last5Years.map(date => {
            const yearLogs = logs.filter((l: any) => isSameYear(parseISO(l.date), date));

            if (yearLogs.length === 0) {
                const currentYearStr = format(date, 'yyyy');
                const firstLogYearStr = firstLogDateStr ? firstLogDateStr.substring(0, 4) : null;
                const isBeforeUsage = !firstLogYearStr || currentYearStr < firstLogYearStr;
                return {
                    day: format(date, 'yyyy'),
                    energy: isBeforeUsage ? 0 : null,
                    focus: isBeforeUsage ? 0 : null,
                    calmness: isBeforeUsage ? 0 : null,
                };
            }

            const totalEnergy = yearLogs.reduce((acc: number, log: any) => acc + (100 - (log.tired * 20)), 0);
            const totalFocus = yearLogs.reduce((acc: number, log: any) => acc + (log.focus * 20), 0);
            const totalCalmness = yearLogs.reduce((acc: number, log: any) => {
                    const calmVal = log.calm ? log.calm * 20 : (100 - (log.stressed * 20));
                    return acc + calmVal;
            }, 0);
            
            const avgEnergy = totalEnergy / yearLogs.length;
            const avgFocus = totalFocus / yearLogs.length;
            const avgCalmness = totalCalmness / yearLogs.length;

            return {
                day: format(date, 'yyyy'),
                energy: Math.round(avgEnergy),
                focus: Math.round(avgFocus),
                calmness: Math.round(avgCalmness),
            };
        });
    }

    setWeeklyData(chartData);

    // Get latest log
    const todayStr = format(today, 'yyyy-MM-dd');
    const todayLog = logs.find((l: any) => l.date === todayStr);
    
    const calculateStats = (log: any) => ({
        energy: 100 - (log.tired * 20),
        focus: log.focus * 20,
        calmness: log.calm ? log.calm * 20 : (100 - (log.stressed * 20)),
    });

    if (todayLog) {
        setLatestStats(calculateStats(todayLog));
    } else if (logs.length > 0) {
        setLatestStats(calculateStats(logs[logs.length - 1]));
    } else {
        // Default values if no logs
        setLatestStats({ energy: 70, focus: 60, calmness: 70 });
    }
  };

  useEffect(() => {
    loadStats();
  }, [trendTimeRange]);


  
  const [isLoading, setIsLoading] = useState(false);

  const getStressLabel = (val: number) => {
      if (val < 30) return "Low";
      if (val < 60) return "Medium";
      return "High";
  };

  const getEnergyLabel = (val: number) => {
      if (val > 70) return "High";
      if (val > 40) return "Medium";
      return "Low";
  };

  const getCalmLabel = (val: number) => {
      if (val > 70) return "High";
      if (val > 40) return "Medium";
      return "Low";
  };

  const getFocusLabel = (val: number) => {
      if (val > 70) return "High";
      if (val > 40) return "Medium";
      return "Low";
  };
  
  useEffect(() => {
    const fetchUserChronotype = async () => {
      const user = await auth.getUser();
      // Cognito attributes logic would go here. Skipping for now as it requires another call.
    };
    fetchUserChronotype();
  }, []);

  const handleUpdateCheckIn = () => {
      // setIsDailyCheckInOpen(true);
      // Redirect to Deepsy Test
      window.open("https://deepsy.fr/tests/campaign/gwEVLAhOaJ/start", "_blank");
  };

  return (
    <div className="min-h-screen text-white font-sans selection:bg-purple-500/30 transition-colors duration-500">


      {/* Sidebar */}
      <Sidebar 
        currentPage="Wellbeing" 
        onNavigate={onNavigate} 
        onSupportClick={() => setIsSupportPopupOpen(true)}
      />

      {/* Main Content */}
      <main className={`relative z-1 h-screen overflow-hidden transition-all duration-300 ${isCollapsed ? 'md:pl-20' : 'md:pl-64'} pb-24 md:pb-0`}>
        <div id="tour-wellbeing-view" className="h-full flex flex-col p-4 md:p-6 max-w-[1600px] mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 shrink-0 gap-4">
             <div className="flex items-center gap-4">
                 <div>
                    <div className="flex items-center gap-3 mb-1">
                        <h1 className="text-3xl font-bold text-white">Wellbeing</h1>
                    </div>
                    <p className="text-white/60">Insights into your study mindset and wellbeing</p>
                 </div>
             </div>
             <div className="[&>div]:mb-0">
               <Header 
                   showGreeting={false} 
                   onAddClick={onAddClick}
                   onClockClick={onClockClick}
                   onWellbeingClick={() => onNavigate('Wellbeing')}
                   onProfileClick={onProfileClick}
                   onFocusSessionClick={onFocusSessionClick}
               />
             </div>
          </div>

          {/* Middle Section: Stats + Chart + Check-in */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-0 mb-6">
            
            {/* Main Stats Column */}
            <div className="lg:col-span-2 flex flex-col gap-6 h-full min-h-0">
                
                {/* Top Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 shrink-0">
                    {/* Energy Level */}
                    <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-5 shadow-xl flex flex-col justify-between h-32 relative overflow-hidden group hover:border-yellow-500/30 transition-all">
                        <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <Zap size={64} />
                        </div>
                        <div className="flex items-center gap-2 text-yellow-400 font-medium">
                            <Zap size={18} /> Energy Level
                        </div>
                        <div>
                            <span className="text-3xl font-bold text-white">{getEnergyLabel(latestStats.energy)}</span>
                            <span className="text-xs text-white/40 block mt-1">{latestStats.energy}% Reported</span>
                        </div>
                        <div className="w-full h-1 bg-white/10 rounded-full mt-2 overflow-hidden">
                            <div className="h-full bg-yellow-400 transition-all duration-500" style={{ width: `${latestStats.energy}%` }}></div>
                        </div>
                    </div>

                    {/* Focus Score */}
                    <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-5 shadow-xl flex flex-col justify-between h-32 relative overflow-hidden group hover:border-red-500/30 transition-all">
                        <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <Brain size={64} />
                        </div>
                        <div className="flex items-center gap-2 text-red-400 font-medium">
                            <Brain size={18} /> Focus Score
                        </div>
                        <div>
                            <span className="text-3xl font-bold text-white">{getFocusLabel(latestStats.focus)}</span>
                            <span className="text-xs text-white/40 block mt-1">{latestStats.focus}% Reported</span>
                        </div>
                        <div className="w-full h-1 bg-white/10 rounded-full mt-2 overflow-hidden">
                            <div className="h-full bg-red-400 transition-all duration-500" style={{ width: `${latestStats.focus}%` }}></div>
                        </div>
                    </div>

                    {/* Calmness */}
                    <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-5 shadow-xl flex flex-col justify-between h-32 relative overflow-hidden group hover:border-blue-500/30 transition-all">
                        <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <Smile size={64} />
                        </div>
                        <div className="flex items-center gap-2 text-blue-400 font-medium">
                            <Smile size={18} /> Calmness
                        </div>
                        <div>
                            <span className="text-3xl font-bold text-white">{getCalmLabel(latestStats.calmness)}</span>
                            <span className="text-xs text-white/40 block mt-1">{latestStats.calmness}% Reported</span>
                        </div>
                        <div className="w-full h-1 bg-white/10 rounded-full mt-2 overflow-hidden">
                            <div className="h-full bg-blue-400 transition-all duration-500" style={{ width: `${latestStats.calmness}%` }}></div>
                        </div>
                    </div>
                </div>

                {/* Trends Chart */}
                <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-6 shadow-xl flex-1 flex flex-col min-h-[400px]">
                    <div className="flex items-center justify-between mb-2 shrink-0 flex-wrap gap-4">
                        <div className="flex items-center gap-4">
                            <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                <TrendingUp size={20} className="text-blue-400" />
                                Trends
                            </h3>
                            
                            {/* Time Range Toggle */}
                            <div className="flex bg-white/5 rounded-lg p-1 border border-white/5 gap-1">
                                {(['week', 'month', 'year', 'all'] as const).map((range) => (
                                    <button
                                        key={range}
                                        onClick={() => setTrendTimeRange(range)}
                                        className={`px-3 py-1 text-[10px] uppercase tracking-wider font-bold rounded-md transition-all ${
                                            trendTimeRange === range 
                                            ? 'bg-[#8b5cf6] text-white shadow-sm' 
                                            : 'text-white/40 hover:text-white hover:bg-white/5'
                                        }`}
                                    >
                                        {range}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                    
                    {/* Legends */}
                    <div className="flex justify-end mb-2 w-full">
                        <div className="flex items-center gap-4 text-xs">
                            <button onClick={() => toggleMetric('energy')} className={`flex items-center gap-2 transition-opacity ${visibleMetrics.energy ? 'opacity-100' : 'opacity-40 hover:opacity-70'}`}>
                                <div className="w-2 h-2 rounded-full bg-yellow-400"></div> <span className="text-white font-medium">Energy</span>
                            </button>
                            <button onClick={() => toggleMetric('focus')} className={`flex items-center gap-2 transition-opacity ${visibleMetrics.focus ? 'opacity-100' : 'opacity-40 hover:opacity-70'}`}>
                                <div className="w-2 h-2 rounded-full bg-red-400"></div> <span className="text-white font-medium">Focus</span>
                            </button>
                            <button onClick={() => toggleMetric('calmness')} className={`flex items-center gap-2 transition-opacity ${visibleMetrics.calmness ? 'opacity-100' : 'opacity-40 hover:opacity-70'}`}>
                                <div className="w-2 h-2 rounded-full bg-blue-400"></div> <span className="text-white font-medium">Calmness</span>
                            </button>
                        </div>
                    </div>
                    <div className="flex-1 w-full min-h-[300px]">
                        <ResponsiveContainer width="100%" height={300}>
                            <AreaChart data={weeklyData}>
                                <defs>
                                    <linearGradient id="colorFocus" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#f87171" stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor="#f87171" stopOpacity={0}/>
                                    </linearGradient>
                                    <linearGradient id="colorCalmness" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor="#60a5fa" stopOpacity={0}/>
                                    </linearGradient>
                                    <linearGradient id="colorEnergy" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#facc15" stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor="#facc15" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                                <XAxis dataKey="day" stroke="#ffffff40" tick={{fontSize: 12}} axisLine={false} tickLine={false} />
                                <YAxis stroke="#ffffff40" tick={{fontSize: 12}} axisLine={false} tickLine={false} />
                                <RechartsTooltip 
                                    contentStyle={{ backgroundColor: '#1e1b4b', borderColor: '#ffffff20', color: '#fff', borderRadius: '8px' }}
                                    itemStyle={{ color: '#fff' }}
                                />
                                {visibleMetrics.energy && <Area type="monotone" dataKey="energy" stroke="#facc15" strokeWidth={3} fillOpacity={1} fill="url(#colorEnergy)" animationDuration={500} />}
                                {visibleMetrics.focus && <Area type="monotone" dataKey="focus" stroke="#f87171" strokeWidth={3} fillOpacity={1} fill="url(#colorFocus)" animationDuration={500} />}
                                {visibleMetrics.calmness && <Area type="monotone" dataKey="calmness" stroke="#60a5fa" strokeWidth={3} fillOpacity={1} fill="url(#colorCalmness)" animationDuration={500} />}
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

            </div>

            {/* Right Column: Wellbeing Check-in */}
            <div className="h-full min-h-0">
                <WellbeingCheckInCard onUpdateClick={handleUpdateCheckIn} />
            </div>

          </div>

          {/* Wellbeing Toolkit (Full Width) */}
          <div className="bg-[#1e1b4b]/60 backdrop-blur-xl rounded-[2rem] border border-white/5 p-8 shadow-xl shrink-0">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                  <LayoutGrid size={20} className="text-purple-400" />
                  Wellbeing Toolkit
              </h3>
              {/* Changed to grid-cols-6 for new item */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">


                  {/* Chronotype */}
                  <div 
                      onClick={() => setIsMEQOpen(true)}
                      className="bg-white/5 hover:bg-white/10 transition-all p-4 rounded-xl border border-white/5 cursor-pointer flex flex-col items-center text-center gap-2 group"
                  >
                      <div className="w-10 h-10 rounded-full bg-orange-500/20 text-orange-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Sun size={20} />
                      </div>
                      <span className="font-medium text-white text-sm">Chronotype</span>
                      <span className="text-xs text-white/50">
                          {userChronotype ? userChronotype.animal : 'Discover Yours'}
                      </span>
                  </div>

                  {/* Sunrise Alarm */}
                  <div 
                      onClick={() => setIsSunriseOpen(true)}
                      className="bg-white/5 hover:bg-white/10 transition-all p-4 rounded-xl border border-white/5 cursor-pointer flex flex-col items-center text-center gap-2 group"
                  >
                      <div className="w-10 h-10 rounded-full bg-yellow-500/20 text-yellow-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Clock size={20} />
                      </div>
                      <span className="font-medium text-white text-sm">Sunrise Alarm</span>
                      <span className="text-xs text-white/50">Manage</span>
                  </div>

                  {/* Morning Routine */}
                  <div 
                      onClick={() => setIsMorningRoutineOpen(true)}
                      className="bg-white/5 hover:bg-white/10 transition-all p-4 rounded-xl border border-white/5 cursor-pointer flex flex-col items-center text-center gap-2 group"
                  >
                      <div className="w-10 h-10 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <ListChecks size={20} />
                      </div>
                      <span className="font-medium text-white text-sm">Morning Routine</span>
                      <span className="text-xs text-white/50">View Habits</span>
                  </div>

                  {/* Night Routine */}
                  <div 
                      onClick={() => setIsNightRoutineOpen(true)}
                      className="bg-white/5 hover:bg-white/10 transition-all p-4 rounded-xl border border-white/5 cursor-pointer flex flex-col items-center text-center gap-2 group"
                  >
                      <div className="w-10 h-10 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Moon size={20} />
                      </div>
                      <span className="font-medium text-white text-sm">Night Routine</span>
                      <span className="text-xs text-white/50">View Habits</span>
                  </div>

                  {/* Wellbeing Resources */}
                  <div 
                      onClick={() => setIsResourcesOpen(true)}
                      className="bg-white/5 hover:bg-white/10 transition-all p-4 rounded-xl border border-white/5 cursor-pointer flex flex-col items-center text-center gap-2 group"
                  >
                      <div className="w-10 h-10 rounded-full bg-pink-500/20 text-pink-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <BookHeart size={20} />
                      </div>
                      <span className="font-medium text-white text-sm">Resources</span>
                      <span className="text-xs text-white/50">Library & Guides</span>
                  </div>


              </div>
          </div>
        </div>

        {/* Floating Action Button (Support/Chat) */}
        <div className="fixed bottom-8 right-8 z-50">
            <button 
                id="tour-chatbot"
                onClick={() => setIsChatbotOpen(true)}
                className="w-14 h-14 rounded-full bg-gradient-to-br from-[#d946ef] to-[#8b5cf6] flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-purple-500/30 hover:scale-110 transition-transform overflow-hidden p-2"
            >
                <img src={logoImage} alt="Logo" className="w-full h-full object-contain" />
            </button>
        </div>

        <SupportModal isOpen={isChatbotOpen} onOpenChange={setIsChatbotOpen} />
        <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />
        
        <MEQAssessmentDialog 
            isOpen={isMEQOpen} 
            onClose={() => setIsMEQOpen(false)}
            onComplete={(result) => {
                setUserChronotype({ type: result.chronotype, animal: result.animal_type });
            }}
        />

        <SunriseAlarmDialog 
            isOpen={isSunriseOpen}
            onClose={() => setIsSunriseOpen(false)}
            chronotype={userChronotype}
            onOpenAssessment={() => {
                setIsSunriseOpen(false);
                setIsMEQOpen(true);
            }}
        />

        <RoutineConfigDialog 
            isOpen={isMorningRoutineOpen}
            onClose={() => setIsMorningRoutineOpen(false)}
            type="morning"
        />

        <RoutineConfigDialog 
            isOpen={isNightRoutineOpen}
            onClose={() => setIsNightRoutineOpen(false)}
            type="night"
        />

        <ResourcesDialog 
            isOpen={isResourcesOpen}
            onClose={() => setIsResourcesOpen(false)}
        />

        <DailyCheckInDialog 
            isOpen={isDailyCheckInOpen}
            onClose={() => setIsDailyCheckInOpen(false)}
            onComplete={() => {
                setIsDailyCheckInOpen(false);
                loadStats(); // Refresh stats to show new check-in
            }}
        />
        <BottomNav currentPage="Wellbeing" onNavigate={onNavigate} />
      </main>
    </div>
  );
}