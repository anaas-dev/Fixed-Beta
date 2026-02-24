import { useState, useCallback, useEffect } from 'react';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { Header } from '../components/dashboard/Header';
import { StudyPeriods } from '../components/courses/StudyPeriods';
import type { StudyPeriod } from '../components/courses/types';
import { SubjectsList } from '../components/courses/SubjectsList';
import type { Subject } from '../components/courses/types';
import { CourseGrid } from '../components/courses/CourseGrid';
import { SupportPopup } from '../components/dashboard/SupportPopup';
import { GlobalSearch } from '../components/dashboard/GlobalSearch';
import { AllCoursesDialog } from '../components/dashboard/AllCoursesDialog';
import { CourseDetailView } from '../components/courses/CourseDetailView';
import { BottomNav } from '../components/BottomNav';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';

interface CoursesProps {
  onNavigate: (page: string) => void;
  onOpenPomodoro: () => void;
  onOpenChat?: (context?: any) => void;
  periods: StudyPeriod[];
  setPeriods: (periods: StudyPeriod[]) => void;
  subjects: Subject[];
  setSubjects: (subjects: Subject[]) => void;
  courses: any[];
  setCourses: (courses: any[]) => void;
  isCreatePeriodOpen: boolean;
  setIsCreatePeriodOpen: (open: boolean) => void;
  isAddSubjectOpen: boolean;
  setIsAddSubjectOpen: (open: boolean) => void;
  isAddCourseOpen: boolean;
  setIsAddCourseOpen: (open: boolean) => void;
  onCreatePeriodRequest: () => void;
  onCreateSubjectRequest: () => void;
  onEditPeriodRequest: (period: StudyPeriod) => void;
  onDirectAddPeriod: () => void;
  onEditSubjectRequest: (subject: Subject) => void;
  viewingCourse: any | null;
  setViewingCourse: (course: any | null) => void;
  selectedPeriodId: string;
  onSelectPeriod: (id: string) => void;
  selectedSubject?: { name: string } | null;
  onSelectSubject?: (subject: { name: string } | null) => void;
  onFocusSessionClick?: () => void;
  onDeleteCourse?: (courseId: string) => void;
  onDeletePeriod?: (periodId: string) => void;
  onDeleteSubject?: (subjectName: string) => void;
}

export default function Courses({ 
    onNavigate,
    onOpenChat,
    periods,
    setPeriods,
    subjects,
    setSubjects,
    courses,
    setCourses,
    isCreatePeriodOpen,
    setIsCreatePeriodOpen,
    isAddSubjectOpen,
    setIsAddSubjectOpen,
    isAddCourseOpen,
    setIsAddCourseOpen,
    onCreatePeriodRequest,
    onCreateSubjectRequest,
    onEditPeriodRequest,
    onDirectAddPeriod,
    onEditSubjectRequest,
    viewingCourse,
    setViewingCourse,
    selectedPeriodId,
    onSelectPeriod,
    selectedSubject,
    onSelectSubject,
    onOpenPomodoro,
    onFocusSessionClick,
    onDeleteCourse,
    onDeletePeriod,
    onDeleteSubject
}: CoursesProps) {
  
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();

  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAllCoursesOpen, setIsAllCoursesOpen] = useState(false);

  // Keyboard Shortcut for Search
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsSearchOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const handleSelectPeriod = useCallback((id: string) => {
    onSelectPeriod(id);
    if (onSelectSubject) onSelectSubject(null);
  }, [onSelectPeriod, onSelectSubject]);

  return (
    <div className="min-h-screen font-sans selection:bg-purple-500/30 transition-colors duration-500 text-white">
        {/* Sidebar */}
        <Sidebar 
            currentPage="Courses" 
            onNavigate={onNavigate} 
            onSupportClick={() => setIsSupportPopupOpen(true)}
        />

        {/* Main Content */}
        <main className={`relative z-1 min-h-screen transition-all duration-300 ${isCollapsed ? 'md:pl-20' : 'md:pl-64'} pb-24 md:pb-0`}>
            <div id="tour-courses-view" className="p-4 md:p-8 max-w-[1600px] mx-auto">
                {viewingCourse ? (
                    <CourseDetailView 
                        key={viewingCourse.id}
                        course={viewingCourse} 
                        onBack={() => setViewingCourse(null)} 
                        onNavigate={onNavigate}
                        onAddClick={() => setIsAddCourseOpen(true)}
                        onClockClick={onOpenPomodoro}
                        onUpdateCourse={(updatedCourse) => {
                            setCourses(courses.map(c => c.id === updatedCourse.id ? updatedCourse : c));
                            setViewingCourse(updatedCourse);
                        }}
                        onOpenChat={(msg, sourceId, image, documentUrl) => {
                            if (onOpenChat) {
                                onOpenChat({
                                    startMessage: msg,
                                    sourceId,
                                    startImage: image,
                                    documentUrl,
                                    subjectContext: viewingCourse?.category
                                });
                            }
                        }}
                    />
                ) : (
                    <>
                        <Header 
                            onSearchClick={() => setIsSearchOpen(true)} 
                            onAddClick={() => setIsAddCourseOpen(true)}
                            onProfileClick={() => onNavigate('Settings')}
                            onClockClick={onOpenPomodoro}
                            onWellbeingClick={() => onNavigate('Wellbeing')}
                            onFocusSessionClick={onFocusSessionClick}
                            theme="dark"
                        />

                        <StudyPeriods 
                            periods={periods} 
                            setPeriods={setPeriods}
                            subjects={subjects}
                            courses={courses} 
                            isCreateOpen={isCreatePeriodOpen}
                            onCreateOpenChange={(open) => {
                                if (open) onDirectAddPeriod();
                                else setIsCreatePeriodOpen(false);
                            }}
                            selectedPeriodId={selectedPeriodId}
                            onSelectPeriod={handleSelectPeriod}
                            onEditPeriod={onEditPeriodRequest}
                            onDeletePeriod={onDeletePeriod}
                            theme="dark"
                        />
                        <SubjectsList 
                            periods={periods}
                            subjects={subjects}
                            setSubjects={setSubjects}
                            courses={courses}
                            isAddOpen={isAddSubjectOpen}
                            onAddOpenChange={setIsAddSubjectOpen}
                            onCreatePeriodRequest={onCreatePeriodRequest}
                            selectedPeriodId={selectedPeriodId}
                            selectedSubject={selectedSubject}
                            onSelectSubject={onSelectSubject}
                            onEditSubjectRequest={onEditSubjectRequest}
                            onDeleteSubject={onDeleteSubject}
                            theme="dark"
                        />
                        <CourseGrid 
                            selectedSubject={selectedSubject} 
                            subjects={subjects}
                            courses={courses}
                            setCourses={setCourses}
                            isAddOpen={isAddCourseOpen}
                            onAddOpenChange={setIsAddCourseOpen}
                            onCreateSubjectRequest={onCreateSubjectRequest}
                            onAllCoursesClick={() => setIsAllCoursesOpen(true)}
                            onViewCourse={setViewingCourse}
                            onDeleteCourse={onDeleteCourse}
                            theme="dark"
                        />
                    </>
                )}
            </div>

            {/* Global Chatbot Button is handled in App.tsx */}

            <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />
            <AllCoursesDialog 
                isOpen={isAllCoursesOpen} 
                onOpenChange={setIsAllCoursesOpen} 
                courses={courses} 
                subjects={subjects} 
                theme="dark"
                onDeleteCourse={onDeleteCourse}
            />
            <GlobalSearch 
                open={isSearchOpen} 
                onOpenChange={setIsSearchOpen} 
                courses={courses}
                subjects={subjects}
                onSelectCourse={setViewingCourse}
                onSelectSubject={(subject) => onSelectSubject && onSelectSubject({ name: subject.name })}
                theme="dark"
            />
            <BottomNav currentPage="Courses" onNavigate={onNavigate} />
        </main>
    </div>
  );
}
