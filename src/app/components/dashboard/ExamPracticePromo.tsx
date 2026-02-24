import { differenceInDays } from 'date-fns';
import { Zap, ArrowRight, Target } from 'lucide-react';
import { Subject, StudyPeriod } from '../courses/types';
import { Button } from '../ui/button';
import { cn } from '../ui/utils';
import { asset_60f6589acdbbd66030b2a63a7b6eb1713b08a985 as exampleImage } from '@/assets/images';

interface ExamPracticePromoProps {
    subjects: Subject[];
    period: StudyPeriod | null;
    onStart: () => void;
}

export function ExamPracticePromo({ subjects, period, onStart }: ExamPracticePromoProps) {
    const getNearestExam = () => {
        const now = new Date();
        now.setHours(0,0,0,0);
        
        let nearest: { date: Date, type: string } | null = null;
        let minDiff = Infinity;

        // Check Period
        if (period?.endDate && new Date(period.endDate) >= now) {
            const date = new Date(period.endDate);
            const diff = differenceInDays(date, now);
            if (diff < minDiff) {
                minDiff = diff;
                nearest = { date, type: period.examType || 'Major exam' };
            }
        }

        // Check Subjects
        subjects.forEach(s => {
            if (s.examDate) {
                const date = new Date(s.examDate);
                if (date >= now) {
                     const diff = differenceInDays(date, now);
                     if (diff < minDiff) {
                         minDiff = diff;
                         nearest = { date, type: 'Subject Exam' };
                     }
                }
            }
        });
        
        return nearest ? { ...nearest, daysLeft: minDiff } : null;
    };

    const exam = getNearestExam();
    
    if (!exam) return null;

    // Determine K based on exam type
    let K = 30; // Default / Major exam
    if (exam.type === 'Quiz') K = 7;
    else if (exam.type === 'Midterm') K = 14;
    else if (exam.type === 'Competition') K = 60;
    
    // Check if within pressure window
    if (exam.daysLeft > K) return null;

    return (
        <div className="mb-8 relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-500/20 to-orange-600/20 border border-orange-500/30 p-1 flex items-center justify-between group cursor-pointer hover:border-orange-500/50 transition-all" onClick={onStart}>
            {/* Background Image Overlay */}
             <div className="absolute inset-0 opacity-10 pointer-events-none">
                 <img src={exampleImage} alt="Exam" className="w-full h-full object-cover grayscale" />
             </div>
            
            <div className="relative z-10 flex items-center justify-between w-full p-5">
                <div className="flex items-center gap-5">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white shadow-lg shadow-orange-500/30 group-hover:scale-105 transition-transform">
                        <Target size={28} />
                    </div>
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-orange-400 font-bold uppercase tracking-wider text-xs bg-orange-500/10 px-2 py-0.5 rounded">Exam Mode</span>
                            <span className="text-white/40 text-xs font-mono">{exam.daysLeft === 0 ? 'Today' : `${exam.daysLeft}d left`}</span>
                        </div>
                        <h3 className="text-xl font-bold text-white leading-tight">Exam Pressure Rising!</h3>
                        <p className="text-white/60 text-sm mt-1 max-w-md">
                            Your {exam.type} is approaching. We've prepared a focused session to maximize your retention.
                        </p>
                    </div>
                </div>
                <Button onClick={(e) => { e.stopPropagation(); onStart(); }} className="h-12 px-6 bg-orange-500 hover:bg-orange-600 text-white border-0 shadow-lg shadow-orange-500/20 rounded-xl font-bold text-base transition-all hover:scale-105">
                    <Zap size={20} className="mr-2 fill-white" /> Practice Now
                </Button>
            </div>
        </div>
    );
}