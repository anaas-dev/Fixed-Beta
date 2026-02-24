import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Info, Save } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Button } from '../ui/button';
import { TimelineColumn } from './TimelineColumn';
import { LearningMethodCard } from './LearningMethodCard';
import { AVAILABLE_METHODS, LearningMethod } from './types';
import { useMemoryEngine, LearningPathConfig, LearningMethodType } from '../../context/MemoryEngineContext';

interface LearningPathDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

const toSnakeCase = (str: string) => str.toUpperCase().replace(/\s+/g, '_');

export function LearningPathDialog({ isOpen, onOpenChange }: LearningPathDialogProps) {
  const { learningPathConfig, updateLearningPathConfig } = useMemoryEngine();
  const [timelineItems, setTimelineItems] = useState<Record<string, LearningMethod[]>>({});

  // Initialize from Context
  useEffect(() => {
      if (isOpen) {
          const newItems: Record<string, LearningMethod[]> = {};
          
          // Helper
          const getMethod = (key: string) => {
             // Try exact match first, then normalized
             let t = AVAILABLE_METHODS.find(m => m.type === key);
             if (!t) {
                 t = AVAILABLE_METHODS.find(m => toSnakeCase(m.type) === key);
             }
             if (!t) return null;
             return { ...t, id: crypto.randomUUID() };
          };

          // L
          const lMethods = learningPathConfig.stages?.['L'] || [];
          newItems['L'] = lMethods.map(getMethod).filter(Boolean) as LearningMethod[];

          // R
          for (let i = 1; i <= 30; i++) {
              const rKey = `R${i}`;
              const rMethods = learningPathConfig.stages?.[rKey] || [];
              newItems[rKey] = rMethods.map(getMethod).filter(Boolean) as LearningMethod[];
          }
          
          setTimelineItems(newItems);
      }
  }, [isOpen, learningPathConfig]);

  const handleDrop = (stage: string, item: Omit<LearningMethod, 'id'>) => {
    const currentItems = timelineItems[stage] || [];
    
    // Validation Logic V1.2
    if (stage === 'L') {
        if (currentItems.length >= 3) {
            toast.error("Maximum 3 methods allowed for L stage");
            return;
        }
        
        const activeCount = currentItems.filter(i => i.mode === 'Active').length;
        
        if (item.mode === 'Active') {
            if (activeCount >= 1) {
                toast.error("L Stage can have max 1 Active method");
                return;
            }
        }
    } else {
        // R1-R30
        // Passive and Active allowed at any time
        
        // If there's already an item, we replace it or show error?
        // Prompt says "R stage must have EXACTLY 1 method".
        // Dragging usually implies adding. If full, maybe replace?
        // Let's prevent adding if full for simplicity, forcing user to remove first.
        if (currentItems.length >= 1) {
             // Optional: Auto-replace logic
             // toast.error("Remove existing method first");
             // return;
             
             // Replace logic:
             const newItem: LearningMethod = { ...item, id: crypto.randomUUID() };
             setTimelineItems(prev => ({
                 ...prev,
                 [stage]: [newItem] // Replace
             }));
             return;
        }
    }

    const newItem: LearningMethod = {
      ...item,
      id: crypto.randomUUID(),
    };

    setTimelineItems(prev => ({
      ...prev,
      [stage]: [...(prev[stage] || []), newItem]
    }));
  };

  const handleRemove = (stage: string, itemId: string) => {
    setTimelineItems(prev => ({
      ...prev,
      [stage]: prev[stage].filter(item => item.id !== itemId)
    }));
  };

  const handleSave = () => {
      // Validate Global Rules
      
      // L Rule: 1-3 items, Max 1 Active
      const lItems = timelineItems['L'] || [];
      if (lItems.length === 0) {
          toast.error("L Stage must have at least 1 method.");
          return;
      }
      if (lItems.length > 3) {
          toast.error("L Stage cannot have more than 3 methods.");
          return;
      }
      
      const activeCount = lItems.filter(i => i.mode === 'Active').length;
      if (activeCount > 1) {
          toast.error("L Stage can have maximum 1 Active method.");
          return;
      }

      // R Rule: Exactly 1 method (Passive or Active)
      // We check all 30 stages? Or just the ones we define?
      // "Timeline consists of stages... R30". Implies R1-R30 exist.
      for (let i = 1; i <= 30; i++) {
          const rItems = timelineItems[`R${i}`] || [];
          if (rItems.length > 1) {
              toast.error(`R${i} can have at most 1 method.`);
              return;
          }
      }

      // Build Config
      const stages: Record<string, LearningMethodType[]> = {
          'L': lItems.map(m => toSnakeCase(m.type) as LearningMethodType)
      };
      
      for (let i = 1; i <= 30; i++) {
          const items = timelineItems[`R${i}`];
          if (items && items.length > 0) {
              stages[`R${i}`] = [toSnakeCase(items[0].type) as LearningMethodType];
          } else {
              stages[`R${i}`] = [];
          }
      }

      const config: LearningPathConfig = { stages };
      updateLearningPathConfig(config);
      toast.success("Learning Path configuration saved.");
      onOpenChange(false);
  };

  const stages = ['L', ...Array.from({ length: 30 }, (_, i) => `R${i + 1}`)];

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[1000px] bg-[#1e1b4b] border-white/10 text-white flex flex-col h-[85vh] p-0 gap-0">
        
        <DialogHeader className="p-6 pb-2 border-b border-white/5 space-y-1 text-left bg-[#1e1b4b] shrink-0 flex flex-row items-center justify-between">
            <div>
                <div className="flex items-center gap-2">
                    <DialogTitle className="text-xl font-bold">My learning path</DialogTitle>
                    <Popover>
                        <PopoverTrigger asChild>
                            <button className="text-white/40 hover:text-white transition-colors cursor-pointer outline-none">
                                <Info size={16} />
                            </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-80 bg-[#1e1b4b] border-white/10 text-white p-4 shadow-xl z-50">
                             <div className="space-y-3">
                                <h4 className="font-semibold text-sm text-white">Validation Rules (V1.2)</h4>
                                <div className="space-y-3 text-xs text-white/70 leading-relaxed">
                                    <div>
                                        <strong className="text-white block mb-1">L Stage</strong>
                                        <ul className="list-disc pl-4 space-y-1">
                                            <li>1 to 3 methods allowed</li>
                                            <li>Maximum 1 Active method</li>
                                            <li>Can be all Passive</li>
                                        </ul>
                                    </div>
                                    <div>
                                        <strong className="text-white block mb-1">R Stages</strong>
                                        <ul className="list-disc pl-4 space-y-1">
                                            <li>Max 1 method per stage</li>
                                            <li>Passive and Active allowed</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        </PopoverContent>
                    </Popover>
                </div>
                <DialogDescription className="text-white/60">Drag methods to the timeline below</DialogDescription>
            </div>
            
            <Button onClick={handleSave} className="bg-purple-600 hover:bg-purple-700 text-white gap-2">
                <Save size={16} /> Save Path
            </Button>
        </DialogHeader>

        <div className="flex-1 flex flex-col min-h-0 relative overflow-hidden">
            {/* Timeline Scroll Area */}
            <div className="flex-1 overflow-x-auto overflow-y-hidden px-6 pb-4 pt-4 custom-scrollbar bg-[#1e1b4b]">
                <div className="flex gap-4 h-full items-start min-w-max pb-4">
                <div className="w-1" />
                
                {stages.map((stage) => (
                    <TimelineColumn
                    key={stage}
                    stage={stage}
                    items={timelineItems[stage] || []}
                    onDrop={(item) => handleDrop(stage, item)}
                    onRemoveItem={(id) => handleRemove(stage, id)}
                    />
                ))}
                
                <div className="w-1" />
                </div>
            </div>

            {/* Toolbox Area */}
            <div className="flex-none bg-[#1e1b4b] border-t border-white/10 p-6 z-10 shrink-0">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-white/50 uppercase tracking-widest">Available Methods</h3>
                    <div className="text-xs text-white/30 font-medium px-3 py-1 bg-white/5 rounded-full border border-white/5">
                    DRAG TO TIMELINE
                    </div>
                </div>
                
                <div className="flex gap-4 overflow-x-auto pb-2 custom-scrollbar">
                    {AVAILABLE_METHODS.map((method) => (
                    <LearningMethodCard
                        key={method.type}
                        method={{ ...method, id: method.type }} 
                        variant="toolbox"
                    />
                    ))}
                </div>
            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}