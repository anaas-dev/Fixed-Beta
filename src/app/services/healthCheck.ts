import { projectId, publicAnonKey } from '@/utils/supabase/info';

const BASE_URL = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;

let backendHealthy: boolean | null = null;
let lastCheckTime = 0;
const HEALTH_CHECK_INTERVAL = 120000; // Check every 2 minutes (reduced frequency)

export async function checkBackendHealth(): Promise<boolean> {
    const now = Date.now();
    
    // Return cached result if checked recently
    if (backendHealthy !== null && now - lastCheckTime < HEALTH_CHECK_INTERVAL) {
        return backendHealthy;
    }
    
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
        
        const res = await fetch(`${BASE_URL}/health`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${publicAnonKey}`,
            },
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        backendHealthy = res.ok;
        lastCheckTime = now;
        
        if (!res.ok) {
            console.warn('Backend health check failed:', res.status);
        }
        
        return backendHealthy;
    } catch (e) {
        // Handle abort errors gracefully
        if (e instanceof Error && e.name === 'AbortError') {
            console.warn('Backend health check timed out (server may be cold-starting)');
            backendHealthy = false;
            lastCheckTime = now;
            return false;
        }
        
        console.warn('Backend health check error:', e instanceof Error ? e.message : String(e));
        backendHealthy = false;
        lastCheckTime = now;
        return false;
    }
}

export function getBackendStatus(): boolean | null {
    return backendHealthy;
}
