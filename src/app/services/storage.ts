import { projectId, publicAnonKey } from '@/utils/supabase/info';
import { auth } from '../utils/auth';
import { checkBackendHealth } from './healthCheck';

const BASE_URL = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;

// Track if we've already warned about backend issues this session
let hasWarnedAboutBackend = false;
let isCheckingHealth = false;

// Helper for authenticated fetch with retry
const fetchAuth = async (path: string, options: RequestInit = {}, retries = 2) => {
    // Perform health check on first request (non-blocking)
    if (!isCheckingHealth && !hasWarnedAboutBackend) {
        isCheckingHealth = true;
        // Run health check in background without blocking
        checkBackendHealth().then(healthy => {
            if (!healthy) {
                console.info('📡 Backend is warming up or unreachable. Using cached data for now.');
                hasWarnedAboutBackend = true;
            } else {
                console.info('✅ Backend is healthy and ready.');
            }
        }).catch(() => {
            // Ignore health check errors
        });
    }
    
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const token = await auth.getToken();
            if (!token) {
                if (!hasWarnedAboutBackend) {
                    console.info('💾 Using local storage (offline mode). Sign in to sync your data across devices.');
                    hasWarnedAboutBackend = true;
                }
                return null;
            }
            
            const res = await fetch(`${BASE_URL}${path}`, {
                ...options,
                mode: 'cors', // Ensure CORS mode
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${publicAnonKey}`,
                    'X-User-Token': token,
                    ...options.headers
                }
            });
            
            if (res.status === 401) {
                if (!hasWarnedAboutBackend) {
                    console.info('🔑 Session expired. Using local storage until you sign in again.');
                    hasWarnedAboutBackend = true;
                }
                return null;
            }
            
            if (!res.ok) {
                if (attempt < retries) {
                    // Retry after a short delay
                    await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
                    continue;
                }
                if (!hasWarnedAboutBackend) {
                    console.info(`💾 Backend temporarily unavailable (${res.status}). Using local storage.`);
                    hasWarnedAboutBackend = true;
                }
                return null;
            }
            
            // For void returns or empty bodies
            const text = await res.text();
            return text ? JSON.parse(text) : null;
        } catch (e) {
            // Handle abort errors gracefully
            if (e instanceof Error && e.name === 'AbortError') {
                if (!hasWarnedAboutBackend) {
                    console.info(`⏱️ Backend request timed out. Server may be cold-starting. Using cached data.`);
                    hasWarnedAboutBackend = true;
                }
                return null;
            }
            
            if (attempt < retries) {
                // Retry after a short delay
                await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
                continue;
            }
            
            // Only warn once per session
            if (!hasWarnedAboutBackend) {
                console.info(`📡 Backend connection issue for ${path}. Using cached data. This is normal on first load.`);
                hasWarnedAboutBackend = true;
            }
            return null;
        }
    }
    return null;
};

export const storage = {
    // --- Periods ---
    getPeriods: async () => {
        let periods = [];
        const data = await fetchAuth('/user-data');
        
        if (data && data.periods) {
            periods = data.periods;
            localStorage.setItem('cached_periods', JSON.stringify(periods));
        } else {
            const cached = localStorage.getItem('cached_periods');
            if (cached) {
                try {
                    periods = JSON.parse(cached);
                } catch (e) {
                    console.error("Failed to parse cached periods", e);
                }
            }
        }

        return periods.map((p: any) => ({
            ...p,
            startDate: new Date(p.startDate),
            endDate: new Date(p.endDate)
        }));
    },
    savePeriods: async (periods: any[]) => {
        localStorage.setItem('cached_periods', JSON.stringify(periods));
        return fetchAuth('/user-data', {
            method: 'POST',
            body: JSON.stringify({ periods })
        });
    },

    // --- Subjects ---
    getSubjects: async () => {
         const data = await fetchAuth('/user-data');
         if (data && data.subjects) {
             localStorage.setItem('cached_subjects', JSON.stringify(data.subjects));
             return data.subjects;
         }
         
         const cached = localStorage.getItem('cached_subjects');
         return cached ? JSON.parse(cached) : [];
    },
    saveSubjects: async (subjects: any[]) => {
        localStorage.setItem('cached_subjects', JSON.stringify(subjects));
        return fetchAuth('/user-data', {
            method: 'POST',
            body: JSON.stringify({ subjects })
        });
    },

    // --- Courses ---
    getCourses: async () => {
         const data = await fetchAuth('/user-data');
         if (data && data.courses) {
             localStorage.setItem('cached_courses', JSON.stringify(data.courses));
             return data.courses;
         }
         
         const cached = localStorage.getItem('cached_courses');
         return cached ? JSON.parse(cached) : [];
    },
    saveCourses: async (courses: any[]) => {
        // Sanitize courses to remove File objects before saving to localStorage/Backend
        const sanitized = courses.map(c => ({
            ...c,
            documents: c.documents?.map((d: any) => {
                const { file, ...rest } = d; // Remove file object
                return rest;
            })
        }));
        
        localStorage.setItem('cached_courses', JSON.stringify(sanitized));
        return fetchAuth('/user-data', {
            method: 'POST',
            body: JSON.stringify({ courses: sanitized })
        });
    },
    
    // --- Tasks ---
    getTasks: async () => {
         const data = await fetchAuth('/user-data');
         if (data && data.matrixTasks) {
             localStorage.setItem('cached_tasks', JSON.stringify(data.matrixTasks));
             return data.matrixTasks;
         }
         
         const cached = localStorage.getItem('cached_tasks');
         return cached ? JSON.parse(cached) : [];
    },
    saveTasks: async (tasks: any[]) => {
        localStorage.setItem('cached_tasks', JSON.stringify(tasks));
        return fetchAuth('/user-data', {
             method: 'POST',
             body: JSON.stringify({ matrixTasks: tasks })
        });
    },

    // --- Settings ---
    getSettings: async () => {
        const data = await fetchAuth('/settings');
        if (data) {
            localStorage.setItem('cached_settings', JSON.stringify(data));
            return data;
        }
        const cached = localStorage.getItem('cached_settings');
        return cached ? JSON.parse(cached) : {};
    },
    saveSettings: async (preferences: any) => {
        localStorage.setItem('cached_settings', JSON.stringify(preferences));
        return fetchAuth('/settings', {
            method: 'POST',
            body: JSON.stringify(preferences)
        });
    },

    // --- Flashcards ---
    getDecks: async () => {
        const data = await fetchAuth('/flashcards');
        if (Array.isArray(data)) {
            localStorage.setItem('cached_decks', JSON.stringify(data));
            return data;
        }
        const cached = localStorage.getItem('cached_decks');
        return cached ? JSON.parse(cached) : [];
    },
    saveDecks: async (decks: any[]) => {
        localStorage.setItem('cached_decks', JSON.stringify(decks));
        return fetchAuth('/flashcards', {
            method: 'POST',
            body: JSON.stringify(decks)
        });
    },
    
    // --- Mistakes ---
    getMistakes: async () => {
        const data = await fetchAuth('/mistakes');
        if (Array.isArray(data)) {
            const parsed = data.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) }));
            localStorage.setItem('cached_mistakes', JSON.stringify(data)); // Save raw data from backend (strings for dates)
            return parsed;
        }
        
        const cached = localStorage.getItem('cached_mistakes');
        if (cached) {
            try {
                const raw = JSON.parse(cached);
                return raw.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) }));
            } catch (e) { console.error(e); }
        }
        return [];
    },
    saveMistakes: async (mistakes: any[]) => {
        // We save the objects with Date objects to localStorage, which JSON.stringify converts to ISO strings
        // This matches what the backend expects and returns
        localStorage.setItem('cached_mistakes', JSON.stringify(mistakes));
        return fetchAuth('/mistakes', {
            method: 'POST',
            body: JSON.stringify(mistakes)
        });
    },

    // --- Schedule ---
    getSchedule: async () => {
        const data = await fetchAuth('/schedule');
        if (Array.isArray(data)) {
            localStorage.setItem('cached_schedule', JSON.stringify(data));
            return data;
        }
        const cached = localStorage.getItem('cached_schedule');
        return cached ? JSON.parse(cached) : [];
    },
    saveSchedule: async (schedule: any[]) => {
        localStorage.setItem('cached_schedule', JSON.stringify(schedule));
        return fetchAuth('/schedule', {
            method: 'POST',
            body: JSON.stringify(schedule)
        });
    },

    // --- Time Stats ---
    getTimeStats: async () => {
        const data = await fetchAuth('/time-stats');
        if (data) {
            localStorage.setItem('cached_time_stats', JSON.stringify(data));
            return data;
        }
        const cached = localStorage.getItem('cached_time_stats');
        return cached ? JSON.parse(cached) : {};
    },
    saveTimeStats: async (stats: any) => {
        localStorage.setItem('cached_time_stats', JSON.stringify(stats));
        return fetchAuth('/time-stats', {
            method: 'POST',
            body: JSON.stringify(stats)
        });
    },

    // --- Practice Bank ---
    getPracticeBank: async () => {
        const data = await fetchAuth('/practice-bank');
        if (data) {
            localStorage.setItem('cached_practice_bank', JSON.stringify(data));
            return data;
        }
        const cached = localStorage.getItem('cached_practice_bank');
        return cached ? JSON.parse(cached) : {};
    },
    savePracticeBank: async (bank: any) => {
        localStorage.setItem('cached_practice_bank', JSON.stringify(bank));
        // We use patch to send the full bank (which acts as a merge/overwrite if keys exist)
        // But to truly "save" (overwrite), we rely on the backend merge. 
        // If we want to delete, we'd need a different endpoint or logic.
        // For now, assume additive updates.
        return fetchAuth('/practice-bank', {
            method: 'POST',
            body: JSON.stringify(bank)
        });
    },
    
    patchPracticeBank: async (patch: any) => {
        // Only sends to backend, doesn't update local cache (handled by context)
        return fetchAuth('/practice-bank', {
            method: 'POST',
            body: JSON.stringify(patch)
        });
    },

    // --- Memory Engine ---
    getMemoryState: async () => {
        const data = await fetchAuth('/memory-state');
        if (data) {
            if (data.items) localStorage.setItem('gs_memory_engine_items_v2', JSON.stringify(data.items));
            if (data.config) localStorage.setItem('gs_memory_path_config_v1', JSON.stringify(data.config));
            return data;
        }
        // Fallback to local
        const items = localStorage.getItem('gs_memory_engine_items_v2');
        const config = localStorage.getItem('gs_memory_path_config_v1');
        return {
            items: items ? JSON.parse(items) : {},
            config: config ? JSON.parse(config) : {} // Will fallback to default in context if empty
        };
    },
    saveMemoryState: async (state: { items?: any, config?: any }) => {
        if (state.items) localStorage.setItem('gs_memory_engine_items_v2', JSON.stringify(state.items));
        if (state.config) localStorage.setItem('gs_memory_path_config_v1', JSON.stringify(state.config));
        
        return fetchAuth('/memory-state', {
            method: 'POST',
            body: JSON.stringify(state)
        });
    }
};
