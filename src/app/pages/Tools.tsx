import { useState, useEffect } from 'react';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { Header } from '../components/dashboard/Header';
import { SupportPopup } from '../components/dashboard/SupportPopup';
import { WebBlockerDialog } from '../components/dashboard/WebBlockerDialog';
import { Calculator, Timer, Layers, BookOpen, ArrowRight, FileText, CircleAlert, Target, Headphones, Mic, Image as ImageIcon, Shield } from 'lucide-react';
import clsx from 'clsx';
import { LearningAssetsManager } from '../components/learning/LearningAssetsManager';
import { BottomNav } from '../components/BottomNav';

import { usePomodoro } from '../context/PomodoroContext';

interface ToolsProps {
  onNavigate: (page: string) => void;
  onAddClick?: () => void;
  onClockClick?: () => void;
  onProfileClick?: () => void;
  onFocusSessionClick?: () => void;
}

const TOOLS = [
  {
    id: 'learning-assets',
    title: 'Image Learning',
    description: 'Upload diagrams, extract images from PDFs, and create masked practice items.',
    icon: ImageIcon,
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-500/10',
    borderColor: 'border-yellow-500/20',
    glowColor: 'bg-yellow-400',
    buttonHoverColor: 'group-hover:bg-yellow-400/20 group-hover:text-yellow-400'
  },
  {
    id: 'podcasts',
    title: 'Podcasts',
    description: 'Listen to educational podcasts and audio lectures to supplement your learning.',
    icon: Headphones,
    color: 'text-cyan-400',
    bgColor: 'bg-cyan-500/10',
    borderColor: 'border-cyan-500/20',
    glowColor: 'bg-cyan-400',
    buttonHoverColor: 'group-hover:bg-cyan-400/20 group-hover:text-cyan-400'
  },
  {
    id: 'mistakes',
    title: 'Mistake Review',
    description: 'Review your recent incorrect answers to learn from your mistakes and improve.',
    icon: CircleAlert,
    color: 'text-red-400',
    bgColor: 'bg-red-500/10',
    borderColor: 'border-red-500/20',
    glowColor: 'bg-red-400',
    buttonHoverColor: 'group-hover:bg-red-400/20 group-hover:text-red-400'
  },
  {
    id: 'flashcards',
    title: 'Flashcards',
    description: 'Create cards manually or find cards created through chatbot to master your material.',
    icon: Layers,
    color: 'text-green-400',
    bgColor: 'bg-green-500/10',
    borderColor: 'border-green-500/20',
    glowColor: 'bg-green-400',
    buttonHoverColor: 'group-hover:bg-green-400/20 group-hover:text-green-400'
  },
  {
    id: 'exam-practice',
    title: 'Exam Practice',
    description: 'Simulate exam conditions with timed practice sessions and randomized questions.',
    icon: FileText,
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
    borderColor: 'border-purple-500/20',
    glowColor: 'bg-purple-400',
    buttonHoverColor: 'group-hover:bg-purple-400/20 group-hover:text-purple-400'
  },
  {
    id: 'pomodoro',
    title: 'Pomodoro Timer',
    description: 'Boost your productivity with the Pomodoro technique. customizable focus and break intervals.',
    icon: Timer,
    color: 'text-orange-400',
    bgColor: 'bg-orange-500/10',
    borderColor: 'border-orange-500/20',
    glowColor: 'bg-orange-400',
    buttonHoverColor: 'group-hover:bg-orange-400/20 group-hover:text-orange-400'
  },
  {
    id: 'grade-estimator',
    title: 'Grade Estimator',
    description: 'Calculate what you need to score on your final exam to reach your target grade.',
    icon: Target,
    color: 'text-pink-400',
    bgColor: 'bg-pink-500/10',
    borderColor: 'border-pink-500/20',
    glowColor: 'bg-pink-400',
    buttonHoverColor: 'group-hover:bg-pink-400/20 group-hover:text-pink-400'
  },
  {
    id: 'gpa-calculator',
    title: 'Grade Calculator',
    description: 'Calculate your average easily based on your course grades and credits.',
    icon: Calculator,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/20',
    glowColor: 'bg-blue-400',
    buttonHoverColor: 'group-hover:bg-blue-400/20 group-hover:text-blue-400'
  },
  {
    id: 'resources',
    title: 'Resource Library',
    description: 'Access a curated collection of study guides, past papers, and reference materials.',
    icon: BookOpen,
    color: 'text-indigo-400',
    bgColor: 'bg-indigo-500/10',
    borderColor: 'border-indigo-500/20',
    glowColor: 'bg-indigo-400',
    buttonHoverColor: 'group-hover:bg-indigo-400/20 group-hover:text-indigo-400'
  },
  {
    id: 'oral-preparation',
    title: 'Oral Preparation',
    description: 'Practice your oral presentation skills with real-time feedback and grading.',
    icon: Mic,
    color: 'text-teal-400',
    bgColor: 'bg-teal-500/10',
    borderColor: 'border-teal-500/20',
    glowColor: 'bg-teal-400',
    buttonHoverColor: 'group-hover:bg-teal-400/20 group-hover:text-teal-400'
  },
  {
    id: 'web-blocker',
    title: 'Distraction Blocker',
    description: 'Manage distractions and enable strict mode to stay focused.',
    icon: Shield,
    color: 'text-rose-400',
    bgColor: 'bg-rose-500/10',
    borderColor: 'border-rose-500/20',
    glowColor: 'bg-rose-400',
    buttonHoverColor: 'group-hover:bg-rose-400/20 group-hover:text-rose-400'
  }
];

export default function Tools({ onNavigate, onAddClick, onClockClick, onProfileClick, onFocusSessionClick }: ToolsProps) {
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);
  const [isLearningManagerOpen, setIsLearningManagerOpen] = useState(false);
  const [isWebBlockerOpen, setIsWebBlockerOpen] = useState(false);
  
  // Web Blocker State moved to PomodoroContext for global enforcement
  const { isStrictMode, setStrictMode, blockedSites, setBlockedSites } = usePomodoro();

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
      <main className={`relative z-1 min-h-screen transition-all duration-300 ${isCollapsed ? 'md:pl-20' : 'md:pl-64'} pb-24 md:pb-0`}>
        <div id="tour-tools-view" className="p-4 md:p-8 max-w-[1600px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
             <div>
                <h1 className="text-3xl font-bold text-white mb-2">Student Tools</h1>
                <p className="text-white/60">Helpful utilities to supercharge your learning</p>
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {TOOLS.map((tool) => (
              <div 
                key={tool.id}
                onClick={() => {
                  if (tool.id === 'learning-assets') {
                    setIsLearningManagerOpen(true);
                  } else if (tool.id === 'exam-practice') {
                    onNavigate('ExamPractice');
                  } else if (tool.id === 'grade-estimator') {
                    onNavigate('GradeEstimator');
                  } else if (tool.id === 'gpa-calculator') {
                    onNavigate('GPACalculator');
                  } else if (tool.id === 'pomodoro') {
                    onNavigate('PomodoroTimer');
                  } else if (tool.id === 'flashcards') {
                    onNavigate('FlashcardMaker');
                  } else if (tool.id === 'resources') {
                    onNavigate('ResourceLibrary');
                  } else if (tool.id === 'mistakes') {
                    onNavigate('Mistakes');
                  } else if (tool.id === 'podcasts') {
                    onNavigate('Podcasts');
                  } else if (tool.id === 'oral-preparation') {
                    onNavigate('OralPreparation');
                  } else if (tool.id === 'web-blocker') {
                    setIsWebBlockerOpen(true);
                  }
                }}
                className={clsx(
                  "group relative p-6 rounded-2xl border backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer overflow-hidden",
                  "bg-[#2e2b5b]/40 border-white/5 hover:bg-[#2e2b5b]/60"
                )}
              >
                {/* Card Specific Glow Effect - matches icon color */}
                <div className={clsx(
                    "absolute -right-20 -top-20 w-60 h-60 rounded-full blur-[80px] opacity-0 group-hover:opacity-50 transition-opacity duration-500 pointer-events-none",
                    tool.glowColor
                )} />

                <div className="flex items-start justify-between mb-4 relative z-10">
                  <div className={clsx("p-3 rounded-xl", tool.bgColor)}>
                    <tool.icon className={tool.color} size={24} />
                  </div>
                  <button className={clsx(
                    "p-2 rounded-full transition-colors duration-300",
                    "hover:bg-white/10 text-white/40 group-hover:text-white",
                    tool.buttonHoverColor
                  )}>
                    <ArrowRight size={20} />
                  </button>
                </div>
                
                <h3 className="text-xl font-bold text-white mb-2 relative z-10">{tool.title}</h3>
                <p className="text-white/60 text-sm leading-relaxed mb-4 min-h-[40px] relative z-10">
                  {tool.description}
                </p>
                <div className="h-2" />
              </div>
            ))}
          </div>
        </div>

        {/* Global Chatbot Button is handled in App.tsx */}

        <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />
        <LearningAssetsManager isOpen={isLearningManagerOpen} onOpenChange={setIsLearningManagerOpen} />
        <WebBlockerDialog 
            isOpen={isWebBlockerOpen}
            onClose={() => setIsWebBlockerOpen(false)}
            blockedSites={blockedSites}
            onUpdateBlockedSites={setBlockedSites}
            isStrictMode={isStrictMode}
            onToggleStrictMode={setStrictMode}
        />
        <BottomNav currentPage="Tools" onNavigate={onNavigate} />
      </main>
    </div>
  );
}
