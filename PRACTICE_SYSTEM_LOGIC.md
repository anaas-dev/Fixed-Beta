# Growth Student - Start Practice System Logic

## Complete System Overview

The Start Practice system is a sophisticated spaced repetition and adaptive learning engine that combines multiple learning methods, memory tracking, and intelligent content delivery to optimize student retention and understanding.

---

## Core Architecture

### 1. **Practice Modes**

The system supports multiple practice modes:

- **`adaptive`** - Intelligent method selection based on memory state and performance
- **`quiz`** - Traditional quiz format with questions and answers
- **`flashcards`** - Card-based review system
- **`written`** - Open-ended written responses with AI evaluation
- **`oral`** - Speak-aloud practice with self-assessment
- **`mindmap`** - Visual knowledge mapping (future/experimental)

---

## Memory Engine (R-Index System)

### Memory States

Each practice item has a **Memory State (R-index)** that tracks learning progress:

1. **R0 - Unknown** - Never seen before
2. **R1 - Recognized** - Seen once, initial exposure
3. **R2 - Familiar** - Multiple exposures, starting to remember
4. **R3 - Recalled** - Can recall with effort
5. **R4 - Known** - Firmly in memory
6. **R5 - Mastered** - Long-term retention achieved

### Active vs Passive Learning

**Active Methods** (advance R-index faster):
- `FLASHCARDS` - Active recall practice
- `WRITE` - Written response practice
- `ORAL` - Verbal recall practice
- `MCQ` - Multiple choice questions

**Passive Methods** (increase encoding, slower R-index advancement):
- `COURSE_VIEW` - Reading/viewing content
- `SUMMARY` - Reviewing summaries
- `SLIDE` - Slide-based review
- `PODCAST` - Audio content listening

### L-Sequence (First Learning Path)

For **new items (R0)**, the system uses a 3-step "L-Sequence":

```
Step 1: COURSE_VIEW (Passive) → Read the full content
Step 2: SUMMARY (Passive) → Review condensed version  
Step 3: ORAL (Active) → Speak answer aloud
```

This sequence ensures proper encoding before active recall begins.

---

## Practice Item Structure

### PracticeItem Type

```typescript
{
  id: string;                    // Stable unique identifier
  question: string;              // The question/prompt
  answer: string;                // The correct answer
  type: 'mcq' | 'open' | 'flashcard';
  subject: string;               // Subject/course name
  importance: number;            // 0.0 to 1.0 (default: 1.0)
  chapter?: string;              // Optional chapter grouping
  difficulty?: number;           // Optional difficulty rating
}
```

### Item Sources

Practice items come from two primary sources:

1. **Course/Chapter Items** - Generated during course creation via ChatPDF
   - Up to **50 items per course** (increased from 10)
   - Generated ONCE and stored permanently in backend KV store
   - Extracted from uploaded PDFs using intelligent chapter detection
   - Stored via `/practice/migrate-items` endpoint

2. **Flashcards** - User-created flashcard decks
   - Created manually by students
   - Managed through FlashcardContext
   - Converted to PracticeItems for unified practice flow

### Item Pool Construction

```typescript
// Items are collected from:
1. Bank Items (from courses/chapters)
   - Retrieved via getAllItems() from PracticeBankContext
   - Each item mapped to its courseId for settings lookup

2. Flashcard Decks
   - Retrieved from FlashcardContext
   - Converted to PracticeItem format
   - Mapped to deck source for tracking
```

---

## Practice Session Flow

### 1. **Session Initialization**

```typescript
// On component mount:
1. Start tracking "ACTIVE" learning time
2. Build global item pool from all sources
3. Create itemCourseMap (itemId → courseId)
4. Retrieve course settings for each item
5. Call buildPracticeNow() to generate practice list
```

### 2. **buildPracticeNow() - Practice List Generation**

This is the **core scheduling algorithm** that determines:

- Which items to practice in this session
- What order to present them
- Which method to use for each item

The function considers:

- **Memory state (R-index)** - Prioritize items needing review
- **Due dates** - Items scheduled for review today
- **Importance** - Weight high-importance content
- **Performance history** - Focus on weak areas
- **Capacity config** - Respect daily practice limits
- **Method recommendations** - Choose optimal study method per item

Output:
```typescript
[
  { item: PracticeItem, method: StudyMethod },
  { item: PracticeItem, method: StudyMethod },
  ...
]
```

### 3. **Practice Loop**

```typescript
// Current state tracking
const [idx, setIdx] = useState(0);           // Current item index
const [showAnswer, setShowAnswer] = useState(false);
const [userAnswer, setUserAnswer] = useState('');
const [evaluation, setEvaluation] = useState(null);

// Flow:
1. Display current item with recommended method
2. User interacts (reads, types, speaks)
3. User reveals answer or submits response
4. User grades themselves (or AI evaluates)
5. Submit grade → recordRecall() → advance to next item
```

---

## Study Methods & Rendering

### Method-Specific Rendering

Each method has custom UI and interaction patterns:

#### **COURSE_VIEW / SLIDE**
```
- Icon: BookOpen (purple)
- Display: Question + Full Answer visible
- Interaction: "Done reading" button
- Grade: Auto-submit GOOD (passive encoding)
```

#### **SUMMARY / PODCAST**
```
- Icon: FileText (purple)
- Display: Question + Summary/Transcript
- Interaction: "Next Step" button  
- Grade: Auto-submit GOOD (passive encoding)
```

#### **ORAL**
```
- Icon: Mic (purple)
- Display: Question + "Speak the answer out loud..."
- Flow:
  1. Read question
  2. Speak answer aloud (honor system)
  3. Tap to reveal correct answer
  4. Self-grade: BAD / MEDIUM / GOOD
- Hints: Optional intelligent hints before revealing
```

#### **WRITE (Open Answer)**
```
- Icon: Edit (purple)
- Display: Question + Input field
- Flow:
  1. Read question
  2. Type answer in text area
  3. Submit for AI evaluation
  4. See results:
     - User's answer
     - Ideal answer
     - Coverage percentage
     - Matched key points
     - AI Grade (BAD/MEDIUM/GOOD)
     - Detailed feedback
  5. Confirm grade or override: BAD / MEDIUM / GOOD
```

**AI Evaluation System:**
```typescript
evaluateAnswer(question, userAnswer, idealAnswer, subject)
→ Returns:
{
  grade: 'BAD' | 'MEDIUM' | 'GOOD',
  coverage: number,              // 0-100%
  matchedPoints: number,         // Key concepts identified
  totalPoints: number,           // Total key concepts
  criticalMissing: boolean      // Missing essential info?
}
```

#### **FLASHCARDS (Default)**
```
- Icon: BookOpen (purple)
- Display: Question (answer hidden)
- Flow:
  1. Read question
  2. Try to recall answer mentally
  3. Click "Show answer"
  4. See correct answer
  5. Self-grade: BAD / MEDIUM / GOOD
```

---

## Grading System

### Three-Tier Grading

Every practice interaction results in one of three grades:

- **BAD** ❌ - Wrong, don't remember, or major errors
- **MEDIUM** ⊖ - Partially correct, missing details
- **GOOD** ✓ - Correct, confident recall

### Grade Consequences

When a grade is submitted via `submit(grade)`:

1. **Memory Update** - `recordRecall()` called with:
   ```typescript
   {
     itemId: string,
     courseId: string,
     method: StudyMethod,
     grade: Grade,
     importance: number,
     isPassive: boolean
   }
   ```

2. **R-Index Advancement**:
   - **BAD**: R-index decreases or stays the same
   - **MEDIUM**: Small R-index increase
   - **GOOD**: Larger R-index increase
   - **Passive methods**: Smaller increases overall

3. **Mistake Tracking** (if BAD):
   ```typescript
   addMistake({
     question: string,
     answer: string,
     userAnswer?: string,
     source: 'Practice' | 'Flashcard' | 'Exam',
     subject: string
   })
   ```

4. **Backend Sync**: Progress saved to Supabase backend via MemoryEngineContext

5. **Next Item**: Index advances, next question displayed

---

## Intelligent Features

### 1. **Recommended Method Selection**

```typescript
getRecommendedMethod(itemId, courseId)
```

Returns the optimal study method based on:
- Current R-index (memory state)
- Recent performance history
- Time since last review
- Course settings/preferences
- Item type and difficulty

### 2. **Hint System**

For ORAL and FLASHCARD methods:
```typescript
showHints && !showAnswer
→ Display: "Hint: Think about keywords related to {subject}."
```

Appears after a delay to assist struggling students without revealing answer.

### 3. **Exam Date Prompts**

```typescript
showExamPrompt = true
→ Displays warning if exam approaching
→ Prompts user to verify exam date is accurate
```

Increases urgency and helps prioritize high-importance items.

### 4. **Progress Indicator**

```
"Practice Now (V1.1) — {current} / {total}"
```

Shows session progress with visual pill-shaped badge.

---

## Course Settings Integration

### Per-Course Configuration

```typescript
courseSettingsMap: Record<string, CourseSettings>
```

Settings can include:
- **Exam date** - Influences scheduling urgency
- **Daily practice limits** - Cap items per day
- **Preferred methods** - Override default method selection
- **Importance multipliers** - Boost priority for critical courses

Retrieved via:
```typescript
getCourseSettings(courseId)
```

---

## Capacity Engine

### CapacityConfig

```typescript
{
  maxDailyItems?: number,
  maxPerSession?: number,
  prioritySubjects?: string[],
  balanceAcrossSubjects?: boolean
}
```

Passed to `buildPracticeNow()` to limit:
- Total items in a session
- Daily practice volume
- Subject distribution

Prevents overwhelming students while maintaining consistency.

---

## State Management & Contexts

### Key Contexts Used

1. **MemoryEngineContext**
   ```typescript
   - ensureItem(itemId, metadata)
   - buildPracticeNow(pool, settings, capacityConfig)
   - recordRecall(itemId, grade, method, ...)
   - getRecommendedMethod(itemId, courseId)
   - evaluateAnswer(question, userAnswer, idealAnswer, subject)
   ```

2. **PracticeBankContext**
   ```typescript
   - getAllItems() → Array<{meta, item}>
   ```

3. **FlashcardContext**
   ```typescript
   - decks → Array of flashcard decks
   ```

4. **CourseSettingsContext**
   ```typescript
   - getCourseSettings(courseId)
   ```

5. **MistakeContext**
   ```typescript
   - addMistake(mistake)
   ```

6. **TimeTrackingContext**
   ```typescript
   - startTracking('ACTIVE')
   - stopTracking()
   ```

7. **UserPreferencesContext**
   ```typescript
   - preferences → User configuration
   ```

---

## Session Lifecycle

### Complete Flow Diagram

```
1. USER CLICKS "Start Practice"
   ↓
2. MOUNT PracticeNow Component
   ↓
3. START TIME TRACKING (ACTIVE learning)
   ↓
4. BUILD ITEM POOL
   - Get bank items (courses/chapters)
   - Get flashcard items
   - Create itemId → courseId mapping
   ↓
5. BUILD PRACTICE LIST via buildPracticeNow()
   - Apply scheduling algorithm
   - Assign methods to each item
   - Respect capacity limits
   ↓
6. INITIALIZE STATE
   - idx = 0
   - practiceList = [...]
   - showAnswer = false
   ↓
7. RENDER FIRST ITEM
   - Get currentItem = practiceList[idx]
   - Get currentMethod = practiceList[idx].method
   - Render method-specific UI
   ↓
8. USER INTERACTION
   - Read/Type/Speak depending on method
   - Click "Show Answer" or "Submit"
   ↓
9. EVALUATE (if applicable)
   - AI evaluates written answers
   - Display results and feedback
   ↓
10. USER GRADES
    - Click BAD / MEDIUM / GOOD
    ↓
11. SUBMIT GRADE
    - recordRecall() → Update memory engine
    - Save to backend (Supabase)
    - Add to mistakes if BAD
    - Advance idx++
    ↓
12. REPEAT 7-11 until idx >= practiceList.length
    ↓
13. SESSION COMPLETE
    - Display "Session done" message
    - Stop time tracking
    - Show "Back to Dashboard" button
```

---

## Backend Integration

### Storage Strategy: "Generate Once"

**Critical Rule**: All generated content must be created ONCE and stored permanently.

#### Practice Items

```
Generation: During course creation
Storage: POST /practice/migrate-items
Retrieval: Automatic via PracticeBankContext
```

#### Memory/Progress Tracking

```
Update: After each grade submission
Endpoint: via MemoryEngineContext → Supabase backend
Data: R-index, lastReviewed, nextReview, performance history
```

#### Mistakes

```
Storage: Real-time via MistakeContext
Purpose: "Recent Mistakes" review feature
Data: question, answer, userAnswer, source, subject
```

#### Time Tracking

```
Tracking: ACTIVE learning time during practice
Purpose: Analytics, study time reports
Data: duration, activity type, timestamp
```

---

## Key Algorithms (Referenced in ENGINE_LOGIC.md)

The detailed scheduling and memory algorithms are documented in:
```
/src/app/components/courses/practice/ENGINE_LOGIC.md
```

Key algorithms include:
- **Spaced Repetition Calculation** - When to review items
- **Difficulty Adjustment** - Dynamic difficulty based on performance
- **Priority Scoring** - Which items are most urgent
- **Method Selection Logic** - Choosing optimal study method
- **Capacity Balancing** - Fair distribution across subjects

---

## Performance Optimizations

### 1. **Memoization**

```typescript
const bankItems = useMemo(() => getAllItems(), [getAllItems]);
const { pool, itemCourseMap, courseSettingsMap } = useMemo(() => {
  // Heavy computation cached
}, [bankItems, decks]);
```

Prevents unnecessary re-computation of item pools.

### 2. **Stable Item IDs**

```typescript
const stableId = item.id ?? inferItemId({
  sourceId: `${courseId}:${chapterId}`,
  question: item.question,
  answer: item.answer
});
```

Ensures consistent tracking even if item doesn't have explicit ID.

### 3. **Batch Backend Updates**

Memory updates are batched and synced efficiently to minimize API calls.

---

## UI/UX Features

### Visual Feedback

- **Method Icons**: Each method has distinctive icon (BookOpen, Mic, Edit, etc.)
- **Color Coding**: Purple theme with grade-specific colors (red/yellow/green)
- **Animations**: Smooth transitions, hover effects, slide-in animations
- **Progress Badge**: Centered pill showing current/total items

### Accessibility

- **Clear Instructions**: Each method explains what to do
- **Visual Hierarchy**: Question → Answer → Grading buttons
- **Hover States**: All interactive elements have clear hover feedback
- **Keyboard Support**: Enter to submit, etc.

### Responsive Design

- Layout adapts to different screen sizes
- Mobile-friendly touch targets
- Sticky header with back button and toolbar always accessible

---

## Edge Cases & Error Handling

### Empty Practice List

```typescript
if (practiceList.length === 0) {
  return (
    <div>Nothing due</div>
    <div>You have no due/overdue reviews right now.</div>
    <Button onClick={onBack}>Back to Dashboard</Button>
  )
}
```

### Session Complete

```typescript
if (idx >= practiceList.length || isDone) {
  return (
    <div>Session done</div>
    <div>All selected items reviewed and updated.</div>
    <Button onClick={onBack}>Back to Dashboard</Button>
  )
}
```

### AI Evaluation Failure

If `evaluateAnswer()` fails, gracefully degrade to manual grading.

---

## Future Enhancements

Based on the architecture, potential additions:

1. **Confidence Rating** - Ask "How confident?" after each answer
2. **Spaced Audio** - Podcast-style reviews with audio generation
3. **Peer Review** - Share answers with study groups
4. **Gamification** - Streaks, achievements, leaderboards
5. **Predictive Analytics** - Predict exam performance based on R-index
6. **Adaptive Difficulty** - AI adjusts question difficulty in real-time
7. **Multi-modal Learning** - Video, diagrams, interactive content

---

## Summary

The Start Practice system is a **multi-modal, adaptive learning engine** that:

✅ **Tracks memory states** using R-index spaced repetition  
✅ **Selects optimal methods** for each item based on performance  
✅ **Combines active and passive** learning techniques  
✅ **Evaluates understanding** with AI-powered grading  
✅ **Maintains progress** with backend synchronization  
✅ **Respects capacity limits** to prevent burnout  
✅ **Provides intelligent feedback** to guide improvement  
✅ **Tracks mistakes** for targeted review  
✅ **Monitors study time** for analytics  

The system is designed to maximize retention while minimizing study time through intelligent scheduling and method selection.
