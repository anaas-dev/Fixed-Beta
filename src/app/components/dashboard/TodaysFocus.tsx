import { Card } from '../ui/card';
import { Target, BookOpen, Brain, Clock } from 'lucide-react';
import { useMemoryEngine } from '../../context/MemoryEngineContext';
import { usePracticeBank } from '../../context/PracticeBankContext';
import { useMemo } from 'react';

export function TodaysFocus() {
  const { getAllMemoryStates } = useMemoryEngine();
  const { getAllItems } = usePracticeBank();
  
  const focus = useMemo(() => {
    const states = getAllMemoryStates();
    const allItems = getAllItems();
    
    if (states.length === 0) {
      return {
        title: 'Add your first course',
        description: 'Start by adding study materials to begin learning',
        icon: BookOpen,
        color: 'text-blue-500'
      };
    }

    // Find items that need review (low retrievability)
    const needReview = states.filter(s => s.retrievability < 0.7).length;
    
    // Find new items (never practiced)
    const newItems = allItems.filter(({ meta }) => {
      const itemState = states.find(s => 
        s.sourceId === (meta.sourceId || `${meta.courseId}:${meta.chapterId}`)
      );
      return !itemState || itemState.repetitions === 0;
    }).length;

    if (needReview > 5) {
      return {
        title: 'Review Time',
        description: `${needReview} items need review to maintain memory`,
        icon: Clock,
        color: 'text-orange-500'
      };
    }

    if (newItems > 0) {
      return {
        title: 'Learn New Material',
        description: `${newItems} new items ready to learn`,
        icon: Brain,
        color: 'text-green-500'
      };
    }

    return {
      title: 'Keep Going!',
      description: 'Your memory is solid. Practice to maintain it.',
      icon: Target,
      color: 'text-purple-500'
    };
  }, [getAllMemoryStates, getAllItems]);

  const FocusIcon = focus.icon;

  return (
    <Card className="p-4 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950">
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-lg bg-white dark:bg-gray-800`}>
          <FocusIcon className={`h-5 w-5 ${focus.color}`} />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-1">
            Today's Focus
          </h3>
          <p className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">
            {focus.title}
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            {focus.description}
          </p>
        </div>
      </div>
    </Card>
  );
}
