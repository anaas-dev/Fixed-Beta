import React, { createContext, useContext, useState, useEffect } from 'react';
import { addDays, startOfWeek, format } from 'date-fns';
import { storage } from '../services/storage';

export interface ScheduleBlock {
    id: string;
    title: string;
    date: string; // YYYY-MM-DD
    startTime: string; // "09:00"
    duration: number; // in hours
    type: 'class' | 'study' | 'other';
    tasks?: { id: string, title: string }[];
}

interface ScheduleContextType {
    schedule: ScheduleBlock[];
    addBlock: (block: ScheduleBlock) => void;
    updateBlock: (block: ScheduleBlock) => void;
    deleteBlock: (id: string) => void;
    moveBlock: (id: string, date: string, startTime: string) => void;
    addTaskToBlock: (blockId: string, task: { id: string, title: string }) => void;
}

const ScheduleContext = createContext<ScheduleContextType | undefined>(undefined);

const LS_KEY_SCHEDULE = "gs_schedule_v1";

const getInitialSchedule = (): ScheduleBlock[] => {
    try {
        const raw = localStorage.getItem(LS_KEY_SCHEDULE);
        if (raw) return JSON.parse(raw);
    } catch {}

    const today = new Date();
    const monday = startOfWeek(today, { weekStartsOn: 1 });
    const getRelDate = (offset: number) => format(addDays(monday, offset), 'yyyy-MM-dd');

    return [
        { id: '1', title: 'Calculus II', date: getRelDate(0), startTime: '09:00', duration: 1.5, type: 'class', tasks: [] },
        { id: '2', title: 'Physics Lab', date: getRelDate(1), startTime: '14:00', duration: 2, type: 'class', tasks: [] },
        { id: '3', title: 'Study Block', date: getRelDate(0), startTime: '16:00', duration: 2, type: 'study', tasks: [] },
        { id: '4', title: 'Calculus II', date: getRelDate(2), startTime: '09:00', duration: 1.5, type: 'class', tasks: [] },
    ];
};

export function ScheduleProvider({ children }: { children: React.ReactNode }) {
    const [schedule, setSchedule] = useState<ScheduleBlock[]>(getInitialSchedule);

    // Load from DB
    useEffect(() => {
        storage.getSchedule().then(saved => {
            if (saved && saved.length > 0) {
                setSchedule(saved);
            }
        });
    }, []);

    // Sync to LS for offline/fast load (optional, but requested by prompt to keep it)
    useEffect(() => {
        localStorage.setItem(LS_KEY_SCHEDULE, JSON.stringify(schedule));
    }, [schedule]);

    const addBlock = (block: ScheduleBlock) => {
        setSchedule(prev => {
            const next = [...prev, block];
            storage.saveSchedule(next);
            return next;
        });
    };

    const updateBlock = (block: ScheduleBlock) => {
        setSchedule(prev => {
            const next = prev.map(b => b.id === block.id ? block : b);
            storage.saveSchedule(next);
            return next;
        });
    };

    const deleteBlock = (id: string) => {
        setSchedule(prev => {
            const next = prev.filter(b => b.id !== id);
            storage.saveSchedule(next);
            return next;
        });
    };

    const moveBlock = (id: string, date: string, startTime: string) => {
        setSchedule(prev => {
            const next = prev.map(block => {
                if (block.id === id) {
                    return { ...block, date, startTime };
                }
                return block;
            });
            storage.saveSchedule(next);
            return next;
        });
    };

    const addTaskToBlock = (blockId: string, task: { id: string, title: string }) => {
        setSchedule(prev => {
            const next = prev.map(block => {
                if (block.id === blockId) {
                    const currentTasks = block.tasks || [];
                    if (currentTasks.some(t => t.id === task.id)) return block;
                    return { ...block, tasks: [...currentTasks, task] };
                }
                return block;
            });
            storage.saveSchedule(next);
            return next;
        });
    };

    return (
        <ScheduleContext.Provider value={{ schedule, addBlock, updateBlock, deleteBlock, moveBlock, addTaskToBlock }}>
            {children}
        </ScheduleContext.Provider>
    );
}

export function useSchedule() {
    const context = useContext(ScheduleContext);
    if (!context) {
        throw new Error("useSchedule must be used within a ScheduleProvider");
    }
    return context;
}
