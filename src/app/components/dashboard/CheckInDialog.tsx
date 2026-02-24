import * as Dialog from '@radix-ui/react-dialog';
import { X, Smile, Brain, Activity, Zap } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../ui/button';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { toast } from 'sonner';

interface CheckInDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

const MOODS = [
    { id: 'Calm', icon: Smile, color: 'text-teal-400', bg: 'bg-teal-500/20' },
    { id: 'Focused', icon: Brain, color: 'text-blue-400', bg: 'bg-blue-500/20' },
    { id: 'Stressed', icon: Activity, color: 'text-pink-400', bg: 'bg-pink-500/20' },
    { id: 'Tired', icon: Zap, color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
];

export function CheckInDialog({ isOpen, onClose, onSuccess }: CheckInDialogProps) {
    const [mood, setMood] = useState('Calm');
    const [focus, setFocus] = useState(70);
    const [stress, setStress] = useState(30);
    const [confidence, setConfidence] = useState(60);
    const [note, setNote] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async () => {
        setIsSubmitting(true);
        try {
            const res = await fetch(`${supabaseFunctionsUrl}/wellbeing/checkin`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${publicAnonKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    mood,
                    focus,
                    stress,
                    confidence,
                    note,
                    timestamp: Date.now()
                })
            });

            if (!res.ok) throw new Error("Check-in failed");

            toast.success("Check-in logged successfully");
            onSuccess();
            onClose();
            
            // Reset form
            setNote('');
            setMood('Calm');
        } catch (err) {
            console.error(err);
            toast.error("Failed to save check-in");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog.Root open={isOpen} onOpenChange={onClose}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50" />
                <Dialog.Content className="fixed left-[50%] top-[50%] translate-x-[-50%] translate-y-[-50%] w-full max-w-md bg-[#1e1b4b] border border-white/10 rounded-2xl p-6 z-50 shadow-2xl">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-white">Daily Check-in</h2>
                        <button onClick={onClose} className="text-white/40 hover:text-white">
                            <X size={20} />
                        </button>
                    </div>

                    <div className="space-y-6">
                        {/* Mood Selection */}
                        <div>
                            <label className="text-sm text-white/60 mb-3 block">How are you feeling?</label>
                            <div className="grid grid-cols-4 gap-2">
                                {MOODS.map((m) => (
                                    <button
                                        key={m.id}
                                        onClick={() => setMood(m.id)}
                                        className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${
                                            mood === m.id 
                                                ? `${m.bg} border-white/20 scale-105` 
                                                : 'bg-white/5 border-transparent hover:bg-white/10'
                                        }`}
                                    >
                                        <m.icon size={24} className={m.color} />
                                        <span className="text-xs font-medium text-white">{m.id}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Sliders */}
                        <div className="space-y-4">
                            <div>
                                <div className="flex justify-between text-sm mb-2">
                                    <span className="text-white/60">Focus Level</span>
                                    <span className="text-blue-400 font-bold">{focus}%</span>
                                </div>
                                <input 
                                    type="range" min="0" max="100" value={focus} 
                                    onChange={(e) => setFocus(parseInt(e.target.value))}
                                    className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-blue-500"
                                />
                            </div>

                            <div>
                                <div className="flex justify-between text-sm mb-2">
                                    <span className="text-white/60">Stress Level</span>
                                    <span className="text-pink-400 font-bold">{stress}%</span>
                                </div>
                                <input 
                                    type="range" min="0" max="100" value={stress} 
                                    onChange={(e) => setStress(parseInt(e.target.value))}
                                    className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-pink-500"
                                />
                            </div>

                            <div>
                                <div className="flex justify-between text-sm mb-2">
                                    <span className="text-white/60">Confidence</span>
                                    <span className="text-purple-400 font-bold">{confidence}%</span>
                                </div>
                                <input 
                                    type="range" min="0" max="100" value={confidence} 
                                    onChange={(e) => setConfidence(parseInt(e.target.value))}
                                    className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-purple-500"
                                />
                            </div>
                        </div>

                        {/* Note */}
                        <div>
                            <label className="text-sm text-white/60 mb-2 block">Quick Note (Optional)</label>
                            <textarea 
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder="What's on your mind?"
                                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-purple-500/50 min-h-[80px]"
                            />
                        </div>

                        <Button 
                            onClick={handleSubmit} 
                            disabled={isSubmitting}
                            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold py-3 rounded-xl"
                        >
                            {isSubmitting ? 'Saving...' : 'Log Check-in'}
                        </Button>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}