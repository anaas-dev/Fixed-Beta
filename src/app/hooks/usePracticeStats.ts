import { useMemo, useEffect } from 'react';
import type { Subject } from '../components/courses/SubjectsList';
import type { StudyPeriod } from '../components/courses/StudyPeriods';
import { useFlashcards } from "../context/FlashcardContext";
import { usePracticeBank } from "../context/PracticeBankContext";
import { useCourseSettings } from "../context/CourseSettingsContext";
import { useMemoryEngine, inferItemId } from "../context/MemoryEngineContext";
import type { PracticeItem } from "../components/courses/practice/types";

function startOfTodayISO() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

export function usePracticeStats(periods: StudyPeriod[] = [], subjects: Subject[] = [], courses: any[] = []) {
  const { decks } = useFlashcards();
  const { getAllItems } = usePracticeBank();
  const { getCourseSettings } = useCourseSettings();
  const { ensureItem, getMemorySnapshot } = useMemoryEngine();

  // Build merged pool + maps
  const { pool, itemCourseMap, courseSettingsMap } = useMemo(() => {
    const pool: PracticeItem[] = [];
    const itemCourseMap: Record<string, string> = {};
    const courseSettingsMap: Record<
      string,
      { exams: Array<{ dateISO: string; type: "MCQ" | "ORAL" | "WRITTEN" | "Quiz" | "Midterm" | "Major exam" | "Competition" }>; dailyNewCap: number }
    > = {};

    // Bank items
    const bank = getAllItems();
    for (const { meta, item } of bank) {
      const stableId =
        item.id ??
        inferItemId({
          sourceId: meta.sourceId ?? `${meta.courseId}:${meta.chapterId}`,
          question: item.question,
          answer: item.answer,
        });

      const courseId = String(meta.courseId);

      pool.push({
        ...item,
        id: stableId,
        importance: item.importance ?? 1.0,
        subject: meta.subject ?? meta.courseTitle ?? "Course Practice",
      } as any);

      itemCourseMap[stableId] = courseId;

      if (!courseSettingsMap[courseId]) {
        let s = getCourseSettings(courseId);
        
        // Fallback: Use Study Period settings if no exams defined
        if ((!s.exams || s.exams.length === 0) && courses.length > 0) {
             const courseObj = courses.find(c => String(c.id) === courseId);
             if (courseObj) {
                 const subjectObj = subjects.find(sub => sub.name === courseObj.category);
                 if (subjectObj && subjectObj.periodIds) {
                     const relevantPeriods = periods.filter(p => subjectObj.periodIds.includes(p.id));
                     const syntheticExams = relevantPeriods
                        .filter(p => p.endDate && p.examType)
                        .map(p => ({
                            dateISO: p.endDate instanceof Date ? p.endDate.toISOString() : new Date(p.endDate).toISOString(),
                            type: p.examType as any
                        }));
                     
                     if (syntheticExams.length > 0) {
                         s = { ...s, exams: syntheticExams };
                     }
                 }
             }
        }

        courseSettingsMap[courseId] = {
          exams: s.exams as any,
          dailyNewCap: s.dailyNewCap ?? 10,
        };
      }
    }

    // Flashcards
    for (const deck of decks) {
      for (const card of deck.cards) {
        const id = `flashcard:${deck.id}:${card.id}`;
        pool.push({
          id,
          question: card.front,
          answer: card.back,
          importance: 1.0,
          subject: deck.subjectName || "Flashcards",
        } as any);
      }
    }

    return { pool, itemCourseMap, courseSettingsMap };
  }, [getAllItems, decks, getCourseSettings, courses, subjects, periods]);

  // Ensure memory entries exist
  useEffect(() => {
    for (const it of pool) {
        ensureItem(it.id!, it.importance ?? 1.0);
    }
  }, [pool, ensureItem]);

  // Compute stats
  const stats = useMemo(() => {
    const { items, dailyStats } = getMemorySnapshot();
    const now = Date.now();
    const todayISO = startOfTodayISO();

    let due = 0;
    let wrong24h = 0;
    let reinforce = 0;

    const newAvailableByCourse: Record<string, number> = {};
    const introducedTodayByCourse: Record<string, number> = {};

    for (const cId in dailyStats) {
        if (dailyStats[cId].dateISO === todayISO) {
            introducedTodayByCourse[cId] = dailyStats[cId].count;
        }
    }

    for (const it of pool) {
      const id = it.id!;
      const m = items[id];
      if (!m) continue;

      if (m.nextReviewDate && m.nextReviewDate.getTime() <= now) due++;
      if (m.lastGrade === 'BAD') wrong24h++;
      if (m.interval >= 24 && m.interval <= 96) reinforce++;

      const courseId = itemCourseMap[id];
      if (courseId) {
        if (!m.activated) {
          newAvailableByCourse[courseId] = (newAvailableByCourse[courseId] ?? 0) + 1;
        }
      }
    }

    let newAvailableTotal = 0;
    let newCapRemainingTotal = 0;

    for (const courseId of Object.keys(courseSettingsMap)) {
      const cap = courseSettingsMap[courseId].dailyNewCap ?? 10;
      const used = introducedTodayByCourse[courseId] ?? 0;
      const remaining = Math.max(0, cap - used);
      const avail = newAvailableByCourse[courseId] ?? 0;

      newAvailableTotal += Math.min(avail, remaining);
      newCapRemainingTotal += remaining;
    }

    let nextUpCourse: string | null = null;
    let nextUpType: string | null = null;

    if (pool.length > 0) {
        // Priority:
        // 1. Due items (sorted by date)
        // 2. New items (if allowed by daily cap)
        // 3. Reinforcement (24h-96h)
        
        // Simple heuristic: just look at the first item in the pool if it was sorted.
        // But the pool here is just built from iteration. We need to find the "best" item.
        
        // Let's find the most urgent due item
        let bestItem = null;
        let minDate = Infinity;

        for (const it of pool) {
             const m = items[it.id!];
             if (!m) continue;
             
             if (m.nextReviewDate && m.nextReviewDate.getTime() < minDate) {
                 minDate = m.nextReviewDate.getTime();
                 bestItem = it;
             }
        }
        
        // If no due item, maybe a new item?
        if (!bestItem) {
             // Find a new item from a course that has quota left
             for (const it of pool) {
                 const m = items[it.id!];
                 if (!m || m.activated) continue;
                 
                 const cId = itemCourseMap[it.id!];
                 if (cId) {
                     const cap = courseSettingsMap[cId].dailyNewCap ?? 10;
                     const used = introducedTodayByCourse[cId] ?? 0;
                     if (used < cap) {
                         bestItem = it;
                         break;
                     }
                 }
             }
        }

        if (bestItem) {
            const courseId = itemCourseMap[bestItem.id!];
             if (courseId) {
                 const courseObj = courses.find(c => String(c.id) === courseId);
                 if (courseObj) {
                     nextUpCourse = courseObj.title;
                     // Try to infer type
                     if (bestItem.type) nextUpType = bestItem.type;
                     else if (bestItem.question && bestItem.answer) nextUpType = "Flashcard";
                 }
             } else {
                 nextUpCourse = bestItem.subject || "General Practice";
             }
        }
    }

    return {
      due,
      wrong24h,
      reinforce,
      newAvailableToday: newAvailableTotal,
      newCapRemaining: newCapRemainingTotal,
      poolSize: pool.length,
      nextUpCourse,
    };
  }, [pool, itemCourseMap, courseSettingsMap, getMemorySnapshot]);

  return stats;
}
