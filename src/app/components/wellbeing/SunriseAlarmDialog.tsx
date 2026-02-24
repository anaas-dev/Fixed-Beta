import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { Switch } from "../ui/switch";
import { Label } from "../ui/label";
import { Slider } from "../ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Sun, Clock, Volume2, Music, Thermometer, Info, Moon, Sparkles, Lock, Bell, Target } from 'lucide-react';
import { motion, AnimatePresence } from "motion/react";
import { supabase } from "../../utils/supabaseClient";
import { toast } from "sonner";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip";
import { addMinutes, format, parse, subMinutes } from 'date-fns';

interface SunriseAlarmDialogProps {
    isOpen: boolean;
    onClose: () => void;
    chronotype?: { type: string, animal: string } | null;
    onOpenAssessment?: () => void;
}

export function SunriseAlarmDialog({ isOpen, onClose, chronotype, onOpenAssessment }: SunriseAlarmDialogProps) {
    const [isEnabled, setIsEnabled] = useState(false);
    const [useSuggestedTimes, setUseSuggestedTimes] = useState(true);
    const [time, setTime] = useState("07:00");
    const [duration, setDuration] = useState(30); // minutes
    const [warmth, setWarmth] = useState(50);
    const [sound, setSound] = useState("birds");
    const [bedtimeReminder, setBedtimeReminder] = useState(false);
    const [showMyWhy, setShowMyWhy] = useState(false);
    const [myWhyText, setMyWhyText] = useState("");
    const [isPreviewing, setIsPreviewing] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    const getRhythmType = () => {
        if (!chronotype) return null;
        const type = chronotype.type || "";
        if (type.includes("Morning") || chronotype.animal === "Lion") return "Earlier Rhythm";
        if (type.includes("Evening") || chronotype.animal === "Wolf") return "Later Rhythm";
        return "Intermediate Rhythm";
    };

    const getSuggestions = () => {
        const rhythm = getRhythmType();
        if (!rhythm) return null;

        switch (rhythm) {
            case "Earlier Rhythm":
                return {
                    wakeWindow: "06:00 – 07:00",
                    defaultTime: "06:30"
                };
            case "Later Rhythm":
                return {
                    wakeWindow: "08:00 – 09:00",
                    defaultTime: "08:30"
                };
            default: // Intermediate
                return {
                    wakeWindow: "07:00 – 08:00",
                    defaultTime: "07:30"
                };
        }
    };

    const calculateBedtimeWindow = (wakeTime: string) => {
        try {
            const date = parse(wakeTime, 'HH:mm', new Date());
            const startWindow = subMinutes(date, 8.5 * 60); // 8.5 hours back
            const endWindow = subMinutes(date, 7.5 * 60);   // 7.5 hours back
            return `${format(startWindow, 'HH:mm')} – ${format(endWindow, 'HH:mm')}`;
        } catch (e) {
            return "--:-- – --:--";
        }
    };

    const suggestions = getSuggestions();
    const bedtimeWindow = calculateBedtimeWindow(time);

    const SOUND_URLS: Record<string, string> = {
        birds: "https://assets.mixkit.co/active_storage/sfx/2434/2434-preview.mp3",
        ocean: "https://assets.mixkit.co/active_storage/sfx/1160/1160-preview.mp3",
        rain: "https://assets.mixkit.co/active_storage/sfx/1138/1138-preview.mp3",
        fireplace: "https://assets.mixkit.co/active_storage/sfx/1231/1231-preview.mp3",
        stream: "https://assets.mixkit.co/active_storage/sfx/2473/2473-preview.mp3",
        none: ""
    };

    useEffect(() => {
        if (isOpen) {
            loadPreferences();
        }
        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
        };
    }, [isOpen]);

    useEffect(() => {
        let fadeInterval: any;

        if (isPreviewing && sound !== 'none' && SOUND_URLS[sound]) {
            // Stop existing
            if (audioRef.current) {
                audioRef.current.pause();
            }

            const audio = new Audio(SOUND_URLS[sound]);
            audio.crossOrigin = "anonymous"; // Try to handle CORS if applicable
            audio.onerror = (e) => {
                console.error("Sunrise alarm audio load error:", e);
            };
            audioRef.current = audio;
            audio.volume = 0;
            audio.loop = true;
            
            // Wait for canplaythrough to avoid loading errors
            audio.addEventListener('canplaythrough', () => {
                 const playPromise = audio.play();
                 if (playPromise !== undefined) {
                     playPromise.catch(error => {
                         console.error("Audio playback failed:", error);
                         // Don't toast immediately on minor errors, but log it
                     });
                 }
            }, { once: true });

            // Trigger load
            audio.load();

            // Fade in over 3 seconds (matching visual transition)
            let vol = 0;
            fadeInterval = setInterval(() => {
                if (audio) {
                    vol = Math.min(1, vol + 0.05);
                    audio.volume = vol;
                }
            }, 150);
        } else {
            // Cleanup when preview stops
            if (audioRef.current) {
                const audio = audioRef.current;
                // Quick fade out
                const fadeOut = setInterval(() => {
                    if (audio.volume > 0.1) {
                        audio.volume -= 0.1;
                    } else {
                        audio.pause();
                        clearInterval(fadeOut);
                        if (audioRef.current === audio) {
                            audioRef.current = null;
                        }
                    }
                }, 100);
            }
        }

        return () => {
            if (fadeInterval) clearInterval(fadeInterval);
        };
    }, [isPreviewing]);

    const loadPreferences = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.user_metadata) {
            if (user.user_metadata.myWhy) {
                setMyWhyText(user.user_metadata.myWhy);
            }
            if (user.user_metadata.sunriseAlarm) {
                const prefs = user.user_metadata.sunriseAlarm;
                setIsEnabled(prefs.isEnabled ?? false);
                setTime(prefs.time ?? "07:00");
                setDuration(prefs.duration ?? 30);
                setWarmth(prefs.warmth ?? 50);
                setSound(prefs.sound ?? "birds");
                setUseSuggestedTimes(prefs.useSuggestedTimes ?? true);
                setBedtimeReminder(prefs.bedtimeReminder ?? false);
                setShowMyWhy(prefs.showMyWhy ?? false);
            }
        }
    };

    const savePreferences = async () => {
        try {
            const { error } = await supabase.auth.updateUser({
                data: {
                    sunriseAlarm: { isEnabled, time, duration, warmth, sound, useSuggestedTimes, bedtimeReminder, showMyWhy }
                }
            });
            if (error) throw error;
            window.dispatchEvent(new Event('sunriseAlarmUpdated'));
            toast.success("Alarm settings saved");
            onClose();
        } catch (e) {
            toast.error("Failed to save settings");
        }
    };

    const handleSuggestedToggle = (checked: boolean) => {
        setUseSuggestedTimes(checked);
        if (checked && suggestions) {
            setTime(suggestions.defaultTime);
        }
    };


    const getPreviewGradient = () => {
        // Simple interpolation for preview
        if (warmth < 30) return "linear-gradient(to top, #60a5fa, #c084fc, #3b0764)"; // Cool/Blueish
        if (warmth > 70) return "linear-gradient(to top, #ea580c, #dc2626, #3b0764)"; // Warm/Reddish
        return "linear-gradient(to top, #facc15, #f97316, #3b0764)"; // Neutral/Golden
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md md:max-w-lg lg:max-w-xl bg-[#1e1b4b] text-white border-white/10 max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Sun className="text-orange-400" /> 
                        <span>Sunrise Alarm</span>
                        <TooltipProvider>
                            <Tooltip delayDuration={0} defaultOpen={true}>
                                <TooltipTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-5 w-5 ml-1 text-white/40 hover:text-white hover:bg-white/10 rounded-full p-0">
                                        <Info size={14} />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent className="bg-[#1e1b4b] border-white/20 text-white max-w-[280px] p-3 text-xs leading-relaxed z-[60]">
                                    The Sunrise Alarm will use the mobile phone screen (need to have the Growth Student app installed on the phone and connected to it)
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </DialogTitle>
                    <DialogDescription className="text-white/60">
                        Wake up naturally with a gradually brightening light before your alarm.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-6 space-y-6">
                    {/* Preview Area */}
                    <div className="relative h-48 rounded-xl overflow-hidden border border-white/10 bg-black flex items-center justify-center">
                        <motion.div
                            className="absolute inset-0"
                            style={{ background: getPreviewGradient() }}
                            initial={{ opacity: 0.2, y: 50 }}
                            animate={isPreviewing ? { opacity: 1, y: 0 } : { opacity: 0.2, y: 50 }}
                            transition={{ duration: 3 }}
                        />
                        <div className="relative z-10 text-center px-6 w-full">
                            {showMyWhy && isPreviewing && myWhyText ? (
                                <motion.div 
                                    initial={{ opacity: 0, y: 10 }} 
                                    animate={{ opacity: 1, y: 0 }} 
                                    transition={{ delay: 1 }}
                                    className="space-y-3"
                                >
                                    <div className="text-5xl font-bold font-mono tracking-wider text-white drop-shadow-lg">{time}</div>
                                    <div className="space-y-1">
                                        <h3 className="text-lg md:text-xl font-bold text-white leading-tight drop-shadow-md line-clamp-2">
                                            "{myWhyText}"
                                        </h3>
                                        <p className="text-[10px] text-white/80 uppercase tracking-widest font-medium">Your Purpose</p>
                                    </div>
                                </motion.div>
                            ) : (
                                <>
                                    <div className="text-4xl font-bold font-mono tracking-wider">{time}</div>
                                    <div className="text-sm text-white/50 mt-1">
                                        {isPreviewing ? "Waking up..." : "Alarm Preview"}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Suggested Times Section */}
                    <div className="bg-white/5 rounded-xl p-4 border border-white/10 space-y-4 relative overflow-hidden">
                        
                        {!suggestions ? (
                            <div className="flex flex-col items-center justify-center text-center py-4 space-y-3">
                                <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                                    <Lock className="text-white/40" size={24} />
                                </div>
                                <div>
                                    <h4 className="font-medium text-white">Unlock Suggested Times</h4>
                                    <p className="text-xs text-white/50 mt-1 max-w-[250px] mx-auto">
                                        Discover your chronotype to receive personalized sleep and wake time recommendations.
                                    </p>
                                </div>
                                <Button 
                                    onClick={onOpenAssessment}
                                    variant="outline" 
                                    className="border-white/10 hover:bg-white/10 mt-2 text-white"
                                >
                                    Take Assessment
                                </Button>
                            </div>
                        ) : (
                            <>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h4 className="font-medium text-white flex items-center gap-2">
                                            Suggested Sleep & Wake Times
                                            <TooltipProvider>
                                                <Tooltip delayDuration={0}>
                                                    <TooltipTrigger asChild>
                                                        <Info size={14} className="text-white/40 cursor-help" />
                                                    </TooltipTrigger>
                                                    <TooltipContent className="bg-[#1e1b4b] border-white/20 text-white max-w-[280px] p-3 text-xs leading-relaxed z-[60]">
                                                        These suggestions are based on natural timing preferences and light exposure patterns. They are designed for comfort and routine support, not as medical advice.
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        </h4>
                                        <p className="text-xs text-white/50">Based on your natural rhythm</p>
                                    </div>
                                    <Switch checked={useSuggestedTimes} onCheckedChange={handleSuggestedToggle} />
                                </div>

                                {/* Wake Up Suggestion */}
                                <div className="flex items-start gap-3">
                                    <div className="w-8 h-8 rounded-full bg-orange-500/20 text-orange-400 flex items-center justify-center shrink-0">
                                        <Sun size={16} />
                                    </div>
                                    <div>
                                        <div className="text-sm font-medium text-white">Suggested wake-up window</div>
                                        <div className="text-lg font-bold text-white mt-0.5">{suggestions.wakeWindow}</div>
                                        <div className="text-xs text-white/40 mt-1">This is a suggested window. Choose what feels right for you.</div>
                                    </div>
                                </div>

                                {/* Bedtime Suggestion */}
                                <div className="flex items-start gap-3">
                                    <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                                        <Moon size={16} />
                                    </div>
                                    <div className="flex-1">
                                        <div className="text-sm font-medium text-white">Suggested Bedtime Window</div>
                                        <div className="text-lg font-bold text-white mt-0.5">{bedtimeWindow}</div>
                                        <div className="text-xs text-white/40 mt-1">Consistency matters more than exact timing.</div>
                                    </div>
                                </div>

                                {/* Bedtime Reminder Toggle */}
                                <div className="flex items-center justify-between pl-11">
                                    <div className="space-y-0.5">
                                        <Label className="text-xs flex items-center gap-1.5">
                                            <Bell size={12} className={bedtimeReminder ? "text-indigo-400" : "text-white/40"} /> 
                                            Night Routine Reminder
                                        </Label>
                                        <p className="text-[10px] text-white/40">Notify 30m before bedtime to start routine</p>
                                    </div>
                                    <Switch 
                                        checked={bedtimeReminder} 
                                        onCheckedChange={setBedtimeReminder} 
                                        className="scale-75 origin-right data-[state=checked]:bg-indigo-500"
                                    />
                                </div>
                            </>
                        )}
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                            <Label className="text-base">Enable Alarm</Label>
                            <div className="text-xs text-white/50">Turn on sunrise simulation</div>
                        </div>
                        <Switch checked={isEnabled} onCheckedChange={setIsEnabled} />
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                            <Label className="text-base flex items-center gap-2">
                                Show My Why
                                {myWhyText && <Target size={14} className="text-orange-400" />}
                            </Label>
                            <div className="text-xs text-white/50">
                                {myWhyText ? "Display your motivation during wake up" : "Set your 'Why' in the Tools menu first"}
                            </div>
                        </div>
                        <Switch checked={showMyWhy} onCheckedChange={setShowMyWhy} disabled={!myWhyText} />
                    </div>

                    <div className="grid gap-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="time" className="text-right">Time</Label>
                            <div className="col-span-3">
                                <input
                                    type="time"
                                    id="time"
                                    value={time}
                                    onChange={(e) => setTime(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 rounded-md px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                                />
                            </div>
                        </div>
                        
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right">Duration</Label>
                            <div className="col-span-3 flex gap-2">
                                {[20, 30, 45, 60].map((m) => (
                                    <button
                                        key={m}
                                        onClick={() => setDuration(m)}
                                        className={`flex-1 py-2 text-xs rounded-md border ${
                                            duration === m
                                                ? 'bg-orange-500/20 border-orange-500 text-orange-200'
                                                : 'bg-white/5 border-white/10 hover:bg-white/10'
                                        }`}
                                    >
                                        {m}m
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right">Light Warmth</Label>
                            <div className="col-span-3 space-y-2">
                                <Slider 
                                    value={[warmth]} 
                                    onValueChange={(val) => setWarmth(val[0])} 
                                    max={100} 
                                    step={1}
                                    className="[&_[data-slot=slider-range]]:bg-gradient-to-r [&_[data-slot=slider-range]]:from-blue-400 [&_[data-slot=slider-range]]:via-yellow-400 [&_[data-slot=slider-range]]:to-red-500"
                                />
                                <div className="flex justify-between text-[10px] text-white/40 px-1">
                                    <span>Cool White</span>
                                    <span>Warm Orange</span>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right">Sound</Label>
                            <div className="col-span-3">
                                <Select value={sound} onValueChange={setSound}>
                                    <SelectTrigger className="w-full bg-white/5 border-white/10 text-white">
                                        <SelectValue placeholder="Select sound" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-[#2e2b5b] border-white/10 text-white">
                                        <SelectItem value="birds">Forest Birds</SelectItem>
                                        <SelectItem value="ocean">Ocean Waves</SelectItem>
                                        <SelectItem value="rain">Soft Rain</SelectItem>
                                        <SelectItem value="fireplace">Cozy Fireplace</SelectItem>
                                        <SelectItem value="stream">Flowing Stream</SelectItem>
                                        <SelectItem value="none">No Sound</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>

                    <Button 
                        variant="outline" 
                        className="w-full border-white/10 bg-transparent hover:bg-white/5 text-white"
                        onClick={() => {
                            setIsPreviewing(true);
                            setTimeout(() => setIsPreviewing(false), 4000);
                        }}
                    >
                        <Sun className="mr-2 h-4 w-4" /> Preview Effect
                    </Button>
                </div>

                <DialogFooter>
                    <Button variant="ghost" onClick={onClose} className="hover:bg-white/10 text-white">Cancel</Button>
                    <Button onClick={savePreferences} className="bg-orange-600 hover:bg-orange-700 text-white">Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}