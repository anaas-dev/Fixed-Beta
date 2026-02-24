import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { BrainCircuit, Info, AlertTriangle, BatteryWarning, Frown, CloudRain, X } from 'lucide-react';
import { ScrollArea } from "../ui/scroll-area";
import { Badge } from "../ui/badge";

interface MentalCheckInfoDialogProps {
    isOpen: boolean;
    onClose: () => void;
    currentValues?: {
        stressLoad: number;
        mentalFatigue: number;
        engagementLevel: number;
        negativeThoughts: number;
    };
}

const GUIDE_CONTENT = [
    {
        title: "Stress Load",
        id: "stressLoad",
        icon: AlertTriangle,
        color: "text-orange-400",
        bgColor: "bg-orange-500/10",
        borderColor: "border-orange-500/20",
        image: "https://images.unsplash.com/photo-1695280209143-f84de92dd655?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGFueGlldHklMjBvcmFuZ2UlMjBuZXJ2b3VzfGVufDF8fHx8MTc2Nzk5Njc1NXww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
        description: "Measures your current level of worry, nervousness, or unease.",
        interpretation: [
            { min: 0, max: 30, range: "0-30%", category: "Low Stress", text: "Low stress. You feel calm and in control." },
            { min: 31, max: 70, range: "31-70%", category: "Moderate", text: "Moderate. Some tension is present but manageable." },
            { min: 71, max: 100, range: "71-100%", category: "High Stress", text: "High. You may feel overwhelmed. Consider breathing exercises or talking to someone." }
        ]
    },
    {
        title: "Mental Fatigue",
        id: "mentalFatigue",
        icon: BatteryWarning,
        color: "text-red-400",
        bgColor: "bg-red-500/10",
        borderColor: "border-red-500/20",
        image: "https://images.unsplash.com/photo-1588924683146-2b9894f511c5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGJ1cm5vdXQlMjByZWQlMjBleGhhdXN0ZWQlMjBmaXJlfGVufDF8fHx8MTc2Nzk5Njc1NXww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
        description: "Indicates physical, emotional, and mental exhaustion caused by prolonged stress.",
        interpretation: [
            { min: 0, max: 40, range: "0-40%", category: "Healthy", text: "Healthy energy levels." },
            { min: 41, max: 70, range: "41-70%", category: "At Risk", text: "At risk. You might be pushing yourself too hard. Take a break." },
            { min: 71, max: 100, range: "71-100%", category: "High Fatigue", text: "High fatigue. It's crucial to step back and prioritize recovery." }
        ]
    },
    {
        title: "Engagement Level",
        id: "engagementLevel",
        icon: Frown,
        color: "text-blue-400",
        bgColor: "bg-blue-500/10",
        borderColor: "border-blue-500/20",
        image: "https://images.unsplash.com/photo-1759178459518-8c2861970e0a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGJvcmVkb20lMjBibHVlJTIwZW1wdHklMjBjYWxtfGVufDF8fHx8MTc2Nzk5Njc1NXww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
        description: "Reflects your interest and mental stimulation in daily tasks.",
        interpretation: [
            { min: 0, max: 30, range: "0-30%", category: "Engaged", text: "You feel challenged and engaged." },
            { min: 31, max: 70, range: "31-70%", category: "Disengaged", text: "You might be losing interest. Try new study methods or subjects." },
            { min: 71, max: 100, range: "71-100%", category: "Low Engagement", text: "Low engagement. You need to find purpose or increase difficulty in your tasks." }
        ]
    },
    {
        title: "Negative Thought Patterns",
        id: "negativeThoughts",
        icon: CloudRain,
        color: "text-gray-400",
        bgColor: "bg-gray-500/10",
        borderColor: "border-gray-500/20",
        image: "https://images.unsplash.com/photo-1560928863-e140ee0fc733?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGRhcmslMjBncmF5JTIwc3Rvcm0lMjBjbG91ZHMlMjBkZXByZXNzaW9ufGVufDF8fHx8MTc2Nzk5Njc1NXww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
        description: "Reflects the presence of heavy or intrusive thoughts.",
        interpretation: [
            { min: 0, max: 10, range: "0-10%", category: "Positive", text: "Generally positive outlook." },
            { min: 11, max: 100, range: "11-100%", category: "Elevated", text: "If this score is elevated, it's important to acknowledge these feelings. Please talk to a professional immediately." }
        ]
    }
];

export function MentalCheckInfoDialog({ isOpen, onClose, currentValues }: MentalCheckInfoDialogProps) {
    
    const getCurrentStatus = (itemId: string) => {
        if (!currentValues) return null;
        
        // @ts-ignore
        const value = currentValues[itemId];
        if (typeof value !== 'number') return null;

        const item = GUIDE_CONTENT.find(i => i.id === itemId);
        if (!item) return null;

        const status = item.interpretation.find(i => value >= i.min && value <= i.max);
        return { value, status };
    };
    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-2xl bg-[#1e1b4b] text-white border-white/10 h-[80vh] flex flex-col p-0 gap-0 overflow-hidden">
                <DialogHeader className="p-6 pb-4 border-b border-white/10 shrink-0 bg-[#1e1b4b] z-10">
                    <div className="flex items-center justify-between">
                        <DialogTitle className="flex items-center gap-2 text-xl">
                            <Info className="text-blue-400" /> Mental Check Guide
                        </DialogTitle>
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={onClose}
                            className="text-white/60 hover:text-white hover:bg-white/10 -mr-2"
                        >
                            <X size={20} />
                        </Button>
                    </div>
                    <DialogDescription className="text-white/60">
                        Understanding your assessment results
                    </DialogDescription>
                </DialogHeader>

                <ScrollArea className="flex-1 min-h-0 bg-[#151336]/50">
                    <div className="p-6 space-y-6">
                        {GUIDE_CONTENT.map((item) => (
                            <div 
                                key={item.title} 
                                className={`rounded-xl overflow-hidden border ${item.borderColor} bg-[#1e1b4b] shadow-lg`}
                            >
                                {/* Banner Image */}
                                <div className="h-32 w-full relative">
                                    <img 
                                        src={item.image} 
                                        alt={item.title} 
                                        className="w-full h-full object-cover"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-[#1e1b4b] via-[#1e1b4b]/60 to-transparent" />
                                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className={`p-2 rounded-lg ${item.bgColor} backdrop-blur-md border border-white/10`}>
                                                <item.icon className={item.color} size={24} />
                                            </div>
                                            <h3 className={`text-2xl font-bold text-white tracking-tight`}>
                                                {item.title}
                                            </h3>
                                        </div>
                                        {/* User Result Badge */}
                                        {(() => {
                                            const result = getCurrentStatus(item.id);
                                            if (result && result.status) {
                                                return (
                                                    <div className="bg-black/60 backdrop-blur-md border border-white/20 rounded-lg px-4 py-2 flex items-center gap-3 shadow-xl">
                                                        <span className="text-xl font-bold text-white">{result.value}%</span>
                                                        <div className="h-4 w-px bg-white/20"></div>
                                                        <span className={`text-sm font-medium ${item.color.replace('text-', 'text-')}`}>
                                                            {result.status.category}
                                                        </span>
                                                    </div>
                                                );
                                            }
                                            return null;
                                        })()}
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="p-5 pt-4 space-y-4">
                                    <p className="text-white/80 leading-relaxed text-sm">
                                        {item.description}
                                    </p>
                                    
                                    <div className="space-y-3 bg-white/5 rounded-lg p-4 border border-white/5">
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-white/50 mb-2">
                                            Interpretation Guide
                                        </h4>
                                        <ul className="space-y-3">
                                            {item.interpretation.map((rule, idx) => (
                                                <li key={idx} className="text-sm text-white/70 flex gap-3 items-start">
                                                    <Badge variant="outline" className={`shrink-0 ${item.color} bg-white/5 border-white/10 font-mono`}>
                                                        {rule.range}
                                                    </Badge>
                                                    <span className="leading-relaxed">{rule.text}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        ))}
                        <div className="text-center p-4 pt-0">
                            <p className="text-xs text-white/40 italic">
                                These indicators reflect your recent self-reported experience and may change over time.
                            </p>
                        </div>
                    </div>
                </ScrollArea>
            </DialogContent>
        </Dialog>
    );
}