import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { storage } from '../services/storage';

export interface Mistake {
    id: string;
    question: string;
    answer: string;
    userAnswer?: string;
    timestamp: Date;
    source: 'Practice' | 'Flashcard' | 'Exam' | 'Exam Practice';
    subject?: string;
    feedback?: string;
    grade?: 'Bad' | 'Medium' | 'Good';
}

interface MistakeContextType {
    mistakes: Mistake[];
    addMistake: (mistake: Omit<Mistake, 'id' | 'timestamp'>) => void;
    deleteMistake: (id: string) => void;
    clearMistakes: () => void;
    getRecentMistakes: (hours?: number) => Mistake[];
}

const MistakeContext = createContext<MistakeContextType | undefined>(undefined);

export function MistakeProvider({ children }: { children: ReactNode }) {
    const [mistakes, setMistakes] = useState<Mistake[]>([]);

    // Load from backend
    useEffect(() => {
        storage.getMistakes().then(saved => {
             setMistakes(saved);
        });
    }, []);

    const addMistake = (mistake: Omit<Mistake, 'id' | 'timestamp'>) => {
        const newMistake: Mistake = {
            ...mistake,
            id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substr(2, 9),
            timestamp: new Date()
        };
        setMistakes(prev => {
            const next = [newMistake, ...prev];
            storage.saveMistakes(next);
            return next;
        });
    };

    const deleteMistake = (id: string) => {
        setMistakes(prev => {
            const next = prev.filter(m => m.id !== id);
            storage.saveMistakes(next);
            return next;
        });
    };

    const clearMistakes = () => {
        setMistakes([]);
        storage.saveMistakes([]);
    };

    const getRecentMistakes = (hours: number = 24) => {
        const now = new Date();
        const cutoff = new Date(now.getTime() - hours * 60 * 60 * 1000);
        return mistakes.filter(m => m.timestamp >= cutoff);
    };

    return (
        <MistakeContext.Provider value={{ mistakes, addMistake, deleteMistake, clearMistakes, getRecentMistakes }}>
            {children}
        </MistakeContext.Provider>
    );
}

export function useMistakes() {
    const context = useContext(MistakeContext);
    if (context === undefined) {
        throw new Error('useMistakes must be used within a MistakeProvider');
    }
    return context;
}
