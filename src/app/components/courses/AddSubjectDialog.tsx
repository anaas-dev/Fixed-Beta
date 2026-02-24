import { useState, useEffect } from 'react';
import { 
  Plus, Check, ChevronsUpDown
} from 'lucide-react';
import { format } from "date-fns";
import { cn } from "../ui/utils";
import type { StudyPeriod } from './StudyPeriods';
import type { Subject } from './SubjectsList';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { 
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../ui/command";

interface AddSubjectDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  periods: StudyPeriod[];
  onAddSubject: (subject: any) => void;
  onCreatePeriodRequest: () => void;
  initialPeriodId?: string;
  subjectToEdit?: Subject | null;
  onEditSubject?: (subject: Subject) => void;
}

export function AddSubjectDialog({
  isOpen,
  onOpenChange,
  periods,
  onAddSubject,
  onCreatePeriodRequest,
  initialPeriodId,
  subjectToEdit,
  onEditSubject
}: AddSubjectDialogProps) {
  const [subjectName, setSubjectName] = useState("");
  const [targetPeriodIds, setTargetPeriodIds] = useState<string[]>(initialPeriodId ? [initialPeriodId] : []); 
  const [isComboboxOpen, setIsComboboxOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Update target period when dialog opens or initial period changes
  useEffect(() => {
    if (isOpen) {
        if (subjectToEdit) {
            setSubjectName(subjectToEdit.name);
            setTargetPeriodIds(subjectToEdit.periodIds || []);
        } else {
            setSubjectName("");
            if (initialPeriodId) {
                setTargetPeriodIds([initialPeriodId]);
            } else {
                setTargetPeriodIds([]);
            }
        }
    }
  }, [isOpen, initialPeriodId, subjectToEdit]);

  const fetchSubjectStyle = async (name: string) => {
    const normalized = name.toLowerCase();
    
    // 0. Local Dictionary for Instant & Accurate Icons
    const LOCAL_ICONS: Record<string, string> = {
        // STEM
        'math': 'calculator-variant',
        'calc': 'sigma',
        'algebra': 'function-variant',
        'geom': 'shape',
        'stat': 'chart-bell-curve',
        'phys': 'atom',
        'chem': 'flask',
        'bio': 'dna',
        'sci': 'flask',
        'astron': 'telescope',
        'space': 'rocket-launch',
        
        // Med
        'med': 'stethoscope',
        'health': 'heart-pulse',
        'anat': 'human-male-height',
        'doctor': 'doctor',
        'nurs': 'hospital-box',
        'path': 'microscope',
        
        // Tech
        'comp': 'laptop',
        'tech': 'monitor',
        'code': 'code-tags',
        'prog': 'terminal',
        'data': 'database',
        'web': 'web',
        'ai': 'robot',
        
        // Humanities
        'hist': 'pillar',
        'anc': 'vase',
        'geo': 'earth',
        'map': 'map',
        'psych': 'brain',
        'phil': 'lightbulb-on-outline',
        'soc': 'account-group',
        'law': 'gavel',
        'pol': 'vote',
        
        // Languages & Arts
        'eng': 'book-open-variant',
        'lit': 'feather',
        'writ': 'pencil',
        'lang': 'translate',
        'span': 'translate',
        'fren': 'translate',
        'germ': 'translate',
        'art': 'palette',
        'design': 'draw',
        'music': 'music-clef-treble',
        'theat': 'drama-masks',
        
        // Business
        'econ': 'chart-line',
        'bus': 'briefcase',
        'fin': 'finance',
        'mark': 'bullhorn',
        'manag': 'account-tie',
        
        // Other
        'sport': 'basketball',
        'pe': 'run',
        'gym': 'dumbbell',
        'cook': 'chef-hat'
    };

    let iconName = '';
    
    // Check local dictionary first
    for (const [key, val] of Object.entries(LOCAL_ICONS)) {
        if (normalized.includes(key)) {
            iconName = val;
            break;
        }
    }

    let keywords: string[] = [];
    let englishName = name;

    // If no local match, proceed with smart search
    if (!iconName) {
        iconName = 'book-open-variant'; // Default fallback
        try {
            // Call backend to get smart keywords/translation
            const smartRes = await fetch(`${supabaseFunctionsUrl}/smart-icon-search`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ topic: name })
            });
    
            if (smartRes.ok) {
                const data = await smartRes.json();
                if (data.english) englishName = data.english;
                if (data.keywords) keywords = data.keywords;
            }
        } catch (e) {
            console.warn("Smart icon search failed, falling back to basic:", e);
            keywords = [normalized]; // Fallback to original term
        }
    
        // 2. Search Iconify with English name and Keywords
        try {
            const searchTerms = [englishName, ...keywords];
            
            for (const term of searchTerms) {
                const res = await fetch(`https://api.iconify.design/search?query=${encodeURIComponent(term)}&limit=1&prefix=mdi`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.icons && data.icons.length > 0) {
                        const fullIcon = data.icons[0];
                        if (fullIcon.startsWith('mdi:')) {
                            iconName = fullIcon.replace('mdi:', '');
                            break; // Found one!
                        }
                    }
                }
            }
        } catch (error) {
            console.error("Failed to fetch icon:", error);
        }
    }

    // 3. Determine Color & Image (Using English name or keywords)
    // We use the English name for better color matching in our hardcoded logic
    const colorCheckName = englishName.toLowerCase();
    
    let color = 'from-slate-500 to-zinc-500';
    let image = undefined;

    if (colorCheckName.includes('math')) {
      color = 'from-blue-500 to-cyan-500';
      image = 'https://images.unsplash.com/photo-1758685848691-3933bc2aa3ce?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtYXRoZW1hdGljcyUyMGFic3RyYWN0JTIwZ2VvbWV0cnklMjBjYWxjdWx1c3xlbnwxfHx8fDE3Njc0Nzk0MzN8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral';
    }
    else if (colorCheckName.includes('comp') || colorCheckName.includes('code') || colorCheckName.includes('tech')) {
      color = 'from-purple-500 to-pink-500';
      image = 'https://images.unsplash.com/photo-1675495277087-10598bf7bcd1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb21wdXRlciUyMHNjaWVuY2UlMjBjb2RlJTIwbWF0cml4JTIwdGVjaG5vbG9neXxlbnwxfHx8fDE3Njc0Nzk0MzR8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral';
    }
    else if (colorCheckName.includes('cardio') || colorCheckName.includes('med') || colorCheckName.includes('health') || colorCheckName.includes('doctor') || colorCheckName.includes('infect')) {
      color = 'from-pink-600 to-rose-600';
      if (colorCheckName.includes('infect')) color = 'from-green-600 to-emerald-600';
      image = 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtZWRpY2FsJTIwZG9jdG9yJTIwaG9zcGl0YWwlMjBzdGV0aG9zY29wZXxlbnwxfHx8fDE3Njc0Nzk5MDB8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral';
    }
    else if (colorCheckName.includes('phys')) {
      color = 'from-orange-500 to-red-500';
      image = 'https://images.unsplash.com/photo-1765207633730-001e54ec6aba?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwaHlzaWNzJTIwc2NpZW5jZSUyMGF0b20lMjBsYWJvcmF0b3J5fGVufDF8fHx8MTc2NzQ3OTQzM3ww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral';
    }
    else if (colorCheckName.includes('psych') || colorCheckName.includes('mind')) {
      color = 'from-pink-500 to-rose-500';
      image = 'https://images.unsplash.com/photo-1559757175-5700dde675bc?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxicmFpbiUyMHBzeWNob2xvZ3klMjBtaW5kJTIwYWJzdHJhY3R8ZW58MXx8fHwxNzY3NDc5OTAwfDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral';
    }
    else if (colorCheckName.includes('hist') || colorCheckName.includes('geo') || colorCheckName.includes('world')) {
      color = 'from-yellow-500 to-amber-500';
      image = 'https://images.unsplash.com/photo-1550836018-13b10f933a4b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoaXN0b3J5JTIwYW5jaWVudCUyMGNvbHVtbnMlMjBvbGQlMjBib29rfGVufDF8fHx8MTc2NzQ3OTQzNHww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral';
    }
    else if (colorCheckName.includes('bio')) {
      color = 'from-teal-500 to-green-400';
      image = 'https://images.unsplash.com/photo-1662887295613-4c1f1d797281?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxiaW9sb2d5JTIwZG5hJTIwbmF0dXJlJTIwbWljcm9zY29wZXxlbnwxfHx8fDE3Njc0Nzk0MzN8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral';
    }
    else if (colorCheckName.includes('chem') || colorCheckName.includes('lab')) {
      color = 'from-indigo-500 to-blue-500';
      image = 'https://images.unsplash.com/photo-1554475900-0a0350e3fc7b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjaGVtaXN0cnklMjBzY2llbmNlJTIwZmxhc2slMjBjb2xvcmZ1bHxlbnwxfHx8fDE3Njc0Nzk0MzN8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral';
    }
    else if (colorCheckName.includes('art') || colorCheckName.includes('draw') || colorCheckName.includes('paint')) {
      color = 'from-rose-500 to-pink-500';
      image = 'https://images.unsplash.com/photo-1766431053839-6fb9d2277003?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhcnQlMjBwYWxldHRlJTIwY3JlYXRpdmUlMjBkZXNpZ24lMjBhYnN0cmFjdHxlbnwxfHx8fDE3Njc0Nzk0MzR8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral';
    }
    else if (colorCheckName.includes('music') || colorCheckName.includes('song')) {
      color = 'from-violet-500 to-purple-500';
      image = 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtdXNpYyUyMGluc3RydW1lbnQlMjBwaWFubyUyMGFydGlzdGljfGVufDF8fHx8MTc2NzQ3OTkwMHww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral';
    }
    else if (colorCheckName.includes('lit') || colorCheckName.includes('eng') || colorCheckName.includes('writ')) {
      color = 'from-blue-400 to-indigo-400';
      image = 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsaXRlcmF0dXJlJTIwYm9vayUyMHJlYWRpbmclMjBsaWJyYXJ5fGVufDF8fHx8MTc2NzQ3OTkwMHww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral';
    }
    else if (colorCheckName.includes('econ') || colorCheckName.includes('fin')) {
      color = 'from-cyan-500 to-blue-500';
      image = 'https://images.unsplash.com/photo-1737703638422-2cfa152cdcb7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxlY29ub21pY3MlMjBidXNpbmVzcyUyMGZpbmFuY2UlMjBjaGFydCUyMGdyYXBofGVufDF8fHx8MTc2NzQ3OTQzNHww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral';
    }
    else {
        // Random fallback for colors
        const fallbackColors = [
          'from-blue-500 to-cyan-500',
          'from-purple-500 to-pink-500',
          'from-green-500 to-emerald-500',
          'from-orange-500 to-red-500',
          'from-pink-500 to-rose-500'
        ];
        color = fallbackColors[Math.floor(Math.random() * fallbackColors.length)];
    }
    
    return {
      icon: `https://api.iconify.design/mdi/${iconName}.svg`,
      color,
      image
    };
  };

  const handleSubmit = async () => {
    if (!subjectName || targetPeriodIds.length === 0 || isSubmitting) return;
    
    setIsSubmitting(true);
    try {
        if (subjectToEdit && onEditSubject) {
            // Edit Mode
            const { icon, color, image } = await fetchSubjectStyle(subjectName);
            
            const updatedSubject = {
                ...subjectToEdit,
                name: subjectName,
                periodIds: targetPeriodIds,
                icon: subjectName !== subjectToEdit.name ? icon : subjectToEdit.icon,
                color: subjectName !== subjectToEdit.name ? color : subjectToEdit.color,
                image: subjectName !== subjectToEdit.name ? image : subjectToEdit.image
            };
            
            onEditSubject(updatedSubject);

        } else {
            // Create Mode
            const { icon, color, image } = await fetchSubjectStyle(subjectName);

            // Default examDate to the end date of the first selected period
            const firstPeriod = periods.find(p => p.id === targetPeriodIds[0]);
            const examDate = firstPeriod ? firstPeriod.endDate : new Date();

            const newSubject = {
                name: subjectName,
                icon,
                count: 0,
                color,
                periodIds: targetPeriodIds,
                examDate,
                image
            };

            onAddSubject(newSubject);
        }
        
        onOpenChange(false);
    } catch (e) {
        console.error("Error saving subject", e);
    } finally {
        setIsSubmitting(false);
    }
  };

  const dialogTitle = subjectToEdit ? "Edit Subject" : "Add New Subject";
  const dialogDescription = subjectToEdit ? "Modify the details of your subject." : "Create a new subject for your study plan.";

  return (
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[425px] bg-[#1e1b4b] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">{dialogTitle}</DialogTitle>
            <DialogDescription className="text-white/60">
                {dialogDescription}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-5 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name" className="text-white">Subject Name</Label>
              <Input
                id="name"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="e.g., Astrophysics"
                className="bg-white/5 border-white/10 text-white placeholder:text-white/40 focus:border-purple-500 focus:ring-purple-500/20"
              />
            </div>

            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                  <Label className="text-white">Study Periods</Label>
                  <span className="text-[10px] text-white/40 uppercase tracking-wider font-medium">Select multiple</span>
              </div>
              <div className="flex gap-2">
                  <Popover open={isComboboxOpen} onOpenChange={setIsComboboxOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={isComboboxOpen}
                        className="w-full justify-between bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-white"
                      >
                        {targetPeriodIds.length > 0
                          ? (targetPeriodIds.length === 1 
                              ? periods.find(p => p.id === targetPeriodIds[0])?.name || "1 selected"
                              : `${targetPeriodIds.length} selected`)
                          : "Select periods..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[300px] p-0 bg-[#1e1b4b] border-white/10 text-white">
                      <Command className="bg-[#1e1b4b] text-white">
                        <CommandInput placeholder="Search period..." className="text-white placeholder:text-white/40 border-white/10" />
                        <CommandList>
                           <CommandEmpty>No period found.</CommandEmpty>
                           <CommandGroup>
                             {periods.map((period) => (
                               <CommandItem
                                 key={period.id}
                                 value={period.name}
                                 onSelect={() => {
                                   setTargetPeriodIds(prev => 
                                     prev.includes(period.id) 
                                       ? prev.filter(id => id !== period.id)
                                       : [...prev, period.id]
                                   );
                                 }}
                                 className="cursor-pointer text-white aria-selected:bg-white/10 aria-selected:text-white hover:bg-white/10"
                               >
                                 <Check
                                   className={cn(
                                     "mr-2 h-4 w-4",
                                     targetPeriodIds.includes(period.id) ? "opacity-100" : "opacity-0"
                                   )}
                                 />
                                 <div className="flex flex-1 items-center justify-between gap-4">
                                     <span className="truncate">{period.name}</span>
                                     <span className="text-xs text-white/40 whitespace-nowrap font-mono">
                                         {format(period.endDate, "MM/dd/yyyy")}
                                     </span>
                                 </div>
                               </CommandItem>
                             ))}
                           </CommandGroup>
                           
                           <div className="p-1 border-t border-white/10 mt-1">
                               <Button
                                   variant="ghost"
                                   className="w-full justify-start h-9 px-2 text-white/60 hover:text-white hover:bg-white/10"
                                   onClick={(e) => {
                                       e.stopPropagation();
                                       setIsComboboxOpen(false);
                                       onCreatePeriodRequest();
                                   }}
                               >
                                   <Plus className="mr-2 h-4 w-4" />
                                   Create new period
                               </Button>
                           </div>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button 
                onClick={handleSubmit} 
                disabled={!subjectName || targetPeriodIds.length === 0 || isSubmitting}
                className="bg-gradient-to-r from-[#8b5cf6] to-[#d946ef] hover:opacity-90 transition-opacity text-white border-none disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : (subjectToEdit ? "Save Changes" : "Add Subject")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}