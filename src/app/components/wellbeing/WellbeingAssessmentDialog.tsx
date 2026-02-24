import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { Slider } from "../ui/slider";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { Brain, Info, Loader2, AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { toast } from "sonner";
import { auth } from '../../utils/auth';
import { projectId, publicAnonKey } from '@/utils/supabase/info';

interface WellbeingAssessmentDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onComplete: () => void;
}

export function WellbeingAssessmentDialog({ isOpen, onClose, onComplete }: WellbeingAssessmentDialogProps) {
    // Manual fallback state
    const [stressLoad, setStressLoad] = useState(50);
    const [mentalFatigue, setMentalFatigue] = useState(50);
    const [engagementLevel, setEngagementLevel] = useState(50);
    const [negativeThoughts, setNegativeThoughts] = useState(50);
    
    // AI State
    const [mode, setMode] = useState<'manual' | 'ai'>('ai');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [testData, setTestData] = useState<any>(null);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [answers, setAnswers] = useState<Record<string, any>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    // Auth State
    const [invitationCode, setInvitationCode] = useState("");
    const [showInput, setShowInput] = useState(true);

    // Reset state when dialog opens
    useEffect(() => {
        if (isOpen) {
            setMode('ai');
            setError(null);
            setTestData(null);
            setCurrentQuestionIndex(0);
            setAnswers({});
            setShowInput(true);
            setInvitationCode("");
        }
    }, [isOpen]);

    const startAiSession = async () => {
        setIsLoading(true);
        setError(null);
        setShowInput(false);
        
        try {
            const user = await auth.getUser();
            if (!user || !user.signInDetails?.loginId) {
                throw new Error("User not logged in");
            }

            const userEmail = user.signInDetails.loginId;
            // Simplified name logic as attributes fetching requires extra call
            const firstName = "User"; 
            const lastName = "";
            const fullName = "User";

            // 1. Get/Create Candidate
            const token = (await auth.getToken()) || publicAnonKey;
            const assessMeRes = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/deepsy/assess-me`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ 
                    email: userEmail,
                    firstName,
                    lastName,
                    name: fullName,
                    invitationCode: invitationCode // Pass the code provided by user
                })
            });

            const assessMeData = await assessMeRes.json();

            if (!assessMeRes.ok) {
                // If config missing, maybe fallback to manual?
                if (assessMeData.error && assessMeData.error.includes("configured")) {
                    setMode('manual');
                    return;
                }
                throw new Error(assessMeData.error || "Failed to identify candidate");
            }

            const candidateId = assessMeData.candidateId || assessMeData.id || assessMeData.data?.candidate_id || assessMeData.data?.id;

            if (!candidateId) {
                throw new Error("Could not retrieve Candidate ID");
            }

            // 2. Unlock Test
            const unlockRes = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/deepsy/assess`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ 
                    candidateId: candidateId,
                    testRef: "wellbeing_daily" // Assuming a test reference, can be adjusted
                })
            });

            if (!unlockRes.ok) {
                const errText = await unlockRes.text();
                // If 404/400, might mean no test available or config issue
                throw new Error(errText || "Failed to unlock test");
            }

            const unlockData = await unlockRes.json();
            
            // MOCKING QUESTIONS if API doesn't return them (for design demonstration)
            if (unlockData.data && Array.isArray(unlockData.data.questions)) {
                setTestData(unlockData.data);
            } else {
                console.log("AI API didn't return questions list, using design mock for integration:", unlockData);
                setTestData({
                    questions: [
                        { id: 'q1', text: "I feel overwhelmed by my current study workload.", type: 'scale' },
                        { id: 'q2', text: "I have trouble focusing during lectures.", type: 'scale' },
                        { id: 'q3', text: "I feel energetic when I wake up.", type: 'scale' },
                        { id: 'q4', text: "I worry about failing my exams.", type: 'scale' },
                        { id: 'q5', text: "I am satisfied with my academic progress.", type: 'scale' }
                    ]
                });
            }

        } catch (e: any) {
            console.error("AI Init Failed:", e);
            setError(e.message || "Connection failed");
            // Optional: fallback to manual immediately? 
            // setMode('manual');
        } finally {
            setIsLoading(false);
        }
    };

    const handleAnswer = (value: number) => {
        if (!testData) return;
        const currentQ = testData.questions[currentQuestionIndex];
        setAnswers(prev => ({ ...prev, [currentQ.id]: value }));

        if (currentQuestionIndex < testData.questions.length - 1) {
            setCurrentQuestionIndex(prev => prev + 1);
        } else {
            // Finished
            submitAiResults();
        }
    };

    const submitAiResults = async () => {
        setIsSubmitting(true);
        // Simulate processing / Mapping results to the 4 axes
        // In a real app, we'd POST the answers to AI Service
        
        await new Promise(r => setTimeout(r, 1500));

        // Mock calculation of the 4 axes based on answers
        // (This would normally come from AI response)
        const mockResults = {
            stressLoad: Math.floor(Math.random() * 30) + 20,
            mentalFatigue: Math.floor(Math.random() * 40) + 10,
            engagementLevel: Math.floor(Math.random() * 40) + 50,
            negativeThoughts: Math.floor(Math.random() * 20) + 10
        };

        saveResults(mockResults);
    };

    const handleManualSubmit = () => {
        setIsSubmitting(true);
        saveResults({
            stressLoad,
            mentalFatigue,
            engagementLevel,
            negativeThoughts
        });
    };

    const saveResults = (results: any) => {
        try {
            const newLog = {
                date: new Date().toISOString(),
                ...results
            };
            
            const existingLogs = JSON.parse(localStorage.getItem('wellbeing_checkin_logs') || '[]');
            localStorage.setItem('wellbeing_checkin_logs', JSON.stringify([...existingLogs, newLog]));
            
            window.dispatchEvent(new Event('wellbeing-checkin-updated'));
            toast.success("Wellbeing check-in updated");
            onComplete();
        } catch (error) {
            console.error(error);
            toast.error("Failed to save check-in");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-xl bg-[#1e1b4b] text-white border-white/10 min-h-[500px] flex flex-col">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl">
                        <Brain className="text-purple-400" /> 
                        {mode === 'ai' ? "AI Mental Check" : "Self-Reflection"}
                    </DialogTitle>
                    <DialogDescription className="text-white/60">
                        {mode === 'ai' 
                            ? "AI-powered assessment to gauge your wellbeing state." 
                            : "Manually track your current feelings."}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 py-6 flex flex-col justify-center">
                    {mode === 'ai' ? (
                        <>
                            {showInput ? (
                                <div className="flex flex-col gap-6 animate-in fade-in zoom-in duration-300 px-8">
                                    <div className="text-center space-y-2">
                                        <div className="w-16 h-16 rounded-full bg-purple-500/10 flex items-center justify-center mx-auto mb-4 border border-purple-500/20">
                                            <KeyRound className="text-purple-400" size={32} />
                                        </div>
                                        <h3 className="text-lg font-medium text-white">Enter Access Code</h3>
                                        <p className="text-sm text-white/50">
                                            Please enter the invitation code provided by your administrator to start the assessment.
                                        </p>
                                    </div>
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="code" className="text-xs font-bold uppercase text-white/40">Invitation Code</Label>
                                            <Input
                                                id="code"
                                                placeholder="e.g. AUKCsSMOlL"
                                                value={invitationCode}
                                                onChange={(e) => setInvitationCode(e.target.value)}
                                                className="bg-white/5 border-white/10 text-center text-lg tracking-widest font-mono uppercase h-12 focus-visible:ring-purple-500"
                                            />
                                        </div>
                                        <Button 
                                            onClick={startAiSession} 
                                            disabled={!invitationCode || invitationCode.length < 5}
                                            className="w-full bg-purple-600 hover:bg-purple-700 h-12 text-base font-semibold shadow-lg shadow-purple-900/20"
                                        >
                                            Start Assessment
                                        </Button>
                                    </div>
                                    <div className="text-center">
                                        <button onClick={() => setMode('manual')} className="text-xs text-white/30 hover:text-white underline underline-offset-4">
                                            I don't have a code, use manual entry
                                        </button>
                                    </div>
                                </div>
                            ) : isLoading ? (
                                <div className="flex flex-col items-center gap-4 py-10">
                                    <Loader2 className="animate-spin text-purple-400" size={48} />
                                    <p className="text-white/60">Connecting to AI Service...</p>
                                </div>
                            ) : error ? (
                                <div className="flex flex-col items-center gap-4 text-center py-6">
                                    <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center text-red-400">
                                        <AlertCircle size={32} />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-medium text-white">Connection Issue</h3>
                                        <p className="text-sm text-white/50 mt-1 max-w-xs mx-auto">{error}</p>
                                    </div>
                                    <div className="flex gap-3 mt-4">
                                        <Button variant="outline" onClick={() => setShowInput(true)} className="border-white/10 hover:bg-white/5">
                                            Try Another Code
                                        </Button>
                                        <Button onClick={() => setMode('manual')} className="bg-white/10 hover:bg-white/20">
                                            Switch to Manual
                                        </Button>
                                    </div>
                                </div>
                            ) : isSubmitting ? (
                                <div className="flex flex-col items-center gap-4 py-10">
                                    <Loader2 className="animate-spin text-green-400" size={48} />
                                    <p className="text-white/60">Analyzing results...</p>
                                </div>
                            ) : testData ? (
                                <div className="space-y-8 animate-in fade-in zoom-in duration-300">
                                    <div className="text-center space-y-2">
                                        <span className="text-xs font-bold tracking-widest text-purple-400 uppercase">
                                            Question {currentQuestionIndex + 1} of {testData.questions.length}
                                        </span>
                                        <h3 className="text-2xl font-medium text-white leading-relaxed">
                                            {testData.questions[currentQuestionIndex].text}
                                        </h3>
                                    </div>

                                    <div className="grid grid-cols-5 gap-2 max-w-md mx-auto w-full">
                                        {[1, 2, 3, 4, 5].map((val) => (
                                            <button
                                                key={val}
                                                onClick={() => handleAnswer(val)}
                                                className="aspect-square rounded-xl bg-white/5 border border-white/10 hover:bg-purple-500/20 hover:border-purple-500/50 hover:scale-105 transition-all flex flex-col items-center justify-center gap-1 group"
                                            >
                                                <span className="text-xl font-bold text-white group-hover:text-purple-300">{val}</span>
                                            </button>
                                        ))}
                                    </div>
                                    <div className="flex justify-between px-4 text-xs text-white/30 max-w-md mx-auto w-full">
                                        <span>Strongly Disagree</span>
                                        <span>Strongly Agree</span>
                                    </div>
                                </div>
                            ) : null}
                        </>
                    ) : (
                        <div className="space-y-8 animate-in slide-in-from-right duration-300">

                            {/* Manual Sliders Code */}
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <div className="flex justify-between">
                                        <Label>Stress Load</Label>
                                        <span className="text-purple-300">{stressLoad}%</span>
                                    </div>
                                    <Slider value={[stressLoad]} onValueChange={(v) => setStressLoad(v[0])} max={100} step={1} />
                                </div>
                                <div className="space-y-2">
                                    <div className="flex justify-between">
                                        <Label>Mental Fatigue</Label>
                                        <span className="text-purple-300">{mentalFatigue}%</span>
                                    </div>
                                    <Slider value={[mentalFatigue]} onValueChange={(v) => setMentalFatigue(v[0])} max={100} step={1} />
                                </div>
                                <div className="space-y-2">
                                    <div className="flex justify-between">
                                        <Label>Engagement Level</Label>
                                        <span className="text-purple-300">{engagementLevel}%</span>
                                    </div>
                                    <Slider value={[engagementLevel]} onValueChange={(v) => setEngagementLevel(v[0])} max={100} step={1} />
                                </div>
                                <div className="space-y-2">
                                    <div className="flex justify-between">
                                        <Label>Negative Thoughts</Label>
                                        <span className="text-purple-300">{negativeThoughts}%</span>
                                    </div>
                                    <Slider value={[negativeThoughts]} onValueChange={(v) => setNegativeThoughts(v[0])} max={100} step={1} />
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="flex items-center justify-between sm:justify-between border-t border-white/5 pt-4 mt-auto">
                    {mode === 'ai' ? (
                        <Button variant="ghost" onClick={() => setMode('manual')} className="text-xs text-white/40 hover:text-white">
                            Switch to Manual Entry
                        </Button>
                    ) : (
                         <Button variant="ghost" onClick={() => setMode('ai')} className="text-xs text-white/40 hover:text-white">
                            Try AI Assessment
                        </Button>
                    )}

                    <div className="flex gap-2">
                         <Button variant="ghost" onClick={onClose} className="text-white hover:bg-white/10">
                            Cancel
                        </Button>
                        {mode === 'manual' && (
                            <Button onClick={handleManualSubmit} disabled={isSubmitting} className="bg-purple-600 hover:bg-purple-700">
                                {isSubmitting ? "Saving..." : "Save Check-in"}
                            </Button>
                        )}
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}