import { useDrag } from 'react-dnd';
import { LearningMethod } from './types';
import clsx from 'clsx';

interface LearningMethodCardProps {
  method: LearningMethod;
  variant: 'toolbox' | 'timeline';
  onRemove?: () => void;
}

export function LearningMethodCard({ method, variant, onRemove }: LearningMethodCardProps) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'LEARNING_METHOD',
    item: { type: method.type, icon: method.icon, mode: method.mode, isLStageOnly: method.isLStageOnly },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }));

  const Icon = method.icon;

  if (variant === 'toolbox') {
    return (
      <div
        ref={drag}
        className={clsx(
          "relative h-[57px] rounded-[14px] bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.05)] cursor-grab active:cursor-grabbing hover:bg-[rgba(255,255,255,0.1)] transition-colors overflow-hidden flex items-center px-[17px] gap-[12px]",
          isDragging ? "opacity-50" : "opacity-100"
        )}
        style={{ width: 'auto', minWidth: '140px' }}
      >
        {/* Icon Container */}
        <div className="h-[28px] w-[25px] relative flex items-center justify-center">
           <Icon size={20} className="text-white" />
        </div>

        {/* Text Container */}
        <div className="flex flex-col">
            <span className="text-[12px] leading-[16px] font-medium text-[rgba(255,255,255,0.7)]">
                {method.label}
            </span>
            {method.isLStageOnly && (
                <span className="text-[10px] leading-[15px] font-semibold text-[rgba(218,178,255,0.5)] uppercase tracking-[0.6px]">
                    L Stage Only
                </span>
            )}
            {method.mode === 'Active' && !method.isLStageOnly && (
                <span className="text-[10px] leading-[15px] font-semibold text-[rgba(251,191,36,0.6)] uppercase tracking-[0.6px]">
                    1 per R-level
                </span>
            )}
        </div>
      </div>
    );
  }

  // Timeline Variant (Square)
  const isActiveMethod = method.mode === 'Active';
  
  return (
    <div
      ref={drag}
      className={clsx(
        "relative w-[164px] h-[164px] rounded-[16px] border overflow-hidden cursor-grab active:cursor-grabbing group",
        isDragging ? "opacity-50" : "opacity-100",
        isActiveMethod 
          ? "border-amber-400/40 shadow-md shadow-amber-500/10" 
          : "border-[rgba(255,255,255,0.1)]"
      )}
      style={{
        backgroundImage: isActiveMethod 
          ? "linear-gradient(135deg, rgba(251, 191, 36, 0.15) 0%, rgba(217, 119, 6, 0.1) 100%)"
          : "linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)"
      }}
    >
      <div className="absolute top-[47px] left-[60.5px] w-[41px] h-[40px] flex items-center justify-center shadow-[0px_4px_8px_0px_rgba(0,0,0,0.15)]">
        <Icon size={36} className="text-white" />
      </div>

      <div className="absolute top-[99px] w-full text-center px-2">
        <p className="text-[12px] font-medium leading-[16px] text-[rgba(255,255,255,0.9)] truncate">
            {method.label}
        </p>
      </div>

      <div className="absolute top-[139px] w-full text-center">
        <p className="text-[10px] font-normal leading-[15px] text-[rgba(255,255,255,0.3)] uppercase tracking-[0.6px]">
            {method.mode}
        </p>
      </div>

      {/* Remove Button (visible on hover) */}
      {onRemove && (
        <button 
            onClick={(e) => {
                e.stopPropagation();
                onRemove();
            }}
            className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/20 hover:bg-red-500/20 text-white/40 hover:text-red-400 flex items-center justify-center transition-colors opacity-0 group-hover:opacity-100"
        >
            ×
        </button>
      )}
    </div>
  );
}
