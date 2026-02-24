import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { Slider } from "../ui/slider";
import { Label } from "../ui/label";
import { Smile, Frown, Meh, Brain, Activity, Zap, Wind } from 'lucide-react';
import { projectId } from '@/utils/supabase/info';
import { toast } from "sonner";
import { asset_5a91b1846e9d25213958de37e5ce6ad5663b43be as moodCursorImage } from '@/assets/images';

interface DailyCheckInDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onComplete: () => void;
}

export function DailyCheckInDialog({ isOpen, onClose, onComplete }: DailyCheckInDialogProps) {
    const [step, setStep] = useState(1);
    const [calmness, setCalmness] = useState(50);
    const [energy, setEnergy] = useState(50);
    const [focus, setFocus] = useState(50);
    const [confidence, setConfidence] = useState(50);
    const [moodValue, setMoodValue] = useState(50);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const getMoodLabel = (val: number) => {
        if (val < 20) return 'Tired';
        if (val < 40) return 'Stressed';
        if (val < 60) return 'Calm';
        if (val < 80) return 'Focused';
        return 'Happy';
    };

    const getMoodEmoji = (val: number) => {
        if (val < 20) return '😴';
        if (val < 40) return '😫';
        if (val < 60) return '😌';
        if (val < 80) return '🧠';
        return '😁';
    };

    const handleSubmit = async () => {
        setIsSubmitting(true);
        try {
            const dateStr = new Date().toISOString().split('T')[0];
            
            // Update LocalStorage for immediate UI update
            const newLog = {
                date: dateStr,
                calm: Math.round(calmness / 20),
                focus: Math.round(focus / 20),
                stressed: Math.round((100 - calmness) / 20),
                tired: Math.round((100 - energy) / 20),
                mood_score: moodValue
            };
            
            const existingLogs = JSON.parse(localStorage.getItem('daily_mood_logs') || '[]');
            // Filter out existing log for today if any
            const filteredLogs = existingLogs.filter((l: any) => l.date !== dateStr);
            localStorage.setItem('daily_mood_logs', JSON.stringify([...filteredLogs, newLog]));

            // Send to backend
            const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/wellbeing/checkin`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    stress: 100 - calmness, // Legacy support
                    focus,
                    confidence,
                    energy,
                    calmness,
                    mood: getMoodLabel(moodValue),
                    mood_score: moodValue,
                    date: new Date().toISOString()
                })
            });

            if (!res.ok) throw new Error("Failed to submit check-in");
            
            toast.success("Check-in recorded!");
            onComplete();
        } catch (error) {
            console.error(error);
            toast.error("Failed to save check-in");
        } finally {
            setIsSubmitting(false);
        }
    };

    const nextStep = () => setStep(s => s + 1);
    const prevStep = () => setStep(s => s - 1);

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md bg-[#1e1b4b] text-white border-white/10">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl">
                        <Zap className="text-yellow-400" /> Daily Check-in
                    </DialogTitle>
                    <DialogDescription className="text-white/60">
                        How are you feeling today?
                    </DialogDescription>
                </DialogHeader>

                <div className="py-6 space-y-8">
                    {step === 1 && (
                        <div className="space-y-6">
                            {/* Mood Cursor (First now as it's the main focus) */}
                             <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <Label className="text-base flex items-center gap-2">
                                        <Smile className="text-purple-400" size={16} /> Current Mood
                                    </Label>
                                    <span className="text-xl">{getMoodEmoji(moodValue)}</span>
                                </div>
                                
                                <div className="relative h-12 w-full flex items-center justify-center">
                                    {/* Background Image / Track */}
                                    <div className="absolute inset-x-0 h-4 rounded-full overflow-hidden">
                                        <img src={moodCursorImage} alt="Mood Gradient" className="w-full h-full object-cover opacity-80" />
                                    </div>
                                    
                                    {/* Slider on top */}
                                    <Slider 
                                        value={[moodValue]} 
                                        onValueChange={(vals) => setMoodValue(vals[0])} 
                                        max={100} 
                                        step={1}
                                        className="relative z-10 py-2 cursor-pointer [&>span:first-child]:bg-transparent [&>span:first-child]:h-full"
                                    />
                                </div>
                                
                                <div className="text-center">
                                    <span className="text-lg font-medium text-purple-300">{getMoodLabel(moodValue)}</span>
                                </div>
                            </div>

                            <div className="space-y-4 pt-4 border-t border-white/10">
                                <Label className="text-sm text-white/50">Positive Metrics</Label>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <Label className="text-xs mb-2 flex items-center gap-1.5 text-blue-400"><Smile size={12}/> Calmness: {calmness}%</Label>
                                        <Slider value={[calmness]} onValueChange={(v) => setCalmness(v[0])} max={100} step={1} />
                                    </div>
                                    <div>
                                        <Label className="text-xs mb-2 flex items-center gap-1.5 text-yellow-300"><Zap size={12}/> Energy: {energy}%</Label>
                                        <Slider value={[energy]} onValueChange={(v) => setEnergy(v[0])} max={100} step={1} />
                                    </div>
                                    <div className="col-span-2">
                                        <Label className="text-xs mb-2 flex items-center gap-1.5 text-teal-300"><Brain size={12}/> Focus: {focus}%</Label>
                                        <Slider value={[focus]} onValueChange={(v) => setFocus(v[0])} max={100} step={1} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-6">
                             <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <Label className="text-base flex items-center gap-2">
                                        <Smile className="text-purple-400" size={16} /> Confidence
                                    </Label>
                                    <span className="text-sm font-mono text-purple-400">{confidence}%</span>
                                </div>
                                <Slider 
                                    value={[confidence]} 
                                    onValueChange={(vals) => setConfidence(vals[0])} 
                                    max={100} 
                                    step={1}
                                    className="py-2"
                                />
                                <div className="flex justify-between text-xs text-white/30">
                                    <span>Doubtful</span>
                                    <span>Unstoppable</span>
                                </div>
                            </div>
                            
                            <div className="bg-white/5 p-4 rounded-xl border border-white/10">
                                <h4 className="text-sm font-medium mb-2">Summary</h4>
                                <div className="grid grid-cols-2 gap-2 text-sm text-white/70">
                                    <div>Mood: <span className="text-white">{getMoodLabel(moodValue)}</span></div>
                                    <div>Calmness: <span className="text-white">{calmness}%</span></div>
                                    <div>Energy: <span className="text-white">{energy}%</span></div>
                                    <div>Focus: <span className="text-white">{focus}%</span></div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="flex justify-between sm:justify-between">
                    {step === 1 ? (
                        <div className="w-full flex justify-end">
                             <Button onClick={nextStep} className="bg-purple-600 hover:bg-purple-700 text-white">
                                Next
                            </Button>
                        </div>
                    ) : (
                        <div className="w-full flex justify-between gap-2">
                             <Button variant="ghost" onClick={prevStep} className="text-white hover:bg-white/10">
                                Back
                            </Button>
                             <Button onClick={handleSubmit} disabled={isSubmitting} className="bg-purple-600 hover:bg-purple-700 text-white">
                                {isSubmitting ? "Saving..." : "Complete Check-in"}
                            </Button>
                        </div>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}