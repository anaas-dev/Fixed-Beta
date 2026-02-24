import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../components/ui/dialog";
import { Button } from "../components/ui/button";
import { useSubscription } from "../context/SubscriptionContext";
import { Lock, Star, Zap, Infinity, CheckCircle2, Crown } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

export function PaywallModal() {
    const { isPaywallOpen, setPaywallOpen, daysRemaining, upgrade, paywallReason, status, coursesCreatedCount, isUpgrading } = useSubscription();
    const { isDarkTheme } = useTheme();

    const isLimitReached = paywallReason === 'create_course' || coursesCreatedCount >= 5;
    
    const title = status === 'trial_expired' 
        ? "Your free trial has ended" 
        : isLimitReached 
            ? "You’ve reached the free course limit" 
            : "Unlock Advanced Features";

    const description = status === 'trial_expired'
        ? "Upgrade anytime to continue building your courses and accessing advanced features."
        : isLimitReached
            ? "You’ve already created 5 courses — awesome work. Unlock unlimited courses, long-term memory, and wellbeing tools to keep going."
            : "This feature is available on the Pro plan. Upgrade to unlock it.";

    return (
        <Dialog open={isPaywallOpen} onOpenChange={setPaywallOpen}>
            <DialogContent className={`${isDarkTheme ? "bg-[#1e1b4b] border-white/10 text-white" : "bg-white text-slate-900"} sm:max-w-lg overflow-hidden`}>
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500"></div>
                
                <div className="pt-6 text-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center mx-auto mb-4 border border-white/10 shadow-[0_0_30px_rgba(139,92,246,0.3)]">
                        <Crown size={32} className="text-purple-400" />
                    </div>

                    <DialogHeader>
                        <DialogTitle className="text-2xl font-bold text-center mb-2">{title}</DialogTitle>
                        <DialogDescription className={`text-center text-base ${isDarkTheme ? "text-white/70" : "text-slate-600"}`}>
                            {description}
                        </DialogDescription>
                    </DialogHeader>

                    {/* Progress Stats (Visual Reassurance) */}
                    <div className={`grid grid-cols-3 gap-2 p-4 rounded-xl ${isDarkTheme ? "bg-white/5" : "bg-slate-50"}`}>
                        <div className="text-center">
                            <div className="text-2xl font-bold text-purple-400">{coursesCreatedCount}</div>
                            <div className="text-[10px] uppercase tracking-wider opacity-60">Courses</div>
                        </div>
                        <div className="text-center border-l border-r border-white/5">
                            <div className="text-2xl font-bold text-pink-400">100%</div>
                            <div className="text-[10px] uppercase tracking-wider opacity-60">Safe</div>
                        </div>
                        <div className="text-center">
                            <div className="text-2xl font-bold text-blue-400"><Infinity size={20} className="inline" /></div>
                            <div className="text-[10px] uppercase tracking-wider opacity-60">Potential</div>
                        </div>
                    </div>

                    <div className="space-y-3 py-2 text-left">
                        <div className="flex items-center gap-3">
                            <div className="p-1.5 rounded-full bg-green-500/10 text-green-500"><CheckCircle2 size={16} /></div>
                            <span className="text-sm">Unlimited Courses & AI Generation</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="p-1.5 rounded-full bg-green-500/10 text-green-500"><CheckCircle2 size={16} /></div>
                            <span className="text-sm">Long-term Memory & Spaced Repetition</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="p-1.5 rounded-full bg-green-500/10 text-green-500"><CheckCircle2 size={16} /></div>
                            <span className="text-sm">Advanced Wellbeing & Chronotype Tools</span>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 mt-6">
                        <Button 
                            onClick={upgrade}
                            disabled={isUpgrading}
                            className="w-full py-6 text-lg font-bold bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg shadow-purple-900/20 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {isUpgrading ? "Processing..." : "Upgrade to Pro"}
                        </Button>
                        
                        {status === 'trial' && (
                            <Button 
                                variant="ghost" 
                                onClick={() => setPaywallOpen(false)}
                                className={`text-sm ${isDarkTheme ? "text-white/40 hover:text-white" : "text-slate-400 hover:text-slate-900"}`}
                            >
                                Continue free trial ({daysRemaining} days left)
                            </Button>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
