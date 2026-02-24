import { differenceInDays, isPast } from 'date-fns';

export interface Course {
  id: string;
  title: string;
  category: string;
  progress?: number;
  date?: string;
  [key: string]: any;
}

export interface Subject {
  name: string;
  examDate?: Date;
  [key: string]: any;
}

export interface MemoryItem {
  id: string;
  activated: boolean;
  learningStep?: number;
  rStage: number;
  stability: number;
  nextReviewDate: Date;
  lastReviewedDate?: Date;
  [key: string]: any;
}

export interface PrioritizedCourse {
  course: Course;
  type: 'review' | 'learn';
  priority: number;
  daysOverdue?: number;
  examDate?: Date;
  rStage?: number;
  stability?: number;
}

/**
 * Determines if a course needs to be reviewed based on memory items
 */
export function needsReview(
  courseId: string,
  memoryItems: Record<string, MemoryItem>,
  itemCourseMap: Record<string, string>
): { needs: boolean; oldestOverdue: number; rStage: number; stability: number } {
  const today = new Date();
  let hasItemsDue = false;
  let oldestOverdueDays = 0;
  let maxRStage = 0;
  let minStability = Infinity;

  // Find all memory items for this course
  for (const itemId in itemCourseMap) {
    if (itemCourseMap[itemId] === courseId) {
      const item = memoryItems[itemId];
      if (item && item.activated) {
        // Item is in review stage (R > 0)
        if (item.rStage > 0) {
          const daysUntilReview = differenceInDays(item.nextReviewDate, today);
          
          // If review is due (past or today)
          if (daysUntilReview <= 0) {
            hasItemsDue = true;
            const overdue = Math.abs(daysUntilReview);
            if (overdue > oldestOverdueDays) {
              oldestOverdueDays = overdue;
            }
          }

          if (item.rStage > maxRStage) {
            maxRStage = item.rStage;
          }
          if (item.stability < minStability) {
            minStability = item.stability;
          }
        }
      }
    }
  }

  return {
    needs: hasItemsDue,
    oldestOverdue: oldestOverdueDays,
    rStage: maxRStage,
    stability: minStability === Infinity ? 0 : minStability
  };
}

/**
 * Determines if a course needs to be learned (not yet activated)
 */
export function needsLearning(
  courseId: string,
  memoryItems: Record<string, MemoryItem>,
  itemCourseMap: Record<string, string>
): boolean {
  // A course needs learning if:
  // 1. It has items in the item-course map
  // 2. None of its items are activated yet (no items have started the learning process)
  
  let hasItems = false;
  let hasActivatedItems = false;

  for (const itemId in itemCourseMap) {
    if (itemCourseMap[itemId] === courseId) {
      hasItems = true;
      const item = memoryItems[itemId];
      if (item && item.activated) {
        hasActivatedItems = true;
        break;
      }
    }
  }

  // Needs learning if it has items but none are activated
  return hasItems && !hasActivatedItems;
}

/**
 * Gets the exam date for a course based on its subject
 */
export function getCourseExamDate(
  course: Course,
  subjects: Subject[]
): Date | undefined {
  const subject = subjects.find(s => s.name === course.category);
  return subject?.examDate;
}

/**
 * Prioritizes courses based on the learning algorithm:
 * 1. Reviews first (oldest overdue first - FIFO)
 * 2. Then new courses to learn (nearest exam date first)
 */
export function prioritizeCourses(
  courses: Course[],
  subjects: Subject[],
  memoryItems: Record<string, MemoryItem>,
  itemCourseMap: Record<string, string>
): PrioritizedCourse[] {
  const prioritized: PrioritizedCourse[] = [];

  // Step 1: Identify courses that need review
  const reviewCourses: PrioritizedCourse[] = [];
  for (const course of courses) {
    const reviewCheck = needsReview(course.id, memoryItems, itemCourseMap);
    if (reviewCheck.needs) {
      reviewCourses.push({
        course,
        type: 'review',
        priority: 0, // Will be set based on overdue days
        daysOverdue: reviewCheck.oldestOverdue,
        rStage: reviewCheck.rStage,
        stability: reviewCheck.stability,
        examDate: getCourseExamDate(course, subjects)
      });
    }
  }

  // Sort review courses by oldest overdue first (FIFO - First In First Out)
  reviewCourses.sort((a, b) => {
    // Primary: Most overdue first
    if (b.daysOverdue !== a.daysOverdue) {
      return (b.daysOverdue || 0) - (a.daysOverdue || 0);
    }
    // Secondary: Lower stability first (needs more frequent review)
    return (a.stability || 0) - (b.stability || 0);
  });

  // Assign priority numbers to review courses
  reviewCourses.forEach((item, index) => {
    item.priority = index + 1;
  });

  // Step 2: Identify courses that need learning
  const learningCourses: PrioritizedCourse[] = [];
  for (const course of courses) {
    if (needsLearning(course.id, memoryItems, itemCourseMap)) {
      const examDate = getCourseExamDate(course, subjects);
      learningCourses.push({
        course,
        type: 'learn',
        priority: 0, // Will be set based on exam date
        examDate
      });
    }
  }

  // Sort learning courses by nearest exam date first
  learningCourses.sort((a, b) => {
    // Courses with exam dates come before those without
    if (a.examDate && !b.examDate) return -1;
    if (!a.examDate && b.examDate) return 1;
    
    // Both have exam dates: nearest first
    if (a.examDate && b.examDate) {
      return a.examDate.getTime() - b.examDate.getTime();
    }
    
    // Neither has exam date: maintain current order
    return 0;
  });

  // Assign priority numbers to learning courses (after all reviews)
  const reviewCount = reviewCourses.length;
  learningCourses.forEach((item, index) => {
    item.priority = reviewCount + index + 1;
  });

  // Step 3: Combine reviews first, then learning
  prioritized.push(...reviewCourses, ...learningCourses);

  return prioritized;
}

/**
 * Gets the next course to practice based on priority
 */
export function getNextCourseToPractice(
  courses: Course[],
  subjects: Subject[],
  memoryItems: Record<string, MemoryItem>,
  itemCourseMap: Record<string, string>
): PrioritizedCourse | null {
  const prioritized = prioritizeCourses(courses, subjects, memoryItems, itemCourseMap);
  return prioritized.length > 0 ? prioritized[0] : null;
}

/**
 * Checks if there are any courses to practice (review or learn)
 */
export function hasCoursesToPractice(
  courses: Course[],
  subjects: Subject[],
  memoryItems: Record<string, MemoryItem>,
  itemCourseMap: Record<string, string>
): boolean {
  const prioritized = prioritizeCourses(courses, subjects, memoryItems, itemCourseMap);
  return prioritized.length > 0;
}