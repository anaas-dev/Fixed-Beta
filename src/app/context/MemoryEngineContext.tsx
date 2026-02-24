import React, { createContext, useContext, useMemo, useState, useCallback, useEffect, useRef } from "react";
import type { PracticeItem } from "../components/courses/practice/types";
import { storage } from "../services/storage";

// ============================================================================
// Types & Interfaces
// ============================================================================

export type LearningMethodType = 
  | 'COURSE_VIEW' | 'SUMMARY' | 'PODCAST' | 'SLIDE' // Passive
  | 'MINDMAP' // Semi-active
  | 'FLASHCARDS' | 'MCQ' | 'WRITE' | 'ORAL'; // Active

export type LearningPathConfig = {
  // Maps stage ID ("L", "R1"..."R30") to array of method types
  stages: Record<string, LearningMethodType[]>;
};

export type RecallRecord = {
  itemId: string;
  grade: number; // 0-5
  method: LearningMethodType;
  timestamp?: number;
};

type MemoryItem = {
  id: string;
  
  // New Core State
  rIndex: number; // 0 = L, 1-30 = R1-R30
  stability: number; // Continuous value
  encodingLevel: number; // Continuous value (0.0 - 1.0+)
  
  // Metadata
  difficulty: number;
  lastReviewed: number;
  nextReview: number; // Derived from stability
  reviewCount: number;
  
  // History
  history: {
    timestamp: number;
    grade: number;
    method: LearningMethodType;
    rIndexBefore: number;
  }[];
};

type MemorySnapshot = {
  items: Record<string, MemoryItem>;
  totalItems: number;
  avgStability: number;
  avgEncoding: number;
};

// ============================================================================
// Constants & Configuration
// ============================================================================

const METHOD_CATEGORIES = {
  PASSIVE: ['COURSE_VIEW', 'SUMMARY', 'PODCAST', 'SLIDE'],
  SEMI_ACTIVE: ['MINDMAP'],
  ACTIVE: ['FLASHCARDS', 'MCQ', 'WRITE', 'ORAL'],
};

const DEFAULT_CONFIG: LearningPathConfig = {
  stages: {
    'L': ['COURSE_VIEW', 'SUMMARY', 'PODCAST'],
    // Early Recall
    'R1': ['FLASHCARDS', 'MINDMAP'],
    'R2': ['FLASHCARDS'],
    'R3': ['FLASHCARDS'],
    // Consolidation
    'R4': ['FLASHCARDS', 'MCQ'],
    'R5': ['FLASHCARDS', 'MCQ'],
    'R6': ['FLASHCARDS', 'MCQ'],
    'R7': ['FLASHCARDS', 'MCQ'],
    // Discrimination
    'R8': ['MCQ', 'WRITE'],
    // ... fill rest dynamically if needed or let default fallbacks handle it
  }
};

// Fill R8-R30 defaults if missing in runtime
for (let i = 8; i <= 30; i++) {
  if (!DEFAULT_CONFIG.stages[`R${i}`]) {
    if (i <= 14) DEFAULT_CONFIG.stages[`R${i}`] = ['MCQ', 'WRITE'];
    else if (i <= 21) DEFAULT_CONFIG.stages[`R${i}`] = ['WRITE', 'MCQ'];
    else DEFAULT_CONFIG.stages[`R${i}`] = ['ORAL', 'WRITE'];
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

export function inferItemId(opts: {
  sourceId: string;
  question: string;
  answer: string;
}): string {
  const { sourceId, question, answer } = opts;
  const combined = `${sourceId}||${question}||${answer}`;
  let hash = 5381;
  for (let i = 0; i < combined.length; i++) {
    hash = ((hash << 5) + hash) + combined.charCodeAt(i);
  }
  return `item_${Math.abs(hash).toString(36)}`;
}

// ============================================================================
// Context Setup
// ============================================================================

type MemoryEngineContextValue = {
  ensureItem: (itemId: string, initialDifficulty?: number) => void;
  getMemorySnapshot: () => MemorySnapshot;
  
  recordRecall: (record: RecallRecord) => void;
  evaluateAnswer: (userAnswer: string, expected: { answer: string }) => { isCorrect: boolean; similarity: number };
  
  learningPathConfig: LearningPathConfig;
  updateLearningPathConfig: (config: LearningPathConfig) => void;
  
  getItemState: (itemId: string) => MemoryItem | undefined;
  getRecommendedMethod: (itemId: string) => LearningMethodType;
  
  getCourseMastery: (courseId: string, itemCourseMap?: Record<string, string>) => number;
  getCourseDifficulty: (courseId: string) => string;
  
  buildPracticeNow: (items: PracticeItem[]) => PracticeItem[];
};

const MemoryEngineContext = createContext<MemoryEngineContextValue | null>(null);
MemoryEngineContext.displayName = "MemoryEngineContext";

// ============================================================================
// Provider
// ============================================================================

const LS_KEY_ITEMS = "gs_memory_engine_items_v2"; // Version bumped
const LS_KEY_CONFIG = "gs_memory_path_config_v1";

export function MemoryEngineProvider({ children }: { children: React.ReactNode }) {
  // Load initial state
  const [items, setItems] = useState<Record<string, MemoryItem>>(() => {
    try {
      const raw = localStorage.getItem(LS_KEY_ITEMS);
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  });

  const [config, setConfig] = useState<LearningPathConfig>(() => {
    try {
      const raw = localStorage.getItem(LS_KEY_CONFIG);
      return raw ? JSON.parse(raw) : DEFAULT_CONFIG;
    } catch { return DEFAULT_CONFIG; }
  });

  // Sync with Backend (Load)
  useEffect(() => {
    let mounted = true;
    storage.getMemoryState().then(state => {
      if (!mounted) return;
      // Only override if we got valid data back
      if (state.items && Object.keys(state.items).length > 0) {
          setItems(prev => ({ ...prev, ...state.items })); // Merge strategy
      }
      if (state.config && state.config.stages) {
          setConfig(state.config);
      }
    });
    return () => { mounted = false; };
  }, []);

  // Sync with Backend (Save - Debounced)
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    
    // Auto-save to backend after 5 seconds of inactivity
    saveTimeoutRef.current = setTimeout(() => {
      storage.saveMemoryState({ items, config });
    }, 5000); 

    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [items, config]);

  // Persist items on change (Local - Immediate)
  useEffect(() => {
    localStorage.setItem(LS_KEY_ITEMS, JSON.stringify(items));
  }, [items]);

  // Persist config on change
  useEffect(() => {
    localStorage.setItem(LS_KEY_CONFIG, JSON.stringify(config));
  }, [config]);

  // --------------------------------------------------------------------------
  // Core Logic
  // --------------------------------------------------------------------------

  const ensureItem = useCallback((itemId: string, initialDifficulty = 5.0) => {
    setItems(prev => {
      if (prev[itemId]) return prev;
      return {
        ...prev,
        [itemId]: {
          id: itemId,
          rIndex: 0, // L phase
          stability: 0.1, // Very low initial stability
          encodingLevel: 0.1, // Start with low encoding
          difficulty: initialDifficulty,
          lastReviewed: 0,
          nextReview: Date.now(),
          reviewCount: 0,
          history: []
        }
      };
    });
  }, []);

  const recordRecall = useCallback((record: RecallRecord) => {
    const { itemId, grade, method, timestamp = Date.now() } = record;

    setItems(prev => {
      const item = prev[itemId];
      if (!item) return prev; // Should ensureItem first

      let { rIndex, stability, encodingLevel, difficulty, reviewCount, history } = item;
      
      const isPassive = METHOD_CATEGORIES.PASSIVE.includes(method);
      const isSemiActive = METHOD_CATEGORIES.SEMI_ACTIVE.includes(method);
      const isActive = METHOD_CATEGORIES.ACTIVE.includes(method);
      
      // ------------------------------------------------------
      // PASSIVE / SEMI-ACTIVE Logic
      // ------------------------------------------------------
      if (isPassive || isSemiActive) {
        // Encoding Boost
        // Semi-active gives stronger boost
        const boost = isSemiActive ? 0.2 : 0.05; 
        encodingLevel = Math.min(1.0, encodingLevel + boost);
        
        // NO stability increase
        // NO R advancement
        
        // Update review metadata without scheduling far in future
        // Passive reviews might just push next review slightly or keep it same
        // For simplicity, we don't change nextReview significantly for passive, 
        // maybe just a small bump to avoid immediate re-queueing if we were using a queue system
        
        return {
          ...item,
          encodingLevel,
          lastReviewed: timestamp,
          reviewCount: reviewCount + 1,
          history: [...history, { timestamp, grade: 0, method, rIndexBefore: rIndex }]
        };
      }

      // ------------------------------------------------------
      // ACTIVE Logic (The Core Invariant)
      // ------------------------------------------------------
      if (isActive) {
        // 1. Calculate Answer Quality & Difficulty
        // Grade 0-5. 3+ is success.
        const performanceRating = Math.max(0, (grade - 3)); // 0, 1, 2
        
        // 2. Stability Computation
        // StabilityGain = BaseGain * AnswerQuality * EncodingMultiplier
        
        // Base Gain increases with R index (mastery curve)
        const baseGain = 1.5 + (rIndex * 0.1); 
        
        // Encoding Multiplier: Better encoding = better stability retention
        const encodingMult = 1 + (encodingLevel * 0.5); // 1.0 - 1.5x
        
        if (grade >= 3) {
          // Success
          const gain = baseGain * (1 + performanceRating * 0.2) * encodingMult;
          stability = stability * gain;
          
          // ADVANCE R INDEX
          // Limit to R30
          if (rIndex < 30) {
             rIndex += 1;
          }
          
          // Difficulty slight decrease on success
          difficulty = Math.max(1, difficulty - 0.1);

        } else {
          // Failure
          // Stability Penalty
          // Penalty reduced if Encoding Level is high (protection)
          const protection = encodingLevel * 0.5; // up to 50% protection
          const penalty = 0.5 + protection; // If encoding is 1.0, penalty is 0.5 * stability. If encoding 0, 0.5 * stability.
          // Wait, penalty should REDUCE stability. 
          // NewStability = Stability * PenaltyFactor
          // If protection is high, factor should be closer to 1.
          const penaltyFactor = 0.5 + (encodingLevel * 0.3); // 0.5 -> 0.8
          
          stability = Math.max(0.1, stability * penaltyFactor);
          
          // DO NOT Advance R
          // Potentially regress R if severe failure at high R? 
          // "Failure may stall or regress R" (R8-R14 rule)
          if (rIndex >= 8 && grade <= 1) {
             rIndex = Math.max(1, rIndex - 1);
          }
          
          // Difficulty increase
          difficulty = Math.min(10, difficulty + 0.5);
        }
        
        // 3. Schedule Next Review
        // Interval = Stability * 24h (in ms)
        // Note: Stability effectively represents "days until 90% retention" in some models, 
        // here we treat it as days.
        const intervalMs = stability * 24 * 60 * 60 * 1000;
        const nextReview = timestamp + intervalMs;
        
        return {
          ...item,
          rIndex,
          stability,
          difficulty,
          lastReviewed: timestamp,
          nextReview,
          reviewCount: reviewCount + 1,
          history: [...history, { timestamp, grade, method, rIndexBefore: rIndex }]
        };
      }
      
      return item;
    });
  }, []);

  const evaluateAnswer = useCallback((userAnswer: string, expected: { answer: string }) => {
    // Basic similarity check
    const normalize = (str: string) => str.toLowerCase().trim().replace(/[^\w\s]/g, '');
    const user = normalize(userAnswer);
    const exp = normalize(expected.answer);
    
    if (!user || !exp) return { isCorrect: false, similarity: 0 };
    if (user === exp) return { isCorrect: true, similarity: 1 };
    
    // Simple word overlap
    const userWords = new Set(user.split(/\s+/));
    const expWords = new Set(exp.split(/\s+/));
    let match = 0;
    userWords.forEach(w => { if(expWords.has(w)) match++; });
    const similarity = match / Math.max(userWords.size, expWords.size);
    
    return { isCorrect: similarity > 0.7, similarity };
  }, []);

  // --------------------------------------------------------------------------
  // Getters & Helpers
  // --------------------------------------------------------------------------

  const getMemorySnapshot = useCallback(() => {
    const list = Object.values(items);
    return {
      items,
      totalItems: list.length,
      avgStability: list.reduce((s, i) => s + i.stability, 0) / (list.length || 1),
      avgEncoding: list.reduce((s, i) => s + i.encodingLevel, 0) / (list.length || 1),
    };
  }, [items]);

  const getItemState = useCallback((itemId: string) => items[itemId], [items]);

  const getRecommendedMethod = useCallback((itemId: string): LearningMethodType => {
    const item = items[itemId];
    
    // New or L-phase
    if (!item || item.rIndex === 0) {
      const methods = config.stages['L'] || DEFAULT_CONFIG.stages['L'];
      return methods[0] || 'COURSE_VIEW';
    }
    
    // R-phase
    const stageKey = `R${item.rIndex}`;
    const methods = config.stages[stageKey] || DEFAULT_CONFIG.stages[stageKey];
    
    // Fallback if explicit config missing
    if (!methods || methods.length === 0) {
       // Auto-fallback based on logic
       if (item.rIndex <= 3) return 'FLASHCARDS';
       if (item.rIndex <= 7) return 'MCQ';
       if (item.rIndex <= 14) return 'MCQ';
       if (item.rIndex <= 21) return 'WRITE';
       return 'ORAL';
    }
    
    // Select best method from allowed list based on encoding/difficulty
    // For now, just return primary (first) method
    return methods[0];
  }, [items, config]);

  const getCourseMastery = useCallback((courseId: string, itemCourseMap?: Record<string, string>) => {
    if (!itemCourseMap) return 0;
    const courseItems = Object.keys(itemCourseMap)
      .filter(id => itemCourseMap[id] === courseId)
      .map(id => items[id])
      .filter(Boolean);
      
    if (courseItems.length === 0) return 0;
    
    // Mastery = Avg R-Index / 30 * 100
    const totalR = courseItems.reduce((sum, item) => sum + item.rIndex, 0);
    return Math.round((totalR / (courseItems.length * 30)) * 100);
  }, [items]);

  const getCourseDifficulty = useCallback(() => "Adaptive", []);

  const buildPracticeNow = useCallback((inputItems: PracticeItem[]) => {
    const now = Date.now();
    return inputItems
      .filter(i => {
         const mem = items[i.id || ''];
         // If no memory record, it's new -> Due
         // If record exists, check if due
         return !mem || mem.nextReview <= now;
      })
      .sort((a, b) => {
         const ma = items[a.id || ''];
         const mb = items[b.id || ''];
         if (!ma && !mb) return 0;
         if (!ma) return -1;
         if (!mb) return 1;
         return ma.nextReview - mb.nextReview;
      });
  }, [items]);

  // --------------------------------------------------------------------------
  // Exports
  // --------------------------------------------------------------------------

  const value = useMemo(() => ({
    ensureItem,
    getMemorySnapshot,
    recordRecall,
    evaluateAnswer,
    learningPathConfig: config,
    updateLearningPathConfig: setConfig,
    getItemState,
    getRecommendedMethod,
    getCourseMastery,
    getCourseDifficulty,
    buildPracticeNow
  }), [ensureItem, getMemorySnapshot, recordRecall, evaluateAnswer, config, getItemState, getRecommendedMethod, getCourseMastery, getCourseDifficulty, buildPracticeNow]);

  return (
    <MemoryEngineContext.Provider value={value}>
      {children}
    </MemoryEngineContext.Provider>
  );
}

export function useMemoryEngine() {
  const ctx = useContext(MemoryEngineContext);
  if (!ctx) throw new Error("useMemoryEngine must be used within MemoryEngineProvider");
  return ctx;
}
