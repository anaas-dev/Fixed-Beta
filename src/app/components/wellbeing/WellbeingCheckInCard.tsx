import { useState, useEffect } from 'react';
import { Brain, Info, BarChart2, Activity } from 'lucide-react';
import { Button } from "../ui/button";
import { WellbeingAssessmentDialog } from './WellbeingAssessmentDialog';
import { MentalCheckInfoDialog } from './MentalCheckInfoDialog';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format } from 'date-fns';
import { useLanguage } from '../../context/LanguageContext';

interface IndicatorProps {
    label: string;
    value: number;
    color?: string;
}

function CircularIndicator({ label, value, color = "text-purple-400" }: IndicatorProps) {
    const size = 80;
    const strokeWidth = 8;
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (value / 100) * circumference;
    const center = size / 2;

    return (
        <div className="flex flex-col items-center text-center gap-3">
            <div className="relative" style={{ width: size, height: size }}>
                <svg className="w-full h-full -rotate-90">
                    <circle
                        cx={center}
                        cy={center}
                        r={radius}
                        fill="transparent"
                        stroke="currentColor"
                        strokeWidth={strokeWidth}
                        className="text-white/10"
                    />
                    <circle
                        cx={center}
                        cy={center}
                        r={radius}
                        fill="transparent"
                        stroke="currentColor"
                        strokeWidth={strokeWidth}
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        className={`${color} transition-all duration-1000 ease-out`}
                    />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-white">{value}%</span>
                    <span className="text-[10px] text-white/40 uppercase tracking-widest mt-1">Level</span>
                </div>
            </div>
            <div>
                <h4 className="text-sm font-medium text-white mb-1">{label}</h4>
            </div>
        </div>
    );
}

export function WellbeingCheckInCard({ onUpdateClick }: { onUpdateClick?: () => void }) {
    const { language, t } = useLanguage();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isInfoOpen, setIsInfoOpen] = useState(false);
    const [isTrendView, setIsTrendView] = useState(false);
    const [history, setHistory] = useState<any[]>([]);
    const [data, setData] = useState<{
        stressLoad: number;
        mentalFatigue: number;
        engagementLevel: number;
        negativeThoughts: number;
        lastCheckInDate: string | null;
    }>({
        stressLoad: 0,
        mentalFatigue: 0,
        engagementLevel: 0,
        negativeThoughts: 0,
        lastCheckInDate: null
    });

    const getLocaleCode = (lang: string) => {
        switch (lang) {
            case 'English': return 'en-US';
            case 'Spanish': return 'es-ES';
            case 'French': return 'fr-FR';
            case 'German': return 'de-DE';
            case 'Chinese': return 'zh-CN';
            default: return 'en-US';
        }
    };

    const loadData = async () => {
        try {
            // 1. Load from Local Storage (Immediate feedback & History)
            const logs = JSON.parse(localStorage.getItem('wellbeing_checkin_logs') || '[]');
            if (logs.length > 0) {
                const sortedLogs = logs.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
                setHistory(sortedLogs);
                
                const latest = sortedLogs[sortedLogs.length - 1];
                setData({
                    stressLoad: latest.stressLoad || 0,
                    mentalFatigue: latest.mentalFatigue || 0,
                    engagementLevel: latest.engagementLevel || 0,
                    negativeThoughts: latest.negativeThoughts || 0,
                    lastCheckInDate: latest.date || null
                });
            }

            // 2. Fetch from Backend (Sync with AI Service)
            const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/wellbeing/stats`, {
                headers: { 'Authorization': `Bearer ${publicAnonKey}` }
            });
            
            if (res.ok) {
                const json = await res.json();
                if (json.deepsy) {
                     // Map AI results (0-100 scales)
                     // Anxiety -> Stress Load
                     // Burnout -> Mental Fatigue
                     // Boreout -> Low Engagement (Engagement = 100 - Boreout)
                     // Dark Idea -> Negative Thoughts
                     
                     const newData = {
                         stressLoad: json.deepsy.anxiety || 0,
                         mentalFatigue: json.deepsy.burnout || 0,
                         engagementLevel: 100 - (json.deepsy.boreout || 0),
                         negativeThoughts: json.deepsy.dark_idea || 0,
                         lastCheckInDate: json.deepsy.last_checkin || null
                     };
                     
                     setData(newData);
                }
            }
        } catch (e) {
            console.error("Failed to load wellbeing data", e);
        }
    };

    useEffect(() => {
        loadData();
        // Listen for updates from other instances or the dialog
        const handleUpdate = () => loadData();
        window.addEventListener('wellbeing-checkin-updated', handleUpdate);
        return () => window.removeEventListener('wellbeing-checkin-updated', handleUpdate);
    }, []);

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-[#1e1b4b] border border-white/10 p-3 rounded-lg shadow-xl">
                    <p className="text-white font-medium mb-2">{label}</p>
                    {payload.map((entry: any, index: number) => (
                        <div key={index} className="flex items-center gap-2 text-xs mb-1">
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                            <span className="text-white/70">{entry.name}:</span>
                            <span className="text-white font-bold">{entry.value}%</span>
                        </div>
                    ))}
                </div>
            );
        }
        return null;
    };

    return (
        <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-6 shadow-xl h-full flex flex-col">
            <WellbeingAssessmentDialog 
                isOpen={isDialogOpen} 
                onClose={() => setIsDialogOpen(false)}
                onComplete={() => {
                    setIsDialogOpen(false);
                    loadData();
                }}
            />
            
            <MentalCheckInfoDialog 
                isOpen={isInfoOpen}
                onClose={() => setIsInfoOpen(false)}
                currentValues={data}
            />
            
            <div className="flex items-center justify-between mb-6 shrink-0">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-white/5 border border-white/10">
                        <Brain size={20} className="text-purple-300" />
                    </div>
                    <h3 className="text-lg font-bold text-white">
                        Wellbeing Check-in
                    </h3>
                </div>
                
                <div className="flex items-center gap-1">
                    <button 
                        onClick={() => setIsTrendView(!isTrendView)}
                        className={`transition-colors p-1.5 rounded-md ${isTrendView ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white'}`}
                        title={isTrendView ? "View Current Stats" : "View Trends"}
                    >
                        {isTrendView ? <Activity size={18} /> : <BarChart2 size={18} />}
                    </button>
                    <button 
                        onClick={() => setIsInfoOpen(true)}
                        className="text-white/40 hover:text-white transition-colors p-1.5"
                        title="Information"
                    >
                        <Info size={18} />
                    </button>
                </div>
            </div>
            
            <div className="flex-1 flex flex-col justify-center gap-2 py-2 min-h-[250px]">
                {isTrendView ? (
                    <div className="w-full h-[250px]">
                        {history.length > 0 ? (
                            <ResponsiveContainer width="100%" height={250} minHeight={250}>
                                <BarChart data={history} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                    <XAxis 
                                        dataKey="date" 
                                        tickFormatter={(date) => format(new Date(date), 'MMM d')}
                                        stroke="rgba(255,255,255,0.3)" 
                                        tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <YAxis 
                                        stroke="rgba(255,255,255,0.3)" 
                                        tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'white', opacity: 0.05 }} />
                                    <Bar dataKey="stressLoad" name="Stress" fill="#fb923c" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="mentalFatigue" name="Fatigue" fill="#f87171" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="engagementLevel" name="Engagement" fill="#60a5fa" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="negativeThoughts" name="Negative" fill="#9ca3af" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full text-white/40">
                                <BarChart2 size={32} className="mb-2 opacity-50" />
                                <p className="text-sm">No history available</p>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                        <CircularIndicator 
                            label="Stress Load" 
                            value={data.stressLoad} 
                            color="text-orange-400"
                        />
                        <CircularIndicator 
                            label="Mental Fatigue" 
                            value={data.mentalFatigue} 
                            color="text-red-400"
                        />
                        <CircularIndicator 
                            label="Engagement Level" 
                            value={data.engagementLevel} 
                            color="text-blue-400"
                        />
                        <CircularIndicator 
                            label="Negative Thought Patterns" 
                            value={data.negativeThoughts} 
                            color="text-gray-400"
                        />
                    </div>
                )}
            </div>

            <div className="pt-2 border-t border-white/10 text-center space-y-2 shrink-0 mt-2">
                {!isTrendView && data.lastCheckInDate && (
                    <p className="text-xs text-purple-300 font-medium">
                        Last check-in: {new Date(data.lastCheckInDate).toLocaleDateString(getLocaleCode(language), { year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                )}
                <p className="text-xs text-white/40">
                    A wellbeing check-in is recommended every few months to observe personal trends.
                </p>
                <Button 
                    variant="secondary" 
                    size="sm" 
                    className="w-full bg-white text-black hover:bg-white/90 font-semibold h-9"
                    onClick={() => {
                        if (onUpdateClick) {
                            onUpdateClick();
                        } else {
                            setIsDialogOpen(true);
                        }
                    }}
                >
                    Update Check-in
                </Button>
            </div>
        </div>
    );
}