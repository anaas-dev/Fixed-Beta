import React, { useState } from 'react';
import { X, Plus, Info, Trash2, ArrowRight } from 'lucide-react';
import { useDrag } from 'react-dnd';
import { clsx } from 'clsx';
import { Button } from "../ui/button";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "../ui/popover";

interface Task {
    id: string;
    title: string;
    important: boolean;
    urgent: boolean;
}

interface EisenhowerMatrixProps {
    isOpen: boolean;
    onClose: () => void;
    tasks: Task[];
    onAddTask: (task: Task) => void;
    onDeleteTask: (taskId: string) => void;
}

const ItemTypes = {
    REVIEW_ITEM: 'review_item'
};

const Quadrant = ({ 
    title, 
    subtitle, 
    tasks, 
    colorClass, 
    bgClass,
    onDeleteTask,
    onClick 
}: { 
    title: string, 
    subtitle: string, 
    tasks: Task[], 
    colorClass: string, 
    bgClass: string,
    onDeleteTask: (id: string) => void,
    onClick?: () => void
}) => {
    return (
        <div 
            onClick={onClick}
            className={`flex flex-col h-full rounded-xl border border-white/5 overflow-hidden ${bgClass} cursor-pointer hover:bg-opacity-80 transition-colors`}
        >
            <div className={`p-3 border-b border-white/5 ${colorClass}`}>
                <h3 className="font-bold text-sm uppercase tracking-wider">{title}</h3>
                <p className="text-[10px] opacity-70">{subtitle}</p>
            </div>
            <div className="flex-1 p-2 space-y-2 overflow-y-auto min-h-[100px]">
                {tasks.length === 0 && (
                    <div className="h-full flex items-center justify-center text-white/20 text-xs italic">
                        Empty
                    </div>
                )}
                {tasks.map(task => (
                    <DraggableTask key={task.id} task={task} onDelete={() => onDeleteTask(task.id)} />
                ))}
            </div>
        </div>
    );
};

const DraggableTask = ({ task, onDelete }: { task: Task, onDelete: () => void }) => {
    const [{ isDragging }, drag] = useDrag(() => ({
        type: ItemTypes.REVIEW_ITEM,
        item: { id: task.id, title: task.title, isEisenhower: true },
        collect: (monitor) => ({
            isDragging: !!monitor.isDragging(),
        }),
    }), [task.id, task.title]);

    return (
        <div 
            ref={drag}
            onClick={(e) => e.stopPropagation()}
            className={clsx(
                "bg-[#1e1b4b] border border-white/10 p-2 rounded shadow-sm hover:border-white/30 transition-all cursor-move group relative",
                isDragging ? "opacity-50" : ""
            )}
        >
            <div className="text-xs font-medium text-white pr-4">{task.title}</div>
            <button 
                onClick={(e) => {
                    e.stopPropagation();
                    onDelete();
                }}
                className="absolute right-1 top-1 text-white/20 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
            >
                <Trash2 size={12} />
            </button>
        </div>
    );
};

export function EisenhowerMatrix({ isOpen, onClose, tasks, onAddTask, onDeleteTask }: EisenhowerMatrixProps) {
    const [isAdding, setIsAdding] = useState(false);
    const [step, setStep] = useState(0); // 0: Input, 1: Importance, 2: Urgency
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [isImportant, setIsImportant] = useState<boolean | null>(null);
    const [isInfoOpen, setIsInfoOpen] = useState(false);
    const [preselectedParams, setPreselectedParams] = useState<{ important: boolean, urgent: boolean } | null>(null);

    const handleReset = () => {
        setIsAdding(false);
        setStep(0);
        setNewTaskTitle('');
        setIsImportant(null);
        setPreselectedParams(null);
    };

    const handleQuadrantClick = (important: boolean, urgent: boolean) => {
        setIsAdding(true);
        setStep(0);
        setNewTaskTitle('');
        setPreselectedParams({ important, urgent });
    };

    const handleStep0Next = () => {
        if (!newTaskTitle) return;
        
        if (preselectedParams) {
            onAddTask({
                id: Math.random().toString(36).substr(2, 9),
                title: newTaskTitle,
                important: preselectedParams.important,
                urgent: preselectedParams.urgent
            });
            handleReset();
        } else {
            setStep(1);
        }
    };

    const handleComplete = (isUrgent: boolean) => {
        if (!newTaskTitle) return;
        
        onAddTask({
            id: Math.random().toString(36).substr(2, 9),
            title: newTaskTitle,
            important: isImportant === true,
            urgent: isUrgent
        });
        
        handleReset();
    };

    const getQuadrantTasks = (important: boolean, urgent: boolean) => {
        return tasks.filter(t => t.important === important && t.urgent === urgent);
    };

    return (
        <div 
            onMouseLeave={onClose}
            className={`fixed inset-y-0 right-0 w-[400px] bg-[#0f0e24]/95 backdrop-blur-xl border-l border-white/10 shadow-2xl z-[60] flex flex-col transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
        >
            {/* Header */}
            <div className="p-6 border-b border-white/10 flex items-start justify-between shrink-0">
                <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        Brain Dump
                        <Popover open={isInfoOpen} onOpenChange={setIsInfoOpen} modal={false}>
                            <PopoverTrigger asChild>
                                <button className="focus:outline-none ml-1 p-1 rounded-full hover:bg-white/10 transition-colors">
                                    <Info size={16} className="text-white/40 hover:text-white transition-colors" />
                                </button>
                            </PopoverTrigger>
                            <PopoverContent 
                                className="bg-[#1e1b4b] border-white/10 text-white p-5 w-[380px] shadow-2xl z-[70] max-h-[85vh] overflow-y-auto" 
                                align="start" 
                                side="left"
                                sideOffset={10}
                            >
                                <div className="space-y-5">
                                    <div>
                                        <h3 className="font-bold text-lg text-purple-200 leading-tight">Brain Dump — Clear Your Mind, Decide What’s Next</h3>
                                        
                                        <div className="text-sm text-white/80 mt-2 space-y-2">
                                            <p>The Brain Dump is a space to unload everything that’s on your mind.</p>
                                            <p>Write freely, without organizing or filtering. This helps reduce mental overload and regain focus.</p>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <h4 className="text-sm font-semibold text-white">What to put in the Brain Dump</h4>
                                        <ul className="text-xs text-white/70 list-disc pl-4 space-y-1">
                                            <li>Tasks you need to do</li>
                                            <li>Academic or work obligations</li>
                                            <li>Deadlines or upcoming events</li>
                                            <li>Things you keep thinking about</li>
                                            <li>Ideas or inspirations</li>
                                            <li>Worries, stressors, or distractions</li>
                                            <li>“Don’t forget” reminders</li>
                                            <li>Personal, school, or life-related to-dos</li>
                                        </ul>
                                    </div>

                                    <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                                        <h4 className="text-sm font-semibold text-white mb-1">Rule:</h4>
                                        <p className="text-xs text-white/70 italic">If it’s in your head, it belongs here.</p>
                                        <p className="text-xs text-white/70 mt-1">No formatting, no structure, no priority needed at this stage.</p>
                                    </div>

                                    <div className="space-y-2">
                                        <h4 className="text-sm font-semibold text-white">What happens after adding a task?</h4>
                                        <p className="text-xs text-white/70">Once an item is added, decide what to do with it:</p>
                                        <div className="grid grid-cols-2 gap-2 mt-2">
                                            <div className="bg-emerald-900/20 border border-emerald-500/20 p-2 rounded">
                                                <span className="text-emerald-400 text-xs font-bold block">DO NOW</span>
                                                <span className="text-[10px] text-white/60">Urgent & important</span>
                                            </div>
                                            <div className="bg-blue-900/20 border border-blue-500/20 p-2 rounded">
                                                <span className="text-blue-400 text-xs font-bold block">SCHEDULE</span>
                                                <span className="text-[10px] text-white/60">Important but not urgent</span>
                                            </div>
                                            <div className="bg-orange-900/20 border border-orange-500/20 p-2 rounded">
                                                <span className="text-orange-400 text-xs font-bold block">DELEGATE</span>
                                                <span className="text-[10px] text-white/60">Urgent but not important</span>
                                            </div>
                                            <div className="bg-gray-800/20 border border-gray-500/20 p-2 rounded">
                                                <span className="text-gray-400 text-xs font-bold block">ELIMINATE</span>
                                                <span className="text-[10px] text-white/60">Neither urgent nor important</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <h4 className="text-sm font-semibold text-white">How to use it effectively</h4>
                                        <ul className="text-xs text-white/70 list-disc pl-4 space-y-1">
                                            <li>Write quickly, don’t overthink</li>
                                            <li>One thought = one task</li>
                                            <li>You can always edit or move items later</li>
                                            <li>Clarity matters more than precision</li>
                                            <li>The goal is to empty your mind, not to be perfect</li>
                                        </ul>
                                    </div>

                                    <div className="bg-purple-900/20 border border-purple-500/20 p-3 rounded-lg">
                                        <p className="text-xs text-purple-200">
                                            <strong>This is not a traditional to-do list.</strong> You are not expected to complete everything.
                                        </p>
                                        <p className="text-xs text-white/70 mt-1">
                                            The Brain Dump is a mental unload tool designed to help you feel lighter, calmer, and more focused.
                                        </p>
                                    </div>

                                    <Button onClick={() => setIsInfoOpen(false)} className="w-full bg-white/10 hover:bg-white/20 text-white">
                                        Got it — Start dumping
                                    </Button>
                                </div>
                            </PopoverContent>
                        </Popover>
                    </h2>
                    <p className="text-xs text-white/50 mt-1">Decide what to do now, schedule, delegate, or eliminate.</p>
                </div>
                <button onClick={onClose} className="text-white/40 hover:text-white transition-colors">
                    <X size={20} />
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
                
                {/* Add Task Area */}
                <div className="mb-8">
                    {!isAdding ? (
                        <Button 
                            onClick={() => setIsAdding(true)} 
                            className="w-full bg-white/5 hover:bg-white/10 text-white border border-white/10 border-dashed h-12"
                        >
                            <Plus size={16} className="mr-2" /> Add New Task
                        </Button>
                    ) : (
                        <div className="bg-white/5 rounded-xl p-4 border border-white/10 animate-in fade-in zoom-in-95 duration-200">
                            {step === 0 && (
                                <div className="space-y-3">
                                    <label className="text-xs font-bold text-white/70 uppercase">What needs to be done?</label>
                                    <input 
                                        type="text" 
                                        value={newTaskTitle}
                                        onChange={(e) => setNewTaskTitle(e.target.value)}
                                        placeholder="Enter task title..."
                                        className="w-full bg-black/20 border border-white/10 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-purple-500/50"
                                        autoFocus
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleStep0Next();
                                        }}
                                    />
                                    <div className="flex justify-end gap-2">
                                        <Button size="sm" variant="ghost" onClick={handleReset} className="text-white/60">Cancel</Button>
                                        <Button size="sm" onClick={handleStep0Next} disabled={!newTaskTitle} className="bg-purple-600 hover:bg-purple-700 text-white">
                                            {preselectedParams ? "Add Task" : "Next"} <ArrowRight size={14} className="ml-1" />
                                        </Button>
                                    </div>
                                </div>
                            )}

                            {step === 1 && (
                                <div className="space-y-4">
                                    <div className="text-center">
                                        <h3 className="text-sm font-bold text-white mb-1">Is this important?</h3>
                                        <p className="text-xs text-white/50">Does it align with your long-term goals?</p>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <button 
                                            onClick={() => { setIsImportant(true); setStep(2); }}
                                            className="p-4 rounded-lg bg-emerald-500/20 border border-emerald-500/30 hover:bg-emerald-500/30 transition-colors text-emerald-200 font-medium"
                                        >
                                            Yes
                                        </button>
                                        <button 
                                            onClick={() => { setIsImportant(false); setStep(2); }}
                                            className="p-4 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-white/60 font-medium"
                                        >
                                            No
                                        </button>
                                    </div>
                                    <button onClick={() => setStep(0)} className="text-xs text-white/30 hover:text-white w-full text-center">Back</button>
                                </div>
                            )}

                            {step === 2 && (
                                <div className="space-y-4">
                                    <div className="text-center">
                                        <h3 className="text-sm font-bold text-white mb-1">Is this urgent?</h3>
                                        <p className="text-xs text-white/50">Does it require immediate action?</p>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <button 
                                            onClick={() => handleComplete(true)}
                                            className="p-4 rounded-lg bg-orange-500/20 border border-orange-500/30 hover:bg-orange-500/30 transition-colors text-orange-200 font-medium"
                                        >
                                            Yes
                                        </button>
                                        <button 
                                            onClick={() => handleComplete(false)}
                                            className="p-4 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-white/60 font-medium"
                                        >
                                            No
                                        </button>
                                    </div>
                                    <button onClick={() => setStep(1)} className="text-xs text-white/30 hover:text-white w-full text-center">Back</button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Matrix Grid */}
                <div className="grid grid-cols-2 gap-3 h-[500px]">
                    {/* Q1: Do Now */}
                    <Quadrant 
                        title="Do Now" 
                        subtitle="Urgent & Important" 
                        tasks={getQuadrantTasks(true, true)} 
                        colorClass="text-emerald-400 bg-emerald-900/20"
                        bgClass="bg-emerald-900/10"
                        onDeleteTask={onDeleteTask}
                        onClick={() => handleQuadrantClick(true, true)}
                    />

                    {/* Q2: Schedule */}
                    <Quadrant 
                        title="Schedule" 
                        subtitle="Not Urgent & Important" 
                        tasks={getQuadrantTasks(true, false)} 
                        colorClass="text-blue-400 bg-blue-900/20"
                        bgClass="bg-blue-900/10"
                        onDeleteTask={onDeleteTask}
                        onClick={() => handleQuadrantClick(true, false)}
                    />

                    {/* Q3: Delegate */}
                    <Quadrant 
                        title="Delegate" 
                        subtitle="Urgent & Not Important" 
                        tasks={getQuadrantTasks(false, true)} 
                        colorClass="text-orange-400 bg-orange-900/20"
                        bgClass="bg-orange-900/10"
                        onDeleteTask={onDeleteTask}
                        onClick={() => handleQuadrantClick(false, true)}
                    />

                    {/* Q4: Eliminate */}
                    <Quadrant 
                        title="Eliminate" 
                        subtitle="Not Urgent & Not Important" 
                        tasks={getQuadrantTasks(false, false)} 
                        colorClass="text-gray-400 bg-gray-800/20"
                        bgClass="bg-gray-800/10"
                        onDeleteTask={onDeleteTask}
                        onClick={() => handleQuadrantClick(false, false)}
                    />
                </div>

                <div className="mt-6 text-center">
                    <p className="text-xs text-white/30">Drag tasks onto your schedule to block time for them.</p>
                </div>

            </div>
        </div>
    );
}