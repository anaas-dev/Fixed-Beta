export type PracticeModeType = 'quiz' | 'flashcards' | 'written' | 'oral' | 'course-view' | 'summary' | 'interleaved' | 'mindmap' | 'fill-blank';

export interface PracticeItem {
    id?: string;
    question: string;
    answer: string;
    distractors?: string[];
    explanation?: string;
    type: string; // 'Core' | 'Important' | 'Normal' | 'Detail' | 'Concept' | 'Fact' | 'Process' | 'Definition'
    keyConcepts?: string[];
    importance?: number;
    chapterId?: number;
}
