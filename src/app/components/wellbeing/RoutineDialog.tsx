import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { Label } from "../ui/label";
import { Moon, Sun, Plus, Trash2, GripVertical } from 'lucide-react';
import { supabase } from "../../utils/supabaseClient";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";

interface RoutineItem {
    id: string;
    text: string;
    completed: boolean;
}

interface RoutineDialogProps {
    isOpen: boolean;
    onClose: () => void;
    type: 'morning' | 'night';
}

const DEFAULT_MORNING = [
    { id: 'm1', text: 'Drink a glass of water', completed: false },
    { id: 'm2', text: '5 min stretching', completed: false },
    { id: 'm3', text: 'Review daily goals', completed: false },
];

const DEFAULT_NIGHT = [
    { id: 'n1', text: 'No screens 30m before bed', completed: false },
    { id: 'n2', text: 'Read for 10 mins', completed: false },
    { id: 'n3', text: 'Plan tomorrow', completed: false },
];

export function RoutineDialog({ isOpen, onClose, type }: RoutineDialogProps) {
    const [items, setItems] = useState<RoutineItem[]>([]);
    const [newItemText, setNewItemText] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const isMorning = type === 'morning';
    const title = isMorning ? "Morning Routine" : "Night Routine";
    const Icon = isMorning ? Sun : Moon;
    const colorClass = isMorning ? "text-blue-400" : "text-indigo-400";
    const bgClass = isMorning ? "bg-blue-500" : "bg-indigo-500";

    useEffect(() => {
        if (isOpen) {
            loadRoutine();
        }
    }, [isOpen, type]);

    const loadRoutine = async () => {
        setIsLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        const metaKey = isMorning ? 'morningRoutine' : 'nightRoutine';
        
        if (user?.user_metadata?.[metaKey]) {
            setItems(user.user_metadata[metaKey]);
        } else {
            setItems(isMorning ? DEFAULT_MORNING : DEFAULT_NIGHT);
        }
        setIsLoading(false);
    };

    const saveRoutine = async (newItems: RoutineItem[]) => {
        setItems(newItems);
        const metaKey = isMorning ? 'morningRoutine' : 'nightRoutine';
        
        // Optimistic update
        const { error } = await supabase.auth.updateUser({
            data: { [metaKey]: newItems }
        });

        if (error) {
            toast.error("Failed to save routine");
        }
    };

    const toggleItem = (id: string) => {
        const newItems = items.map(item => 
            item.id === id ? { ...item, completed: !item.completed } : item
        );
        saveRoutine(newItems);
    };

    const addItem = () => {
        if (!newItemText.trim()) return;
        const newItem: RoutineItem = {
            id: crypto.randomUUID(),
            text: newItemText,
            completed: false
        };
        saveRoutine([...items, newItem]);
        setNewItemText("");
    };

    const deleteItem = (id: string) => {
        saveRoutine(items.filter(i => i.id !== id));
    };

    const resetProgress = () => {
        const newItems = items.map(i => ({ ...i, completed: false }));
        saveRoutine(newItems);
        toast.success("Progress reset for today");
    };

    const progress = items.length > 0 
        ? Math.round((items.filter(i => i.completed).length / items.length) * 100) 
        : 0;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md bg-[#1e1b4b] text-white border-white/10">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Icon className={colorClass} /> {title}
                    </DialogTitle>
                    <DialogDescription className="text-white/60">
                        {isMorning 
                            ? "Start your day with intention and energy." 
                            : "Wind down and prepare for a restful sleep."}
                    </DialogDescription>
                </DialogHeader>

                <div className="py-4 space-y-6">
                    {/* Progress Bar */}
                    <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-white/70">Completion</span>
                            <span className="font-bold">{progress}%</span>
                        </div>
                        <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                            <motion.div 
                                className={`h-full ${bgClass}`}
                                initial={{ width: 0 }}
                                animate={{ width: `${progress}%` }}
                                transition={{ duration: 0.5 }}
                            />
                        </div>
                    </div>

                    {/* List */}
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                        <AnimatePresence initial={false}>
                            {items.map((item) => (
                                <motion.div
                                    key={item.id}
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/10 group hover:bg-white/10 transition-colors"
                                >
                                    <Checkbox 
                                        checked={item.completed}
                                        onCheckedChange={() => toggleItem(item.id)}
                                        className={`border-white/50 data-[state=checked]:bg-purple-600 data-[state=checked]:border-purple-600`}
                                    />
                                    <span className={`flex-1 text-sm ${item.completed ? 'text-white/30 line-through' : 'text-white'}`}>
                                        {item.text}
                                    </span>
                                    <button 
                                        onClick={() => deleteItem(item.id)}
                                        className="opacity-0 group-hover:opacity-100 p-1 text-white/30 hover:text-red-400 transition-opacity"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>

                    {/* Add New */}
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={newItemText}
                            onChange={(e) => setNewItemText(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && addItem()}
                            placeholder="Add new habit..."
                            className="flex-1 bg-white/5 border border-white/10 rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-purple-500"
                        />
                        <Button onClick={addItem} size="icon" className="bg-white/10 hover:bg-white/20">
                            <Plus size={18} />
                        </Button>
                    </div>
                </div>

                <DialogFooter className="flex justify-between sm:justify-between">
                    <Button variant="ghost" onClick={resetProgress} className="text-xs text-white/40 hover:text-white hover:bg-transparent px-0">
                        Reset Daily Progress
                    </Button>
                    <Button onClick={onClose} className={`${bgClass} text-white hover:opacity-90`}>
                        Done
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}