import React, { createContext, useContext, useMemo, useState, useCallback } from "react";

type ExamType = "MCQ" | "ORAL" | "WRITTEN" | "Quiz" | "Midterm" | "Major exam" | "Competition";

export type CourseSettings = {
  courseId: string;
  // multiple exams allowed
  exams: Array<{ dateISO: string; type: ExamType }>;
  // daily cap for new learning items introduced by Practice Now
  dailyNewCap: number;
};

type State = Record<string, CourseSettings>;

const LS_KEY = "gs_course_settings_v1";

function load(): State {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as State;
  } catch {
    return {};
  }
}

function save(state: State) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {}
}

type Ctx = {
  getCourseSettings: (courseId: string) => CourseSettings;
  upsertCourseSettings: (courseId: string, patch: Partial<CourseSettings>) => void;
};

const CourseSettingsContext = createContext<Ctx | null>(null);

export function CourseSettingsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(() => load());

  const getCourseSettings = useCallback((courseId: string) => {
    return (
      state[courseId] ?? {
        courseId,
        exams: [],
        dailyNewCap: 10,
      }
    );
  }, [state]);

  const upsertCourseSettings = useCallback((courseId: string, patch: Partial<CourseSettings>) => {
    setState((prev) => {
      const current =
        prev[courseId] ?? { courseId, exams: [], dailyNewCap: 10 };
      const next = {
        ...prev,
        [courseId]: {
          ...current,
          ...patch,
          courseId,
          // defensive
          exams: patch.exams ?? current.exams,
          dailyNewCap:
            typeof patch.dailyNewCap === "number"
              ? patch.dailyNewCap
              : current.dailyNewCap,
        },
      };
      save(next);
      return next;
    });
  }, []);

  const api = useMemo<Ctx>(() => {
    return {
      getCourseSettings,
      upsertCourseSettings,
    };
  }, [getCourseSettings, upsertCourseSettings]);

  return (
    <CourseSettingsContext.Provider value={api}>
      {children}
    </CourseSettingsContext.Provider>
  );
}

export function useCourseSettings() {
  const ctx = useContext(CourseSettingsContext);
  if (!ctx) throw new Error("useCourseSettings must be used within CourseSettingsProvider");
  return ctx;
}

export type { ExamType };