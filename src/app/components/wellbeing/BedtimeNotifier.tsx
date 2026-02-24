import { useEffect, useRef } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'sonner';
import { parse, subMinutes, format, isSameDay } from 'date-fns';
import { Moon } from 'lucide-react';

interface BedtimeNotifierProps {
    onNavigate?: (page: string) => void;
}

export function BedtimeNotifier({ onNavigate }: BedtimeNotifierProps) {
    const preferencesRef = useRef<{
        bedtimeReminder: boolean;
        time: string; // Wake time
    } | null>(null);

    const lastCheckRef = useRef<number>(0);

    useEffect(() => {
        loadPreferences();

        const handleUpdate = () => loadPreferences();
        window.addEventListener('sunriseAlarmUpdated', handleUpdate);

        // Check every minute
        const intervalId = setInterval(checkTime, 60000);
        
        // Initial check after a short delay to ensure prefs loaded
        const timeoutId = setTimeout(checkTime, 5000);

        return () => {
            window.removeEventListener('sunriseAlarmUpdated', handleUpdate);
            clearInterval(intervalId);
            clearTimeout(timeoutId);
        };
    }, []);

    const loadPreferences = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.user_metadata?.sunriseAlarm) {
            preferencesRef.current = {
                bedtimeReminder: user.user_metadata.sunriseAlarm.bedtimeReminder ?? false,
                time: user.user_metadata.sunriseAlarm.time ?? "07:00"
            };
        }
    };

    const checkTime = () => {
        if (!preferencesRef.current?.bedtimeReminder) return;
        
        // Avoid double checking in same minute if interval drifts slightly
        const now = new Date();
        if (Date.now() - lastCheckRef.current < 50000) return; 
        lastCheckRef.current = Date.now();

        const wakeTimeStr = preferencesRef.current.time;
        
        try {
            // Calculate Notification Time
            // Wake Time Date (Today)
            const wakeDate = parse(wakeTimeStr, 'HH:mm', now);
            
            // Bedtime is Wake - 8.5 hours (510 mins)
            // Notification is Bedtime - 30 mins = Wake - 9 hours (540 mins)
            const notificationDate = subMinutes(wakeDate, 540);
            
            const currentHm = format(now, 'HH:mm');
            const targetHm = format(notificationDate, 'HH:mm');

            if (currentHm === targetHm) {
                // Check if already triggered today to prevent duplicate toasts if user reloads
                const lastTriggered = localStorage.getItem('lastBedtimeNotificationDate');
                const todayStr = format(now, 'yyyy-MM-dd');

                if (lastTriggered !== todayStr) {
                    triggerNotification();
                    localStorage.setItem('lastBedtimeNotificationDate', todayStr);
                }
            }
        } catch (e) {
            console.error("Error checking bedtime notification", e);
        }
    };

    const triggerNotification = () => {
        toast("Time to wind down", {
            description: "Your night routine starts in 30 minutes.",
            icon: <Moon className="text-indigo-400" size={18} />,
            duration: 10000,
            action: {
                label: "Start Routine",
                onClick: () => {
                    if (onNavigate) {
                        onNavigate('Wellbeing');
                    }
                }
            }
        });
        
        // Also try system notification if allowed
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification("Time to wind down", {
                body: "Your night routine starts in 30 minutes.",
                icon: "/favicon.ico" // Placeholder
            });
        } else if ('Notification' in window && Notification.permission !== 'denied') {
            Notification.requestPermission();
        }
    };

    return null; // Invisible component
}