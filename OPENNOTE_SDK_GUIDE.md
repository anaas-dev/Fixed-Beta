# Opennote SDK Integration Guide

## Official SDK Implementation

This project implements the **official Opennote TypeScript SDK** pattern for educational video generation.

Reference: https://github.com/opennote-ed/opennote-typescript-sdk

---

## Two Approaches

### 1. Script-Based (RECOMMENDED) ✅

Use when you have structured educational content (chapters, slides, etc.)

**Backend Endpoint:**
```
POST /make-server-772bad1f/opennote/create-video-from-script
```

**Example Request:**
```typescript
const response = await fetch(`${supabaseFunctionsUrl}/opennote/create-video-from-script`, {
    method: 'POST',
    headers: {
        'Authorization': `Bearer ${publicAnonKey}`,
        'Content-Type': 'application/json'
    },
    body: JSON.stringify({
        title: "Introduction to Photosynthesis",
        script: `
            What is Photosynthesis?
            Photosynthesis is the process by which plants convert light energy into chemical energy.
            -----
            The Light Reactions
            Light reactions occur in the thylakoid membranes of chloroplasts.
            They produce ATP and NADPH using light energy.
            -----
            The Calvin Cycle
            The Calvin cycle uses ATP and NADPH to convert CO2 into glucose.
            This happens in the stroma of chloroplasts.
        `
    })
});
```

**OR with chapters array:**
```typescript
const response = await fetch(`${supabaseFunctionsUrl}/opennote/create-video-from-script`, {
    method: 'POST',
    headers: {
        'Authorization': `Bearer ${publicAnonKey}`,
        'Content-Type': 'application/json'
    },
    body: JSON.stringify({
        title: "Introduction to Photosynthesis",
        chapters: [
            {
                title: "What is Photosynthesis?",
                content: "Photosynthesis is the process by which plants convert light energy..."
            },
            {
                title: "The Light Reactions",
                content: "Light reactions occur in the thylakoid membranes..."
            }
        ]
    })
});
```

**Response:**
```json
{
    "success": true,
    "video_id": "opn_abc123xyz",
    "script_length": 450,
    "slide_count": 3
}
```

---

### 2. AI-Generated (With Sources)

Use when you don't have structured content and want AI to research and create the video.

**Backend Endpoint:**
```
POST /make-server-772bad1f/opennote/create-video
```

**Example Request:**
```typescript
const response = await fetch(`${supabaseFunctionsUrl}/opennote/create-video`, {
    method: 'POST',
    headers: {
        'Authorization': `Bearer ${publicAnonKey}`,
        'Content-Type': 'application/json'
    },
    body: JSON.stringify({
        topic: "Quantum Computing",
        subject: "Computer Science",
        sourceId: "optional-chatpdf-source-id"
    })
});
```

**Response:**
```json
{
    "success": true,
    "video_id": "opn_abc123xyz",
    "refined_topic": "Introduction to Quantum Computing",
    "thumbnail_url": "https://..."
}
```

---

## Polling for Completion

After creating a video, poll for completion using the status endpoint:

**Backend Endpoint:**
```
GET /make-server-772bad1f/opennote/status/:videoId
```

**Example Frontend Code:**
```typescript
// Start polling
const pollForCompletion = async (videoId: string) => {
    const MAX_POLLING_TIME = 5 * 60 * 1000; // 5 minutes
    const pollStartTime = Date.now();
    
    while (true) {
        // Check if max time exceeded
        if (Date.now() - pollStartTime > MAX_POLLING_TIME) {
            throw new Error('Video generation timeout');
        }
        
        // Check status
        const statusRes = await fetch(
            `${supabaseFunctionsUrl}/opennote/status/${videoId}`,
            {
                headers: { 'Authorization': `Bearer ${publicAnonKey}` }
            }
        );
        
        const status = await statusRes.json();
        console.log(`Status: ${status.status} (${status.progress || 0}%)`);
        
        // Handle completion
        if (status.status === 'completed' && status.response?.s3_url) {
            console.log(`✅ Video ready: ${status.response.s3_url}`);
            return status.response.s3_url;
        }
        
        // Handle failure
        if (status.status === 'failed') {
            throw new Error(status.error || status.message || 'Video generation failed');
        }
        
        // Wait 15 seconds before next check
        await new Promise(resolve => setTimeout(resolve, 15000));
    }
};

// Usage
const videoUrl = await pollForCompletion(videoId);
```

---

## Backend SDK Pattern

The backend implements the official SDK pattern:

```typescript
const client = new OpennoteClient(process.env.OPENNOTE_API_KEY);

// Option 1: Script-based
const response = await client.video.create({
    script: `
        Slide 1 content here
        -----
        Slide 2 content here
        -----
        Slide 3 content here
    `,
    upload_to_s3: true,
    title: "My Educational Video"
});

// Option 2: AI-generated
const response = await client.video.create({
    model: "picasso",
    messages: [{ role: "user", content: "Explain quantum computing" }],
    include_sources: true,
    search_for: "Quantum Computing",
    source_count: 5,
    upload_to_s3: true,
    title: "Quantum Computing Explained"
});

// Check response
if (!response.success || !response.video_id) {
    throw new Error(`Failed to create video: ${response.message}`);
}

// Poll for completion
let status;
do {
    await sleep(15000); // Wait 15 seconds
    status = await client.video.status(response.video_id);
} while (status.status === "pending");

// Get video URL
if (status.status === "completed" && status.response?.s3_url) {
    console.log(`Video ready: ${status.response.s3_url}`);
}
```

---

## Status States

| Status | Description |
|--------|-------------|
| `pending` | Video is being generated |
| `completed` | Video is ready (check `response.s3_url`) |
| `failed` | Generation failed (check `error` or `message`) |

---

## Best Practices

1. **Use Script-Based for Structured Content**
   - When you have chapters from a PDF
   - When content is already organized
   - Faster and more predictable results

2. **Use AI-Generated for Research Topics**
   - When you want Opennote to find sources
   - When you don't have structured content
   - When you need source citations

3. **Script Formatting**
   - Use `-----` (5 dashes) to separate slides
   - Keep slides concise (~300-500 chars)
   - First line of slide is typically the title

4. **Polling**
   - Poll every 15 seconds (recommended)
   - Set a maximum timeout (5 minutes recommended)
   - Handle both success and failure states

5. **Error Handling**
   - Always check `response.success` after creation
   - Handle network errors gracefully
   - Provide user feedback during polling

---

## Helper Function: Convert Chapters to Script

```typescript
function formatChaptersAsScript(chapters: any[], maxSlides: number = 10): string {
    const slides: string[] = [];
    
    for (const chapter of chapters.slice(0, maxSlides)) {
        if (!chapter.title && !chapter.content) continue;
        
        let slideContent = '';
        
        if (chapter.title) {
            slideContent += chapter.title + '\n';
        }
        
        if (chapter.content) {
            const cleanContent = chapter.content
                .replace(/[^\x20-\x7E\n]/g, '')
                .trim()
                .slice(0, 500);
            slideContent += cleanContent;
        }
        
        if (slideContent.trim()) {
            slides.push(slideContent.trim());
        }
    }
    
    return slides.join('\n-----\n');
}
```

---

## Current Implementation Status

✅ OpennoteClient class with TypeScript types
✅ Script-based video creation endpoint
✅ AI-generated video creation endpoint  
✅ Status polling endpoints (GET and POST)
✅ Helper functions (sleep, pollVideoCompletion, formatChaptersAsScript)
✅ Comprehensive error handling
✅ Official SDK pattern matching
✅ No mock fallbacks (real API or error)

---

## Example: Full Video Generation Flow

```typescript
// 1. Create video from course chapters
const createRes = await fetch(`${supabaseFunctionsUrl}/opennote/create-video-from-script`, {
    method: 'POST',
    headers: {
        'Authorization': `Bearer ${publicAnonKey}`,
        'Content-Type': 'application/json'
    },
    body: JSON.stringify({
        title: course.title,
        chapters: course.chapters // Array of { title, content }
    })
});

const { success, video_id } = await createRes.json();

if (!success || !video_id) {
    throw new Error('Failed to create video');
}

// 2. Poll for completion
let videoUrl = null;
const maxAttempts = 20; // 5 minutes (20 * 15 seconds)

for (let i = 0; i < maxAttempts; i++) {
    await new Promise(resolve => setTimeout(resolve, 15000));
    
    const statusRes = await fetch(
        `${supabaseFunctionsUrl}/opennote/status/${video_id}`,
        { headers: { 'Authorization': `Bearer ${publicAnonKey}` } }
    );
    
    const status = await statusRes.json();
    
    if (status.status === 'completed' && status.response?.s3_url) {
        videoUrl = status.response.s3_url;
        break;
    }
    
    if (status.status === 'failed') {
        throw new Error(status.error || 'Video generation failed');
    }
}

// 3. Save to course
if (videoUrl) {
    await fetch(`${supabaseFunctionsUrl}/courses/${course.id}/video`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ videoUrl, videoId: video_id })
    });
}
```

---

## Notes

- API key must be configured in Supabase environment variables as `OPENNOTE_API_KEY`
- Videos are uploaded to S3 automatically when `upload_to_s3: true`
- Generated videos are permanent (stored at S3 URLs)
- No regeneration needed - cache video URLs in your database
