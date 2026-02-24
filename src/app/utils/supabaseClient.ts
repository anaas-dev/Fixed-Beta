import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from '@/utils/supabase/info';

const supabaseUrl = `https://${projectId}.supabase.co`;

// Check if Supabase credentials are configured
const hasValidCredentials = projectId && publicAnonKey && projectId.trim() !== '' && publicAnonKey.trim() !== '';

let supabaseInstance: SupabaseClient;

if (hasValidCredentials) {
  supabaseInstance = createClient(supabaseUrl, publicAnonKey);
} else {
  // Create a mock Supabase client for development/demo purposes
  // This uses a valid dummy URL and key format to prevent initialization errors
  const MOCK_URL = 'https://placeholder.supabase.co';
  const MOCK_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsYWNlaG9sZGVyIiwicm9sZSI6ImFub24iLCJpYXQiOjE2NDUxOTI4MDAsImV4cCI6MTk2MDc2ODgwMH0.placeholder';
  supabaseInstance = createClient(MOCK_URL, MOCK_KEY);
}

export const supabase = supabaseInstance;
