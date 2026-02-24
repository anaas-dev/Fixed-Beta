import { useState, useMemo } from 'react';
import { Search, BookOpen } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "../ui/dialog";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { CourseCard } from '../courses/CourseCard';
import type { Subject } from '../courses/SubjectsList';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";

interface AllCoursesDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  courses: any[];
  subjects: Subject[];
  theme?: 'light' | 'dark';
  onDeleteCourse?: (courseId: string) => void;
}

export function AllCoursesDialog({ isOpen, onOpenChange, courses, subjects, theme = 'dark', onDeleteCourse }: AllCoursesDialogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [courseToDelete, setCourseToDelete] = useState<string | null>(null);
  const isDark = theme === 'dark';

  const filteredCourses = useMemo(() => {
    return courses.filter(course => 
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.category.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [courses, searchQuery]);

  const handleDeleteConfirm = () => {
    if (courseToDelete && onDeleteCourse) {
      onDeleteCourse(courseToDelete);
      setCourseToDelete(null);
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className={`sm:max-w-[1000px] border-white/10 flex flex-col max-h-[85vh] p-0 gap-0 ${isDark ? 'bg-[#1e1b4b] text-white' : 'bg-white text-slate-900 border-slate-200'}`}>
          <DialogHeader className={`p-6 pb-2 border-b space-y-1 text-left shrink-0 ${isDark ? 'border-white/5 bg-[#1e1b4b]' : 'border-slate-100 bg-white'}`}>
               <DialogTitle className="text-xl font-bold">All Courses</DialogTitle>
               <DialogDescription className={isDark ? "text-white/60" : "text-slate-500"}>Browse and search through your complete course library</DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
              <div className="relative mb-6">
                   <Search className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-white/40' : 'text-slate-400'}`} size={16} />
                   <Input 
                      placeholder="Search courses..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className={`pl-9 h-10 text-sm w-full ${isDark ? 'bg-[#2e1065]/40 border-white/10 text-white placeholder:text-white/40 focus:border-purple-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-purple-500'}`}
                   />
              </div>

              {filteredCourses.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {filteredCourses.map(course => {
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
                                  theme={theme}
                                  onDelete={() => setCourseToDelete(course.id)}
                              />
                          );
                      })}
                  </div>
              ) : (
                  <div className={`flex flex-col items-center justify-center h-40 ${isDark ? 'text-white/40' : 'text-slate-400'}`}>
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${isDark ? 'bg-white/5' : 'bg-slate-100'}`}>
                          <BookOpen className="opacity-50" size={24} />
                      </div>
                      <p className="text-sm font-medium">No courses found</p>
                      <button 
                          onClick={() => setSearchQuery("")}
                          className="mt-1 text-purple-400 hover:text-purple-300 transition-colors text-sm"
                      >
                          Clear search
                      </button>
                  </div>
              )}
          </div>

          <DialogFooter className={`p-6 pt-2 border-t shrink-0 sm:justify-end ${isDark ? 'border-white/5 bg-[#1e1b4b]' : 'border-slate-100 bg-white'}`}>
              <Button 
                  onClick={() => onOpenChange(false)}
                  className={isDark ? "bg-white/10 hover:bg-white/20 text-white border-none" : "bg-slate-100 hover:bg-slate-200 text-slate-900 border-none"}
              >
                Close
              </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!courseToDelete} onOpenChange={(open) => !open && setCourseToDelete(null)}>
        <AlertDialogContent className={isDark ? "bg-[#1e1b4b] border-white/10 text-white" : "bg-white text-slate-900 border-slate-200"}>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription className={isDark ? "text-white/60" : "text-slate-500"}>
              This action cannot be undone. This will permanently delete this course and all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={isDark ? "bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-white" : ""}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteConfirm}
              className="bg-red-500 text-white hover:bg-red-600 border-none"
            >
              Delete Course
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}