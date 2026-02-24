# Stability Formula Implementation Verification

## ✅ COMPLETE STABILITY UPDATE FORMULA

### Formula:
```
S' = S × w_method × m_conf × f_timing(r)
```

**Where:**
- `S` = Current stability (in days)
- `w_method` = Method weight (depth of cognitive effort)
- `m_conf` = Confidence multiplier (answer quality)
- `f_timing(r)` = Timing factor based on review ratio
- `r` = actual_interval / scheduled_interval

---

## 1. METHOD WEIGHT (w_method) ✅

**Definition:** Reflects depth of cognitive effort

| Method | w_method | Implementation |
|--------|----------|----------------|
| Flashcards | 1.0 | ✅ `'FLASHCARDS': 1.0` |
| MCQs | 1.1 | ✅ `'MCQ': 1.1` |
| Fill-in-the-blank | 1.2 | ✅ `'FILL_BLANK': 1.2` |
| Mindmap | 1.2 | ✅ `'MINDMAP': 1.2` |
| Write | 1.4 | ✅ `'WRITE': 1.4` |
| Avatar | 1.5 | ✅ `'AVATAR': 1.5` |
| Oral | 1.5 | ✅ `'ORAL': 1.5` (Same as Avatar) |

**Passive methods have NO weight:**
```typescript
'COURSE_VIEW': 0,
'SUMMARY': 0
```

**Implementation Location:** `MemoryEngineContext.tsx`, lines 94-104

```typescript
const W_METHOD: Record<string, number> = {
    'FLASHCARDS': 1.0,
    'MCQ': 1.1,
    'FILL_BLANK': 1.2,
    'MINDMAP': 1.2,
    'WRITE': 1.4,
    'AVATAR': 1.5,
    'ORAL': 1.5, // Same as Avatar
    'COURSE_VIEW': 0,
    'SUMMARY': 0
};
```

---

## 2. CONFIDENCE MULTIPLIER (m_conf) ✅

**Definition:** Applies ONLY to stability update based on answer quality

| Answer Quality | Open Answers | m_conf | Implementation |
|----------------|--------------|--------|----------------|
| BAD | < 40% | 0.50 | ✅ `if (grade === 'BAD') m_conf = 0.5` |
| MEDIUM | 40-79% | 0.80 | ✅ `else if (grade === 'MEDIUM') m_conf = 0.8` |
| GOOD | ≥ 80% | 1.20 | ✅ `else m_conf = 1.2` |

**Implementation Location:** `MemoryEngineContext.tsx`, lines 529-536

```typescript
// 5. CONFIDENCE MULTIPLIER (m_conf)
// Applies ONLY to stability update
// Answer quality → m_conf
// BAD (< 40%): 0.50
// MEDIUM (40-79%): 0.80
// GOOD (≥80%): 1.20
let m_conf = 1.0;
if (grade === 'BAD') m_conf = 0.5;
else if (grade === 'MEDIUM') m_conf = 0.8;
else m_conf = 1.2; // GOOD
```

---

## 3. REVIEW TIMING ADAPTATION ✅

### 3.1 Ratio Calculation ✅

**Formula:**
```
r = actual_interval / scheduled_interval
```

**Where:**
- `scheduled_interval = S` (stability in days)
- `actual_interval = days_since(last_review_at)`

**Implementation Location:** `MemoryEngineContext.tsx`, lines 538-546

```typescript
// 7. REVIEW TIMING ADAPTATION (FORGETTING MODEL)
// 7.1 Ratio: r = actual_interval / scheduled_interval
// Where:
//   - scheduled_interval = S (stability in days)
//   - actual_interval = days_since(last_review_at)
const lastDate = item.lastReviewedDate;
const actualInterval = lastDate ? differenceInHours(now, lastDate) / 24 : S;
const r = S > 0 ? actualInterval / S : 1;
```

**Note:** Uses `differenceInHours / 24` for precision (not just `differenceInDays`)

### 3.2 Timing Zones ✅

| Zone | r Range | Interpretation |
|------|---------|----------------|
| Very early | r < 0.30 | Reviewed way too early |
| Early | 0.30 ≤ r < 1.0 | Reviewed before schedule |
| On time | 1.0 ≤ r ≤ 1.2 | Reviewed as scheduled |
| Late | 1.2 < r ≤ 2.0 | Reviewed late |
| Very late | r > 2.0 | Reviewed way too late |

### 3.3 Timing Factor f_timing(r) ✅

**Definition:** Used ONLY for stability update

**Logic:**
```
if r < 0.30 and abs(actual_interval - S) > 0.3:
  f_timing = r
elif r < 1.0:
  f_timing = r
elif r <= 1.2:
  f_timing = 1.0
elif r <= 2.0:
  f_timing = r ** 1.2
else:
  f_timing = r ** 1.4
```

**Implementation Location:** `MemoryEngineContext.tsx`, lines 548-560

```typescript
// 7.3 Timing factor f_timing(r)
// Used ONLY for stability update
let f_timing = 1.0;

if (r < 0.30 && Math.abs(actualInterval - S) > 0.3) {
    f_timing = r;
} else if (r < 1.0) {
    f_timing = r;
} else if (r <= 1.2) {
    f_timing = 1.0;
} else if (r <= 2.0) {
    f_timing = Math.pow(r, 1.2); // r ** 1.2
} else {
    f_timing = Math.pow(r, 1.4); // r ** 1.4
}
```

**Behavior:**
- **Very early (r < 0.30):** Penalizes if reviewed too soon → `f_timing = r` (< 0.30)
  - Special condition: Only if `abs(actual_interval - S) > 0.3` days
- **Early (0.30 ≤ r < 1.0):** Linear penalty → `f_timing = r` (0.30 to 0.99)
- **On time (1.0 ≤ r ≤ 1.2):** Optimal → `f_timing = 1.0` (no change)
- **Late (1.2 < r ≤ 2.0):** Gentle boost → `f_timing = r^1.2` (1.26 to 2.30)
- **Very late (r > 2.0):** Strong boost → `f_timing = r^1.4` (>2.64)

**Rationale:**
- Early reviews → shorter next interval (prevent cramming)
- On-time reviews → maintain current schedule
- Late reviews → longer next interval (forgetting curve adaptation)

---

## 4. COMPLETE STABILITY UPDATE ✅

**Implementation Location:** `MemoryEngineContext.tsx`, lines 562-571

```typescript
// Stability Update Formula
let S_prime = S * w_method * m_conf * f_timing;

// Guard: minimum 1 day
if (S_prime < 1) S_prime = 1;

newItem.stability = parseFloat(S_prime.toFixed(2));

// Next Review Date = now + S'
const nextDate = new Date();
nextDate.setHours(nextDate.getHours() + (newItem.stability * 24));
newItem.nextReviewDate = nextDate;
```

**Guard:**
- Minimum stability: 1 day
- Prevents intervals shorter than 1 day

**Precision:**
- Rounds to 2 decimal places

**Next Review Date:**
- Calculated as: `current_time + (S' × 24 hours)`

---

## 5. EXAMPLE CALCULATIONS

### Example 1: Good flashcard review on time
- Current S = 7 days
- Method = FLASHCARDS (w = 1.0)
- Grade = GOOD (m_conf = 1.2)
- Reviewed at 7.1 days (r = 1.014)
- f_timing = 1.0 (on time)
- **S' = 7 × 1.0 × 1.2 × 1.0 = 8.4 days**

### Example 2: Bad MCQ review late
- Current S = 5 days
- Method = MCQ (w = 1.1)
- Grade = BAD (m_conf = 0.5)
- Reviewed at 8 days (r = 1.6)
- f_timing = 1.6^1.2 = 1.77
- **S' = 5 × 1.1 × 0.5 × 1.77 = 4.87 days**

### Example 3: Good written answer reviewed early
- Current S = 10 days
- Method = WRITE (w = 1.4)
- Grade = GOOD (m_conf = 1.2)
- Reviewed at 6 days (r = 0.6)
- f_timing = 0.6 (early penalty)
- **S' = 10 × 1.4 × 1.2 × 0.6 = 10.08 days**

---

## 6. URGENCY (ORDERING ONLY) ✅

**Definition:** Derived from r, used ONLY for prioritization

**NOT used in stability calculation**

**Formula:**
```
urgency = r = actual_interval / stability
priority = importance × urgency × exam_factor
```

**Implementation Location:** `MemoryEngineContext.tsx`, lines 257-288

```typescript
// 7.4 Urgency (ordering only) derived from r
// r = actual_interval / scheduled_interval (S)
const daysSinceA = a.lastReviewedDate ? differenceInDays(now, a.lastReviewedDate) : 1000;
const rA = a.stability > 0 ? daysSinceA / a.stability : 100;

const prioA = a.importance * rA * pressA;
```

**Usage:**
- Sorting Phase 1 items (reviews)
- Determines practice order
- **Does NOT affect memory state**

---

## ✅ VERIFICATION COMPLETE

All stability formula components are correctly implemented:

1. ✅ **w_method** - Method weights (1.0 to 1.5, passive = 0)
2. ✅ **m_conf** - Confidence multiplier (0.5, 0.8, 1.2)
3. ✅ **f_timing(r)** - Timing factor with 5 zones
4. ✅ **r-value** - Ratio calculation using hours for precision
5. ✅ **S' formula** - Complete multiplication with 1-day minimum
6. ✅ **Urgency** - Separate prioritization using r-value

**File:** `/src/app/context/MemoryEngineContext.tsx`  
**Lines:** 520-571 (Stability Update), 94-104 (W_METHOD), 257-288 (Urgency)

**Status:** 100% aligned with backend specifications! 🎯