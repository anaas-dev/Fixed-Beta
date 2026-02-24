# Growth Student Learning Engine - Logic Documentation

This document outlines the end-to-end logic flow of the "Start Practice" engine, from the initial user trigger to the algorithm that updates memory states.

## 1. Trigger & Capacity Analysis (One-Tap Start)
**Location:** `src/app/App.tsx` -> `handleStartPractice`

When the user clicks "Start Practice", the system performs a real-time capacity check:

1.  **Capacity Engine (`useCapacity`)**:
    *   **Inputs:** Current Time, User Chronotype (Lion/Bear/Wolf), Recent Mood Logs (Energy/Focus/Calmness).
    *   **Outputs (`CapacityConfig`):**
        *   `mode`: 'HIGH' | 'MEDIUM' | 'LOW' (Energy Phase)
        *   `focusDuration`: Recommended timer length (e.g., 15m for Low, 45m for High)
        *   `interactionConfig`: Rules for UI adaptation (see Phase 3).
        *   `musicConfig`: Recommended music intensity.

2.  **Environment Setup**:
    *   **Pomodoro:** Timer is automatically set to `focusDuration` and started.
    *   **Music:** Intensity is modulated (±15 variance) based on the calculated energy phase.
    *   **Navigation:** User is routed to `/practice-now` with `mode='adaptive'`.

## 2. Item Retrieval & Initial Filtering
**Location:** `src/app/context/MemoryEngineContext.tsx` -> `buildPracticeNow`

The engine retrieves the pool of practice items:

1.  **Filter**: Select items where `nextReview <= Date.now()` (Due Items).
    *   *Note:* New items (no history) are always considered "Due".
2.  **Sort**: By `nextReview` ascending (Overdue items first).

## 3. Intelligent Adaptation (The "Smart Queue")
**Location:** `src/app/pages/PracticeNow.tsx`

Before presenting items, the list is re-ordered and adapted based on the `CapacityConfig` from Step 1.

### A. Dynamic Reordering
The queue is sorted based on the user's current energy (`capacityConfig.mode`):

*   **HIGH Energy:**
    1.  **New Items** (High Cognitive Load)
    2.  **Hard Items** (Difficulty > 7)
    3.  **Low Stability** (Items at risk of forgetting)
*   **MEDIUM Energy:**
    *   Balanced mix (default sorting).
*   **LOW Energy:**
    1.  **High Stability** (Easy/Familiar items to build momentum)
    2.  **Easy Items**
    3.  **Known Items** (New items pushed to end)

### B. Format Modulation
The learning method for each item (e.g., Oral, Write) is dynamically downgraded or upgraded:

*   **Interaction Config (`formats`)**:
    *   `'ACTIVE'`: Upgrades Passive methods -> Active (e.g., Flashcards -> Write). Used during High Energy.
    *   `'PASSIVE'`: Downgrades Active methods -> Passive (e.g., Oral/Write -> Flashcards). Used during Low Energy.

### C. Cognitive Scaffolding (Hints)
*   **Low Energy:** Hints are automatically visible (`hintsVisible: true`) to reduce friction.
*   **High Energy:** Hints are hidden to force retrieval effort.

## 4. Method Selection (The Learning Path)
**Location:** `src/app/context/MemoryEngineContext.tsx` -> `getRecommendedMethod`

If no dynamic modulation applies, the method is strictly determined by the item's **R-Index** (Retention Stage):

*   **L (Learning Phase):** `COURSE_VIEW` -> `SUMMARY` -> `PODCAST`. (Passive encoding).
*   **R1 - R3 (Early Recall):** `FLASHCARDS`. (Simple active recall).
*   **R4 - R7 (Consolidation):** `MCQ`. (Discrimination).
*   **R8 - R14:** `WRITE`. (Generative recall).
*   **R15+ (Mastery):** `ORAL`. (Fluency).

## 5. Stability Algorithm (The Core Invariant)
**Location:** `src/app/context/MemoryEngineContext.tsx` -> `recordRecall`

When an item is completed, the memory state is updated.

**The Golden Rule:** Only **ACTIVE** recall advances the R-Index.

### Passive Methods (Course View, Summary, etc.)
*   **Effect:** Increases `encodingLevel` (0.0 -> 1.0).
*   **R-Index:** UNCHANGED.
*   **Next Review:** Short interval.
*   *Purpose:* strengthening the neural trace to ensure the *next* active recall is successful.

### Active Methods (Flashcards, Quiz, Write, Oral)
*   **Inputs:** `Grade` (0-5), `encodingLevel`, `rIndex`.
*   **Success (Grade >= 3):**
    *   `Stability` = `Stability` * `Multiplier`
    *   `Multiplier` is boosted by `encodingLevel` (Better encoding = longer retention).
    *   **R-Index:** Increments (R_n -> R_{n+1}).
*   **Failure (Grade < 3):**
    *   `Stability` = `Stability` * `Penalty`.
    *   `Penalty` is mitigated by `encodingLevel` (High encoding protects against total stability reset).
    *   **R-Index:** Stalls or Regresses (if R > 8).

## 6. Feedback Loop
1.  **Progress Update:** The Course Mastery score is recalculated based on the new R-Indices.
2.  **Mistake Logging:** If Grade is BAD, the item is added to the "Recent Mistakes" pool for dedicated review.
3.  **XP/Level Up:** User gains XP based on the difficulty of the recall.
