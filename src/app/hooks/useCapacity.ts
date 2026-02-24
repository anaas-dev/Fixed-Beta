import { useState, useEffect, useCallback, useRef } from 'react';
import { computeCapacity, CapacityConfig, ChronotypeType, WellbeingScores } from '../utils/capacity-engine';
import { auth } from '../utils/auth';
import { useUserPreferences } from '../context/UserPreferencesContext';

const STORAGE_KEY_MOOD = 'daily_mood_logs';

export function useCapacity() {
  const [config, setConfig] = useState<CapacityConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const { preferences } = useUserPreferences();
  const hasInitialized = useRef(false);

  const refreshCapacity = useCallback(async (): Promise<CapacityConfig | null> => {
    setLoading(true);
    let result: CapacityConfig | null = null;
    try {
      // 0. Check for Preferred Time Slot
      const now = new Date();
      const currentDay = now.getDay(); // 0-6 (Sun-Sat)
      const currentHour = now.getHours();
      const currentMin = now.getMinutes();
      const currentTimeVal = currentHour + (currentMin / 60);

      // Access fresh preferences directly to avoid stale closure
      const currentPrefs = preferences;
      const isPreferredTime = currentPrefs.preferredStudyHours?.some(slot => {
           if (slot.day !== currentDay) return false;
           
           const [startH, startM] = slot.start.split(':').map(Number);
           const [endH, endM] = slot.end.split(':').map(Number);
           
           const startVal = startH + (startM / 60);
           const endVal = endH + (endM / 60);
           
           return currentTimeVal >= startVal && currentTimeVal < endVal;
      }) || false;

      // 1. Fetch Chronotype
      let chronotype: ChronotypeType = 'UNKNOWN';
      try {
        const user = await auth.getUser();
        // Check metadata first
        const metaType = user?.user_metadata?.chronotype?.animal; // "Lion", "Bear", "Wolf"
        if (metaType) {
            const normalized = metaType.toUpperCase();
            if (['LION', 'BEAR', 'WOLF'].includes(normalized)) {
                chronotype = normalized as ChronotypeType;
            }
        } else {
             // Fallback: Check local storage for assessment result if not in metadata
             // Not implemented here to keep it simple, defaulting to UNKNOWN if not in metadata
        }
      } catch (e) {
        console.warn("Failed to fetch user chronotype", e);
      }

      // 2. Fetch Wellbeing (Local Storage)
      // Default to "Okay" (60/100) if no data
      let scores: WellbeingScores = {
        energy: 60,
        focus: 60,
        calmness: 60
      };

      try {
        const logsStr = localStorage.getItem(STORAGE_KEY_MOOD);
        if (logsStr) {
            const logs = JSON.parse(logsStr);
            if (Array.isArray(logs) && logs.length > 0) {
                // Get most recent log
                // Sort by date desc just in case
                const sorted = logs.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
                const latest = sorted[0];
                
                // Check if it's from today or very recent (within 24h)
                const logDate = new Date(latest.date);
                const now = new Date();
                const diffHours = (now.getTime() - logDate.getTime()) / (1000 * 60 * 60);

                if (diffHours < 24) {
                    // Convert 1-5 scale to 0-100
                    scores = {
                        energy: (latest.energy || 3) * 20,
                        focus: (latest.focus || 3) * 20,
                        calmness: (latest.calm || 3) * 20
                    };
                }
            }
        }
      } catch (e) {
        console.warn("Failed to parse mood logs", e);
      }

      // 3. Compute
      const calculated = computeCapacity(scores, chronotype, new Date(), isPreferredTime);
      setConfig(calculated);
      result = calculated;

    } catch (err) {
      console.error("Capacity Engine Failed", err);
      // Fail-safe default
      const fallback: CapacityConfig = {
        mode: 'MEDIUM',
        focusDuration: 30,
        nudge: "Ready to practice.",
        interactionConfig: {
            scaffolding: 'NORMAL',
            hintsVisible: false,
            formats: 'MIXED'
        },
        musicConfig: {
            enabled: true,
            intent: 'FLOW',
            type: 'AMBIENT',
            profileId: 'music-flow-ambient-unknown'
        }
      };
      setConfig(fallback);
      result = fallback;
    } finally {
      setLoading(false);
    }
    return result;
  }, [preferences]);

  // Initial load - only run once on mount to prevent infinite loops
  useEffect(() => {
    if (!hasInitialized.current) {
      hasInitialized.current = true;
      refreshCapacity();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty array - only run on mount

  return { config, loading, refreshCapacity };
}
