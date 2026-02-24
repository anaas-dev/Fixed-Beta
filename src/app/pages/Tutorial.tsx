import React, { useState, useRef, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { 
    BookOpen, Check, Layout, 
    Zap, Brain, Clock, Activity, Target, HelpCircle, ArrowRight,
    Calendar, Mic, FileText, BarChart, Bot, Sparkles, Smile, MessageCircle, Upload, Globe, Wrench
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { asset_37dea747dce17a7d76f3e295a03da658d3513d47 as dashboardImage } from '@/assets/images';
import { asset_a40744407e566266d02c7e40ff9b860b73638c27 as sidebarBg } from '@/assets/images';

export default function Tutorial({ 
    onNavigate, 
    onOpenPomodoro, 
    onFocusSessionClick,
    onClose,
    onStartTour,
    isDialog = false
}: { 
    onNavigate: (page: string) => void;
    onOpenPomodoro: () => void;
    onFocusSessionClick: () => void;
    onClose?: () => void;
    onStartTour?: () => void;
    isDialog?: boolean;
}) {
    const { isDarkTheme } = useTheme();
    const { t } = useLanguage();
    const scrollRef = useRef<HTMLDivElement>(null);
    
    const [activeSection, setActiveSection] = useState<'intro' | 'dashboard' | 'practice' | 'courses' | 'wellbeing' | 'tools' | 'ai'>('intro');

    // Scroll to top when section changes
    useEffect(() => {
        if (scrollRef.current) {
             // Instant scroll to top to ensure title visibility
            scrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
        }
    }, [activeSection]);

    const sections = [
        { id: 'intro', label: 'Welcome', icon: HelpCircle },
        { id: 'dashboard', label: 'Dashboard', icon: Layout },
        { id: 'courses', label: 'Courses & Content', icon: BookOpen },
        { id: 'practice', label: 'Practice Engine', icon: Zap },
        { id: 'wellbeing', label: 'Wellbeing', icon: Activity },
        { id: 'ai', label: 'AI Assistant', icon: Bot },
        { id: 'tools', label: 'Productivity Tools', icon: Wrench }
    ];

    const bgColor = isDialog ? '' : (isDarkTheme ? 'bg-[#0f0a1e]' : 'bg-gray-50');
    
    // Use theme context for dialog mode as well
    const effectiveIsDark = isDialog || isDarkTheme;

    const cardBg = effectiveIsDark ? 'bg-[#2B2D5C]' : 'bg-white';
    const itemBg = effectiveIsDark ? 'bg-white/5' : 'bg-white shadow-sm';
    const borderColor = effectiveIsDark ? 'border-white/10' : 'border-gray-200';
    const hoverBg = effectiveIsDark ? 'hover:bg-white/5' : 'hover:bg-gray-100';
    const textColor = effectiveIsDark ? 'text-white' : 'text-gray-900';
    const subTextColor = effectiveIsDark ? 'text-white/60' : 'text-gray-500';

    const renderFooterButtons = () => (
        <>
            <Button 
                variant="ghost" 
                onClick={() => onClose?.()} 
                className={`${effectiveIsDark ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-900'} border-none h-10 px-6`}
            >
                Close Guide
            </Button>
            
            {activeSection !== 'tools' ? (
                <Button 
                    onClick={() => {
                        const currentIndex = sections.findIndex(s => s.id === activeSection);
                        if (currentIndex < sections.length - 1) {
                            setActiveSection(sections[currentIndex + 1].id as any);
                        }
                    }}
                    className="bg-purple-600 hover:bg-purple-700 text-white h-10 px-6 rounded-xl shadow-lg shadow-purple-600/20"
                >
                    Next Section <ArrowRight size={18} className="ml-2" />
                </Button>
            ) : (
                <Button 
                    onClick={() => {
                        onClose?.();
                        if (isDialog) {
                            // Wait for modal transition to complete before starting tour
                            setTimeout(() => onStartTour?.(), 750); 
                        } else {
                             onStartTour?.();
                        }
                    }}
                    className="bg-green-600 hover:bg-green-700 text-white h-10 px-6 rounded-xl shadow-lg shadow-green-600/20"
                >
                    Start Tour <Check size={18} className="ml-2" />
                </Button>
            )}
        </>
    );

    return (
        <div className={`flex flex-col h-full ${textColor} ${bgColor} ${isDialog ? '' : 'rounded-xl p-4 md:p-0'}`}>
            <div className={`flex flex-1 overflow-hidden ${isDialog ? 'flex-col md:flex-row' : 'flex-col md:flex-row gap-8'}`}>
                {/* Navigation Sidebar */}
                <div 
                    className={`w-full md:w-64 space-y-2 shrink-0 overflow-y-auto custom-scrollbar md:flex md:flex-col ${isDialog ? `p-6 border-r ${effectiveIsDark ? 'border-white/10' : 'border-gray-200'}` : 'pr-2'}`}
                    style={isDialog ? { backgroundColor: effectiveIsDark ? '#2B2D5C' : '#F8FAFC' } : {}}
                >
                    {!isDialog && <h2 className="text-xl font-bold mb-4 px-2">App Guide</h2>}
                    {sections.map(section => (
                        <button
                            key={section.id}
                            onClick={() => setActiveSection(section.id as any)}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${
                                activeSection === section.id 
                                    ? (effectiveIsDark ? 'bg-white/10 text-white shadow-lg' : 'bg-white text-blue-600 shadow-md ring-1 ring-black/5') 
                                    : isDialog 
                                        ? (effectiveIsDark ? 'text-white/70 hover:bg-white/5 hover:text-white' : 'text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-sm')
                                        : `${hoverBg} ${subTextColor}`
                            }`}
                        >
                            <section.icon size={18} />
                            <span className="font-medium">{section.label}</span>
                        </button>
                    ))}
                </div>

                {/* Content Area */}
                <div ref={scrollRef} className={`flex-1 space-y-6 overflow-y-auto custom-scrollbar pb-6 ${isDialog ? 'p-6' : 'pr-2'}`}>
                    {activeSection === 'intro' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <h1 className={`text-3xl md:text-4xl font-bold ${textColor}`}>
                                        Welcome to Growth Student
                                    </h1>
                                    <p className={`text-xl ${subTextColor} max-w-2xl leading-relaxed`}>
                                        Your intelligent study companion that adapts to your biology, learning style, and schedule.
                                    </p>
                                </div>

                                <div className={`rounded-2xl overflow-hidden shadow-2xl relative group border ${effectiveIsDark ? 'border-white/10' : 'border-gray-200'}`}>
                                    <div className={`absolute inset-0 bg-gradient-to-t ${effectiveIsDark ? 'from-[#1e1b4b]' : 'from-white'} via-transparent to-transparent z-10`}></div>
                                    <img src={dashboardImage} alt="App Dashboard" className="w-full h-auto object-cover transform group-hover:scale-105 transition-transform duration-700" />
                                    <div className="absolute bottom-6 left-6 z-20">
                                        <p className={`${effectiveIsDark ? 'text-white' : 'text-slate-900'} font-medium flex items-center gap-2`}>
                                            <Sparkles className="text-yellow-400" size={18} /> 
                                            Your personal command center
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <Card className={`${cardBg} ${borderColor}`}>
                                <CardContent className="p-8 space-y-6">
                                    <h3 className={`text-2xl font-semibold ${textColor}`}>Core Philosophy</h3>
                                    <div className="grid gap-6 md:grid-cols-2">
                                        <div className={`p-6 rounded-2xl ${itemBg} border ${borderColor} ${hoverBg} transition-colors`}>
                                            <div className="flex items-center gap-3 mb-3 text-purple-400">
                                                <Brain size={24} />
                                                <span className="font-bold text-lg">Adaptive Learning</span>
                                            </div>
                                            <p className={`text-base ${subTextColor} leading-relaxed`}>
                                                The app learns what you know and what you don't. It schedules reviews automatically using Spaced Repetition, ensuring you never forget what you've learned.
                                            </p>
                                        </div>
                                        <div className={`p-6 rounded-2xl ${itemBg} border ${borderColor} ${hoverBg} transition-colors`}>
                                            <div className="flex items-center gap-3 mb-3 text-green-400">
                                                <Activity size={24} />
                                                <span className="font-bold text-lg">Bio-Rhythm Sync</span>
                                            </div>
                                            <p className={`text-base ${subTextColor} leading-relaxed`}>
                                                We respect your energy levels. Hard topics are scheduled when you're most alert (based on your Chronotype), and lighter reviews when you're tired.
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {activeSection === 'dashboard' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <h1 className="text-3xl md:text-4xl font-bold">The Dashboard</h1>
                                    <p className={`text-xl ${subTextColor}`}>
                                        Understanding your main overview.
                                    </p>
                                </div>

                                <div className="grid gap-6">
                                    <Card className={`${cardBg} ${borderColor}`}>
                                        <CardContent className="p-6">
                                            <h3 className={`text-xl font-semibold mb-4 flex items-center gap-2 ${textColor}`}>
                                                <BarChart size={20} className="text-blue-400" />
                                                Knowledge Stats
                                            </h3>
                                            <div className="grid md:grid-cols-3 gap-4">
                                                <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
                                                    <div className="font-bold text-blue-400 mb-1">To Learn</div>
                                                    <p className={`text-xs ${subTextColor}`}>New material you haven't started yet. These are fresh cards waiting for your first view.</p>
                                                </div>
                                                <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/20">
                                                    <div className="font-bold text-orange-400 mb-1">To Review</div>
                                                    <p className={`text-xs ${subTextColor}`}>Items you've learned but might forget soon. The algorithm prioritizes these.</p>
                                                </div>
                                                <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20">
                                                    <div className="font-bold text-green-400 mb-1">Learned</div>
                                                    <p className={`text-xs ${subTextColor}`}>Items you have mastered (80%+ retention). We'll check on these less frequently.</p>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>

                                    <Card className={`${cardBg} ${borderColor}`}>
                                        <CardContent className="p-6">
                                            <h3 className={`text-xl font-semibold mb-4 flex items-center gap-2 ${textColor}`}>
                                                <Calendar size={20} className="text-pink-400" />
                                                Schedule & Exams
                                            </h3>
                                            <p className={`${subTextColor} mb-4`}>
                                                The right side of your dashboard shows your daily schedule and upcoming exams. 
                                            </p>
                                            <ul className={`space-y-2 list-disc list-inside text-sm ${subTextColor} opacity-80`}>
                                                <li>Syncs with the <strong>Schedule Planner</strong> page.</li>
                                                <li>Highlights upcoming exams in red to keep you focused.</li>
                                                <li>Shows your daily study blocks.</li>
                                            </ul>
                                        </CardContent>
                                    </Card>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeSection === 'practice' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <h1 className="text-3xl md:text-4xl font-bold">Intelligent Practice Engine</h1>
                                    <p className={`text-xl ${subTextColor}`}>
                                        One tap to start the perfect study session.
                                    </p>
                                </div>

                                <div className="space-y-6">
                                    <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-900/50 to-indigo-900/50 border border-purple-500/30">
                                        <h3 className="text-xl font-bold text-white flex items-center gap-3 mb-4">
                                            <div className="p-2 rounded-lg bg-purple-500 text-white">
                                                <Zap size={20} fill="currentColor" />
                                            </div>
                                            The "Start Practice" Button
                                        </h3>
                                        <p className="text-white/80 leading-relaxed mb-4">
                                            Located prominently on your Home Dashboard. This isn't just a button—it's an AI decision engine that constructs a custom session for you in real-time.
                                        </p>
                                        <div className="grid md:grid-cols-3 gap-4">
                                            <div className="bg-black/20 p-4 rounded-xl">
                                                <div className="font-bold text-purple-300 mb-1">1. Checks Biology</div>
                                                <p className="text-xs text-white/60">Analyzes your Chronotype (Lion/Bear/Wolf) and current energy logs.</p>
                                            </div>
                                            <div className="bg-black/20 p-4 rounded-xl">
                                                <div className="font-bold text-purple-300 mb-1">2. Selects Content</div>
                                                <p className="text-xs text-white/60">High Energy? Hard questions & active recall.<br/>Low Energy? Passive review.</p>
                                            </div>
                                            <div className="bg-black/20 p-4 rounded-xl">
                                                <div className="font-bold text-purple-300 mb-1">3. Sets Environment</div>
                                                <p className="text-xs text-white/60">Auto-sets Pomodoro timer and focus music based on duration.</p>
                                            </div>
                                        </div>
                                    </div>

                                    <Card className={`${cardBg} ${borderColor}`}>
                                        <CardContent className="p-6">
                                            <h3 className={`text-xl font-semibold mb-4 ${textColor}`}>Practice Modes</h3>
                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <div className={`p-4 ${itemBg} rounded-xl border ${borderColor}`}>
                                                    <div className={`font-bold text-lg mb-2 flex items-center gap-2 ${textColor}`}>
                                                        <Sparkles size={16} className="text-purple-400" /> Adaptive
                                                    </div>
                                                    <div className={`text-sm ${subTextColor}`}>The default mode. Mixes all formats based on what's best for retention.</div>
                                                </div>
                                                <div className={`p-4 ${itemBg} rounded-xl border ${borderColor}`}>
                                                    <div className={`font-bold text-lg mb-2 flex items-center gap-2 ${textColor}`}>
                                                        <Layout size={16} className="text-blue-400" /> Flashcards
                                                    </div>
                                                    <div className={`text-sm ${subTextColor}`}>Classic front/back cards. Great for quick reviews and memorization.</div>
                                                </div>
                                                <div className={`p-4 ${itemBg} rounded-xl border ${borderColor}`}>
                                                    <div className={`font-bold text-lg mb-2 flex items-center gap-2 ${textColor}`}>
                                                        <FileText size={16} className="text-green-400" /> Written
                                                    </div>
                                                    <div className={`text-sm ${subTextColor}`}>Active recall. Requires you to type out the answer. Best for deep encoding.</div>
                                                </div>
                                                <div className={`p-4 ${itemBg} rounded-xl border ${borderColor}`}>
                                                    <div className={`font-bold text-lg mb-2 flex items-center gap-2 ${textColor}`}>
                                                        <Mic size={16} className="text-pink-400" /> Oral Mode
                                                    </div>
                                                    <div className={`text-sm ${subTextColor}`}>Speak your answers. Perfect for language learning or preparing for presentations.</div>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeSection === 'courses' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <h1 className="text-3xl md:text-4xl font-bold">Courses & Materials</h1>
                                    <p className={`text-xl ${subTextColor}`}>
                                        Organize your learning and let AI handle the heavy lifting.
                                    </p>
                                </div>

                                <div className="grid gap-6">
                                    <Card className={`${cardBg} ${borderColor}`}>
                                        <CardContent className="p-6">
                                            <h3 className={`text-xl font-semibold mb-4 ${textColor}`}>How to Add Courses</h3>
                                            <div className={`p-4 rounded-xl ${itemBg} border ${borderColor} mb-6`}>
                                                <p className={`${subTextColor} mb-4`}>
                                                    To ensure your study materials are organized correctly for the AI, you must follow this setup order:
                                                </p>
                                                <ol className={`space-y-3 ${textColor} font-medium`}>
                                                    <li className="flex items-start gap-3">
                                                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-bold mt-0.5">1</span>
                                                        <span>First, create a <span className="text-blue-400">Study Period</span> (e.g., "Fall Semester") using the <span className="inline-flex items-center justify-center w-5 h-5 bg-purple-600 rounded text-white text-xs">+</span> button.</span>
                                                    </li>
                                                    <li className="flex items-start gap-3">
                                                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-purple-500 text-white flex items-center justify-center text-xs font-bold mt-0.5">2</span>
                                                        <span>Select that Period, then add a <span className="text-purple-400">Subject</span> (e.g., "Physics"). You cannot add subjects until a period is selected.</span>
                                                    </li>
                                                    <li className="flex items-start gap-3">
                                                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-pink-500 text-white flex items-center justify-center text-xs font-bold mt-0.5">3</span>
                                                        <span>Finally, select the Subject to add your <span className="text-pink-400">Courses</span> (e.g., "Mechanics 101"). This is where you'll upload files.</span>
                                                    </li>
                                                </ol>
                                            </div>

                                            <h3 className={`text-xl font-semibold mb-4 ${textColor}`}>Structure Hierarchy</h3>
                                            <div className="flex flex-col md:flex-row items-start md:items-center gap-4 text-sm">
                                                <div className="flex-1 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 w-full">
                                                    <div className="font-bold text-blue-400 mb-1">1. Period</div>
                                                    <div className="opacity-70 text-white">Semester 1, 2024</div>
                                                </div>
                                                <ArrowRight className="hidden md:block text-white/20" />
                                                <div className="flex-1 p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 w-full">
                                                    <div className="font-bold text-purple-400 mb-1">2. Subject</div>
                                                    <div className="opacity-70 text-white">Computer Science</div>
                                                </div>
                                                <ArrowRight className="hidden md:block text-white/20" />
                                                <div className="flex-1 p-4 rounded-xl bg-pink-500/10 border border-pink-500/20 w-full">
                                                    <div className="font-bold text-pink-400 mb-1">3. Course</div>
                                                    <div className="opacity-70 text-white">Algorithms 101</div>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>

                                    <Card className={`${cardBg} ${borderColor}`}>
                                        <CardContent className="p-6 space-y-4">
                                            <h3 className={`text-xl font-semibold mb-2 ${textColor}`}>Smart Import</h3>
                                            <p className={`${subTextColor}`}>
                                                Stop manually making flashcards. Go to any Course and click <strong>"Add Content"</strong>.
                                            </p>
                                            <div className="grid gap-3">
                                                <div className={`flex items-start gap-3 p-3 rounded-lg ${itemBg} border ${borderColor}`}>
                                                    <Upload size={18} className="mt-1 text-purple-400" />
                                                    <div>
                                                        <div className={`font-medium ${textColor}`}>Upload PDF/Documents</div>
                                                        <div className={`text-xs ${subTextColor}`}>The AI reads your lecture slides and textbooks to extract key concepts.</div>
                                                    </div>
                                                </div>
                                                <div className={`flex items-start gap-3 p-3 rounded-lg ${itemBg} border ${borderColor}`}>
                                                    <Globe size={18} className="mt-1 text-blue-400" />
                                                    <div>
                                                        <div className={`font-medium ${textColor}`}>Paste Links</div>
                                                        <div className={`text-xs ${subTextColor}`}>Import articles or YouTube videos (via transcript) to convert them into study material.</div>
                                                    </div>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeSection === 'wellbeing' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <h1 className="text-3xl md:text-4xl font-bold">Wellbeing First</h1>
                                    <p className={`text-xl ${subTextColor}`}>
                                        You can't learn effectively if you're burnt out.
                                    </p>
                                </div>

                                <div className="grid gap-6 md:grid-cols-2">
                                    <Card className={`${cardBg} ${borderColor}`}>
                                        <CardContent className="p-6">
                                            <div className="w-12 h-12 rounded-2xl bg-orange-500/20 flex items-center justify-center mb-4 text-orange-400">
                                                <Smile size={24} />
                                            </div>
                                            <h3 className={`text-xl font-semibold mb-2 ${textColor}`}>Daily Check-in</h3>
                                            <p className={`text-base ${subTextColor} mb-4`}>
                                                Every day, log your Energy, Focus, and Calmness. This isn't just a journal—this data directly feeds into the Practice Engine to adjust your question difficulty.
                                            </p>
                                        </CardContent>
                                    </Card>

                                    <Card className={`${cardBg} ${borderColor}`}>
                                        <CardContent className="p-6">
                                            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 flex items-center justify-center mb-4 text-blue-400">
                                                <Clock size={24} />
                                            </div>
                                            <h3 className={`text-xl font-semibold mb-2 ${textColor}`}>Chronotype Sync</h3>
                                            <p className={`text-base ${subTextColor} mb-4`}>
                                                Are you a Lion (Morning), Bear (Day), or Wolf (Night)? Discover your type in the Wellbeing tab. We'll recommend the best times for deep work based on your biology.
                                            </p>
                                        </CardContent>
                                    </Card>


                                </div>
                            </div>
                        </div>
                    )}
                    
                    {activeSection === 'ai' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <h1 className="text-3xl md:text-4xl font-bold">AI Assistant</h1>
                                    <p className={`text-xl ${subTextColor}`}>
                                        Your 24/7 study partner and emotional support.
                                    </p>
                                </div>

                                <div className="grid gap-6">
                                    <Card className={`${cardBg} ${borderColor}`}>
                                        <CardContent className="p-6">
                                            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 flex items-center justify-center mb-4 text-purple-400">
                                                <Bot size={24} />
                                            </div>
                                            <h3 className={`text-xl font-semibold mb-2 ${textColor}`}>Context-Aware Chat</h3>
                                            <p className={`text-base ${subTextColor} mb-4`}>
                                                The AI knows about your courses and schedule. You can ask: "What should I study next?" or "Summarize the last lecture in Algorithms 101."
                                            </p>
                                        </CardContent>
                                    </Card>
                                    
                                    <Card className={`${cardBg} ${borderColor}`}>
                                        <CardContent className="p-6">
                                            <div className="w-12 h-12 rounded-2xl bg-pink-500/20 flex items-center justify-center mb-4 text-pink-400">
                                                <MessageCircle size={24} />
                                            </div>
                                            <h3 className={`text-xl font-semibold mb-2 ${textColor}`}>Emotional Support</h3>
                                            <p className={`text-base ${subTextColor} mb-4`}>
                                                Feeling overwhelmed? The AI is trained to help you manage exam stress and anxiety. Just tap the floating action button on the dashboard.
                                            </p>
                                        </CardContent>
                                    </Card>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeSection === 'tools' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <h1 className="text-3xl md:text-4xl font-bold">Productivity Tools</h1>
                                    <p className={`text-xl ${subTextColor}`}>
                                        Extra utilities to power your academic journey.
                                    </p>
                                </div>

                                <div className="grid gap-6 md:grid-cols-2">
                                    <Card className={`${cardBg} ${borderColor}`}>
                                        <CardContent className="p-6">
                                            <h3 className={`text-xl font-semibold mb-2 ${textColor}`}>GPA Calculator</h3>
                                            <p className={`text-base ${subTextColor}`}>
                                                Track your grades and estimate what you need to score on your final exam to keep your GPA.
                                            </p>
                                        </CardContent>
                                    </Card>
                                    <Card className={`${cardBg} ${borderColor}`}>
                                        <CardContent className="p-6">
                                            <h3 className={`text-xl font-semibold mb-2 ${textColor}`}>Flashcard Maker</h3>
                                            <p className={`text-base ${subTextColor}`}>
                                                Quickly create custom decks without linking them to a specific course structure if you need to study something fast.
                                            </p>
                                        </CardContent>
                                    </Card>
                                    <Card className={`${cardBg} ${borderColor}`}>
                                        <CardContent className="p-6">
                                            <h3 className={`text-xl font-semibold mb-2 ${textColor}`}>Pomodoro Timer</h3>
                                            <p className={`text-base ${subTextColor}`}>
                                                A fully customizable focus timer with integrated Lo-Fi music and ambient sounds.
                                            </p>
                                        </CardContent>
                                    </Card>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            
            <div className={`shrink-0 p-6 border-t ${borderColor} flex items-center justify-between ${effectiveIsDark ? 'bg-[#1e1b4b]' : 'bg-white'}`}>
                 {renderFooterButtons()}
            </div>
        </div>
    );
}