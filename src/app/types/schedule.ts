export interface ScheduleBlock {
    id: string;
    title: string;
    date: string; // YYYY-MM-DD
    startTime: string; // "09:00"
    duration: number; // in hours
    type: 'class' | 'study' | 'other';
    tasks?: { id: string, title: string }[];
}
