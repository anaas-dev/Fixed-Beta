import { useState, useEffect } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { useMemoryEngine } from '../context/MemoryEngineContext';
import { Header } from '../components/dashboard/Header';
import { SupportPopup } from '../components/dashboard/SupportPopup';
import { TimelineColumn } from '../components/learning-path/TimelineColumn';
import { LearningMethodCard } from '../components/learning-path/LearningMethodCard';
import { AVAILABLE_METHODS, LearningMethod } from '../components/learning-path/types';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { ArrowLeft, Save } from 'lucide-react';
import { toast } from 'sonner';

interface LearningPathProps {
  onNavigate: (page: string) => void;
  onAddClick?: () => void;
  onClockClick?: () => void;
  onProfileClick?: () => void;
  onFocusSessionClick?: () => void;
}

export default function LearningPath({ onNavigate, onAddClick, onClockClick, onProfileClick, onFocusSessionClick }: LearningPathProps) {
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);
  const { learningPathConfig, updateLearningPathConfig } = useMemoryEngine();
  
  // State for timeline items: Record<StageID, LearningMethod[]>
  const [timelineItems, setTimelineItems] = useState<Record<string, LearningMethod[]>>({});

  // Initialize from Context
  useEffect(() => {
    if (learningPathConfig?.stages) {
      const newItems: Record<string, LearningMethod[]> = {};
      
      // Initialize L + R1..R30
      const stages = ['L', ...Array.from({ length: 30 }, (_, i) => `R${i + 1}`)];
      
      stages.forEach(stage => {
         const methodTypes = learningPathConfig.stages[stage] || [];
         newItems[stage] = methodTypes.map(type => {
             const base = AVAILABLE_METHODS.find(m => m.type === type);
             return base ? { ...base, id: crypto.randomUUID() } : null;
         }).filter(Boolean) as LearningMethod[];
      });
      
      setTimelineItems(newItems);
    }
  }, [learningPathConfig]);

  const handleSave = () => {
    const newStages: Record<string, any[]> = {};
    Object.entries(timelineItems).forEach(([stage, items]) => {
        newStages[stage] = items.map(i => i.type);
    });
    
    updateLearningPathConfig({ stages: newStages });
    toast.success("Learning Path saved!");
  };

  const handleDrop = (stage: string, item: Omit<LearningMethod, 'id'>) => {
    const newItem: LearningMethod = {
      ...item,
      id: crypto.randomUUID(),
    };

    // Check if this is an ACTIVE method being dropped on an R-level (not L)
    const isRLevel = stage !== 'L';
    const isActiveMethod = item.mode === 'Active';
    
    if (isRLevel && isActiveMethod) {
      // Find any existing ACTIVE methods in this column
      const existingActiveMethods = (timelineItems[stage] || []).filter(m => m.mode === 'Active');
      
      if (existingActiveMethods.length > 0) {
        // Auto-remove existing ACTIVE method(s) and add new one
        const removedNames = existingActiveMethods.map(m => m.label).join(', ');
        
        setTimelineItems(prev => ({
          ...prev,
          [stage]: [
            ...(prev[stage] || []).filter(m => m.mode !== 'Active'), // Keep only passive methods
            newItem // Add new active method
          ]
        }));
        
        toast.info(`Replaced ${removedNames} with ${item.label} in ${stage}`, {
          description: 'Only one ACTIVE method allowed per R-level'
        });
        return;
      }
    }

    // Normal drop: just add to the column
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

  const stages = ['L', ...Array.from({ length: 30 }, (_, i) => `R${i + 1}`)];

  return (
      <div className={`min-h-screen text-white font-sans selection:bg-purple-500/30 transition-colors duration-500 ${isDarkTheme ? 'bg-[#1e1b4b]' : 'bg-[#5b21b6]'}`}>
        {/* Main Background Image */}
        <div className="fixed inset-0 z-0">
          <div 
            className="w-full h-full"
            style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 25%, #f093fb 50%, #4facfe 75%, #00f2fe 100%)',
              backgroundSize: '400% 400%',
              animation: 'gradientShift 15s ease infinite'
            }}
          />
          <div className={`absolute inset-0 transition-colors duration-700 ease-in-out ${isDarkTheme ? 'bg-black/80' : 'bg-[#2e1065]/40'}`}></div>
        </div>

        {/* Sidebar */}
        <Sidebar 
          currentPage="Settings" // Keep Settings highlighted as parent context
          onNavigate={onNavigate} 
          onSupportClick={() => setIsSupportPopupOpen(true)}
        />

        {/* Main Content */}
        <main className={`relative z-1 min-h-screen flex flex-col h-screen overflow-hidden transition-all duration-300 ${isCollapsed ? 'pl-20' : 'pl-64'}`}>
          {/* Header Area */}
          <div className="flex-none p-6 pb-2">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => onNavigate('Settings')}
                    className="p-2 bg-black/20 hover:bg-black/40 text-white rounded-full backdrop-blur-md transition-colors border border-white/10"
                    title="Back to Settings"
                  >
                    <ArrowLeft size={24} />
                  </button>
                  <div>
                    <h1 className="text-2xl font-light text-white tracking-wide">My learning path</h1>
                    <p className="text-white/50 text-sm">Drag methods to the timeline below • L + R1-R30 (31 stages)</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                    <button
                        onClick={handleSave}
                        className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl transition-colors font-medium shadow-lg shadow-purple-900/20"
                    >
                        <Save size={18} />
                        <span>Save Path</span>
                    </button>
                    <div className="[&>div]:mb-0">
                    <Header 
                        showGreeting={false} 
                        onAddClick={onAddClick}
                        onClockClick={onClockClick}
                        onWellbeingClick={() => onNavigate('Wellbeing')}
                        onProfileClick={onProfileClick}
                        onFocusSessionClick={onFocusSessionClick}
                    />
                </div>
            </div>
          </div>
          </div>

          {/* Timeline Scroll Area */}
          <div className="flex-1 overflow-x-auto overflow-y-hidden px-6 pb-4 pt-2 custom-scrollbar">
            <div className="flex gap-4 h-full items-start min-w-max pb-4">
               {/* Spacer for initial padding */}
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
               
               {/* Spacer for end padding */}
               <div className="w-1" />
            </div>
          </div>

          {/* Toolbox Area (Fixed at bottom) */}
          <div className={`flex-none backdrop-blur-xl border-t border-white/10 p-6 z-10 ${isDarkTheme ? 'bg-[#1e1b4b]/80' : 'bg-[#2e1065]/80'}`}>
            <div className="max-w-[1600px] mx-auto">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <h2 className="text-sm font-semibold text-white/50 uppercase tracking-widest">Available Methods</h2>
                  <div className="flex items-center gap-2 text-xs text-amber-400/60 font-medium px-3 py-1 bg-amber-500/5 rounded-full border border-amber-500/10">
                    <span className="w-1.5 h-1.5 bg-amber-400/60 rounded-full"></span>
                    <span>ACTIVE methods: 1 per R-level</span>
                  </div>
                </div>
                <div className="text-xs text-white/30 font-medium px-3 py-1 bg-white/5 rounded-full border border-white/5">
                  DRAG TO TIMELINE
                </div>
              </div>
              
              <div className="flex gap-4 overflow-x-auto pb-2 custom-scrollbar">
                {AVAILABLE_METHODS.map((method) => (
                  <LearningMethodCard
                    key={method.type}
                    method={{ ...method, id: method.type }} // ID for key, not used for drag logic
                    variant="toolbox"
                  />
                ))}
              </div>
            </div>
          </div>

          <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />
        </main>
      </div>
  );
}
