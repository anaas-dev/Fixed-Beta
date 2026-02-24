import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { BrainCircuit, BookOpen, PenTool, Mic, MessageSquare, Repeat } from 'lucide-react';
import { cn } from "../ui/utils";

interface PracticeOptionsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  chapterTitle?: string;
  onSelectOption: (option: string) => void;
  isLoading?: boolean;
}

export function PracticeOptionsDialog({ 
  isOpen, 
  onClose, 
  chapterTitle, 
  onSelectOption,
  isLoading = false
}: PracticeOptionsDialogProps) {

  const options = [
    {
      id: 'interleaved',
      title: 'Adaptive Learning',
      description: 'Follows your personal Learning Path (Recommended)',
      icon: BrainCircuit,
      color: 'from-amber-500 to-orange-500',
      shadow: 'shadow-orange-500/20'
    },
    {
      id: 'quiz',
      title: 'Quiz Mode',
      description: 'Test your knowledge with multiple choice questions',
      icon: BrainCircuit,
      color: 'from-pink-500 to-rose-500',
      shadow: 'shadow-pink-500/20'
    },
    {
      id: 'flashcards',
      title: 'Flashcards',
      description: 'Memorize key concepts and definitions',
      icon: Repeat,
      color: 'from-violet-500 to-purple-500',
      shadow: 'shadow-purple-500/20'
    },
    {
      id: 'written',
      title: 'Written Response',
      description: 'Practice short answers with instant feedback',
      icon: PenTool,
      color: 'from-blue-500 to-cyan-500',
      shadow: 'shadow-blue-500/20'
    },
    {
      id: 'oral',
      title: 'Oral Practice',
      description: 'Speak your answers and get feedback',
      icon: Mic,
      color: 'from-emerald-500 to-green-500',
      shadow: 'shadow-emerald-500/20'
    },
    {
      id: 'fill-blank',
      title: 'Fill in the Blank',
      description: 'Complete sentences by finding the missing key terms',
      icon: PenTool,
      color: 'from-orange-500 to-red-500',
      shadow: 'shadow-orange-500/20'
    },
    {
      id: 'mindmap',
      title: 'Mind Map Completion',
      description: 'Fill in the blanks to complete the concept map',
      icon: BrainCircuit, // Using same icon as Adaptive or maybe Network
      color: 'from-cyan-500 to-blue-500',
      shadow: 'shadow-cyan-500/20'
    }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#1e1b4b] border-white/10 text-white sm:max-w-[600px] p-0 overflow-hidden shadow-2xl">
        <DialogHeader className="p-6 pb-2 bg-[#1e1b4b]">
          <DialogTitle className="text-2xl font-bold text-white">
            Choose Practice Mode
          </DialogTitle>
          <DialogDescription className="text-white/60">
            {isLoading ? "Generating personalized practice items..." : `How would you like to practice ${chapterTitle ? `"${chapterTitle}"` : 'this chapter'}?`}
          </DialogDescription>
        </DialogHeader>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {options.map((option) => (
            <button
              key={option.id}
              onClick={() => !isLoading && onSelectOption(option.id)}
              disabled={isLoading}
              className={`group relative flex flex-col items-start p-5 rounded-2xl bg-[#13112b] border border-white/5 transition-all duration-300 text-left ${
                  isLoading 
                    ? "opacity-50 cursor-not-allowed" 
                    : "hover:bg-[#2e1065] hover:border-white/10 hover:-translate-y-1 hover:shadow-xl"
              }`}
            >
              <div className={cn(
                "w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center mb-4 shadow-lg transition-transform",
                !isLoading && "group-hover:scale-110",
                option.color,
                option.shadow
              )}>
                <option.icon size={24} className="text-white" />
              </div>
              
              <h3 className="text-lg font-bold text-white mb-1 group-hover:text-white/90">
                {option.title}
              </h3>
              
              <p className="text-sm text-white/50 group-hover:text-white/70 leading-relaxed">
                {option.description}
              </p>

              {!isLoading && (
                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center">
                      <BookOpen size={12} className="text-white" />
                    </div>
                  </div>
              )}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}