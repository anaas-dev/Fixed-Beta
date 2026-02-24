import { storage } from '../services/storage';

export const api = {
    getUserData: async () => {
        try {
            const [periods, subjects, courses, tasks] = await Promise.all([
                storage.getPeriods(),
                storage.getSubjects(),
                storage.getCourses(),
                storage.getTasks()
            ]);
            
            return {
                periods,
                subjects,
                courses,
                matrixTasks: tasks
            };
        } catch (error) {
            console.error("Failed to load user data:", error);
            return null;
        }
    },
    
    // Deprecated: Use granular storage methods instead
    saveUserData: async (data: { periods?: any[], subjects?: any[], courses?: any[], matrixTasks?: any[] }) => {
        console.warn("saveUserData is deprecated. Use storage service directly.");
        // We do NOT implement full sync here to avoid overwriting DB with potentially stale state
        // The App should migrate to granular updates.
        return {};
    },
    
    // Legacy placeholders if needed
    getFlashcards: async () => [], // TODO: Implement DB
    saveFlashcards: async () => {},
    getMistakes: async () => [], // TODO: Implement DB
    saveMistakes: async () => {},
    getTimeStats: async () => {
        const settings = await storage.getSettings();
        return settings.time_stats || {};
    },
    saveTimeStats: async (stats: any) => {
        await storage.saveSettings(undefined, stats);
    }
};
