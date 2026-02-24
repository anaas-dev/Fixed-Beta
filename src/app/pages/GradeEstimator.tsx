import { useState, useMemo } from 'react';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { ArrowLeft, Target, Percent, CircleAlert, Hash, GraduationCap } from 'lucide-react';
import { Input } from "../components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import clsx from 'clsx';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';
import { SupportModal } from '../components/dashboard/SupportModal';
import { SupportPopup } from '../components/dashboard/SupportPopup';
import { Header } from '../components/dashboard/Header';

interface GradeEstimatorProps {
  onNavigate: (page: string) => void;
  onAddClick?: () => void;
  onClockClick?: () => void;
  onProfileClick?: () => void;
  onFocusSessionClick?: () => void;
}

type GradingSystem = 'Percentage' | 'Letter Grades' | '20-Point';

const GRADE_POINTS: Record<string, number> = {
  'A': 4.0,
  'A-': 3.7,
  'B+': 3.3,
  'B': 3.0,
  'B-': 2.7,
  'C+': 2.3,
  'C': 2.0,
  'C-': 1.7,
  'D+': 1.3,
  'D': 1.0,
  'F': 0.0,
};

export default function GradeEstimator({ onNavigate, onAddClick, onClockClick, onProfileClick, onFocusSessionClick }: GradeEstimatorProps) {
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);

  const [system, setSystem] = useState<GradingSystem>('Percentage');
  const [currentGrade, setCurrentGrade] = useState('');
  const [desiredGrade, setDesiredGrade] = useState('');
  const [finalWeight, setFinalWeight] = useState('');

  const handleSystemChange = (newSystem: GradingSystem) => {
    setSystem(newSystem);
    setCurrentGrade('');
    setDesiredGrade('');
    // We can keep finalWeight as it's always percentage
  };

  const result = useMemo(() => {
    let current = 0;
    let desired = 0;

    if (system === 'Letter Grades') {
        current = GRADE_POINTS[currentGrade];
        desired = GRADE_POINTS[desiredGrade];
    } else {
        current = parseFloat(currentGrade);
        desired = parseFloat(desiredGrade);
    }

    const weight = parseFloat(finalWeight);

    // Check for valid numbers
    // 0 is valid for all systems
    if (isNaN(current) || isNaN(desired) || isNaN(weight) || weight <= 0 || weight >= 100) {
      return null;
    }

    const weightDecimal = weight / 100;
    const currentTermWeight = 1 - weightDecimal;
    
    // Formula: Desired = (Current * CurrentTermWeight) + (Final * FinalWeight)
    // Final = (Desired - (Current * CurrentTermWeight)) / FinalWeight
    
    const requiredFinal = (desired - (current * currentTermWeight)) / weightDecimal;

    return requiredFinal;
  }, [currentGrade, desiredGrade, finalWeight, system]);

  const getResultColor = (score: number) => {
    if (system === 'Percentage') {
        if (score > 100) return 'text-red-400';
        if (score > 90) return 'text-purple-400';
        if (score > 80) return 'text-blue-400';
        if (score > 70) return 'text-yellow-400';
        return 'text-green-400';
    } else if (system === '20-Point') {
        if (score > 20) return 'text-red-400';
        if (score >= 16) return 'text-purple-400';
        if (score >= 14) return 'text-blue-400';
        if (score >= 10) return 'text-yellow-400';
        return 'text-green-400'; // < 10 but > 0 means achievable? or maybe failure? 
        // usually <10 is failing in 20-point, but here green means "easy" in previous logic
        // let's stick to "green" meaning "low score needed" which is good for the user
    } else {
        // Letter Grades (4.0 scale)
        if (score > 4.0) return 'text-red-400'; // Need > 4.0
        if (score >= 3.7) return 'text-purple-400'; // A- or A
        if (score >= 3.0) return 'text-blue-400'; // B range
        if (score >= 2.0) return 'text-yellow-400'; // C range
        return 'text-green-400';
    }
  };

  const getResultMessage = (score: number) => {
    if (system === 'Percentage') {
        if (score > 100) return 'You would need extra credit to achieve this grade.';
        if (score > 95) return 'You need a near-perfect score. Study hard!';
        if (score > 85) return 'This is achievable with consistent study.';
        if (score > 70) return 'You are in a good position to achieve this.';
        if (score <= 0) return 'You can achieve this without taking the final!';
        return 'You should be able to achieve this easily.';
    } else if (system === '20-Point') {
        if (score > 20) return 'You would need extra credit/bonus points.';
        if (score >= 18) return 'You need a near-perfect score.';
        if (score >= 14) return 'This is achievable with consistent study.';
        if (score >= 10) return 'You are in a good position to achieve this.';
        if (score <= 0) return 'You have already secured this grade!';
        return 'You should be able to achieve this easily.';
    } else {
         // Letter Grades
         if (score > 4.0) return 'You would need extra credit/bonus points.';
         if (score > 3.7) return 'You need an A or A- on the final.';
         if (score > 3.0) return 'You need a B range grade on the final.';
         if (score <= 0) return 'You have already secured this grade!';
         return 'This is the GPA/Point score you need on the final.';
    }
  };

  const getClosestLetterGrade = (score: number) => {
      if (score > 4.0) return 'A+'; 
      if (score < 0) return 'F'; // or "None"
      
      const entries = Object.entries(GRADE_POINTS).sort((a, b) => b[1] - a[1]);
      // Find closest
      let closest = entries[0];
      let minDiff = Math.abs(score - closest[1]);
      
      for (const [grade, points] of entries) {
          const diff = Math.abs(score - points);
          if (diff < minDiff) {
              minDiff = diff;
              closest = [grade, points];
          }
      }
      return closest[0];
  }

  return (
    <div className={`min-h-screen text-white font-sans selection:bg-purple-500/30 transition-colors duration-500`}>
      {/* Background is now global in App.tsx via AnimatedBackground component */}

      {/* Sidebar */}
      <Sidebar 
        currentPage="Tools" 
        onNavigate={onNavigate} 
        onSupportClick={() => setIsSupportPopupOpen(true)}
      />

      {/* Main Content */}
      <main className={`relative z-1 min-h-screen transition-all duration-300 ${isCollapsed ? 'pl-20' : 'pl-64'}`}>
        <div className="p-8 max-w-[1000px] mx-auto">
          <div className="flex items-center justify-between mb-8">
             <div className="flex items-center gap-4">
                 <button 
                    onClick={() => onNavigate('Tools')}
                    className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                 >
                    <ArrowLeft size={24} />
                 </button>
                 <div>
                    <h1 className="text-3xl font-bold text-white mb-1">Grade Estimator</h1>
                    <p className="text-white/60">Calculate what you need on your final exam</p>
                 </div>
             </div>
             <div className="[&>div]:mb-0">
               <Header 
                   showGreeting={false} 
                   onAddClick={onAddClick}
                   onClockClick={onClockClick}
                   onWellbeingClick={() => onNavigate('Wellbeing')}
                   onProfileClick={onProfileClick}
                   onFocusSessionClick={onFocusSessionClick}
               />
             </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Input Section */}
            <div className="lg:col-span-2 bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-8 shadow-xl space-y-6">
                
                {/* System Toggle */}
                <div className="flex justify-end">
                    <div className="inline-flex bg-white/5 rounded-lg p-1">
                        <button 
                            onClick={() => handleSystemChange('Letter Grades')}
                            className={clsx("px-3 py-1.5 rounded-md text-xs font-bold transition-all", system === 'Letter Grades' ? "bg-purple-500 text-white shadow-lg" : "text-white/40 hover:text-white")}
                        >
                            Letter Grades
                        </button>
                        <button 
                            onClick={() => handleSystemChange('Percentage')}
                            className={clsx("px-3 py-1.5 rounded-md text-xs font-bold transition-all", system === 'Percentage' ? "bg-purple-500 text-white shadow-lg" : "text-white/40 hover:text-white")}
                        >
                            Percentage
                        </button>
                        <button 
                            onClick={() => handleSystemChange('20-Point')}
                            className={clsx("px-3 py-1.5 rounded-md text-xs font-bold transition-all", system === '20-Point' ? "bg-purple-500 text-white shadow-lg" : "text-white/40 hover:text-white")}
                        >
                            20-Point
                        </button>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/80">
                            Current Grade 
                            {system === 'Percentage' && ' (%)'}
                            {system === '20-Point' && ' (0-20)'}
                            {system === 'Letter Grades' && ' (Letter)'}
                        </label>
                        <div className="relative">
                            {system === 'Letter Grades' ? (
                                <Select value={currentGrade} onValueChange={setCurrentGrade}>
                                    <SelectTrigger className="bg-white/5 border-white/10 text-white h-12 pl-4 pr-4 text-lg focus:border-purple-500/50 transition-colors w-full">
                                        <SelectValue placeholder="Select Grade" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-[#1e1b4b] border-white/10 text-white max-h-[200px]">
                                        {Object.entries(GRADE_POINTS).map(([grade, points]) => (
                                            <SelectItem key={grade} value={grade} className="focus:bg-white/10 focus:text-white">
                                                {grade} ({points})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            ) : (
                                <>
                                    <Input 
                                        type="number"
                                        value={currentGrade}
                                        onChange={(e) => setCurrentGrade(e.target.value)}
                                        placeholder={system === 'Percentage' ? "e.g., 85" : "e.g., 14"}
                                        className="bg-white/5 border-white/10 text-white h-12 pl-4 pr-10 text-lg focus:border-purple-500/50 transition-colors"
                                    />
                                    {system === 'Percentage' ? (
                                        <Percent size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40" />
                                    ) : (
                                        <Hash size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40" />
                                    )}
                                </>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/80">
                            Desired Course Grade
                            {system === 'Percentage' && ' (%)'}
                            {system === '20-Point' && ' (0-20)'}
                            {system === 'Letter Grades' && ' (Letter)'}
                        </label>
                        <div className="relative">
                            {system === 'Letter Grades' ? (
                                <Select value={desiredGrade} onValueChange={setDesiredGrade}>
                                    <SelectTrigger className="bg-white/5 border-white/10 text-white h-12 pl-4 pr-4 text-lg focus:border-purple-500/50 transition-colors w-full">
                                        <SelectValue placeholder="Select Grade" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-[#1e1b4b] border-white/10 text-white max-h-[200px]">
                                        {Object.entries(GRADE_POINTS).map(([grade, points]) => (
                                            <SelectItem key={grade} value={grade} className="focus:bg-white/10 focus:text-white">
                                                {grade} ({points})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            ) : (
                                <>
                                    <Input 
                                        type="number"
                                        value={desiredGrade}
                                        onChange={(e) => setDesiredGrade(e.target.value)}
                                        placeholder={system === 'Percentage' ? "e.g., 90" : "e.g., 16"}
                                        className="bg-white/5 border-white/10 text-white h-12 pl-4 pr-10 text-lg focus:border-purple-500/50 transition-colors"
                                    />
                                    {system === 'Percentage' ? (
                                        <Percent size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40" />
                                    ) : (
                                        <Hash size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40" />
                                    )}
                                </>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/80">Final Exam Weight (%)</label>
                        <div className="relative">
                            <Input 
                                type="number"
                                value={finalWeight}
                                onChange={(e) => setFinalWeight(e.target.value)}
                                placeholder="e.g., 30"
                                className="bg-white/5 border-white/10 text-white h-12 pl-4 pr-10 text-lg focus:border-purple-500/50 transition-colors"
                            />
                            <Percent size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40" />
                        </div>
                        <p className="text-xs text-white/40 mt-1">Usually listed in your course syllabus</p>
                    </div>
                </div>
            </div>

            {/* Result Section */}
            <div className="space-y-6">
                <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-8 flex flex-col items-center justify-center text-center shadow-xl relative overflow-hidden h-full min-h-[300px]">
                    <div className="absolute top-0 right-0 p-32 bg-purple-500/10 blur-[80px] rounded-full pointer-events-none"></div>
                    
                    <div className="relative z-10 w-full">
                        <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-6">
                            {system === 'Letter Grades' ? (
                                <GraduationCap size={32} className="text-purple-400" />
                            ) : (
                                <Target size={32} className="text-purple-400" />
                            )}
                        </div>
                        
                        {result !== null ? (
                            <>
                                <p className="text-white/60 mb-2 font-medium">You need to score</p>
                                <h2 className={clsx("text-6xl font-bold mb-4 tracking-tight", getResultColor(result))}>
                                    {result <= 0 ? '0' : result.toFixed(system === 'Percentage' ? 1 : 2)}
                                    <span className="text-3xl ml-1">
                                        {system === 'Percentage' ? '%' : ''}
                                        {system === '20-Point' ? '/20' : ''}
                                    </span>
                                </h2>
                                
                                {system === 'Letter Grades' && result > 0 && result <= 4.3 && (
                                     <p className="text-white/60 mb-4 text-sm">
                                         Roughly equivalent to <span className="text-white font-bold">{getClosestLetterGrade(result)}</span>
                                     </p>
                                )}

                                <div className={clsx("p-3 rounded-xl border text-sm", 
                                    (system === 'Percentage' && result > 100) || (system === '20-Point' && result > 20) || (system === 'Letter Grades' && result > 4.0)
                                        ? "bg-red-500/10 border-red-500/20 text-red-200" 
                                        : "bg-white/5 border-white/10 text-white/80"
                                )}>
                                    <div className="flex gap-2 items-start justify-center">
                                        {((system === 'Percentage' && result > 100) || (system === '20-Point' && result > 20) || (system === 'Letter Grades' && result > 4.0)) && <CircleAlert size={16} className="mt-0.5 shrink-0" />}
                                        <p>{getResultMessage(result)}</p>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="text-white/40">
                                <p className="mb-2">Enter your grades to calculate the required score</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
          </div>
        </div>

        {/* Floating Action Button (Support/Chat) */}
        <div className="fixed bottom-8 right-8 z-50">
            <button 
                onClick={() => setIsChatbotOpen(true)}
                className="w-14 h-14 rounded-full bg-gradient-to-br from-[#d946ef] to-[#8b5cf6] flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-purple-500/30 hover:scale-110 transition-transform overflow-hidden p-2"
            >
                <img src={logoImage} alt="Logo" className="w-full h-full object-contain" />
            </button>
        </div>

        <SupportModal isOpen={isChatbotOpen} onOpenChange={setIsChatbotOpen} />
        <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />
      </main>
    </div>
  );
}