import React, { useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { ArrowLeft, Plus, HelpCircle } from 'lucide-react';
import { Subject } from './types';
import { cn } from '../ui/utils';
import { useLanguage } from '../../context/LanguageContext';

interface CourseDraft {
    id: string;
    title: string;
    description?: string;
}

interface OrganizeBookModalProps {
    isOpen: boolean;
    onClose: () => void;
    bookTitle: string;
    initialCourses: CourseDraft[];
    subjects: Subject[];
    onConfirm: (courses: CourseDraft[], subject: string) => void;
}

export function OrganizeBookModal({ 
    isOpen, 
    onClose, 
    bookTitle, 
    initialCourses, 
    subjects,
    onConfirm 
}: OrganizeBookModalProps) {
    const { t } = useLanguage();
    const [courses, setCourses] = useState<CourseDraft[]>(initialCourses);
    const [selectedSubject, setSelectedSubject] = useState<string>("");
    
    // Update local state when initialCourses changes (e.g. new file uploaded)
    React.useEffect(() => {
        setCourses(initialCourses);
    }, [initialCourses]);

    const handleAddCourse = () => {
        setCourses([
            ...courses, 
            { id: Math.random().toString(), title: `New Course ${courses.length + 1}` }
        ]);
    };

    const handleRemoveCourse = (id: string) => {
        setCourses(courses.filter(c => c.id !== id));
    };

    const handleTitleChange = (id: string, newTitle: string) => {
        setCourses(courses.map(c => c.id === id ? { ...c, title: newTitle } : c));
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-[95vw] w-full h-[95vh] bg-[#0f0e17] border-white/10 text-white p-0 gap-0 overflow-hidden flex flex-col">
                <DialogTitle className="sr-only">{t("Organize Book")}</DialogTitle>
                <DialogDescription className="sr-only">
                    {t("Review and organize the generated courses.")}
                </DialogDescription>
                
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-white/10 bg-[#1e1b4b]">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" onClick={onClose} className="text-white/60 hover:text-white hover:bg-white/10">
                            <ArrowLeft size={24} />
                        </Button>
                        <div>
                            <h2 className="text-xl font-bold text-white">{t("Organize Book")}</h2>
                            <p className="text-white/60 text-sm">{t("Review and organize the generated courses.")}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" className="text-white/40 hover:text-white">
                            <HelpCircle size={20} />
                        </Button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-hidden flex flex-col md:flex-row bg-[#13112b]">
                    {/* Left Sidebar */}
                    <div className="w-full md:w-[350px] p-8 border-r border-white/10 flex flex-col gap-8 shrink-0 overflow-y-auto">
                        {/* Subject Selection */}
                        <div className="space-y-3">
                            <label className="text-sm font-bold text-white block">{t("Subject")}</label>
                            <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                                <SelectTrigger className="w-full bg-[#1e1b4b] border-white/10 text-white h-12 rounded-xl">
                                    <SelectValue placeholder={t("Select a subject...")} />
                                </SelectTrigger>
                                <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                    {subjects.map(s => (
                                        <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Add Courses Button */}
                        <div className="space-y-3">
                            <label className="text-sm font-bold text-white block">{t("Add Courses")}</label>
                            <Button 
                                onClick={handleAddCourse}
                                className="w-full h-12 bg-[#1e1b4b] border border-white/10 hover:bg-[#2e2b5b] text-white flex items-center justify-center gap-2 rounded-xl transition-colors"
                            >
                                <Plus size={16} /> {t("Add Another Course")}
                            </Button>
                        </div>
                    </div>

                    {/* Right Grid */}
                    <div className="flex-1 p-8 overflow-y-auto bg-[#0f0e17]">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {courses.map((course) => (
                                <div key={course.id} className="bg-white rounded-xl p-4 flex flex-col gap-3 group relative h-[240px] shadow-lg transition-transform hover:scale-[1.02]">
                                    {/* Skeleton Representation */}
                                    <div className="space-y-3 mb-2 opacity-60">
                                        <div className="h-2 w-3/4 bg-gray-300 rounded-full"></div>
                                        <div className="h-2 w-1/2 bg-gray-200 rounded-full"></div>
                                        <div className="h-2 w-full bg-gray-100 rounded-full"></div>
                                    </div>
                                    
                                    {/* Main Box Skeleton */}
                                    <div className="flex-1 bg-gray-100 rounded-lg w-full mb-2 border border-gray-200"></div>

                                    {/* Editable Title Overlay */}
                                    <div className="absolute inset-0 bg-[#1e1b4b]/95 opacity-0 group-hover:opacity-100 transition-all duration-200 p-6 flex flex-col justify-center items-center rounded-xl backdrop-blur-sm z-10">
                                        <p className="text-white/60 text-xs uppercase font-bold tracking-wider mb-2">{t("Edit Title")}</p>
                                        <Input 
                                            value={course.title} 
                                            onChange={(e) => handleTitleChange(course.id, e.target.value)}
                                            className="bg-white/10 border-white/20 text-white placeholder:text-white/40 mb-4 text-center h-10"
                                            placeholder={t("Course Title")}
                                        />
                                        <Button 
                                            variant="destructive" 
                                            size="sm" 
                                            onClick={() => handleRemoveCourse(course.id)}
                                            className="w-full max-w-[120px]"
                                        >
                                            {t("Remove")}
                                        </Button>
                                    </div>

                                    {/* Visible Title (Footer) */}
                                    <div className="pt-2 border-t border-gray-100">
                                        <p className="font-bold text-sm text-gray-800 truncate" title={course.title}>
                                            {course.title || "Untitled Course"}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 bg-[#1e1b4b] border-t border-white/10">
                    <Button 
                        onClick={() => onConfirm(courses, selectedSubject)}
                        disabled={!selectedSubject || courses.length === 0}
                        className="w-full h-12 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-bold rounded-xl text-lg"
                    >
                        {t("Add the Courses")}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}