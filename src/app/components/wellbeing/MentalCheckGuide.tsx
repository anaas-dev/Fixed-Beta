import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { Brain, Battery, AlertCircle, Coffee, Anchor, MessageCircle, Wind, Volume2, Calendar, ShieldAlert, Target, Timer, Sparkles } from "lucide-react";
import { cn } from "../ui/utils";

interface MentalCheckGuideProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate: (page: string) => void;
  onSupportClick?: () => void;
  onAction?: (action: string) => void;
}

type MentalState = 'stress' | 'fatigue' | 'motivation' | 'burnout' | 'focus' | null;

export function MentalCheckGuide({ isOpen, onOpenChange, onNavigate, onSupportClick, onAction }: MentalCheckGuideProps) {
  const [step, setStep] = useState<'question' | 'result'>('question');
  const [selectedState, setSelectedState] = useState<MentalState>(null);

  const reset = () => {
    setStep('question');
    setSelectedState(null);
  };

  const handleStateSelect = (state: MentalState) => {
    setSelectedState(state);
    setStep('result');
  };

  const handleAction = (actionType: string, destination?: string) => {
    if (onAction) onAction(actionType);
    if (destination) {
        onNavigate(destination);
        onOpenChange(false);
    } else if (actionType === 'support' && onSupportClick) {
        onSupportClick();
        onOpenChange(false);
    } else {
        onOpenChange(false);
    }
  };

  const renderContent = () => {
    if (step === 'question') {
      return (
        <div className="grid gap-3 py-4">
            <button
                onClick={() => handleStateSelect('stress')}
                className="flex items-center gap-4 p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all text-left group"
            >
                <div className="p-3 rounded-full bg-orange-500/20 text-orange-400 group-hover:scale-110 transition-transform">
                    <Wind size={24} />
                </div>
                <div>
                    <h3 className="font-semibold text-white">I'm feeling anxious or pressured</h3>
                    <p className="text-sm text-white/50">High stress, tight chest, racing thoughts</p>
                </div>
            </button>

            <button
                onClick={() => handleStateSelect('fatigue')}
                className="flex items-center gap-4 p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all text-left group"
            >
                <div className="p-3 rounded-full bg-blue-500/20 text-blue-400 group-hover:scale-110 transition-transform">
                    <Battery size={24} />
                </div>
                <div>
                    <h3 className="font-semibold text-white">My brain feels heavy and tired</h3>
                    <p className="text-sm text-white/50">Mental fatigue, brain fog, slow processing</p>
                </div>
            </button>

            <button
                onClick={() => handleStateSelect('motivation')}
                className="flex items-center gap-4 p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all text-left group"
            >
                <div className="p-3 rounded-full bg-purple-500/20 text-purple-400 group-hover:scale-110 transition-transform">
                    <Anchor size={24} />
                </div>
                <div>
                    <h3 className="font-semibold text-white">I'm having trouble caring</h3>
                    <p className="text-sm text-white/50">Boredom, low motivation, disconnection</p>
                </div>
            </button>

            <button
                onClick={() => handleStateSelect('burnout')}
                className="flex items-center gap-4 p-4 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition-all text-left group"
            >
                <div className="p-3 rounded-full bg-red-500/20 text-red-400 group-hover:scale-110 transition-transform">
                    <ShieldAlert size={24} />
                </div>
                <div>
                    <h3 className="font-semibold text-white">I feel completely overwhelmed</h3>
                    <p className="text-sm text-white/50">Exhaustion, unable to cope, breaking point</p>
                </div>
            </button>

            <button
                onClick={() => handleStateSelect('focus')}
                className="flex items-center gap-4 p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all text-left group"
            >
                <div className="p-3 rounded-full bg-emerald-500/20 text-emerald-400 group-hover:scale-110 transition-transform">
                    <Target size={24} />
                </div>
                <div>
                    <h3 className="font-semibold text-white">I can't seem to stay focused</h3>
                    <p className="text-sm text-white/50">Distracted, restless, jumping between tasks</p>
                </div>
            </button>
        </div>
      );
    }

    // Result Step
    switch (selectedState) {
        case 'stress':
            return (
                <div className="space-y-6 py-4">
                    <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-200 text-sm">
                        "It looks like your stress level is high. Let’s help you release some pressure first."
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                        <Button onClick={() => handleAction('wellness', 'Wellbeing')} className="h-auto py-4 justify-start gap-3 bg-white/5 hover:bg-white/10 border border-white/10">
                            <Wind className="text-blue-400" />
                            <div className="text-left">
                                <div className="font-semibold">Breathe & Reset</div>
                                <div className="text-xs text-white/50">Access calming tools</div>
                            </div>
                        </Button>
                        <Button onClick={() => handleAction('break')} className="h-auto py-4 justify-start gap-3 bg-white/5 hover:bg-white/10 border border-white/10">
                            <Coffee className="text-orange-400" />
                            <div className="text-left">
                                <div className="font-semibold">Take a 5-min Break</div>
                                <div className="text-xs text-white/50">Step away for a moment</div>
                            </div>
                        </Button>
                    </div>
                </div>
            );
        case 'fatigue':
            return (
                <div className="space-y-6 py-4">
                    <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-200 text-sm">
                        "Your mind seems tired. Lightening the load can help you recover and refocus."
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                        <Button onClick={() => handleAction('schedule', 'Schedule')} className="h-auto py-4 justify-start gap-3 bg-white/5 hover:bg-white/10 border border-white/10">
                            <Calendar className="text-purple-400" />
                            <div className="text-left">
                                <div className="font-semibold">Adjust Today's Plan</div>
                                <div className="text-xs text-white/50">Reduce workload temporarily</div>
                            </div>
                        </Button>
                        <Button onClick={() => handleAction('podcast', 'Podcasts')} className="h-auto py-4 justify-start gap-3 bg-white/5 hover:bg-white/10 border border-white/10">
                            <Volume2 className="text-green-400" />
                            <div className="text-left">
                                <div className="font-semibold">Listen to Learning</div>
                                <div className="text-xs text-white/50">Switch to passive audio mode</div>
                            </div>
                        </Button>
                    </div>
                </div>
            );
        case 'motivation':
            return (
                <div className="space-y-6 py-4">
                    <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-200 text-sm">
                        "You may be feeling disconnected rather than overwhelmed. Let’s help you regain clarity or try a new approach."
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                        <Button onClick={() => handleAction('chat', 'Chatbot')} className="h-auto py-4 justify-start gap-3 bg-white/5 hover:bg-white/10 border border-white/10">
                            <MessageCircle className="text-pink-400" />
                            <div className="text-left">
                                <div className="font-semibold">Talk to AI Coach</div>
                                <div className="text-xs text-white/50">Find your "Why" again</div>
                            </div>
                        </Button>
                        <Button onClick={() => handleAction('goals', 'LearningPath')} className="h-auto py-4 justify-start gap-3 bg-white/5 hover:bg-white/10 border border-white/10">
                            <Sparkles className="text-yellow-400" />
                            <div className="text-left">
                                <div className="font-semibold">Review Goals</div>
                                <div className="text-xs text-white/50">See the bigger picture</div>
                            </div>
                        </Button>
                    </div>
                </div>
            );
        case 'burnout':
            return (
                <div className="space-y-6 py-4">
                    <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 text-sm flex gap-3">
                        <AlertCircle className="shrink-0" />
                        <div>
                            "You seem to be under a lot of strain right now. Speaking with a professional could really help. You don’t have to handle this alone."
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                        <Button onClick={() => handleAction('support')} className="h-auto py-4 justify-start gap-3 bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/20">
                            <ShieldAlert className="text-white" />
                            <div className="text-left">
                                <div className="font-semibold">Find Professional Support</div>
                                <div className="text-xs text-white/80">View resources and contacts</div>
                            </div>
                        </Button>
                        <Button onClick={() => handleAction('wellness', 'Wellbeing')} className="h-auto py-4 justify-start gap-3 bg-white/5 hover:bg-white/10 border border-white/10">
                            <Wind className="text-blue-400" />
                            <div className="text-left">
                                <div className="font-semibold">Deep Breathing</div>
                                <div className="text-xs text-white/50">Calm your nervous system</div>
                            </div>
                        </Button>
                    </div>
                </div>
            );
        case 'focus':
            return (
                <div className="space-y-6 py-4">
                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-sm">
                        "Let's help you get back in the zone."
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                        <Button onClick={() => handleAction('focus', 'FocusSession')} className="h-auto py-4 justify-start gap-3 bg-white/5 hover:bg-white/10 border border-white/10">
                            <Timer className="text-emerald-400" />
                            <div className="text-left">
                                <div className="font-semibold">Start Focus Session</div>
                                <div className="text-xs text-white/50">Block distractions now</div>
                            </div>
                        </Button>
                         <Button onClick={() => handleAction('pomodoro')} className="h-auto py-4 justify-start gap-3 bg-white/5 hover:bg-white/10 border border-white/10">
                            <Timer className="text-orange-400" />
                            <div className="text-left">
                                <div className="font-semibold">Try Pomodoro</div>
                                <div className="text-xs text-white/50">25m work / 5m break</div>
                            </div>
                        </Button>
                    </div>
                </div>
            );
        default:
            return null;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
        if (!open) reset();
        onOpenChange(open);
    }}>
        <DialogContent className="sm:max-w-md bg-[#1e1b4b] text-white border-white/10 p-0 overflow-hidden gap-0">
            <DialogHeader className="p-6 bg-white/5 border-b border-white/5">
                <DialogTitle className="flex items-center gap-2 text-xl">
                    <Brain className="text-purple-400" /> Mental Check-in
                </DialogTitle>
                <DialogDescription className="text-white/60">
                    {step === 'question' 
                        ? "How is your mind feeling right now?" 
                        : "Here’s what we recommend for you."}
                </DialogDescription>
            </DialogHeader>

            <div className="p-6">
                {renderContent()}
            </div>

            {step === 'result' && (
                <DialogFooter className="p-6 bg-white/5 border-t border-white/5">
                    <Button variant="ghost" onClick={reset} className="mr-auto text-white/60">
                        Back
                    </Button>
                    <Button variant="outline" onClick={() => onOpenChange(false)} className="border-white/10 text-white/60 hover:bg-white/10 hover:text-white bg-transparent">
                        Close
                    </Button>
                </DialogFooter>
            )}
        </DialogContent>
    </Dialog>
  );
}