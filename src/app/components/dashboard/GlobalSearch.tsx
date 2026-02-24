import * as React from "react";
import { Calculator, Monitor, Stethoscope, Atom, Brain, Globe, Dna, FlaskConical, Palette, Music, BookOpen, GraduationCap } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "../ui/command";
import type { Subject } from "../courses/SubjectsList";

interface GlobalSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courses: Array<{
    id: number | string;
    title: string;
    category: string;
    [key: string]: any;
  }>;
  subjects?: Subject[];
  onSelectCourse?: (course: any) => void;
  onSelectSubject?: (subject: Subject) => void;
  theme?: 'light' | 'dark';
}

export function GlobalSearch({ open, onOpenChange, courses, subjects = [], onSelectCourse, onSelectSubject, theme = 'dark' }: GlobalSearchProps) {
  const isDark = theme === 'dark';
  const bgColor = isDark ? 'bg-[#1e1b4b]' : 'bg-white';
  const borderColor = isDark ? 'border-white/10' : 'border-slate-200';
  const textColor = isDark ? 'text-white' : 'text-slate-900';
  const subTextColor = isDark ? 'text-white/40' : 'text-slate-500';
  const inputPlaceholderColor = isDark ? 'placeholder:text-white/40' : 'placeholder:text-slate-400';
  
  // Explicitly define selected state colors to ensure contrast
  // Dark mode: Selected = White BG, Black Text. Unselected = White Text.
  const itemClasses = isDark 
      ? "text-white aria-selected:bg-white aria-selected:text-slate-900 data-[selected=true]:bg-white data-[selected=true]:text-slate-900" 
      : "text-slate-900 aria-selected:bg-slate-100 aria-selected:text-slate-900 data-[selected=true]:bg-slate-100 data-[selected=true]:text-slate-900";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className={`p-0 ${bgColor} ${borderColor} ${textColor} sm:max-w-[600px] overflow-hidden`}
      >
        <DialogTitle className="sr-only">Global Search</DialogTitle>
        <DialogDescription className="sr-only">
            Search for courses and subjects
        </DialogDescription>
        <Command className={`${bgColor} ${textColor} [&_[cmdk-group-heading]]:${subTextColor} [&_[cmdk-input-wrapper]_svg]:${subTextColor} [&_[cmdk-item]_svg]:${subTextColor}`}>
          <CommandInput 
            placeholder="Search all courses..." 
            className={`${textColor} ${inputPlaceholderColor} ${borderColor}`}
          />
          <CommandList className="max-h-[60vh] custom-scrollbar">
            <CommandEmpty className={`py-6 text-center ${subTextColor}`}>No results found.</CommandEmpty>
            
            <CommandGroup heading="Subjects" className={textColor}>
                 {subjects.map((subject, index) => {
                   const Icon = subject.icon;
                   return (
                     <CommandItem 
                        key={`${subject.name}-${index}`} 
                        onSelect={() => {
                            console.log("Selected subject:", subject.name);
                            if (onSelectSubject) onSelectSubject(subject);
                            onOpenChange(false);
                        }}
                        className={`flex items-center gap-2 cursor-pointer ${itemClasses}`}
                     >
                        {typeof Icon === 'string' ? (
                          <img src={Icon} alt={subject.name} className="mr-2 h-4 w-4 opacity-70" />
                        ) : (
                          <Icon className="mr-2 h-4 w-4 opacity-70" />
                        )}
                        <span>{subject.name}</span>
                     </CommandItem>
                   );
                 })}
            </CommandGroup>

            <CommandSeparator className={isDark ? "bg-white/10" : "bg-slate-100"} />

            <CommandGroup heading="Courses" className={textColor}>
              {courses.map((course) => {
                 const subject = subjects.find(s => s.name === course.category);
                 const Icon = subject?.icon || GraduationCap;
                 return (
                   <CommandItem 
                    key={course.id} 
                    onSelect={() => {
                        console.log("Selected course:", course.title);
                        if (onSelectCourse) onSelectCourse(course);
                        onOpenChange(false);
                    }}
                    className={`flex items-center gap-2 cursor-pointer ${itemClasses}`}
                   >
                     {typeof Icon === 'string' ? (
                        <img src={Icon} alt={course.category} className="mr-2 h-4 w-4 opacity-70" />
                     ) : (
                        <Icon className="mr-2 h-4 w-4 opacity-70" />
                     )}
                     <span>{course.title}</span>
                     <span className={`ml-auto text-xs ${subTextColor}`}>{course.category}</span>
                   </CommandItem>
                 );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}