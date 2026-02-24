import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Home, Library, Mic, Volume2, Users, BookOpen } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

interface EnvironmentSelectionDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (env: 'Home' | 'Library') => void;
}

export function EnvironmentSelectionDialog({ isOpen, onOpenChange, onSelect }: EnvironmentSelectionDialogProps) {
  const { isDarkTheme } = useTheme();

  // Force dark styling for this dialog to match Focus Together
  const contentClass = "bg-[#1e1b4b] border-white/10 text-white";
  const descClass = "text-white/60";

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className={`sm:max-w-md ${contentClass}`}>
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center mb-2">Where are you studying?</DialogTitle>
          <DialogDescription className={`text-center ${descClass}`}>
            Choose your environment to optimize your practice session.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4 py-4">
          <button
            onClick={() => onSelect('Home')}
            className={`flex flex-col items-center p-6 rounded-2xl border-2 transition-all hover:scale-[1.02] active:scale-[0.98] bg-purple-500/10 border-purple-500/20 hover:border-purple-500/50 hover:bg-purple-500/20`}
          >
            <div className={`p-4 rounded-full mb-4 bg-purple-500 text-white`}>
              <Home size={32} />
            </div>
            <h3 className="font-bold text-lg mb-2">Home</h3>
            <ul className={`text-xs space-y-2 text-left w-full pl-2 text-purple-200`}>
               <li className="flex items-center gap-2">
                 <Mic size={14} className="shrink-0" />
                 <span>Oral Questions</span>
               </li>
               <li className="flex items-center gap-2">
                 <Volume2 size={14} className="shrink-0" />
                 <span>Sound Effects</span>
               </li>
               <li className="flex items-center gap-2">
                 <Users size={14} className="shrink-0" />
                 <span>Focus Together</span>
               </li>
            </ul>
          </button>

          <button
            onClick={() => onSelect('Library')}
            className={`flex flex-col items-center p-6 rounded-2xl border-2 transition-all hover:scale-[1.02] active:scale-[0.98] bg-blue-500/10 border-blue-500/20 hover:border-blue-500/50 hover:bg-blue-500/20`}
          >
            <div className={`p-4 rounded-full mb-4 bg-blue-500 text-white`}>
              <Library size={32} />
            </div>
            <h3 className="font-bold text-lg mb-2">Library</h3>
             <ul className={`text-xs space-y-2 text-left w-full pl-2 text-blue-200`}>
               <li className="flex items-center gap-2">
                 <BookOpen size={14} className="shrink-0" />
                 <span>Silent Mode</span>
               </li>
               <li className="flex items-center gap-2">
                 <span className="w-3.5 h-3.5 flex items-center justify-center font-mono font-bold text-[10px] border border-current rounded bg-transparent">T</span>
                 <span>Written Answers</span>
               </li>
                <li className="flex items-center gap-2 opacity-50">
                 <Users size={14} className="shrink-0" />
                 <span className="line-through decoration-current">Focus Together</span>
               </li>
            </ul>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}