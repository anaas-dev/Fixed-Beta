import { ThemeProvider, useTheme } from './context/ThemeContext';
// Force HMR refresh - build 2025-02-17
import React from 'react';
import { SidebarProvider, useSidebar } from './context/SidebarContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { FlashcardProvider } from './context/FlashcardContext';
import { MistakeProvider, useMistakes } from './context/MistakeContext';
import { MemoryEngineProvider, useMemoryEngine, inferItemId } from './context/MemoryEngineContext';
import { PracticeBankProvider, usePracticeBank } from './context/PracticeBankContext';
import { CourseSettingsProvider } from './context/CourseSettingsContext';
import { PomodoroProvider, usePomodoro } from './context/PomodoroContext';
import { ProcessingProvider } from './context/ProcessingContext';
import { MusicPlayerProvider, useMusicPlayer } from './context/MusicPlayerContext';
import { TimeTrackingProvider } from './context/TimeTrackingContext';
import { ScheduleProvider } from './context/ScheduleContext';
import { UserPreferencesProvider, useUserPreferences } from './context/UserPreferencesContext';
import { SubscriptionProvider, useSubscription } from './context/SubscriptionContext';
import { RelaxSoundProvider } from './context/RelaxSoundContext';
import { UploadProgressProvider, useUploadProgress } from './context/UploadProgressContext';
import { UploadProgress } from './components/ui/UploadProgress';
import { PaywallModal } from './components/PaywallModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { BookOpen, Clock, Target, Flame, Check, CircleAlert, Sparkles } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/dashboard/Header';
import { StatCard } from './components/dashboard/StatCard';
import { PracticeCard } from './components/dashboard/PracticeCard';
import { ScheduleCard } from './components/dashboard/ScheduleCard';
import { ReviewList, type ReviewItem } from './components/dashboard/ReviewList';
import { ExamCard } from './components/dashboard/ExamCard';
import { StabilityForecast } from './components/dashboard/StabilityForecast';
import { TodaysFocus } from './components/dashboard/TodaysFocus';
import { SupportModal, type Message } from './components/dashboard/SupportModal';
import { SupportPopup } from './components/dashboard/SupportPopup';
import Courses from './pages/Courses';
import Settings from './pages/Settings';
import LearningPath from './pages/LearningPath';
import Tools from './pages/Tools';
import Wellbeing from './pages/Wellbeing';
import ExamPractice from './pages/ExamPractice';
import GPACalculator from './pages/GPACalculator';
import GradeEstimator from './pages/GradeEstimator';
import PomodoroTimer from './pages/PomodoroTimer';
import FlashcardMaker from './pages/FlashcardMaker';
import SchedulePlanner from './pages/SchedulePlanner';
import ResourceLibrary from './pages/ResourceLibrary';
import Mistakes from './pages/Mistakes';
import Podcasts from './pages/Podcasts';
import NotesEditor from './pages/NotesEditor';
import Onboarding from './pages/Onboarding';
import Splash from './pages/Splash';
import ResetPassword from './pages/ResetPassword';
import PracticeNow from './pages/PracticeNow';
import Chatbot from './pages/Chatbot';
import OralPreparation from './pages/OralPreparation';
import FocusSession from './pages/FocusSession';
import MobileScan from './pages/MobileScan';
import Tutorial from './pages/Tutorial';
import { AnimatedBackground } from './components/AnimatedBackground';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';
import { asset_01201027e035bf5e9f5853f4239e5167a5e69c66 as appGuideBg } from '@/assets/images';
// Use logo image as chatbot button for now
const chatbotButtonImage = logoImage;

import { EisenhowerMatrix } from './components/schedule/EisenhowerMatrix';
import { BottomNav } from './components/BottomNav';

// Global Dialogs
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from './components/ui/dialog';
import { AddCourseDialog } from './components/courses/AddCourseDialog';
import { AddSubjectDialog } from './components/courses/AddSubjectDialog';
import { CreatePeriodDialog } from './components/courses/CreatePeriodDialog';
import { LearningPathDialog } from './components/learning-path/LearningPathDialog';
import { PracticeModeDialog } from './components/dashboard/PracticeModeDialog';
import { PomodoroDialog } from './components/dashboard/PomodoroDialog';
import { MusicPlayerDialog } from './components/dashboard/MusicPlayerDialog';
import { ProfileDialog } from './components/dashboard/ProfileDialog';
import { EnvironmentSelectionDialog } from './components/dashboard/EnvironmentSelectionDialog';
import { StudyPreferencesDialog } from './components/dashboard/StudyPreferencesDialog';
import { GlobalProcessBar } from './components/dashboard/GlobalProcessBar';
import { ProcessingStatus } from './components/dashboard/ProcessingStatus';
import { NoCoursesDialog } from './components/dashboard/NoCoursesDialog';
import { DailyMoodCheckin } from './components/wellbeing/DailyMoodCheckin';
import { MentalCheckGuide } from './components/wellbeing/MentalCheckGuide';
import { BedtimeNotifier } from './components/wellbeing/BedtimeNotifier';
import { RelaxSoundMiniPlayer } from './components/wellbeing/RelaxSoundMiniPlayer';
import { Toaster } from "./components/ui/sonner";
import { toast } from "sonner";
import { isWithinInterval, compareAsc, formatDistanceToNow, startOfWeek, addDays, format } from "date-fns";
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import Joyride, { CallBackProps, STATUS, Step } from 'react-joyride';

// Data Imports
import { type Subject, type StudyPeriod } from './components/courses/types';
import { api } from './utils/api';
import { storage } from './services/storage';
import { supabase } from './utils/supabaseClient';
import { initGA, logPageView } from './utils/analytics';

import { projectId } from '@/utils/supabase/info';

import { useCapacity } from './hooks/useCapacity';

const STAT_TO_LEARN = 'TO_LEARN';
const STAT_TO_REVIEW = 'TO_REVIEW';
const STAT_LEARNED = 'LEARNED';

function UploadProgressIndicator() {
  const { isUploading, progress, fileName, hideUpload } = useUploadProgress();
  return <UploadProgress isUploading={isUploading} progress={progress} fileName={fileName} onClose={hideUpload} />;
}

function AppContent() {
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const { t } = useLanguage();
  const { timerCompleteTrigger, isActive, switchMode, toggleTimer, setFocusDuration, mode: pomodoroMode } = usePomodoro();
  const { preferences, setPracticeEnvironment } = useUserPreferences();
  const { config: capacityConfig, refreshCapacity } = useCapacity(); // One-Tap Engine
  const { setCurrentTrack, setIsPlaying, setIntensity } = useMusicPlayer();
  const { coursesCreatedCount, incrementCourseCount, checkAccess, daysRemaining, status } = useSubscription();
  
  // Real-Time Adaptation (Chronotype Automation)
  useEffect(() => {
      // Re-evaluate every 15 minutes
      const interval = setInterval(() => {
          refreshCapacity();
      }, 15 * 60 * 1000);
      return () => clearInterval(interval);
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only set up interval once on mount

  useEffect(() => {
      if (!capacityConfig || !preferences.enableChronotypeAutomation) return;

      // 1. Pomodoro Adaptation
      // Only change if timer is NOT active to avoid interruption
      if (!isActive && pomodoroMode === 'focus') {
          setFocusDuration(capacityConfig.focusDuration);
      }

      // 2. Music Adaptation
      // Blend baseFocusIntensity with recommendedFocusIntensity
      // Max drift per update: ±15 from BASE
      const base = preferences.focusMusicMood;
      const recommended = capacityConfig.recommendedFocusIntensity;
      
      let target = recommended;
      // Clamp to base ± 15 range (User safety zone)
      if (target > base + 15) target = base + 15;
      if (target < base - 15) target = base - 15;
      
      setIntensity(target);
      
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [capacityConfig, preferences.enableChronotypeAutomation, pomodoroMode]); // Removed isActive and focusMusicMood to prevent excessive re-runs

  const [currentPage, setCurrentPage] = useState(() => {
      const hasOnboarded = localStorage.getItem('hasOnboarded');
      return hasOnboarded === 'true' ? 'Home' : 'Onboarding';
  });
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [chatbotInitialMessage, setChatbotInitialMessage] = useState<string | null>(null);
  const [chatbotSuggestedPrompts, setChatbotSuggestedPrompts] = useState<string[] | undefined>(undefined);
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  
  // Global Chat State (Persisted)
  const [chatMessages, setChatMessages] = useState<Message[]>(() => {
      try {
          const saved = localStorage.getItem('chat_history');
          return saved ? JSON.parse(saved) : [];
      } catch (e) {
          return [];
      }
  });

  const [chatContext, setChatContext] = useState<{
      startMessage?: string | null;
      startImage?: string | null;
      sourceId?: string;
      documentUrl?: string;
      subjectContext?: string;
  }>({});

  const handleOpenChat = (context: Partial<typeof chatContext> = {}) => {
      setChatContext(prev => ({ ...prev, ...context }));
      setIsChatbotOpen(true);
  };

  useEffect(() => {
      localStorage.setItem('chat_history', JSON.stringify(chatMessages));
  }, [chatMessages]);

  // Prioritization (Matrix) State
  const [isMatrixOpen, setIsMatrixOpen] = useState(false);
  const [matrixTasks, setMatrixTasks] = useState<{ id: string, title: string, important: boolean, urgent: boolean }[]>([]);

  const handleAddMatrixTask = (task: any) => {
      setMatrixTasks(prev => {
          const next = [...prev, task];
          storage.saveTasks(next);
          return next;
      });
  };

  const handleDeleteMatrixTask = (id: string) => {
      setMatrixTasks(prev => {
          const next = prev.filter(t => t.id !== id);
          storage.saveTasks(next);
          return next;
      });
  };

  // Auth State
  const [session, setSession] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(false); // Set to false to skip loading screen

  // Define auth redirect handler before using it
  const handleAuthRedirect = useCallback((currentSession: any) => {
      const hasOnboarded = localStorage.getItem('hasOnboarded') === 'true';
      if (!currentSession) {
          // If logged out, always go to Onboarding (Login/Signup)
          setCurrentPage('Onboarding');
      } else {
          // If logged in
          if (hasOnboarded) {
              // If previously onboarded, go Home
              // But only if we are currently on Onboarding to avoid disrupting navigation
              setCurrentPage(prev => prev === 'Onboarding' ? 'Home' : prev);
          } else {
              // If not onboarded, stay on Onboarding
              setCurrentPage('Onboarding');
          }
      }
  }, []);

  // Monitor Auth State
  useEffect(() => {
      console.log('[App] Starting auth check...');
      const checkAuth = async () => {
          try {
              const { data: { session } } = await supabase.auth.getSession();
              console.log('[App] Auth check complete, session:', session ? 'exists' : 'null');
              setSession(session);
              handleAuthRedirect(session);
          } catch (error) {
              console.error('[App] Auth check failed:', error);
              handleAuthRedirect(null);
          }
      };

      checkAuth();

      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
          console.log('[App] Auth state changed, event:', event);
          setSession(session);
          
          if (event === 'PASSWORD_RECOVERY') {
              setCurrentPage('ResetPassword');
          } else {
              handleAuthRedirect(session);
          }
      });

      return () => subscription.unsubscribe();
  }, [handleAuthRedirect]);

  // Global Dialog State - defined before effects that use it
  const [isPomodoroOpen, setIsPomodoroOpen] = useState(false);
  const [isFocusSessionActive, setIsFocusSessionActive] = useState(false);
  const [isFocusSessionDialogOpen, setIsFocusSessionDialogOpen] = useState(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  
  // Tour State
  const [runTour, setRunTour] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [tourSteps] = useState<Step[]>([
    {
      target: '#tour-add-button',
      content: 'Start here! Click this button to add new lectures, courses, or study periods.',
      disableBeacon: true,
      disableScrolling: true,
    },
    {
      target: '#tour-start-practice',
      content: 'This is your intelligent practice engine. Once you have content, tap this to start a personalized session tailored to your energy levels.',
    },
    {
      target: '#tour-stat-learn',
      content: 'Track your progress here. See what you need to learn, review, or have mastered.',
    },
    {
      target: '#tour-schedule',
      content: 'Keep track of your daily schedule and upcoming exams here.',
    },
    {
        target: '#tour-nav-courses',
        content: 'Go to Lectures to manage your courses and learning materials.',
    },
    {
        target: '#tour-courses-view',
        content: 'Manage your courses and learning materials here.',
    },
    {
        target: '#tour-nav-schedule',
        content: 'Visit your Schedule to plan your study sessions.',
    },
    {
        target: '#tour-schedule-view',
        content: 'Plan your study sessions and see upcoming exams.',
    },
    {
        target: '#tour-brain-dump',
        content: 'Use the Brain Dump feature to declutter your mind and organize your thoughts effectively.',
    },
    {
        target: '#tour-nav-wellbeing',
        content: 'Check your Wellbeing and track your mental health.',
    },
    {
        target: '#tour-wellbeing-view',
        content: 'Track your mental health and sleep.',
    },
    {
        target: '#tour-nav-tools',
        content: 'Explore useful Tools for your studies.',
    },
    {
        target: '#tour-tools-view',
        content: 'Access useful utilities like GPA Calculator and Flashcard Maker.',
    },
    {
        target: '#tour-chatbot',
        content: 'Need help or feeling overwhelmed? Chat with our AI assistant for support and study tips.',
    },
    {
        target: 'body',
        content: 'You are all set! Explore the app and start your learning journey.',
        placement: 'center',
    }
  ]);

  const handleJoyrideCallback = (data: CallBackProps) => {
    const { status, type, index, action, lifecycle } = data;
    
    // Reset if finished
    if (([STATUS.FINISHED, STATUS.SKIPPED] as string[]).includes(status)) {
        setRunTour(false);
        setStepIndex(0);
        if (status === STATUS.FINISHED) {
            setCurrentPage('Home');
        }
        return;
    }

    if (type === 'step:after' || (type === 'target:not_found' && action === 'next')) {
        // Calculate next step
        const nextStepIndex = index + (action === 'prev' ? -1 : 1);
        
        if (action === 'next') {
            // Handle Navigation for specific steps
            if (index === 4) { // Leaving Sidebar Courses Link -> Go to Courses
                 setRunTour(false); // Pause
                 setCurrentPage('Courses');
                 setTimeout(() => {
                     setStepIndex(nextStepIndex);
                     setRunTour(true); // Resume
                 }, 600);
                 return;
            }
            if (index === 6) { // Leaving Sidebar Schedule Link -> Go to Schedule
                 setRunTour(false);
                 setCurrentPage('Schedule');
                 setTimeout(() => {
                     setStepIndex(nextStepIndex);
                     setRunTour(true);
                 }, 600);
                 return;
            }
            if (index === 9) { // Leaving Sidebar Wellbeing Link -> Go to Wellbeing
                 setRunTour(false);
                 setCurrentPage('Wellbeing');
                 setTimeout(() => {
                     setStepIndex(nextStepIndex);
                     setRunTour(true);
                 }, 600);
                 return;
            }
            if (index === 11) { // Leaving Sidebar Tools Link -> Go to Tools
                 setRunTour(false);
                 setCurrentPage('Tools');
                 setTimeout(() => {
                     setStepIndex(nextStepIndex);
                     setRunTour(true);
                 }, 600);
                 return;
            }
        }
        
        // Normal Step Progression
        setStepIndex(nextStepIndex);
    }
  };

  // Automatically open Pomodoro dialog when timer finishes
  // Effect depends on timerCompleteTrigger from PomodoroContext
  // Force update v2
  useEffect(() => {
    if (timerCompleteTrigger > 0) {
      setIsPomodoroOpen(true);
    }
  }, [timerCompleteTrigger]);

  // Google Analytics
  useEffect(() => {
    initGA();
  }, []);

  useEffect(() => {
    logPageView(currentPage);
  }, [currentPage]);

  // Stable handlers for page completion to avoid resetting timers in children
  const handleOnboardingComplete = useCallback(() => {
    localStorage.setItem('hasOnboarded', 'true');
    setCurrentPage('Home');
    // Open App Guide (Tutorial) automatically after onboarding/signup
    setIsTutorialOpen(true);
  }, []);

  // Global Data State
  const [periods, setPeriods] = useState<StudyPeriod[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);

  // Load Data when Session Changes
  useEffect(() => {
      let isMounted = true;
      
      console.log('[App] Loading user data...');
      // Allow loading data even without session for Preview Mode persistence
      setIsDataLoaded(false);
      setLoadError(false);

      api.getUserData().then(data => {
          if (!isMounted) return; // Prevent state updates if component unmounted
          
          console.log('[App] User data loaded:', data);
          if (data === null) {
              console.warn("[App] Failed to load data: API returned null (connection issue)");
              setLoadError(true);
              setIsDataLoaded(true); // Mark as loaded even on error to prevent infinite loading
              return;
          }
          if (Object.keys(data).length === 0) {
              // Empty data (new user), assume loaded but empty
              console.log('[App] Empty data (new user)');
              setIsDataLoaded(true);
              return;
          }
          if (data.periods) setPeriods(data.periods);
          if (data.subjects) setSubjects(data.subjects);
          if (data.courses) setCourses(data.courses);
          if (data.matrixTasks) setMatrixTasks(data.matrixTasks);
          console.log('[App] User data loaded successfully');
          setIsDataLoaded(true);
      }).catch(err => {
          if (!isMounted) return;
          console.error("[App] Failed to load data", err);
          setLoadError(true);
          setIsDataLoaded(true); // Mark as loaded even on error to prevent infinite loading
      });
      
      return () => {
        isMounted = false;
      };
  }, [session]);

  // Save Data on Change (Debounced) - Safety Net
  useEffect(() => {
      if (!isDataLoaded || loadError) return;
      const timer = setTimeout(() => {
          // We rely on granular updates (handleCourseCreated, etc.) for immediate saving.
          // This effect acts as a backup consistency check.
          if (courses.length > 0 || periods.length > 0 || subjects.length > 0) {
              storage.saveCourses(courses);
              storage.savePeriods(periods);
              storage.saveSubjects(subjects);
          }
      }, 10000); // 10s debounce
      return () => clearTimeout(timer);
  }, [periods, subjects, courses, isDataLoaded, loadError]);

  // --- Progress Updates (Knowledge Sync) ---
  const { getAllItems } = usePracticeBank();
  const { getCourseMastery } = useMemoryEngine();
  const hasUpdatedProgressRef = useRef(false);

  // Memoized function to update course progress - only runs when courses array changes
  const updateCourseProgress = useCallback(() => {
    if (!isDataLoaded || courses.length === 0) return;
    
    const allItems = getAllItems();
    // Build mapping: itemId -> courseId
    const itemCourseMap: Record<string, string> = {};
    
    allItems.forEach(({ meta, item }) => {
        const id = item.id || inferItemId({
             sourceId: meta.sourceId ?? `${meta.courseId}:${meta.chapterId}`,
             question: item.question,
             answer: item.answer,
        });
        itemCourseMap[id] = String(meta.courseId);
    });

    // Update courses progress
    setCourses(prevCourses => {
        let changed = false;
        const newCourses = prevCourses.map(course => {
            const mastery = getCourseMastery(String(course.id), itemCourseMap);
            const newProgress = Math.round(mastery);
            
            if (course.progress !== newProgress) {
                changed = true;
                const updated = { ...course, progress: newProgress };
                return updated;
            }
            return course;
        });
        
        if (changed) {
            storage.saveCourses(newCourses);
            return newCourses;
        }

        return prevCourses;
    });
  }, [isDataLoaded, courses.length, getAllItems, getCourseMastery]);

  // Only update progress once on initial data load
  useEffect(() => {
    if (isDataLoaded && !hasUpdatedProgressRef.current) {
      hasUpdatedProgressRef.current = true;
      updateCourseProgress();
    }
  }, [isDataLoaded, updateCourseProgress]);

  // Derived State: Active Period & Filtered Data
  const activePeriod = useMemo(() => {
    if (periods.length === 0) return null;
    
    const now = new Date();
    // 1. Ongoing periods
    const ongoingPeriods = periods.filter(period => 
      isWithinInterval(now, { start: period.startDate, end: period.endDate })
    );

    if (ongoingPeriods.length > 0) {
      return ongoingPeriods.sort((a, b) => compareAsc(a.endDate, b.endDate))[0];
    }

    // 2. Upcoming
    const upcomingPeriods = periods.filter(period => period.startDate > now);
    if (upcomingPeriods.length > 0) {
        return upcomingPeriods.sort((a, b) => compareAsc(a.startDate, b.startDate))[0];
    }
    
    // 3. Most recently ended
    return periods.sort((a, b) => compareAsc(b.endDate, a.endDate))[0];
  }, [periods]);

  const activeSubjects = useMemo(() => {
      return activePeriod 
        ? subjects.filter(s => s.periodIds?.includes(activePeriod.id))
        : [];
  }, [subjects, activePeriod]);

  const activeCourses = useMemo(() => {
      return activeSubjects.length > 0
        ? courses.filter(c => activeSubjects.some(s => s.name === c.category))
        : [];
  }, [courses, activeSubjects]);

  // Stats Calculation
  const toLearnCount = activeCourses.filter(c => (c.progress || 0) === 0).length;
  const toReviewCount = activeCourses.filter(c => (c.progress || 0) > 0 && (c.progress || 0) < 80).length;
  const learnedCount = activeCourses.filter(c => (c.progress || 0) >= 80).length;

  // Global Dialog State (rest)
  const [isAddCourseOpen, setIsAddCourseOpen] = useState(false);
  const [isAddSubjectOpen, setIsAddSubjectOpen] = useState(false);
  const [isCreatePeriodOpen, setIsCreatePeriodOpen] = useState(false);
  const [isLearningPathOpen, setIsLearningPathOpen] = useState(false);
  const [isPracticeModeOpen, setIsPracticeModeOpen] = useState(false);
  const [isStudyPreferencesOpen, setIsStudyPreferencesOpen] = useState(false);
  const [isNoCoursesDialogOpen, setIsNoCoursesDialogOpen] = useState(false);
  const [isEnvironmentDialogOpen, setIsEnvironmentDialogOpen] = useState(false);
  const [returnToPreferences, setReturnToPreferences] = useState(false);
  const [isMentalCheckOpen, setIsMentalCheckOpen] = useState(false);
  
  // Practice Mode State
  const [practiceMode, setPracticeMode] = useState<'adaptive' | 'quiz' | 'flashcards' | 'written' | 'oral' | 'mindmap'>('adaptive');

  // Edit State
  const [editingPeriod, setEditingPeriod] = useState<StudyPeriod | null>(null);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);

  const [selectedStat, setSelectedStat] = useState(STAT_TO_LEARN);

  // Stacking Logic State
  const [returnToSubject, setReturnToSubject] = useState(false);
  const [returnToCourse, setReturnToCourse] = useState(false);

  // Viewing Course State
  const [viewingCourse, setViewingCourse] = useState<any | null>(null);

  // Selected Period State (Lifted from Courses.tsx)
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");
  const [selectedSubject, setSelectedSubject] = useState<{ name: string } | null>(null);

  // Auto-select active period if none selected
  useEffect(() => {
      if (activePeriod && !selectedPeriodId) {
          setSelectedPeriodId(activePeriod.id);
      }
  }, [activePeriod, selectedPeriodId]);

  const handleAddClick = () => {
      if (checkAccess('create_course')) {
          setIsAddCourseOpen(true);
      }
  };

  const handleViewCourse = (course: any) => {
      setCurrentPage('Courses');
      setViewingCourse(course);
  };

  // One-Tap Start Practice Handler
  const handleStartPractice = async () => {
      // 1. Refresh capacity to get latest wellbeing/time data
      const config = await refreshCapacity();
      
      // 2. Auto-set Environment based on config? 
      // The prompt says "No setup, no choices".
      // But we still need to set 'practiceEnvironment' for the underlying logic to work if it relies on it.
      // However, we are overriding behaviors via capacityConfig passed to PracticeNow.
      // We'll default to 'Home' to allow sound if High Capacity, but PracticeNow will handle the constraints.
      // Actually, let's keep it simple and just use the user's last preferred or default.
      
      // 3. Auto-set Pomodoro & Music
      if (config) {
          setFocusDuration(config.focusDuration);
          
          // Show Nudge (Toast)
          toast(config.nudge, {
             description: `Optimized for ${config.energyPhase} energy phase (${config.mode}).`,
             duration: 3000,
             icon: <Sparkles className={config.mode === 'HIGH' ? 'text-yellow-400' : 'text-blue-400'} size={18} />
          });

          // STEP 7B: Auto-adaptive Music
          if (preferences.autoStartFocusMusic && config.musicConfig?.enabled) {
             // Calculate target intensity based on config and preferences
             const base = preferences.focusMusicMood;
             const recommended = config.recommendedFocusIntensity;
             let target = recommended;
             if (target > base + 15) target = base + 15;
             if (target < base - 15) target = base - 15;

             setIntensity(target);
             setIsPlaying(true);
          }
      }

      // 4. Start Timer
      if (!isActive) {
           switchMode('focus');
           setTimeout(() => toggleTimer(), 100); 
      }

      // 5. Navigate
      setPracticeMode('adaptive');
      setCurrentPage('PracticeNow');
  };

  const handleEnvironmentSelect = (env: 'Home' | 'Library') => {
      setIsEnvironmentDialogOpen(false);
      setPracticeEnvironment(env);
      
      // Auto Start Pomodoro
      if (preferences.autoStartPomodoro) {
          setFocusDuration(preferences.defaultPomodoroDuration);
          if (!isActive) {
              switchMode('focus');
              setTimeout(() => toggleTimer(), 100); 
          }
      }

      // Auto Launch Focus Session (Home Only)
      if (env === 'Home' && preferences.autoLaunchFocusSession) {
          setIsFocusSessionDialogOpen(true);
      }

      setPracticeMode('adaptive');
      setCurrentPage('PracticeNow');
  };
  
  const handleReviewItemClick = (item: ReviewItem) => {
      // Find the course in the courses list by id
      const course = courses.find(c => c.id === item.id);
      if (course) {
          handleViewCourse(course);
      } else {
          // Fallback to title match if ID fails (for legacy or transition)
          const fallback = courses.find(c => c.title === item.title);
          if (fallback) {
              handleViewCourse(fallback);
          } else {
              console.warn("Course not found for review item:", item.title);
              setCurrentPage('Courses');
          }
      }
  };

  // Handlers
  const handleCreatePeriodRequest = () => {
      setEditingPeriod(null);
      setIsCreatePeriodOpen(true);
      setReturnToSubject(true);
  };

  const handleEditPeriodRequest = (period: StudyPeriod) => {
      setEditingPeriod(period);
      setIsCreatePeriodOpen(true);
  };

  const handleDirectAddPeriod = () => {
      setEditingPeriod(null);
      setIsCreatePeriodOpen(true);
  };

  const handleCreateSubjectRequest = () => {
      setEditingSubject(null);
      setIsAddSubjectOpen(true);
      setReturnToCourse(true);
  };

  const handleEditSubjectRequest = (subject: Subject) => {
      setEditingSubject(subject);
      setIsAddSubjectOpen(true);
  };

  const handlePeriodCreated = (newPeriod: StudyPeriod) => {
    const next = [...periods, newPeriod];
    setPeriods(next);
    setSelectedPeriodId(newPeriod.id);
    storage.savePeriods(next);
    
    if (returnToSubject) {
        setTimeout(() => {
            setIsAddSubjectOpen(true);
            setReturnToSubject(false);
        }, 100);
    }
  };

  const handlePeriodEdited = (updatedPeriod: StudyPeriod) => {
      const next = periods.map(p => p.id === updatedPeriod.id ? updatedPeriod : p);
      setPeriods(next);
      storage.savePeriods(next);
  };

  const handlePeriodDeleted = (periodId: string) => {
      const next = periods.filter(p => p.id !== periodId);
      setPeriods(next);
      storage.savePeriods(next);
      if (selectedPeriodId === periodId) {
          setSelectedPeriodId("");
      }
  };

  const handleSubjectCreated = (newSubject: any) => {
      setSubjects(prev => {
          const next = [...prev, newSubject];
          storage.saveSubjects(next);
          return next;
      });

      if (returnToCourse) {
          setTimeout(() => {
              setIsAddCourseOpen(true);
              setReturnToCourse(false);
          }, 100);
      }
  };

  const handleSubjectEdited = (updatedSubject: Subject) => {
      const oldSubjectName = editingSubject?.name;
      
      let nextSubjects: Subject[] = [];
      setSubjects(prev => {
          nextSubjects = prev.map(s => s.name === oldSubjectName ? updatedSubject : s);
          return nextSubjects;
      });
      // Defer saving until we have the new state, but here we calculated it.
      storage.saveSubjects(nextSubjects);

      if (oldSubjectName && oldSubjectName !== updatedSubject.name) {
          let updatedCourses: any[] = [];
          setCourses(prev => {
              updatedCourses = prev.map(c => {
                  if (c.category === oldSubjectName) {
                      return { ...c, category: updatedSubject.name };
                  }
                  return c;
              });
              return updatedCourses;
          });
          storage.saveCourses(updatedCourses);
      }
  };

  const handleSubjectDeleted = (subjectName: string) => {
      setSubjects(prev => {
          const next = prev.filter(s => s.name !== subjectName);
          storage.saveSubjects(next);
          return next;
      });
  };

  const handleCourseCreated = (newCourse: any) => {
      setCourses(prev => {
          const next = [...prev, newCourse];
          storage.saveCourses(next);
          return next;
      });
      incrementCourseCount();
  };

  const handleCoursesCreated = (newCourses: any[]) => {
      setCourses(prev => {
          const next = [...prev, ...newCourses];
          storage.saveCourses(next);
          return next;
      });
      incrementCourseCount(newCourses.length);
  };

  const handleCourseUpdated = (updatedCourse: any) => {
      setCourses(prev => {
          const next = prev.map(c => c.id === updatedCourse.id ? updatedCourse : c);
          storage.saveCourses(next);
          return next;
      });
  };

  const handleDeleteCourse = (courseId: string) => {
      if (window.confirm("Are you sure you want to delete this course?")) {
          setCourses(prev => {
              const next = prev.filter(c => c.id !== courseId);
              storage.saveCourses(next);
              return next;
          });
      }
  };

  const getReviewListItems = (): ReviewItem[] => {
      if (selectedStat === STAT_TO_LEARN) {
          return activeCourses
            .filter(c => (c.progress || 0) === 0)
            .map(c => ({
                id: c.id,
                title: c.title,
                category: c.category,
                primaryStat: c.date ? `${t("Added")} ${formatDistanceToNow(new Date(c.date))} ago` : t("Not started")
            }));
      }
      
      if (selectedStat === STAT_TO_REVIEW) {
          return activeCourses
            .filter(c => (c.progress || 0) > 0 && (c.progress || 0) < 80)
            .map(c => ({
                id: c.id,
                title: c.title,
                category: c.category,
                primaryStat: c.date ? `${t("Last reviewed")}: ${formatDistanceToNow(new Date(c.date))} ago` : t("In progress"),
                secondaryStat: `${t("Knowledge Level")}: ${c.progress}%`
            }));
      }

      if (selectedStat === STAT_LEARNED) {
          return activeCourses
            .filter(c => (c.progress || 0) >= 80)
            .map(c => ({
                id: c.id,
                title: c.title,
                category: c.category,
                primaryStat: c.date ? `${t("Reviewed")} ${formatDistanceToNow(new Date(c.date))} ago` : t("Mastered"),
                secondaryStat: (
                    <span className="text-green-400 flex items-center gap-1 font-bold">
                        {t("Mastered")} <Check size={14} strokeWidth={3} />
                    </span>
                )
            }));
      }
      
      return [];
  };

  const renderPage = () => {
    // Auth Loading State
    if (authLoading) {
        console.log('[App] Rendering loading screen (authLoading=true)');
        return (
            <div className={`fixed inset-0 z-50 flex items-center justify-center ${isDarkTheme ? 'bg-[#1e1b4b]' : 'bg-[#5b21b6]'}`}>
                 <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
            </div>
        );
    }

    if (currentPage === 'ResetPassword') {
        return (
            <ResetPassword 
                onComplete={() => {
                    setCurrentPage('Home');
                }}
            />
        );
    }

    // Show onboarding if needed (handles login/signup too)
    if (currentPage === 'Onboarding') {
        const hasOnboarded = localStorage.getItem('hasOnboarded') === 'true';
        // If logged out: force login/intro. If logged in: probably about-you
        const initialView = !session 
            ? 'intro' 
            : 'about-you';
            
        return <Onboarding onComplete={handleOnboardingComplete} initialView={initialView as any} />;
    }

    if (currentPage === 'Tutorial') {
        return (
            <Tutorial 
                onNavigate={setCurrentPage}
                onOpenPomodoro={() => setIsPomodoroOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
                onStartTour={() => {
                    setCurrentPage('Home');
                    setRunTour(false);
                    setStepIndex(0);
                    // Increased timeout to ensure DOM is fully ready before tour starts
                    setTimeout(() => setRunTour(true), 500);
                }}
            />
        );
    }

    if (currentPage === 'Courses') {
        return (
            <Courses 
                onNavigate={setCurrentPage}
                onOpenChat={handleOpenChat}
                onOpenPomodoro={() => setIsPomodoroOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
                periods={periods}
                setPeriods={setPeriods}
                subjects={subjects}
                setSubjects={setSubjects}
                courses={courses}
                setCourses={setCourses}
                isCreatePeriodOpen={isCreatePeriodOpen}
                setIsCreatePeriodOpen={setIsCreatePeriodOpen}
                isAddSubjectOpen={isAddSubjectOpen}
                setIsAddSubjectOpen={setIsAddSubjectOpen}
                isAddCourseOpen={isAddCourseOpen}
                setIsAddCourseOpen={setIsAddCourseOpen}
                onCreatePeriodRequest={handleCreatePeriodRequest}
                onCreateSubjectRequest={handleCreateSubjectRequest}
                onEditPeriodRequest={handleEditPeriodRequest}
                onDirectAddPeriod={handleDirectAddPeriod}
                onEditSubjectRequest={handleEditSubjectRequest}
                viewingCourse={viewingCourse}
                setViewingCourse={setViewingCourse}
                selectedPeriodId={selectedPeriodId}
                onSelectPeriod={setSelectedPeriodId}
                selectedSubject={selectedSubject}
                onSelectSubject={setSelectedSubject}
                onDeleteCourse={handleDeleteCourse}
                onDeletePeriod={handlePeriodDeleted}
                onDeleteSubject={handleSubjectDeleted}
            />
        );
    }

    if (currentPage === 'Settings') {
        return (
            <Settings 
                onNavigate={setCurrentPage} 
                onAddClick={handleAddClick} 
                onConfigurePathClick={() => setIsLearningPathOpen(true)}
                onConfigurePracticeModeClick={() => setIsPracticeModeOpen(true)}
                onOpenPomodoro={() => setIsPomodoroOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
            />
        );
    }

    if (currentPage === 'LearningPath') {
        return (
            <LearningPath 
                onNavigate={setCurrentPage}
                onAddClick={handleAddClick} 
                onClockClick={() => setIsPomodoroOpen(true)}
                onProfileClick={() => setIsProfileOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
            />
        );
    }

    if (currentPage === 'Tools') {
        return (
            <Tools 
                onNavigate={setCurrentPage}
                onAddClick={handleAddClick} 
                onClockClick={() => setIsPomodoroOpen(true)}
                onProfileClick={() => setIsProfileOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
            />
        );
    }

    if (currentPage === 'Wellbeing') {
        return (
            <Wellbeing 
                onNavigate={setCurrentPage}
                onAddClick={handleAddClick} 
                onClockClick={() => setIsPomodoroOpen(true)}
                onProfileClick={() => setIsProfileOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
                onOpenMentalCheck={() => {
                    setChatbotInitialMessage("How is your mind feeling right now?");
                    setChatbotSuggestedPrompts([
                        "I'm feeling anxious or pressured",
                        "My brain feels heavy and tired",
                        "I'm having trouble caring", 
                        "I feel completely overwhelmed",
                        "I can't seem to stay focused"
                    ]);
                    setIsChatbotOpen(true);
                }}
            />
        );
    }

    if (currentPage === 'ExamPractice') {
        return (
            <ExamPractice 
                onNavigate={setCurrentPage}
                onAddClick={handleAddClick} 
                onClockClick={() => setIsPomodoroOpen(true)}
                onProfileClick={() => setIsProfileOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
            />
        );
    }

    if (currentPage === 'GPACalculator') {
        return (
            <GPACalculator 
                onNavigate={setCurrentPage}
                onAddClick={handleAddClick} 
                onClockClick={() => setIsPomodoroOpen(true)}
                onProfileClick={() => setIsProfileOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
            />
        );
    }

    if (currentPage === 'GradeEstimator') {
        return (
            <GradeEstimator 
                onNavigate={setCurrentPage}
                onAddClick={handleAddClick} 
                onClockClick={() => setIsPomodoroOpen(true)}
                onProfileClick={() => setIsProfileOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
            />
        );
    }

    if (currentPage === 'PomodoroTimer') {
        return (
            <PomodoroTimer 
                onNavigate={setCurrentPage}
                onAddClick={handleAddClick} 
                onClockClick={() => setIsPomodoroOpen(true)}
                onProfileClick={() => setIsProfileOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
            />
        );
    }

    if (currentPage === 'FlashcardMaker') {
        return (
            <FlashcardMaker 
                onNavigate={setCurrentPage}
                onAddClick={handleAddClick} 
                onClockClick={() => setIsPomodoroOpen(true)}
                onProfileClick={() => setIsProfileOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
            />
        );
    }

    if (currentPage === 'Schedule') {
        return (
            <SchedulePlanner 
                onNavigate={setCurrentPage}
                onAddClick={handleAddClick} 
                onClockClick={() => setIsPomodoroOpen(true)}
                onProfileClick={() => setIsProfileOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
                matrixTasks={matrixTasks}
                onAddMatrixTask={handleAddMatrixTask}
                onDeleteMatrixTask={handleDeleteMatrixTask}
                onOpenMatrix={() => setIsMatrixOpen(true)}
            />
        );
    }

    if (currentPage === 'ResourceLibrary') {
        return (
            <ResourceLibrary 
                onNavigate={setCurrentPage} 
                subjects={subjects} 
                courses={courses}
                onUploadClick={() => {
                    if (checkAccess('create_course')) {
                        setIsAddCourseOpen(true);
                    }
                }}
                onAddClick={handleAddClick} 
                onAddCourses={handleCoursesCreated}
                onClockClick={() => setIsPomodoroOpen(true)}
                onProfileClick={() => setIsProfileOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
            />
        );
    }

    if (currentPage === 'Mistakes') {
        return (
            <Mistakes 
                onNavigate={setCurrentPage}
                onAddClick={handleAddClick} 
                onClockClick={() => setIsPomodoroOpen(true)}
                onProfileClick={() => setIsProfileOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
            />
        );
    }

    if (currentPage === 'Podcasts') {
        return (
            <Podcasts 
                onNavigate={setCurrentPage} 
                subjects={subjects}
                onAddSubject={() => setIsAddSubjectOpen(true)}
                onAddClick={handleAddClick} 
                onClockClick={() => setIsPomodoroOpen(true)}
                onProfileClick={() => setIsProfileOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
            />
        );
    }

    if (currentPage === 'NotesEditor') {
        return (
            <NotesEditor 
                onNavigate={setCurrentPage} 
                onClockClick={() => setIsPomodoroOpen(true)}
            />
        );
    }

    if (currentPage === 'PracticeNow') {
        return (
            <PracticeNow 
                onBack={() => setCurrentPage('Home')} 
                courses={courses}
                subjects={subjects}
                periods={periods}
                mode={practiceMode}
                capacityConfig={capacityConfig} // Pass the intelligent config
                onAddClick={handleAddClick} 
                onClockClick={() => setIsPomodoroOpen(true)}
                onProfileClick={() => setIsProfileOpen(true)}
                onWellbeingClick={() => setCurrentPage('Wellbeing')}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
            />
        );
    }

    if (currentPage === 'Chatbot') {
        return (
            <Chatbot 
                onNavigate={setCurrentPage}
                onClockClick={() => setIsPomodoroOpen(true)}
                onProfileClick={() => setIsProfileOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
                courses={courses}
            />
        );
    }

    if (currentPage === 'OralPreparation') {
        return (
            <OralPreparation
                onNavigate={setCurrentPage}
                onAddClick={handleAddClick} 
                onClockClick={() => setIsPomodoroOpen(true)}
                onProfileClick={() => setIsProfileOpen(true)}
                onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
                courses={courses}
            />
        );
    }

    // Home Page
    return (
        <div className={`min-h-screen text-white font-sans selection:bg-purple-500/30 transition-colors duration-500`}>
            {/* Sidebar */}
            <Sidebar 
                currentPage={currentPage} 
                onNavigate={(page) => {
                     if (page === 'FocusSession') {
                         setIsFocusSessionDialogOpen(true);
                     } else if (page === 'Tutorial') {
                         setIsTutorialOpen(true);
                     } else {
                         setCurrentPage(page);
                     }
                }} 
                onSupportClick={() => setIsSupportPopupOpen(true)}
            />

            {/* Main Content */}
            <main className={`relative z-10 min-h-screen transition-all duration-300 ${isCollapsed ? 'md:pl-20' : 'md:pl-64'} pb-24 md:pb-0`}>
                <div className="p-4 md:p-8 max-w-[1600px] mx-auto">
                    <Header 
                        onAddClick={handleAddClick} 
                        onProfileClick={() => setIsProfileOpen(true)}
                        onClockClick={() => setIsPomodoroOpen(true)}
                        onWellbeingClick={() => setCurrentPage('Wellbeing')}
                        onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
                        onTutorialClick={() => setIsTutorialOpen(true)}
                    />

                    {/* Stats Row */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                        <StatCard 
                            id="tour-stat-learn"
                            icon={BookOpen} 
                            label={t("To Learn")}
                            value={toLearnCount.toString()} 
                            color="text-blue-400"
                            isHighlighted={selectedStat === STAT_TO_LEARN}
                            onClick={() => setSelectedStat(STAT_TO_LEARN)}
                            highlightColor="blue"
                        />
                        <StatCard 
                            icon={Clock} 
                            label={t("To Review")}
                            value={toReviewCount.toString()} 
                            color="text-orange-400"
                            isHighlighted={selectedStat === STAT_TO_REVIEW}
                            onClick={() => setSelectedStat(STAT_TO_REVIEW)}
                            highlightColor="orange"
                        />
                        <StatCard 
                            icon={Target} 
                            label={t("Learned")} 
                            value={learnedCount.toString()} 
                            color="text-green-400"
                            isHighlighted={selectedStat === STAT_LEARNED}
                            onClick={() => setSelectedStat(STAT_LEARNED)}
                            highlightColor="green"
                        />
                    </div>

                    {/* Main Dashboard Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                        {/* Left Column (Wider) */}
                        <div className="lg:col-span-8">
                            <PracticeCard  
                                periods={activePeriod ? [activePeriod] : []}
                                subjects={activeSubjects}
                                courses={activeCourses}
                                onSettingsClick={() => setIsStudyPreferencesOpen(true)}
                                onStartPractice={handleStartPractice}
                                onAddCourse={() => setCurrentPage('Courses')}
                                onMistakesClick={() => setCurrentPage('Mistakes')}
                            />
                            <ReviewList 
                                title={selectedStat === STAT_TO_REVIEW ? t('To Review') : selectedStat === STAT_LEARNED ? t('Learned') : t('To Learn')}
                                items={getReviewListItems()}
                                onViewCourse={handleReviewItemClick}
                                onAddCourse={() => setCurrentPage('Courses')}
                            />
                        </div>

                        {/* Right Column (Narrower) */}
                        <div className="lg:col-span-4 flex flex-col gap-6">
                            <div className="h-[320px]">
                                <ScheduleCard onNavigate={setCurrentPage} />
                            </div>
                            <div className="flex-1">
                                <ExamCard subjects={activeSubjects} period={activePeriod} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Floating Action Button (Support/Chat) - MOVED TO GLOBAL */}
                
                <BottomNav currentPage={currentPage} onNavigate={(page) => {
                     if (page === 'FocusSession') {
                         setIsFocusSessionDialogOpen(true);
                     } else {
                         setCurrentPage(page);
                     }
                }} />
            </main>
            
            {/* Prioritization Trigger Zone (Top Right) - Removed from here to make global */}
        </div>
    );
  };

  return (
    <FlashcardProvider subjects={subjects}>
      <MistakeProvider>
        <Joyride 
            steps={tourSteps} 
            run={runTour} 
            stepIndex={stepIndex}
            continuous={true} 
            showSkipButton={true}
            showProgress={true}
            callback={handleJoyrideCallback}
            disableOverlayClose={true}
            floaterProps={{ disableAnimation: true }}
            styles={{
                options: {
                    zIndex: 10000,
                    primaryColor: '#8b5cf6',
                    textColor: '#0f172a',
                    backgroundColor: '#ffffff',
                }
            }}
        />
        <AnimatedBackground mode={capacityConfig?.mode} />
        {renderPage()}

        {/* Global Prioritization Trigger (Right Edge) - Only when logged in */}
        {session && currentPage !== 'Onboarding' && (
          <>
            <div 
                className="fixed top-0 right-0 bottom-0 w-2 z-50 cursor-default hover:bg-white/5 transition-colors"
                onMouseEnter={() => setIsMatrixOpen(true)}
            />

            <EisenhowerMatrix 
                isOpen={isMatrixOpen}
                onClose={() => setIsMatrixOpen(false)}
                tasks={matrixTasks}
                onAddTask={handleAddMatrixTask}
                onDeleteTask={handleDeleteMatrixTask}
            />
          </>
        )}

        {session && currentPage !== 'Onboarding' && (
            <>
                {/* Floating Action Button (Support/Chat) */}
                <div className="fixed bottom-8 right-8 z-50">
                    <div className="relative">
                        {/* Pulse animation ring */}
                        <div className="absolute inset-0 rounded-full bg-purple-500/30 animate-ping"></div>
                        
                        {/* Main button */}
                        <button 
                            id="tour-chatbot"
                            onClick={() => setIsChatbotOpen(true)}
                            className="relative w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center hover:scale-110 hover:shadow-2xl transition-all duration-300 shadow-lg group"
                        >
                            {/* Icon */}
                            <svg 
                                className="w-8 h-8 text-white group-hover:scale-110 transition-transform" 
                                viewBox="0 0 24 24" 
                                fill="none" 
                                stroke="currentColor" 
                                strokeWidth="2"
                            >
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                                <circle cx="9" cy="10" r="1" fill="currentColor" />
                                <circle cx="15" cy="10" r="1" fill="currentColor" />
                                <path d="M9 14s1 1 3 1 3-1 3-1" strokeLinecap="round" />
                            </svg>
                            
                            {/* Question mark badge */}
                            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-gray-900 border-2 border-white flex items-center justify-center text-white text-xs font-bold shadow-md">
                                ?
                            </div>
                        </button>
                    </div>
                </div>

                <SupportModal 
                    isOpen={isChatbotOpen} 
                    onOpenChange={(open) => {
                        setIsChatbotOpen(open);
                        if (!open) {
                            // Reset state when closed
                            setTimeout(() => {
                                setChatbotInitialMessage(null);
                                setChatbotSuggestedPrompts(undefined);
                                setChatContext({}); 
                            }, 300);
                        }
                    }} 
                    messages={chatMessages}
                    onMessagesChange={setChatMessages}
                    onNavigate={setCurrentPage} 
                    initialBotMessage={chatbotInitialMessage}
                    suggestedPrompts={chatbotSuggestedPrompts}
                    {...chatContext}
                    onMessageHandled={() => setChatContext(prev => ({ ...prev, startMessage: null, startImage: null }))}
                />
                <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />
            </>
        )}
        
        {/* Global Dialogs */}
        <PaywallModal />
        <AddCourseDialog 
            isOpen={isAddCourseOpen}
            onOpenChange={setIsAddCourseOpen}
            subjects={subjects}
            courses={activeCourses}
            initialSubject={selectedSubject?.name}
            onAddCourse={handleCourseCreated}
            onUpdateCourse={handleCourseUpdated}
            onCreateSubjectRequest={handleCreateSubjectRequest}
        />

        <AddSubjectDialog
            isOpen={isAddSubjectOpen}
            onOpenChange={(open) => {
                setIsAddSubjectOpen(open);
                if (!open) setEditingSubject(null); // Clear editing state on close
            }}
            periods={periods}
            initialPeriodId={selectedPeriodId}
            onAddSubject={handleSubjectCreated}
            onCreatePeriodRequest={handleCreatePeriodRequest}
            subjectToEdit={editingSubject}
            onEditSubject={handleSubjectEdited}
        />

        <CreatePeriodDialog
            isOpen={isCreatePeriodOpen}
            onOpenChange={setIsCreatePeriodOpen}
            onAddPeriod={handlePeriodCreated}
            periodToEdit={editingPeriod}
            onEditPeriod={handlePeriodEdited}
        />
        <LearningPathDialog 
            isOpen={isLearningPathOpen} 
            onOpenChange={(open) => {
                setIsLearningPathOpen(open);
                if (!open && returnToPreferences) {
                    setTimeout(() => setIsStudyPreferencesOpen(true), 150);
                    setReturnToPreferences(false);
                }
            }} 
        />
        <StudyPreferencesDialog 
            isOpen={isStudyPreferencesOpen}
            onOpenChange={setIsStudyPreferencesOpen}
            onConfigurePath={() => {
                setReturnToPreferences(true);
                setIsLearningPathOpen(true);
            }}
            onConfigureMode={() => {
                setReturnToPreferences(true);
                setIsPracticeModeOpen(true);
            }}
        />
        <PracticeModeDialog 
            isOpen={isPracticeModeOpen}
            onOpenChange={(open) => {
                setIsPracticeModeOpen(open);
                if (!open && returnToPreferences) {
                    setTimeout(() => setIsStudyPreferencesOpen(true), 150);
                    setReturnToPreferences(false);
                }
            }}
            selectedMode={practiceMode}
            onSelectMode={setPracticeMode}
            periods={activePeriod ? [activePeriod] : []}
            subjects={activeSubjects}
            courses={activeCourses}
            onStart={() => {
                setReturnToPreferences(false);
                setCurrentPage('PracticeNow');
            }}
            onExamPracticeStart={() => {
                setReturnToPreferences(false);
                setCurrentPage('ExamPractice');
            }}
        />
        <PomodoroDialog
            isOpen={isPomodoroOpen}
            onOpenChange={setIsPomodoroOpen}
        />
        <NoCoursesDialog
            isOpen={isNoCoursesDialogOpen}
            onOpenChange={setIsNoCoursesDialogOpen}
            onAddCourse={handleAddClick}
        />
        <MentalCheckGuide 
        isOpen={isMentalCheckOpen} 
        onOpenChange={setIsMentalCheckOpen} 
        onNavigate={setCurrentPage}
        onSupportClick={() => setIsSupportPopupOpen(true)}
      />

      <DailyMoodCheckin userId={session?.user?.id} currentPage={currentPage} />
        <BedtimeNotifier onNavigate={setCurrentPage} />
        
        <Dialog open={isTutorialOpen} onOpenChange={setIsTutorialOpen}>
            <DialogContent 
                className={`max-w-[95vw] sm:max-w-[95vw] w-full h-[95vh] p-0 gap-0 overflow-hidden border-none [&>button]:text-white`}
                style={{ backgroundColor: '#1e1b4b' }}
            >
                <DialogHeader className={`p-6 pb-0 space-y-1 text-left shrink-0 shadow-sm shadow-black/20`} style={{ backgroundColor: '#1e1b4b' }}>
                    <DialogTitle className={`text-xl font-bold text-white`}>App Guide</DialogTitle>
                    <DialogDescription className={'text-white/80'}>
                        Your intelligent study companion guide
                    </DialogDescription>
                    <div className={`h-[1px] mt-[10px] -mx-6 bg-white/10`} />
                </DialogHeader>
                <div className="flex-1 overflow-hidden">
                    <Tutorial 
                        isDialog={true}
                        onNavigate={setCurrentPage}
                        onOpenPomodoro={() => setIsPomodoroOpen(true)}
                        onFocusSessionClick={() => setIsFocusSessionDialogOpen(true)}
                        onClose={() => setIsTutorialOpen(false)}
                        onStartTour={() => {
                            setCurrentPage('Home');
                            setRunTour(false);
                            setTimeout(() => setRunTour(true), 100);
                        }}
                    />
                </div>
            </DialogContent>
        </Dialog>

        <Toaster theme="dark" />
        <GlobalProcessBar />
        <ProcessingStatus />
        <MusicPlayerDialog />
        <RelaxSoundMiniPlayer onMaximize={() => {
          // The RelaxSoundsDialog is managed by ToolsBar, so we need to trigger it through wellbeing tools
          // For now, we'll just show a toast to guide users
          toast.info('Open Wellbeing Tools (❤️) to adjust sound settings');
        }} />
        <ProfileDialog 
            isOpen={isProfileOpen} 
            onOpenChange={setIsProfileOpen} 
        />
        <EnvironmentSelectionDialog 
            isOpen={isEnvironmentDialogOpen}
            onOpenChange={setIsEnvironmentDialogOpen}
            onSelect={handleEnvironmentSelect}
        />

        {/* Persistent Focus Session */}
        {(currentPage === 'FocusSession' || isFocusSessionActive || isFocusSessionDialogOpen) && (
            <div className={
                isFocusSessionDialogOpen 
                  ? "fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" // Dialog Mode
                  : currentPage === 'FocusSession'
                    ? "fixed inset-0 z-50" // Full Page Mode
                    : "fixed inset-0 z-50 pointer-events-none" // Mini Player Mode
            }>
                {/* Inner Container for Dialog Mode */}
                <div className={
                     isFocusSessionDialogOpen
                       ? "w-full max-w-md max-h-[90vh] bg-[#1e1b4b] text-white border border-white/10 rounded-2xl overflow-y-auto shadow-2xl relative"
                       : "w-full h-full"
                }>
                    <FocusSession 
                        onNavigate={(page) => {
                             if (isFocusSessionDialogOpen) {
                                  // If minimizing or closing from dialog
                                  setIsFocusSessionDialogOpen(false);
                                  // If session is active, it will fall back to Mini Player (isFocusSessionActive is true)
                             } else {
                                  setCurrentPage(page);
                             }
                        }}
                        isPageActive={isFocusSessionDialogOpen || currentPage === 'FocusSession'}
                        isDialog={isFocusSessionDialogOpen}
                        onSessionStart={() => setIsFocusSessionActive(true)}
                        onSessionEnd={() => {
                            setIsFocusSessionActive(false);
                            setIsFocusSessionDialogOpen(false);
                        }}
                    />
                </div>
            </div>
        )}

        {/* Global Upload Progress Indicator */}
        <UploadProgressIndicator />
      </MistakeProvider>
    </FlashcardProvider>
  );
}

function App() {
  console.log('[App] App component rendering...');
  
  const [showSplash, setShowSplash] = useState(() => {
    // Show splash only once per session - skip splash for faster loading during development
    try {
        const hasShown = sessionStorage.getItem('hasShownSplash');
        console.log('[App] Has shown splash before:', hasShown);
        // Force skip splash to debug loading issue
        sessionStorage.setItem('hasShownSplash', 'true');
        return false;
    } catch {
        return false; // Skip splash on error
    }
  });

  // Check for scan route
  const isScanRoute = window.location.pathname === '/scan' || window.location.search.includes('page=scan');
  
  if (isScanRoute) {
      return <MobileScan />;
  }

  // Failsafe: ensure splash doesn't show forever
  useEffect(() => {
    if (showSplash) {
      const failsafe = setTimeout(() => {
        console.warn('Splash screen failsafe triggered - forcing hide');
        setShowSplash(false);
        try {
          sessionStorage.setItem('hasShownSplash', 'true');
        } catch {}
      }, 5000); // 5 second failsafe
      return () => clearTimeout(failsafe);
    }
  }, [showSplash]);

  const handleSplashComplete = useCallback(() => {
    try {
        sessionStorage.setItem('hasShownSplash', 'true');
    } catch {}
    setShowSplash(false);
  }, []);

  // Show splash screen first
  if (showSplash) {
    return (
      <ErrorBoundary>
        <ThemeProvider>
          <Splash onComplete={handleSplashComplete} />
        </ThemeProvider>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <PomodoroProvider>
          <LanguageProvider>
            <SidebarProvider>
              <ProcessingProvider>
                <CourseSettingsProvider>
                    <PracticeBankProvider>
                      <MemoryEngineProvider>
                        <MusicPlayerProvider>
                          <TimeTrackingProvider>
                            <ScheduleProvider>
                              <UserPreferencesProvider>
                                <SubscriptionProvider>
                                  <RelaxSoundProvider>
                                    <UploadProgressProvider>
                                      <DndProvider backend={HTML5Backend}>
                                          <AppContent />
                                      </DndProvider>
                                    </UploadProgressProvider>
                                  </RelaxSoundProvider>
                                </SubscriptionProvider>
                              </UserPreferencesProvider>
                            </ScheduleProvider>
                          </TimeTrackingProvider>
                        </MusicPlayerProvider>
                      </MemoryEngineProvider>
                    </PracticeBankProvider>
                </CourseSettingsProvider>
              </ProcessingProvider>
            </SidebarProvider>
          </LanguageProvider>
        </PomodoroProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;