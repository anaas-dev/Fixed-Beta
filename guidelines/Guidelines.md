# Growth Student - Development Guidelines

## ⚠️ CRITICAL CHANGE - Memory Optimization (Latest Update)

**Practice Items Generation Strategy Changed:**
- ❌ **OLD**: Practice items generated during course upload
- ✅ **NEW**: Practice items generated ON-DEMAND when user accesses each chapter
- **Reason**: Prevent worker memory overflow (WORKER_LIMIT errors)
- **Impact**: Faster course uploads, no memory errors, items still cached after first generation

## Cost Optimization - Generate Once Strategy

All generated content (mind maps, podcasts, slides, videos, practice items) MUST be:
1. Generated ONCE (during course creation OR on first access for practice items)
2. Stored permanently in the backend KV store
3. Retrieved from storage on subsequent access
4. NEVER regenerated

### Implementation Status

✅ **Practice Items** - Generated on-demand (not during upload), stored via KV store, retrieved automatically, **MIXED-TYPE GENERATION ENFORCED**
✅ **Podcasts** - Stored via `/podcasts/save`, retrieved automatically
✅ **Audio Quizzes** - Stored via `/podcasts/save`, retrieved automatically
✅ **Mind Maps** - Backend endpoints created, storage integrated, retrieval implemented
✅ **Slides** - Backend endpoints created, storage integrated, retrieval implemented
✅ **Videos** - Backend endpoints created, storage integrated (both success and error cases), retrieval implemented
✅ **Practice Mode Fix** - Backend now generates mixed-type items for ALL modes (quiz, flashcards, written, etc.)

### What We Accomplished

✅ **Mind Map Storage** - Added permanent storage after generation in AddCourseDialog
✅ **Slides Storage** - Added permanent storage after generation in AddCourseDialog
✅ **Video Storage** - Added storage in both success and error cases in AddCourseDialog and CourseInfoSidebar
✅ **Mind Map Retrieval** - Implemented in MindMapViewer and MindMapDialog components
✅ **Slides Retrieval** - Implemented in CourseSlidesDialog component
✅ **Video Retrieval** - Implemented in CourseInfoSidebar auto-generation logic

### Implementation Details

**Storage Points:**
1. **AddCourseDialog** - Stores mind maps, slides, and videos during course creation
2. **CourseInfoSidebar** - Stores videos during auto-generation

**Retrieval Points:**
1. **MindMapViewer** (`/src/app/components/courses/MindMapViewer.tsx`) - Fetches stored mind map data before generating
2. **MindMapDialog** (`/src/app/components/courses/MindMapDialog.tsx`) - Fetches stored mind map data before generating
3. **CourseSlidesDialog** (`/src/app/components/courses/CourseSlidesDialog.tsx`) - Fetches stored slides before generating
4. **CourseInfoSidebar** (`/src/app/components/courses/CourseInfoSidebar.tsx`) - Fetches stored video URL before auto-generating

**Flow:**
1. Content is generated ONCE during course creation
2. Content is stored permanently in backend via POST `/courses/:id/{mindmap|slides|video}`
3. On subsequent access, content is retrieved via GET `/courses/:id/{mindmap|slides|video}`
4. Generation only occurs if retrieval returns no data

**Cost Savings:**
- Mind maps, slides, and videos are NEVER regenerated after initial creation
- All AI-generated content is permanently cached in the backend
- API costs reduced to near-zero after initial course setup

### Practice Items - Mixed Type Strategy

**CRITICAL:** Practice items are ALWAYS generated with MIXED TYPES to support all practice modes:
- `multiple_choice` - Traditional quiz questions with 4 options
- `flashcard` - Concise Q&A pairs for quick review  
- `short_answer` - Open-ended questions requiring detailed responses
- `fill_blank` - Sentences with blanks for missing terms
- `mindmap` - Parent concepts with child nodes

**Implementation:**
- Backend `/chatpdf/generate-practice-items` generates 5 mixed-type items per chapter
- Items generated ON-DEMAND when user first accesses a chapter (not during upload)
- Items stored with key: `practice_items:${courseId}:${chapterId}`
- Frontend adapts items to the selected practice mode (Quiz, Flashcards, Written, etc.)
- **No mode-specific filtering** - all items available for all modes

**Why Mixed Types & On-Demand:**
- Items generated ONCE on first access (cached permanently)
- Same items reused across Quiz, Flashcards, Written Practice, etc.
- Prevents regeneration cost
- On-demand generation prevents worker memory overflow during course upload
- Ensures consistent content across all practice modes

## Background
I'm developing "Growth Student," a study app built with Supabase and `gpt-5-nano` that features a continuous reinforcement learning engine where active recall advances memory states (R-index) and passive methods increase encoding. We have documented the core "Start Practice Engine" algorithms in `/src/app/components/courses/practice/ENGINE_LOGIC.md` and recently refactored the memory system to sync progress with the Supabase backend. The app generates practice items during course creation based on imported documents using ChatPDF API integration, and we just updated it to generate up to 50 practice items per course instead of 10. I requested an enhancement to use ChatPDF to intelligently split courses into chapters by finding chapter headlines, table of contents, and knowledge hierarchy similar to how ChatGPT would analyze document structure. Items/questions must be generated once and for all during chapter generation, not on-demand during practice sessions.

## Current state
We've successfully optimized the ChatPDF integration with comprehensive rate limiting, retry logic with exponential backoff, and sequential processing to stay within API limits. The system uses **ChatPDF as the primary API for document operations** (designed for large PDFs) and **OpenAI GPT-5-nano for JSON cleanup and practice generation**. All chapters are generated once during course creation. **Practice items are now generated on-demand** (when user first accesses a chapter) to prevent worker memory overflow during upload. All content is stored permanently in the backend.

## API Usage Strategy - OPTIMIZED ✅

### Division of Responsibilities

**ChatPDF** - Primary API for document operations (designed for large documents):
- ✅ Document structure discovery and analysis
- ✅ Chapter content extraction
- ❌ ~~Practice item context retrieval~~ (disabled to prevent memory overflow)
- ✅ Reference-based content lookup (on-demand only)

**OpenAI GPT-5-nano** - Fallback and enhancement:
- ✅ JSON cleanup when ChatPDF returns malformed data
- ✅ Practice item generation from retrieved context
- ✅ Content synthesis and formatting

### Benefits of This Approach

1. **Memory Efficient**: ChatPDF designed for large documents (no full text extraction needed)
2. **Better Performance**: No worker memory issues from large text payloads
3. **Cost Efficient**: ChatPDF handles targeted document queries
4. **Improved Reliability**: OpenAI fallback for JSON cleanup
5. **Sequential Processing**: All requests run sequentially with 1s delays

## ChatPDF Rate Limiting - COMPLETE ✅

### Rate Limiting & Retry Logic
✅ **1-second minimum delay** between all ChatPDF API requests
✅ **Retry logic with exponential backoff** - Up to 3 attempts with 2s, 4s, 8s delays
✅ **Automatic rate limit detection** - Detects 429 errors and implements longer backoff delays
✅ **Enhanced error logging** - Detailed console logs showing retry attempts and delays

### Request Limits
✅ **Max 4 chapters per course** (reduced to prevent worker memory overflow)
✅ **Max 5 practice items per chapter** (generated on-demand, not during upload)
✅ **Sequential processing** - No parallel ChatPDF requests
✅ **Memory optimization** - Practice items generated on-demand to prevent worker memory overflow during upload

### Implementation Details
- **File:** `/supabase/functions/server/index.tsx`
- **Rate Limiter:** Lines 684-702 (`rateLimitedDelay` function)
- **ChatPDF Wrapper:** Enhanced `chatWithChatPDF` function with retry logic
- **Usage Logging:** Detailed API call summary after each course processing

**Result:** ChatPDF handles all document operations efficiently without overwhelming worker memory, with OpenAI providing JSON cleanup and practice generation.

## Architecture Notes

Some of the base components you are using may have styling (eg. gap/typography) baked in as defaults.
So make sure you explicitly set any styling information from the guidelines in the generated react to override the defaults.
