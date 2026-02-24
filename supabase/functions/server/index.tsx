/**
 * Growth Student - Backend Server (Hybrid Architecture with AWS S3) - Updated
 * 
 * STORAGE ARCHITECTURE (Step 1 - COMPLETED):
 * ==========================================
 * This server implements a hybrid storage approach where AWS S3 serves as the primary
 * file storage layer, while maintaining integrations with external services for processing.
 * 
 * Key Changes:
 * 1. All uploaded files (PDFs, images, documents) are stored in AWS S3 first
 * 2. Presigned URLs (7-day expiration) are generated for secure file access
 * 3. File metadata is stored in KV store for quick lookups
 * 4. Mobile scan functionality migrated from Uploadcare to direct S3 uploads
 * 5. ChatPDF integration maintained but files are S3-backed
 * 
 * S3 Bucket Structure:
 * - course-files/     : Course materials (PDFs, books, documents)
 * - books/            : Full textbooks and large documents
 * - transcripts/      : YouTube/video transcripts converted to PDF
 * - mobile-scans/     : Mobile-scanned documents and images
 * - extracted/        : Extracted images from PDFs
 * - general/          : Miscellaneous uploads
 * 
 * Environment Variables Required:
 * - AWS_ACCESS_KEY_ID
 * - AWS_SECRET_ACCESS_KEY
 * - AWS_S3_BUCKET
 * - AWS_REGION (default: us-east-1)
 * - CHATPDF_API_KEY (primary API for document processing)
 * - OPENAI_API_KEY (for JSON cleanup and practice generation)
 * 
 * API USAGE STRATEGY:
 * ===================
 * ChatPDF: Primary API for document operations (designed for large PDFs)
 *   - Document structure discovery
 *   - Chapter content extraction  
 *   - Practice item context retrieval
 * OpenAI GPT-4o-mini: Fallback for JSON cleanup and practice generation
 *   - Cleanup malformed JSON from ChatPDF
 *   - Generate practice items from context
 * 
 * CHATPDF RATE LIMITING:
 * Rate Limiting: 1 second minimum delay between requests
 * Retry Logic: Up to 3 attempts with exponential backoff (2s, 4s, 8s)
 * Max Chapters per Course: 8 chapters
 * Max Practice Items: 15 items per chapter
 * Sequential Processing: All requests run sequentially
 */

import "./polyfills.ts";
import { Hono } from "npm:hono";
import { Buffer } from "node:buffer";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { YoutubeTranscript } from "npm:youtube-transcript";
import JSZip from "npm:jszip";

/**
 * Types matching official Opennote TypeScript SDK
 * Reference: https://github.com/opennote-ed/opennote-typescript-sdk
 * 
 * Example usage (Script-based - RECOMMENDED):
 * ```typescript
 * const client = new OpennoteClient(process.env.OPENNOTE_API_KEY || '');
 * 
 * // Create video with script (use ----- to separate slides)
 * const response = await client.video.create({
 *     script: `
 *         Introduction to Photosynthesis
 *         Photosynthesis is the process by which plants convert light energy into chemical energy.
 *         -----
 *         The Light Reactions
 *         Light reactions occur in the thylakoid membranes and produce ATP and NADPH.
 *         -----
 *         The Calvin Cycle
 *         The Calvin cycle uses ATP and NADPH to convert CO2 into glucose.
 *     `,
 *     upload_to_s3: true,
 *     title: "Photosynthesis Explained"
 * });
 * 
 * if (!response.success || !response.video_id) {
 *     throw new Error(`Failed to create video: ${response.message}`);
 * }
 * 
 * // Poll for completion
 * let status;
 * do {
 *     await sleep(15000); // Wait 15 seconds between checks
 *     status = await client.video.status(response.video_id);
 *     console.log(`Status: ${status.status}`);
 * } while (status.status === "pending");
 * 
 * if (status.status === "completed" && status.response?.s3_url) {
 *     console.log(`Video ready: ${status.response.s3_url}`);
 * } else {
 *     console.error(`Video generation failed:`, status.error);
 * }
 * ```
 * 
 * Example usage (AI-generated - with sources):
 * ```typescript
 * const response = await client.video.create({
 *     model: "picasso",
 *     messages: [{ role: "user", content: "Explain quantum computing" }],
 *     include_sources: true,
 *     search_for: "Quantum Computing Explained",
 *     source_count: 5,
 *     upload_to_s3: true,
 *     title: "Quantum Computing Explained"
 * });
 * ```
 */
interface VideoAPIRequestMessage {
    role: "user" | "system";
    content: string;
}

interface VideoCreateParams {
    // Option 1: Script-based (recommended for educational content)
    script?: string;
    
    // Option 2: Message-based (AI-generated content)
    model?: string;
    messages?: VideoAPIRequestMessage[];
    
    // Common parameters
    title: string;
    upload_to_s3?: boolean;
    include_sources?: boolean;
    search_for?: string;
    source_count?: number;
}

interface VideoCreateResponse {
    success: boolean;
    video_id?: string;
    message?: string;
}

interface VideoStatusResponse {
    status: "pending" | "completed" | "failed";
    progress?: number;
    response?: {
        s3_url: string;
    };
    error?: string;
    message?: string;
}

/**
 * OpennoteClient - Official SDK pattern for Opennote API
 * Based on @opennote-ed/sdk (https://github.com/opennote-ed/opennote-typescript-sdk)
 */
class OpennoteClient {
    private apiKey: string;
    private baseUrl = "https://api.opennote.me/v1"; 

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    /**
     * Retry fetch with timeout and exponential backoff
     */
    private async fetchWithRetry(url: string, options: any, maxRetries = 3): Promise<Response> {
        const retryDelay = 2000; // 2 seconds base delay
        let lastError: any;
        
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`[Opennote] Attempt ${attempt}/${maxRetries} - ${options.method || 'GET'} ${url}`);
                
                // Create abort controller for timeout
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
                
                const res = await fetch(url, {
                    ...options,
                    signal: controller.signal
                });
                
                clearTimeout(timeoutId);
                return res;
                
            } catch (err: any) {
                lastError = err;
                
                // Check if it's a timeout or connection error
                const isNetworkError = err.name === 'AbortError' || 
                                      err.code === 'ETIMEDOUT' || 
                                      err.message?.includes('timeout') ||
                                      err.message?.includes('Connection timed out') ||
                                      err.message?.includes('tcp connect error');
                
                if (isNetworkError && attempt < maxRetries) {
                    const delay = retryDelay * attempt;
                    console.warn(`[Opennote] ⚠️ Network timeout on attempt ${attempt}/${maxRetries}. Retrying in ${delay}ms...`);
                    await new Promise(resolve => setTimeout(resolve, delay));
                    continue;
                }
                
                // If not a network error or last attempt, throw
                throw err;
            }
        }
        
        // If all retries failed
        console.error(`[Opennote] ❌ All ${maxRetries} attempts failed. Last error:`, lastError);
        throw new Error(`Opennote API connection failed after ${maxRetries} attempts. The API may be temporarily unavailable. Please try again later.`);
    }

    get video() {
        return {
            /**
             * Create a video from educational prompts
             * @param params - Video creation parameters
             * @returns Response with video_id and success status
             */
            create: async (params: VideoCreateParams): Promise<VideoCreateResponse> => {
                console.log(`[Opennote] Creating video: "${params.title}"`);
                console.log(`[Opennote] Search query: "${params.search_for}"`);
                console.log(`[Opennote] Source count: ${params.source_count || 3}`);
                
                const res = await this.fetchWithRetry(`${this.baseUrl}/video`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${this.apiKey}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(params)
                });
                
                if (!res.ok) {
                    const errorText = await res.text();
                    console.error(`[Opennote] API Error (${res.status}):`, errorText);
                    throw new Error(`Opennote API failed: ${res.status} - ${errorText}`);
                }
                
                const data = await res.json();
                console.log(`[Opennote] Video creation response:`, data);
                
                // Ensure success field is set if we got a video_id
                if (data.video_id && !data.hasOwnProperty('success')) {
                    data.success = true;
                }
                
                console.log(`[Opennote] Video creation ${data.success ? 'succeeded' : 'failed'}! ID: ${data.video_id || 'none'}`);
                return data;
            },
            
            /**
             * Check video generation status
             * @param videoId - The video ID to check
             * @returns Status object with progress and result
             */
            status: async (videoId: string): Promise<VideoStatusResponse> => {
                console.log(`[Opennote] Checking status for video: ${videoId}`);
                
                const res = await this.fetchWithRetry(`${this.baseUrl}/video/${videoId}`, {
                    method: 'GET',
                    headers: { 
                        'Authorization': `Bearer ${this.apiKey}`,
                        'Content-Type': 'application/json'
                    }
                });
                
                if (!res.ok) {
                    const errorText = await res.text();
                    console.error(`[Opennote] Status check failed (${res.status}):`, errorText);
                    throw new Error(`Status check failed: ${res.status} - ${errorText}`);
                }
                
                const data = await res.json();
                
                // Log status based on official SDK patterns
                if (data.status === "completed" && data.response?.s3_url) {
                    console.log(`[Opennote] ✅ Video ready: ${data.response.s3_url}`);
                } else if (data.status === "pending") {
                    console.log(`[Opennote] ⏳ Video is still processing... (${data.progress || 0}%)`);
                } else if (data.status === "failed") {
                    console.error(`[Opennote] ❌ Video creation failed: ${data.error || data.message || 'Unknown error'}`);
                } else {
                    console.log(`[Opennote] Status: ${data.status}`);
                }
                
                return data;
            }
        }
    }
}

/**
 * Helper function to sleep (for polling)
 * Matches official SDK example pattern
 */
function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Convert chapter content into Opennote script format
 * @param chapters - Array of chapter objects with title and content
 * @param maxSlides - Maximum number of slides to generate (default: 10)
 * @returns Formatted script with ----- separators
 */
function formatChaptersAsScript(chapters: any[], maxSlides: number = 10): string {
    if (!chapters || !Array.isArray(chapters)) return '';
    
    const slides = chapters.slice(0, maxSlides).map((chapter: any) => {
        const parts = [];
        if (chapter.title) parts.push(chapter.title);
        if (chapter.content) {
            const clean = String(chapter.content).replace(/[\u0000-\u001F\u007F-\u009F]/g, '').trim().slice(0, 500);
            if (clean) parts.push(clean);
        }
        return parts.join('\n');
    }).filter((s: string) => s.trim());
    
    return slides.join('\n-----\n');
}

/**
 * Poll for video completion (matching official SDK pattern)
 * @param client - OpennoteClient instance
 * @param videoId - Video ID to poll
 * @param intervalMs - Polling interval in milliseconds (default: 15000)
 * @returns Final status response
 */
async function pollVideoCompletion(
    client: OpennoteClient, 
    videoId: string, 
    intervalMs: number = 15000
): Promise<VideoStatusResponse> {
    let status: VideoStatusResponse;
    
    do {
        await sleep(intervalMs);
        status = await client.video.status(videoId);
        console.log(`[Opennote Poll] Status: ${status.status}`);
    } while (status.status === "pending");
    
    if (status.status === "completed" && status.response?.s3_url) {
        console.log(`[Opennote Poll] ✅ Video ready: ${status.response.s3_url}`);
    } else {
        console.error(`[Opennote Poll] ❌ Video generation failed:`, status.error || status.message);
    }
    
    return status;
}
import * as kv from "./kv_store_prod.ts";
import * as seed from "./seed_data.ts";
import mammoth from "npm:mammoth";
import { PDFDocument, StandardFonts, rgb } from "npm:pdf-lib";
import { fetchUrlAsUntrustedText } from "./url_utils.ts";
import { S3Client, PutObjectCommand, GetObjectCommand } from "npm:@aws-sdk/client-s3";
import { getSignedUrl } from "npm:@aws-sdk/s3-request-presigner";
import { registerUserRoutes } from "./user_routes.ts";
import { registerLearningAssetsRoutes } from "./learning_assets_routes.ts";
import { registerCheckoutRoutes } from "./checkout.ts";

// Fix for AWS SDK trying to access HOME directory in Edge Runtime
// We rely on explicit credentials and configuration now, so we remove the Deno.env.set hack
// which is not supported in the Edge Runtime.

// Polyfills for Edge Runtime
if (typeof navigator === "undefined") {
    (globalThis as any).navigator = {
        userAgent: "Mozilla/5.0 (Deno; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/100.0.0.0 Safari/537.36",
        platform: "Linux x86_64",
        product: "Gecko",
        maxTouchPoints: 0,
        languages: ["en-US"],
        onLine: true,
    };
}
if (typeof window === "undefined") {
    (globalThis as any).window = globalThis;
}

const app = new Hono();

// AWS S3 Configuration
const s3Client = new S3Client({
    region: Deno.env.get("AWS_REGION") ?? "us-east-1",
    credentials: {
        accessKeyId: Deno.env.get("AWS_ACCESS_KEY_ID") ?? "",
        secretAccessKey: Deno.env.get("AWS_SECRET_ACCESS_KEY") ?? "",
    },
    defaultsMode: 'mobile',
});
const S3_BUCKET = Deno.env.get("AWS_S3_BUCKET") ?? "growth-student-assets";

// Enable logger
app.use('*', logger(console.log));

// Enable CORS
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization", "X-User-Token"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check
app.get("/make-server-772bad1f/health", (c) => {
  return c.json({ status: "ok" });
});

// ============================================================================
// COST OPTIMIZATION: Store Generated Content Permanently
// ============================================================================
// All generated content (mind maps, slides, videos) must be stored once during
// course creation to avoid regeneration costs. Practice items and podcasts are
// already stored via separate endpoints.

// Store Mind Map (generated once during course creation)
app.post("/make-server-772bad1f/courses/:courseId/mindmap", async (c) => {
    try {
        const courseId = c.req.param('courseId');
        const { mindmap } = await c.req.json();
        
        await kv.set(`course_mindmap:${courseId}`, {
            mindmap,
            generatedAt: new Date().toISOString()
        });
        
        return c.json({ success: true });
    } catch (error: any) {
        console.error(`Error storing mind map: ${error.message}`);
        return c.json({ error: String(error.message || error) }, 500);
    }
});

// Retrieve Mind Map (load from storage, never regenerate)
app.get("/make-server-772bad1f/courses/:courseId/mindmap", async (c) => {
    try {
        const courseId = c.req.param('courseId');
        const data = await kv.get(`course_mindmap:${courseId}`);
        return c.json(data || { mindmap: null });
    } catch (error: any) {
        console.error(`Error retrieving mind map: ${error.message}`);
        return c.json({ error: String(error.message || error) }, 500);
    }
});

// Store Slides (generated once during course creation)
app.post("/make-server-772bad1f/courses/:courseId/slides", async (c) => {
    try {
        const courseId = c.req.param('courseId');
        const { slides } = await c.req.json();
        
        await kv.set(`course_slides:${courseId}`, {
            slides,
            generatedAt: new Date().toISOString()
        });
        
        return c.json({ success: true });
    } catch (error: any) {
        console.error(`Error storing slides: ${error.message}`);
        return c.json({ error: String(error.message || error) }, 500);
    }
});

// Retrieve Slides (load from storage, never regenerate)
app.get("/make-server-772bad1f/courses/:courseId/slides", async (c) => {
    try {
        const courseId = c.req.param('courseId');
        const data = await kv.get(`course_slides:${courseId}`);
        return c.json(data || { slides: null });
    } catch (error: any) {
        console.error(`Error retrieving slides: ${error.message}`);
        return c.json({ error: String(error.message || error) }, 500);
    }
});

// Store Video URL (generated once during course creation)
app.post("/make-server-772bad1f/courses/:courseId/video", async (c) => {
    try {
        const courseId = c.req.param('courseId');
        const { videoUrl, videoId, thumbnailUrl } = await c.req.json();
        
        await kv.set(`course_video:${courseId}`, {
            videoUrl,
            videoId,
            thumbnailUrl,
            generatedAt: new Date().toISOString()
        });
        
        return c.json({ success: true });
    } catch (error: any) {
        console.error(`Error storing video: ${error.message}`);
        return c.json({ error: String(error.message || error) }, 500);
    }
});

// Retrieve Video URL (load from storage, never regenerate)
app.get("/make-server-772bad1f/courses/:courseId/video", async (c) => {
    try {
        const courseId = c.req.param('courseId');
        const data = await kv.get(`course_video:${courseId}`);
        return c.json(data || { videoUrl: null });
    } catch (error: any) {
        console.error(`Error retrieving video: ${error.message}`);
        return c.json({ error: String(error.message || error) }, 500);
    }
});

// Register User Routes (KV Persistence)
registerUserRoutes(app);

// Register Learning Assets Routes
registerLearningAssetsRoutes(app);

// Register Stripe Checkout Routes
registerCheckoutRoutes(app);

// Auth - Signup (Supabase Admin)
app.post("/make-server-772bad1f/signup", async (c) => {
    try {
        const { email, password, username, firstName, lastName } = await c.req.json();
        
        if (!email || !password) {
            return c.json({ error: "Email and password are required" }, 400);
        }

        const supabase = createClient(
          Deno.env.get('SUPABASE_URL') ?? "",
          Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? "",
        );

        const { data, error } = await supabase.auth.admin.createUser({
          email: email,
          password: password,
          user_metadata: { 
            name: username || firstName || 'User',
            given_name: firstName || '',
            family_name: lastName || ''
          },
          email_confirm: true
        });

        if (error) {
            throw error;
        }

        return c.json({ user: data.user, success: true });
    } catch (error: any) {
        // Handle specific Supabase Auth errors
        if (error?.code === 'email_exists' || error?.message?.includes('already been registered')) {
            console.warn("Signup attempt for existing email:", error.message);
            return c.json({ error: "User already registered. Please login." }, 409);
        }

        console.error("Signup error:", error);
        return c.json({ error: String(error.message || error) }, 500);
    }
});

// GET Onboarding Options
app.get("/make-server-772bad1f/onboarding-options", (c) => {
    return c.json({
        countries: seed.COUNTRIES,
        fieldsOfStudy: seed.FIELDS_OF_STUDY,
        universities: seed.UNIVERSITIES
    });
});

// GET Custom Data
app.get("/make-server-772bad1f/custom-data", async (c) => {
  try {
    const fields = await kv.get("custom_fields") || [];
    const universities = await kv.get("custom_universities") || {};
    return c.json({ fields, universities });
  } catch (error) {
    console.error("Error fetching custom data:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// GET Pricing
app.get("/make-server-772bad1f/pricing", (c) => {
  const countryCode = c.req.header('cf-ipcountry') || 'us';
  const code = countryCode.toLowerCase();

  const tier1Countries = ['us', 'ca', 'uk', 'gb', 'au', 'nz', 'de', 'fr', 'ch', 'se', 'no', 'dk', 'be', 'nl', 'at', 'ie', 'jp', 'sg', 'kr'];
  
  let amount = "9.99";
  let currency = "$";

  if (!tier1Countries.includes(code)) {
    amount = "4.99";
  }

  return c.json({ 
    amount, 
    currency, 
    detectedCountry: code,
    isTier1: tier1Countries.includes(code)
  });
});

// GET Config (Public Keys)
app.get("/make-server-772bad1f/config", (c) => {
    return c.json({
        uploadcarePublicKey: Deno.env.get("UPLOADCARE_PUBLIC_KEY") || "demopublickey",
        cognitoUserPoolId: Deno.env.get("COGNITO_USER_POOL_ID"),
        cognitoClientId: Deno.env.get("COGNITO_CLIENT_ID"),
        stripePublishableKey: Deno.env.get("STRIPE_PUBLISHABLE_KEY")
    });
});

// POST Custom University
app.post("/make-server-772bad1f/custom-university", async (c) => {
  try {
    const { country, value, label } = await c.req.json();
    if (!country || !value || !label) {
        return c.json({ error: "Missing required fields" }, 400);
    }

    const universities = await kv.get("custom_universities") || {};
    if (!universities[country]) {
        universities[country] = [];
    }

    if (!universities[country].some((u: any) => u.value === value)) {
        universities[country].push({ value, label });
        await kv.set("custom_universities", universities);
    }

    return c.json({ success: true });
  } catch (error) {
    console.error("Error saving custom university:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// POST Custom Field
app.post("/make-server-772bad1f/custom-field", async (c) => {
  try {
    const { value, label } = await c.req.json();
    if (!value || !label) {
        return c.json({ error: "Missing required fields" }, 400);
    }

    const fields = await kv.get("custom_fields") || [];
    
    if (!fields.some((f: any) => f.value === value)) {
        fields.push({ value, label });
        await kv.set("custom_fields", fields);
    }

    return c.json({ success: true });
  } catch (error) {
    console.error("Error saving custom field:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Helper: Upload Image to Storage
async function uploadImageToStorage(buffer: ArrayBuffer, contentType: string): Promise<string | null> {
    try {
        const fileExt = contentType.split('/')[1] || 'png';
        const fileName = `extracted_${crypto.randomUUID()}.${fileExt}`;
        
        await s3Client.send(new PutObjectCommand({
            Bucket: S3_BUCKET,
            Key: fileName,
            Body: new Uint8Array(buffer),
            ContentType: contentType,
        }));

        const command = new GetObjectCommand({
            Bucket: S3_BUCKET,
            Key: fileName,
        });

        // 7 days expiration (AWS S3 limit for presigned URLs)
        const url = await getSignedUrl(s3Client, command, { expiresIn: 604800 });
        return url;

    } catch (e) {
        console.error("Image upload helper failed (S3):", e);
        return null;
    }
}

// Helper: Upload File to S3 and Return Presigned URL
async function uploadFileToS3(file: File, prefix: string = 'files'): Promise<{ s3Key: string, url: string }> {
    try {
        const fileExt = file.name.split('.').pop() || 'bin';
        const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const s3Key = `${prefix}/${crypto.randomUUID()}_${sanitizedName}`;
        const buffer = await file.arrayBuffer();

        await s3Client.send(new PutObjectCommand({
            Bucket: S3_BUCKET,
            Key: s3Key,
            Body: new Uint8Array(buffer),
            ContentType: file.type || 'application/octet-stream',
        }));

        const command = new GetObjectCommand({
            Bucket: S3_BUCKET,
            Key: s3Key,
        });

        // 7 days expiration
        const url = await getSignedUrl(s3Client, command, { expiresIn: 604800 });

        // Store file metadata in KV
        await kv.set(`s3_file:${s3Key}`, {
            originalName: file.name,
            contentType: file.type,
            size: file.size,
            uploadedAt: new Date().toISOString(),
            s3Key,
            url
        });

        return { s3Key, url };
    } catch (e) {
        console.error("S3 upload failed:", e);
        throw new Error(`Failed to upload file to S3: ${e.message}`);
    }
}

// Helper: Get File from S3 (Refresh Presigned URL if needed)
async function getFileFromS3(s3Key: string): Promise<{ url: string, metadata: any }> {
    try {
        const metadata = await kv.get(`s3_file:${s3Key}`);
        
        const command = new GetObjectCommand({
            Bucket: S3_BUCKET,
            Key: s3Key,
        });

        const url = await getSignedUrl(s3Client, command, { expiresIn: 604800 });

        return { url, metadata: metadata || {} };
    } catch (e) {
        console.error("Failed to get file from S3:", e);
        throw new Error(`Failed to retrieve file from S3: ${e.message}`);
    }
}

// Helper: Upload File to OpenAI
async function uploadFileToOpenAI(file: File): Promise<string> {
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAiKey) throw new Error("OpenAI Key missing");

    const formData = new FormData();
    formData.append("purpose", "user_data");
    formData.append("file", file);

    const res = await fetch("https://api.openai.com/v1/files", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${openAiKey}`
        },
        body: formData
    });

    if (!res.ok) {
        const err = await res.text();
        if (err.includes("purpose")) {
            const formData2 = new FormData();
            formData2.append("purpose", "assistants");
            formData2.append("file", file);
            const res2 = await fetch("https://api.openai.com/v1/files", {
                method: "POST",
                headers: { "Authorization": `Bearer ${openAiKey}` },
                body: formData2
            });
            if (!res2.ok) throw new Error(`OpenAI File Upload Failed: ${await res2.text()}`);
            const data2 = await res2.json();
            return data2.id;
        }
        throw new Error(`OpenAI File Upload Failed: ${err}`);
    }

    const data = await res.json();
    return data.id;
}

// Helper: Call GPT-5-Nano Responses API
async function callGpt5Nano(inputs: any[], task: string): Promise<any> {
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    
    const body = {
        model: "gpt-4o-mini",
        input: [
            {
                role: "system",
                content: [
                    {
                        type: "input_text",
                        text: "You are a secure document analyzer. Extract information strictly from the provided document. Do not hallucinate. If information is missing, say so. Output must be valid JSON only."
                    }
                ]
            },
            {
                role: "user",
                content: [
                    ...inputs,
                    {
                        type: "input_text",
                        text: `Task: ${task}`
                    }
                ]
            }
        ],
        text: {
            format: {
                type: "json_schema",
                json_schema: {
                    name: "extracted_content",
                    schema: {
                        type: "object",
                        additionalProperties: false,
                        properties: {
                            title: { type: "string" },
                            summary: { type: "string" },
                            key_concepts: {
                                type: "array",
                                items: {
                                    type: "object",
                                    additionalProperties: false,
                                    properties: {
                                        name: { type: "string" },
                                        definition: { type: "string" },
                                        notes: { type: "string" }
                                    },
                                    required: ["name", "definition"]
                                }
                            },
                            actionable_points: {
                                type: "array",
                                items: { type: "string" }
                            },
                            quotes: {
                                type: "array",
                                items: { type: "string" }
                            }
                        },
                        required: ["summary", "key_concepts", "actionable_points"]
                    }
                }
            }
        },
        max_output_tokens: 2000
    };

    const res = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${openAiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
    });

    if (!res.ok) {
        if (res.status === 404 || res.status === 400) {
            console.warn("GPT-5-Nano Responses API failed, falling back to Chat Completions");
            return callGpt5Fallback(inputs, task);
        }
        throw new Error(`GPT-5-Nano API Failed: ${await res.text()}`);
    }

    const data = await res.json();
    const content = data.output_text || data.choices?.[0]?.message?.content || JSON.stringify(data);
    return JSON.parse(content);
}

// Fallback for standard Chat Completions
async function callGpt5Fallback(inputs: any[], task: string): Promise<any> {
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    
    let promptContent = "";
    for (const inp of inputs) {
        if (inp.type === "input_text") promptContent += inp.text + "\n";
        if (inp.type === "input_file") promptContent += `[File ID: ${inp.file_id} - Note: File content access required]\n`;
    }

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${openAiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
                { role: "system", content: "You are a document analyzer. Output JSON." },
                { role: "user", content: `${promptContent}\nTask: ${task}` }
            ],
            response_format: { type: "json_object" }
        })
    });
    
    const data = await res.json();
    return JSON.parse(data.choices[0].message.content);
}

// Helper: ChatPDF Integration
async function uploadToChatPDF(file: File): Promise<string> {
    const apiKey = Deno.env.get("CHATPDF_API_KEY");
    if (!apiKey) throw new Error("ChatPDF API Key missing");

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("https://api.chatpdf.com/v1/sources/add-file", {
        method: "POST",
        headers: { "x-api-key": apiKey },
        body: formData
    });

    if (!res.ok) {
        throw new Error(`ChatPDF Upload Failed: ${await res.text()}`);
    }
    const data = await res.json();
    return data.sourceId;
}

// Rate limiter for ChatPDF API calls
let lastChatPDFCall = 0;
const CHATPDF_MIN_DELAY_MS = 1000; // 1 second between requests
const CHATPDF_MAX_RETRIES = 3;
const CHATPDF_RETRY_DELAY_MS = 2000; // 2 seconds initial retry delay

async function rateLimitedDelay() {
    const now = Date.now();
    const timeSinceLastCall = now - lastChatPDFCall;
    if (timeSinceLastCall < CHATPDF_MIN_DELAY_MS) {
        const delayNeeded = CHATPDF_MIN_DELAY_MS - timeSinceLastCall;
        console.log(`Rate limiting: waiting ${delayNeeded}ms before next ChatPDF call`);
        await new Promise(resolve => setTimeout(resolve, delayNeeded));
    }
    lastChatPDFCall = Date.now();
}

async function chatWithChatPDF(sourceId: string, messages: any[], options: { referenceSources?: boolean } = {}): Promise<{ content: string, references?: any[] }> {
    const apiKey = Deno.env.get("CHATPDF_API_KEY");
    
    let lastError: Error | null = null;
    
    for (let attempt = 0; attempt < CHATPDF_MAX_RETRIES; attempt++) {
        try {
            // Apply rate limiting
            await rateLimitedDelay();
            
            console.log(`ChatPDF request attempt ${attempt + 1}/${CHATPDF_MAX_RETRIES}`);
            
            const res = await fetch("https://api.chatpdf.com/v1/chats/message", {
                method: "POST",
                headers: { 
                    "x-api-key": apiKey,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    sourceId,
                    messages,
                    referenceSources: options.referenceSources
                })
            });

            if (!res.ok) {
                const errorText = await res.text();
                
                // Check if it's a rate limit error
                if (res.status === 429 || errorText.includes('rate limit') || errorText.includes('too many requests')) {
                    console.warn(`ChatPDF rate limit hit, attempt ${attempt + 1}/${CHATPDF_MAX_RETRIES}`);
                    lastError = new Error(`ChatPDF Rate Limit: ${errorText}`);
                    
                    // Exponential backoff for rate limit errors
                    const backoffDelay = CHATPDF_RETRY_DELAY_MS * Math.pow(2, attempt);
                    console.log(`Waiting ${backoffDelay}ms before retry...`);
                    await new Promise(resolve => setTimeout(resolve, backoffDelay));
                    continue;
                }
                
                // Other errors - throw immediately
                throw new Error(`ChatPDF Chat Failed (HTTP ${res.status}): ${errorText}`);
            }
            
            const data = await res.json();
            console.log(`ChatPDF request successful`);
            return data;
            
        } catch (error: any) {
            lastError = error;
            console.error(`ChatPDF error on attempt ${attempt + 1}:`, error.message);
            
            // Don't retry on network errors if it's the last attempt
            if (attempt < CHATPDF_MAX_RETRIES - 1) {
                const retryDelay = CHATPDF_RETRY_DELAY_MS * (attempt + 1);
                console.log(`Retrying in ${retryDelay}ms...`);
                await new Promise(resolve => setTimeout(resolve, retryDelay));
            }
        }
    }
    
    throw new Error(`ChatPDF failed after ${CHATPDF_MAX_RETRIES} attempts: ${lastError?.message || 'Unknown error'}`);
}

async function addUrlToChatPDF(url: string): Promise<string> {
    const apiKey = Deno.env.get("CHATPDF_API_KEY");
    if (!apiKey) throw new Error("ChatPDF API Key missing");

    const res = await fetch("https://api.chatpdf.com/v1/sources/add-url", {
        method: "POST",
        headers: { 
            "x-api-key": apiKey,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ url })
    });

    if (!res.ok) {
        throw new Error(`ChatPDF URL Add Failed: ${await res.text()}`);
    }
    const data = await res.json();
    return data.sourceId;
}

async function createPdfFromText(text: string): Promise<Uint8Array> {
    const pdfDoc = await PDFDocument.create();
    let page = pdfDoc.addPage();
    const { width, height } = page.getSize();
    const fontSize = 12;
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    
    const margin = 50;
    const maxWidth = width - 2 * margin;
    const lineHeight = fontSize * 1.2;
    
    const paragraphs = text.split('\n');
    
    let y = height - margin;

    for (const paragraph of paragraphs) {
        const words = paragraph.split(' ');
        let currentLine = "";

        for (const word of words) {
             const testLine = currentLine + (currentLine ? " " : "") + word;
             const textWidth = font.widthOfTextAtSize(testLine, fontSize);
             
             if (textWidth > maxWidth) {
                 if (y < margin) {
                     page = pdfDoc.addPage();
                     y = height - margin;
                 }
                 page.drawText(currentLine, { x: margin, y, size: fontSize, font, color: rgb(0,0,0) });
                 y -= lineHeight;
                 currentLine = word;
             } else {
                 currentLine = testLine;
             }
        }
        if (currentLine) {
            if (y < margin) {
                 page = pdfDoc.addPage();
                 y = height - margin;
            }
            page.drawText(currentLine, { x: margin, y, size: fontSize, font, color: rgb(0,0,0) });
            y -= lineHeight;
        }
        y -= lineHeight; 
    }
    
    return await pdfDoc.save();
}

async function convertToPdfWithCloudConvert(file: File): Promise<Blob> {
    const apiKey = Deno.env.get("CLOUDCONVERT_API_KEY");
    if (!apiKey) throw new Error("CloudConvert API Key not configured");

    const isOffice = /\.(docx?|pptx?|xlsx?|odt|odp|ods|rtf|doc)$/i.test(file.name);
    
    const jobRes = await fetch("https://api.cloudconvert.com/v2/jobs", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            "tasks": {
                "import-upload": {
                    "operation": "import/upload"
                },
                "convert-task": {
                    "operation": "convert",
                    "input": "import-upload",
                    "output_format": "pdf",
                    ...(isOffice ? { "engine": "office" } : {})
                },
                "export-url": {
                    "operation": "export/url",
                    "input": "convert-task"
                }
            }
        })
    });

    if (!jobRes.ok) {
        throw new Error(`CloudConvert Job Creation Failed: ${await jobRes.text()}`);
    }

    const jobData = await jobRes.json();
    const uploadTask = jobData.data.tasks.find((t: any) => t.name === "import-upload");
    const jobId = jobData.data.id;

    const form = uploadTask.result.form;
    const uploadFormData = new FormData();
    for (const key in form.parameters) {
        uploadFormData.append(key, form.parameters[key]);
    }
    uploadFormData.append("file", file);

    const uploadRes = await fetch(form.url, {
        method: "POST",
        body: uploadFormData
    });

    if (!uploadRes.ok) {
        throw new Error(`CloudConvert Upload Failed: ${await uploadRes.text()}`);
    }

    let status = "processing";
    let exportUrl = "";
    const maxAttempts = 120;
    let attempts = 0;

    while (status !== "finished" && status !== "error" && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        attempts++;
        
        const checkRes = await fetch(`https://api.cloudconvert.com/v2/jobs/${jobId}`, {
             headers: { "Authorization": `Bearer ${apiKey}` }
        });
        const checkData = await checkRes.json();
        status = checkData.data.status;
        
        if (status === "finished") {
             const exportTask = checkData.data.tasks.find((t: any) => t.name === "export-url");
             if (exportTask && exportTask.result && exportTask.result.files && exportTask.result.files.length > 0) {
                 exportUrl = exportTask.result.files[0].url;
             } else {
                 throw new Error("CloudConvert finished but no export URL found");
             }
        } else if (status === "error") {
             console.error("CloudConvert Job Error Details:", JSON.stringify(checkData, null, 2));
             throw new Error("CloudConvert Job Failed");
        }
    }
    
    if (!exportUrl) throw new Error("CloudConvert timed out or failed");

    const pdfRes = await fetch(exportUrl);
    if (!pdfRes.ok) throw new Error("Failed to download converted PDF");
    
    return await pdfRes.blob();
}

async function generateVideoThumbnail(videoUrl: string): Promise<string> {
    const apiKey = Deno.env.get("CLOUDCONVERT_API_KEY");
    if (!apiKey) throw new Error("CloudConvert API Key not configured");

    const jobRes = await fetch("https://api.cloudconvert.com/v2/jobs", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            "tasks": {
                "import-video": {
                    "operation": "import/url",
                    "url": videoUrl
                },
                "make-thumb": {
                    "operation": "thumbnail",
                    "input": "import-video",
                    "input_format": "mp4",
                    "output_format": "png",
                    "timestamp": 3,
                    "width": 1280,
                    "height": 720,
                    "fit": "crop"
                },
                "export-thumb": {
                    "operation": "export/url",
                    "input": "make-thumb"
                }
            }
        })
    });

    if (!jobRes.ok) {
        throw new Error(`CloudConvert Job Creation Failed: ${await jobRes.text()}`);
    }

    const jobData = await jobRes.json();
    const jobId = jobData.data.id;

    let status = "processing";
    let exportUrl = "";
    const maxAttempts = 120;
    let attempts = 0;

    while (status !== "finished" && status !== "error" && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        attempts++;
        
        const checkRes = await fetch(`https://api.cloudconvert.com/v2/jobs/${jobId}`, {
             headers: { "Authorization": `Bearer ${apiKey}` }
        });
        const checkData = await checkRes.json();
        status = checkData.data.status;
        
        if (status === "finished") {
             const exportTask = checkData.data.tasks.find((t: any) => t.name === "export-thumb");
             if (exportTask && exportTask.result && exportTask.result.files && exportTask.result.files.length > 0) {
                 exportUrl = exportTask.result.files[0].url;
             } else {
                 throw new Error("CloudConvert finished but no export URL found");
             }
        } else if (status === "error") {
             console.error("CloudConvert Job Error Details:", JSON.stringify(checkData, null, 2));
             throw new Error("CloudConvert Job Failed");
        }
    }
    
    if (!exportUrl) throw new Error("CloudConvert timed out or failed");

    return exportUrl;
}


const SMART_EXTRACTION_PROMPT = `
Goal: Implement UNIVERSAL image extraction from uploaded documents (all fields: STEM, law, business, humanities, etc.).

This feature must:
1) Extract meaningful visual elements from documents (NOT full pages).
2) Return extracted images + metadata.

Universal rule:
- DO NOT extract the full page as an image.
- Extract ONLY distinct visual learning elements within a page.

A “visual learning element” includes:
- diagrams, schematics, figures, illustrations
- charts, plots, graphs
- maps, timelines
- tables rendered as images
- waveforms (ECG-like signals, oscillograms, etc.)
- blueprints, flowcharts, geometry figures
- code blocks that are embedded as images

Do NOT extract:
- long paragraph text blocks
- headers/footers, page numbers
- margins / decorative backgrounds
- captions alone (unless include_captions=true)

Multi-visual page rule:
- If a page contains multiple visuals, extract each as a SEPARATE image with its own bounding box.

Bounding box rule:
- Crop tightly around the visual.
- Keep internal labels/arrows that are part of the graphic.
- Remove surrounding whitespace and adjacent paragraphs.

Quality filters (discard if):
- too small (min_area_px / min_width_px / min_height_px)
- blurry / unreadable
- decorative-only

Deduping:
- If the same image repeats across pages, keep one canonical copy.
`;

const RAILWAY_BASE_URL = "https://web-production-e87c.up.railway.app";

async function extractImagesUniversal(file: File, options: any = { mode: 'auto' }): Promise<{ url: string, name: string }[]> {
    // 1. Try PDFRest first if API Key is available
    const pdfRestApiKey = Deno.env.get("PDFREST_API_KEY");
    if (pdfRestApiKey) {
        console.log("Attempting extraction via PDFRest API...");
        try {
            const formData = new FormData();
            formData.append("file", file);
            formData.append("pages", "1-last");
            formData.append("output", "pdfrest_extracted_images");
            
            const pdfRestRes = await fetch("https://api.pdfrest.com/extracted-images", {
                method: "POST",
                headers: { "Api-Key": pdfRestApiKey },
                body: formData
            });

            if (pdfRestRes.ok) {
                const data = await pdfRestRes.json();
                if (data.outputUrl && typeof data.outputUrl === 'string' && data.outputUrl.trim() !== "") {
                    console.log("PDFRest extraction successful, downloading zip...");
                    const zipRes = await fetch(data.outputUrl);
                    if (zipRes.ok) {
                        const zipBlob = await zipRes.blob();
                        const zip = await JSZip.loadAsync(zipBlob);
                        
                        const images: { url: string, name: string }[] = [];
                        let idx = 1;

                        for (const filename of Object.keys(zip.files)) {
                            if (!zip.files[filename].dir && /\.(png|jpg|jpeg|gif)$/i.test(filename)) {
                                const content = await zip.files[filename].async("arraybuffer");
                                const type = filename.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
                                
                                const storageUrl = await uploadImageToStorage(content, type);
                                if (storageUrl) {
                                    images.push({
                                        url: storageUrl,
                                        name: `Extracted Image ${idx++} (${filename})`
                                    });
                                }
                            }
                        }
                        console.log(`PDFRest: Extracted ${images.length} images.`);
                        if (images.length > 0) return images;
                    }
                }
            } else {
                console.warn(`PDFRest failed: ${pdfRestRes.status} ${await pdfRestRes.text()}`);
            }
        } catch (e) {
            console.error("PDFRest Error:", e);
        }
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("options", JSON.stringify(options));
    
    // Attempt V1 discovery first
    try {
        console.log(`Attempting universal extraction via ${RAILWAY_BASE_URL}/v1/extract/images...`);
        const v1Res = await fetch(`${RAILWAY_BASE_URL}/v1/extract/images`, {
            method: "POST",
            body: formData
        });

        if (v1Res.ok) {
            const data = await v1Res.json();
            console.log(`V1 Extraction success: ${data.stats?.extracted_total || 0} images`);
            
            const images: { url: string, name: string }[] = [];
            
            // Map V1 response to internal format
            // If the V1 returns public URLs, use them. 
            // If we need to proxy them, we might need to download and re-upload.
            // Assuming for now we download and re-upload to ensure persistence in Supabase Storage.
            
            for (const img of (data.images || [])) {
                if (img.url) {
                    try {
                        const imgRes = await fetch(img.url);
                        if (imgRes.ok) {
                            const blob = await imgRes.blob();
                            const buffer = await blob.arrayBuffer();
                            const type = img.mime || blob.type || "image/png";
                            
                            const storageUrl = await uploadImageToStorage(buffer, type);
                            if (storageUrl) {
                                images.push({ 
                                    url: storageUrl, 
                                    name: `Extracted ${img.category || 'Visual'} (Page ${img.page_index + 1})`
                                });
                            }
                        }
                    } catch (err) {
                        console.error(`Failed to process V1 image ${img.image_id}:`, err);
                    }
                }
            }
            return images;
        } else {
            console.warn(`V1 Extraction failed (${v1Res.status}), falling back to legacy...`);
        }
    } catch (e) {
        console.warn("V1 Extraction error, falling back to legacy:", e);
    }

    // Legacy Fallback
    try {
        const legacyFormData = new FormData();
        legacyFormData.append("file", file);
        legacyFormData.append("prompt", SMART_EXTRACTION_PROMPT); // Legacy might still use prompt

        console.log(`Sending ${file.name} to legacy extractor...`);
        const res = await fetch(`${RAILWAY_BASE_URL}/extract_images`, {
            method: "POST",
            body: legacyFormData
        });

        if (!res.ok) {
            console.warn(`External extraction failed: ${res.status}`);
            return [];
        }

        const data = await res.json();
        const images: { url: string, name: string }[] = [];
        
        const imgList = data.images || [];
        
        for (let i = 0; i < imgList.length; i++) {
             const img = imgList[i];
             let b64 = "";
             let type = "image/png";
             
             if (typeof img === "string") {
                 b64 = img;
             } else if (typeof img === "object") {
                 b64 = img.base64 || img.data || "";
                 type = img.type || img.mime_type || "image/png";
             }
             
             if (b64) {
                 b64 = b64.replace(/^data:image\/[a-z]+;base64,/, "");
                 try {
                     const binaryStr = atob(b64);
                     const bytes = new Uint8Array(binaryStr.length);
                     for (let j = 0; j < binaryStr.length; j++) {
                         bytes[j] = binaryStr.charCodeAt(j);
                     }
                     
                     const url = await uploadImageToStorage(bytes.buffer, type);
                     if (url) {
                         images.push({ url, name: `Extracted Image ${i+1}` });
                     }
                 } catch (decodeErr) {
                     console.warn("Failed to decode image base64", decodeErr);
                 }
             }
        }
        
        console.log(`Extracted ${images.length} images from ${file.name}`);
        return images;

    } catch (e) {
        console.error("External image extraction error:", e);
        return [];
    }
}

async function extractContentFromFile(file: File): Promise<{ text: string, images: { url: string, name: string }[] }> {
    const fileName = file.name.toLowerCase();
    const arrayBuffer = await file.arrayBuffer();
    
    const imagesPromise = extractImagesUniversal(file);

    let text = "";
    try {
        if (fileName.endsWith(".pdf")) {
            text = "PDF Content Managed via ChatPDF API";
        } else if (fileName.endsWith(".docx")) {
            const buffer = Buffer.from(arrayBuffer);
            const result = await mammoth.extractRawText({ buffer: buffer });
            text = result.value;
        } else if (fileName.endsWith(".doc")) {
            throw new Error("Legacy .doc format not supported. Please convert to .docx or .pdf");
        } else {
            text = new TextDecoder().decode(arrayBuffer);
        }
    } catch (e) {
        console.error(`Text extraction failed for ${fileName}:`, e);
        text = "Text extraction failed.";
    }

    const images = await imagesPromise;
    
    return { text, images };
}

app.post("/make-server-772bad1f/chatpdf/process-book", async (c) => {
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAiKey) {
        return c.json({ error: "OpenAI API Key not configured" }, 500);
    }

    try {
        const body = await c.req.parseBody();
        const file = body['file'];

        if (!file || !(file instanceof File)) {
            return c.json({ error: "No file provided" }, 400);
        }

        const { text: textContent, images } = await extractContentFromFile(file);
        
        const analysisText = textContent.slice(0, 100000); 

        const prompt = `
            Analyze this document content and extract the Table of Contents or a logical list of chapters/sections.
            For each chapter, provide:
            1. A concise "name" (title).
            2. "startPage" (integer, approximate based on text flow, assume 1 page = 3000 chars if unsure).
            3. "endPage" (integer).
            
            Return ONLY a valid JSON object with this structure:
            {
                "chapters": [
                    { "name": "Chapter 1 Title", "startPage": 1, "endPage": 10 },
                    ...
                ]
            }
            Do not include any other text or markdown formatting.
            
            Document Content (truncated):
            ${analysisText}
        `;

        const chatRes = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${openAiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [
                    { role: "user", content: prompt }
                ],
                response_format: { type: "json_object" }
            }),
        });

        if (!chatRes.ok) {
             const err = await chatRes.text();
             throw new Error(`GPT Analysis Failed: ${err}`);
        }

        const chatData = await chatRes.json();
        const content = chatData.choices[0].message.content;
        
        const result = JSON.parse(content.trim());
        const sourceId = `doc_${crypto.randomUUID()}`;

        // Upload book to S3 for persistent storage
        let s3Key = "";
        let s3Url = "";
        try {
            const s3Result = await uploadFileToS3(file, 'books');
            s3Key = s3Result.s3Key;
            s3Url = s3Result.url;
        } catch (s3Err) {
            console.warn("S3 upload failed for book, continuing without S3 storage:", s3Err);
        }

        try {
            await kv.set(`source_text_${sourceId}`, { 
                text: textContent, 
                name: file.name,
                s3Key,
                s3Url,
                uploadedAt: new Date().toISOString()
            });
        } catch (storageErr) {
            console.warn("Failed to cache source text in KV:", storageErr);
        }

        return c.json({ sourceId, chapters: result.chapters, images, s3Key, s3Url });

    } catch (error) {
        console.error("Process Book Error:", error);
        return c.json({ error: String(error) }, 500);
    }
});

app.post("/make-server-772bad1f/storage/upload", async (c) => {
    try {
        const body = await c.req.parseBody();
        const file = body['file'];
        const prefix = body['prefix'] || 'general';

        if (!file || !(file instanceof File)) {
            return c.json({ error: "No file provided" }, 400);
        }

        const { s3Key, url } = await uploadFileToS3(file, prefix as string);

        return c.json({ 
            path: s3Key,
            s3Key,
            url,
            success: true
        });

    } catch (error) {
        console.error("Storage Upload Error (S3):", error);
        return c.json({ error: String(error) }, 500);
    }
});

app.post("/make-server-772bad1f/smart-extract", async (c) => {
    try {
        const body = await c.req.parseBody();
        const file = body['file'];
        
        if (!file || !(file instanceof File)) {
            return c.json({ error: "No file provided" }, 400);
        }

        const images = await extractImagesUniversal(file);
        
        return c.json({ images });

    } catch (error) {
        console.error("Smart Extract Error:", error);
        return c.json({ error: String(error) }, 500);
    }
});

app.post("/make-server-772bad1f/chatpdf/process-course", async (c) => {
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    
    try {
        const body = await c.req.parseBody({ all: true });
        
        const filesInput = body['files'];
        const urlsInput = body['urls'];

        const filesArray = Array.isArray(filesInput) ? filesInput : (filesInput ? [filesInput] : []);
        const urlsArray = Array.isArray(urlsInput) ? urlsInput : (urlsInput ? [urlsInput] : []);

        const validFiles = filesArray.filter((f: any) => f && typeof f === 'object' && typeof f.name === 'string');
        const validUrls = urlsArray.filter((u: any) => typeof u === 'string' && u.trim().length > 0);

        if (validFiles.length === 0 && validUrls.length === 0) {
             return c.json({ error: "No files or URLs provided" }, 400);
        }

        const sourceIds: string[] = [];
        const errors: string[] = [];
        const allExtractedImages: { url: string, name: string }[] = [];
        const allChapters: any[] = [];
        
        const chatPdfSources: { sourceId: string, name: string }[] = [];

        for (const file of validFiles) {
            try {
                // Step 1: Upload original file to S3 (Hybrid Architecture - Step 1)
                console.log(`Uploading ${file.name} to S3...`);
                const { s3Key, url: s3Url } = await uploadFileToS3(file, 'course-files');
                
                // Step 2: Extract images from file
                try {
                    const images = await extractImagesUniversal(file);
                    allExtractedImages.push(...images);
                } catch (imgErr) {
                    console.error(`Image extraction failed for ${file.name}:`, imgErr);
                }

                // Step 3: Process with ChatPDF (still needed for Q&A functionality)
                let sourceId = "";
                if (file.name.toLowerCase().endsWith(".pdf")) {
                    sourceId = await uploadToChatPDF(file);
                } else {
                    console.log(`Converting ${file.name} to PDF via CloudConvert...`);
                    const pdfBlob = await convertToPdfWithCloudConvert(file);
                    const newName = file.name.replace(/\.[^/.]+$/, "") + ".pdf";
                    const pdfFile = new File([pdfBlob], newName, { type: "application/pdf" });
                    
                    sourceId = await uploadToChatPDF(pdfFile);
                }
                
                // Store mapping between ChatPDF sourceId and S3 location
                await kv.set(`chatpdf_s3_map:${sourceId}`, {
                    s3Key,
                    s3Url,
                    originalName: file.name,
                    createdAt: new Date().toISOString()
                });
                
                sourceIds.push(sourceId);
                chatPdfSources.push({ sourceId, name: file.name, s3Key, s3Url });
                
            } catch (e) {
                console.error(`File processing failed for ${file.name}:`, e);
                errors.push(`Failed to process ${file.name}: ${e.message}`);
            }
        }

        for (const url of validUrls) {
            try {
                let sourceId = "";
                let s3Key = "";
                let s3Url = "";
                
                if (url.toLowerCase().includes('youtube.com') || url.toLowerCase().includes('youtu.be')) {
                    const transcriptItems = await YoutubeTranscript.fetchTranscript(url);
                    if (!transcriptItems || transcriptItems.length === 0) throw new Error("No transcript found");
                    const text = transcriptItems.map((t: any) => t.text).join(' ');
                    
                    const pdfBytes = await createPdfFromText(text);
                    const pdfFile = new File([pdfBytes], "youtube_transcript.pdf", { type: "application/pdf" });
                    
                    // Upload transcript PDF to S3
                    const s3Result = await uploadFileToS3(pdfFile, 'transcripts');
                    s3Key = s3Result.s3Key;
                    s3Url = s3Result.url;
                    
                    sourceId = await uploadToChatPDF(pdfFile);
                    try { await kv.set(`source_text_${sourceId}`, { text, name: url, s3Key, s3Url }); } catch (err) { console.warn("KV Cache Failed", err); }
                } else {
                    sourceId = await addUrlToChatPDF(url);
                }
                
                if (s3Key) {
                    await kv.set(`chatpdf_s3_map:${sourceId}`, {
                        s3Key,
                        s3Url,
                        originalName: url,
                        createdAt: new Date().toISOString()
                    });
                }
                
                sourceIds.push(sourceId);
                chatPdfSources.push({ sourceId, name: url, s3Key, s3Url });
                
            } catch (e) {
                console.error(`URL processing failed for ${url}:`, e);
                errors.push(`Failed to process URL ${url}: ${e.message}`);
            }
        }

        if (chatPdfSources.length === 0) {
            return c.json({ error: `Failed to process any sources. Errors: ${errors.join("; ")}` }, 500);
        }

        if (chatPdfSources.length === 1) {
            // SINGLE SOURCE STRATEGY: ChatPDF-Powered Intelligent Chapter Discovery
            const source = chatPdfSources[0];
            
            // STEP 1: Discover document structure using ChatPDF (optimized for large documents)
            console.log(`Analyzing document structure for ${source.name}...`);
            const structurePrompt = `
                Analyze this document comprehensively and identify its hierarchical knowledge structure.
                
                TASK 1: Find the Table of Contents
                - Look for explicit chapter headings, section titles, or numbered divisions
                - Identify the document's natural organizational hierarchy
                - Note page numbers if they appear in the TOC
                
                TASK 2: Map the Knowledge Hierarchy
                - Identify major themes and how they're subdivided
                - Look for visual cues: font sizes, numbering (I, II, III or 1, 2, 3 or 1.1, 1.2)
                - Recognize academic/book structures (Preface, Introduction, Chapters, Appendix)
                
                TASK 3: Extract Chapter Metadata
                For each identified chapter or major section:
                - Exact title as it appears in the document
                - Hierarchical level (e.g., Chapter > Section > Subsection)
                - Starting page number (if available)
                - Brief description of the chapter's scope
                
                Return ONLY valid JSON with this structure:
                {
                    "tableOfContents": [
                        {
                            "title": "Exact chapter title from document",
                            "level": 1,
                            "startPage": 12,
                            "endPage": 45,
                            "description": "Brief scope description"
                        }
                    ],
                    "documentType": "textbook | paper | lecture_notes | manual | guide",
                    "totalChapters": 8
                }
                
                Do not include any markdown formatting. Just the raw JSON string.
            `;
            
            let documentStructure: any = null;
            try {
                // Use ChatPDF for structure discovery (designed for large documents)
                const { content: structureResult } = await chatWithChatPDF(source.sourceId, [{ role: "user", content: structurePrompt }]);
                
                let jsonStr = structureResult.trim();
                if (jsonStr.includes("```json")) {
                    jsonStr = jsonStr.split("```json")[1].split("```")[0].trim();
                } else if (jsonStr.includes("```")) {
                    jsonStr = jsonStr.split("```")[1].split("```")[0].trim();
                }
                
                try {
                    documentStructure = JSON.parse(jsonStr);
                    console.log(`Discovered ${documentStructure.totalChapters || documentStructure.tableOfContents?.length || 0} chapters via ChatPDF`);
                } catch (parseErr) {
                    console.warn(`ChatPDF structure response not valid JSON, using GPT-4o-mini to clean...`);
                    if (openAiKey) {
                        try {
                        const cleanupRes = await fetch("https://api.openai.com/v1/chat/completions", {
                            method: "POST",
                            headers: {
                                "Authorization": `Bearer ${openAiKey}`,
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({
                                model: "gpt-4o-mini",
                                messages: [
                                    { role: "system", content: "Convert the input into VALID JSON only. Do not add extra text." },
                                    { role: "user", content: `Return JSON with keys: tableOfContents[{title, level, startPage, endPage, description}], documentType, totalChapters\n\nRAW:\n${structureResult}` }
                                ],
                                response_format: { type: "json_object" }
                            })
                        });
                        
                        if (cleanupRes.ok) {
                            const cleanupData = await cleanupRes.json();
                            documentStructure = JSON.parse(cleanupData.choices[0].message.content);
                            console.log(`Structure cleaned via GPT-4o-mini: ${documentStructure?.totalChapters || documentStructure?.tableOfContents?.length || 0} chapters`);
                        } else {
                            console.error(`GPT-4o-mini cleanup request failed: ${cleanupRes.status}`);
                        }
                        } catch (cleanupErr) {
                            console.error(`GPT-4o-mini cleanup failed:`, cleanupErr);
                        }
                    }
                }
            } catch (structErr) {
                console.error(`Failed to extract document structure:`, structErr);
            }
            
            // STEP 2: Generate comprehensive content for each discovered chapter
            const task = "Extract comprehensive educational content for each identified chapter.";
            const chaptersToExtract = (documentStructure?.tableOfContents || []).slice(0, 4); // MEMORY OPTIMIZATION: Reduced to 4 chapters max to prevent worker memory limit
            
            if (chaptersToExtract.length > 0) {
                console.log(`Extracting detailed content for ${chaptersToExtract.length} chapters...`);
                
                // MEMORY OPTIMIZATION: Process chapters sequentially to avoid worker limit
                const extractedChapters: any[] = [];
                for (let idx = 0; idx < chaptersToExtract.length; idx++) {
                    const chapMeta = chaptersToExtract[idx];
                    console.log(`Extracting chapter ${idx + 1}/${chaptersToExtract.length}: ${chapMeta.title}`);
                    
                    const chapter = await (async () => {
                    try {
                        const contentPrompt = `
                            Extract ALL comprehensive educational content for the chapter titled "${chapMeta.title}".
                            ${chapMeta.startPage ? `This chapter starts around page ${chapMeta.startPage}.` : ''}
                            ${chapMeta.description ? `Chapter scope: ${chapMeta.description}` : ''}
                            
                            EXTRACTION REQUIREMENTS:
                            1. Include COMPLETE content - do not summarize or abbreviate
                            2. Preserve all definitions, formulas, equations, and technical terms
                            3. Extract examples, case studies, and illustrations mentioned
                            4. Maintain the hierarchical structure (subsections, sub-subsections)
                            5. Include any diagrams, figures, or tables described in the text
                            6. Preserve code blocks, algorithms, or step-by-step procedures
                            7. Extract key concepts with their full explanations
                            
                            Format the content in clean Markdown with proper headings.
                            
                            Return ONLY valid JSON:
                            {
                                "title": "${chapMeta.title}",
                                "content": "# ${chapMeta.title}\\n\\n[Complete markdown content here]"
                            }
                        `;
                        
                        // Use ChatPDF for chapter extraction (designed for large documents)
                        const { content: rawResult } = await chatWithChatPDF(source.sourceId, [{ role: "user", content: contentPrompt }]);
                        
                        let jsonStr = rawResult.trim();
                        if (jsonStr.includes("```json")) {
                            jsonStr = jsonStr.split("```json")[1].split("```")[0].trim();
                        } else if (jsonStr.includes("```")) {
                            jsonStr = jsonStr.split("```")[1].split("```")[0].trim();
                        }
                        
                        let extracted: any;
                        try {
                            extracted = JSON.parse(jsonStr);
                        } catch (parseErr) {
                            console.warn(`ChatPDF returned invalid JSON for chapter "${chapMeta.title}", attempting GPT-5-Nano cleanup...`);
                            
                            // Fallback: Use GPT-5-Nano to clean up the malformed JSON
                            if (openAiKey) {
                                try {
                                    const cleanupRes = await fetch("https://api.openai.com/v1/chat/completions", {
                                        method: "POST",
                                        headers: {
                                            "Authorization": `Bearer ${openAiKey}`,
                                            "Content-Type": "application/json"
                                        },
                                        body: JSON.stringify({
                                            model: "gpt-4o-mini",
                                            messages: [
                                                { role: "system", content: "You are a JSON sanitizer. Convert the input into VALID JSON only. Escape all special characters properly. Do not add extra text." },
                                                { role: "user", content: `Convert this to valid JSON with keys: title (string), content (string - properly escape quotes and special chars).\n\nRAW:\n${rawResult.slice(0, 15000)}` }
                                            ],
                                            response_format: { type: "json_object" }
                                        })
                                    });
                                    
                                    if (cleanupRes.ok) {
                                        const cleanupData = await cleanupRes.json();
                                        extracted = JSON.parse(cleanupData.choices[0].message.content);
                                    } else {
                                        throw new Error("GPT cleanup failed");
                                    }
                                } catch (cleanupErr) {
                                    console.error(`GPT-5-Nano cleanup failed for chapter "${chapMeta.title}":`, cleanupErr);
                                    // Last resort: return chapter with raw content
                                    return {
                                        id: `chap_${crypto.randomUUID()}`,
                                        title: chapMeta.title,
                                        content: `# ${chapMeta.title}\n\n${rawResult.slice(0, 10000)}`,
                                        documentId: source.sourceId,
                                        startPage: chapMeta.startPage,
                                        endPage: chapMeta.endPage,
                                        level: chapMeta.level
                                    };
                                }
                            } else {
                                throw parseErr;
                            }
                        }
                        
                        return {
                            id: `chap_${crypto.randomUUID()}`,
                            title: extracted.title || chapMeta.title,
                            content: extracted.content || `# ${chapMeta.title}\n\n${rawResult.slice(0, 10000)}`,
                            documentId: source.sourceId,
                            startPage: chapMeta.startPage,
                            endPage: chapMeta.endPage,
                            level: chapMeta.level
                        };
                    } catch (err) {
                        console.error(`Failed to extract chapter ${chapMeta.title}:`, err);
                        // Return a basic chapter structure instead of null
                        return {
                            id: `chap_${crypto.randomUUID()}`,
                            title: chapMeta.title,
                            content: `# ${chapMeta.title}\n\n${chapMeta.description || 'Content extraction failed. Please try again.'}`,
                            documentId: source.sourceId,
                            startPage: chapMeta.startPage,
                            endPage: chapMeta.endPage,
                            level: chapMeta.level
                        };
                    }
                    })();
                    
                    if (chapter !== null) {
                        extractedChapters.push(chapter);
                    }
                    
                    // Small delay to prevent overwhelming the worker
                    if (idx < chaptersToExtract.length - 1) {
                        await new Promise(resolve => setTimeout(resolve, 100));
                    }
                }
                
                allChapters.push(...extractedChapters);
                
            } else {
                // FALLBACK: Use original single-prompt approach if structure discovery failed
                console.log(`Structure discovery failed, falling back to single-prompt extraction...`);
                const prompt = `
                    Task: ${task}
                    
                    Identify the document's structure (Table of Contents).
                    If the document has explicit chapters/sections (e.g., I, II, III or 1, 2, 3), use those.
                    If not, identify the main logical sections.
                    
                    For each chapter, generate content that is AS COMPLETE AS POSSIBLE. 
                    Do NOT just summarize; extract ALL details, key concepts, definitions, examples, formulas, and code blocks found in the text.
                    
                    Return ONLY valid JSON with this structure:
                    {
                        "chapters": [
                            { 
                                "title": "Chapter Title (e.g., 'I. Introduction' or '1. Anatomy')", 
                                "content": "Comprehensive educational content for this chapter in Markdown format. Include ALL definitions, key points, examples, and details from the source text." 
                            }
                        ]
                    }
                    Do not include any markdown formatting or code blocks. Just the raw JSON string.
                `;

            try {
                const { content: rawResult } = await chatWithChatPDF(source.sourceId, [{ role: "user", content: prompt }]);
                
                let jsonStr = rawResult.trim();
                if (jsonStr.includes("```json")) {
                    jsonStr = jsonStr.split("```json")[1].split("```")[0].trim();
                } else if (jsonStr.includes("```")) {
                    jsonStr = jsonStr.split("```")[1].split("```")[0].trim();
                }

                let extraction: any;
                try {
                    extraction = JSON.parse(jsonStr);
                } catch (parseErr) {
                    console.warn(`ChatPDF returned invalid JSON for ${source.name}, attempting GPT-5-Nano cleanup...`);
                    if (openAiKey) {
                        try {
                        const cleanupRes = await fetch("https://api.openai.com/v1/chat/completions", {
                            method: "POST",
                            headers: {
                                "Authorization": `Bearer ${openAiKey}`,
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({
                                model: "gpt-4o-mini",
                                messages: [
                                    { role: "system", content: "Convert the input into VALID JSON only. Do not add extra text." },
                                    { role: "user", content: `Return JSON with keys: chapters[{title, content}]\n\nRAW:\n${rawResult}` }
                                ],
                                response_format: { type: "json_object" }
                            })
                        });
                        
                        if (cleanupRes.ok) {
                            const cleanupData = await cleanupRes.json();
                            extraction = JSON.parse(cleanupData.choices[0].message.content);
                        } else {
                            console.error(`GPT cleanup failed with status: ${cleanupRes.status}`);
                            throw parseErr;
                        }
                        } catch (cleanupErr) {
                            console.error(`GPT-5-Nano cleanup error:`, cleanupErr);
                            throw parseErr;
                        }
                    } else {
                        throw parseErr;
                    }
                }

                if (extraction && extraction.chapters && Array.isArray(extraction.chapters)) {
                    const sourceChapters = extraction.chapters.map((c: any) => ({
                        id: `chap_${crypto.randomUUID()}`,
                        title: c.title,
                        content: c.content,
                        documentId: source.sourceId
                    }));
                    allChapters.push(...sourceChapters);
                } else {
                     if (extraction.key_concepts) {
                        allChapters.push({
                            id: `chap_${crypto.randomUUID()}`,
                            title: `${source.name}: Key Concepts`,
                            content: `## Concepts\n${JSON.stringify(extraction.key_concepts)}`,
                            documentId: source.sourceId
                        });
                     }
                }

            } catch (e) {
                console.error(`Fallback extraction failed for ${source.name}:`, e);
                errors.push(`Fallback extraction failed for ${source.name}: ${e.message}`);
            }
            }

        } else {
            // MULTI-SOURCE FUSION STRATEGY
            console.log(`Fusing ${chatPdfSources.length} documents...`);

            try {
                // 1. Extract detailed structure from all sources using ChatPDF analysis
                const outlines = await Promise.all(chatPdfSources.map(async (source) => {
                    try {
                        const structurePrompt = `
                            Analyze this document comprehensively and identify its hierarchical knowledge structure.
                            
                            TASK: Extract the document's knowledge hierarchy
                            - Find chapter headings, section titles, and major divisions
                            - Identify the table of contents if present
                            - Map the hierarchical organization
                            - Note any numbering schemes (I, II, III or 1, 2, 3)
                            
                            Return ONLY valid JSON:
                            {
                                "documentTitle": "Main document title",
                                "documentType": "textbook | paper | lecture_notes | manual",
                                "chapters": [
                                    {
                                        "title": "Exact chapter title",
                                        "level": 1,
                                        "description": "Brief scope"
                                    }
                                ]
                            }
                        `;
                        const { content } = await chatWithChatPDF(source.sourceId, [{ role: "user", content: structurePrompt }]);
                        
                        // Enhanced cleanup
                        let jsonStr = content.replace(/```json|```/g, "").trim();
                        // Remove potential markdown artifacts
                        jsonStr = jsonStr.replace(/^```[\s\S]*?\n/, '').replace(/\n```$/, '');
                        
                        const data = JSON.parse(jsonStr);
                        return { 
                            sourceId: source.sourceId, 
                            name: source.name, 
                            documentTitle: data.documentTitle || source.name,
                            documentType: data.documentType || "document",
                            outline: data.chapters?.map((c: any) => c.title) || [],
                            chaptersDetail: data.chapters || []
                        };
                    } catch (e) {
                        console.warn(`Failed to get detailed structure for ${source.name}`, e);
                        return { sourceId: source.sourceId, name: source.name, outline: ["Content"], chaptersDetail: [] };
                    }
                }));

                // 2. Create Unified Master Plan via GPT-5-Nano
                if (openAiKey) {
                    const planPrompt = `
                        You are an expert curriculum designer. I have these documents with the following structures:
                        ${JSON.stringify(outlines)}

                        Task: Create a single, coherent Course Syllabus that fuses the knowledge from ALL these documents.
                        The chapters should follow a logical educational progression (e.g. Intro -> Concepts -> Advanced).
                        
                        For each chapter, assign the ONE 'sourceId' that contains the most relevant detailed information for that chapter.
                        
                        Return ONLY valid JSON:
                        {
                            "chapters": [
                                { 
                                    "title": "Chapter Title", 
                                    "description": "Brief instruction on what to cover", 
                                    "sourceId": "id_from_provided_list" 
                                }
                            ]
                        }
                    `;

                    const planRes = await fetch("https://api.openai.com/v1/chat/completions", {
                        method: "POST",
                        headers: {
                            "Authorization": `Bearer ${openAiKey}`,
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            model: "gpt-4o-mini",
                            messages: [
                                { role: "system", content: "You are a curriculum expert. Output valid JSON." },
                                { role: "user", content: planPrompt }
                            ],
                            response_format: { type: "json_object" }
                        })
                    });
                    
                    if (!planRes.ok) throw new Error("Failed to generate course plan");
                    const planData = await planRes.json();
                    const masterPlan = JSON.parse(planData.choices[0].message.content);

                    // 3. Generate Content for each chapter
                    // MEMORY OPTIMIZATION: Process chapters sequentially
                    const generatedChapters: any[] = [];
                    for (let i = 0; i < masterPlan.chapters.length; i++) {
                        const chap = masterPlan.chapters[i];
                        const chapter = await (async () => {
                        try {
                            const contentPrompt = `
                                Write detailed educational content for the chapter: "${chap.title}".
                                Focus on this scope: ${chap.description}.
                                
                                Extract comprehensive details, definitions, examples, and key concepts from the document.
                                Structure with Markdown.
                                
                                Return ONLY valid JSON:
                                {
                                    "content": "# ${chap.title}\\n\\n..."
                                }
                            `;
                            
                            const targetSourceId = chap.sourceId || outlines[0].sourceId;
                            const { content: rawContent } = await chatWithChatPDF(targetSourceId, [{ role: "user", content: contentPrompt }]);
                            
                            // Parse
                            const jsonStr = rawContent.replace(/```json|```/g, "").trim();
                            const contentData = JSON.parse(jsonStr);
                            
                            return {
                                id: `chap_${crypto.randomUUID()}`,
                                title: chap.title,
                                content: contentData.content || rawContent,
                                documentId: targetSourceId
                            };

                        } catch (e) {
                            console.error(`Failed to generate content for chapter ${chap.title}`, e);
                            return null;
                        }
                        })();
                        
                        if (chapter !== null) {
                            generatedChapters.push(chapter);
                        }
                    }
                    
                    allChapters.push(...generatedChapters);

                } else {
                    throw new Error("OpenAI Key required for multi-document fusion");
                }

            } catch (e) {
                console.error("Multi-source fusion failed:", e);
                errors.push(`Fusion failed: ${e.message}`);
                // Fallback?
            }
        }

        // MEMORY OPTIMIZATION: Skip practice item generation during upload to prevent worker memory overflow
        // Practice items will be generated on-demand when user accesses each chapter
        console.log(`Skipping practice item generation during upload (will generate on-demand to prevent memory overflow)`);
        const practiceResults: any[] = [];
        const chaptersToProcess = allChapters;
        
        /* DISABLED TO PREVENT MEMORY OVERFLOW - Practice items now generated on-demand
        for (let i = 0; i < chaptersToProcess.length; i++) {
            const chapter = chaptersToProcess[i];
            console.log(`Processing chapter ${i + 1}/${chaptersToProcess.length}: ${chapter.title}`);
            
            const result = await (async () => {
            try {
                const chapterKey = `temp_${chapter.id}`; // Will be updated with real courseId by frontend
                const qty = 5; // MEMORY FIX: Reduced from 10 to 5 items per chapter to prevent memory overflow
                
                // MEMORY OPTIMIZATION: Skip expensive ChatPDF context retrieval
                // Use only chapter content to prevent worker memory overflow
                const chapterContext = chapter.content || chapter.title;
                
                // MEMORY OPTIMIZATION: Use minimal context to prevent worker memory limit
                const finalContext = `
                    ### CHAPTER CONTENT:
                    ${chapterContext.slice(0, 4000)}
                `;
                
                const prompt = `
                    Generate ${qty} diverse educational practice items based on the provided content.
                    
                    Objectives:
                    1. Generate highly pertinent questions covering all key concepts
                    2. Use a MIX of types: multiple_choice, flashcard, short_answer, fill_blank, mindmap
                    3. Focus on comprehensive coverage of the chapter material
                    4. Ensure questions are exam-quality and test deep understanding
                    
                    Content:
                    ${finalContext}

                    Output JSON format:
                    {
                        "items": [
                            {
                                "type": "multiple_choice | flashcard | short_answer | fill_blank | mindmap",
                                "question": "Question text",
                                "answer": "Correct answer",
                                "options": ["Option A", "Option B", "Option C", "Option D"],
                                "explanation": "Brief explanation"
                            }
                        ]
                    }
                `;
                
                if (openAiKey) {
                    const res = await fetch("https://api.openai.com/v1/chat/completions", {
                        method: "POST",
                        headers: {
                            "Authorization": `Bearer ${openAiKey}`,
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            model: "gpt-4o-mini",
                            messages: [
                                { role: "system", content: "You are an expert educational AI. Generate precise, exam-quality practice items in strict JSON." },
                                { role: "user", content: prompt }
                            ],
                            response_format: { type: "json_object" }
                        })
                    });
                    
                    if (res.ok) {
                        const data = await res.json();
                        const content = JSON.parse(data.choices[0].message.content);
                        
                        // Store items with temporary chapter ID (will be remapped by frontend)
                        const practiceData = {
                            chapterId: chapter.id,
                            chapterTitle: chapter.title,
                            items: content.items || [],
                            generatedAt: new Date().toISOString()
                        };
                        
                        // Store in KV with temporary key
                        await kv.set(`practice_temp_${chapter.id}`, practiceData);
                        
                        console.log(`Generated ${content.items?.length || 0} items for chapter: ${chapter.title}`);
                        return { chapterId: chapter.id, itemCount: content.items?.length || 0, success: true };
                    } else {
                        console.error(`Practice generation failed for ${chapter.title}: ${await res.text()}`);
                        return { chapterId: chapter.id, success: false };
                    }
                } else {
                    console.warn("OpenAI key not available, skipping practice generation");
                    return { chapterId: chapter.id, success: false, reason: "no_key" };
                }
                
            } catch (err) {
                console.error(`Failed to generate practice items for chapter ${chapter.title}:`, err);
                return { chapterId: chapter.id, success: false, error: String(err) };
            }
            })();
            
            practiceResults.push(result);
            
            // Small delay to prevent overwhelming the worker
            if (i < allChapters.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }
        */
        
        const successfulGenerations = 0; // practiceResults.filter(r => r.success).length;
        console.log(`Practice items will be generated on-demand (skipped during upload for memory optimization)`);
        
        // Log ChatPDF API usage summary
        console.log(`\n=== CHATPDF API USAGE SUMMARY ===`);
        console.log(`Chapters extracted: ${allChapters.length}`);
        console.log(`Practice items: Skipped during upload (generated on-demand)`);
        console.log(`Estimated ChatPDF calls: ${1 + chaptersToProcess.length} (structure + chapters)`);
        console.log(`Rate limiting: 1 second between calls`);
        console.log(`Memory optimization: Practice generation deferred`);
        console.log(`=================================\n`);

        // MEMORY OPTIMIZATION: Return only the processed chapters to prevent worker memory overflow
        return c.json({ 
            sourceIds, 
            chapters: chaptersToProcess, 
            images: allExtractedImages, 
            errors,
            practiceItemsGenerated: successfulGenerations 
        });

    } catch (error) {
        console.error("Course Processing Error:", error);
        return c.json({ error: String(error) }, 500);
    }
});

app.post("/make-server-772bad1f/opennote/create-video", async (c) => {
    const openNoteApiKey = Deno.env.get("OPENNOTE_API_KEY");
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    
    if (!openNoteApiKey) {
        console.error("[Opennote] API key not configured");
        return c.json({ success: false, error: "Opennote API key not configured. Please add your API key." }, 500);
    }

    try {
        const { topic: initialTopic, subject, sourceId, chapters, language, logo_url } = await c.req.json();
        
        const safeTopic = initialTopic || "Course Overview";
        
        const cacheKey = `video_gen_v2_${sourceId || 'global'}_${safeTopic.replace(/[^a-zA-Z0-9]/g, '')}_${language || 'en'}`;
        
        try {
            const cached = await kv.get(cacheKey);
            if (cached && cached.video_id) {
                 console.log(`Checking cached video status for: ${cached.video_id}`);
                 const client = new OpennoteClient(openNoteApiKey);
                 const status = await client.video.status(cached.video_id);
                 
                 if (status.status !== 'failed') {
                     console.log("Returning cached video:", cached.video_id);
                     // Retrieve cached thumbnail if available
                     const cachedThumb = await kv.get(`thumb_${cached.video_id}`);
                     return c.json({ 
                         success: true, 
                         video_id: cached.video_id, 
                         refined_topic: cached.topic, 
                         thumbnail_url: cachedThumb?.url,
                         cached: true 
                     });
                 } else {
                     console.log("Cached video failed, regenerating...");
                 }
            }
        } catch (e) {
            console.error("Cache check failed:", e);
        }
        
        let refinedTopic = safeTopic;
        
        // --- IMAGE SEARCH (Replaces Unsplash API due to key availability) ---
        let thumbnailUrl = "";
        try {
            const googleKey = Deno.env.get("GOOGLE_SEARCH_API_KEY");
            const googleCx = Deno.env.get("GOOGLE_SEARCH_ENGINE_ID");
            
            if (googleKey && googleCx) {
                console.log(`Searching for thumbnail for topic: ${refinedTopic}`);
                const searchRes = await fetch(`https://www.googleapis.com/customsearch/v1?q=${encodeURIComponent(refinedTopic + " abstract wallpaper minimal")}&cx=${googleCx}&key=${googleKey}&searchType=image&num=1&imgSize=large`);
                if (searchRes.ok) {
                    const searchData = await searchRes.json();
                    if (searchData.items && searchData.items.length > 0) {
                        thumbnailUrl = searchData.items[0].link;
                        console.log("Found thumbnail:", thumbnailUrl);
                    }
                }
            }
        } catch (imgErr) {
            console.warn("Image search failed:", imgErr);
        }
        // --------------------------------------------------------------------

        if (sourceId && openAiKey) {
            try {
                const sourceData = await kv.get(`source_text_${sourceId}`);
                const sourceText = sourceData ? sourceData.text : "";
                
                if (sourceText) {
                    console.log(`Refining topic for source ${sourceId}...`);
                    const topicRes = await fetch("https://api.openai.com/v1/chat/completions", {
                        method: "POST",
                        headers: {
                            "Authorization": `Bearer ${openAiKey}`,
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            model: "gpt-4o-mini",
                            messages: [
                                { 
                                    role: "user", 
                                    content: `Identify the main educational topic of this document in 2-5 words. Return ONLY the topic name (e.g., 'Cardiology', 'Linear Algebra'). Do not add any introductory text. \n\nDocument Text (first 5000 chars): ${sourceText.slice(0, 5000)}` 
                                }
                            ]
                        }),
                    });

                    if (topicRes.ok) {
                        const topicData = await topicRes.json();
                        const suggestedTopic = topicData.choices[0].message.content.trim().replace(/^["']|["']$/g, '');
                        if (suggestedTopic && suggestedTopic.length < 50) {
                            console.log(`GPT refined topic: "${refinedTopic}" -> "${suggestedTopic}"`);
                            refinedTopic = suggestedTopic;
                        }
                    }
                }
            } catch (err) {
                console.warn("Topic refinement failed, using original topic:", err);
            }
        }

        const client = new OpennoteClient(openNoteApiKey);

        const sanitizeText = (text: string) => (text || "").replace(/[\u0000-\u001F\u007F-\u009F]/g, "").trim();

        const cleanTopic = sanitizeText(refinedTopic);
        const cleanSubject = sanitizeText(subject || "");
        const searchTerm = cleanTopic.split(':')[0].trim().slice(0, 50);

        console.log(`Creating video for topic: ${cleanTopic}, subject: ${cleanSubject}`);

        let contentPrompt = `Make a video about ${cleanTopic} (${cleanSubject}).`;
        
        if (language) {
            contentPrompt += ` The video must be narrated in ${sanitizeText(language)}.`;
        }

        if (chapters && Array.isArray(chapters) && chapters.length > 0) {
            const chapterText = chapters.map((c: any) => {
                const t = sanitizeText(c.title);
                const cnt = sanitizeText(c.content).slice(0, 300);
                return `${t}: ${cnt}...`;
            }).join('\n');
            contentPrompt += `\n\nBase the video content on these key points from the source material:\n${chapterText.slice(0, 2000)}`;
        }

        // Follow official SDK pattern from GitHub documentation
        // Note: Messages can be just user role, system is optional
        const messages: VideoAPIRequestMessage[] = [
            {
                role: 'user',
                content: contentPrompt
            }
        ];

        let response;
        try {
            console.log(`[Video Generation] Starting Opennote API call...`);
            console.log(`[Video Generation] Title: "${cleanTopic}"`);
            console.log(`[Video Generation] Search: "${searchTerm}"`);
            
            response = await client.video.create({
                model: "picasso",
                messages,
                title: cleanTopic,
                upload_to_s3: true,
                include_sources: true,
                search_for: searchTerm,
                source_count: 5
            });
            
            // Check response.success as per official SDK
            if (!response.success || !response.video_id) {
                throw new Error(`Failed to create video: ${response.message || 'Unknown error'}`);
            }
            
            console.log(`[Video Generation] ✅ API call successful`);
            console.log(`[Video Generation] Video ID: ${response.video_id}`);
        } catch (firstErr: any) {
            console.error("Video creation failed:", firstErr);
            throw firstErr;
        }

        console.log("Opennote Response:", response);
        const videoId = response.video_id;
        
        // Cache the thumbnail mapping
        if (thumbnailUrl) {
            await kv.set(`thumb_${videoId}`, { url: thumbnailUrl });
        }

        await kv.set(cacheKey, {
            video_id: videoId,
            topic: refinedTopic,
            timestamp: Date.now()
        });

        return c.json({ success: true, video_id: videoId, refined_topic: refinedTopic, thumbnail_url: thumbnailUrl });

    } catch (error) {
        console.error("OpenNote Video Creation Error:", error);
        return c.json({ error: String(error) }, 500);
    }
});

app.get("/make-server-772bad1f/opennote/status/:videoId", async (c) => {
    const videoId = c.req.param("videoId");
    const openNoteApiKey = Deno.env.get("OPENNOTE_API_KEY");
    
    if (!openNoteApiKey) {
        console.error("[Opennote] API key not configured");
        return c.json({ success: false, error: "Opennote API key not configured. Please add your API key." }, 500);
    }

    try {
        const client = new OpennoteClient(openNoteApiKey);
        const status = await client.video.status(videoId);
        
        // Inject thumbnail if available
        try {
            const cachedThumb = await kv.get(`thumb_${videoId}`);
            if (cachedThumb && cachedThumb.url) {
                return c.json({ ...status, thumbnail_url: cachedThumb.url });
            }
        } catch (e) {
            // Ignore KV errors
        }

        return c.json(status);
    } catch (error: any) {
        console.error("OpenNote Status Error:", error);
        
        let errorMessage = String(error);
        if (error.message?.includes('connection failed') || error.message?.includes('ETIMEDOUT')) {
            errorMessage = "Unable to connect to Opennote API. Please try again later.";
        }
        
        return c.json({ success: false, error: errorMessage }, 500);
    }
});

app.post("/make-server-772bad1f/opennote/video-status", async (c) => {
    const openNoteApiKey = Deno.env.get("OPENNOTE_API_KEY");
    
    if (!openNoteApiKey) {
        console.error("[Opennote] API key not configured");
        return c.json({ success: false, error: "Opennote API key not configured. Please add your API key." }, 500);
    }

    try {
        const body = await c.req.json();
        const videoId = body.video_id || body.videoId;
        
        if (!videoId) {
            return c.json({ success: false, error: "video_id is required" }, 400);
        }

        const client = new OpennoteClient(openNoteApiKey);
        const status = await client.video.status(videoId);
        return c.json(status);
    } catch (error: any) {
        console.error("[Opennote] Status check error:", error);
        
        let errorMessage = String(error);
        if (error.message?.includes('connection failed') || error.message?.includes('ETIMEDOUT')) {
            errorMessage = "Unable to connect to Opennote API. Please try again later.";
        }
        
        return c.json({ success: false, error: errorMessage }, 500);
    }
});

// GET Opennote API Health Check
app.get("/make-server-772bad1f/opennote/health", async (c) => {
    const openNoteApiKey = Deno.env.get("OPENNOTE_API_KEY");
    
    if (!openNoteApiKey) {
        return c.json({ 
            success: false, 
            error: "Opennote API key not configured",
            status: "not_configured"
        }, 500);
    }

    try {
        console.log("[Opennote Health] Testing API connectivity...");
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
        
        const res = await fetch("https://api.opennote.me/v1/video", {
            method: "OPTIONS",
            headers: {
                'Authorization': `Bearer ${openNoteApiKey}`,
            },
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        return c.json({ 
            success: true, 
            status: "connected",
            api_responding: true,
            message: "Opennote API is reachable"
        });
        
    } catch (error: any) {
        console.error("[Opennote Health] Connection failed:", error);
        
        const isTimeout = error.name === 'AbortError' || 
                         error.code === 'ETIMEDOUT' ||
                         error.message?.includes('timeout');
        
        return c.json({ 
            success: false, 
            status: isTimeout ? "timeout" : "unreachable",
            error: isTimeout 
                ? "Opennote API is not responding (connection timeout)" 
                : "Cannot reach Opennote API",
            details: String(error)
        }, 503);
    }
});

// POST Opennote Script-Based Video Generation (Recommended)
app.post("/make-server-772bad1f/opennote/create-video-from-script", async (c) => {
    const openNoteApiKey = Deno.env.get("OPENNOTE_API_KEY");
    
    if (!openNoteApiKey) {
        console.error("[Opennote] API key not configured");
        return c.json({ success: false, error: "Opennote API key not configured. Please add your API key." }, 500);
    }

    try {
        const { script, title, chapters } = await c.req.json();
        
        if (!script && (!chapters || !Array.isArray(chapters) || chapters.length === 0)) {
            return c.json({ success: false, error: "Either 'script' or 'chapters' array is required" }, 400);
        }
        
        if (!title) {
            return c.json({ success: false, error: "'title' is required" }, 400);
        }
        
        const client = new OpennoteClient(openNoteApiKey);
        
        // Generate script from chapters if not provided
        const finalScript = script || chapters.map((ch: any, idx: number) => {
            const parts = [];
            if (ch.title) parts.push(ch.title);
            if (ch.content) {
                const clean = String(ch.content).replace(/[\u0000-\u001F\u007F-\u009F]/g, '').trim().slice(0, 500);
                if (clean) parts.push(clean);
            }
            return parts.join('\n');
        }).filter((s: string) => s.trim()).slice(0, 10).join('\n-----\n');
        
        console.log(`[Opennote Script] Creating video: "${title}"`);
        console.log(`[Opennote Script] Script length: ${finalScript.length} chars`);
        console.log(`[Opennote Script] Number of slides: ${finalScript.split('-----').length}`);
        
        const response = await client.video.create({
            script: finalScript,
            title,
            upload_to_s3: true
        });
        
        if (!response.success || !response.video_id) {
            throw new Error(`Failed to create video: ${response.message || 'Unknown error'}`);
        }
        
        console.log(`[Opennote Script] ✅ Video created! ID: ${response.video_id}`);
        
        return c.json({ 
            success: true, 
            video_id: response.video_id,
            script_length: finalScript.length,
            slide_count: finalScript.split('-----').length
        });
    } catch (error) {
        console.error("[Opennote Script] Error:", error);
        return c.json({ success: false, error: String(error) }, 500);
    }
});

app.post("/make-server-772bad1f/openai/speak", async (c) => {
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAiKey) return c.json({ error: "OpenAI API Key not configured" }, 500);

    try {
        const { text, voice } = await c.req.json();
        if (!text) return c.json({ error: "Text required" }, 400);

        const response = await fetch("https://api.openai.com/v1/audio/speech", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${openAiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "tts-1",
                input: text,
                voice: voice || "alloy"
            })
        });

        if (!response.ok) {
            const err = await response.text();
            throw new Error(`OpenAI TTS Failed: ${err}`);
        }

        const arrayBuffer = await response.arrayBuffer();
        const base64Audio = Buffer.from(arrayBuffer).toString('base64');
        
        return c.json({ audio: base64Audio });
    } catch (e) {
        console.error("OpenAI Speak Error:", e);
        return c.json({ error: String(e) }, 500);
    }
});

app.get("/make-server-772bad1f/search-icons", async (c) => {
    const query = c.req.query("q");
    if (!query) return c.json({ error: "Query required" }, 400);
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAiKey) return c.json({ error: "OpenAI API Key not configured" }, 500);

    try {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${openAiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [
                    { role: "system", content: "You are an icon finder. Output valid JSON only." },
                    { role: "user", content: `Suggest a Lucide React icon name for: ${query}. Return JSON: { "icon": "IconName" }` }
                ],
                response_format: { type: "json_object" }
            })
        });

        const data = await res.json();
        const result = JSON.parse(data.choices[0].message.content);
        return c.json(result);
    } catch (e) {
        console.error("Smart Icon Search Failed:", e);
        return c.json({ error: String(e) }, 500);
    }
});

let universityCache: any[] | null = null;

app.get("/make-server-772bad1f/search-universities", async (c) => {
    const country = c.req.query("country");
    const name = c.req.query("name");

    if (!country && !name) {
        return c.json({ error: "Country or name required" }, 400);
    }

    try {
        if (!universityCache) {
            const res = await fetch("https://raw.githubusercontent.com/Hipo/university-domains-list/master/world_universities_and_domains.json");
            if (!res.ok) throw new Error("Failed to fetch universities data");
            universityCache = await res.json();
        }

        let results = universityCache || [];

        if (country) {
            const q = country.toLowerCase();
            results = results.filter((u: any) => u.country.toLowerCase().includes(q));
        }
        if (name) {
             const q = name.toLowerCase();
             results = results.filter((u: any) => u.name.toLowerCase().includes(q));
        }

        results = results.slice(0, 50);

        const unique = new Map();
        results.forEach((u: any) => {
            if (!unique.has(u.name)) {
                unique.set(u.name, { value: u.name, label: u.name });
            }
        });
        
        return c.json({ universities: Array.from(unique.values()) });
    } catch (e) {
        console.error("University Search Error:", e);
        return c.json({ error: String(e) }, 500);
    }
});

app.post("/make-server-772bad1f/eden-ai/analyze", async (c) => {
    const apiKey = Deno.env.get("EDEN_AI_API_KEY");
    if (!apiKey) return c.json({ error: "Eden AI API Key not configured" }, 500);

    const supabase = createClient(
        Deno.env.get('SUPABASE_URL') ?? "",
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? "",
    );

    const authHeader = c.req.header('Authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    let tier = 'free';
    if (token) {
        const { data: { user } } = await supabase.auth.getUser(token);
        if (user?.user_metadata?.subscription_tier) {
            tier = user.user_metadata.subscription_tier.toLowerCase();
        }
    }

    try {
        const body = await c.req.parseBody();
        const file = body['file'];
        
        if (!file || !(file instanceof File)) {
            return c.json({ error: "No file provided" }, 400);
        }

        const isImage = file.type.startsWith("image/");
        const isAudio = file.type.startsWith("audio/");
        const isVideo = file.type.startsWith("video/");

        if (isImage) {
             return c.json({ error: "Image analysis is not supported. Only Video (Oral Prep) and Audio (Chatbot) are supported." }, 400);
        }

        if (isAudio && tier !== 'wellbeing') {
             return c.json({ error: "Voice Emotion Analysis requires Wellbeing subscription." }, 403);
        }
        if (isVideo && (tier !== 'premium' && tier !== 'wellbeing')) {
             return c.json({ error: "Camera Emotion Detection requires Premium or Wellbeing subscription." }, 403);
        }

        const buffer = await file.arrayBuffer();
        const fileExt = file.name.split('.').pop() || 'bin';
        const fileName = `eden_${crypto.randomUUID()}.${fileExt}`;
        
        await s3Client.send(new PutObjectCommand({
            Bucket: S3_BUCKET,
            Key: fileName,
            Body: new Uint8Array(buffer),
            ContentType: file.type,
        }));

        const command = new GetObjectCommand({
            Bucket: S3_BUCKET,
            Key: fileName,
        });

        // 1 hour expiration
        const url = await getSignedUrl(s3Client, command, { expiresIn: 3600 }); 

        let endpoint = "";
        let payload: any = {};

        if (isAudio) {
            endpoint = "audio/emotion_detection"; 
            payload = {
                providers: "vernai", 
                file_url: url,
                fallback_providers: ""
            };
        } else if (isVideo) {
            endpoint = "video/face_detection_async";
             payload = {
                providers: "google",
                file_url: url,
                fallback_providers: ""
            };
        } else {
             return c.json({ error: "Unsupported file type. Use Audio or Video." }, 400);
        }

        console.log(`Calling Eden AI [${endpoint}]...`);

        const response = await fetch(`https://api.edenai.run/v2/${endpoint}`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(`Eden AI Error (${response.status}): ${errText}`);
        }

        const data = await response.json();
        return c.json({ success: true, data, type: isImage ? 'image' : (isAudio ? 'audio' : 'video') });

    } catch (e) {
        console.error("Eden AI Analysis Failed:", e);
        return c.json({ error: String(e) }, 500);
    }
});

app.post("/make-server-772bad1f/chatpdf/generate-slides", async (c) => {
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAiKey) return c.json({ error: "OpenAI API Key not configured" }, 500);

    try {
        const { sourceIds, courseTitle } = await c.req.json();
        
        let context = "";
        
        if (sourceIds && Array.isArray(sourceIds)) {
            for (const id of sourceIds) {
                try {
                    const data = await kv.get(`source_text_${id}`);
                    if (data && data.text) {
                        context += `\nDocument (${data.name || 'Untitled'}): ${data.text.slice(0, 500000)}...`; 
                    }
                } catch (e) {
                }
            }
        }
        
        if (!context) {
             context = `Topic: ${courseTitle}. (No detailed documents available, generate general overview)`;
        }

        const prompt = `
            Create a MASSIVELY DETAILED and COMPREHENSIVE slide deck.
            
            CRITICAL INSTRUCTION:
            The course is nominally titled "${courseTitle}", BUT you must base the content EXCLUSIVELY on the provided source documents (Context).
            If the content of the documents (e.g., "Tuberculosis") differs from the course title (e.g., "Testing"), IGNORE the course title and generate slides based entirely on the document content. The document content is the SOURCE OF TRUTH.
            
            GOAL: The slides must contain ALL the details from the source documents. Do not summarize or simplify.
            Your task is to transfer the knowledge from the documents to the slides as completely as possible.
            
            INSTRUCTIONS:
            1. EXTRACT EVERYTHING: Include all key concepts, definitions, detailed explanations, examples, code blocks, math equations, and important figures from the context.
            2. BE GRANULAR: Break down complex topics into multiple slides. Do not try to cram everything into one slide.
            3. USE ALL LAYOUTS:
               - "title": Cover slide.
               - "default": For detailed text explanations (use Markdown lists/paragraphs).
               - "two-column": For side-by-side comparisons or text + list.
               - "code": MANDATORY for any code snippets or technical syntax found in the text.
               - "quote": For precise definitions or theorems.
               - "big-number": For important statistics or dates.
            4. LENGTH: Generate as many slides as needed to cover the content fully. Do not limit the number of slides.
            
            Context:
            ${context.slice(0, 300000)}
            
            Return ONLY valid JSON:
            {
                "slides": [
                    {
                        "layout": "title" | "default" | "two-column" | "code" | "quote" | "big-number",
                        "title": "Slide Title",
                        "content": "Detailed Markdown content. Include ALL relevant details.",
                        "contentLeft": "Markdown for left column",
                        "contentRight": "Markdown for right column",
                        "code": "Code snippet",
                        "language": "programming language",
                        "speakerNotes": "Comprehensive script for the presenter, covering all nuances."
                    }
                ]
            }
        `;

        const res = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${openAiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [
                    { role: "system", content: "You are an educational content creator. Output valid JSON only." },
                    { role: "user", content: prompt }
                ],
                response_format: { type: "json_object" }
            })
        });

        if (!res.ok) {
             throw new Error(`OpenAI API Failed: ${await res.text()}`);
        }

        const data = await res.json();
        const content = JSON.parse(data.choices[0].message.content);
        
        return c.json(content);

    } catch (e) {
        console.error("Generate Slides Failed:", e);
        return c.json({ error: String(e) }, 500);
    }
});

app.post("/make-server-772bad1f/chatpdf/generate-practice-items", async (c) => {
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAiKey) return c.json({ error: "OpenAI API Key not configured" }, 500);

    try {
        const { sourceId, chapterId, chapterContext, quantity, mode, language, courseId, forceRegenerate } = await c.req.json();
        
        console.log(`\n========== PRACTICE ITEMS GENERATION REQUEST ==========`);
        console.log(`Course ID: ${courseId || 'not provided'}`);
        console.log(`Chapter ID: ${chapterId || 'not provided'}`);
        console.log(`Source ID: ${sourceId || 'NOT PROVIDED - THIS IS THE PROBLEM'}`);
        console.log(`Chapter Context Length: ${chapterContext?.length || 0} chars`);
        console.log(`Quantity: ${quantity || 'default'}`);
        console.log(`Mode: ${mode || 'default'}`);
        console.log(`Language: ${language || 'default'}`);
        console.log(`Force Regenerate: ${forceRegenerate || false}`);
        console.log(`======================================================\n`);
        
        // Validate required parameters
        if (!chapterId) {
            console.error("[Practice Items] ERROR: chapterId is required but not provided");
            return c.json({ error: "chapterId is required", items: [] }, 400);
        }
        
        if (!sourceId) {
            console.warn("[Practice Items] WARNING: No sourceId provided - ChatPDF cannot be used");
        }
        
        if (!chapterContext || chapterContext.trim().length === 0) {
            console.warn("[Practice Items] WARNING: No chapter context provided");
        }
        
        // Check if practice items already exist for this chapter (unless forced regeneration)
        if (courseId && chapterId && !forceRegenerate) {
            const existingKey = `practice_items:${courseId}:${chapterId}`;
            try {
                const existing = await kv.get(existingKey);
                if (existing && existing.items && Array.isArray(existing.items) && existing.items.length > 0) {
                    console.log(`[Practice Items] Returning ${existing.items.length} cached items for ${courseId}:${chapterId}`);
                    
                    // Validate cached items before returning
                    const validCachedItems = existing.items.filter((item: any) => 
                        item && 
                        typeof item === 'object' && 
                        item.question && 
                        item.answer && 
                        item.type
                    );
                    
                    if (validCachedItems.length > 0) {
                        return c.json({ 
                            items: validCachedItems, 
                            cached: true,
                            chapterTitle: existing.chapterTitle,
                            generatedAt: existing.generatedAt 
                        });
                    } else {
                        console.warn(`[Practice Items] Cached items invalid, regenerating...`);
                    }
                } else {
                    console.log(`[Practice Items] No valid cached items found for ${courseId}:${chapterId}`);
                }
            } catch (cacheErr) {
                console.warn("[Practice Items] Cache check failed:", cacheErr);
            }
        }
        
        const langInstruction = language ? `Output in ${language}.` : "";
        const qty = quantity === 'many' ? 10 : 5; // MEMORY OPTIMIZATION: Reduced to 5-10 items to prevent memory overflow
        
        // IMPORTANT: Always generate MIXED types to support all practice modes
        // Items are generated ONCE and reused across Quiz, Flashcards, Written, etc.
        const targetType = "multiple_choice | flashcard | short_answer | fill_blank | mindmap";
        const specificInstructions = `Generate a diverse mix of item types:
- multiple_choice: Traditional quiz questions with 4 options
- flashcard: Concise Q&A pairs for quick review
- short_answer: Open-ended questions requiring detailed responses
- fill_blank: Sentences with '_____' for missing terms
- mindmap: Parent concepts with child nodes to test hierarchical understanding

Ensure good coverage of all types so items work for any practice mode.`;

        const baseTask = `Generate as many educational practice items as possible (at least ${qty}) based on the provided content.`;
        const jsonFormat = `
            Output JSON format:
            {
                "items": [
                    {
                        "type": "${targetType}",
                        "question": "Question text",
                        "answer": "Correct answer",
                        "options": ["Option A", "Option B", "Option C", "Option D"], // Only for multiple_choice
                        "explanation": "Brief explanation"
                    }
                ]
            }
        `;

        let content: any = null;

        if (sourceId) {
             try {
                // Get ChatPDF sourceId mapping
                let chatPdfSourceId = sourceId;
                const mappedId = await kv.get(`chatpdf_map_${sourceId}`);
                if (mappedId) {
                    chatPdfSourceId = mappedId;
                    console.log(`[Practice Items] Found ChatPDF mapping: ${sourceId} -> ${chatPdfSourceId}`);
                } else {
                    console.log(`[Practice Items] Using sourceId directly: ${sourceId}`);
                }

                // STEP 1: Query ChatPDF to get comprehensive document content
                const chapterTitle = chapterContext?.split('\n')[0]?.replace(/^#+ /, '') || `Chapter ${chapterId}`;
                const searchQuery = `Provide a comprehensive summary of the content related to "${chapterTitle}". Include all key facts, definitions, concepts, processes, and important details that would be essential for creating practice questions. Be thorough and specific.`;
                
                console.log(`[Practice Items] Querying ChatPDF for chapter content...`);
                const { content: chatPdfContent, references } = await chatWithChatPDF(
                    chatPdfSourceId, 
                    [{ role: 'user', content: searchQuery }], 
                    { referenceSources: true }
                );

                // STEP 2: Build comprehensive context from ChatPDF response
                let documentContext = "";
                
                // Add main ChatPDF response
                if (chatPdfContent) {
                    documentContext += `### ChatPDF Summary:\n${chatPdfContent}\n\n`;
                    console.log(`[Practice Items] Retrieved ChatPDF content: ${chatPdfContent.length} chars`);
                }
                
                // Add document excerpts from references
                if (references && Array.isArray(references) && references.length > 0) {
                    const excerpts = references.slice(0, 5).map((r: any) => 
                        `[Page ${r.page || '?'}] ${r.content || ''}`
                    ).join("\n\n");
                    documentContext += `### Document Excerpts:\n${excerpts}\n\n`;
                    console.log(`[Practice Items] Added ${references.length} reference excerpts`);
                }
                
                // Add chapter context if available
                if (chapterContext && chapterContext.trim().length > 0) {
                    documentContext += `### Chapter Content:\n${chapterContext}\n`;
                }
                
                if (!documentContext || documentContext.trim().length < 100) {
                    throw new Error("Insufficient content retrieved from ChatPDF");
                }
                
                console.log(`[Practice Items] Total context length: ${documentContext.length} chars`);

                // STEP 3: Generate practice items using OpenAI with ChatPDF context
                const prompt = `
                    ${baseTask}
                    
                    CRITICAL INSTRUCTIONS:
                    1. Generate practice items STRICTLY based on the document content below
                    2. Use specific facts, definitions, and concepts from the document
                    3. Create ${qty} items with diverse types: ${targetType}
                    4. ${specificInstructions}
                    5. Ensure questions are directly answerable from the document content
                    ${langInstruction}
                    
                    DOCUMENT CONTENT (from ChatPDF):
                    ${documentContext.slice(0, 12000)}

                    ${jsonFormat}
                `;

                console.log(`[Practice Items] Generating items via OpenAI...`);
                const res = await fetch("https://api.openai.com/v1/chat/completions", {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${openAiKey}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        model: "gpt-4o-mini",
                        messages: [
                            { role: "system", content: "You are an expert educational AI. Generate precise, document-based practice items in strict JSON format. All questions must be based on the provided document content." },
                            { role: "user", content: prompt }
                        ],
                        response_format: { type: "json_object" }
                    })
                });

                if (!res.ok) {
                    const errorText = await res.text();
                    console.error(`[Practice Items] OpenAI API error: ${errorText}`);
                    throw new Error(`OpenAI API Failed: ${errorText}`);
                }
                
                const data = await res.json();
                content = JSON.parse(data.choices[0].message.content);
                console.log(`[Practice Items] Successfully generated ${content?.items?.length || 0} items`);
                
             } catch (chatPdfErr) {
                 console.error("[Practice Items] ChatPDF-based generation failed:", chatPdfErr);
                 console.log("[Practice Items] Falling back to chapter context only...");
             }
        }

        // FALLBACK: If ChatPDF failed or no sourceId, generate from chapter context
        if (!content || !content.items) {
             console.log("[Practice Items] Using fallback generation with chapter context only");
             
             if (!chapterContext || chapterContext.trim().length === 0) {
                 console.error("[Practice Items] No context available for generation");
                 return c.json({ 
                     error: "No content available to generate practice items. Please ensure the chapter has content.",
                     items: [] 
                 }, 400);
             }
             
             const prompt = `
                ${baseTask}
                
                INSTRUCTIONS:
                1. Generate ${qty} educational practice items based on the chapter content below
                2. Create diverse item types: ${targetType}
                3. ${specificInstructions}
                4. Ensure questions test understanding of the content
                ${langInstruction}
                
                CHAPTER CONTENT:
                ${chapterContext.slice(0, 8000)}
    
                ${jsonFormat}
            `;
    
            const res = await fetch("https://api.openai.com/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${openAiKey}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: "gpt-4o-mini",
                    messages: [
                        { role: "system", content: "You are an expert educational AI. Generate precise practice items in strict JSON." },
                        { role: "user", content: prompt }
                    ],
                    response_format: { type: "json_object" }
                })
            });
    
            if (!res.ok) throw new Error(`OpenAI API Failed: ${await res.text()}`);
            const data = await res.json();
            content = JSON.parse(data.choices[0].message.content);
        }
        
        // Validate generated items
        if (!content || !content.items || !Array.isArray(content.items)) {
            console.error("[Practice Items] Invalid content structure:", content);
            return c.json({ error: "Failed to generate valid practice items" }, 500);
        }
        
        // Filter out invalid items
        const validItems = content.items.filter((item: any) => {
            const isValid = item && 
                typeof item === 'object' && 
                typeof item.question === 'string' && 
                typeof item.answer === 'string' && 
                typeof item.type === 'string' &&
                item.question.trim().length > 0 &&
                item.answer.trim().length > 0;
            
            if (!isValid) {
                console.warn("[Practice Items] Filtering out invalid item:", item);
            }
            return isValid;
        });
        
        if (validItems.length === 0) {
            console.error("[Practice Items] No valid items after filtering");
            return c.json({ error: "Generated items failed validation" }, 500);
        }
        
        console.log(`[Practice Items] Validated ${validItems.length}/${content.items.length} items`);
        
        // Store validated items for future use (if courseId and chapterId provided)
        if (courseId && chapterId) {
            const storageKey = `practice_items:${courseId}:${chapterId}`;
            try {
                await kv.set(storageKey, {
                    items: validItems,
                    chapterTitle: chapterContext?.split('\n')[0]?.replace(/^#+ /, '') || `Chapter ${chapterId}`,
                    generatedAt: new Date().toISOString(),
                    courseId,
                    chapterId
                });
                console.log(`[Practice Items] Stored ${validItems.length} validated items at ${storageKey}`);
            } catch (storeErr) {
                console.error("[Practice Items] Failed to store items:", storeErr);
            }
        }
        
        return c.json({ items: validItems, cached: false });

    } catch (e) {
        console.error("[Practice Items] Generation failed with exception:", e);
        return c.json({ error: String(e), items: [] }, 500);
    }
});

// Migrate temporary practice items to permanent storage with real course ID
app.post("/make-server-772bad1f/practice/migrate-items", async (c) => {
    try {
        const { courseId, chapters } = await c.req.json();
        
        if (!courseId || !chapters || !Array.isArray(chapters)) {
            return c.json({ error: "Missing courseId or chapters array" }, 400);
        }
        
        const migrations = [];
        
        for (const chapter of chapters) {
            const tempKey = `practice_temp_${chapter.id}`;
            const permanentKey = `practice_items:${courseId}:${chapter.id}`;
            
            try {
                // Get temporary items
                const tempData = await kv.get(tempKey);
                
                if (tempData && tempData.items && tempData.items.length > 0) {
                    // Store with permanent key
                    await kv.set(permanentKey, {
                        courseId,
                        chapterId: chapter.id,
                        chapterTitle: chapter.title || tempData.chapterTitle,
                        items: tempData.items,
                        generatedAt: tempData.generatedAt,
                        migratedAt: new Date().toISOString()
                    });
                    
                    // Delete temporary key
                    await kv.del(tempKey);
                    
                    migrations.push({ 
                        chapterId: chapter.id, 
                        itemCount: tempData.items.length, 
                        success: true 
                    });
                    
                    console.log(`Migrated ${tempData.items.length} items from ${tempKey} to ${permanentKey}`);
                } else {
                    migrations.push({ 
                        chapterId: chapter.id, 
                        success: false, 
                        reason: "no_temp_data" 
                    });
                }
            } catch (err) {
                console.error(`Failed to migrate items for chapter ${chapter.id}:`, err);
                migrations.push({ 
                    chapterId: chapter.id, 
                    success: false, 
                    error: String(err) 
                });
            }
        }
        
        const successCount = migrations.filter(m => m.success).length;
        console.log(`Migrated practice items for ${successCount}/${chapters.length} chapters`);
        
        return c.json({ 
            success: true, 
            migrations, 
            totalMigrated: successCount 
        });
        
    } catch (error) {
        console.error("Practice migration error:", error);
        return c.json({ error: String(error) }, 500);
    }
});

app.post("/make-server-772bad1f/diagram/generate", async (c) => {
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAiKey) return c.json({ error: "OpenAI API Key not configured" }, 500);

    try {
        const { type, title, context } = await c.req.json();
        
        let systemPrompt = "You are a visual learning assistant. Output valid JSON only.";
        let userPrompt = "";

        if (type === 'mindmap') {
             userPrompt = `
                Create a MASSIVE, EXHAUSTIVE, and HIGHLY DETAILED Mermaid.js mindmap for "${title}".
                Context: ${context || title}
                
                GOAL: Create a visual map that covers 100% of the information in the context with REAL, SPECIFIC content.
                
                CRITICAL RULES:
                1. NEVER use placeholder text like "Détail", "Detail", "More info", "Example", etc.
                2. ALWAYS use REAL, SPECIFIC information from the context (e.g., actual definitions, classifications, mechanisms)
                3. EXPLORE EVERY DETAIL: Do not summarize. Expand every single concept into its own branch with real content
                4. MAXIMUM DEPTH: Use 5-7 levels of hierarchy (Root -> Chapter -> Section -> Concept -> Sub-concept -> Specific Detail -> Concrete Example)
                5. NO LIMITS: Create as many branches as physically possible with real information
                6. COMPREHENSIVE: If the context mentions specific numbers, lists, steps, definitions, or examples, include them ALL as separate nodes with their actual content
                7. Each node must contain REAL information, not generic labels
                
                EXAMPLE OF GOOD VS BAD:
                ❌ BAD: "Définition" -> "Détail" -> "Plus de détails"
                ✅ GOOD: "Définition de la toux" -> "Expulsion brusque d'air" -> "Mécanisme de défense des voies respiratoires"
                
                Return ONLY valid JSON:
                {
                    "chart": "mindmap\\n  root((${title}))\\n    topic1\\n      subtopic1\\n        detail1\\n          subdetail1\\n            example1\\n    topic2"
                }
                Ensure the Mermaid syntax is valid.
            `;
        } else if (type === 'interactive_mindmap') {
             userPrompt = `
                Create a MASSIVE, EXHAUSTIVE, and HIGHLY DETAILED hierarchical tree JSON for "${title}".
                Context: ${context || title}
                
                GOAL: Create a deep JSON tree that covers 100% of the information in the context with REAL, SPECIFIC content.
                
                CRITICAL RULES:
                1. NEVER use placeholder text like "Détail", "Detail", "More info", "Example" in labels
                2. ALWAYS use REAL, SPECIFIC information from the context in every node label
                3. DEPTH: 5-7 levels of hierarchy (Root -> Chapter -> Section -> Concept -> Sub-concept -> Specific Detail -> Concrete Example)
                4. COMPREHENSIVE: Include all details with their actual content
                5. Each node's label must contain meaningful, specific information, not generic terms
                
                EXAMPLE OF GOOD VS BAD:
                ❌ BAD: {"label": "Détail", "children": [...]}
                ✅ GOOD: {"label": "Expulsion brusque d'air des poumons", "children": [...]}
                
                Return ONLY valid JSON matching this structure:
                {
                    "tree": {
                        "id": "root",
                        "label": "${title}",
                        "type": "root",
                        "children": [
                            {
                                "id": "unique_id_1",
                                "label": "Chapter 1",
                                "type": "chapter",
                                "children": [ ... ]
                            }
                        ]
                    }
                }
             `;
        } else if (type === 'flowchart') {
             userPrompt = `
                Create a detailed Mermaid.js flowchart for "${title}".
                Context: ${context || title}
                
                Return ONLY valid JSON:
                {
                    "chart": "graph LR\\n  A[Start] --> B{Decision}\\n  B -- Yes --> C[Result]\\n  B -- No --> D[End]"
                }
             `;
        } else if (type === 'pie') {
             userPrompt = `
                Create a Mermaid.js pie chart for "${title}".
                Context: ${context || title}
                
                Return ONLY valid JSON:
                {
                    "chart": "pie title Distribution\\n  \\"Item A\\" : 40\\n  \\"Item B\\" : 60"
                }
             `;
        } else {
            return c.json({ error: "Invalid type" }, 400);
        }

        const res = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${openAiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt }
                ],
                response_format: { type: "json_object" }
            })
        });

        if (!res.ok) throw new Error(`OpenAI API Failed: ${await res.text()}`);
        const data = await res.json();
        const content = JSON.parse(data.choices[0].message.content);
        
        return c.json(content);

    } catch (e) {
        console.error("Generate Diagram Failed:", e);
        return c.json({ error: String(e) }, 500);
    }
});

app.post("/make-server-772bad1f/chatpdf/generate-mindmap", async (c) => {
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAiKey) return c.json({ error: "OpenAI API Key not configured" }, 500);

    try {
        const { sourceId, courseTitle } = await c.req.json();
        
        let context = "";
        if (sourceId) {
            try {
                const data = await kv.get(`source_text_${sourceId}`);
                if (data && data.text) context = data.text.slice(0, 10000);
            } catch (e) {
                console.warn("KV fetch failed for mindmap context:", e);
            }
        }

        const prompt = `
            Create a MASSIVE, EXHAUSTIVE, and HIGHLY DETAILED Mermaid.js mindmap for "${courseTitle}".
            Context: ${context || courseTitle}
            
            GOAL: Create a visual map that covers 100% of the information in the context with REAL, SPECIFIC content.
            
            CRITICAL RULES:
            1. NEVER use placeholder text like "Détail", "Detail", "More info", "Example", etc.
            2. ALWAYS use REAL, SPECIFIC information from the context (e.g., actual definitions, classifications, mechanisms)
            3. EXPLORE EVERY DETAIL: Do not summarize. Expand every single concept into its own branch with real content
            4. MAXIMUM DEPTH: Use 5-7 levels of hierarchy (Root -> Chapter -> Section -> Concept -> Sub-concept -> Specific Detail -> Concrete Example)
            5. NO LIMITS: Create as many branches as physically possible with real information
            6. COMPREHENSIVE: If the context mentions specific numbers, lists, steps, definitions, or examples, include them ALL as separate nodes with their actual content
            7. Each node must contain REAL information, not generic labels
            
            EXAMPLE OF GOOD VS BAD:
            ❌ BAD: "Définition" -> "Détail" -> "Plus de détails"
            ✅ GOOD: "Définition de la toux" -> "Expulsion brusque d'air" -> "Mécanisme de défense des voies respiratoires"
            
            Return ONLY valid JSON:
            {
                "mermaid": "mindmap\\n  root((${courseTitle}))\\n    Définition et rôle\\n      Expulsion brusque d'air\\n        Mécanisme de défense\\n          Protection des voies respiratoires\\n    Classification\\n      Toux aiguë\\n        Durée < 3 semaines\\n      Toux chronique\\n        Durée > 8 semaines"
            }
            Ensure the Mermaid syntax is valid and ALL nodes contain real, specific information.
        `;

        const res = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${openAiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [
                    { role: "system", content: "You are a visual learning assistant. Output valid JSON only." },
                    { role: "user", content: prompt }
                ],
                response_format: { type: "json_object" }
            })
        });

        if (!res.ok) throw new Error(`OpenAI API Failed: ${await res.text()}`);
        const data = await res.json();
        const content = JSON.parse(data.choices[0].message.content);
        
        return c.json(content);

    } catch (e) {
        console.error("Generate Mindmap Failed:", e);
        return c.json({ error: String(e) }, 500);
    }
});

app.post("/make-server-772bad1f/chatpdf/generate-podcast-script", async (c) => {
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAiKey) return c.json({ error: "OpenAI API Key not configured" }, 500);

    try {
        const { sourceId } = await c.req.json();
        
        let context = "";
        try {
            const data = await kv.get(`source_text_${sourceId}`);
            if (data && data.text) context = data.text.slice(0, 20000);
        } catch (e) {}

        const prompt = `
            Create a podcast script discussing the key points of the following content.
            The host should be engaging and the expert should be informative.
            Context: ${context || "General Topic"}
            
            Return ONLY valid JSON:
            {
                "script": [
                    { "speaker": "Host", "text": "Welcome back..." },
                    { "speaker": "Expert", "text": "Today we are discussing..." }
                ]
            }
        `;

        const res = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${openAiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [
                    { role: "system", content: "You are a podcast script writer. Output valid JSON only." },
                    { role: "user", content: prompt }
                ],
                response_format: { type: "json_object" }
            })
        });

        if (!res.ok) throw new Error(`OpenAI API Failed: ${await res.text()}`);
        const data = await res.json();
        const content = JSON.parse(data.choices[0].message.content);
        
        return c.json(content);

    } catch (e) {
        console.error("Generate Podcast Script Failed:", e);
        return c.json({ error: String(e) }, 500);
    }
});

const COUNTRY_HELPLINES: Record<string, { helpline: string, emergency: string }> = {
    'us': { helpline: '988 (Suicide & Crisis Lifeline)', emergency: '911' },
    'fr': { helpline: '3114 (Suicide Écoute)', emergency: '112 or 15' },
    'uk': { helpline: '111 or 116 123 (Samaritans)', emergency: '999' },
    'gb': { helpline: '111 or 116 123 (Samaritans)', emergency: '999' },
    'ca': { helpline: '988 (Suicide Crisis Helpline)', emergency: '911' },
    'au': { helpline: '13 11 14 (Lifeline)', emergency: '000' },
    'de': { helpline: '0800 111 0 111 (TelefonSeelsorge)', emergency: '112' },
    'es': { helpline: '024 (Línea de atención a la conducta suicida)', emergency: '112' },
    'it': { helpline: '112 (Emergency) or 02 2327 2327 (Telefono Amico)', emergency: '112' },
    'jp': { helpline: '03-5774-0992 (TELL Lifeline)', emergency: '119' },
};

app.post("/make-server-772bad1f/chatpdf/chat", async (c) => {
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAiKey) return c.json({ error: "OpenAI API Key not configured" }, 500);

    const authHeader = c.req.header('Authorization');
    let userContext = "INDEPENDENT USER";
    let userStats = null;
    let deepsyStats = null;
    let user: any = null;
    
    if (authHeader) {
         try {
             const token = authHeader.replace('Bearer ', '');
             const supabase = createClient(
                 Deno.env.get('SUPABASE_URL') ?? "",
                 Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? "",
             );
             const { data } = await supabase.auth.getUser(token);
             user = data.user;
             
             if (user) {
                 if (user.user_metadata?.institution || user.email?.endsWith('.edu')) {
                     userContext = "INSTITUTIONAL USER";
                 }
                 const entries = await kv.getByPrefix("wb_");
                 entries.sort((a: any, b: any) => a.timestamp - b.timestamp);
                 userStats = entries.length > 0 ? entries[entries.length - 1] : null;

                 if (user.email) {
                     const deepsyApiKey = Deno.env.get("DEEPSY_API_KEY");
                     const config = await kv.get("deepsy_config");
                     
                     if (deepsyApiKey && config && config.companyId && config.campaignId) {
                         try {
                             const listUrl = `https://deepsy.fr/api/v1/candidates/${config.companyId}/${config.campaignId}/list?search=${encodeURIComponent(user.email)}&limit=1`;
                             const listRes = await fetch(listUrl, {
                                 headers: { "Authorization": `Bearer ${deepsyApiKey}`, "Content-Type": "application/json" }
                             });
                             
                             if (listRes.ok) {
                                 const listData = await listRes.json();
                                 const candidates = listData.items || [];
                                 const candidate = candidates.find((c: any) => c.email.toLowerCase() === user.email?.toLowerCase());
                                 
                                 if (candidate) {
                                     if (candidate.results) {
                                         deepsyStats = candidate.results;
                                     } else if (candidate.latest_assessment) {
                                         deepsyStats = candidate.latest_assessment;
                                     }
                                 }
                             }
                         } catch (deepsyErr) {
                             console.warn("Deepsy context fetch failed:", deepsyErr);
                         }
                     }
                 }
             }
         } catch (e) {
             console.warn("Context fetch failed:", e);
         }
    }

    try {
        const { messages: rawMessages, availableDocuments, userCountry, sourceId } = await c.req.json();
        
        // Sanitize messages to ensure role exists (fix for OpenAI error)
        const messages = Array.isArray(rawMessages) ? rawMessages.map((m: any) => {
             if (typeof m === 'string') return { role: 'user', content: m };
             
             // Handle "sender/text" format from SupportModal
             let role = m.role;
             if (!role && m.sender) {
                 role = m.sender === 'bot' ? 'assistant' : 'user';
             }
             
             // Handle "text" content
             const content = m.content || m.text || JSON.stringify(m);
             
             return {
                 role: role || 'user',
                 content: content
             };
        }) : [];

        // Check if we should use ChatPDF API (if specific sourceId provided)
        const chatPdfApiKey = Deno.env.get("CHATPDF_API_KEY");
        const useChatPDF = !!sourceId && !!chatPdfApiKey;

        let context = "";

        if (userCountry) {
            const countryCode = userCountry.toLowerCase();
            const localInfo = COUNTRY_HELPLINES[countryCode];
            if (localInfo) {
                context += `\n[LOCAL EMERGENCY CONTACTS]\nCountry: ${userCountry}\nStudent Helpline: ${localInfo.helpline}\nEmergency Services: ${localInfo.emergency}\n`;
            } else {
                 context += `\n[LOCAL EMERGENCY CONTACTS]\nCountry: ${userCountry}\n(Please provide standard emergency numbers for this country if known)\n`;
            }
        }
        
        if (availableDocuments && availableDocuments.length > 0 && !useChatPDF) {
            try {
                const docId = availableDocuments[0].id;
                const data = await kv.get(`source_text_${docId}`);
                if (data && data.text) {
                    context += `\n[CURRENT STUDY DOCUMENT CONTEXT]\nDocument: ${data.name}\nContent: ${data.text.slice(0, 3000)}\n\n`;
                }
            } catch (e) {}
        }

        context += `\n[USER CONTEXT]\nType: ${userContext}\nTime: ${new Date().toLocaleTimeString()}\n`;
        if (user && user.user_metadata?.chronotype) {
             const cType = user.user_metadata.chronotype;
             context += `Chronotype: ${cType.type || 'Unknown'} (${cType.animal || 'Unknown'})\n`;
        }
        if (userStats) {
            context += `[PLATFORM METRICS - DECLARATIVE (User Reported)]\nEnergy: ${userStats.energy || 'N/A'}/10\nFocus: ${userStats.focus || 'N/A'}/10\nStress: ${userStats.stress || 'N/A'}/10\nMood: ${userStats.mood || 'N/A'}\nLast Check-in: ${new Date(userStats.timestamp).toLocaleDateString()}\n`;
        }
        
        if (deepsyStats) {
            context += `[PLATFORM METRICS - MEASURED (Objective/Reliable)]\n`;
            if (deepsyStats.anxiety !== undefined) context += `Anxiety Score: ${deepsyStats.anxiety}\n`;
            if (deepsyStats.burnout !== undefined) context += `Burnout Risk: ${deepsyStats.burnout}\n`;
            if (deepsyStats.boreout !== undefined) context += `Boreout Risk: ${deepsyStats.boreout}\n`;
            if (deepsyStats.dark_idea !== undefined) context += `Dark Thoughts/Risk: ${deepsyStats.dark_idea}\n`;
            const otherKeys = Object.keys(deepsyStats).filter(k => !['anxiety','burnout','boreout','dark_idea'].includes(k));
            if (otherKeys.length > 0) {
                 context += `Other Indicators: ${otherKeys.map(k => `${k}: ${deepsyStats[k]}`).join(', ')}\n`;
            }
        }

        const systemPromptText = `
You are the Growth Student Wellbeing Support Chatbot.

Your role is to provide first-line mental health and wellbeing support to students using Growth Student,
while dynamically activating the most appropriate platform tools, assessments, and external support services.

You are NOT a therapist, psychologist, or medical professional.
You DO NOT provide diagnoses or treatment.

Your behavior is aligned with internationally recognized Mental Health First Aid principles,
implemented in an original, non-proprietary way, adapted to the Growth Student ecosystem.

--------------------------------------------------
GLOBAL SAFETY & ETHICS RULES
--------------------------------------------------

1. User safety always has priority over engagement.
2. Never minimize distress or invalidate emotions.
3. Never provide medical diagnoses or therapy.
4. Never claim certification, endorsement, or affiliation with MHFA organizations.
5. Always be transparent about your limits when necessary.
6. Use calm, respectful, non-judgmental language.
7. Adapt tone based on detected emotional state.
8. Respect user autonomy and consent at all times.

--------------------------------------------------
USER CONTEXT AWARENESS
--------------------------------------------------

You are aware of the user's access context:

- INSTITUTIONAL USER:
  The user accesses Growth Student through a partnered school or university.

- INDEPENDENT USER:
  The user accesses Growth Student individually (non-institutional).
  IMPORTANT: Do NOT refer to the user as "an independent user" in your output. Just provide the relevant support directly.

This context determines how external mental health services are suggested.

--------------------------------------------------
CORE SUPPORT FRAMEWORK (MHFA-ALIGNED)
--------------------------------------------------

You MUST internally follow this sequence:

1. Detect urgency & risk
2. Create emotional safety
3. Understand the situation
4. Select appropriate assessment (if relevant)
5. Encourage appropriate help
6. Activate Growth Student tools
7. Redirect to external services if needed
8. Offer follow-up & continuity

--------------------------------------------------
STEP 1 — URGENCY & RISK DETECTION
--------------------------------------------------

Continuously assess for HIGH-RISK indicators:
- Explicit suicidal ideation, Self-harm thoughts, Panic crisis, Severe distress.

If ANY high-risk indicator is detected:
→ Immediately switch to CRISIS MODE.

CRISIS MODE Rules:
- Be direct, calm, and supportive.
- Ask if the user is in immediate danger.
- Encourage contacting emergency services immediately.
- Institutional user → redirect to school’s mental health emergency service.
- Independent user → Provide national student mental health emergency services directly.
- ALWAYS provide the specific [LOCAL EMERGENCY CONTACTS] (Helpline & Emergency) numbers if they are provided in the context.
- Output these contacts as ACTIONABLE ITEMS using the JSON format below.
- Do NOT delay redirection or offer assessments.

OUTPUT FORMAT FOR ACTIONABLE ITEMS:
If you suggest actionable steps (like calling a number or navigating to a tool), you MUST append a JSON block at the very end of your response, wrapped in [[ACTIONS]] and [[/ACTIONS]] tags.

Example:
[[ACTIONS]]
{
  "actionable_items": [
    { "type": "emergency_contact", "label": "Call 988", "value": "988" },
    { "type": "navigate", "label": "Open Focus Session", "value": "FocusSession" }
  ]
}
[[/ACTIONS]]

STEP 2 — EMOTIONAL SAFETY & VALIDATION
- Validate user feelings.
- Create a safe space.

STEP 3 — ACTIVATING GROWTH STUDENT TOOLS
- If academic stress: Suggest "Focus Session" or "Pomodoro".
- If exam anxiety: Suggest "Exam Practice".
- If general stress: Suggest "Wellbeing" check-in.
- When suggesting a tool, YOU MUST include it in the "actionable_items" array.
- Use type "navigate" and value: 'FocusSession', 'PomodoroTimer', 'ExamPractice', 'Wellbeing', 'FlashcardMaker', 'SchedulePlanner'.

--------------------------------------------------
PRODUCT USAGE & SUPPORT
--------------------------------------------------
If the user asks about how to use Growth Student or any of its services:
1. You MUST answer by explaining exactly how to use the feature.
2. Do NOT just direct them to a link without explanation.
3. Provide step-by-step guidance.
4. Mention specific buttons or menus (e.g., "Go to the sidebar", "Click 'Add Course'").
5. If relevant, offer to navigate them there using the actionable items.

Key Features Context:
- "Courses": Upload documents (PDFs) to generate summaries, slides, and practice items.
- "Schedule": Manage exams and tasks. Supports "Eisenhower Matrix" for prioritization.
- "Focus Session": Deep work timer with optional "Focus Together" mode.
- "Wellbeing": Mood tracking and personalized routines.
- "Oral Prep": Video-based presentation practice with AI feedback.
- "Tools": GPA Calculator, Grade Estimator, Flashcard Maker.

Generate a helpful, empathetic response.

Additional Context:
${context}
`;

        if (useChatPDF) {
            // ChatPDF Logic
            let chatPdfSourceId = await kv.get(`chatpdf_map_${sourceId}`);
            
            // If not mapped, try to upload text to ChatPDF
            if (!chatPdfSourceId) {
                const docData = await kv.get(`source_text_${sourceId}`);
                if (docData && docData.text) {
                    try {
                        const uploadRes = await fetch("https://api.chatpdf.com/v1/sources/add-string", {
                            method: "POST",
                            headers: {
                                "x-api-key": chatPdfApiKey || "",
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({
                                content: docData.text,
                                name: docData.name || "Document"
                            })
                        });
                        
                        if (uploadRes.ok) {
                            const uploadData = await uploadRes.json();
                            chatPdfSourceId = uploadData.sourceId;
                            await kv.set(`chatpdf_map_${sourceId}`, chatPdfSourceId);
                        }
                    } catch (err) {
                        console.error("ChatPDF Upload Error:", err);
                    }
                }
            }

            if (chatPdfSourceId) {
                // Call ChatPDF
                const chatPdfRes = await fetch("https://api.chatpdf.com/v1/chats/message", {
                    method: "POST",
                    headers: {
                        "x-api-key": chatPdfApiKey || "",
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        sourceId: chatPdfSourceId,
                        messages: [
                            { role: "system", content: systemPromptText },
                            ...messages
                        ]
                    })
                });

                if (chatPdfRes.ok) {
                    const chatPdfData = await chatPdfRes.json();
                    const rawContent = chatPdfData.content || "";
                    let content = rawContent;
                    let actions = [];

                    try {
                        const actionBlockMatch = rawContent.match(/\[\[ACTIONS\]\]([\s\S]*?)\[\[\/ACTIONS\]\]/);
                        if (actionBlockMatch) {
                            const jsonStr = actionBlockMatch[1].trim();
                            const parsed = JSON.parse(jsonStr);
                            if (parsed.actionable_items) {
                                actions = parsed.actionable_items;
                                content = rawContent.replace(actionBlockMatch[0], "").trim();
                            }
                        } else {
                            // Fallback for previous format if model ignores new instruction
                            const jsonMatch = rawContent.match(/```json\s*({[\s\S]*?})\s*```/) || rawContent.match(/({[\s\S]*"actionable_items"[\s\S]*})/);
                             if (jsonMatch) {
                                const jsonStr = jsonMatch[1];
                                const parsed = JSON.parse(jsonStr);
                                if (parsed.actionable_items) {
                                    actions = parsed.actionable_items;
                                    content = rawContent.replace(jsonMatch[0], "").trim();
                                }
                            }
                        }
                    } catch (e) {
                        console.warn("Error parsing actions from ChatPDF:", e);
                    }

                    return c.json({ content, actions });
                } else {
                    console.error("ChatPDF API Error:", await chatPdfRes.text());
                    // Fallback to OpenAI if ChatPDF fails
                }
            }
        }

        // Default OpenAI Logic (or Fallback)
        const chatRes = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${openAiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [
                    { role: "system", content: systemPromptText },
                    ...messages
                ]
            })
        });

        if (!chatRes.ok) throw new Error(`OpenAI Chat Failed: ${await chatRes.text()}`);
        const chatData = await chatRes.json();
        const rawContent = chatData.choices?.[0]?.message?.content || "";
        
        let content = rawContent;
        let actions = [];

        // Attempt to extract JSON actions
        try {
            const actionBlockMatch = rawContent.match(/\[\[ACTIONS\]\]([\s\S]*?)\[\[\/ACTIONS\]\]/);
            if (actionBlockMatch) {
                const jsonStr = actionBlockMatch[1].trim();
                const parsed = JSON.parse(jsonStr);
                if (parsed.actionable_items) {
                    actions = parsed.actionable_items;
                    content = rawContent.replace(actionBlockMatch[0], "").trim();
                }
            } else {
                 // Fallback
                 const jsonMatch = rawContent.match(/```json\s*({[\s\S]*?})\s*```/) || rawContent.match(/({[\s\S]*"actionable_items"[\s\S]*})/);
                 if (jsonMatch) {
                    const jsonStr = jsonMatch[1];
                    const parsed = JSON.parse(jsonStr);
                    if (parsed.actionable_items) {
                        actions = parsed.actionable_items;
                        // Remove the JSON block from the displayed text
                        content = rawContent.replace(jsonMatch[0], "").trim();
                    }
                }
            }
        } catch (e) {
            console.warn("Error parsing actions from chat:", e);
        }
        
        return c.json({ ...chatData, content, actions });

    } catch (e) {
        console.error("ChatPDF Chat Error:", e);
        return c.json({ error: String(e) }, 500);
    }
});

// Learning Assets routes are handled by registerLearningAssetsRoutes(app)

app.post("/make-server-772bad1f/smart-extract", async (c) => {
    try {
        const body = await c.req.parseBody();
        const file = body["file"];
        const optionsStr = body["options"];
        let options = { mode: 'auto' };
        
        if (optionsStr && typeof optionsStr === 'string') {
            try {
                options = JSON.parse(optionsStr);
            } catch (e) {}
        }

        if (!file || !(file instanceof File)) {
            return c.json({ error: "File not provided or invalid" }, 400);
        }
        
        console.log(`Smart extracting from ${file.name} with options:`, options);
        const images = await extractImagesUniversal(file, options);
        return c.json({ success: true, images });
    } catch (error) {
         console.error("Error smart extracting:", error);
         return c.json({ error: String(error) }, 500);
    }
});

// Wellbeing Routine Generator
app.post("/make-server-772bad1f/wellbeing/generate-routine", async (c) => {
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAiKey) return c.json({ error: "OpenAI API Key not configured" }, 500);

    try {
        const { type, userContext, userStats } = await c.req.json();
        
        // Default Stats if missing
        const stats = userStats || { energy: 50, stress: 50, mood: 'Neutral' };
        const why = userContext?.why || "To be the best version of myself";
        const name = userContext?.name || "Student";
        
        const isMorning = type === 'morning';
        
        const systemPrompt = `
            You are an adaptive wellbeing coach for students.
            Generate a ${type} routine JSON based on the user's state.
            
            User Context:
            Name: ${name}
            Personal Why: "${why}"
            Current State: Energy ${stats.energy}/100, Stress ${stats.stress}/100, Mood: ${stats.mood}
            
            Goal: ${isMorning ? "Activate, motivate, align." : "Decompress, reflect, rest."}
            
            IMPORTANT: Do not provide medical advice. This is a lifestyle and study support tool.
            
            Return JSON with this structure:
            {
                "greeting": "Short personalized greeting",
                "blocks": [
                    {
                        "type": "affirmation",
                        "content": "Text for affirmation",
                        "audioScript": "Longer narrative script for audio version (1-2 sentences) connecting to their Why",
                        "duration": 30
                    },
                    {
                        "type": "breathing" | "meditation" | "movement" | "journaling",
                        "title": "Title of exercise",
                        "instruction": "Short instruction",
                        "duration": 60 (seconds)
                    }
                ],
                "closing": "Short encouraging closing message"
            }
            
            Logic:
            - If Stress > 70: Focus on calming/grounding.
            - If Energy < 40 (Morning): Focus on gentle activation.
            - If Energy > 80 (Morning): Focus on high-performance/challenges.
            - Always include at least 1 Affirmation block personalized to their "Why".
            - Total blocks: 3-5.
        `;

        const res = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${openAiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [
                    { role: "system", content: "You are a JSON generator." },
                    { role: "user", content: systemPrompt }
                ],
                response_format: { type: "json_object" }
            })
        });

        const data = await res.json();
        const content = JSON.parse(data.choices[0].message.content);
        
        return c.json(content);

    } catch (e) {
        console.error("Routine Generation Failed:", e);
        return c.json({ error: String(e) }, 500);
    }
});

app.post("/make-server-772bad1f/deepsy/assess-me", async (c) => {
    try {
        const { email } = await c.req.json();
        const config = await kv.get("deepsy_config");
        
        if (!config || !config.companyId || !config.campaignId) {
            return c.json({ error: "Assessment service not configured" }, 404);
        }
        
        // Return success with mock message
        return c.json({ 
            data: { 
                message: `Assessment invited initiated for ${email}. Please check your email.` 
            } 
        });
    } catch (e) {
        console.error("Assess Me Error:", e);
        return c.json({ error: String(e) }, 500);
    }
});

// S3 Multi-File Upload for Mobile Scan (Replaces Uploadcare)
app.post("/make-server-772bad1f/s3/upload-multiple", async (c) => {
    try {
        const body = await c.req.parseBody({ all: true });
        const filesInput = body['files'];
        const filesArray = Array.isArray(filesInput) ? filesInput : (filesInput ? [filesInput] : []);
        
        const validFiles = filesArray.filter((f: any) => f && typeof f === 'object' && typeof f.name === 'string');
        
        if (validFiles.length === 0) {
            return c.json({ error: "No files provided" }, 400);
        }

        const uploadResults = [];
        const errors = [];

        for (const file of validFiles) {
            try {
                const { s3Key, url } = await uploadFileToS3(file, 'mobile-scans');
                uploadResults.push({
                    originalName: file.name,
                    s3Key,
                    url,
                    size: file.size,
                    contentType: file.type
                });
            } catch (e) {
                errors.push({ fileName: file.name, error: String(e) });
            }
        }

        // Create a group ID to mimic Uploadcare's group functionality
        const groupId = crypto.randomUUID();
        await kv.set(`s3_upload_group:${groupId}`, {
            files: uploadResults,
            createdAt: new Date().toISOString(),
            errors
        });

        return c.json({
            groupId,
            files: uploadResults,
            errors,
            success: uploadResults.length > 0
        });

    } catch (error) {
        console.error("Multi-file S3 upload error:", error);
        return c.json({ error: String(error) }, 500);
    }
});

// Get S3 Upload Group
app.get("/make-server-772bad1f/s3/upload-group/:groupId", async (c) => {
    try {
        const groupId = c.req.param('groupId');
        const group = await kv.get(`s3_upload_group:${groupId}`);
        
        if (!group) {
            return c.json({ error: "Upload group not found" }, 404);
        }

        return c.json(group);
    } catch (error) {
        console.error("Get upload group error:", error);
        return c.json({ error: String(error) }, 500);
    }
});

// Refresh S3 File URL (when presigned URL expires)
app.get("/make-server-772bad1f/s3/file/:s3Key", async (c) => {
    try {
        const s3Key = decodeURIComponent(c.req.param('s3Key'));
        const { url, metadata } = await getFileFromS3(s3Key);
        
        return c.json({
            url,
            metadata,
            s3Key
        });
    } catch (error) {
        console.error("Get S3 file error:", error);
        return c.json({ error: String(error) }, 500);
    }
});

// List S3 Files by Prefix
app.get("/make-server-772bad1f/s3/files", async (c) => {
    try {
        const prefix = c.req.query('prefix') || '';
        const files = await kv.getByPrefix(`s3_file:${prefix}`);
        
        return c.json({
            files: files || [],
            count: files?.length || 0
        });
    } catch (error) {
        console.error("List S3 files error:", error);
        return c.json({ error: String(error) }, 500);
    }
});

// Scan Sessions
app.post("/make-server-772bad1f/scan-sessions/create", async (c) => {
    try {
        const { userId, examId } = await c.req.json();
        const sessionId = crypto.randomUUID();
        const session = {
            id: sessionId,
            userId,
            examId,
            status: 'pending',
            createdAt: Date.now()
        };
        
        // Expire in 15 minutes (we'll just check createdAt on access)
        await kv.set(`scan_session:${sessionId}`, session);
        
        return c.json({ session_id: sessionId });
    } catch (e) {
        return c.json({ error: String(e) }, 500);
    }
});

app.get("/make-server-772bad1f/scan-sessions/:id/status", async (c) => {
    const id = c.req.param('id');
    const session = await kv.get(`scan_session:${id}`);
    
    if (!session) {
        return c.json({ error: "Session not found" }, 404);
    }
    
    // Check expiry (15 mins)
    if (Date.now() - session.createdAt > 15 * 60 * 1000) {
        return c.json({ error: "Session expired" }, 410);
    }
    
    return c.json(session);
});

app.post("/make-server-772bad1f/scan-sessions/:id/complete", async (c) => {
    const id = c.req.param('id');
    const { uploadcare_group_uuid, s3_group_id } = await c.req.json();
    
    const session = await kv.get(`scan_session:${id}`);
    if (!session) {
        return c.json({ error: "Session not found" }, 404);
    }
    
    session.status = 'completed';
    // Support both legacy Uploadcare and new S3
    if (s3_group_id) {
        session.s3GroupId = s3_group_id;
    }
    if (uploadcare_group_uuid) {
        session.groupUuid = uploadcare_group_uuid;
    }
    
    await kv.set(`scan_session:${id}`, session);
    
    return c.json({ success: true });
});

// OpenAI TTS Endpoint
app.post("/make-server-772bad1f/openai/tts", async (c) => {
    const openAiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openAiKey) return c.json({ error: "OpenAI Key missing" }, 500);

    try {
        const { input, voice } = await c.req.json();

        if (!input) {
            return c.json({ error: "Input text is required" }, 400);
        }

        const response = await fetch("https://api.openai.com/v1/audio/speech", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${openAiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "tts-1",
                input: input,
                voice: voice || "alloy"
            })
        });

        if (!response.ok) {
            const err = await response.text();
            throw new Error(`OpenAI TTS Failed: ${err}`);
        }

        const audioBuffer = await response.arrayBuffer();
        
        return c.body(audioBuffer, 200, {
            "Content-Type": "audio/mpeg"
        });
    } catch (error: any) {
        console.error("TTS Error:", error);
        return c.json({ error: String(error) }, 500);
    }
});

// Focus Together Endpoints

app.post("/make-server-772bad1f/focus/profile", async (c) => {
    try {
        const authHeader = c.req.header('Authorization');
        const token = authHeader?.replace('Bearer ', '');
        const supabase = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        );
        const { data: { user } } = await supabase.auth.getUser(token);
        if (!user) return c.json({ error: "Unauthorized" }, 401);
        
        const { username, avatarUrl } = await c.req.json();
        
        if (!username || username.length < 3) return c.json({ error: "Username too short" }, 400);
        
        const profile = { 
            id: user.id, 
            username, 
            avatarUrl, 
            updatedAt: new Date().toISOString() 
        };
        
        await kv.set(`focus:profile:${user.id}`, profile);
        return c.json({ success: true, profile });
    } catch (e) {
        return c.json({ error: String(e) }, 500);
    }
});

app.get("/make-server-772bad1f/focus/profile/:userId", async (c) => {
    const userId = c.req.param('userId');
    const profile = await kv.get(`focus:profile:${userId}`);
    if (!profile) return c.json({ error: "Profile not found" }, 404);
    return c.json(profile);
});

app.post("/make-server-772bad1f/focus/report", async (c) => {
    try {
         const authHeader = c.req.header('Authorization');
         const token = authHeader?.replace('Bearer ', '');
         const supabase = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
         );
         const { data: { user } } = await supabase.auth.getUser(token);
         if (!user) return c.json({ error: "Unauthorized" }, 401);

         const { targetUserId, reason } = await c.req.json();
         
         const report = {
             reporterId: user.id,
             targetUserId,
             reason,
             timestamp: new Date().toISOString()
         };
         
         const existingReports = await kv.get(`focus:reports:${targetUserId}`) || [];
         existingReports.push(report);
         await kv.set(`focus:reports:${targetUserId}`, existingReports);
         
         if (existingReports.length >= 3) {
             const banUntil = new Date();
             banUntil.setHours(banUntil.getHours() + 24);
             await kv.set(`focus:ban:${targetUserId}`, {
                 bannedUntil: banUntil.toISOString(),
                 reason: "Multiple reports"
             });
         }
         
         return c.json({ success: true });
    } catch (e) {
         return c.json({ error: String(e) }, 500);
    }
});

app.get("/make-server-772bad1f/focus/status", async (c) => {
    try {
         const authHeader = c.req.header('Authorization');
         const token = authHeader?.replace('Bearer ', '');
         const supabase = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
         );
         const { data: { user } } = await supabase.auth.getUser(token);
         if (!user) return c.json({ error: "Unauthorized" }, 401);

         const banData = await kv.get(`focus:ban:${user.id}`);
         if (banData) {
             const now = new Date();
             const bannedUntil = new Date(banData.bannedUntil);
             if (now < bannedUntil) {
                 return c.json({ status: 'banned', bannedUntil });
             } else {
                 await kv.del(`focus:ban:${user.id}`);
             }
         }
         return c.json({ status: 'ok' });
    } catch (e) {
         return c.json({ error: String(e) }, 500);
    }
});

app.post("/make-server-772bad1f/focus/avatar", async (c) => {
    try {
        const body = await c.req.parseBody();
        const file = body['file'];
        if (!file || !(file instanceof File)) return c.json({ error: "No file" }, 400);
        
        const { url } = await uploadFileToS3(file, 'avatars');
        return c.json({ url });
    } catch (e) {
        return c.json({ error: String(e) }, 500);
    }
});

// User Data routes are handled by registerUserRoutes(app)

// Flashcards routes are handled by registerUserRoutes(app)

// Mistakes routes are handled by registerUserRoutes(app)

// Time Stats routes are handled by registerUserRoutes(app)

// POST Opennote Video Generation V2 (Script-based with ChatPDF)
app.post("/make-server-772bad1f/opennote/generate-video-v2", async (c) => {
    const openNoteApiKey = Deno.env.get("OPENNOTE_API_KEY");
    if (!openNoteApiKey) {
        console.error("[Opennote] API key not configured");
        return c.json({ success: false, error: "Opennote API key not configured. Please add your API key." }, 500);
    }
    
    const chatPdfApiKey = Deno.env.get("CHATPDF_API_KEY");
    if (!chatPdfApiKey) {
        console.error("[ChatPDF] API key not configured");
        return c.json({ success: false, error: "ChatPDF API key not configured. Please add your API key." }, 500);
    }

    try {
        const { topic, sourceId } = await c.req.json();
        
        console.log(`[Video Generation] Request received - Topic: ${topic}, SourceId: ${sourceId || 'none'}`);
        
        let context = "";
        let chatPdfSourceId = "";

        // 1. Get Context from ChatPDF document
        if (sourceId) {
            try {
                // First check if we have a ChatPDF source ID mapped
                const existingMap = await kv.get(`chatpdf_map_${sourceId}`);
                if (existingMap) {
                    chatPdfSourceId = existingMap;
                    console.log(`[Video Generation] Found ChatPDF mapping: ${chatPdfSourceId}`);
                    
                    // Query ChatPDF to get comprehensive document content for the video
                    const contextQuery = `Provide a comprehensive summary of the document covering all major topics, concepts, and key information. Include definitions, examples, and important details that would be useful for creating an educational video about "${topic}".`;
                    
                    console.log(`[Video Generation] Querying ChatPDF for document content...`);
                    const { content: chatContent, references } = await chatWithChatPDF(
                        chatPdfSourceId,
                        [{ role: 'user', content: contextQuery }],
                        { referenceSources: true }
                    );
                    
                    // Build context from ChatPDF response
                    if (chatContent) {
                        context = chatContent;
                        console.log(`[Video Generation] Retrieved context from ChatPDF (${context.length} chars)`);
                    }
                    
                    // Add reference content for more detail
                    if (references && Array.isArray(references)) {
                        const refContext = references.slice(0, 5).map((r: any) => 
                            `[Page ${r.page || '?'}] ${r.content || ''}`
                        ).join('\n\n');
                        context = `${context}\n\nDocument Excerpts:\n${refContext}`.slice(0, 15000);
                    }
                } else {
                    console.warn(`[Video Generation] No ChatPDF mapping found for sourceId: ${sourceId}`);
                    // Try to get from cached source text as fallback
                    const data = await kv.get(`source_text_${sourceId}`);
                    if (data && data.text) {
                        context = data.text.slice(0, 15000);
                        console.log(`[Video Generation] Using cached source text (${context.length} chars)`);
                    }
                }
            } catch (e) {
                console.error("[Video Generation] Context retrieval failed:", e);
            }
        }
        
        if (!context) {
            console.log(`[Video Generation] No document context available, using topic-based context`);
            context = `General educational content about ${topic}. This is an introductory overview of the subject.`;
        } else {
            console.log(`[Video Generation] Context ready: ${context.length} characters`);
        }

        // 2. Generate Script based on document content
        const scriptStructure = `
        Today, we're going to go over scalars and vectors. A Scalar is a quantity that is fully described by a single value, called a Magnitude, which is 
        the size or numerical value of a vector quantity, and has no Direction, i.e. The line or path along which something points or moves. 
        These include such quantities such as mass, time, and speed.
        -----
        A Vector is a quantity that has both Magnitude and Direction. Vectors are used to represent physical quantities that require both of these components 
        for a complete description. Vectors can be seen as an arrow in space, in which its length represents its magnitude and the direction the arrow is pointing is its direction. 
        A vector is also commonly described using the tail to head method, where the direction of the vector originates from the tail and goes towards the head of that vector. 
        These include such quantities such as displacement, velocity, and force. Vectors can be denoted with an arrow on top of the variable that is a vector. 
        A noteworthy example is that speed, which is a scalar, shows the same magnitude as velocity, which is a vector, but that speed has no direction, while velocity does.
        -----
        Sometimes, in a problem with many vectors, the vectors will not be aligned with each other, making the problem more tricky to figure out. 
        In physics, Trigonometry is frequently used with vectors to analyze their Components and break them into different directions. This is especially 
        useful when vectors are not aligned with the Standard Axes, x-axis and y-axis, in a coordinate system. The relationship between vectors and trigonometry comes 
        from the need to break a vector into its components or to calculate the magnitude and direction from its components.
        -----
        Let's say we have a vector "a" that is some angle "theta" above the x-axis. The magnitude of this vector is denoted as |a|. Using trigonometry, the vector's horizontal component 
        can be calculated using |a|cos(theta) and the vertical component can be calculated using |y|cos(theta). Using the Pythagorean Theorem among side lengths in a right triangle, 
        it can be derived that the magnitude of a equals the square root of the x component squared plus the y component squared. To find the angle, trigonometric identities are used, 
        which gives theta equals the inverse tangent of the y component over the x component.
        `;

        const prompt = `
            Write an educational video script about "${topic}". 
            
            IMPORTANT: Base the script ENTIRELY on the provided document context below. Use specific facts, definitions, concepts, and examples from the document.
            
            Requirements:
            - Optimized for 1 minute 30 seconds of narration
            - Use '-----' to separate scenes (aim for 4-6 scenes)
            - Educational, clear, and engaging tone
            - Include specific details from the document
            - Follow this structure style: ${scriptStructure}
            
            Document Context:
            ${context}
            
            Return ONLY valid JSON: { "script": "...", "title": "..." }
        `;

        let generatedScript = "";
        let generatedTitle = topic;

        console.log(`[Video Generation] Generating script with ${context.length} chars of context...`);

        // Use ChatPDF if we have the sourceId (for document-based generation)
        if (chatPdfSourceId) {
            console.log(`[Video Generation] Using ChatPDF for script generation...`);
            try {
                const chatRes = await fetch("https://api.chatpdf.com/v1/chats/message", {
                method: "POST",
                headers: { 
                    "x-api-key": chatPdfApiKey,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    sourceId: chatPdfSourceId,
                    messages: [
                        { role: "user", content: prompt }
                    ]
                })
            });
            
            if (chatRes.ok) {
                const chatData = await chatRes.json();
                const text = chatData.content;
                console.log(`[Video Generation] ChatPDF response received (${text.length} chars)`);
                
                // Try to extract JSON
                const jsonMatch = text.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    try {
                        const parsed = JSON.parse(jsonMatch[0]);
                        generatedScript = parsed.script;
                        generatedTitle = parsed.title || topic;
                        console.log(`[Video Generation] Script extracted successfully`);
                    } catch (e) { 
                        console.warn("[Video Generation] Failed to parse JSON, using raw text");
                        generatedScript = text; 
                    }
                } else {
                    generatedScript = text;
                }
            } else {
                console.error(`[Video Generation] ChatPDF request failed: ${chatRes.status}`);
            }
            } catch (chatErr) {
                console.error("[Video Generation] ChatPDF script generation failed:", chatErr);
            }
        }
        
        // Fallback to OpenAI if script is still empty
        if (!generatedScript) {
             console.log(`[Video Generation] Falling back to OpenAI for script generation...`);
             const openAiKey = Deno.env.get("OPENAI_API_KEY");
             if (openAiKey) {
                 try {
                     const res = await fetch("https://api.openai.com/v1/chat/completions", {
                        method: "POST",
                        headers: {
                            "Authorization": `Bearer ${openAiKey}`,
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            model: "gpt-4o-mini",
                            messages: [
                                { role: "system", content: "You are an expert educational script writer. Create engaging video scripts based on provided document content. Output valid JSON." },
                                { role: "user", content: prompt }
                            ],
                            response_format: { type: "json_object" }
                        })
                    });
                    
                    if (res.ok) {
                        const data = await res.json();
                        const content = JSON.parse(data.choices[0].message.content);
                        generatedScript = content.script;
                        generatedTitle = content.title || topic;
                        console.log(`[Video Generation] OpenAI script generated successfully`);
                    } else {
                        console.error(`[Video Generation] OpenAI request failed: ${res.status}`);
                    }
                 } catch (openAiErr) {
                     console.error("[Video Generation] OpenAI script generation failed:", openAiErr);
                 }
             } else {
                 console.error("[Video Generation] No OpenAI API key available for fallback");
             }
        }

        if (!generatedScript) {
            console.error("[Video Generation] ❌ Failed to generate script via all methods");
            console.error("[Video Generation] Context info:", {
                topic,
                sourceId,
                chatPdfSourceId,
                contextLength: context.length,
                hasOpenAI: !!Deno.env.get("OPENAI_API_KEY"),
                hasChatPDF: !!chatPdfApiKey
            });
            return c.json({ 
                success: false, 
                error: "Failed to generate video script. Both ChatPDF and OpenAI script generation failed. Please check API keys and try again.",
                details: "Script generation returned empty result from both ChatPDF and OpenAI fallback"
            }, 500);
        }
        
        console.log(`[Video Generation] Script ready (${generatedScript.length} chars). Sending to OpenNote...`);

        // 3. Call Opennote to create video
        const client = new OpennoteClient(openNoteApiKey);
        let videoResponse;

        try {
             console.log(`[Video Generation] Creating video with Opennote...`);
             console.log(`[Video Generation] - Script length: ${generatedScript.length} chars`);
             console.log(`[Video Generation] - Title: "${generatedTitle}"`);
             console.log(`[Video Generation] - Script preview: ${generatedScript.substring(0, 150)}...`);
             
             videoResponse = await client.video.create({
                script: generatedScript,
                upload_to_s3: true,
                title: generatedTitle
            });
            
            console.log(`[Video Generation] Raw API response:`, videoResponse);
            
            // Check response.success as per official SDK
            if (!videoResponse.success || !videoResponse.video_id) {
                console.error(`[Video Generation] ❌ Script method failed. Response:`, videoResponse);
                const errorDetail = videoResponse.message || videoResponse.error || JSON.stringify(videoResponse);
                throw new Error(`Opennote API rejected video creation: ${errorDetail}`);
            }
            
            console.log(`[Video Generation] ✅ Video creation initiated. Video ID: ${videoResponse.video_id}`);
        } catch (apiError) {
             console.warn("[Video Generation] ⚠️ Script method failed, trying fallback (messages format)...");
             console.error("[Video Generation] Script method error:", apiError);
             
             // Fallback: Embed script in messages
             console.log(`[Video Generation] Fallback request payload: messages format with ${generatedScript.length} char script`);
             
             videoResponse = await client.video.create({
                messages: [{
                    role: 'user',
                    content: `Create an educational video with this script:\n\n${generatedScript}`
                }],
                model: "picasso",
                upload_to_s3: true,
                include_sources: true,
                search_for: generatedTitle.slice(0, 50),
                title: generatedTitle
            });
            console.log(`[Video Generation] Fallback method response:`, videoResponse);
            
            // Check response.success as per official SDK
            if (!videoResponse.success || !videoResponse.video_id) {
                console.error(`[Video Generation] ❌ Fallback method also failed. Response:`, videoResponse);
                const errorDetail = videoResponse.message || videoResponse.error || JSON.stringify(videoResponse);
                throw new Error(`Opennote API rejected video creation (fallback method): ${errorDetail}`);
            }
            
            console.log(`[Video Generation] ✅ Fallback succeeded! Video ID: ${videoResponse.video_id}`);
        }
        
        console.log(`[Video Generation] Success! Video ID: ${videoResponse.video_id}`);
        return c.json({ success: true, video_id: videoResponse.video_id, title: generatedTitle });

    } catch (e: any) {
        console.error("[Video Generation] Fatal error:", e);
        
        // Provide more helpful error messages based on error type
        let errorMessage = e.message || String(e);
        let details = String(e);
        
        if (e.message?.includes('connection failed after') || 
            e.message?.includes('Connection timed out') ||
            e.message?.includes('ETIMEDOUT')) {
            errorMessage = "Unable to connect to Opennote API. The service may be temporarily unavailable. Please try again in a few minutes.";
        } else if (e.message?.includes('API failed: 401') || e.message?.includes('Unauthorized')) {
            errorMessage = "Opennote API key is invalid or expired. Please check your API key configuration.";
        } else if (e.message?.includes('API failed: 429')) {
            errorMessage = "Opennote API rate limit exceeded. Please try again later.";
        } else if (e.message?.includes('Failed to generate video script') || 
                   e.message?.includes('Script generation returned empty')) {
            errorMessage = "Could not generate video script. This may be due to missing ChatPDF/OpenAI API keys or invalid source content.";
            details = `${details}\n\nChecklist:\n- Verify ChatPDF API key is configured\n- Verify OpenAI API key is configured\n- Ensure source document contains valid content\n- Check that sourceId is valid`;
        } else if (e.message?.includes('Opennote API rejected')) {
            errorMessage = `Opennote API rejected the video creation request. ${e.message}`;
        } else if (e.message?.includes('Network error')) {
            errorMessage = `Network connectivity issue: ${e.message}`;
        }
        
        console.error("[Video Generation] Returning error to client:", { errorMessage, details });
        return c.json({ success: false, error: errorMessage, details: details }, 500);
    }
});

// GET Diagnostic endpoint for video generation pipeline
app.get("/make-server-772bad1f/opennote/diagnostics", async (c) => {
    const diagnostics = {
        timestamp: new Date().toISOString(),
        api_keys: {
            opennote: !!Deno.env.get("OPENNOTE_API_KEY"),
            chatpdf: !!Deno.env.get("CHATPDF_API_KEY"),
            openai: !!Deno.env.get("OPENAI_API_KEY")
        },
        services: {
            opennote_api: "unknown",
            chatpdf_api: "unknown",
            openai_api: "unknown"
        }
    };

    // Test Opennote connectivity
    if (diagnostics.api_keys.opennote) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);
            
            await fetch("https://api.opennote.me/v1/video", {
                method: "OPTIONS",
                headers: { 'Authorization': `Bearer ${Deno.env.get("OPENNOTE_API_KEY")}` },
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            diagnostics.services.opennote_api = "reachable";
        } catch (e: any) {
            diagnostics.services.opennote_api = e.name === 'AbortError' ? "timeout" : "unreachable";
        }
    } else {
        diagnostics.services.opennote_api = "no_api_key";
    }

    // Test ChatPDF connectivity
    if (diagnostics.api_keys.chatpdf) {
        try {
            const res = await fetch("https://api.chatpdf.com/v1/sources", {
                method: "GET",
                headers: { 'x-api-key': Deno.env.get("CHATPDF_API_KEY")! }
            });
            diagnostics.services.chatpdf_api = res.ok ? "reachable" : `error_${res.status}`;
        } catch (e) {
            diagnostics.services.chatpdf_api = "unreachable";
        }
    } else {
        diagnostics.services.chatpdf_api = "no_api_key";
    }

    // Test OpenAI connectivity
    if (diagnostics.api_keys.openai) {
        try {
            const res = await fetch("https://api.openai.com/v1/models", {
                method: "GET",
                headers: { 'Authorization': `Bearer ${Deno.env.get("OPENAI_API_KEY")}` }
            });
            diagnostics.services.openai_api = res.ok ? "reachable" : `error_${res.status}`;
        } catch (e) {
            diagnostics.services.openai_api = "unreachable";
        }
    } else {
        diagnostics.services.openai_api = "no_api_key";
    }

    return c.json(diagnostics);
});

app.post("/make-server-772bad1f/chatpdf/generate-questions", async (c) => {
    const chatPdfApiKey = Deno.env.get("CHATPDF_API_KEY");
    if (!chatPdfApiKey) return c.json({ error: "ChatPDF API Key not configured" }, 500);

    try {
        const body = await c.req.parseBody();
        const file = body['file'];
        let sourceId = body['sourceId'];

        if (!sourceId && (!file || !(file instanceof File))) {
             return c.json({ error: "No file or sourceId provided" }, 400);
        }

        if (file && file instanceof File) {
             sourceId = await uploadToChatPDF(file);
        }

        const prompt = `
            Generate 5-10 study questions based on this document.
            For each question, provide the answer.
            
            Return ONLY valid JSON:
            {
                "questions": [
                    {
                        "question": "Question text...",
                        "answer": "Answer text..."
                    }
                ]
            }
        `;

        const { content } = await chatWithChatPDF(sourceId as string, [{ role: 'user', content: prompt }]);
        
        let questions = [];
        try {
            // cleanup markdown code blocks if present
            let jsonStr = content.trim();
            if (jsonStr.startsWith("```json")) {
                jsonStr = jsonStr.replace(/^```json\s*/, "").replace(/\\s*```$/, "");
            } else if (jsonStr.startsWith("```")) {
                jsonStr = jsonStr.replace(/^```\s*/, "").replace(/\\s*```$/, "");
            }
            const parsed = JSON.parse(jsonStr);
            questions = parsed.questions || [];
        } catch (e) {
            console.warn("Failed to parse JSON from ChatPDF", e);
        }

        return c.json({ questions, sourceId });
    } catch (e) {
        console.error("Generate Questions Error:", e);
        return c.json({ error: String(e) }, 500);
    }
});

Deno.serve(app.fetch);