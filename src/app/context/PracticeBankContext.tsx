import React, { createContext, useContext, useMemo, useState, useCallback, useEffect, useRef } from "react";
import type { PracticeItem } from "../components/courses/practice/types";
import { storage } from "../services/storage";

type ChapterKey = string; // `${courseId}:${chapterId}`

export type StoredChapterItems = {
  courseId: string;
  courseTitle?: string;
  chapterId: number;
  chapterTitle?: string;
  sourceId?: string;     // important for stable inferItemId fallback
  subject?: string;
  items: PracticeItem[];
  updatedAt: number;
};

type PracticeBankState = Record<ChapterKey, StoredChapterItems>;

const LS_KEY = "cached_practice_bank";

function loadState(): PracticeBankState {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as PracticeBankState;
  } catch {
    return {};
  }
}

function saveState(state: PracticeBankState) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {
    // ignore storage failures
  }
}

function keyOf(courseId: string, chapterId: number): ChapterKey {
  return `${courseId}:${chapterId}`;
}

type PracticeBankContextValue = {
  upsertChapterItems: (payload: Omit<StoredChapterItems, "updatedAt">) => void;
  getAllItems: () => Array<{ meta: StoredChapterItems; item: PracticeItem }>;
  clearAll: () => void;
};

const PracticeBankContext = createContext<PracticeBankContextValue | null>(null);

export function PracticeBankProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PracticeBankState>(() => loadState());
  const initialized = useRef(false);

  // Sync with Backend on Mount
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    storage.getPracticeBank().then((serverState: PracticeBankState) => {
        if (serverState && Object.keys(serverState).length > 0) {
            setState(prev => {
                // Merge strategies: Local wins (preserve recent edits not yet synced)
                const merged = { ...serverState, ...prev };
                saveState(merged);
                return merged;
            });
        }
    }).catch(console.error);
  }, []);

  const upsertChapterItems = useCallback((payload: Omit<StoredChapterItems, "updatedAt">) => {
    setState((prev) => {
      const key = keyOf(payload.courseId, payload.chapterId);
      const newItem = {
          ...payload,
          updatedAt: Date.now(),
      };
      
      const next: PracticeBankState = {
        ...prev,
        [key]: newItem
      };
      saveState(next);
      storage.patchPracticeBank({ [key]: newItem }); // Sync partial update to backend
      return next;
    });
  }, []);

  const getAllItems = useCallback(() => {
    const out: Array<{ meta: StoredChapterItems; item: PracticeItem }> = [];
    for (const k of Object.keys(state)) {
      const meta = state[k];
      for (const item of meta.items || []) {
        out.push({ meta, item });
      }
    }
    return out;
  }, [state]);

  const clearAll = useCallback(() => {
    setState(() => {
      const next: PracticeBankState = {};
      saveState(next);
      storage.savePracticeBank(next);
      return next;
    });
  }, []);

  const api = useMemo<PracticeBankContextValue>(() => {
    return {
      upsertChapterItems,
      getAllItems,
      clearAll,
    };
  }, [upsertChapterItems, getAllItems, clearAll]);

  return (
    <PracticeBankContext.Provider value={api}>
      {children}
    </PracticeBankContext.Provider>
  );
}

export function usePracticeBank() {
  const ctx = useContext(PracticeBankContext);
  if (!ctx) throw new Error("usePracticeBank must be used within PracticeBankProvider");
  return ctx;
}