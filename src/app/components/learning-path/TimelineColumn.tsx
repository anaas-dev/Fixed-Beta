import { useDrop } from 'react-dnd';
import { LearningMethod, LearningMethodType } from './types';
import { LearningMethodCard } from './LearningMethodCard';
import clsx from 'clsx';

interface TimelineColumnProps {
  stage: string;
  items: LearningMethod[];
  onDrop: (item: Omit<LearningMethod, 'id'>) => void;
  onRemoveItem: (id: string) => void;
}

export function TimelineColumn({ stage, items, onDrop, onRemoveItem }: TimelineColumnProps) {
  const [{ isOver, canDrop, draggedItem }, drop] = useDrop(() => ({
    accept: 'LEARNING_METHOD',
    canDrop: (item: { isLStageOnly?: boolean }) => {
      // Always allow drop to trigger onDrop validation and show error messages
      return true;
    },
    drop: (item: Omit<LearningMethod, 'id'>) => {
      onDrop(item);
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
      canDrop: monitor.canDrop(),
      draggedItem: monitor.getItem() as Omit<LearningMethod, 'id'> | null,
    }),
  }));

  const isActive = isOver && canDrop;
  
  // Determine if it's a Review stage (R1-R30) or L stage for styling/labels
  const isLStage = stage === 'L';
  
  // Check if we're hovering with an ACTIVE method over a column that already has one
  const isRLevel = stage !== 'L';
  const hasActiveMethod = items.some(item => item.mode === 'Active');
  const isDraggingActiveMethod = draggedItem?.mode === 'Active';
  const willReplaceActive = isRLevel && isDraggingActiveMethod && hasActiveMethod && isOver;

  return (
    <div className="flex flex-col gap-4 flex-shrink-0 w-[180px]">
      {/* Stage Header */}
      <div className="text-center">
        <h3 className="text-white/40 font-medium italic text-sm tracking-wider">
          {stage}
        </h3>
      </div>

      {/* Drop Area */}
      <div
        ref={drop}
        className={clsx(
          "relative h-[580px] w-full rounded-[14px] transition-all border",
          willReplaceActive 
            ? "bg-amber-500/20 border-amber-500/50 shadow-lg shadow-amber-500/20" 
            : isActive 
            ? "bg-purple-500/20 border-purple-500/50" 
            : "bg-white/5 border-white/5",
          !isActive && canDrop && !willReplaceActive && "bg-white/10 border-white/10", // Highlight when compatible item is being dragged
        )}
      >
        {/* Warning overlay when replacing active method */}
        {willReplaceActive && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40 backdrop-blur-sm rounded-[14px] pointer-events-none">
            <div className="bg-amber-500/90 text-white px-4 py-2 rounded-lg text-xs font-semibold text-center shadow-lg">
              Will replace existing<br />ACTIVE method
            </div>
          </div>
        )}
        
        <div className="flex flex-col gap-4 p-2 items-center h-full overflow-y-auto no-scrollbar py-4">
          {items.map((item) => (
            <LearningMethodCard
              key={item.id}
              method={item}
              variant="timeline"
              onRemove={() => onRemoveItem(item.id)}
            />
          ))}
          
          {items.length === 0 && (
            <div className="flex items-center justify-center h-full w-full text-white/10 text-xs text-center px-4">
              {isLStage ? "Drop Learning Methods" : "Drop Review Methods"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
