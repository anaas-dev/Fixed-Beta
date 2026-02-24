
// Access environment variables with fallbacks for development/legacy support
const env = (import.meta && import.meta.env) || {};

export const projectId = env.VITE_SUPABASE_PROJECT_ID || "kcsderzglwsjuoonvdqr";
export const publicAnonKey = env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtjc2RlcnpnbHdzanVvb252ZHFyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY2NTEyMTQsImV4cCI6MjA4MjIyNzIxNH0.WmGl8gVulr6Lx93WY3Ex_tluKLWjxPBthG4mNIuSv5g";

// Construct Supabase URL from env or fallback to project ID construction
export const supabaseUrl = env.VITE_SUPABASE_URL || `https://${projectId}.supabase.co`;

// Function slug for specific backend functions
export const functionSlug = env.VITE_SUPABASE_FUNCTION_SLUG || "make-server-772bad1f";

// Helper for function base URL to avoid repetition
export const supabaseFunctionsUrl = `${supabaseUrl}/functions/v1/${functionSlug}`;
