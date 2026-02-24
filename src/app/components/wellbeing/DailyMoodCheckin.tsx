import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { Slider } from "../ui/slider";
import { format } from "date-fns";
import { Smile, Zap, Brain, Activity } from "lucide-react";
import { toast } from "sonner";
import { projectId } from '@/utils/supabase/info';

interface MoodLog {
    date: string;
    calm: number;
    focus: number;
    energy: number;
}

export function DailyMoodCheckin({ userId, currentPage }: { userId?: string, currentPage?: string }) {
    const [isOpen, setIsOpen] = useState(false);
    const [moods, setMoods] = useState({
        calm: 3.0,
        focus: 3.0,
        energy: 3.0
    });

    useEffect(() => {
        if (!userId) return;
        if (currentPage !== 'Home') return;

        // Check session storage first to avoid showing it multiple times in one session if dismissed
        const sessionChecked = sessionStorage.getItem('daily_checkin_shown');
        if (!sessionChecked) {
             checkTodayLog();
        }
    }, [userId, currentPage]);

    const checkTodayLog = () => {
        const todayStr = format(new Date(), 'yyyy-MM-dd');
        const logs: any[] = JSON.parse(localStorage.getItem('daily_mood_logs') || '[]');
        
        const hasLogToday = logs.some(log => log.date === todayStr);
        
        if (!hasLogToday) {
            // Small delay to let the app load
            const timer = setTimeout(() => {
                setIsOpen(true);
                sessionStorage.setItem('daily_checkin_shown', 'true');
            }, 1500);
            return () => clearTimeout(timer);
        }
    };

    const handleSave = async () => {
        const todayStr = format(new Date(), 'yyyy-MM-dd');
        const logs: any[] = JSON.parse(localStorage.getItem('daily_mood_logs') || '[]');
        
        const newLog = {
            date: todayStr,
            calm: moods.calm,
            focus: moods.focus,
            energy: moods.energy,
            // Legacy support fields for charts
            stressed: 5 - moods.calm, 
            tired: 5 - moods.energy 
        };

        const filteredLogs = logs.filter(log => log.date !== todayStr);
        localStorage.setItem('daily_mood_logs', JSON.stringify([...filteredLogs, newLog]));
        
        // Sync to backend
        try {
             await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/wellbeing/checkin`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    stress: (5 - moods.calm) * 20,
                    focus: moods.focus * 20,
                    energy: moods.energy * 20,
                    calmness: moods.calm * 20,
                    mood: "Neutral", // Default
                    mood_score: 50,
                    date: new Date().toISOString()
                })
            });
        } catch (e) {
            console.error("Background sync failed", e);
        }

        toast.success("Check-in saved!");
        setIsOpen(false);
    };

    const MoodSlider = ({ label, icon: Icon, valueKey, colorClass }: any) => (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Icon size={18} className={colorClass} />
                    <span className="font-medium text-white">{label}</span>
                </div>
                <span className="text-white/60 font-mono text-xs">{moods[valueKey as keyof typeof moods].toFixed(1)}/5</span>
            </div>
            <Slider 
                value={[moods[valueKey as keyof typeof moods]]}
                min={1}
                max={5}
                step={0.1}
                onValueChange={(val) => setMoods(prev => ({ ...prev, [valueKey]: val[0] }))}
                className="py-1 [&_[data-slot=slider-range]]:bg-white [&_[data-slot=slider-thumb]]:border-white [&_[data-slot=slider-thumb]]:bg-white [&_[data-slot=slider-track]]:bg-black/40"
            />
            <div className="flex justify-between text-[10px] text-white/30 px-1">
                <span>Low</span>
                <span>High</span>
            </div>
        </div>
    );

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-md bg-[#1e1b4b] text-white border-white/10" onPointerDownOutside={(e) => e.preventDefault()}>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl">
                        <Activity className="text-purple-400" /> Daily Check-In
                    </DialogTitle>
                    <DialogDescription className="text-white/60">
                        How are you feeling today? Tracking this helps visualize your weekly trends.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-6 py-4">
                    <MoodSlider 
                        label="Calm" 
                        icon={Smile} 
                        valueKey="calm" 
                        colorClass="text-blue-400" 
                    />
                    <MoodSlider 
                        label="Focus" 
                        icon={Brain} 
                        valueKey="focus" 
                        colorClass="text-purple-400" 
                    />
                    <MoodSlider 
                        label="Energy" 
                        icon={Zap} 
                        valueKey="energy" 
                        colorClass="text-yellow-400" 
                    />
                </div>

                <DialogFooter>
                    <Button variant="ghost" onClick={() => setIsOpen(false)} className="text-white/60 hover:text-white hover:bg-white/10">Skip</Button>
                    <Button onClick={handleSave} className="bg-purple-600 hover:bg-purple-700 text-white">Save Check-In</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}