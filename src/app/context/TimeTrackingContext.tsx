import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { storage } from '../services/storage';

type LearningType = 'PASSIVE' | 'ACTIVE';

interface TimeLog {
    date: string; // YYYY-MM-DD
    passiveSeconds: number;
    activeSeconds: number;
}

interface TimeTrackingContextType {
    startTracking: (type: LearningType) => void;
    stopTracking: () => void;
    getTodayStats: () => { passiveSeconds: number; activeSeconds: number };
}

const TimeTrackingContext = createContext<TimeTrackingContextType | undefined>(undefined);

export function TimeTrackingProvider({ children }: { children: React.ReactNode }) {
    const [stats, setStats] = useState<Record<string, TimeLog>>({});
    const [isLoaded, setIsLoaded] = useState(false);
    const trackingRef = useRef<{ type: LearningType; startTime: number } | null>(null);
    const intervalRef = useRef<number | null>(null);

    // Load from backend
    useEffect(() => {
        const load = async () => {
             const saved = await storage.getTimeStats();
             if (saved && Object.keys(saved).length > 0) {
                 setStats(saved);
             }
             setIsLoaded(true);
        };
        load();
    }, []);

    // Save to backend (debounced)
    useEffect(() => {
        if (!isLoaded) return;
        const timer = setTimeout(() => {
            storage.saveTimeStats(stats);
        }, 1000); // 1s debounce is fine for 5s intervals
        return () => clearTimeout(timer);
    }, [stats, isLoaded]);

    // Save periodically to prevent data loss
    useEffect(() => {
        const interval = setInterval(() => {
            if (trackingRef.current) {
                // Flush current session to stats without stopping
                const now = Date.now();
                const elapsedSeconds = (now - trackingRef.current.startTime) / 1000;
                
                // Only update if at least 1 second passed
                if (elapsedSeconds >= 1) {
                    updateStats(trackingRef.current.type, elapsedSeconds);
                    trackingRef.current.startTime = now; // Reset start time for next tick
                }
            }
        }, 5000); // Save every 5 seconds

        return () => clearInterval(interval);
    }, [stats]);

    const updateStats = (type: LearningType, seconds: number) => {
        const today = new Date().toISOString().slice(0, 10);
        setStats(prev => {
            const currentDay = prev[today] || { date: today, passiveSeconds: 0, activeSeconds: 0 };
            const nextDay = {
                ...currentDay,
                passiveSeconds: type === 'PASSIVE' ? currentDay.passiveSeconds + seconds : currentDay.passiveSeconds,
                activeSeconds: type === 'ACTIVE' ? currentDay.activeSeconds + seconds : currentDay.activeSeconds
            };
            return { ...prev, [today]: nextDay };
        });
    };


    const startTracking = useCallback((type: LearningType) => {
        // If already tracking, stop first to flush data
        if (trackingRef.current) {
            stopTracking();
        }
        trackingRef.current = { type, startTime: Date.now() };
    }, []);

    const stopTracking = useCallback(() => {
        if (trackingRef.current) {
            const now = Date.now();
            const elapsedSeconds = (now - trackingRef.current.startTime) / 1000;
            updateStats(trackingRef.current.type, elapsedSeconds);
            trackingRef.current = null;
        }
    }, []);

    const getTodayStats = useCallback(() => {
        const today = new Date().toISOString().slice(0, 10);
        const dayStats = stats[today] || { passiveSeconds: 0, activeSeconds: 0 };
        return { passiveSeconds: dayStats.passiveSeconds, activeSeconds: dayStats.activeSeconds };
    }, [stats]);

    return (
        <TimeTrackingContext.Provider value={{ startTracking, stopTracking, getTodayStats }}>
            {children}
        </TimeTrackingContext.Provider>
    );
}

export function useTimeTracking() {
    const context = useContext(TimeTrackingContext);
    if (!context) {
        throw new Error("useTimeTracking must be used within a TimeTrackingProvider");
    }
    return context;
}
