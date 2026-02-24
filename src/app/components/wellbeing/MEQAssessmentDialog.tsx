import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { MEQ_QUESTIONS } from "../../data/meq-questions";
import { supabase } from "../../utils/supabaseClient";
import { toast } from "sonner";
import { Sun, Moon, Sunrise, Sunset, Award, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from "motion/react";

interface MEQAssessmentDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onComplete?: (result: any) => void;
}

export function MEQAssessmentDialog({ isOpen, onClose, onComplete }: MEQAssessmentDialogProps) {
    const [currentStep, setCurrentStep] = useState(-1); // -1: Intro, 0-18: Questions, 19: Result
    const [answers, setAnswers] = useState<Record<string, number>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [result, setResult] = useState<{ score: number, chronotype: string, animal: string } | null>(null);

    const handleStart = () => setCurrentStep(0);

    const handleAnswer = (score: number) => {
        const question = MEQ_QUESTIONS[currentStep];
        setAnswers(prev => ({ ...prev, [question.id]: score }));
        
        // Auto advance after short delay for better UX
        setTimeout(() => {
            if (currentStep < MEQ_QUESTIONS.length - 1) {
                setCurrentStep(prev => prev + 1);
            } else {
                calculateResult({ ...answers, [question.id]: score });
            }
        }, 250);
    };

    const handleNext = () => {
        if (currentStep < MEQ_QUESTIONS.length - 1) {
            setCurrentStep(prev => prev + 1);
        } else {
            calculateResult(answers);
        }
    };

    const handleBack = () => {
        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1);
        } else {
            setCurrentStep(-1);
        }
    };

    const calculateResult = async (finalAnswers: Record<string, number>) => {
        const totalScore = Object.values(finalAnswers).reduce((sum, score) => sum + score, 0);
        
        let chronotype = "";
        let animal = "";

        if (totalScore >= 70) {
            chronotype = "Definitely Morning Type";
            animal = "Lion";
        } else if (totalScore >= 59) {
            chronotype = "Moderately Morning Type";
            animal = "Bear";
        } else if (totalScore >= 42) {
            chronotype = "Intermediate Type";
            animal = "Bear";
        } else if (totalScore >= 31) {
            chronotype = "Moderately Evening Type";
            animal = "Wolf";
        } else {
            chronotype = "Definitely Evening Type";
            animal = "Wolf";
        }

        const resultData = {
            meq_score: totalScore,
            chronotype: chronotype,
            animal_type: animal,
            confidence: "high",
            source: "MEQ-based chronotype assessment"
        };

        setResult({ score: totalScore, chronotype, animal });
        setCurrentStep(MEQ_QUESTIONS.length); // Show result screen
        
        // Save to Supabase
        setIsSubmitting(true);
        try {
            const { error } = await supabase.auth.updateUser({
                data: {
                    meqScore: totalScore,
                    chronotype: chronotype,
                    animalChronotype: animal
                }
            });

            if (error) throw error;
            
            toast.success("Assessment saved successfully!");
            if (onComplete) onComplete(resultData);
        } catch (error) {
            console.error("Error saving chronotype:", error);
            toast.error("Failed to save results, but here is your score.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const resetAssessment = () => {
        setCurrentStep(-1);
        setAnswers({});
        setResult(null);
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-2xl bg-[#1e1b4b] text-white border-white/10 max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className={currentStep === -1 ? "text-2xl font-bold text-center flex items-center justify-center gap-2" : "sr-only"}>
                        {currentStep === -1 ? (
                            <>
                                <Sun className="text-orange-400" /> Discover Your Chronotype
                            </>
                        ) : (
                            "Chronotype Assessment"
                        )}
                    </DialogTitle>
                    <DialogDescription className={currentStep === -1 ? "text-center text-white/60" : "sr-only"}>
                        {currentStep === -1 ? (
                            "This 19-question assessment is based on the scientific Morningness-Eveningness Questionnaire (MEQ). It will help you understand your peak energy times and optimize your schedule."
                        ) : (
                            "Assessment in progress"
                        )}
                    </DialogDescription>

                    {currentStep >= 0 && currentStep < MEQ_QUESTIONS.length && (
                        <div className="space-y-2 mt-4">
                            <div className="flex justify-between text-sm text-white/40 mb-2">
                                <span>Question {currentStep + 1} of {MEQ_QUESTIONS.length}</span>
                                <span>{Math.round(((currentStep) / MEQ_QUESTIONS.length) * 100)}% Complete</span>
                            </div>
                            <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                                <div 
                                    className="bg-purple-500 h-full transition-all duration-300" 
                                    style={{ width: `${((currentStep) / MEQ_QUESTIONS.length) * 100}%` }}
                                ></div>
                            </div>
                        </div>
                    )}
                </DialogHeader>

                <div className="py-4">
                    <AnimatePresence mode="wait">
                        {currentStep === -1 && (
                            <motion.div 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="space-y-6 text-center py-4"
                            >
                                <div className="grid grid-cols-3 gap-4 mb-8">
                                    <div className="bg-white/5 p-4 rounded-xl border border-white/10 flex flex-col items-center gap-2">
                                        <div className="w-12 h-12 rounded-full bg-orange-500/20 text-orange-400 flex items-center justify-center">
                                            <Sun size={24} />
                                        </div>
                                        <div className="font-bold">Lion</div>
                                        <div className="text-xs text-white/50">Early Risers</div>
                                    </div>
                                    <div className="bg-white/5 p-4 rounded-xl border border-white/10 flex flex-col items-center gap-2">
                                        <div className="w-12 h-12 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center">
                                            <Sunrise size={24} />
                                        </div>
                                        <div className="font-bold">Bear</div>
                                        <div className="text-xs text-white/50">Active Day</div>
                                    </div>
                                    <div className="bg-white/5 p-4 rounded-xl border border-white/10 flex flex-col items-center gap-2">
                                        <div className="w-12 h-12 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                                            <Moon size={24} />
                                        </div>
                                        <div className="font-bold">Wolf</div>
                                        <div className="text-xs text-white/50">Night Owls</div>
                                    </div>
                                </div>
                                <Button size="lg" onClick={handleStart} className="w-full bg-purple-600 hover:bg-purple-700 text-white">
                                    Start Assessment
                                </Button>
                            </motion.div>
                        )}

                        {currentStep >= 0 && currentStep < MEQ_QUESTIONS.length && (
                            <motion.div
                                key={currentStep}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-6"
                            >
                                <h3 className="text-xl font-medium leading-relaxed">
                                    {MEQ_QUESTIONS[currentStep].question}
                                </h3>
                                <div className="space-y-3">
                                    {MEQ_QUESTIONS[currentStep].options.map((option, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => handleAnswer(option.score)}
                                            className={`w-full text-left p-4 rounded-xl border transition-all ${
                                                answers[MEQ_QUESTIONS[currentStep].id] === option.score
                                                    ? 'bg-purple-500/20 border-purple-500 text-purple-200'
                                                    : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                                                    answers[MEQ_QUESTIONS[currentStep].id] === option.score
                                                        ? 'border-purple-500 bg-purple-500'
                                                        : 'border-white/30'
                                                }`}>
                                                    {answers[MEQ_QUESTIONS[currentStep].id] === option.score && (
                                                        <CheckCircle2 size={12} className="text-white" />
                                                    )}
                                                </div>
                                                <span>{option.label}</span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                                <div className="flex justify-between mt-6 pt-4 border-t border-white/10">
                                    <Button variant="ghost" onClick={handleBack} disabled={currentStep === 0} className="text-white/50 hover:text-white">
                                        <ArrowLeft size={16} className="mr-2" /> Previous
                                    </Button>
                                    {/* Next button is optional since selection auto-advances, but good for accessibility or changing answer */}
                                </div>
                            </motion.div>
                        )}

                        {currentStep === MEQ_QUESTIONS.length && result && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="text-center py-8 space-y-6"
                            >
                                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 mx-auto flex items-center justify-center shadow-2xl shadow-purple-500/20">
                                    {result.animal === 'Lion' && <Sun size={48} className="text-white" />}
                                    {result.animal === 'Bear' && <Sunrise size={48} className="text-white" />}
                                    {result.animal === 'Wolf' && <Moon size={48} className="text-white" />}
                                </div>
                                
                                <div className="space-y-2">
                                    <h2 className="text-3xl font-bold">You are a {result.animal}!</h2>
                                    <p className="text-xl text-purple-300">{result.chronotype}</p>
                                    <div className="inline-block px-4 py-1 rounded-full bg-white/10 border border-white/10 text-sm">
                                        MEQ Score: {result.score}
                                    </div>
                                </div>

                                <div className="bg-white/5 rounded-xl p-6 text-left border border-white/10">
                                    <h4 className="font-bold mb-2 flex items-center gap-2">
                                        <Award size={18} className="text-yellow-400" />
                                        What this means for you
                                    </h4>
                                    <p className="text-sm text-white/70 leading-relaxed">
                                        {result.animal === 'Lion' && "You are most alert in the morning. Schedule your most demanding tasks before noon and wind down early in the evening."}
                                        {result.animal === 'Bear' && "Your energy follows the sun. You're productive during standard work hours. Aim for a balanced schedule with focused work in the morning and early afternoon."}
                                        {result.animal === 'Wolf' && "You peak later in the day. Don't force early mornings if you can avoid them. Schedule creative and deep work for the late afternoon or evening."}
                                    </p>
                                </div>

                                <DialogFooter className="sm:justify-center gap-2">
                                    <Button variant="outline" onClick={resetAssessment} className="border-white/10">Retake</Button>
                                    <Button onClick={onClose} className="bg-white text-purple-900 hover:bg-white/90">Done</Button>
                                </DialogFooter>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </DialogContent>
        </Dialog>
    );
}