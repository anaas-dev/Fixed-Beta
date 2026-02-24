import React, { createContext, useContext, useState, useEffect } from 'react';

interface UserPreferences {
  autoStartPomodoro: boolean;
  autoLaunchFocusSession: boolean;
  autoLaunchFocusSessionMode: 'silent' | 'talk' | 'camera' | 'live';
  defaultPomodoroDuration: number; // in minutes
  practiceEnvironment: 'Home' | 'Library';
  practiceStrategy: 'interleaved' | 'subject_based';
  selectedSubjectId?: string;
  autoStartFocusMusic: boolean;
  focusMusicMood: number; // 0 (Motivation) to 100 (Focus)
  chronotype?: 'lion' | 'bear' | 'wolf' | 'dolphin';
  enableChronotypeAutomation: boolean;
  preferredStudyHours: { day: number; start: string; end: string }[]; // day: 0-6 (Sun-Sat), start/end: "HH:MM"
}

interface UserPreferencesContextType {
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  setPracticeEnvironment: (env: 'Home' | 'Library') => void;
  addPreferredStudyHour: (slot: { day: number; start: string; end: string }) => void;
  removePreferredStudyHour: (index: number) => void;
}

const UserPreferencesContext = createContext<UserPreferencesContextType | undefined>(undefined);

const LS_KEY = 'gs_user_preferences_v1';

const DEFAULT_PREFERENCES: UserPreferences = {
  autoStartPomodoro: false,
  autoLaunchFocusSession: false,
  autoLaunchFocusSessionMode: 'silent',
  defaultPomodoroDuration: 25,
  practiceEnvironment: 'Home',
  practiceStrategy: 'interleaved',
  autoStartFocusMusic: false,
  focusMusicMood: 50,
  enableChronotypeAutomation: false,
  preferredStudyHours: [],
};

import { storage } from '../services/storage';
import { supabase } from '../utils/supabaseClient';

export function UserPreferencesProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<UserPreferences>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(LS_KEY);
      if (stored) {
        try {
          return { ...DEFAULT_PREFERENCES, ...JSON.parse(stored) };
        } catch (e) {
          console.error("Failed to parse user preferences", e);
        }
      }
    }
    return DEFAULT_PREFERENCES;
  });

  // Load from DB on mount
  useEffect(() => {
      // Load settings from KV store
      storage.getSettings().then(data => {
          if (data && data.preferences) {
              setPreferences(prev => ({ ...prev, ...data.preferences }));
          }
      });

      // Load Chronotype from Auth Metadata (Assessment Source of Truth)
      supabase.auth.getUser().then(({ data: { user } }) => {
          if (user?.user_metadata?.animalChronotype) {
              const discovered = user.user_metadata.animalChronotype.toLowerCase() as 'lion' | 'bear' | 'wolf' | 'dolphin';
              if (['lion', 'bear', 'wolf', 'dolphin'].includes(discovered)) {
                   setPreferences(prev => {
                       // Only update if different or if automation is enabled but type is missing
                       if (prev.chronotype !== discovered) {
                           return { ...prev, chronotype: discovered };
                       }
                       return prev;
                   });
              }
          }
      });
  }, []);

  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(preferences));
    // Sync to DB (debounced to prevent excessive calls)
    const timer = setTimeout(() => {
      storage.saveSettings(preferences);
    }, 1000);
    return () => clearTimeout(timer);
  }, [preferences]);

  const updatePreferences = (patch: Partial<UserPreferences>) => {
    setPreferences(prev => ({ ...prev, ...patch }));
  };

  const setPracticeEnvironment = (env: 'Home' | 'Library') => {
      updatePreferences({ practiceEnvironment: env });
  };

  const addPreferredStudyHour = (slot: { day: number; start: string; end: string }) => {
      setPreferences(prev => ({
          ...prev,
          preferredStudyHours: [...(prev.preferredStudyHours || []), slot]
      }));
  };

  const removePreferredStudyHour = (index: number) => {
      setPreferences(prev => ({
          ...prev,
          preferredStudyHours: (prev.preferredStudyHours || []).filter((_, i) => i !== index)
      }));
  };

  return (
    <UserPreferencesContext.Provider value={{ preferences, updatePreferences, setPracticeEnvironment, addPreferredStudyHour, removePreferredStudyHour }}>
      {children}
    </UserPreferencesContext.Provider>
  );
}

export function useUserPreferences() {
  const context = useContext(UserPreferencesContext);
  if (context === undefined) {
    throw new Error('useUserPreferences must be used within a UserPreferencesProvider');
  }
  return context;
}
