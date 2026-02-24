import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../utils/supabaseClient';
import { toast } from 'sonner';
import { differenceInDays, addDays, parseISO, isAfter } from 'date-fns';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
import { fetchWithRetry } from '../utils/fetchWithRetry';

const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;

export type SubscriptionStatus = 'trial' | 'trial_expired' | 'active';

export type FeatureType = 
    | 'create_course' 
    | 'regenerate' 
    | 'advanced_practice' 
    | 'long_term_memory'
    | 'wellbeing_tools';

interface SubscriptionContextType {
    status: SubscriptionStatus;
    trialEndDate: Date | null;
    daysRemaining: number;
    coursesCreatedCount: number;
    incrementCourseCount: (amount?: number) => void;
    checkAccess: (feature: FeatureType) => boolean;
    isPaywallOpen: boolean;
    setPaywallOpen: (open: boolean) => void;
    paywallReason: FeatureType | null;
    upgrade: () => void;
    isUpgrading: boolean;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
    // 🎯 TEST MODE: Pro access enabled for development/testing
    // To disable test mode and re-enable paywall, change 'active' to 'trial' below
    const TEST_MODE = true;
    const [status, setStatus] = useState<SubscriptionStatus>(TEST_MODE ? 'active' : 'trial');
    const [trialStartDate, setTrialStartDate] = useState<Date | null>(null);
    const [coursesCreatedCount, setCoursesCreatedCount] = useState(0);
    const [isPaywallOpen, setPaywallOpen] = useState(false);
    const [paywallReason, setPaywallReason] = useState<FeatureType | null>(null);
    const [isUpgrading, setIsUpgrading] = useState(false);
    const [stripeKey, setStripeKey] = useState<string | null>(null);

    // Initialize state
    useEffect(() => {
        const loadState = async () => {
            // 🎯 TEST MODE: Always set to 'active' for testing
            const { data: { user } } = await supabase.auth.getUser();
            
            let startDate = new Date();
            let count = 0;
            let subStatus: SubscriptionStatus = 'active'; // Changed from 'trial' to 'active'

            if (user?.user_metadata) {
                if (user.user_metadata.trialStartDate) {
                    startDate = parseISO(user.user_metadata.trialStartDate);
                } else {
                    // If no start date in metadata, set it now
                    const now = new Date().toISOString();
                    await supabase.auth.updateUser({ data: { trialStartDate: now } });
                }

                if (typeof user.user_metadata.coursesCreatedCount === 'number') {
                    count = user.user_metadata.coursesCreatedCount;
                }

                if (user.user_metadata.subscriptionStatus) {
                    subStatus = user.user_metadata.subscriptionStatus;
                }
            } else {
                // Fallback to localStorage for guest/unauthenticated or initial load
                const localStart = localStorage.getItem('trialStartDate');
                const localCount = localStorage.getItem('coursesCreatedCount');
                const localStatus = localStorage.getItem('subscriptionStatus');

                if (localStart) startDate = parseISO(localStart);
                if (localCount) count = parseInt(localCount, 10);
                if (localStatus) subStatus = localStatus as SubscriptionStatus;
            }

            setTrialStartDate(startDate);
            setCoursesCreatedCount(count);
            
            // 🎯 TEST MODE: Skip expiry check when TEST_MODE is enabled
            if (TEST_MODE) {
                subStatus = 'active';
            } else {
                // Check expiry (original logic)
                const endDate = addDays(startDate, 14);
                if (subStatus === 'trial' && isAfter(new Date(), endDate)) {
                    subStatus = 'trial_expired';
                    // Sync expiry
                    if (user) {
                        await supabase.auth.updateUser({ data: { subscriptionStatus: 'trial_expired' } });
                    }
                }
            }
            
            setStatus(subStatus);

            // Fetch Stripe Key
            // Fetch Stripe config with automatic retry (silent in TEST_MODE)
            const res = await fetchWithRetry(`${supabaseFunctionsUrl}/config`, {
                headers: { 'Authorization': `Bearer ${publicAnonKey}` },
                retries: TEST_MODE ? 0 : 2,
                retryDelay: 1000,
                silent: TEST_MODE
            });
            
            if (res?.ok) {
                try {
                    const data = await res.json();
                    if (data.stripePublishableKey) {
                        setStripeKey(data.stripePublishableKey);
                    }
                } catch (e) {
                    // JSON parse error - ignore
                }
            }
        };

        loadState();
    }, []);

    // Sync to LocalStorage/Supabase on change
    useEffect(() => {
        localStorage.setItem('coursesCreatedCount', coursesCreatedCount.toString());
        localStorage.setItem('subscriptionStatus', status);
        if (trialStartDate) {
             localStorage.setItem('trialStartDate', trialStartDate.toISOString());
        }
    }, [coursesCreatedCount, status, trialStartDate]);

    const trialEndDate = trialStartDate ? addDays(trialStartDate, 14) : null;
    const daysRemaining = trialEndDate ? Math.max(0, differenceInDays(trialEndDate, new Date())) : 14;

    const incrementCourseCount = (amount: number = 1) => {
        const newCount = coursesCreatedCount + amount;
        setCoursesCreatedCount(newCount);
        
        // Sync to Supabase
        supabase.auth.updateUser({
            data: { coursesCreatedCount: newCount }
        }).catch(err => console.error("Failed to sync course count", err));

        if (newCount === 5) {
            toast.success("You’ve reached the maximum number of free courses. Great progress so far 👏");
        } else if (newCount > 5) {
             // If they managed to go over (e.g. bulk import), warn them
             toast.success("You’ve reached the free course limit.");
        }
    };

    const checkAccess = (feature: FeatureType): boolean => {
        // 🎯 TEST MODE: Always allow access when enabled
        if (TEST_MODE || status === 'active') return true;

        if (status === 'trial_expired') {
            setPaywallReason(feature);
            setPaywallOpen(true);
            return false;
        }

        // Inside Trial
        switch (feature) {
            case 'create_course':
                if (coursesCreatedCount >= 5) {
                    setPaywallReason('create_course');
                    setPaywallOpen(true);
                    return false;
                }
                return true;
            case 'regenerate':
            case 'advanced_practice':
            case 'long_term_memory':
                setPaywallReason(feature);
                setPaywallOpen(true);
                return false;
            default:
                return true;
        }
    };

    const upgrade = async () => {
        if (!stripeKey) {
            toast.error("Billing system is initializing. Please try again in a moment.");
            return;
        }

        setIsUpgrading(true);
        const { data: { user } } = await supabase.auth.getUser();

        try {
            // Call backend to create session
            const res = await fetch(`${supabaseFunctionsUrl}/create-checkout-session`, {
                method: 'POST',
                headers: { 
                    'Authorization': `Bearer ${publicAnonKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    customerEmail: user?.email,
                    successUrl: window.location.origin + '?payment=success',
                    cancelUrl: window.location.origin + '?payment=cancel'
                })
            });

            if (!res.ok) throw new Error("Failed to create checkout session");
            
            const { url } = await res.json();
            
            if (url) {
                window.location.href = url;
            } else {
                throw new Error("Failed to start checkout session");
            }

        } catch (error: any) {
            console.error("Upgrade error:", error);
            toast.error(error.message || "Failed to start upgrade process");
            setIsUpgrading(false);
        }
    };

    // Check for success URL on mount
    useEffect(() => {
        const query = new URLSearchParams(window.location.search);
        if (query.get('payment') === 'success') {
            setStatus('active');
            supabase.auth.updateUser({ data: { subscriptionStatus: 'active' } });
            toast.success("Upgrade successful! Welcome to Pro.");
            // Clean URL
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }, []);

    return (
        <SubscriptionContext.Provider value={{
            status,
            trialEndDate,
            daysRemaining,
            coursesCreatedCount,
            incrementCourseCount,
            checkAccess,
            isPaywallOpen,
            setPaywallOpen,
            paywallReason,
            upgrade,
            isUpgrading
        }}>
            {children}
        </SubscriptionContext.Provider>
    );
}

export function useSubscription() {
    const context = useContext(SubscriptionContext);
    if (context === undefined) {
        throw new Error('useSubscription must be used within a SubscriptionProvider');
    }
    return context;
}
