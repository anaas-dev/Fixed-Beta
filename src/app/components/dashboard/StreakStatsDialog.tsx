import { Flame, Trophy, Calendar as CalendarIcon, Target, Moon, BookOpen, GraduationCap, Medal, Star, Zap } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { cn } from '../ui/utils';
import { Button } from '../ui/button';
import { useTheme } from '../../context/ThemeContext';

interface StreakStatsDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  streak: number;
}

interface AchievementTier {
    title: string;
    description: string;
    target: number;
}

interface AchievementCategory {
    id: string;
    icon: any;
    baseColor: string;
    tiers: AchievementTier[];
}

export function StreakStatsDialog({ isOpen, onOpenChange, streak }: StreakStatsDialogProps) {
  const { isDarkTheme } = useTheme();

  // Mock progress data - in a real app this would come from a database/context
  const progressData: Record<string, number> = {
    streak: streak,
    morning: 1, // Corresponds to Early Bird
    focus: 3,
    flashcards: 12,
    notes: 4,
    quizzes: 2,
    night: 0,
    weekend: 0
  };

  const achievementCategories: AchievementCategory[] = [
    {
        id: 'streak',
        icon: Flame,
        colorClass: 'bg-orange-500',
        tiers: [
            { title: '7 Day Streak', description: 'Study for 7 days in a row', target: 7 },
            { title: '30 Day Streak', description: 'Study for 30 days in a row', target: 30 },
            { title: '100 Day Streak', description: 'Study for 100 days in a row', target: 100 },
        ]
    },
    {
        id: 'morning',
        icon: CalendarIcon,
        colorClass: 'bg-amber-500',
        tiers: [
            { title: 'Early Bird', description: 'Complete a session before 8AM', target: 1 },
            { title: 'Morning Person', description: 'Complete 5 sessions before 8AM', target: 5 },
            { title: 'Dawn Patrol', description: 'Complete 20 sessions before 8AM', target: 20 },
        ]
    },
    {
        id: 'focus',
        icon: Target,
        colorClass: 'bg-blue-500',
        tiers: [
            { title: 'Focus Master I', description: 'Complete 10 Pomodoro sessions', target: 10 },
            { title: 'Focus Master II', description: 'Complete 50 Pomodoro sessions', target: 50 },
            { title: 'Focus Master III', description: 'Complete 100 Pomodoro sessions', target: 100 },
        ]
    },
    {
        id: 'flashcards',
        icon: Trophy,
        colorClass: 'bg-purple-500',
        tiers: [
            { title: 'Knowledge Hunter I', description: 'Create 20 flashcards', target: 20 },
            { title: 'Knowledge Hunter II', description: 'Create 100 flashcards', target: 100 },
            { title: 'Knowledge Hunter III', description: 'Create 500 flashcards', target: 500 },
        ]
    },
    {
        id: 'night',
        icon: Moon,
        colorClass: 'bg-indigo-500',
        tiers: [
            { title: 'Night Owl I', description: 'Complete a session after 10PM', target: 1 },
            { title: 'Night Owl II', description: 'Complete 10 sessions after 10PM', target: 10 },
        ]
    },
    {
        id: 'notes',
        icon: BookOpen,
        colorClass: 'bg-pink-500',
        tiers: [
            { title: 'Note Taker I', description: 'Create 10 study notes', target: 10 },
            { title: 'Note Taker II', description: 'Create 50 study notes', target: 50 },
        ]
    },
    {
        id: 'quizzes',
        icon: GraduationCap,
        colorClass: 'bg-emerald-500',
        tiers: [
            { title: 'Quiz Whiz I', description: 'Score 100% on 5 quizzes', target: 5 },
            { title: 'Quiz Whiz II', description: 'Score 100% on 25 quizzes', target: 25 },
        ]
    }
  ];

  // Process achievements to display
  // Logic: Show all completed tiers + the next uncompleted tier
  const visibleAchievements = achievementCategories.flatMap(category => {
      const currentProgress = progressData[category.id] || 0;
      
      const categoryAchievements = category.tiers.map((tier, index) => ({
          ...tier,
          id: `${category.id}-${index}`,
          icon: category.icon,
          progress: currentProgress,
          completed: currentProgress >= tier.target,
          total: tier.target,
          colorClass: category.colorClass
      }));

      // Find the first uncompleted achievement
      const nextUncompletedIndex = categoryAchievements.findIndex(a => !a.completed);
      
      if (nextUncompletedIndex === -1) {
          // All completed, show all
          return categoryAchievements;
      } else {
          // Show all completed ones + the first uncompleted one
          return categoryAchievements.slice(0, nextUncompletedIndex + 1);
      }
  });

  const weekDays = [
    { day: 'M', completed: true },
    { day: 'T', completed: true },
    { day: 'W', completed: true },
    { day: 'T', completed: true },
    { day: 'F', completed: false, current: true },
    { day: 'S', completed: false },
    { day: 'S', completed: false },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className={cn(
        "max-w-md border-0 p-0 overflow-hidden rounded-3xl max-h-[85vh] flex flex-col",
        "bg-[#1e1b4b]/90 backdrop-blur-xl text-white border border-white/10 shadow-2xl shadow-purple-900/40"
      )}>
        <div className="relative p-6 pb-8 overflow-y-auto custom-scrollbar">
            <DialogHeader className="relative z-10 flex flex-row items-center justify-between mb-8">
                <div>
                    <DialogTitle className="text-xl font-bold flex items-center gap-2 text-white">
                        <Flame className="text-orange-500 fill-orange-500" size={24} />
                        Streak Statistics
                    </DialogTitle>
                    <DialogDescription className="text-sm mt-1 text-white/40">
                        Track your daily learning progress
                    </DialogDescription>
                </div>
            </DialogHeader>

            <div className="relative z-10 space-y-10">
                {/* Main Streak Display */}
                <div className="text-center">
                    <div className="relative inline-block">
                        <div className="absolute inset-0 bg-orange-500 blur-3xl opacity-20 rounded-full" />
                        <div className="w-32 h-32 bg-gradient-to-b from-orange-400 to-orange-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-orange-500/30 relative z-10">
                            <Flame size={64} className="text-white fill-white drop-shadow-md" />
                        </div>
                    </div>
                    <h2 className="text-4xl font-bold mb-2 text-white">{streak} Days</h2>
                    <p className="font-medium text-white/40">Current Streak</p>
                </div>

                {/* Weekly Progress */}
                <div>
                    <h3 className="font-semibold mb-4 flex items-center gap-2 text-sm uppercase tracking-wide text-white/40">
                        <CalendarIcon size={16} />
                        This Week
                    </h3>
                    <div className="flex justify-between items-center px-2">
                        {weekDays.map((d, i) => (
                            <div key={i} className="flex flex-col items-center gap-2">
                                <div className={cn(
                                    "w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all",
                                    d.completed ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20" :
                                    "bg-white/5 border-2 border-white/10 text-white/20"
                                )}>
                                    {d.completed ? <Flame size={16} className="fill-white" /> : null}
                                </div>
                                <span className={cn(
                                    "text-xs font-bold",
                                    d.current ? "text-white" : "text-white/30"
                                )}>{d.day}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Achievements */}
                <div>
                    <h3 className="font-semibold mb-4 flex items-center gap-2 text-sm uppercase tracking-wide text-white/40">
                        <Trophy size={16} />
                        Achievements
                    </h3>
                    <div className="space-y-4">
                        {visibleAchievements.map((achievement) => (
                            <div key={achievement.id} className="flex items-center gap-4">
                                <div className={cn(
                                    "w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-sm",
                                    achievement.completed 
                                        ? cn(achievement.colorClass, "text-white shadow-[0_0_15px_rgba(255,255,255,0.2)]")
                                        : "bg-white/5 text-white/40"
                                )}>
                                    <achievement.icon size={24} className={achievement.completed ? "fill-white/20" : ""} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between mb-1">
                                        <h4 className="font-bold text-white">
                                            {achievement.title}
                                        </h4>
                                        {achievement.completed && (
                                            <span className={cn(
                                                "text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider",
                                                "bg-green-500/20 text-green-400"
                                            )}>
                                                Completed
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs truncate mb-2 text-white/40">{achievement.description}</p>
                                    
                                    {!achievement.completed && (
                                        <div className="h-1.5 w-full rounded-full overflow-hidden bg-white/5">
                                            <div 
                                                className="h-full bg-purple-600 rounded-full transition-all duration-1000"
                                                style={{ width: `${Math.min(100, (achievement.progress / achievement.total) * 100)}%` }}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                
                <Button 
                    onClick={() => onOpenChange(false)} 
                    className={cn(
                        "w-full font-bold h-14 rounded-2xl shadow-sm text-lg border",
                        "bg-gradient-to-r from-[#d946ef] to-[#8b5cf6] text-white hover:opacity-90 border-transparent shadow-lg shadow-purple-500/20"
                    )}
                >
                    Keep it up!
                </Button>
            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}