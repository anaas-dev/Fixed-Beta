import React, { createContext, useContext, useState, ReactNode, useEffect, useCallback, useMemo } from 'react';
import { storage } from '../services/storage';

export interface Card {
    id: string;
    front: string;
    back: string;
    frontImage?: string;
    backImage?: string;
    mastery?: number; // 0 to 100
}

export interface Deck {
    id: string;
    title: string;
    description: string;
    cards: Card[];
    subjectName?: string; // Optional: link to a subject
    icon?: any; // Lucide icon component
    color?: string; // Gradient color string
}

interface FlashcardContextType {
    decks: Deck[];
    addDeck: (title: string, description: string) => string;
    deleteDeck: (id: string) => void;
    addCardToDeck: (deckId: string, front: string, back: string, frontImage?: string, backImage?: string) => void;
    updateCardMastery: (deckId: string, cardId: string, mastery: number) => void;
}

// We'll keep these default decks but ensure they don't conflict with subject decks
const DEFAULT_DECKS: Deck[] = [];

const FlashcardContext = createContext<FlashcardContextType | undefined>(undefined);

// Define a minimal Subject interface to avoid circular dependencies or complex imports
interface SubjectInfo {
    name: string;
    [key: string]: any;
}

interface FlashcardProviderProps {
    children: ReactNode;
    subjects?: SubjectInfo[]; // Receive subjects as props
}

export function FlashcardProvider({ children, subjects = [] }: FlashcardProviderProps) {
    const [decks, setDecks] = useState<Deck[]>(DEFAULT_DECKS);

    // Load from backend
    useEffect(() => {
        storage.getDecks().then(saved => {
             if (saved && Array.isArray(saved) && saved.length > 0) {
                 setDecks(saved);
             }
        });
    }, []);

    // Sync decks with subjects
    useEffect(() => {
        if (!subjects || subjects.length === 0) return;

        setDecks(currentDecks => {
            const newDecks = [...currentDecks];
            let hasChanges = false;

            subjects.forEach(subject => {
                // Check if a deck already exists for this subject (by title)
                const exists = newDecks.some(deck => deck.title === subject.name);
                
                if (!exists) {
                    hasChanges = true;
                    const newDeck = {
                        id: `deck-subject-${Math.random().toString(36).substr(2, 9)}`,
                        title: subject.name,
                        description: `Flashcards for ${subject.name}`,
                        cards: [],
                        subjectName: subject.name,
                        icon: subject.icon,
                        color: subject.color
                    };
                    newDecks.push(newDeck);
                } else if (exists) {
                    // Update icon/color if it exists but changed
                    const existingDeckIndex = newDecks.findIndex(d => d.title === subject.name);
                    const currentDeck = newDecks[existingDeckIndex];
                    if (existingDeckIndex !== -1 && (currentDeck.icon !== subject.icon || currentDeck.color !== subject.color)) {
                         hasChanges = true;
                         newDecks[existingDeckIndex] = {
                             ...currentDeck,
                             icon: subject.icon,
                             color: subject.color
                         };
                    }
                }
            });

            if (hasChanges) {
                storage.saveDecks(newDecks);
                return newDecks;
            }
            return currentDecks;
        });
    }, [subjects]); // Run whenever subjects change

    const addDeck = useCallback((title: string, description: string) => {
        const id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substr(2, 9);
        const newDeck: Deck = {
            id,
            title,
            description,
            cards: []
        };
        setDecks(prev => {
            const next = [...prev, newDeck];
            storage.saveDecks(next);
            return next;
        });
        return id;
    }, []);

    const deleteDeck = useCallback((id: string) => {
        setDecks(prev => {
            const next = prev.filter(d => d.id !== id);
            storage.saveDecks(next);
            return next;
        });
    }, []);

    const addCardToDeck = useCallback((deckId: string, front: string, back: string, frontImage?: string, backImage?: string) => {
        const newCard: Card = {
            id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substr(2, 9),
            front,
            back,
            frontImage,
            backImage,
            mastery: 0
        };
        setDecks(prev => {
            const next = prev.map(d => {
                if (d.id === deckId) {
                    return { ...d, cards: [...d.cards, newCard] };
                }
                return d;
            });
            storage.saveDecks(next);
            return next;
        });
    }, []);

    const updateCardMastery = useCallback((deckId: string, cardId: string, mastery: number) => {
        setDecks(prev => {
            const next = prev.map(d => {
                if (d.id === deckId) {
                    return {
                        ...d,
                        cards: d.cards.map(c => c.id === cardId ? { ...c, mastery } : c)
                    };
                }
                return d;
            });
            storage.saveDecks(next);
            return next;
        });
    }, []);

    const contextValue = useMemo(() => ({
        decks,
        addDeck,
        deleteDeck,
        addCardToDeck,
        updateCardMastery
    }), [decks, addDeck, deleteDeck, addCardToDeck, updateCardMastery]);

    return (
        <FlashcardContext.Provider value={contextValue}>
            {children}
        </FlashcardContext.Provider>
    );
}

export function useFlashcards() {
    const context = useContext(FlashcardContext);
    if (context === undefined) {
        // Fallback for isolated preview
        return {
            decks: [],
            addDeck: () => { console.warn('Flashcard context missing'); return ""; },
            deleteDeck: () => console.warn('Flashcard context missing'),
            addCardToDeck: () => console.warn('Flashcard context missing'),
            updateCardMastery: () => console.warn('Flashcard context missing')
        };
    }
    return context;
}