import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { Switch } from "../ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Slider } from "../ui/slider";
import { Book, Shuffle, Users, Music, Timer, Sun, Moon, Sunrise, Zap } from "lucide-react";
import { useUserPreferences } from "../../context/UserPreferencesContext";
import { useTheme } from "../../context/ThemeContext";
import { asset_01201027e035bf5e9f5853f4239e5167a5e69c66 as preferencesBg } from '@/assets/images';
import { useEffect } from "react";

interface StudyPreferencesDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onConfigurePath: () => void;
  onConfigureMode: () => void;
}

export function StudyPreferencesDialog({ isOpen, onOpenChange, onConfigurePath, onConfigureMode }: StudyPreferencesDialogProps) {
  const { isDarkTheme } = useTheme();
  const { preferences, updatePreferences } = useUserPreferences();

  // Apply Chronotype Logic
  const handleChronotypeChange = (type: 'lion' | 'bear' | 'wolf' | 'dolphin') => {
      // Logic for Chronotype defaults
      // Lion (Early Riser): Deep Focus, Long Sessions
      // Bear (Normal): Balanced, Medium Sessions
      // Wolf (Night Owl): Motivation -> Focus, Long Sessions
      // Dolphin (Erratic): Short bursts, High Focus
      
      let duration = 25;
      let mood = 50;

      switch(type) {
          case 'lion': 
              duration = 60; 
              mood = 100; // Deep Focus
              break;
          case 'bear': 
              duration = 45; 
              mood = 50; // Balanced
              break;
          case 'wolf': 
              duration = 60; 
              mood = 20; // Needs motivation to start
              break;
          case 'dolphin': 
              duration = 15; 
              mood = 80; // Anxious/High Focus
              break;
      }

      updatePreferences({
          chronotype: type,
          enableChronotypeAutomation: true,
          // Auto-enable features
          autoStartFocusMusic: true,
          autoStartPomodoro: true,
          // Apply settings
          defaultPomodoroDuration: duration,
          focusMusicMood: mood
      });
  };

  const CHRONOTYPES = [
      { id: 'lion', label: 'Lion', desc: 'Early riser, peak focus in morning', icon: Sunrise },
      { id: 'bear', label: 'Bear', desc: 'Follows solar cycle, steady energy', icon: Sun },
      { id: 'wolf', label: 'Wolf', desc: 'Night owl, peak energy late', icon: Moon },
      { id: 'dolphin', label: 'Dolphin', desc: 'Light sleeper, erratic energy bursts', icon: Zap },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent 
        className={`${isDarkTheme ? "bg-[#2e1a47] border-white/10 text-white" : "bg-white text-slate-900"} max-w-2xl gap-6 max-h-[90vh] overflow-y-auto`}
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Study Preferences</DialogTitle>
          <DialogDescription className={isDarkTheme ? "text-white/60" : "text-slate-500"}>
            Customize automation and settings for when you <span className="font-bold text-white">Start Practice</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Learning Path */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between ${isDarkTheme ? "bg-[#3d2757]/60 border-white/10" : "bg-slate-50 border-slate-100"}`}>
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-xl ${isDarkTheme ? "bg-white/5 text-white" : "bg-slate-200 text-slate-700"}`}>
                <Book size={20} />
              </div>
              <div>
                <h3 className="font-bold text-base">Learning Path</h3>
                <p className={`text-sm ${isDarkTheme ? "text-white/60" : "text-slate-500"}`}>Customize your learning journey methodology</p>
              </div>
            </div>
            <Button 
                onClick={() => {
                    onOpenChange(false);
                    onConfigurePath();
                }} 
                className="bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-bold rounded-xl"
            >
              Configure Path
            </Button>
          </div>

          {/* Practice Mode */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between ${isDarkTheme ? "bg-[#3d2757]/60 border-white/10" : "bg-slate-50 border-slate-100"}`}>
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-xl ${isDarkTheme ? "bg-white/5 text-white" : "bg-slate-200 text-slate-700"}`}>
                <Shuffle size={20} />
              </div>
              <div>
                <h3 className="font-bold text-base">Practice Mode</h3>
                <p className={`text-sm ${isDarkTheme ? "text-white/60" : "text-slate-500"}`}>Choose between interleaved or subject-based practice</p>
              </div>
            </div>
            <Button 
                onClick={() => {
                    onOpenChange(false);
                    onConfigureMode();
                }}
                className="bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-bold rounded-xl"
            >
              Configure Mode
            </Button>
          </div>

          {/* Automation */}
          <div className={`p-6 rounded-3xl border space-y-8 ${isDarkTheme ? "bg-[#3d2757]/60 border-white/10" : "bg-slate-50 border-slate-100"}`}>
            <h3 className="font-bold text-base">Automation</h3>

            {/* Chronotype Automation */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h4 className="font-bold text-sm mb-1">Chronotype Optimization</h4>
                        <p className={`text-sm ${isDarkTheme ? "text-white/60" : "text-slate-500"}`}>
                            Smartly configure music and timer based on your energy rhythm
                        </p>
                    </div>
                    <Switch 
                        checked={preferences.enableChronotypeAutomation} 
                        onCheckedChange={(checked) => {
                            // If turning ON, apply the logic for the current chronotype if it exists
                            if (checked && preferences.chronotype) {
                                handleChronotypeChange(preferences.chronotype);
                            } else {
                                updatePreferences({ enableChronotypeAutomation: checked });
                            }
                        }} 
                    />
                </div>

                {preferences.enableChronotypeAutomation && (
                    <div className={`pl-4 border-l-2 ml-1 ${isDarkTheme ? "border-white/10" : "border-slate-200"} space-y-3`}>
                        <div>
                             <div className="text-sm font-bold">My Chronotype</div>
                             <p className={`text-xs ${isDarkTheme ? "text-white/40" : "text-slate-400"}`}>
                                 {preferences.chronotype ? "Discovered via Wellbeing Assessment" : "Take the assessment in Wellbeing to discover"}
                             </p>
                        </div>
                        
                        {preferences.chronotype ? (
                            <div className="grid grid-cols-1">
                                {CHRONOTYPES.filter(t => t.id === preferences.chronotype).map((type) => {
                                    const Icon = type.icon;
                                    return (
                                        <div
                                            key={type.id}
                                            className={`p-4 rounded-xl border flex items-center gap-4 transition-all ${
                                                isDarkTheme 
                                                    ? "bg-[#8b5cf6]/20 border-[#8b5cf6] text-white" 
                                                    : "bg-[#8b5cf6]/10 border-[#8b5cf6] text-slate-900"
                                            }`}
                                        >
                                            <div className={`p-3 rounded-full ${isDarkTheme ? "bg-[#8b5cf6] text-white" : "bg-[#8b5cf6] text-white"}`}>
                                                <Icon size={24} />
                                            </div>
                                            <div>
                                                <div className="font-bold text-base flex items-center gap-2">
                                                    {type.label}
                                                    <span className="text-[10px] uppercase tracking-wider bg-[#8b5cf6] text-white px-2 py-0.5 rounded-full">Discovered</span>
                                                </div>
                                                <p className={`text-sm ${isDarkTheme ? "text-white/70" : "text-slate-600"}`}>
                                                    {type.desc}
                                                </p>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        ) : (
                             <div className={`p-4 rounded-xl border border-dashed text-center ${isDarkTheme ? "border-white/20 bg-white/5" : "border-slate-300 bg-slate-50"}`}>
                                 <p className={`text-sm mb-2 ${isDarkTheme ? "text-white/60" : "text-slate-500"}`}>
                                     You haven't taken the assessment yet.
                                 </p>
                                 <p className="text-xs text-[#8b5cf6] font-bold">
                                     Go to Wellbeing &gt; Chronotype to discover yours.
                                 </p>
                             </div>
                        )}
                    </div>
                )}
            </div>
            
            <div className={`h-px w-full ${isDarkTheme ? "bg-white/10" : "bg-slate-200"}`}></div>

            {/* Auto-launch Focus Session */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h4 className="font-bold text-sm mb-1">Auto-launch Focus Session</h4>
                        <p className={`text-sm ${isDarkTheme ? "text-white/60" : "text-slate-500"}`}>Automatically open Focus Together when starting practice from Home</p>
                    </div>
                    <Switch 
                        checked={preferences.autoLaunchFocusSession} 
                        onCheckedChange={(checked) => updatePreferences({ autoLaunchFocusSession: checked })} 
                    />
                </div>
                
                {preferences.autoLaunchFocusSession && (
                    <div className={`pl-4 border-l-2 ml-1 ${isDarkTheme ? "border-white/10" : "border-slate-200"} space-y-2`}>
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-sm font-bold">Session Mode</div>
                                <p className={`text-xs ${isDarkTheme ? "text-white/40" : "text-slate-400"}`}>Default mode for auto-launched sessions</p>
                            </div>
                            <Select 
                                value={preferences.autoLaunchFocusSessionMode} 
                                onValueChange={(v: any) => updatePreferences({ autoLaunchFocusSessionMode: v })}
                            >
                                <SelectTrigger className="w-[180px] h-9 bg-white/5 border-white/10 text-white">
                                    <SelectValue placeholder="Select mode" />
                                </SelectTrigger>
                                <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                    <SelectItem value="silent">Silent Focus</SelectItem>
                                    <SelectItem value="talk">Community Room</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                )}
            </div>

            {/* Auto-start Focus Music */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h4 className="font-bold text-sm mb-1">Auto-start Focus Music</h4>
                        <p className={`text-sm ${isDarkTheme ? "text-white/60" : "text-slate-500"}`}>Automatically play music when starting practice</p>
                    </div>
                    <Switch 
                        checked={preferences.autoStartFocusMusic} 
                        onCheckedChange={(checked) => updatePreferences({ autoStartFocusMusic: checked })} 
                    />
                </div>

                {preferences.autoStartFocusMusic && (
                    <div className={`pl-4 border-l-2 ml-1 ${isDarkTheme ? "border-white/10" : "border-slate-200"} space-y-3`}>
                        <div>
                            <div className="text-sm font-bold">Music Mood</div>
                            <p className={`text-xs ${isDarkTheme ? "text-white/40" : "text-slate-400"}`}>Balance between motivation and deep focus</p>
                        </div>
                        <div className="flex items-center gap-4">
                            <span className="text-xs font-bold text-pink-500 tracking-wider">MOTIVATION</span>
                            <Slider 
                                value={[preferences.focusMusicMood]} 
                                onValueChange={(vals) => updatePreferences({ focusMusicMood: vals[0] })}
                                max={100}
                                step={1}
                                className="flex-1"
                            />
                            <span className="text-xs font-bold text-blue-400 tracking-wider">FOCUS</span>
                        </div>
                    </div>
                )}
            </div>

            {/* Auto-start Pomodoro */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h4 className="font-bold text-sm mb-1">Auto-start Pomodoro</h4>
                        <p className={`text-sm ${isDarkTheme ? "text-white/60" : "text-slate-500"}`}>Automatically start a timer when beginning practice</p>
                    </div>
                    <Switch 
                        checked={preferences.autoStartPomodoro} 
                        onCheckedChange={(checked) => updatePreferences({ autoStartPomodoro: checked })} 
                    />
                </div>

                {preferences.autoStartPomodoro && (
                    <div className={`pl-4 border-l-2 ml-1 ${isDarkTheme ? "border-white/10" : "border-slate-200"} space-y-2`}>
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-sm font-bold">Timer Duration</div>
                                <p className={`text-xs ${isDarkTheme ? "text-white/40" : "text-slate-400"}`}>Default length for auto-started sessions</p>
                            </div>
                            <Select 
                                value={String(preferences.defaultPomodoroDuration)} 
                                onValueChange={(v) => updatePreferences({ defaultPomodoroDuration: parseInt(v) })}
                            >
                                <SelectTrigger className="w-[180px] h-9 bg-white/5 border-white/10 text-white">
                                    <SelectValue placeholder="Select duration" />
                                </SelectTrigger>
                                <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                    <SelectItem value="15">15 min</SelectItem>
                                    <SelectItem value="25">25 min</SelectItem>
                                    <SelectItem value="45">45 min</SelectItem>
                                    <SelectItem value="60">60 min</SelectItem>
                                    <SelectItem value="90">90 min</SelectItem>
                                    <SelectItem value="120">120 min</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                )}
            </div>

          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}