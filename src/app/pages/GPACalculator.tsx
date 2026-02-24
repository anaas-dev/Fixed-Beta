import { useState, useMemo } from 'react';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { Header } from '../components/dashboard/Header';
import { SupportModal } from '../components/dashboard/SupportModal';
import { SupportPopup } from '../components/dashboard/SupportPopup';
import { ArrowLeft, Plus, Trash2, Calculator, GraduationCap, ArrowRight, Target } from 'lucide-react';
import { Button } from "../components/ui/button";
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

interface GPACalculatorProps {
  onNavigate: (page: string) => void;
  onAddClick?: () => void;
  onClockClick?: () => void;
  onProfileClick?: () => void;
  onFocusSessionClick?: () => void;
}

interface CourseRow {
  id: string;
  name: string;
  grade: string;
  credits: string;
}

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

const SCALE_INTERPRETATIONS = {
  '4.0': [
      { range: 'A - A-', label: 'Excellent' },
      { range: 'B+ - B-', label: 'Good' },
      { range: 'C+ - C-', label: 'Average' },
      { range: 'D+ - D', label: 'Below Average' },
      { range: 'F', label: 'Failure' }
  ],
  'percentage': [
      { range: '90 - 100%', label: 'Excellent' },
      { range: '80 - 89%', label: 'Good' },
      { range: '70 - 79%', label: 'Average' },
      { range: '60 - 69%', label: 'Below Average' },
      { range: '< 60%', label: 'Failure' }
  ],
  '20point': [
      { range: '16 - 20', label: 'Excellent' },
      { range: '14 - 15', label: 'Good' },
      { range: '12 - 13', label: 'Average' },
      { range: '10 - 11', label: 'Below Average' },
      { range: '< 10', label: 'Failure' }
  ]
};

export default function GPACalculator({ onNavigate, onAddClick, onClockClick, onProfileClick, onFocusSessionClick }: GPACalculatorProps) {
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);

  const [gradingSystem, setGradingSystem] = useState<'4.0' | 'percentage' | '20point'>('4.0');

  const [courses, setCourses] = useState<CourseRow[]>([
    { id: '1', name: 'Course 1', grade: 'A', credits: '3' },
    { id: '2', name: 'Course 2', grade: 'B+', credits: '3' },
    { id: '3', name: 'Course 3', grade: 'A-', credits: '4' },
  ]);

  // Reset courses when grading system changes to avoid invalid values
  const handleSystemChange = (system: '4.0' | 'percentage' | '20point') => {
    setGradingSystem(system);
    // Reset grades to sensible defaults for the new system
    setCourses(courses.map(c => ({
        ...c,
        grade: system === '4.0' ? 'A' : system === 'percentage' ? '85' : '15'
    })));
  };

  const { gpa, totalCredits } = useMemo(() => {
    let totalPoints = 0;
    let creditsSum = 0;

    courses.forEach(course => {
      const credit = parseFloat(course.credits);
      let points = 0;

      if (gradingSystem === '4.0') {
          points = GRADE_POINTS[course.grade] || 0;
      } else {
          points = parseFloat(course.grade);
          if (isNaN(points)) points = 0;
      }

      if (!isNaN(credit) && !isNaN(points)) {
        totalPoints += points * credit;
        creditsSum += credit;
      }
    });

    const calculatedAvg = creditsSum > 0 ? totalPoints / creditsSum : 0;
    const formattedVal = gradingSystem === 'percentage' 
        ? calculatedAvg.toFixed(1) 
        : calculatedAvg.toFixed(2);

    return {
      gpa: formattedVal,
      totalCredits: creditsSum
    };
  }, [courses, gradingSystem]);

  const handleAddCourse = () => {
    setCourses([
      ...courses,
      { 
          id: Math.random().toString(36).substr(2, 9), 
          name: '', 
          grade: gradingSystem === '4.0' ? 'A' : gradingSystem === 'percentage' ? '85' : '14', 
          credits: '3' 
      }
    ]);
  };

  const handleRemoveCourse = (id: string) => {
    if (courses.length > 1) {
      setCourses(courses.filter(c => c.id !== id));
    }
  };

  const updateCourse = (id: string, field: keyof CourseRow, value: string) => {
    setCourses(courses.map(c => 
      c.id === id ? { ...c, [field]: value } : c
    ));
  };

  const getGpaColor = (value: string) => {
    const num = parseFloat(value);
    
    if (gradingSystem === 'percentage') {
        if (num >= 90) return 'text-green-400';
        if (num >= 80) return 'text-blue-400';
        if (num >= 70) return 'text-yellow-400';
        return 'text-red-400';
    }
    
    if (gradingSystem === '20point') {
        if (num >= 16) return 'text-green-400';
        if (num >= 14) return 'text-blue-400';
        if (num >= 10) return 'text-yellow-400';
        return 'text-red-400';
    }

    // 4.0 Scale
    if (num >= 3.7) return 'text-green-400';
    if (num >= 3.0) return 'text-blue-400';
    if (num >= 2.0) return 'text-yellow-400';
    return 'text-red-400';
  };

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
        <div className="p-8 max-w-[1200px] mx-auto">
          <div className="flex items-center justify-between mb-8">
             <div className="flex items-center gap-4">
                 <button 
                    onClick={() => onNavigate('Tools')}
                    className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                 >
                    <ArrowLeft size={24} />
                 </button>
                 <div>
                    <h1 className="text-3xl font-bold text-white mb-1">Grade Calculator</h1>
                    <p className="text-white/60">Calculate your average easily</p>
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
            {/* Input Section - 2 Columns */}
            <div className="lg:col-span-2 bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-6 shadow-xl">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <GraduationCap className="text-blue-400" />
                        Courses
                    </h2>
                    <div className="flex gap-3">
                        <Select 
                            value={gradingSystem} 
                            onValueChange={(val: any) => handleSystemChange(val)}
                        >
                            <SelectTrigger className="w-[140px] bg-white/5 border-white/10 text-white h-9">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                <SelectItem value="4.0">Letter Grades</SelectItem>
                                <SelectItem value="percentage">Percentage</SelectItem>
                                <SelectItem value="20point">20-Point</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button 
                            onClick={handleAddCourse}
                            size="sm"
                            className="bg-blue-500 hover:bg-blue-600 text-white border-none"
                        >
                            <Plus size={16} className="mr-2" />
                            Add
                        </Button>
                    </div>
                </div>

                <div className="space-y-4">
                    {/* Header Row */}
                    <div className="grid grid-cols-12 gap-4 text-xs font-bold text-white/40 uppercase tracking-wider px-2">
                        <div className="col-span-5">Course Name</div>
                        <div className="col-span-3">Grade</div>
                        <div className="col-span-3">Credits</div>
                        <div className="col-span-1"></div>
                    </div>

                    {/* Course Rows */}
                    <div className="space-y-3">
                        {courses.map((course) => (
                            <div key={course.id} className="grid grid-cols-12 gap-4 items-center bg-black/20 p-3 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                                <div className="col-span-5">
                                    <Input 
                                        value={course.name}
                                        onChange={(e) => updateCourse(course.id, 'name', e.target.value)}
                                        placeholder="Course Name"
                                        className="bg-transparent border-none text-white placeholder:text-white/20 focus-visible:ring-0 h-auto p-0 text-base"
                                    />
                                </div>
                                <div className="col-span-3">
                                    {gradingSystem === '4.0' ? (
                                        <Select 
                                            value={course.grade} 
                                            onValueChange={(val) => updateCourse(course.id, 'grade', val)}
                                        >
                                            <SelectTrigger className="bg-white/5 border-white/10 text-white h-9">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent className="bg-[#1e1b4b] border-white/10 text-white max-h-[200px]">
                                                {Object.keys(GRADE_POINTS).map((grade) => (
                                                    <SelectItem key={grade} value={grade} className="focus:bg-white/10 focus:text-white">
                                                        {grade} ({GRADE_POINTS[grade]})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    ) : (
                                        <div className="relative">
                                            <Input 
                                                type="number"
                                                value={course.grade}
                                                onChange={(e) => updateCourse(course.id, 'grade', e.target.value)}
                                                min="0"
                                                max={gradingSystem === 'percentage' ? "100" : "20"}
                                                className="bg-white/5 border-white/10 text-white h-9 pr-8"
                                            />
                                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 text-xs font-bold pointer-events-none">
                                                {gradingSystem === 'percentage' ? '%' : '/20'}
                                            </span>
                                        </div>
                                    )}
                                </div>
                                <div className="col-span-3">
                                    <Input 
                                        type="number"
                                        value={course.credits}
                                        onChange={(e) => updateCourse(course.id, 'credits', e.target.value)}
                                        min="0"
                                        max="20"
                                        className="bg-white/5 border-white/10 text-white h-9"
                                    />
                                </div>
                                <div className="col-span-1 flex justify-end">
                                    <button 
                                        onClick={() => handleRemoveCourse(course.id)}
                                        className="text-white/20 hover:text-red-400 transition-colors p-2"
                                        disabled={courses.length <= 1}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Result Section - 1 Column */}
            <div className="space-y-6">
                <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-8 flex flex-col items-center justify-center text-center shadow-xl relative overflow-hidden h-fit">
                    <div className="absolute top-0 right-0 p-32 bg-blue-500/10 blur-[80px] rounded-full pointer-events-none"></div>
                    
                    <div className="relative z-10">
                        <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-6">
                            <Calculator size={32} className="text-blue-400" />
                        </div>
                        
                        <p className="text-white/60 mb-1 font-medium">
                            {gradingSystem === '4.0' ? 'Your GPA' : 'Average Score'}
                        </p>
                        <h2 className={clsx("text-6xl font-bold mb-4 tracking-tight", getGpaColor(gpa))}>
                            {gpa}
                            {gradingSystem === 'percentage' && <span className="text-3xl ml-1">%</span>}
                            {gradingSystem === '20point' && <span className="text-3xl ml-1 text-white/40">/20</span>}
                        </h2>
                        
                        <div className="flex items-center justify-center gap-2 text-white/40 text-sm bg-black/20 px-4 py-2 rounded-full border border-white/5">
                            <span>Total Credits:</span>
                            <span className="text-white font-bold">{totalCredits}</span>
                        </div>
                    </div>
                </div>

                <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-6 shadow-xl">
                    <h3 className="text-lg font-bold text-white mb-4">Grade Interpretation</h3>
                    <div className="space-y-2 text-sm">
                        {SCALE_INTERPRETATIONS[gradingSystem].map((item, index) => (
                            <div key={index} className="flex justify-between items-center p-3 rounded-lg bg-white/5 border border-white/5">
                                <span className="font-bold text-white">{item.range}</span>
                                <span className="text-white/60 text-xs uppercase font-bold tracking-wider">{item.label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <button 
                    onClick={() => onNavigate('GradeEstimator')}
                    className="w-full bg-gradient-to-r from-purple-500/10 to-pink-500/10 backdrop-blur-md rounded-2xl border border-purple-500/20 p-4 shadow-xl cursor-pointer hover:bg-purple-500/20 transition-all group text-left"
                >
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-purple-500/20 text-purple-400">
                                <Target size={20} />
                            </div>
                            <div>
                                <h3 className="font-bold text-white text-sm">Grade Estimator</h3>
                                <p className="text-xs text-white/60">Estimate required grades</p>
                            </div>
                        </div>
                        <ArrowRight size={16} className="text-white/40 group-hover:text-white transition-colors" />
                    </div>
                </button>
            </div>
          </div>
        </div>

        {/* Floating Action Button (Support/Chat) */}
        <div className="fixed bottom-8 right-8 z-50">
            <button 
                onClick={() => setIsChatbotOpen(true)}
                className="w-16 h-16 rounded-full bg-[#a855f7] hover:bg-[#9333ea] flex items-center justify-center hover:scale-110 transition-transform shadow-xl shadow-purple-500/40"
            >
                <span className="text-white font-semibold text-sm">Chat</span>
            </button>
        </div>

        <SupportModal isOpen={isChatbotOpen} onOpenChange={setIsChatbotOpen} />
        <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />
      </main>
    </div>
  );
}