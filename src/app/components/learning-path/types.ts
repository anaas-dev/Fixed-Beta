import { LucideIcon, MonitorPlay, Eye, User, Layers, Brain, Pen, FileText, Headphones, Scroll, CircleHelp, Mic, Network, Presentation } from 'lucide-react';

export type LearningMethodType = 
  | 'COURSE_VIEW'
  | 'SUMMARY'
  | 'PODCAST'
  | 'SLIDE'
  | 'MINDMAP'
  | 'FLASHCARDS'
  | 'MCQ'
  | 'WRITE'
  | 'ORAL';

export type LearningMethodMode = 'Passive' | 'Active';

export interface LearningMethod {
  id: string; // Unique ID for DND
  type: LearningMethodType;
  label: string; // Display name
  mode?: LearningMethodMode;
  icon: LucideIcon;
  isLStageOnly?: boolean;
}

export const AVAILABLE_METHODS: Omit<LearningMethod, 'id'>[] = [
  { type: 'COURSE_VIEW', label: 'Course View', mode: 'Passive', icon: Eye },
  { type: 'SUMMARY', label: 'Summary', mode: 'Passive', icon: Scroll },
  { type: 'PODCAST', label: 'Podcast', mode: 'Passive', icon: Headphones },
  { type: 'SLIDE', label: 'Slide', mode: 'Passive', icon: Presentation },
  { type: 'FLASHCARDS', label: 'Flashcards', mode: 'Active', icon: Layers },
  { type: 'MCQ', label: 'MCQ', mode: 'Active', icon: CircleHelp },
  { type: 'WRITE', label: 'Write', mode: 'Active', icon: Pen },
  { type: 'ORAL', label: 'Oral', mode: 'Active', icon: Mic },
  { type: 'MINDMAP', label: 'Mindmap', mode: 'Active', icon: Network },
];
