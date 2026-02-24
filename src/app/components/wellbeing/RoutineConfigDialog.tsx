import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { Plus, Trash2, Sun, Moon, Wind, Book, Heart, Volume2, Check, GripVertical, Clock, ArrowUp, ArrowDown, Smartphone } from 'lucide-react';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'sonner';
import { Badge } from "../ui/badge";
import { ScrollArea } from "../ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { MobileRoutinePreview } from './MobileRoutinePreview';

import { Switch } from "../ui/switch";

interface RoutineConfigDialogProps {
    isOpen: boolean;
    onClose: () => void;
    type: 'morning' | 'night';
}

export interface RoutineBlock {
    id: string;
    type: 'affirmation' | 'breathing' | 'meditation' | 'movement' | 'journaling';
    title: string;
    duration: number; // minutes
    instruction?: string;
}

const AVAILABLE_TYPES = [
    { type: 'affirmation', label: 'Affirmation', icon: Heart, defaultTitle: 'Daily Affirmation', shortDuration: 1, longDuration: 3 },
    { type: 'breathing', label: 'Breathing', icon: Wind, defaultTitle: 'Box Breathing', shortDuration: 2, longDuration: 5 },
    { type: 'meditation', label: 'Meditation', icon: Moon, defaultTitle: 'Mindfulness', shortDuration: 5, longDuration: 15 },
    { type: 'movement', label: 'Movement', icon: Sun, defaultTitle: 'Light Stretch', shortDuration: 5, longDuration: 15 },
    { type: 'journaling', label: 'Journaling', icon: Book, defaultTitle: 'Morning Pages', shortDuration: 5, longDuration: 15 },
] as const;

export function RoutineConfigDialog({ isOpen, onClose, type }: RoutineConfigDialogProps) {
    const [blocks, setBlocks] = useState<RoutineBlock[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isPreviewing, setIsPreviewing] = useState(false);
    const [isLongMode, setIsLongMode] = useState(false);

    const isMorning = type === 'morning';
    const title = isMorning ? "Morning Routine" : "Night Routine";
    const description = isMorning 
        ? "Design your ideal morning ritual to start the day with intention."
        : "Create a calming night routine to prepare for deep rest.";
    
    const bgClass = isMorning ? "bg-gradient-to-br from-blue-900 to-blue-700" : "bg-gradient-to-br from-indigo-950 to-purple-900";

    useEffect(() => {
        if (isOpen) {
            loadRoutine();
            setIsPreviewing(false);
        }
    }, [isOpen, type]);

    const loadRoutine = async () => {
        setIsLoading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            // Load mode preference first
            let loadedMode = false;
            if (user?.user_metadata?.routine_modes?.[type]) {
                loadedMode = user.user_metadata.routine_modes[type] === 'long';
                setIsLongMode(loadedMode);
            }

            if (user?.user_metadata?.routines?.[type]) {
                setBlocks(user.user_metadata.routines[type]);
            } else {
                // Default template if empty
                const initialBlocks: RoutineBlock[] = isMorning ? [
                    { id: '1', type: 'affirmation', title: 'Daily Affirmation', duration: loadedMode ? 3 : 1 },
                    { id: '2', type: 'movement', title: 'Light Stretch', duration: loadedMode ? 15 : 5 },
                ] : [
                    { id: '1', type: 'breathing', title: 'Wind Down', duration: loadedMode ? 5 : 3 },
                    { id: '2', type: 'journaling', title: 'Reflections', duration: loadedMode ? 15 : 5 },
                ];
                setBlocks(initialBlocks);
            }
        } catch (error) {
            console.error('Error loading routine:', error);
            toast.error("Failed to load routine");
        } finally {
            setIsLoading(false);
        }
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error("No user found");

            const currentRoutines = user.user_metadata?.routines || {};
            const currentModes = user.user_metadata?.routine_modes || {};
            
            const { error } = await supabase.auth.updateUser({
                data: {
                    routines: {
                        ...currentRoutines,
                        [type]: blocks
                    },
                    routine_modes: {
                        ...currentModes,
                        [type]: isLongMode ? 'long' : 'short'
                    }
                }
            });

            if (error) throw error;
            toast.success(`${title} saved successfully`);
            onClose();
        } catch (error) {
            console.error('Error saving routine:', error);
            toast.error("Failed to save routine");
        } finally {
            setIsSaving(false);
        }
    };

    const handleModeChange = (checked: boolean) => {
        setIsLongMode(checked);
        // Automatically adjust durations of existing standard blocks
        setBlocks(prevBlocks => prevBlocks.map(block => {
            const template = AVAILABLE_TYPES.find(t => t.type === block.type);
            if (!template) return block;
            
            return {
                ...block,
                duration: checked ? template.longDuration : template.shortDuration
            };
        }));
    };

    const addBlock = (typeKey: string) => {
        const template = AVAILABLE_TYPES.find(t => t.type === typeKey);
        if (!template) return;

        const newBlock: RoutineBlock = {
            id: crypto.randomUUID(),
            type: template.type as any,
            title: template.defaultTitle,
            duration: isLongMode ? template.longDuration : template.shortDuration
        };

        setBlocks([...blocks, newBlock]);
    };

    const removeBlock = (id: string) => {
        setBlocks(blocks.filter(b => b.id !== id));
    };

    const moveBlock = (index: number, direction: 'up' | 'down') => {
        const newBlocks = [...blocks];
        if (direction === 'up' && index > 0) {
            [newBlocks[index], newBlocks[index - 1]] = [newBlocks[index - 1], newBlocks[index]];
        } else if (direction === 'down' && index < newBlocks.length - 1) {
            [newBlocks[index], newBlocks[index + 1]] = [newBlocks[index + 1], newBlocks[index]];
        }
        setBlocks(newBlocks);
    };

    const updateBlock = (id: string, updates: Partial<RoutineBlock>) => {
        setBlocks(blocks.map(b => b.id === id ? { ...b, ...updates } : b));
    };

    const getTotalDuration = () => blocks.reduce((acc, b) => acc + b.duration, 0);

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className={`sm:max-w-2xl bg-[#1e1b4b] text-white border-white/10 h-[80vh] flex flex-col p-0 overflow-hidden`}>
                
                {isPreviewing && (
                    <MobileRoutinePreview 
                        blocks={blocks} 
                        type={type} 
                        onClose={() => setIsPreviewing(false)} 
                    />
                )}

                <DialogHeader className="p-6 pb-4 border-b border-white/10 shrink-0">
                    <DialogTitle className="flex items-center gap-2 text-xl">
                        {isMorning ? <Sun className="text-yellow-400" /> : <Moon className="text-purple-400" />}
                        {title}
                    </DialogTitle>
                    <DialogDescription className="text-white/60">
                        {description}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
                    {/* Main List */}
                    <div className="flex-1 flex flex-col min-h-0 bg-[#17153b]/50">
                        <div className="p-4 border-b border-white/5 flex items-center justify-between">
                            <span className="text-sm font-medium text-white/60">Your Routine Flow</span>
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2">
                                    <Label htmlFor="mode-toggle" className="text-xs text-white/60">Extended Mode</Label>
                                    <Switch 
                                        id="mode-toggle"
                                        checked={isLongMode}
                                        onCheckedChange={handleModeChange}
                                    />
                                </div>
                                <Badge variant="outline" className="border-white/20 text-white/60">
                                    Total: {getTotalDuration()} min
                                </Badge>
                            </div>
                        </div>
                        
                        <ScrollArea className="flex-1 p-4">
                            <div className="space-y-3">
                                {blocks.length === 0 ? (
                                    <div className="text-center py-12 border-2 border-dashed border-white/10 rounded-xl">
                                        <p className="text-white/40 mb-2">Your routine is empty</p>
                                        <p className="text-xs text-white/30">Add habits from the sidebar to get started</p>
                                    </div>
                                ) : (
                                    blocks.map((block, index) => {
                                        const typeInfo = AVAILABLE_TYPES.find(t => t.type === block.type) || AVAILABLE_TYPES[0];
                                        const Icon = typeInfo.icon;

                                        return (
                                            <div key={block.id} className="bg-[#1e1b4b] border border-white/10 rounded-xl p-3 flex items-center gap-3 group hover:border-white/20 transition-colors">
                                                <div className="flex flex-col gap-1 text-white/20">
                                                    <button onClick={() => moveBlock(index, 'up')} disabled={index === 0} className="hover:text-white disabled:opacity-0"><ArrowUp size={14} /></button>
                                                    <button onClick={() => moveBlock(index, 'down')} disabled={index === blocks.length - 1} className="hover:text-white disabled:opacity-0"><ArrowDown size={14} /></button>
                                                </div>
                                                
                                                <div className={`w-10 h-10 rounded-lg ${isMorning ? 'bg-blue-500/20 text-blue-400' : 'bg-purple-500/20 text-purple-400'} flex items-center justify-center shrink-0`}>
                                                    <Icon size={20} />
                                                </div>

                                                <div className="flex-1 min-w-0 grid gap-2">
                                                    <div className="flex items-center gap-2">
                                                        <Input 
                                                            value={block.title}
                                                            onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                                                            className="h-8 bg-transparent border-transparent hover:bg-white/5 hover:border-white/10 focus:bg-white/5 focus:border-white/20 text-sm font-medium px-2 py-0 -ml-2 w-full"
                                                        />
                                                    </div>
                                                    <div className="flex items-center gap-4 text-xs text-white/40">
                                                        <span className="flex items-center gap-1">
                                                            <Clock size={12} />
                                                            <select 
                                                                value={block.duration}
                                                                onChange={(e) => updateBlock(block.id, { duration: parseInt(e.target.value) })}
                                                                className="bg-transparent border-b border-white/10 hover:border-white/30 focus:outline-none text-white/60"
                                                            >
                                                                {[1, 2, 3, 5, 10, 15, 20, 30].map(m => (
                                                                    <option key={m} value={m}>{m} min</option>
                                                                ))}
                                                            </select>
                                                        </span>
                                                        <span className="capitalize">{block.type}</span>
                                                    </div>
                                                </div>

                                                <Button 
                                                    variant="ghost" 
                                                    size="icon"
                                                    onClick={() => removeBlock(block.id)}
                                                    className="text-white/20 hover:text-red-400 hover:bg-red-400/10"
                                                >
                                                    <Trash2 size={16} />
                                                </Button>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </ScrollArea>
                    </div>

                    {/* Sidebar / Add Menu */}
                    <div className="w-full md:w-64 bg-[#1e1b4b] border-l border-white/10 flex flex-col">
                        <div className="p-4 border-b border-white/5">
                            <span className="text-sm font-medium text-white/60">Add Habits</span>
                        </div>
                        <ScrollArea className="flex-1 p-4">
                            <div className="space-y-2">
                                {AVAILABLE_TYPES.map((item) => (
                                    <button
                                        key={item.type}
                                        onClick={() => addBlock(item.type)}
                                        className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all group text-left"
                                    >
                                        <div className="w-8 h-8 rounded-lg bg-white/5 text-white/60 group-hover:text-white flex items-center justify-center">
                                            <item.icon size={16} />
                                        </div>
                                        <div>
                                            <div className="text-sm font-medium text-white/80 group-hover:text-white">{item.label}</div>
                                            <div className="text-[10px] text-white/40">{isLongMode ? item.longDuration : item.shortDuration} min</div>
                                        </div>
                                        <Plus size={16} className="ml-auto text-white/20 group-hover:text-white" />
                                    </button>
                                ))}
                            </div>
                        </ScrollArea>
                        
                        <div className="p-4 border-t border-white/10 bg-[#1e1b4b] space-y-3">
                            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
                                <p className="text-xs text-blue-200/80 leading-relaxed">
                                    Changes made here will be synced to your mobile app for your daily sessions.
                                </p>
                            </div>

                            <Button 
                                variant="outline" 
                                className="w-full border-white/10 bg-transparent hover:bg-white/5 text-white"
                                onClick={() => setIsPreviewing(true)}
                            >
                                <Smartphone className="mr-2 h-4 w-4" /> Preview App
                            </Button>
                        </div>
                    </div>
                </div>

                <DialogFooter className="p-4 border-t border-white/10 shrink-0 gap-2">
                    <Button variant="ghost" onClick={onClose} className="hover:bg-white/10 text-white">Cancel</Button>
                    <Button onClick={handleSave} disabled={isSaving} className="bg-gradient-to-r from-purple-600 to-blue-600 hover:opacity-90 text-white min-w-[100px]">
                        {isSaving ? "Saving..." : "Save Routine"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}