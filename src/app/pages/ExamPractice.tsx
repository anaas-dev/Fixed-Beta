import { useState, useEffect } from 'react';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { useMistakes } from '../context/MistakeContext';
import { useLanguage } from '../context/LanguageContext';
import { Header } from '../components/dashboard/Header';
import { SupportModal } from '../components/dashboard/SupportModal';
import { SupportPopup } from '../components/dashboard/SupportPopup';
import { ArrowLeft, Clock, CircleAlert, FileText, CircleCheck, Play, Check, Plus, X, Settings2, Timer, HelpCircle } from 'lucide-react';
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Slider } from "../components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';
// Use logo as chatbot button image
const chatbotButtonImage = logoImage;

import { SelectGroup, SelectLabel } from "../components/ui/select";
import { projectId, publicAnonKey } from '@/utils/supabase/info';
import { auth } from '../utils/auth';
import { toast } from 'sonner';

interface Question {
    q: string;
    a: string;
    options: string[];
    explanation?: string;
    type?: 'multiple-choice' | 'true-false' | 'short-answer' | 'case-study';
    context?: string;
}

interface CourseData {
    [courseName: string]: Question[];
}

const COURSES_BY_SUBJECT: Record<string, CourseData> = {
    'Mathematics': {
        'Calculus I': [
             { q: 'What is the limit of (1/x) as x approaches infinity?', a: '0', options: ['0', 'Infinity', '1', 'Undefined'], explanation: 'As x gets larger and larger, 1/x gets closer and closer to 0.' },
             { q: 'What is the derivative of x^2?', a: '2x', options: ['2x', 'x', '2', 'x^2'], explanation: 'Using the power rule d/dx(x^n) = nx^(n-1), so d/dx(x^2) = 2x^(2-1) = 2x.' }
        ],
        'Calculus II': [
            { q: 'What is the integral of 1/x?', a: 'ln|x| + C', options: ['ln|x| + C', 'x^2/2', 'e^x', '1/x^2'], explanation: 'The derivative of ln(x) is 1/x, so the integral is ln|x| + C.' },
            { q: 'What is the derivative of sin(x)?', a: 'cos(x)', options: ['cos(x)', '-cos(x)', 'tan(x)', 'sec(x)'], explanation: 'This is a standard derivative identity.' },
            { q: 'Evaluate integral of e^x dx', a: 'e^x + C', options: ['e^x + C', 'e^x', 'x*e^x', 'ln(x)'], explanation: 'e^x is its own derivative and integral.' },
            { q: 'What is the derivative of ln(x)?', a: '1/x', options: ['1/x', 'e^x', 'x', '1/x^2'], explanation: 'Standard derivative rule for natural logarithms.' },
            { q: 'Integral of cos(x) dx?', a: 'sin(x) + C', options: ['sin(x) + C', '-sin(x) + C', 'cos(x)', 'tan(x)'], explanation: 'The derivative of sin(x) is cos(x), so the integral of cos(x) is sin(x).' }
        ],
        'Linear Algebra': [
            { q: 'What is the determinant of a 2x2 identity matrix?', a: '1', options: ['1', '0', '2', '-1'], explanation: 'The determinant of any identity matrix is 1.' },
            { q: 'Are linearly independent vectors parallel?', a: 'No', options: ['No', 'Yes', 'Sometimes', 'Depends on dimension'], explanation: 'Linearly independent vectors span different directions.' }
        ]
    },
    'Science': {
        'Physics I': [
            { q: 'What is the unit of Force?', a: 'Newton', options: ['Newton', 'Joule', 'Watt', 'Pascal'], explanation: 'Force is measured in Newtons (kg·m/s²).' },
            { q: 'Formula for kinetic energy?', a: '1/2 mv^2', options: ['1/2 mv^2', 'mgh', 'ma', 'mv'], explanation: 'Kinetic energy depends on mass and velocity squared.' },
            { q: 'What is the speed of light?', a: '299,792,458 m/s', options: ['299,792,458 m/s', '300,000 km/h', '3x10^6 m/s', 'Infinite'], explanation: 'The speed of light in vacuum is exactly 299,792,458 m/s.' },
            { q: 'F = ma is which law?', a: 'Newton\'s Second Law', options: ['Newton\'s Second Law', 'Newton\'s First Law', 'Newton\'s Third Law', 'Gravity'], explanation: 'Newton\'s Second Law states Force equals mass times acceleration.' }
        ],
        'Chemistry 101': [
            { q: 'What is the atomic number of Carbon?', a: '6', options: ['6', '12', '14', '8'], explanation: 'Carbon has 6 protons.' },
            { q: 'What is the pH of pure water?', a: '7', options: ['7', '0', '14', '1'], explanation: 'Pure water is neutral, with a pH of 7.' }
        ]
    },
    'Social Sciences': {
        'Introduction to Psychology': [
            { q: 'Who is the father of psychoanalysis?', a: 'Sigmund Freud', options: ['Sigmund Freud', 'Carl Jung', 'B.F. Skinner', 'Ivan Pavlov'], explanation: 'Freud founded the discipline of psychoanalysis.' },
            { q: 'What is the study of mind and behavior?', a: 'Psychology', options: ['Psychology', 'Sociology', 'Biology', 'Philosophy'], explanation: 'Psychology is defined as the scientific study of mind and behavior.' }
        ],
        'Sociology 101': [
            { q: 'Who coined the term Sociology?', a: 'Auguste Comte', options: ['Auguste Comte', 'Karl Marx', 'Emile Durkheim', 'Max Weber'], explanation: 'Auguste Comte is credited with coining the term in 1838.' }
        ]
    },
    'Computer Science': {
        'Computer Science 101': [
            { q: 'What does HTML stand for?', a: 'HyperText Markup Language', options: ['HyperText Markup Language', 'HighText Machine Language', 'HyperText and links Markup Language', 'None of these'], explanation: 'HTML is the standard markup language for documents designed to be displayed in a web browser.' },
            { q: 'What is a variable?', a: 'A container for storing data values', options: ['A container for storing data values', 'A fixed value', 'A function', 'A loop'], explanation: 'Variables are used to store information to be referenced and manipulated in a computer program.' },
            { q: 'Which is not a programming language?', a: 'HTML', options: ['HTML', 'Python', 'Java', 'C++'], explanation: 'HTML is a markup language, not a programming language (it doesn\'t have logic).' }
        ]
    }
};

interface SelectedSubject {
    name: string;
    percentage: number;
}

interface ExamPracticeProps {
  onNavigate: (page: string) => void;
  onAddClick?: () => void;
  onClockClick?: () => void;
  onProfileClick?: () => void;
  onFocusSessionClick?: () => void;
}

export default function ExamPractice({ onNavigate, onAddClick, onClockClick, onProfileClick, onFocusSessionClick }: ExamPracticeProps) {
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const { addMistake } = useMistakes();
  const { language } = useLanguage();
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);
  
  // Configuration State
  const [selectedSubjects, setSelectedSubjects] = useState<SelectedSubject[]>([]);
  const [subjectToAdd, setSubjectToAdd] = useState<string>('');
  const [selectionMode, setSelectionMode] = useState<"courses" | "subjects">("subjects");
  const [useCustomContent, setUseCustomContent] = useState(false);
  const [importText, setImportText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  
  const [duration, setDuration] = useState<string>('30');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [questionFormat, setQuestionFormat] = useState<string>('multiple-choice');
  const [questionTimeLimit, setQuestionTimeLimit] = useState<string>('none');

  const handleGenerateExam = async () => {
      // Validation: Text required ONLY if Custom Content mode. 
      // If Subject Mode, we can generate from subject alone.
      if (useCustomContent && !importText.trim()) {
          toast.error("Please enter text or upload a file.");
          return;
      }
      
      setIsGenerating(true);
      try {
          const token = (await auth.getToken()) || publicAnonKey;
          const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/exam/generate`, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                  text: useCustomContent ? importText : '', // Pass empty if not custom content
                  questionCount: questionCount,
                  subjectContext: selectedSubjects.map(s => s.name).join(', ') + (language !== 'English' ? ` (Generate in ${language})` : ''),
                  questionFormat: questionFormat
              })
          });
          
          if (!res.ok) {
              const err = await res.json();
              throw new Error(err.error || "Failed to generate exam");
          }
          
          const data = await res.json();
          if (data.questions && Array.isArray(data.questions)) {
              const newQuestions = data.questions.map((q: any) => ({
                  ...q,
                  subject: "Imported Content"
              }));
              
              setActiveQuestions(newQuestions);
              setExamStarted(true);
              setExamFinished(false);
              setCurrentQuestionIndex(0);
              setScore(0);
              setSelectedOption(null);
              setUserAnswers({});
              setIsReviewing(false);
              setTimeLeft(parseInt(duration) * 60);
              
              const getQuestionTimeLimitSeconds = (limit: string) => {
                  if (limit === '30s') return 30;
                  if (limit === '1m') return 60;
                  if (limit === '2m') return 120;
                  return 0;
              };
              setQuestionTimeLeft(getQuestionTimeLimitSeconds(questionTimeLimit));
          } else {
              throw new Error("Invalid response format");
          }
          
      } catch (err: any) {
          console.error(err);
          toast.error(err.message || "Failed to generate exam");
      } finally {
          setIsGenerating(false);
      }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = (event) => {
          const text = event.target?.result as string;
          setImportText(text);
          toast.success("File content loaded. You can now generate the exam.");
      };
      reader.onerror = () => toast.error("Failed to read file");
      reader.readAsText(file); // Simple text reading for now
  };

  // Exam Runtime State
  const [examStarted, setExamStarted] = useState(false);
  const [activeQuestions, setActiveQuestions] = useState<(Question & { subject: string })[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [examFinished, setExamFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [questionTimeLeft, setQuestionTimeLeft] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [isReviewing, setIsReviewing] = useState(false);

  // Timer Effect
  useEffect(() => {
    if (examStarted && !examFinished && timeLeft > 0) {
        const timer = setInterval(() => {
            setTimeLeft(prev => prev - 1);
        }, 1000);
        return () => clearInterval(timer);
    } else if (timeLeft === 0 && examStarted && !examFinished) {
        setExamFinished(true);
    }
  }, [examStarted, examFinished, timeLeft]);

  // Question Timer Effect
  useEffect(() => {
      if (examStarted && !examFinished && questionTimeLimit !== 'none' && questionTimeLeft > 0) {
           const timer = setInterval(() => setQuestionTimeLeft(p => p - 1), 1000);
           return () => clearInterval(timer);
      } else if (questionTimeLeft === 0 && questionTimeLimit !== 'none' && examStarted && !examFinished) {
           handleAnswer(true);
      }
  }, [examStarted, examFinished, questionTimeLeft, questionTimeLimit]);

  const handleAddSubject = () => {
    if (!subjectToAdd) return;

    let newSubjectsList = [...selectedSubjects];
    let added = false;

    if (selectionMode === 'subjects') {
        // Subject Mode: Add subject directly
        if (!newSubjectsList.find(s => s.name === subjectToAdd)) {
            newSubjectsList.push({ name: subjectToAdd, percentage: 0 });
            added = true;
        }
    } else {
        // Course Mode
        // Check if selected value is a Subject Category (e.g., "Mathematics")
        if (subjectToAdd in COURSES_BY_SUBJECT) {
            const courses = Object.keys(COURSES_BY_SUBJECT[subjectToAdd]);
            courses.forEach(course => {
                if (!newSubjectsList.find(s => s.name === course)) {
                    newSubjectsList.push({ name: course, percentage: 0 });
                    added = true;
                }
            });
        } 
        // Otherwise it's a specific course
        else if (!newSubjectsList.find(s => s.name === subjectToAdd)) {
            newSubjectsList.push({ name: subjectToAdd, percentage: 0 });
            added = true;
        }
    }

    if (added) {
        // Equal distribution logic
        const count = newSubjectsList.length;
        const equalShare = Math.floor(100 / count);
        const remainder = 100 % count;
        
        const distributed = newSubjectsList.map((s, idx) => ({
            ...s,
            percentage: idx === 0 ? equalShare + remainder : equalShare
        }));
        
        setSelectedSubjects(distributed);
    }
    setSubjectToAdd('');
  };

  const handleRemoveSubject = (name: string) => {
    const newSubjects = selectedSubjects.filter(s => s.name !== name);
    if (newSubjects.length > 0) {
        // Redistribute
        const count = newSubjects.length;
        const equalShare = Math.floor(100 / count);
        const remainder = 100 % count;
        
        const distributed = newSubjects.map((s, idx) => ({
            ...s,
            percentage: idx === 0 ? equalShare + remainder : equalShare
        }));
        setSelectedSubjects(distributed);
    } else {
        setSelectedSubjects([]);
    }
  };

  const handlePercentageChange = (name: string, value: number[]) => {
      setSelectedSubjects(prev => prev.map(s => s.name === name ? { ...s, percentage: value[0] } : s));
  };

  const startExam = () => {
    if (selectedSubjects.length === 0) return;

    // Generate Question Set based on distribution
    let allQuestions: (Question & { subject: string })[] = [];
    
    // Normalize percentages to sum to 100 if they don't?
    const totalPercentage = selectedSubjects.reduce((acc, s) => acc + s.percentage, 0);
    
    // Flatten courses for easy lookup
    const allCourses: Record<string, Question[]> = {};
    Object.values(COURSES_BY_SUBJECT).forEach(subjectCourses => {
        Object.assign(allCourses, subjectCourses);
    });
    
    selectedSubjects.forEach(sub => {
        let questions: Question[] = [];
        
        if (COURSES_BY_SUBJECT[sub.name]) {
             // It's a subject group - gather all courses
             Object.values(COURSES_BY_SUBJECT[sub.name]).forEach(qs => {
                 questions = [...questions, ...qs];
             });
        } else {
             // It's a specific course
             questions = allCourses[sub.name] || [];
        }

        if (questions.length === 0) return;

        // Calculate how many questions from this subject
        // If totalPercentage is 0 (edge case), distribute equally
        const effectivePercentage = totalPercentage > 0 ? sub.percentage : (100 / selectedSubjects.length);
        const count = Math.ceil((effectivePercentage / 100) * questionCount);
        
        // Randomly pick 'count' questions
        const shuffled = [...questions].sort(() => 0.5 - Math.random());
        const selected = shuffled.slice(0, count).map(q => ({ ...q, subject: sub.name }));
        allQuestions = [...allQuestions, ...selected];
    });

    // Shuffle final set and trim to exact question count
    allQuestions = allQuestions.sort(() => 0.5 - Math.random()).slice(0, questionCount);

    if (allQuestions.length === 0) {
        alert("No questions available for selected criteria.");
        return;
    }

    const getQuestionTimeLimitSeconds = (limit: string) => {
        if (limit === '30s') return 30;
        if (limit === '1m') return 60;
        if (limit === '2m') return 120;
        return 0;
    };

    setActiveQuestions(allQuestions);
    setExamStarted(true);
    setExamFinished(false);
    setCurrentQuestionIndex(0);
    setScore(0);
    setSelectedOption(null);
    setUserAnswers({});
    setIsReviewing(false);
    setTimeLeft(parseInt(duration) * 60);
    setQuestionTimeLeft(getQuestionTimeLimitSeconds(questionTimeLimit));
  };

  const handleAnswer = (autoSubmit = false) => {
      if (!selectedOption && !autoSubmit) return;

      const currentQuestion = activeQuestions[currentQuestionIndex];
      const answerToSubmit = selectedOption || "Time Expired";
      
      setUserAnswers(prev => ({ ...prev, [currentQuestionIndex]: answerToSubmit }));

      if (answerToSubmit === currentQuestion.a) {
          setScore(prev => prev + 1);
      } else {
          addMistake({
              question: currentQuestion.q,
              answer: currentQuestion.a,
              userAnswer: answerToSubmit,
              source: 'Exam Practice',
              subject: currentQuestion.subject
          });
      }

      if (currentQuestionIndex < activeQuestions.length - 1) {
          setCurrentQuestionIndex(prev => prev + 1);
          setSelectedOption(null);
          
          const getQuestionTimeLimitSeconds = (limit: string) => {
            if (limit === '30s') return 30;
            if (limit === '1m') return 60;
            if (limit === '2m') return 120;
            return 0;
          };
          setQuestionTimeLeft(getQuestionTimeLimitSeconds(questionTimeLimit));
      } else {
          setExamFinished(true);
      }
  };

  const formatTime = (seconds: number) => {
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`min-h-screen text-white font-sans selection:bg-purple-500/30 transition-colors duration-500`}>
      {/* Background is now global in App.tsx via AnimatedBackground component */}

      <Sidebar 
        currentPage="Tools" 
        onNavigate={onNavigate} 
        onSupportClick={() => setIsSupportPopupOpen(true)}
      />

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
                    <h1 className="text-3xl font-bold text-white mb-1">Exam Practice</h1>
                    <p className="text-white/60">Simulate exam conditions to test your knowledge</p>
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

          {!examStarted ? (
             <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Configuration Panel */}
                <div className="lg:col-span-7 space-y-6">
                    <div className="bg-[#1e1b4b]/60 backdrop-blur-xl rounded-3xl border border-white/5 p-8 shadow-2xl">
                        <div className="flex items-center gap-3 mb-8">
                            <Settings2 size={24} className="text-purple-400" />
                            <h2 className="text-2xl font-bold text-white">Configure Session</h2>
                        </div>
                        
                        <div className="space-y-8">
                            {/* Subject Selection */}
                            <div className="space-y-4">
                                <Tabs value={selectionMode} onValueChange={(val) => {
                                    setSelectionMode(val as "courses" | "subjects");
                                    if (val !== 'import') {
                                        setSelectedSubjects([]);
                                        setSubjectToAdd('');
                                    }
                                }} className="w-full">
                                    <div className="flex items-center justify-between mb-2">
                                        <label className="text-sm font-medium text-white/60">Select Content</label>
                                        <TabsList className="bg-[#0f0e24]/50 border border-white/10 p-1 h-9 rounded-lg">
                                            <TabsTrigger value="subjects" className="text-xs h-7 px-3 data-[state=active]:bg-purple-600 data-[state=active]:text-white">By Subject</TabsTrigger>
                                            <TabsTrigger value="courses" className="text-xs h-7 px-3 data-[state=active]:bg-purple-600 data-[state=active]:text-white">By Course</TabsTrigger>
                                        </TabsList>
                                    </div>

                                    {/* Removed redundant Import tab logic */}
                                    <div className="flex gap-3 mt-4">
                                                <Select onValueChange={setSubjectToAdd} value={subjectToAdd}>
                                                    <SelectTrigger className="bg-[#0f0e24]/50 border-white/10 text-white h-12 flex-1 rounded-xl focus:ring-purple-500/50">
                                                        <SelectValue placeholder={selectionMode === 'subjects' ? "Choose a subject..." : "Choose a course..."} />
                                                    </SelectTrigger>
                                                    <SelectContent className="bg-[#1e1b4b] border-white/10 text-white max-h-[300px]">
                                                        {selectionMode === 'subjects' ? (
                                                            Object.keys(COURSES_BY_SUBJECT).map((subject) => (
                                                                <SelectItem 
                                                                    key={subject} 
                                                                    value={subject}
                                                                    disabled={selectedSubjects.some(s => s.name === subject)}
                                                                    className="pl-4 cursor-pointer hover:bg-white/10 focus:bg-white/10"
                                                                >
                                                                    {subject}
                                                                </SelectItem>
                                                            ))
                                                        ) : (
                                                            Object.entries(COURSES_BY_SUBJECT).map(([subject, courses]) => (
                                                                <SelectGroup key={subject}>
                                                                    <SelectItem 
                                                                        value={subject} 
                                                                        className="text-purple-400 pl-2 py-2 font-bold bg-white/5 cursor-pointer hover:bg-white/10 focus:bg-white/10 focus:text-purple-300"
                                                                    >
                                                                        {subject}
                                                                    </SelectItem>
                                                                    {Object.keys(courses).map((course) => (
                                                                        <SelectItem 
                                                                            key={course} 
                                                                            value={course}
                                                                            disabled={selectedSubjects.some(s => s.name === course)}
                                                                            className="pl-8"
                                                                        >
                                                                            {course}
                                                                        </SelectItem>
                                                                    ))}
                                                                </SelectGroup>
                                                            ))
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                                <Button 
                                                    onClick={handleAddSubject}
                                                    disabled={!subjectToAdd}
                                                    className="bg-white/5 hover:bg-white/10 text-white border border-white/10 h-12 w-12 rounded-xl p-0 flex items-center justify-center"
                                                >
                                                    <Plus size={24} />
                                                </Button>
                                            </div>

                                    {/* Custom Content Toggle */}
                                    <div className="flex items-center gap-3 bg-[#0f0e24]/30 border border-white/10 p-3 rounded-xl mt-4 mb-2">
                                        <div 
                                            className={`w-10 h-6 rounded-full p-1 cursor-pointer transition-colors ${useCustomContent ? 'bg-purple-600' : 'bg-white/10'}`}
                                            onClick={() => setUseCustomContent(!useCustomContent)}
                                        >
                                            <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${useCustomContent ? 'translate-x-4' : 'translate-x-0'}`} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-white">Generate from Custom Content</p>
                                            <p className="text-xs text-white/40">Upload course notes or past exams</p>
                                        </div>
                                    </div>

                                    {useCustomContent && (
                                        <div className="space-y-4 animate-in fade-in slide-in-from-top-2 border-t border-white/10 pt-4 mt-2">
                                            <div className="bg-[#0f0e24]/30 border border-white/10 rounded-xl p-4">
                                                <p className="text-sm text-white/60 mb-3">Upload past exams and course notes to generate style-matched practice questions.</p>
                                                
                                                <div className="relative mb-4">
                                                    <input 
                                                        type="file" 
                                                        accept=".txt,.md,.csv" 
                                                        onChange={handleFileUpload}
                                                        className="hidden" 
                                                        id="exam-upload"
                                                    />
                                                    <Button 
                                                        onClick={() => document.getElementById('exam-upload')?.click()}
                                                        variant="outline" 
                                                        className="w-full h-12 border-dashed border-white/20 hover:bg-white/5 text-white/60"
                                                    >
                                                        <FileText className="mr-2 h-4 w-4" />
                                                        Upload Text File (.txt, .md)
                                                    </Button>
                                                </div>
                                                
                                                <div className="relative">
                                                    <textarea 
                                                        value={importText}
                                                        onChange={(e) => setImportText(e.target.value)}
                                                        placeholder="Paste your course notes AND example questions here..."
                                                        className="w-full h-40 bg-[#0f0e24]/50 border border-white/10 rounded-xl p-4 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500/50 resize-none"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {!useCustomContent && selectedSubjects.length > 0 && (
                                        <div className="mt-6 space-y-6 bg-black/20 rounded-2xl p-6 border border-white/5">
                                                    {selectedSubjects.map((sub, index) => (
                                                        <div key={`${sub.name}-${index}`} className="space-y-3">
                                                            <div className="flex justify-between items-center text-sm">
                                                                <span className="text-white font-bold">{sub.name}</span>
                                                                <div className="flex items-center gap-4">
                                                                    <span className="text-white font-bold">{sub.percentage}%</span>
                                                                    <button 
                                                                        onClick={() => handleRemoveSubject(sub.name)}
                                                                        className="text-white/40 hover:text-white transition-colors"
                                                                    >
                                                                        <X size={16} />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                            <div className="relative h-4 rounded-full bg-[#0f0e24]">
                                                                <Slider 
                                                                    value={[sub.percentage]} 
                                                                    max={100} 
                                                                    step={5}
                                                                    onValueChange={(val) => handlePercentageChange(sub.name, val)}
                                                                    className="py-1 [&_.bg-primary]:bg-white [&_.border-primary]:border-white"
                                                                />
                                                            </div>
                                                        </div>
                                                    ))}
                                                    <div className="flex justify-between text-xs font-medium pt-4 border-t border-white/5 mt-2">
                                                        <span className="text-white/40">Distribution</span>
                                                        <span className={selectedSubjects.reduce((acc, s) => acc + s.percentage, 0) === 100 ? "text-green-400" : "text-orange-400"}>
                                                            Total: {selectedSubjects.reduce((acc, s) => acc + s.percentage, 0)}%
                                                        </span>
                                                    </div>
                                                </div>
                                            )}
                                </Tabs>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Duration */}
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-white/60">Duration (Minutes)</label>
                                    <Select onValueChange={setDuration} value={duration}>
                                        <SelectTrigger className="bg-[#0f0e24]/50 border-white/10 text-white h-12 rounded-xl">
                                            <SelectValue placeholder="Select duration" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                            <SelectItem value="15">15 Minutes</SelectItem>
                                            <SelectItem value="30">30 Minutes</SelectItem>
                                            <SelectItem value="45">45 Minutes</SelectItem>
                                            <SelectItem value="60">60 Minutes</SelectItem>
                                            <SelectItem value="90">90 Minutes</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Question Count */}
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-white/60">Number of Questions</label>
                                    <Input 
                                        type="number" 
                                        value={questionCount}
                                        onChange={(e) => setQuestionCount(parseInt(e.target.value) || 0)}
                                        min={1}
                                        className="bg-[#0f0e24]/50 border-white/10 text-white h-12 rounded-xl"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Question Format */}
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-white/60">Question Format</label>
                                    <Select onValueChange={setQuestionFormat} value={questionFormat}>
                                        <SelectTrigger className="bg-[#0f0e24]/50 border-white/10 text-white h-12 rounded-xl">
                                            <SelectValue placeholder="Select format" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                            <SelectItem value="multiple-choice">Multiple Choice</SelectItem>
                                            <SelectItem value="true-false">True / False</SelectItem>
                                            <SelectItem value="short-answer">Short Answer</SelectItem>
                                            <SelectItem value="case-study">Case-Based</SelectItem>
                                            <SelectItem value="mixed">Mixed</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Question Time Limit */}
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-white/60">Question Time Limit</label>
                                    <Select onValueChange={setQuestionTimeLimit} value={questionTimeLimit}>
                                        <SelectTrigger className="bg-[#0f0e24]/50 border-white/10 text-white h-12 rounded-xl">
                                            <SelectValue placeholder="No limit" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                            <SelectItem value="none">No limit</SelectItem>
                                            <SelectItem value="30s">30 Seconds</SelectItem>
                                            <SelectItem value="1m">1 Minute</SelectItem>
                                            <SelectItem value="2m">2 Minutes</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>

                        <Button 
                            onClick={(useCustomContent || questionFormat !== 'multiple-choice') ? handleGenerateExam : startExam}
                            disabled={useCustomContent ? (isGenerating || !importText) : (selectedSubjects.length === 0)}
                            className="w-full bg-gradient-to-r from-[#d946ef] to-[#8b5cf6] hover:opacity-90 text-white font-bold h-14 rounded-xl shadow-lg shadow-purple-500/20 text-lg mt-10 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-[1.01]"
                        >
                            {(useCustomContent || questionFormat !== 'multiple-choice') ? (
                                isGenerating ? (
                                    <div className="flex items-center justify-center">
                                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-white/20 border-t-white mr-2"></div>
                                        Generating Questions...
                                    </div>
                                ) : "Start Generated Exam"
                            ) : "Start Practice Exam"}
                        </Button>
                    </div>
                </div>

                {/* Info Column */}
                <div className="lg:col-span-5 space-y-6">
                    <div className="bg-[#1e1b4b]/60 backdrop-blur-xl rounded-3xl border border-white/5 p-8 shadow-xl flex items-start gap-5 hover:bg-[#1e1b4b]/80 transition-colors">
                        <div className="p-3 bg-blue-500/10 text-blue-400 rounded-2xl shrink-0">
                            <Clock size={28} />
                        </div>
                        <div>
                            <h3 className="font-bold text-white text-lg mb-2">Timed Environment</h3>
                            <p className="text-sm text-white/60 leading-relaxed">Practice managing your time effectively under exam conditions. Improve your pacing and endurance.</p>
                        </div>
                    </div>
                    
                    <div className="bg-[#1e1b4b]/60 backdrop-blur-xl rounded-3xl border border-white/5 p-8 shadow-xl flex items-start gap-5 hover:bg-[#1e1b4b]/80 transition-colors">
                        <div className="p-3 bg-purple-500/10 text-purple-400 rounded-2xl shrink-0">
                            <FileText size={28} />
                        </div>
                        <div>
                            <h3 className="font-bold text-white text-lg mb-2">Randomized Questions</h3>
                            <p className="text-sm text-white/60 leading-relaxed">Questions are selected from your course material to ensure broad coverage and prevent memorization of patterns.</p>
                        </div>
                    </div>

                    <div className="bg-[#1e1b4b]/60 backdrop-blur-xl rounded-3xl border border-white/5 p-8 shadow-xl flex items-start gap-5 hover:bg-[#1e1b4b]/80 transition-colors">
                        <div className="p-3 bg-green-500/10 text-green-400 rounded-2xl shrink-0">
                            <CircleAlert size={28} />
                        </div>
                        <div>
                            <h3 className="font-bold text-white text-lg mb-2">Detailed Feedback</h3>
                            <p className="text-sm text-white/60 leading-relaxed">Get detailed feedback at the end of the session to reinforce learning.</p>
                        </div>
                    </div>

                     <div className="bg-[#2e1065] backdrop-blur-xl rounded-3xl border border-white/5 p-8 shadow-xl text-center relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none"></div>
                        <div className="w-14 h-14 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-6 text-white relative z-10">
                             <HelpCircle size={28} />
                        </div>
                        <h3 className="font-bold text-white text-xl mb-3 relative z-10">Need Help?</h3>
                        <p className="text-sm text-white/60 mb-8 leading-relaxed relative z-10">
                            Not sure which subjects to prioritize? Ask our AI assistant for a recommended study plan.
                        </p>
                        <Button 
                            className="bg-white text-[#2e1065] hover:bg-white/90 font-bold h-12 px-8 rounded-xl w-full relative z-10"
                            onClick={() => setIsChatbotOpen(true)}
                        >
                            Ask AI Assistant
                        </Button>
                     </div>
                </div>
             </div>
          ) : examFinished ? (
              <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in zoom-in duration-300 mt-8">
                  <div className="bg-[#2e2b5b]/60 backdrop-blur-md rounded-2xl border border-white/5 p-12 text-center shadow-xl">
                     <div className="w-24 h-24 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-6 text-green-400 shadow-[0_0_30px_rgba(74,222,128,0.2)]">
                         <CircleCheck size={48} strokeWidth={3} />
                     </div>
                     <h2 className="text-4xl font-bold text-white mb-4">Exam Completed!</h2>
                     <p className="text-white/60 mb-8 text-lg">
                         You scored <span className="text-white font-bold text-xl">{score} / {activeQuestions.length}</span> ({(score / activeQuestions.length * 100).toFixed(0)}%)
                     </p>
                     <div className="flex gap-4 justify-center">
                         <Button 
                            onClick={() => setExamStarted(false)}
                            className="bg-white text-purple-900 hover:bg-white/90 font-bold h-12 px-8 rounded-xl shadow-lg"
                         >
                            Dashboard
                         </Button>
                     </div>
                  </div>

                  <div className="space-y-6">
                      <h2 className="text-2xl font-bold text-white mb-6">Correction</h2>
                      
                      {activeQuestions.map((q, idx) => {
                          const userAnswer = userAnswers[idx];
                          const isCorrect = userAnswer === q.a;
                          
                          return (
                              <div key={idx} className={`p-6 rounded-2xl border transition-all ${isCorrect ? 'bg-green-500/5 border-green-500/20 hover:bg-green-500/10' : 'bg-red-500/5 border-red-500/20 hover:bg-red-500/10'}`}>
                                  <div className="flex justify-between items-start mb-4 gap-4">
                                      <div className="flex-1">
                                          <div className="flex items-center gap-2 mb-2">
                                              <span className="text-xs font-bold px-2 py-1 rounded bg-white/5 text-white/60">
                                                  Question {idx + 1}
                                              </span>
                                              <span className="text-xs font-bold px-2 py-1 rounded bg-purple-500/20 text-purple-300 border border-purple-500/20">
                                                  {q.subject}
                                              </span>
                                          </div>
                                          <h3 className="text-lg font-bold text-white leading-relaxed">{q.q}</h3>
                                      </div>
                                      {isCorrect ? (
                                          <div className="bg-green-500/20 p-2 rounded-full text-green-400 shrink-0">
                                              <Check size={20} strokeWidth={3} />
                                          </div>
                                      ) : (
                                          <div className="bg-red-500/20 p-2 rounded-full text-red-400 shrink-0">
                                              <X size={20} strokeWidth={3} />
                                          </div>
                                      )}
                                  </div>
                                  
                                  <div className="space-y-3">
                                      <div className={`p-4 rounded-xl border ${isCorrect ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                                          <div className="flex items-center gap-2 mb-1">
                                              <p className={`text-xs uppercase font-bold ${isCorrect ? 'text-green-400' : 'text-red-400'}`}>Your Answer</p>
                                          </div>
                                          <p className="font-medium text-white text-lg">{userAnswer}</p>
                                      </div>
                                      
                                      {!isCorrect && (
                                          <div className="p-4 rounded-xl border bg-green-500/10 border-green-500/20">
                                              <div className="flex items-center gap-2 mb-1">
                                                  <p className="text-xs uppercase font-bold text-green-400">Correct Answer</p>
                                              </div>
                                              <p className="font-medium text-white text-lg">{q.a}</p>
                                          </div>
                                      )}

                                      {q.explanation && (
                                          <div className="p-4 rounded-xl border bg-blue-500/10 border-blue-500/20 mt-2">
                                              <div className="flex items-center gap-2 mb-1">
                                                  <CircleAlert size={14} className="text-blue-400" />
                                                  <p className="text-xs uppercase font-bold text-blue-400">Explanation</p>
                                              </div>
                                              <p className="font-medium text-white/90 text-base leading-relaxed">{q.explanation}</p>
                                          </div>
                                      )}
                                  </div>
                              </div>
                          );
                      })}
                  </div>
              </div>
          ) : (
             <div className="max-w-4xl mx-auto mt-8">
                <div className="bg-[#2e2b5b]/60 backdrop-blur-md rounded-2xl border border-white/5 p-8 shadow-xl animate-in fade-in slide-in-from-bottom-4 duration-300 relative overflow-hidden">
                    {/* Progress Bar Background */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-white/5">
                        <div className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300" style={{ width: `${((currentQuestionIndex) / activeQuestions.length) * 100}%` }}></div>
                    </div>

                    <div className="flex justify-between items-start mb-8 mt-2">
                        <div>
                             <div className="flex items-center gap-2 mb-2">
                                <span className="text-xs font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/20">
                                    {activeQuestions[currentQuestionIndex]?.subject}
                                </span>
                                {questionTimeLimit !== 'none' && (
                                     <span className="text-xs font-bold px-2 py-0.5 rounded bg-orange-500/20 text-orange-300 border border-orange-500/20 flex items-center gap-1">
                                         <Timer size={10} /> {formatTime(questionTimeLeft)}
                                     </span>
                                )}
                             </div>
                             
                             {/* Case Study / Context Rendering */}
                             {activeQuestions[currentQuestionIndex]?.context && (
                                <div className="mb-6 p-6 bg-white/5 border border-white/10 rounded-xl text-white/80 leading-relaxed font-serif text-lg">
                                    <span className="text-xs font-bold text-white/40 uppercase tracking-widest block mb-2">Context / Case Study</span>
                                    {activeQuestions[currentQuestionIndex].context}
                                </div>
                             )}

                             <h2 className="text-2xl font-bold text-white leading-relaxed">
                                {activeQuestions[currentQuestionIndex]?.q}
                             </h2>
                        </div>
                        <div className="flex items-center gap-2 text-white/60 bg-black/20 px-4 py-2 rounded-xl text-sm font-bold border border-white/5">
                            <Clock size={16} />
                            <span className={timeLeft < 60 ? "text-red-400" : ""}>{formatTime(timeLeft)}</span>
                        </div>
                    </div>

                    <div className="mb-8">
                        {(!activeQuestions[currentQuestionIndex]?.options || activeQuestions[currentQuestionIndex]?.options.length === 0) ? (
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-white/60">Your Answer</label>
                                <textarea
                                    value={selectedOption || ''}
                                    onChange={(e) => setSelectedOption(e.target.value)}
                                    placeholder="Type your answer here..."
                                    className="w-full min-h-[150px] bg-[#0f0e24]/50 border border-white/10 rounded-xl p-4 text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500/50 resize-y"
                                />
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4">
                                {activeQuestions[currentQuestionIndex]?.options.map((option, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => setSelectedOption(option)}
                                        className={`p-5 rounded-xl text-left transition-all border group relative overflow-hidden ${
                                            selectedOption === option 
                                            ? 'bg-purple-600/20 border-purple-500 text-white shadow-[0_0_15px_rgba(168,85,247,0.2)]' 
                                            : 'bg-white/5 border-white/5 text-white/80 hover:bg-white/10 hover:border-white/10'
                                        }`}
                                    >
                                        <div className="flex items-center gap-4 relative z-10">
                                            <div className={`w-8 h-8 rounded-full border flex items-center justify-center text-sm font-bold transition-colors ${
                                                selectedOption === option ? 'border-purple-500 bg-purple-500 text-white' : 'border-white/20 text-white/40 group-hover:border-white/40 group-hover:text-white'
                                            }`}>
                                                {String.fromCharCode(65 + idx)}
                                            </div>
                                            <span className="text-lg">{option}</span>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex justify-between items-center pt-6 border-t border-white/5">
                         <div className="text-white/40 text-sm">
                            Question {currentQuestionIndex + 1} of {activeQuestions.length}
                         </div>
                         <div className="flex gap-4">
                             <Button 
                                variant="ghost"
                                onClick={() => setExamStarted(false)}
                                className="text-white/40 hover:text-white hover:bg-white/5"
                             >
                                Quit
                             </Button>
                             <Button 
                                onClick={() => handleAnswer(false)}
                                disabled={!selectedOption}
                                className="bg-white text-purple-900 hover:bg-white/90 font-bold px-8 h-12 text-md rounded-xl shadow-lg shadow-white/10"
                             >
                                {currentQuestionIndex === activeQuestions.length - 1 ? 'Finish Exam' : 'Next Question'}
                             </Button>
                         </div>
                    </div>
                </div>
             </div>
          )}
        </div>

        {/* Floating Action Button */}
        <div className="fixed bottom-8 right-8 z-50">
            <button 
                onClick={() => setIsChatbotOpen(true)}
                className="w-20 h-20 flex items-center justify-center hover:scale-110 transition-transform bg-transparent shadow-none"
            >
                <img src={chatbotButtonImage} alt="Chatbot" className="w-full h-full object-contain drop-shadow-2xl" />
            </button>
        </div>

        <SupportModal isOpen={isChatbotOpen} onOpenChange={setIsChatbotOpen} onNavigate={onNavigate} />
        <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />
      </main>
    </div>
  );
}