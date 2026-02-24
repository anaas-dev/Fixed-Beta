import { supabase } from './supabaseClient';
import { projectId, publicAnonKey } from '@/utils/supabase/info';

// Check if we're in mock mode (no valid Supabase credentials)
const isMockMode = !projectId || !publicAnonKey || projectId.trim() === '' || publicAnonKey.trim() === '';

export const auth = {
  getToken: async () => {
    try {
      if (isMockMode) return null;
      const { data: { session } } = await supabase.auth.getSession();
      return session?.access_token;
    } catch (e) {
      return null;
    }
  },
  
  getUser: async () => {
    try {
      if (isMockMode) return null;
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    } catch (e) {
      return null;
    }
  },

  signIn: async ({ username, password }: { username: string, password: string }) => {
    if (isMockMode) {
      // Mock authentication for demo mode
      // Simulate a successful login with demo user
      const mockUser = {
        id: 'demo-user-id',
        email: username,
        user_metadata: {
          full_name: 'Demo User'
        }
      };
      return { isSignedIn: true, nextStep: null, user: mockUser as any };
    }
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: username,
        password: password
      });
      if (error) throw error;
      return { isSignedIn: true, nextStep: null, user: data.user };
    } catch (error: any) {
      // Handle fetch errors gracefully
      if (error.message?.includes('fetch')) {
        throw new Error('Unable to connect to authentication service. Please check your internet connection.');
      }
      throw error;
    }
  },

  signUp: async ({ username, password, options }: { username: string, password: string, options?: any }) => {
    if (isMockMode) {
      // Mock sign up for demo mode
      const mockUser = {
        id: 'demo-user-id',
        email: username,
        user_metadata: {
          full_name: options?.userAttributes?.full_name || 'Demo User'
        }
      };
      return { isSignUpComplete: true, nextStep: null, user: mockUser as any };
    }
    
    try {
      const { data, error } = await supabase.auth.signUp({
        email: username,
        password: password,
        options: {
          data: options?.userAttributes
        }
      });
      if (error) throw error;
      return { isSignUpComplete: true, nextStep: null, user: data.user };
    } catch (error: any) {
      // Handle fetch errors gracefully
      if (error.message?.includes('fetch')) {
        throw new Error('Unable to connect to authentication service. Please check your internet connection.');
      }
      throw error;
    }
  },

  signOut: async () => {
    if (isMockMode) {
      // Mock sign out for demo mode
      return;
    }
    try {
      await supabase.auth.signOut();
    } catch (e) {
      // Silently fail on sign out errors
    }
  },

  updateUserAttributes: async ({ userAttributes }: { userAttributes: Record<string, string | number | boolean | null> }) => {
    if (isMockMode) {
      // Mock update for demo mode
      return;
    }
    try {
      const { error } = await supabase.auth.updateUser({
        data: userAttributes
      });
      if (error) throw error;
    } catch (error: any) {
      // Handle fetch errors gracefully
      if (error.message?.includes('fetch')) {
        throw new Error('Unable to connect to authentication service. Please check your internet connection.');
      }
      throw error;
    }
  },

  resetPasswordForEmail: async (email: string) => {
    if (isMockMode) {
      // Mock reset for demo mode
      await new Promise(resolve => setTimeout(resolve, 1000));
      return;
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin, // Redirect to root. App.tsx handles PASSWORD_RECOVERY event to show reset screen.
      });
      if (error) throw error;
    } catch (error: any) {
       if (error.message?.includes('fetch')) {
        throw new Error('Unable to connect to authentication service. Please check your internet connection.');
      }
      throw error;
    }
  }
};
