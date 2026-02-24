import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { Header } from '../components/dashboard/Header';
import { Plus, Calendar as CalendarIcon, Clock, ChevronLeft, ChevronRight, BrainCircuit, CircleAlert, CircleCheck, GripVertical, Book, ChartBar, EllipsisVertical, X, LayoutGrid } from 'lucide-react';
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { toast } from "sonner";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "../components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "../components/ui/select";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "../components/ui/tooltip";
import { Textarea } from "../components/ui/textarea";
import clsx from 'clsx';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';
import { SupportModal } from '../components/dashboard/SupportModal';
import { SupportPopup } from '../components/dashboard/SupportPopup';
import { BottomNav } from '../components/BottomNav';
import { useMemoryEngine } from '../context/MemoryEngineContext';
import { useTimeTracking } from '../context/TimeTrackingContext';
import { useUserPreferences } from '../context/UserPreferencesContext';
import { 
    format, 
    isSameDay, 
    addDays, 
    startOfWeek, 
    endOfWeek, 
    eachDayOfInterval, 
    addWeeks, 
    subWeeks, 
    startOfMonth, 
    endOfMonth, 
    addMonths, 
    subMonths, 
    isSameMonth, 
    addYears, 
    subYears,
    startOfYear,
    endOfYear,
    eachMonthOfInterval
} from 'date-fns';
import { useDrag, useDrop } from 'react-dnd';

interface SchedulePlannerProps {
  onNavigate: (page: string) => void;
  onAddClick?: () => void;
  onClockClick?: () => void;
  onProfileClick?: () => void;
  onFocusSessionClick?: () => void;
  matrixTasks?: { id: string, title: string, important: boolean, urgent: boolean }[];
  onAddMatrixTask?: (task: any) => void;
  onDeleteMatrixTask?: (id: string) => void;
  onOpenMatrix?: () => void;
}

interface ScheduleBlock {
    id: string;
    title: string;
    date: string; // YYYY-MM-DD
    startTime: string; // "09:00"
    duration: number; // in hours
    type: 'class' | 'study' | 'assignment' | 'exam' | 'reading' | 'group_project' | 'lab' | 'workshop' | 'extracurricular' | 'break' | 'meal' | 'sport' | 'social' | 'other';
    description?: string;
    tasks?: { id: string, title: string }[];
}

const HOURS = Array.from({ length: 25 }, (_, i) => i); // 0 to 24 (Midnight to Midnight)

const ItemTypes = {
    BLOCK: 'block',
    REVIEW_ITEM: 'review_item'
};

// Helper to convert pixels to HH:MM time
const pixelsToTime = (pixels: number) => {
    // 1 pixel = 1 minute
    const totalMinutes = Math.max(0, Math.round(pixels));
    const hour = Math.floor(totalMinutes / 60);
    const minute = totalMinutes % 60;
    
    // Snap to 15 mins
    const snappedMinute = Math.round(minute / 15) * 15;
    
    let finalHour = hour;
    let finalMinute = snappedMinute;
    
    if (finalMinute === 60) {
        finalHour += 1;
        finalMinute = 0;
    }
    
    // Clamp between 00:00 and 23:45 (allow blocks to start late but not at 24:00 exactly if we consider it start time)
    if (finalHour < 0) finalHour = 0;
    if (finalHour > 23) finalHour = 23;

    return `${finalHour.toString().padStart(2, '0')}:${finalMinute.toString().padStart(2, '0')}`;
};

// Helper to infer task type from title
const inferTaskType = (title: string): ScheduleBlock['type'] => {
    const lowerTitle = title.toLowerCase();
    
    if (lowerTitle.includes('exam') || lowerTitle.includes('test') || lowerTitle.includes('quiz') || lowerTitle.includes('midterm') || lowerTitle.includes('final')) return 'exam';
    if (lowerTitle.includes('class') || lowerTitle.includes('lecture') || lowerTitle.includes('seminar')) return 'class';
    if (lowerTitle.includes('read') || lowerTitle.includes('chapter') || lowerTitle.includes('book') || lowerTitle.includes('paper')) return 'reading';
    if (lowerTitle.includes('group') || lowerTitle.includes('meeting') || lowerTitle.includes('project')) return 'group_project';
    if (lowerTitle.includes('lab') || lowerTitle.includes('experiment')) return 'lab';
    if (lowerTitle.includes('workshop')) return 'workshop';
    if (lowerTitle.includes('assignment') || lowerTitle.includes('homework') || lowerTitle.includes('essay') || lowerTitle.includes('report') || lowerTitle.includes('pset')) return 'assignment';
    if (lowerTitle.includes('practice') || lowerTitle.includes('training') || lowerTitle.includes('gym') || lowerTitle.includes('workout') || lowerTitle.includes('run') || lowerTitle.includes('sport') || lowerTitle.includes('yoga')) return 'sport';
    if (lowerTitle.includes('break') || lowerTitle.includes('rest') || lowerTitle.includes('nap')) return 'break';
    if (lowerTitle.includes('lunch') || lowerTitle.includes('dinner') || lowerTitle.includes('breakfast') || lowerTitle.includes('meal') || lowerTitle.includes('eat')) return 'meal';
    if (lowerTitle.includes('party') || lowerTitle.includes('friend') || lowerTitle.includes('social') || lowerTitle.includes('date') || lowerTitle.includes('hangout')) return 'social';
    if (lowerTitle.includes('club') || lowerTitle.includes('society') || lowerTitle.includes('activity')) return 'extracurricular';
    
    // Default to study if it sounds like studying
    if (lowerTitle.includes('study') || lowerTitle.includes('review') || lowerTitle.includes('revise') || lowerTitle.includes('learn') || lowerTitle.includes('prep')) return 'study';
    
    return 'other'; // Default fallback
};

// --- Sub Components for DnD ---

const DraggableBlock = ({ 
    block, 
    style, 
    getBlockColor,
    onDropTask,
    onView
}: { 
    block: ScheduleBlock, 
    style: React.CSSProperties, 
    getBlockColor: (t:string)=>string,
    onDropTask: (blockId: string, task: { id: string, title: string }) => void,
    onView: (block: ScheduleBlock) => void
}) => {
    const ref = useRef<HTMLDivElement>(null);

    // Make block draggable
    const [{ isDragging }, drag] = useDrag(() => ({
        type: ItemTypes.BLOCK,
        item: { id: block.id, duration: block.duration },
        collect: (monitor) => ({
            isDragging: !!monitor.isDragging(),
        }),
    }), [block.id, block.duration]);

    // Make block droppable (for tasks), only if it's a study block
    const [{ isOver, canDrop }, drop] = useDrop(() => ({
        accept: ItemTypes.REVIEW_ITEM,
        canDrop: () => block.type === 'study',
        drop: (item: { id: string, title: string }) => {
            onDropTask(block.id, item);
        },
        collect: (monitor) => ({
            isOver: !!monitor.isOver(),
            canDrop: !!monitor.canDrop(),
        }),
    }), [block.id, block.type, onDropTask]);

    drag(drop(ref));

    const isActive = canDrop && isOver;

    const isPlanned = block.id.startsWith('planned-');

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <div
                        ref={ref}
                        onClick={(e) => {
                            e.stopPropagation();
                            onView(block);
                        }}
                        className={clsx(
                            "absolute left-1 right-1 rounded-lg p-2 text-xs border overflow-hidden transition-all shadow-sm group cursor-pointer flex flex-col",
                            getBlockColor(block.type),
                            isPlanned ? "border-dashed border-2 opacity-80 hover:opacity-100" : "",
                            isDragging ? "opacity-50 z-50 scale-95" : "hover:z-10 hover:brightness-110 hover:shadow-md",
                            isActive ? "ring-2 ring-white ring-offset-2 ring-offset-[#1e1b4b] scale-105 z-20" : ""
                        )}
                        style={{ ...style }}
                    >
                        <div className="flex items-center justify-between mb-0.5 shrink-0">
                            <div className="font-bold truncate">
                                {isPlanned && <span className="mr-1 opacity-70">✨</span>}
                                {block.title}
                            </div>
                            <GripVertical size={12} className="opacity-0 group-hover:opacity-50" />
                        </div>
                        <div className="opacity-70 truncate mb-1 shrink-0">{block.startTime}</div>
                        
                        {/* Render Dropped Tasks */}
                        {block.tasks && block.tasks.length > 0 && (
                            <div className="mt-1 space-y-1 overflow-y-auto flex-1 pr-1 scrollbar-hide">
                                {block.tasks.map((task, i) => (
                                    <div key={`${task.id}-${i}`} className="bg-black/20 rounded px-1.5 py-0.5 flex items-center gap-1.5 truncate text-[10px]">
                                        <Book size={8} className="shrink-0 opacity-70" />
                                        <span className="truncate">{task.title}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                        
                        {isActive && (
                            <div className="absolute inset-0 bg-purple-500/20 flex items-center justify-center font-bold text-white backdrop-blur-[1px]">
                                Drop to Plan
                            </div>
                        )}
                    </div>
                </TooltipTrigger>
                <TooltipContent className="bg-[#1e1b4b] border-white/10 text-white p-3 max-w-xs z-50">
                     <div className="font-bold mb-1">{block.title}</div>
                     <div className="text-xs text-white/70 mb-2">{block.startTime} • {block.type} • {block.duration}h</div>
                     {block.description && <div className="text-xs text-white/90 border-t border-white/10 pt-2 mt-1">{block.description}</div>}
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
};

const DayColumn = ({ 
    date, 
    blocks, 
    onMoveBlock, 
    onAddBlockRequest, 
    getBlockColor,
    getBlockStyle,
    onDropTask,
    onViewBlock,
    onDropNewTask,
    ghostBlock
}: { 
    date: Date, 
    blocks: ScheduleBlock[], 
    onMoveBlock: (id: string, date: string, time: string) => void,
    onAddBlockRequest: (date: string, time: string) => void,
    getBlockColor: (t: string) => string,
    getBlockStyle: (b: ScheduleBlock) => React.CSSProperties,
    onDropTask: (blockId: string, task: { id: string, title: string }) => void,
    onViewBlock: (block: ScheduleBlock) => void,
    onDropNewTask?: (date: string, time: string, task: { id: string, title: string }) => void,
    ghostBlock: { date: string, startTime: string } | null
}) => {
    const ref = useRef<HTMLDivElement>(null);
    const dateStr = format(date, 'yyyy-MM-dd');

    const [{ isOver }, drop] = useDrop(() => ({
        accept: [ItemTypes.BLOCK, ItemTypes.REVIEW_ITEM],
        drop: (item: { id: string, title?: string }, monitor) => {
            if (!ref.current) return;
            const offset = monitor.getClientOffset();
            if (!offset) return;
            
            const hoverBoundingRect = ref.current.getBoundingClientRect();
            const hoverClientY = offset.y - hoverBoundingRect.top;
            
            const newTime = pixelsToTime(hoverClientY);
            const itemType = monitor.getItemType();

            if (itemType === ItemTypes.BLOCK) {
                onMoveBlock(item.id, dateStr, newTime);
            } else if (itemType === ItemTypes.REVIEW_ITEM && onDropNewTask) {
                onDropNewTask(dateStr, newTime, { id: item.id, title: item.title || 'Task' });
            }
        },
        collect: (monitor) => ({
            isOver: !!monitor.isOver(),
        }),
    }), [dateStr, onMoveBlock, onDropNewTask]);

    drop(ref);

    const handleClick = (e: React.MouseEvent) => {
        if (e.target !== e.currentTarget && e.target !== ref.current) return;
        if (!ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const clickY = e.clientY - rect.top;
        const time = pixelsToTime(clickY);
        onAddBlockRequest(dateStr, time);
    };

    return (
        <div 
            ref={ref} 
            onClick={handleClick}
            className={clsx(
                "relative h-full border-r border-white/5 transition-colors min-w-[100px]",
                isOver ? "bg-white/5" : ""
            )}
        >
             {blocks.map(block => (
                 <DraggableBlock 
                    key={block.id} 
                    block={block} 
                    style={getBlockStyle(block)}
                    getBlockColor={getBlockColor}
                    onDropTask={onDropTask}
                    onView={onViewBlock}
                 />
             ))}

             {/* Ghost Block for Click Feedback */}
             {ghostBlock && ghostBlock.date === dateStr && (
                 <div 
                    className="absolute left-1 right-1 rounded-lg p-2 border border-dashed border-white/40 bg-white/10 flex items-center justify-center text-xs animate-pulse"
                    style={{
                        top: getBlockStyle({ startTime: ghostBlock.startTime, duration: 1 } as any).top,
                        height: '60px'
                    }}
                 >
                     New Block
                 </div>
             )}
        </div>
    );
};

const DraggableReviewItem = ({ item }: { item: any }) => {
    const [{ isDragging }, drag] = useDrag(() => ({
        type: ItemTypes.REVIEW_ITEM,
        item: { id: item.id, title: `Review Item` }, // Simplified title for drag payload
        collect: (monitor) => ({
            isDragging: !!monitor.isDragging(),
        }),
    }), [item.id]);

    return (
        <div 
            ref={drag}
            className={clsx(
                "flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 hover:border-purple-500/30 transition-colors cursor-move group",
                isDragging ? "opacity-50" : ""
            )}
        >
            <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-purple-400"></div>
                <div>
                    <div className="text-sm text-white/80 font-medium">Review Item</div>
                    <div className="text-[10px] text-white/40">{item.subject || "General"}</div>
                </div>
            </div>
            <div className="flex items-center gap-2">
                <span className="text-xs text-white/40">{format(item.nextReviewDate, 'HH:mm')}</span>
                <GripVertical size={12} className="opacity-0 group-hover:opacity-50 text-white/40" />
            </div>
        </div>
    );
};

// --- Main Component ---

export default function SchedulePlanner({ 
    onNavigate, 
    onAddClick, 
    onClockClick, 
    onProfileClick, 
    onFocusSessionClick,
    matrixTasks = [],
    onAddMatrixTask,
    onDeleteMatrixTask,
    onOpenMatrix 
}: SchedulePlannerProps) {
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const { preferences, addPreferredStudyHour, removePreferredStudyHour } = useUserPreferences();
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);
  const [isAvailabilityOpen, setIsAvailabilityOpen] = useState(false);
  
  // Availability Form State
  const [availDay, setAvailDay] = useState('1'); // 1 = Monday
  const [availStart, setAvailStart] = useState('09:00');
  const [availEnd, setAvailEnd] = useState('11:00');

  const handleAddAvailability = () => {
      if (!availStart || !availEnd) return;
      
      const dayIndex = parseInt(availDay);
      const existingSlot = preferences.preferredStudyHours?.find(slot => slot.day === dayIndex);
      
      if (existingSlot) {
          toast.error(`You already have a study slot for ${WEEKDAYS[dayIndex]}. Remove it first to add a new one.`);
          return;
      }

      addPreferredStudyHour({
          day: dayIndex,
          start: availStart,
          end: availEnd
      });
  };

  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // Matrix state now handled by parent via props

  const handleDropNewTask = useCallback((date: string, time: string, task: { id: string, title: string }) => {
      const newBlock: ScheduleBlock = {
          id: Math.random().toString(36).substr(2, 9),
          title: task.title,
          date: date,
          startTime: time,
          duration: 1,
          type: inferTaskType(task.title),
          tasks: [task]
      };
      setSchedule(prev => [...prev, newBlock]);
  }, []);

  // Calendar State
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'week' | 'month' | 'year'>('week');
  
  // Schedule Data
  const [schedule, setSchedule] = useState<ScheduleBlock[]>([]);
  
  // Initialize with some dummy data relative to today
  useEffect(() => {
    // Empty schedule for production feel
    setSchedule([]);
  }, []);

  // UI State
  const [isAddBlockOpen, setIsAddBlockOpen] = useState(false);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [ghostBlock, setGhostBlock] = useState<{ date: string, startTime: string } | null>(null);
  const [viewingBlock, setViewingBlock] = useState<ScheduleBlock | null>(null);

  // Form State
  const [blockTitle, setBlockTitle] = useState('');
  const [blockDescription, setBlockDescription] = useState('');
  const [blockDate, setBlockDate] = useState('');
  const [blockStart, setBlockStart] = useState('09:00');
  const [blockDuration, setBlockDuration] = useState('1');
  const [blockType, setBlockType] = useState<'class' | 'study' | 'assignment' | 'exam' | 'reading' | 'group_project' | 'lab' | 'workshop' | 'extracurricular' | 'break' | 'meal' | 'sport' | 'social' | 'other'>('study');

  const { getMemorySnapshot } = useMemoryEngine();
  const snapshot = getMemorySnapshot();
  
  // Time Tracking Stats
  const { getTodayStats } = useTimeTracking();
  const [stats, setStats] = useState({ activeSeconds: 0, passiveSeconds: 0 });

  // Refresh stats periodically
  useEffect(() => {
      setStats(getTodayStats());
      const interval = setInterval(() => {
          setStats(getTodayStats());
      }, 5000);
      return () => clearInterval(interval);
  }, [getTodayStats]);

  const handleSaveBlock = () => {
    if (!blockTitle) return;
    
    if (editingBlockId) {
        // Update existing
        setSchedule(prev => prev.map(b => b.id === editingBlockId ? {
            ...b,
            title: blockTitle,
            description: blockDescription,
            date: blockDate,
            startTime: blockStart,
            duration: parseFloat(blockDuration),
            type: blockType
        } : b));
    } else {
        // Create new
        const newBlock: ScheduleBlock = {
            id: Math.random().toString(36).substr(2, 9),
            title: blockTitle,
            description: blockDescription,
            date: blockDate,
            startTime: blockStart,
            duration: parseFloat(blockDuration),
            type: blockType,
            tasks: []
        };
        setSchedule([...schedule, newBlock]);
    }
    
    setEditingBlockId(null);
    setIsAddBlockOpen(false);
    setGhostBlock(null);
  };

  const handleDeleteBlock = () => {
      if (editingBlockId) {
          setSchedule(prev => prev.filter(b => b.id !== editingBlockId));
          setEditingBlockId(null);
          setIsAddBlockOpen(false);
      }
  };

  const moveBlock = useCallback((id: string, date: string, newStart: string) => {
      setSchedule(prev => prev.map(block => {
          if (block.id === id) {
              return { ...block, date, startTime: newStart };
          }
          return block;
      }));
  }, []);

  const handleDropTask = useCallback((blockId: string, task: { id: string, title: string }) => {
      setSchedule(prev => prev.map(block => {
          if (block.id === blockId) {
              const currentTasks = block.tasks || [];
              if (currentTasks.some(t => t.id === task.id)) return block;
              return { ...block, tasks: [...currentTasks, task] };
          }
          return block;
      }));
  }, []);

  const openAddBlockModal = useCallback((date: string, time: string) => {
      setBlockDate(date);
      setBlockStart(time);
      setBlockTitle('');
      setBlockDescription('');
      setBlockDuration('1');
      setBlockType('study');
      setEditingBlockId(null);
      setGhostBlock({ date, startTime: time });
      setIsAddBlockOpen(true);
  }, []);

  const openEditBlockModal = useCallback((block: ScheduleBlock) => {
      setBlockDate(block.date);
      setBlockStart(block.startTime);
      setBlockTitle(block.title);
      setBlockDescription(block.description || '');
      setBlockDuration(block.duration.toString());
      setBlockType(block.type);
      setEditingBlockId(block.id);
      setIsAddBlockOpen(true);
  }, []);

  const getBlockStyle = (block: { startTime: string, duration: number }) => {
      const startHour = parseInt(block.startTime.split(':')[0]);
      const startMin = parseInt(block.startTime.split(':')[1]);
      const topOffset = startHour * 60 + startMin; // minutes from midnight
      const height = block.duration * 60;

      return {
          top: `${topOffset}px`,
          height: `${height}px`,
      };
  };

  const getBlockColor = (type: string) => {
      switch (type) {
          case 'class': return 'bg-blue-500/20 border-blue-500/40 text-blue-200';
          case 'study': return 'bg-purple-500/20 border-purple-500/40 text-purple-200';
          case 'assignment': return 'bg-amber-500/20 border-amber-500/40 text-amber-200';
          case 'exam': return 'bg-red-500/20 border-red-500/40 text-red-200';
          case 'reading': return 'bg-indigo-500/20 border-indigo-500/40 text-indigo-200';
          case 'group_project': return 'bg-teal-500/20 border-teal-500/40 text-teal-200';
          case 'lab': return 'bg-cyan-500/20 border-cyan-500/40 text-cyan-200';
          case 'workshop': return 'bg-violet-500/20 border-violet-500/40 text-violet-200';
          case 'extracurricular': return 'bg-pink-500/20 border-pink-500/40 text-pink-200';
          case 'break': return 'bg-slate-500/20 border-slate-500/40 text-slate-200';
          case 'meal': return 'bg-green-500/20 border-green-500/40 text-green-200';
          case 'sport': return 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200';
          case 'social': return 'bg-yellow-500/20 border-yellow-500/40 text-yellow-200';
          default: return 'bg-gray-500/20 border-gray-500/40 text-gray-200';
      }
  };

  // --- Calendar Logic ---

  const handlePrev = () => {
      if (viewMode === 'week') setCurrentDate(d => subWeeks(d, 1));
      if (viewMode === 'month') setCurrentDate(d => subMonths(d, 1));
      if (viewMode === 'year') setCurrentDate(d => subYears(d, 1));
  };

  const handleNext = () => {
      if (viewMode === 'week') setCurrentDate(d => addWeeks(d, 1));
      if (viewMode === 'month') setCurrentDate(d => addMonths(d, 1));
      if (viewMode === 'year') setCurrentDate(d => addYears(d, 1));
  };

  const handleToday = () => {
      setCurrentDate(new Date());
      setViewMode('week');
  };

  const viewTitle = useMemo(() => {
      if (viewMode === 'week') return format(currentDate, 'MMMM yyyy');
      if (viewMode === 'month') return format(currentDate, 'MMMM yyyy');
      if (viewMode === 'year') return format(currentDate, 'yyyy');
      return '';
  }, [currentDate, viewMode]);

  // --- Stability Forecast & Planned Blocks Logic ---
  
  const reviewStats = useMemo(() => {
      // @ts-ignore - items might come from DB with more props than typed
      const allItems = Object.values(snapshot.items) as any[];
      const now = new Date();
      
      const overdue = allItems.filter(i => {
          const due = i.nextReviewDate ? new Date(i.nextReviewDate) : new Date(i.nextReview || 0);
          return due <= now && (i.activated !== false);
      });
      
      const upcoming = allItems.filter(i => {
          const due = i.nextReviewDate ? new Date(i.nextReviewDate) : new Date(i.nextReview || 0);
          return due > now && (i.activated !== false);
      });

      // Group upcoming by subject
      const groupedBySubject: Record<string, typeof allItems> = {};
      upcoming.forEach(item => {
          const subject = item.subject || 'General';
          if (!groupedBySubject[subject]) groupedBySubject[subject] = [];
          groupedBySubject[subject].push(item);
      });
      
      // Calculate Stats
      const todayEnd = new Date(now);
      todayEnd.setHours(23, 59, 59, 999);
      
      const tomorrowEnd = addDays(todayEnd, 1);
      const weekEnd = endOfWeek(now);
      
      const stats = {
          today: overdue.length + upcoming.filter(i => (i.nextReview || 0) <= todayEnd.getTime()).length,
          tomorrow: upcoming.filter(i => (i.nextReview || 0) > todayEnd.getTime() && (i.nextReview || 0) <= tomorrowEnd.getTime()).length,
          week: overdue.length + upcoming.filter(i => (i.nextReview || 0) <= weekEnd.getTime()).length,
          total: allItems.filter(i => i.activated !== false).length
      };

      return { overdue, upcoming, groupedBySubject, stats, allItems };
  }, [snapshot]);

  // Generate Suggested Blocks from Preferred Hours + Review Items
  const suggestedBlocks = useMemo(() => {
      const blocks: ScheduleBlock[] = [];
      const prefs = preferences.preferredStudyHours || [];
      if (prefs.length === 0) return blocks;

      const { overdue, upcoming } = reviewStats;
      // Clone arrays to consume them
      const pendingOverdue = [...overdue];
      const pendingUpcoming = [...upcoming];

      // Helper to find items due on a specific date
      const getItemsForDate = (date: Date) => {
          const dateStart = new Date(date); dateStart.setHours(0,0,0,0);
          const dateEnd = new Date(date); dateEnd.setHours(23,59,59,999);
          
          const items: any[] = [];
          
          // 1. Add all overdue items to the FIRST available slot (usually today)
          if (isSameDay(date, new Date())) {
              items.push(...pendingOverdue);
          }

          // 2. Add items due on this specific day
          const dueToday = pendingUpcoming.filter(i => {
              const due = i.nextReviewDate ? new Date(i.nextReviewDate) : new Date(i.nextReview || 0);
              return due >= dateStart && due <= dateEnd;
          });
          items.push(...dueToday);

          return items;
      };

      // Generate blocks for the next 30 days to cover view
      const today = new Date();
      // Look back a few days and forward a few weeks
      const start = subWeeks(today, 1);
      const end = addWeeks(today, 4);
      const days = eachDayOfInterval({ start, end });

      days.forEach(day => {
          const dayIndex = day.getDay(); // 0-6
          const pref = prefs.find(p => p.day === dayIndex);
          
          if (pref) {
              const dayString = format(day, 'yyyy-MM-dd');
              const items = getItemsForDate(day);
              
              // Only create block if there are items OR just to show the slot?
              // User said "The planned revisions... will be displayed in the times slots chosen"
              // implying we show the slot regardless, but populated with revisions.
              
              // Map items to simple task format
              const tasks = items.map(i => ({
                  id: i.id,
                  title: i.question ? `Review: ${i.question.substring(0, 20)}...` : 
                         i.title ? i.title : 
                         `Review Item ${i.id.substring(0, 4)}`
              }));

              if (tasks.length > 0) {
                 blocks.push({
                     id: `planned-${dayString}`,
                     title: 'Planned Study',
                     date: dayString,
                     startTime: pref.start,
                     duration: 2, // Default duration if not calcable, but let's try to calc
                     type: 'study',
                     description: 'Auto-scheduled based on your preferences',
                     tasks: tasks,
                     // Add a special flag for styling if needed, handled via ID convention or type check
                 });
                 
                 // Update duration based on pref
                 const [startH, startM] = pref.start.split(':').map(Number);
                 const [endH, endM] = pref.end.split(':').map(Number);
                 const duration = (endH + endM/60) - (startH + startM/60);
                 blocks[blocks.length-1].duration = Math.max(0.5, duration);
              }
          }
      });

      return blocks;
  }, [preferences.preferredStudyHours, reviewStats]);

  // Merge suggested blocks with real schedule
  // Real schedule takes precedence? Or we show both?
  // Let's filter out suggested blocks if a real block overlaps perfectly? 
  // For now, simple merge.
  const displayBlocks = useMemo(() => {
      return [...schedule, ...suggestedBlocks];
  }, [schedule, suggestedBlocks]);

  // --- Renderers ---

  const renderWeekView = () => {
      const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
      const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });
      const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

      return (
          <div className="overflow-auto h-full scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
              <div className="min-w-[700px]">
                   <div className="grid grid-cols-8 gap-4 mb-4 border-b border-white/5 pb-4 sticky top-0 bg-[#1e1b4b] z-20 pt-2">
                        <div className="text-center text-white/40 font-medium">Time</div>
                        {days.map(day => (
                            <div key={day.toISOString()} className={clsx("text-center", isSameDay(day, new Date()) ? "text-purple-400" : "text-white")}>
                                <div className="text-xs opacity-50 uppercase font-bold">{format(day, 'EEE')}</div>
                                <div className="text-xl font-bold">{format(day, 'd')}</div>
                            </div>
                        ))}
                   </div>
                   
                   <div className="relative mb-8" style={{ height: `${HOURS.length * 60}px` }}>
                        {HOURS.map((hour, i) => (
                            <div key={hour} className="absolute w-full flex items-start pointer-events-none" style={{ top: `${i * 60}px` }}>
                                <div className="w-[12.5%] text-center text-xs text-white/40 -mt-2 pr-4">
                                    {hour === 0 || hour === 24 ? '12 AM' : hour > 12 ? `${hour - 12} PM` : hour === 12 ? '12 PM' : `${hour} AM`}
                                </div>
                                <div className="w-[87.5%] h-[1px] bg-white/5 transition-colors"></div>
                            </div>
                        ))}

                        <div className="absolute inset-0 grid grid-cols-8 h-full">
                            <div className="border-r border-white/5 pointer-events-none"></div>
                            {days.map(day => {
                                const dayStr = format(day, 'yyyy-MM-dd');
                                const dayBlocks = displayBlocks.filter(b => b.date === dayStr);
                                return (
                                    <DayColumn 
                                        key={dayStr}
                                        date={day}
                                        blocks={dayBlocks}
                                        onMoveBlock={moveBlock}
                                        onAddBlockRequest={openAddBlockModal}
                                        getBlockColor={getBlockColor}
                                        getBlockStyle={getBlockStyle}
                                        onDropTask={handleDropTask}
                                        onViewBlock={setViewingBlock}
                                        onDropNewTask={handleDropNewTask}
                                        ghostBlock={ghostBlock}
                                    />
                                );
                            })}
                        </div>
                   </div>
              </div>
          </div>
      );
  };

  const renderMonthView = () => {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(currentDate);
      const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
      const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
      const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

      const weeks = [];
      for (let i = 0; i < days.length; i += 7) {
          weeks.push(days.slice(i, i + 7));
      }

      return (
          <div className="h-[780px] flex flex-col">
               <div className="grid grid-cols-7 mb-4">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
                        <div key={d} className="text-center text-white/40 font-bold uppercase text-sm">{d}</div>
                    ))}
               </div>
               <div className="flex-1 grid grid-rows-5 md:grid-rows-6 gap-1">
                    {days.map(day => {
                        const dayStr = format(day, 'yyyy-MM-dd');
                        const isCurrentMonth = isSameMonth(day, currentDate);
                        const dayBlocks = displayBlocks.filter(b => b.date === dayStr);
                        
                        return (
                            <div 
                                key={dayStr} 
                                onClick={() => {
                                    setCurrentDate(day);
                                    setViewMode('week');
                                }}
                                className={clsx(
                                    "border border-white/5 p-2 rounded-lg relative hover:bg-white/5 transition-colors cursor-pointer",
                                    !isCurrentMonth && "opacity-30"
                                )}
                            >
                                <div className={clsx("text-sm font-medium mb-1", isSameDay(day, new Date()) && "text-purple-400 font-bold")}>
                                    {format(day, 'd')}
                                </div>
                                <div className="space-y-1 overflow-hidden max-h-[80px]">
                                    {dayBlocks.slice(0, 3).map(block => (
                                        <div key={block.id} className={clsx("text-[10px] px-1 rounded truncate", getBlockColor(block.type).split(' ')[0])}>
                                            {block.title}
                                        </div>
                                    ))}
                                    {dayBlocks.length > 3 && (
                                        <div className="text-[10px] text-white/40 text-center">+{dayBlocks.length - 3} more</div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
               </div>
          </div>
      );
  };

  const renderYearView = () => {
      const yearStart = startOfYear(currentDate);
      const yearEnd = endOfYear(currentDate);
      const months = eachMonthOfInterval({ start: yearStart, end: yearEnd });

      return (
          <div className="h-[780px] overflow-y-auto">
               <div className="grid grid-cols-3 md:grid-cols-4 gap-6">
                    {months.map(month => (
                         <div 
                            key={month.toISOString()} 
                            onClick={() => {
                                setCurrentDate(month);
                                setViewMode('month');
                            }}
                            className="bg-white/5 rounded-xl p-4 border border-white/5 hover:border-purple-500/50 cursor-pointer transition-colors"
                         >
                             <div className="text-center font-bold mb-3 text-white/80">{format(month, 'MMMM')}</div>
                             <div className="grid grid-cols-7 gap-1 text-[8px] text-center">
                                 {eachDayOfInterval({ 
                                     start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }), 
                                     end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }) 
                                 }).map(day => (
                                     <div key={day.toISOString()} className={clsx(
                                         "aspect-square flex items-center justify-center rounded-sm",
                                         isSameMonth(day, month) ? "text-white/60" : "text-white/10",
                                         schedule.some(b => b.date === format(day, 'yyyy-MM-dd')) && isSameMonth(day, month) && "bg-purple-500/30 text-white font-bold"
                                     )}>
                                         {format(day, 'd')}
                                     </div>
                                 ))}
                             </div>
                         </div>
                    ))}
               </div>
          </div>
      );
  };

  // --- Helpers ---
  const formatTime = (seconds: number) => {
      const h = Math.floor(seconds / 3600);
      const m = Math.floor((seconds % 3600) / 60);
      if (h > 0) return `${h}h ${m}m`;
      return `${m}m`;
  };

  return (
    <div className="min-h-screen text-white font-sans selection:bg-purple-500/30 transition-colors duration-500">
      <Sidebar currentPage="Schedule" onNavigate={onNavigate} onSupportClick={() => setIsSupportPopupOpen(true)} />

      <main className={`relative z-1 min-h-screen transition-all duration-300 ${isCollapsed ? 'pl-20' : 'pl-64'}`}>
        <div id="tour-schedule-view" className="p-8 max-w-[1600px] mx-auto">
          {/* Top Bar */}
          <div className="flex items-center justify-between mb-8">
             <div className="flex items-center gap-6">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-1">Schedule & Reviews</h1>
                    <p className="text-white/60">Plan your week and track stability updates</p>
                </div>
             </div>
             
             <div className="flex items-center gap-4">
                 <Button 
                    variant="outline"
                    onClick={() => setIsAvailabilityOpen(true)}
                    className="border-white/10 hover:bg-white/5 text-white bg-transparent"
                 >
                     <Clock size={16} className="mr-2" /> Study Hours
                 </Button>
                 <Button 
                    id="tour-brain-dump"
                    variant="outline"
                    onClick={() => onOpenMatrix?.()}
                    className="border-white/10 hover:bg-white/5 text-white bg-transparent"
                 >
                     <LayoutGrid size={16} className="mr-2" /> Brain Dump
                 </Button>
                 <Button 
                    onClick={() => {
                        const todayStr = format(new Date(), 'yyyy-MM-dd');
                        openAddBlockModal(todayStr, '09:00');
                    }}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                 >
                     <Plus size={16} className="mr-2" /> Add Block
                 </Button>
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

          <div className="grid grid-cols-12 gap-6">
            {/* Calendar View Area */}
            <div className="col-span-8 bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-6 shadow-xl flex flex-col">
                <div className="flex items-center justify-between mb-6">
                    {/* Date Controls */}
                    <div className="flex items-center gap-2">
                        <Button 
                            variant="secondary" 
                            size="sm"
                            onClick={handleToday}
                            className="h-9 bg-[#2e2b5b]/60 border border-white/10 hover:bg-white/10 text-white font-medium shadow-none"
                        >
                            Today
                        </Button>
                        <div className="flex items-center bg-[#2e2b5b]/60 rounded-lg p-1 border border-white/10">
                            <button onClick={handlePrev} className="p-1.5 hover:bg-white/10 rounded-md text-white/70"><ChevronLeft size={18}/></button>
                            <div className="px-4 text-sm font-bold min-w-[140px] text-center select-none">{viewTitle}</div>
                            <button onClick={handleNext} className="p-1.5 hover:bg-white/10 rounded-md text-white/70"><ChevronRight size={18}/></button>
                        </div>
                    </div>

                    {/* View Toggles */}
                    <div className="flex bg-[#2e2b5b]/60 rounded-lg p-1 border border-white/10">
                        {['week', 'month', 'year'].map((v) => (
                            <button
                                key={v}
                                onClick={() => setViewMode(v as any)}
                                className={clsx(
                                    "px-4 py-1.5 rounded-md text-sm font-medium transition-all capitalize",
                                    viewMode === v ? "bg-purple-600 text-white shadow-sm" : "text-white/50 hover:text-white"
                                )}
                            >
                                {v}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1 overflow-hidden">
                    {viewMode === 'week' && renderWeekView()}
                    {viewMode === 'month' && renderMonthView()}
                    {viewMode === 'year' && renderYearView()}
                </div>
            </div>

            {/* Sidebar Stats Area */}
            <div className="col-span-4 space-y-6">
                
                {/* 1. Time Tracking */}
                <div className="bg-[#1e1b4b]/60 backdrop-blur-md rounded-2xl border border-white/10 p-5 shadow-xl">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                            <ChartBar size={20} />
                        </div>
                        <h2 className="text-lg font-bold text-white">Today's Focus</h2>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                            <div className="text-xs text-white/40 uppercase font-bold mb-1">Active Learning</div>
                            <div className="text-2xl font-bold text-purple-400">{formatTime(stats.activeSeconds)}</div>
                        </div>
                        <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                            <div className="text-xs text-white/40 uppercase font-bold mb-1">Passive Learning</div>
                            <div className="text-2xl font-bold text-blue-400">{formatTime(stats.passiveSeconds)}</div>
                        </div>
                    </div>
                </div>

                {/* 2. Stability Forecast Summary */}
                <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-6 shadow-xl overflow-hidden">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400">
                            <BrainCircuit size={20} />
                        </div>
                        <h2 className="text-lg font-bold text-white">Stability Forecast</h2>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-6">
                        <div className="bg-white/5 p-3 rounded-lg border border-white/5 text-center">
                            <div className="text-2xl font-bold text-white">{reviewStats.stats.today}</div>
                            <div className="text-[10px] uppercase tracking-wider text-white/40 font-bold">Today</div>
                        </div>
                        <div className="bg-white/5 p-3 rounded-lg border border-white/5 text-center">
                            <div className="text-2xl font-bold text-white/70">{reviewStats.stats.tomorrow}</div>
                            <div className="text-[10px] uppercase tracking-wider text-white/40 font-bold">Tomorrow</div>
                        </div>
                        <div className="bg-white/5 p-3 rounded-lg border border-white/5 text-center">
                            <div className="text-2xl font-bold text-white/70">{reviewStats.stats.week}</div>
                            <div className="text-[10px] uppercase tracking-wider text-white/40 font-bold">Week</div>
                        </div>
                        <div className="bg-white/5 p-3 rounded-lg border border-white/5 text-center">
                            <div className="text-2xl font-bold text-white/70">{reviewStats.stats.total}</div>
                            <div className="text-[10px] uppercase tracking-wider text-white/40 font-bold">Active Total</div>
                        </div>
                    </div>

                    <div className="space-y-4 h-[300px] overflow-y-auto pr-2">
                        {Object.entries(reviewStats.groupedBySubject).map(([subject, items]) => (
                            <div key={subject}>
                                <div className="flex items-center justify-between mb-2 sticky top-0 bg-[#2b2855] py-1 z-10">
                                    <h3 className="text-xs font-bold text-white/60 uppercase">{subject}</h3>
                                    <span className="text-[10px] bg-white/10 px-1.5 rounded text-white/60">{items.length}</span>
                                </div>
                                <div className="space-y-2">
                                    {items.slice(0, 5).map(item => (
                                        <DraggableReviewItem key={item.id} item={item} />
                                    ))}
                                    {items.length > 5 && (
                                        <div className="text-center text-xs text-white/30 italic">
                                            + {items.length - 5} more
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 3. Prioritization Summary */}
                <div className="bg-[#1e1b4b]/60 backdrop-blur-md rounded-2xl border border-white/10 p-5 shadow-xl">
                     <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-emerald-500/20 rounded-lg text-emerald-400">
                            <LayoutGrid size={20} />
                        </div>
                        <h2 className="text-lg font-bold text-white">Brain Dump</h2>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                            <div className="text-xs text-white/40 uppercase font-bold mb-1">Do Now</div>
                            <div className="text-2xl font-bold text-emerald-400">
                                {matrixTasks.filter(t => t.important && t.urgent).length}
                            </div>
                        </div>
                         <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                            <div className="text-xs text-white/40 uppercase font-bold mb-1">Schedule</div>
                             <div className="text-2xl font-bold text-blue-400">
                                {matrixTasks.filter(t => t.important && !t.urgent).length}
                            </div>
                        </div>
                        <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                            <div className="text-xs text-white/40 uppercase font-bold mb-1">Delegate</div>
                             <div className="text-2xl font-bold text-orange-400">
                                {matrixTasks.filter(t => !t.important && t.urgent).length}
                            </div>
                        </div>
                        <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                            <div className="text-xs text-white/40 uppercase font-bold mb-1">Eliminate</div>
                             <div className="text-2xl font-bold text-gray-400">
                                {matrixTasks.filter(t => !t.important && !t.urgent).length}
                            </div>
                        </div>
                    </div>
                </div>

                {/* 4. Due Now Action Card */}
                {reviewStats.overdue.length > 0 && (
                    <div className="bg-[#1e1b4b]/60 backdrop-blur-md rounded-2xl border border-red-500/20 p-6 shadow-xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 blur-3xl rounded-full -mr-16 -mt-16 pointer-events-none"></div>
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-red-500/20 rounded-lg text-red-400">
                                <CircleAlert size={20} />
                            </div>
                            <h2 className="text-xl font-bold text-white">Action Required</h2>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-end gap-2">
                                <span className="text-4xl font-bold text-white">{reviewStats.overdue.length}</span>
                                <span className="text-white/60 mb-1">overdue items</span>
                            </div>
                            <Button 
                                onClick={() => onNavigate('PracticeNow')}
                                className="w-full bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/20"
                            >
                                Practice Now
                            </Button>
                        </div>
                    </div>
                )}
            </div>
          </div>
        </div>

        {/* Manage Availability Dialog */}
        <Dialog open={isAvailabilityOpen} onOpenChange={setIsAvailabilityOpen}>
            <DialogContent className="bg-[#1e1b4b] border-white/10 text-white sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Preferred Study Hours</DialogTitle>
                </DialogHeader>
                <div className="space-y-6 py-4">
                    <div className="bg-white/5 p-4 rounded-lg border border-white/5 space-y-4">
                        <h3 className="text-sm font-bold text-white/80">Add New Slot</h3>
                        <div className="grid grid-cols-3 gap-3">
                            <div className="col-span-3">
                                <label className="text-xs text-white/60 mb-1 block">Day</label>
                                <Select value={availDay} onValueChange={setAvailDay}>
                                    <SelectTrigger className="bg-white/5 border-white/10 text-white h-9">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                        {WEEKDAYS.map((day, i) => (
                                            <SelectItem key={i} value={i.toString()}>{day}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <label className="text-xs text-white/60 mb-1 block">Start</label>
                                <Input type="time" value={availStart} onChange={(e) => setAvailStart(e.target.value)} className="bg-white/5 border-white/10 text-white h-9" />
                            </div>
                            <div>
                                <label className="text-xs text-white/60 mb-1 block">End</label>
                                <Input type="time" value={availEnd} onChange={(e) => setAvailEnd(e.target.value)} className="bg-white/5 border-white/10 text-white h-9" />
                            </div>
                            <div className="flex items-end">
                                <Button onClick={handleAddAvailability} className="w-full bg-purple-600 hover:bg-purple-700 h-9">Add</Button>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <h3 className="text-sm font-bold text-white/80">Current Schedule</h3>
                        <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2">
                            {preferences.preferredStudyHours && preferences.preferredStudyHours.length > 0 ? (
                                preferences.preferredStudyHours.map((slot, i) => (
                                    <div key={i} className="flex items-center justify-between p-3 rounded bg-white/5 border border-white/5">
                                        <div className="flex items-center gap-3">
                                            <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
                                            <div>
                                                <div className="text-sm font-medium">{WEEKDAYS[slot.day]}</div>
                                                <div className="text-xs text-white/60">{slot.start} - {slot.end}</div>
                                            </div>
                                        </div>
                                        <button onClick={() => removePreferredStudyHour(i)} className="text-white/40 hover:text-red-400 transition-colors p-1">
                                            <X size={14} />
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-4 text-white/40 text-sm italic">
                                    No preferred hours set. The engine will rely on your Chronotype.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsAvailabilityOpen(false)} className="bg-transparent border-white/10 text-white hover:bg-white/5">Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

        {/* Add/Edit Block Dialog */}
        <Dialog open={isAddBlockOpen} onOpenChange={(open) => {
            setIsAddBlockOpen(open);
            if (!open) {
                setEditingBlockId(null);
                setGhostBlock(null);
            }
        }}>
            <DialogContent aria-describedby={undefined} className="bg-[#1e1b4b] border-white/10 text-white sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{editingBlockId ? 'Edit Schedule Block' : 'Add Schedule Block'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/60">Title</label>
                        <Input 
                            value={blockTitle}
                            onChange={(e) => setBlockTitle(e.target.value)}
                            placeholder="e.g., Study Session"
                            className="bg-white/5 border-white/10 text-white"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/60">Description (Optional)</label>
                        <Textarea 
                            value={blockDescription}
                            onChange={(e) => setBlockDescription(e.target.value)}
                            placeholder="Add details about this block..."
                            className="bg-white/5 border-white/10 text-white min-h-[80px]"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-white/60">Date</label>
                            <Input 
                                type="date"
                                value={blockDate}
                                onChange={(e) => setBlockDate(e.target.value)}
                                className="bg-white/5 border-white/10 text-white"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-white/60">Type</label>
                            <Select value={blockType} onValueChange={(val: any) => setBlockType(val)}>
                                <SelectTrigger className="bg-white/5 border-white/10 text-white">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-[#1e1b4b] border-white/10 text-white max-h-[200px]">
                                    <SelectItem value="class">Class</SelectItem>
                                    <SelectItem value="study">Study</SelectItem>
                                    <SelectItem value="assignment">Assignment</SelectItem>
                                    <SelectItem value="exam">Exam</SelectItem>
                                    <SelectItem value="reading">Reading</SelectItem>
                                    <SelectItem value="group_project">Group Project</SelectItem>
                                    <SelectItem value="lab">Lab</SelectItem>
                                    <SelectItem value="workshop">Workshop</SelectItem>
                                    <SelectItem value="extracurricular">Extracurricular</SelectItem>
                                    <SelectItem value="break">Break</SelectItem>
                                    <SelectItem value="meal">Meal</SelectItem>
                                    <SelectItem value="sport">Sport</SelectItem>
                                    <SelectItem value="social">Social</SelectItem>
                                    <SelectItem value="other">Other</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-white/60">Start Time</label>
                            <Input 
                                type="time"
                                value={blockStart}
                                onChange={(e) => setBlockStart(e.target.value)}
                                className="bg-white/5 border-white/10 text-white"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-white/60">Duration (Hours)</label>
                            <Input 
                                type="number"
                                min="0.5"
                                step="0.5"
                                max="12"
                                value={blockDuration}
                                onChange={(e) => setBlockDuration(e.target.value)}
                                className="bg-white/5 border-white/10 text-white"
                            />
                        </div>
                    </div>
                </div>
                <DialogFooter className="flex justify-between sm:justify-between">
                    {editingBlockId ? (
                        <Button variant="destructive" onClick={handleDeleteBlock} className="bg-red-500/20 text-red-400 hover:bg-red-500/30 border-none">Delete</Button>
                    ) : <div></div>}
                    <div className="flex gap-2">
                         <Button variant="outline" onClick={() => setIsAddBlockOpen(false)} className="bg-transparent border-white/10 text-white hover:bg-white/5">Cancel</Button>
                         <Button onClick={handleSaveBlock} className="bg-purple-600 hover:bg-purple-700 text-white">Save Block</Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>

        {/* View Block Details Dialog */}
        <Dialog open={!!viewingBlock} onOpenChange={(open) => !open && setViewingBlock(null)}>
            <DialogContent aria-describedby={undefined} className="bg-[#1e1b4b] border-white/10 text-white sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center justify-between">
                        <span>Block Details</span>
                        {viewingBlock && (
                             <span className={clsx("text-xs px-2 py-0.5 rounded uppercase font-bold border", 
                                getBlockColor(viewingBlock.type)
                             )}>
                                {viewingBlock.type.replace('_', ' ')}
                             </span>
                        )}
                    </DialogTitle>
                </DialogHeader>
                {viewingBlock && (
                    <div className="space-y-4 py-2">
                         <div>
                             <h3 className="text-xl font-bold">{viewingBlock.title}</h3>
                             <div className="text-white/60 flex items-center gap-2 mt-1">
                                 <Clock size={14} />
                                 <span>{viewingBlock.startTime} ({viewingBlock.duration}h)</span>
                                 <span className="text-white/20">|</span>
                                 <CalendarIcon size={14} />
                                 <span>{viewingBlock.date}</span>
                             </div>
                         </div>
                         
                         {viewingBlock.description && (
                             <div className="bg-white/5 rounded-lg p-3 text-sm text-white/80 whitespace-pre-wrap border border-white/5">
                                 {viewingBlock.description}
                             </div>
                         )}

                         {viewingBlock.tasks && viewingBlock.tasks.length > 0 && (
                             <div>
                                 <div className="text-xs font-bold text-white/40 uppercase mb-2">Planned Tasks</div>
                                 <div className="space-y-1">
                                     {viewingBlock.tasks.map((task, i) => (
                                         <div key={i} className="flex items-center gap-2 text-sm text-white/80 bg-black/20 p-2 rounded">
                                             <Book size={14} className="text-purple-400" />
                                             {task.title}
                                         </div>
                                     ))}
                                 </div>
                             </div>
                         )}
                    </div>
                )}
                <DialogFooter className="sm:justify-end gap-2">
                     <Button variant="outline" onClick={() => setViewingBlock(null)} className="bg-transparent border-white/10 text-white hover:bg-white/5">Close</Button>
                     <Button 
                        onClick={() => {
                            if (viewingBlock) {
                                openEditBlockModal(viewingBlock);
                                setViewingBlock(null);
                            }
                        }} 
                        className="bg-white/10 hover:bg-white/20 text-white border border-white/10"
                     >
                        Edit Block
                     </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

        <div className="fixed bottom-8 right-8 z-50">
            <button 
                id="tour-chatbot"
                onClick={() => setIsChatbotOpen(true)}
                className="w-14 h-14 rounded-full bg-gradient-to-br from-[#d946ef] to-[#8b5cf6] flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-purple-500/30 hover:scale-110 transition-transform overflow-hidden p-2"
            >
                <img src={logoImage} alt="Logo" className="w-full h-full object-contain" />
            </button>
        </div>

        <SupportModal isOpen={isChatbotOpen} onOpenChange={setIsChatbotOpen} />
        <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />
        <BottomNav currentPage="Schedule" onNavigate={onNavigate} />
      </main>
    </div>
  );
}