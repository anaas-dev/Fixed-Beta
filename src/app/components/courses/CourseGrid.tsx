import { Plus, Book } from 'lucide-react';
import { CourseCard } from './CourseCard';
import type { Subject } from './types';
import { useLanguage } from '../../context/LanguageContext';
// Use a placeholder for empty state image
const emptyStateImage = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect width='200' height='200' fill='%23f3f4f6'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' fill='%239ca3af' font-size='16' dy='.3em'%3ENo Courses%3C/text%3E%3C/svg%3E";

// Courses data
export const DEFAULT_COURSES: any[] = [];

interface CourseGridProps {
  selectedSubject?: { name: string } | null;
  subjects: Subject[];
  courses: typeof DEFAULT_COURSES;
  setCourses: (courses: typeof DEFAULT_COURSES) => void;
  isAddOpen: boolean;
  onAddOpenChange: (open: boolean) => void;
  onCreateSubjectRequest: () => void;
  onAllCoursesClick: () => void;
  onViewCourse?: (course: any) => void;
  onDeleteCourse?: (courseId: string) => void;
  theme?: 'light' | 'dark';
}

export function CourseGrid({ 
  selectedSubject, 
  subjects, 
  courses, 
  isAddOpen,
  onAddOpenChange,
  onAllCoursesClick,
  onViewCourse,
  onDeleteCourse,
  theme = 'dark'
}: CourseGridProps) {
  const isDark = theme === 'dark';
  const textColor = isDark ? 'text-white' : 'text-slate-900';
  const subTextColor = isDark ? 'text-white/40' : 'text-slate-500';
  const buttonBg = isDark ? 'bg-[#2e1065] text-white border-white/10 hover:bg-[#3b157a]' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50';
  const emptyStateIconBg = isDark ? 'bg-white/5' : 'bg-slate-100';
  
  const { t } = useLanguage();
  
  // Filter courses based on selected subject
  const displayCourses = selectedSubject 
    ? courses.filter(c => c.category?.toLowerCase() === selectedSubject.name.toLowerCase())
    : [];

  const handleOpenAdd = () => {
      onAddOpenChange(true);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className={`text-xl font-bold ${textColor}`}>{t('courses.title')}</h2>
        <div className="flex gap-4">
          <button 
            onClick={handleOpenAdd}
            className={`p-2 rounded-lg transition-colors border flex items-center justify-center ${isDark ? 'bg-[#2e1065] text-white hover:bg-[#3b157a] border-white/10' : 'bg-purple-600 text-white hover:bg-purple-700 border-transparent shadow-sm'}`}
            title={t('courses.addCourse')}
          >
            <Plus size={20} />
          </button>
          <button 
            onClick={onAllCoursesClick}
            className={`px-4 py-2 text-sm font-bold rounded-xl transition-colors border ${buttonBg}`}
          >
            All {t('courses.title')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {displayCourses.length === 0 ? (
            <div className={`col-span-full flex flex-col items-center justify-center py-12 ${subTextColor}`}>
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${emptyStateIconBg}`}>
                    <img src={emptyStateImage} alt="Empty State" className="w-8 h-8 opacity-50" />
                </div>
                <p>No {t('courses.title').toLowerCase()} found for this {t('Subjects').toLowerCase()}.</p>
                <button 
                    onClick={handleOpenAdd}
                    className="mt-4 text-purple-400 hover:text-purple-300 text-sm font-bold"
                >
                    {t('courses.addCourse')}
                </button>
            </div>
        ) : (
            displayCourses.map(course => {
              const subject = subjects.find(s => s.name === course.category);
              const status = (course.progress || 0) >= 80 ? 'Learned' : 'To Review';
              
              return (
                <CourseCard 
                    key={course.id}
                    title={course.title}
                    category={course.category}
                    icon={subject?.icon}
                    progress={course.progress}
                    difficulty={course.difficulty}
                    status={status}
                    onViewClick={() => onViewCourse && onViewCourse(course)}
                    onDelete={() => onDeleteCourse && onDeleteCourse(course.id)}
                    theme={theme}
                />
              );
            })
        )}
      </div>
    </div>
  );
}
