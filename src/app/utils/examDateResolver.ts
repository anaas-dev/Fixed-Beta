/**
 * EXAM DATE INHERITANCE (CRITICAL)
 * 
 * Every course must resolve to one effective exam date, even if unknown.
 * 
 * Resolution order:
 * 1. course.exam_date (from course settings)
 * 2. else subject.exam_date
 * 3. else period.end_date
 * 
 * This date is used for:
 * - exam pressure
 * - prioritization
 * - Practice Now ordering
 * - gating learning vs review
 */

import { parseISO } from 'date-fns';

interface CourseSettings {
  courseId: string;
  exams: Array<{ dateISO: string; type: string }>;
  dailyNewCap: number;
}

interface Subject {
  name: string;
  examDate?: Date;
  periodIds?: string[];
  [key: string]: any;
}

interface StudyPeriod {
  id: string;
  name: string;
  startDate: Date;
  endDate: Date;
  examType: string;
}

interface Course {
  id: string;
  title: string;
  category: string; // This is the subject name
  [key: string]: any;
}

/**
 * Resolves the effective exam date for a course following the inheritance hierarchy
 * 
 * @param course - The course object
 * @param courseSettings - Course-specific settings including exam dates
 * @param subjects - Array of all subjects
 * @param periods - Array of all study periods
 * @returns The effective exam date for the course, or undefined if none can be resolved
 */
export function resolveEffectiveExamDate(
  course: Course,
  courseSettings: CourseSettings | null,
  subjects: Subject[],
  periods: StudyPeriod[]
): Date | undefined {
  // Step 1: Check course.exam_date (from course settings)
  if (courseSettings?.exams && courseSettings.exams.length > 0) {
    // Get the nearest future exam from the course settings
    const now = new Date();
    const futureExams = courseSettings.exams
      .map(e => ({ ...e, date: parseISO(e.dateISO) }))
      .filter(e => e.date > now)
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    
    if (futureExams.length > 0) {
      return futureExams[0].date;
    }
  }

  // Step 2: Check subject.exam_date
  const subject = subjects.find(s => s.name === course.category);
  if (subject?.examDate) {
    return subject.examDate;
  }

  // Step 3: Check period.end_date
  if (subject?.periodIds && subject.periodIds.length > 0) {
    // If subject has multiple periods, use the nearest end_date
    const relevantPeriods = periods.filter(p => subject.periodIds!.includes(p.id));
    if (relevantPeriods.length > 0) {
      const now = new Date();
      const futurePeriods = relevantPeriods
        .filter(p => p.endDate > now)
        .sort((a, b) => a.endDate.getTime() - b.endDate.getTime());
      
      if (futurePeriods.length > 0) {
        return futurePeriods[0].endDate;
      }
    }
  }

  // No exam date could be resolved
  return undefined;
}

/**
 * Resolves the effective exam type for a course following the inheritance hierarchy
 * Used for determining the K value in exam pressure calculation
 * 
 * @param course - The course object
 * @param courseSettings - Course-specific settings including exam types
 * @param subjects - Array of all subjects
 * @param periods - Array of all study periods
 * @returns The effective exam type for the course
 */
export function resolveEffectiveExamType(
  course: Course,
  courseSettings: CourseSettings | null,
  subjects: Subject[],
  periods: StudyPeriod[]
): string {
  // Step 1: Check course exam type (from nearest course exam)
  if (courseSettings?.exams && courseSettings.exams.length > 0) {
    const now = new Date();
    const futureExams = courseSettings.exams
      .map(e => ({ ...e, date: parseISO(e.dateISO) }))
      .filter(e => e.date > now)
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    
    if (futureExams.length > 0) {
      return futureExams[0].type;
    }
  }

  // Step 2: Check subject's period exam type
  const subject = subjects.find(s => s.name === course.category);
  if (subject?.periodIds && subject.periodIds.length > 0) {
    const relevantPeriods = periods.filter(p => subject.periodIds!.includes(p.id));
    if (relevantPeriods.length > 0) {
      const now = new Date();
      const futurePeriods = relevantPeriods
        .filter(p => p.endDate > now)
        .sort((a, b) => a.endDate.getTime() - b.endDate.getTime());
      
      if (futurePeriods.length > 0) {
        return futurePeriods[0].examType;
      }
    }
  }

  // Default to "Major exam"
  return "Major exam";
}

/**
 * Gets the K value (Exam Horizon Constant) for a given exam type
 * 
 * @param examType - The type of exam
 * @returns The K value in days
 */
export function getExamHorizonConstant(examType: string): number {
  switch (examType) {
    case 'Quiz':
      return 7;
    case 'Midterm':
      return 14;
    case 'Major exam':
      return 30;
    case 'Competition':
      return 60;
    default:
      return 30; // Default to Major exam
  }
}
