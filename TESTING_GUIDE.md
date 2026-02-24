# Growth Student - Manual Testing & Verification Guide

This guide outlines the steps to verify the "Production Ready" status of the Growth Student application.

## 1. Backend Connectivity & Data Persistence
**Objective:** Verify that data survives browser refreshes and syncs with the Supabase backend.

*   [ ] **User Data Sync:**
    1.  Navigate to **Lectures**.
    2.  Create a new Subject (e.g., "Biology") and a Course (e.g., "Cell Structure").
    3.  Refresh the page.
    4.  **Verify:** The Subject and Course should still appear.
*   [ ] **Memory State Persistence:**
    1.  Start a **Practice Session** (Start Practice).
    2.  Complete 3-5 items (Active Recall).
    3.  Note the "To Review" count on the Dashboard.
    4.  Refresh the page.
    5.  **Verify:** The "To Review" count should reflect your recent progress (items moved from New to Review or Learned).

## 2. "Start Practice" Engine (One-Tap Logic)
**Objective:** Verify the adaptive behavior of the Start Practice button.

*   [ ] **Capacity Analysis:**
    1.  Click the **Start Practice** button on the dashboard.
    2.  **Verify:** A toast notification appears showing your detected energy phase (e.g., "Optimized for HIGH energy").
    3.  **Verify:** The Pomodoro timer starts automatically with a duration matching the phase (e.g., 45m for High, 15m for Low).
*   [ ] **Queue Reordering:**
    1.  Enter the practice session.
    2.  **Verify:**
        *   If **High Energy**: You should see New or Hard items first.
        *   If **Low Energy**: You should see Easy or Review items first, and Hints might be visible automatically.

## 3. Memory Engine (R-Index Logic)
**Objective:** Ensure the core Spaced Repetition logic is working.

*   [ ] **Passive Methods (Encoding Only):**
    1.  Find a new item (L-Phase).
    2.  Use "Course View" or "Summary" mode.
    3.  Mark as "Done".
    4.  **Verify:** The item should NOT advance to "Review" stats immediately, but its `encodingLevel` is boosted internally.
*   [ ] **Active Methods (Retention):**
    1.  Find an item in "Flashcards" mode.
    2.  Mark as "Correct" (Good).
    3.  **Verify:** The item's R-Index increments (e.g., R1 -> R2), and it is scheduled for a future date (no longer "Due" immediately).
    4.  Mark as "Wrong" (Bad).
    5.  **Verify:** The item remains "Due" or is re-queued, and it appears in the "Mistakes" section.

## 4. Feature Integration
*   [ ] **Mistakes Handling:**
    1.  Go to the **Mistakes** page.
    2.  **Verify:** Items you missed in practice are listed here.
*   [ ] **Flashcard Maker:**
    1.  Create a new Flashcard Deck.
    2.  Add cards.
    3.  **Verify:** These cards appear in the "Start Practice" pool.

## 5. Troubleshooting
If any step fails:
1.  Check the Browser Console (F12) for Red errors.
2.  Ensure `SUPABASE_URL` and keys are correctly set in environment variables.
3.  Check the Network tab to ensure requests to `/make-server-772bad1f/...` are returning 200 OK.
