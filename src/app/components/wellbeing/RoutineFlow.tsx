import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { motion, AnimatePresence } from "motion/react";
import { X, Play, Pause, ChevronRight, Check, Wind, Sun, Moon, Book, Heart, Volume2, VolumeX } from 'lucide-react';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
import { supabase } from '../../utils/supabaseClient';
import { format } from 'date-fns';

import { generateMorningRoutine, generateNightRoutine, LongTermWellbeing, DailyCheckIn, RoutineContext, Level } from '../../utils/routine-generator';

interface RoutineFlowProps {
    isOpen: boolean;
    onClose: () => void;
    type: 'morning' | 'night';
}

interface RoutineBlock {
    type: 'affirmation' | 'breathing' | 'meditation' | 'movement' | 'journaling';
    content?: string;
    audioScript?: string;
    title?: string;
    instruction?: string;
    duration: number; // seconds
}

interface RoutineData {
    greeting: string;
    blocks: RoutineBlock[];
    closing: string;
}

export function RoutineFlow({ isOpen, onClose, type }: RoutineFlowProps) {
    const [step, setStep] = useState<'loading' | 'intro' | 'active' | 'outro'>('loading');
    const [routineData, setRoutineData] = useState<RoutineData | null>(null);
    const [currentBlockIndex, setCurrentBlockIndex] = useState(0);
    const [isAudioPlaying, setIsAudioPlaying] = useState(false);
    const [timeLeft, setTimeLeft] = useState(0);
    const [journalEntry, setJournalEntry] = useState("");
    
    // Audio Ref
    const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

    const isMorning = type === 'morning';
    const bgClass = isMorning ? "bg-gradient-to-br from-blue-900 to-blue-700" : "bg-gradient-to-br from-indigo-950 to-purple-900";
    const accentClass = isMorning ? "text-yellow-300" : "text-purple-300";

    useEffect(() => {
        if (isOpen) {
            fetchRoutine();
        } else {
            resetFlow();
        }
    }, [isOpen, type]);

    useEffect(() => {
        // Timer Logic
        let timer: any;
        if (step === 'active' && timeLeft > 0) {
            timer = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(timer);
    }, [step, timeLeft]);

    const resetFlow = () => {
        setStep('loading');
        setCurrentBlockIndex(0);
        setRoutineData(null);
        setIsAudioPlaying(false);
        stopAudio();
    };

    const stopAudio = () => {
        if (window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }
        setIsAudioPlaying(false);
    };

    const playAudio = (text: string) => {
        if (!window.speechSynthesis) return;
        
        stopAudio();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9; // Slightly slower for calm effect
        utterance.pitch = 1;
        utterance.onend = () => setIsAudioPlaying(false);
        
        utteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
        setIsAudioPlaying(true);
    };

    const fetchRoutine = async () => {
        setStep('loading');
        try {
            const { data: { user } } = await supabase.auth.getUser();
            const name = user?.user_metadata?.first_name || user?.user_metadata?.name || "Student";

            // 1. Get Long Term Stats
            const longTermRaw = localStorage.getItem('long_term_wellbeing');
            let longTerm: LongTermWellbeing;
            
            if (longTermRaw) {
                longTerm = JSON.parse(longTermRaw);
            } else {
                longTerm = {
                    stress_load: 40,
                    mental_fatigue: 40,
                    engagement_level: 70,
                    negative_thought_patterns: 20
                };
            }

            // 2. Get Daily Stats
            const logsRaw = localStorage.getItem('daily_mood_logs');
            const logs = logsRaw ? JSON.parse(logsRaw) : [];
            const todayStr = new Date().toISOString().split('T')[0];
            const todayLog = logs.find((l: any) => l.date === todayStr);

            let daily: DailyCheckIn;
            
            if (todayLog) {
                const energyVal = 100 - (todayLog.tired * 20);
                const focusVal = todayLog.focus * 20;
                const calmVal = todayLog.calm ? todayLog.calm * 20 : (100 - (todayLog.stressed * 20));

                const getLevel = (val: number): Level => {
                    if (val < 40) return 'LOW';
                    if (val < 70) return 'MEDIUM';
                    return 'HIGH';
                };

                daily = {
                    energy_level: getLevel(energyVal),
                    focus_level: getLevel(focusVal),
                    calmness_level: getLevel(calmVal)
                };
            } else {
                daily = {
                    energy_level: 'MEDIUM',
                    focus_level: 'MEDIUM',
                    calmness_level: 'MEDIUM'
                };
            }

            // 3. Generate
            const context: RoutineContext = { routine_length: 'STANDARD' };
            
            const generatedBlocks = isMorning 
                ? generateMorningRoutine(longTerm, daily, context)
                : generateNightRoutine(longTerm, daily, context);

            const finalBlocks: RoutineBlock[] = generatedBlocks.map(b => ({
                type: b.type,
                title: b.title,
                instruction: b.instruction,
                duration: b.duration,
                content: b.content || (b.type === 'affirmation' ? b.instruction : undefined),
                audioScript: undefined // Audio generation disabled for now
            }));

            setRoutineData({
                greeting: isMorning ? `Good Morning, ${name}` : `Good Evening, ${name}`,
                blocks: finalBlocks,
                closing: isMorning ? "Go conquer the day." : "Rest well."
            });
            setStep('intro');

        } catch (e) {
            console.error(e);
            setRoutineData({
                greeting: "Welcome back.",
                blocks: [
                    { type: 'affirmation', content: "I am capable and ready.", duration: 15, instruction: "Repeat this." },
                    { type: 'breathing', title: "Deep Breaths", instruction: "Inhale... Exhale...", duration: 60 }
                ],
                closing: "Have a great day."
            });
            setStep('intro');
        }
    };

    const handleNext = () => {
        stopAudio();
        if (!routineData) return;

        if (step === 'intro') {
            setStep('active');
            setCurrentBlockIndex(0);
            setTimeLeft(routineData.blocks[0].duration);
        } else if (step === 'active') {
            if (currentBlockIndex < routineData.blocks.length - 1) {
                const nextIndex = currentBlockIndex + 1;
                setCurrentBlockIndex(nextIndex);
                setTimeLeft(routineData.blocks[nextIndex].duration);
                setJournalEntry(""); // Reset journal
            } else {
                setStep('outro');
            }
        } else if (step === 'outro') {
            onClose();
        }
    };

    const handleSkip = () => {
        handleNext();
    };

    // Render Blocks
    const renderBlock = () => {
        if (!routineData) return null;
        const block = routineData.blocks[currentBlockIndex];

        switch (block.type) {
            case 'affirmation':
                return (
                    <div className="flex flex-col items-center justify-center h-full text-center p-6 space-y-8">
                        <motion.div 
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="space-y-6"
                        >
                            <h3 className="text-sm uppercase tracking-widest opacity-60">Affirmation</h3>
                            <p className="text-3xl md:text-4xl font-bold leading-tight">
                                "{block.content}"
                            </p>
                        </motion.div>

                        {block.audioScript && (
                            <Button 
                                onClick={() => isAudioPlaying ? stopAudio() : playAudio(block.audioScript!)}
                                className="rounded-full w-16 h-16 flex items-center justify-center bg-white/10 hover:bg-white/20 transition-all backdrop-blur-sm"
                            >
                                {isAudioPlaying ? <VolumeX size={24} /> : <Volume2 size={24} />}
                            </Button>
                        )}
                        <p className="text-xs opacity-40 max-w-xs mx-auto">
                            {isAudioPlaying ? "Listening to your personalized guidance..." : "Tap to listen"}
                        </p>
                    </div>
                );
            case 'breathing':
                return (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-8">
                        <h3 className="text-sm uppercase tracking-widest opacity-60">{block.title || "Breathing"}</h3>
                        
                        <div className="relative flex items-center justify-center">
                            <motion.div 
                                animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
                                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                                className={`w-48 h-48 rounded-full ${isMorning ? 'bg-blue-400/20' : 'bg-purple-400/20'} blur-3xl absolute`}
                            />
                            <motion.div 
                                animate={{ scale: [1, 1.2, 1] }}
                                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                                className="w-32 h-32 rounded-full border-2 border-white/20 flex items-center justify-center z-10 bg-white/5 backdrop-blur-md"
                            >
                                <span className="text-3xl font-mono">{formatTime(timeLeft)}</span>
                            </motion.div>
                        </div>
                        
                        <p className="text-lg opacity-80 max-w-md">{block.instruction}</p>
                    </div>
                );
            case 'journaling':
                return (
                    <div className="flex flex-col h-full p-6 space-y-4">
                        <div className="text-center space-y-2">
                            <h3 className="text-sm uppercase tracking-widest opacity-60">{block.title || "Journaling"}</h3>
                            <p className="text-lg font-medium">{block.instruction}</p>
                        </div>
                        
                        <textarea 
                            value={journalEntry}
                            onChange={(e) => setJournalEntry(e.target.value)}
                            placeholder="Type your thoughts here..."
                            className="flex-1 w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white placeholder-white/30 resize-none focus:outline-none focus:ring-1 focus:ring-white/30"
                        />
                    </div>
                );
            case 'movement':
            case 'meditation':
            default:
                return (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-6">
                        <h3 className="text-sm uppercase tracking-widest opacity-60">{block.title || block.type}</h3>
                        <div className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center">
                            {block.type === 'movement' ? <Sun size={40} /> : <Moon size={40} />}
                        </div>
                        <p className="text-xl font-medium">{block.instruction}</p>
                        <div className="text-4xl font-mono font-bold">{formatTime(timeLeft)}</div>
                    </div>
                );
        }
    };

    const formatTime = (sec: number) => {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className={`w-full h-full max-w-full sm:max-w-md p-0 border-none ${bgClass} text-white overflow-hidden flex flex-col`}>
                <DialogTitle className="sr-only">Routine Flow</DialogTitle>
                <DialogDescription className="sr-only">Guided routine session</DialogDescription>
                
                {/* Header (Progress) */}
                <div className="absolute top-0 left-0 w-full p-6 z-20 flex justify-between items-center">
                    <Button variant="ghost" size="icon" onClick={onClose} className="hover:bg-white/10 text-white/60">
                        <X size={20} />
                    </Button>
                    {step === 'active' && routineData && (
                        <div className="flex gap-1">
                            {routineData.blocks.map((_, i) => (
                                <div 
                                    key={i} 
                                    className={`h-1 w-8 rounded-full transition-colors ${i <= currentBlockIndex ? 'bg-white' : 'bg-white/20'}`}
                                />
                            ))}
                        </div>
                    )}
                    <div className="w-10" /> {/* Spacer */}
                </div>

                {/* Content Area */}
                <div className="flex-1 relative z-10 flex flex-col">
                    <AnimatePresence mode='wait'>
                        {step === 'loading' && (
                            <motion.div 
                                key="loading"
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="flex-1 flex flex-col items-center justify-center"
                            >
                                <div className="w-10 h-10 border-t-2 border-white rounded-full animate-spin mb-4" />
                                <p className="text-sm opacity-60">Designing your flow...</p>
                            </motion.div>
                        )}

                        {step === 'intro' && routineData && (
                            <motion.div 
                                key="intro"
                                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                                className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-6"
                            >
                                <div className={`w-20 h-20 rounded-full ${isMorning ? 'bg-yellow-400/20 text-yellow-300' : 'bg-purple-400/20 text-purple-300'} flex items-center justify-center mb-4`}>
                                    {isMorning ? <Sun size={40} /> : <Moon size={40} />}
                                </div>
                                <h1 className="text-3xl font-bold">{routineData.greeting}</h1>
                                <p className="opacity-70 max-w-xs">{isMorning ? "Let's align your energy for the day." : "Time to release and recharge."}</p>
                                
                                <div className="space-y-3 w-full max-w-xs text-left bg-white/5 p-4 rounded-xl border border-white/10 mt-8">
                                    <p className="text-xs uppercase tracking-widest opacity-50 mb-2">Your Flow</p>
                                    {routineData.blocks.map((b, i) => (
                                        <div key={i} className="flex items-center gap-3 text-sm opacity-80">
                                            <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[10px]">{i+1}</div>
                                            <span>{b.type.charAt(0).toUpperCase() + b.type.slice(1)}</span>
                                            <span className="ml-auto opacity-50 text-xs">{Math.ceil(b.duration/60)}m</span>
                                        </div>
                                    ))}
                                </div>

                                <Button onClick={handleNext} className="w-full max-w-xs mt-8 bg-white text-black hover:bg-white/90 h-12 rounded-xl font-bold text-lg">
                                    Start Routine
                                </Button>
                            </motion.div>
                        )}

                        {step === 'active' && (
                            <motion.div 
                                key={`block-${currentBlockIndex}`}
                                initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }}
                                className="flex-1 w-full"
                            >
                                {renderBlock()}
                            </motion.div>
                        )}

                        {step === 'outro' && routineData && (
                            <motion.div 
                                key="outro"
                                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                                className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-8"
                            >
                                <div className="w-24 h-24 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center">
                                    <Check size={48} strokeWidth={3} />
                                </div>
                                
                                <div>
                                    <h2 className="text-3xl font-bold mb-2">You are aligned.</h2>
                                    <p className="opacity-70">{routineData.closing}</p>
                                </div>

                                <Button onClick={onClose} className="w-full max-w-xs bg-white text-black hover:bg-white/90 h-12 rounded-xl font-bold">
                                    Complete
                                </Button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Footer Controls (Active only) */}
                {step === 'active' && (
                    <div className="p-6 pt-0 z-20 flex justify-between items-center">
                        <Button variant="ghost" onClick={handleSkip} className="text-white/40 hover:text-white hover:bg-transparent">
                            Skip
                        </Button>
                        <Button 
                            onClick={handleNext} 
                            className="bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-full w-14 h-14 flex items-center justify-center p-0"
                        >
                            <ChevronRight size={24} />
                        </Button>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}