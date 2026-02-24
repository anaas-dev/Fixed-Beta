import React, { useState, useEffect } from 'react';
import { RoutineBlock } from './RoutineConfigDialog';
import { X, Play, Clock, ChevronRight, Battery, Wifi, Signal, Pause, CheckCircle2, RotateCcw } from 'lucide-react';
import { ScrollArea } from '../ui/scroll-area';
import { Button } from '../ui/button';
import { motion, AnimatePresence } from 'motion/react';

interface MobileRoutinePreviewProps {
    blocks: RoutineBlock[];
    type: 'morning' | 'night';
    onClose: () => void;
}

export function MobileRoutinePreview({ blocks, type, onClose }: MobileRoutinePreviewProps) {
    const isMorning = type === 'morning';
    const totalDuration = blocks.reduce((acc, b) => acc + b.duration, 0);
    
    // Background gradient based on time of day
    const bgGradient = isMorning 
        ? "bg-gradient-to-b from-blue-500 to-blue-900" 
        : "bg-gradient-to-b from-indigo-900 to-slate-900";

    const headerText = isMorning ? "Good Morning" : "Good Evening";
    const subText = isMorning ? "Ready to start your day?" : "Ready to wind down?";

    // Active Routine State
    const [isActive, setIsActive] = useState(false);
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [isCompleted, setIsCompleted] = useState(false);
    const [elapsedTime, setElapsedTime] = useState(0); // For total timer if needed, or local step timer
    const [isPaused, setIsPaused] = useState(false);

    // Reset when closing or opening
    useEffect(() => {
        setIsActive(false);
        setCurrentStepIndex(0);
        setIsCompleted(false);
    }, [blocks, type]);

    const handleStart = () => {
        setIsActive(true);
        setCurrentStepIndex(0);
        setIsCompleted(false);
        setElapsedTime(0);
        setIsPaused(false);
    };

    const handleNext = () => {
        if (currentStepIndex < blocks.length - 1) {
            setCurrentStepIndex(prev => prev + 1);
            setElapsedTime(0);
        } else {
            handleComplete();
        }
    };

    const handleComplete = () => {
        setIsCompleted(true);
        setIsActive(false);
    };

    const handleReset = () => {
        setIsCompleted(false);
        setIsActive(false);
        setCurrentStepIndex(0);
    };

    return (
        <div className="absolute inset-0 z-50 bg-[#1e1b4b] flex items-center justify-center p-8">
            <div className="relative w-full max-w-sm h-full max-h-[700px] bg-black rounded-[3rem] border-8 border-gray-800 shadow-2xl overflow-hidden flex flex-col">
                {/* Phone Notch/Status Bar */}
                <div className="absolute top-0 inset-x-0 h-7 bg-black z-20 flex items-center justify-between px-6 text-white/70 text-[10px] font-medium">
                    <span>9:41</span>
                    <div className="flex items-center gap-1.5">
                        <Signal size={10} />
                        <Wifi size={10} />
                        <Battery size={10} />
                    </div>
                </div>

                {/* App Content */}
                <div className={`flex-1 ${bgGradient} flex flex-col relative overflow-hidden`}>
                    {/* Background decoration */}
                    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                    
                    <AnimatePresence mode="wait">
                        {!isActive && !isCompleted ? (
                            // OVERVIEW SCREEN
                            <motion.div 
                                key="overview"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0, x: -50 }}
                                className="flex-1 flex flex-col h-full"
                            >
                                {/* Header */}
                                <div className="pt-14 pb-6 px-6 relative z-10 text-white shrink-0">
                                    <motion.div 
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="text-white/60 text-sm font-medium uppercase tracking-wider mb-1"
                                    >
                                        {isMorning ? "Morning Routine" : "Night Routine"}
                                    </motion.div>
                                    <motion.h2 
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.1 }}
                                        className="text-3xl font-bold mb-1"
                                    >
                                        {headerText}
                                    </motion.h2>
                                    <motion.p 
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.2 }}
                                        className="text-white/80"
                                    >
                                        {subText}
                                    </motion.p>
                                </div>

                                {/* Routine List */}
                                <div className="flex-1 bg-white/10 backdrop-blur-xl rounded-t-[2rem] p-6 flex flex-col min-h-0">
                                    <div className="flex items-center justify-between mb-4 text-white shrink-0">
                                        <span className="font-medium">Your Flow</span>
                                        <span className="text-xs opacity-60 flex items-center gap-1">
                                            <Clock size={12} /> {totalDuration} min
                                        </span>
                                    </div>

                                    <ScrollArea className="flex-1 -mx-2 px-2">
                                        <div className="space-y-3 pb-4">
                                            {blocks.map((block, index) => (
                                                <motion.div
                                                    key={block.id}
                                                    initial={{ opacity: 0, x: -10 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    transition={{ delay: 0.3 + (index * 0.1) }}
                                                    className="bg-white/10 border border-white/5 rounded-xl p-3 flex items-center gap-3"
                                                >
                                                    <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white shrink-0 font-medium text-xs">
                                                        {index + 1}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="text-sm font-medium text-white truncate">{block.title}</div>
                                                        <div className="text-xs text-white/50 capitalize">{block.type} • {block.duration} min</div>
                                                    </div>
                                                    <div className="w-6 h-6 rounded-full border border-white/20 flex items-center justify-center">
                                                        <Play size={10} className="text-white ml-0.5" />
                                                    </div>
                                                </motion.div>
                                            ))}
                                        </div>
                                    </ScrollArea>

                                    {/* Start Button */}
                                    <motion.div 
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.6 }}
                                        className="mt-4 pt-4 border-t border-white/10 shrink-0"
                                    >
                                        <Button 
                                            onClick={handleStart}
                                            className="w-full bg-white text-blue-900 hover:bg-white/90 font-bold h-12 rounded-xl shadow-lg"
                                        >
                                            Start Routine
                                        </Button>
                                    </motion.div>
                                </div>
                            </motion.div>
                        ) : isActive ? (
                            // ACTIVE STEP SCREEN
                            <ActiveStepView 
                                block={blocks[currentStepIndex]} 
                                totalSteps={blocks.length}
                                currentIndex={currentStepIndex}
                                onNext={handleNext}
                                isLast={currentStepIndex === blocks.length - 1}
                                onExit={() => setIsActive(false)}
                            />
                        ) : (
                            // COMPLETION SCREEN
                            <CompletionScreen 
                                onRestart={handleReset} 
                                onClose={onClose} 
                                isMorning={isMorning}
                            />
                        )}
                    </AnimatePresence>
                </div>

                {/* Close Button (Outside phone UI logic, but physically "on" the screen for this modal) */}
                <button 
                    onClick={onClose}
                    className="absolute top-4 right-4 z-50 w-8 h-8 bg-black/50 backdrop-blur-md rounded-full text-white flex items-center justify-center hover:bg-black/70 transition-colors"
                >
                    <X size={16} />
                </button>
            </div>
            
            <div className="absolute bottom-8 text-white/40 text-sm font-medium">
                Mobile App Preview
            </div>
        </div>
    );
}

function ActiveStepView({ block, totalSteps, currentIndex, onNext, isLast, onExit }: any) {
    // Simulate a timer
    const [timeLeft, setTimeLeft] = useState(block.duration * 60);
    const [isPaused, setIsPaused] = useState(false);

    useEffect(() => {
        setTimeLeft(block.duration * 60);
        setIsPaused(false);
    }, [block]);

    useEffect(() => {
        if (isPaused) return;
        const timer = setInterval(() => {
            setTimeLeft((prev: number) => {
                if (prev <= 0) return 0;
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [isPaused, block]);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    const progress = ((block.duration * 60 - timeLeft) / (block.duration * 60)) * 100;

    return (
        <motion.div 
            key="active"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            className="flex-1 flex flex-col h-full relative z-10 p-6 pt-14"
        >
            {/* Top Bar */}
            <div className="flex items-center justify-between mb-8">
                <button onClick={onExit} className="text-white/60 hover:text-white text-sm">Cancel</button>
                <div className="text-white/60 text-sm font-medium">Step {currentIndex + 1}/{totalSteps}</div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-6">
                
                {/* Visual Circle Timer */}
                <div className="relative w-48 h-48 flex items-center justify-center">
                    <svg className="absolute inset-0 w-full h-full -rotate-90">
                        <circle cx="96" cy="96" r="88" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-white/10" />
                        <circle 
                            cx="96" cy="96" r="88" 
                            stroke="currentColor" strokeWidth="4" fill="transparent" 
                            strokeDasharray={2 * Math.PI * 88}
                            strokeDashoffset={2 * Math.PI * 88 * (1 - progress / 100)}
                            className="text-white transition-all duration-1000 ease-linear"
                            strokeLinecap="round"
                        />
                    </svg>
                    <div className="text-center">
                        <div className="text-4xl font-bold text-white tabular-nums tracking-tight">
                            {formatTime(timeLeft)}
                        </div>
                        <div className="text-white/50 text-sm mt-1">min left</div>
                    </div>
                </div>

                <div className="space-y-2">
                    <h2 className="text-2xl font-bold text-white">{block.title}</h2>
                    <p className="text-white/60 uppercase tracking-widest text-xs font-bold">{block.type}</p>
                </div>

                {/* Controls */}
                <div className="flex gap-4 mt-8">
                    <Button 
                        onClick={() => setIsPaused(!isPaused)}
                        variant="outline"
                        size="icon"
                        className="w-14 h-14 rounded-full border-white/20 bg-white/5 hover:bg-white/10 text-white"
                    >
                        {isPaused ? <Play size={24} fill="currentColor" /> : <Pause size={24} fill="currentColor" />}
                    </Button>
                </div>
            </div>

            {/* Bottom Button */}
            <div className="mt-auto pt-6">
                <Button 
                    onClick={onNext}
                    className="w-full bg-white text-blue-900 hover:bg-white/90 font-bold h-12 rounded-xl shadow-lg flex items-center justify-between px-6"
                >
                    <span>{isLast ? "Finish Routine" : "Next Step"}</span>
                    <ChevronRight size={18} />
                </Button>
            </div>
        </motion.div>
    );
}

function CompletionScreen({ onRestart, onClose, isMorning }: any) {
    return (
        <motion.div 
            key="complete"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex flex-col h-full relative z-10 p-6 pt-14 items-center justify-center text-center"
        >
            <div className="w-20 h-20 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center mb-6">
                <CheckCircle2 size={40} />
            </div>
            
            <h2 className="text-3xl font-bold text-white mb-2">Routine Complete!</h2>
            <p className="text-white/60 mb-8 max-w-[200px]">
                {isMorning 
                    ? "You're all set to have a productive day." 
                    : "Sleep well and recharge for tomorrow."}
            </p>

            <div className="flex flex-col gap-3 w-full">
                <Button 
                    onClick={onClose}
                    className="w-full bg-white text-blue-900 hover:bg-white/90 font-bold h-12 rounded-xl shadow-lg"
                >
                    Close
                </Button>
                <Button 
                    onClick={onRestart}
                    variant="ghost"
                    className="w-full text-white/60 hover:text-white"
                >
                    <RotateCcw className="mr-2 h-4 w-4" /> Restart
                </Button>
            </div>
        </motion.div>
    );
}