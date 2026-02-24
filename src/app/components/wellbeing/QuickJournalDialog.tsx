import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/app/components/ui/dialog";
import { useState, useEffect } from "react";
import { X, Save, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface QuickJournalDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

const PROMPTS = [
  "What's one thing you're grateful for right now?",
  "What's stressing you out, and how can you tackle it?",
  "Describe your current mood in three words.",
  "What is your main goal for this study session?",
  "Write a positive affirmation for yourself.",
  "What went well today so far?",
  "If you could pause time right now, what would you do?"
];

export function QuickJournalDialog({ isOpen, onOpenChange }: QuickJournalDialogProps) {
  const [entry, setEntry] = useState("");
  const [prompt, setPrompt] = useState("");

  useEffect(() => {
    if (isOpen) {
      // Pick random prompt
      setPrompt(PROMPTS[Math.floor(Math.random() * PROMPTS.length)]);
      // Try load draft? For now simple session
      const saved = localStorage.getItem('quick_journal_draft');
      if (saved) setEntry(saved);
    }
  }, [isOpen]);

  const handleSave = () => {
    if (!entry.trim()) return;
    
    // In a real app, save to DB. Here we simulate success.
    localStorage.removeItem('quick_journal_draft');
    setEntry("");
    toast.success("Journal entry saved!", {
      description: "Great job taking a moment to reflect."
    });
    onOpenChange(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setEntry(e.target.value);
    localStorage.setItem('quick_journal_draft', e.target.value);
  };

  const handleClear = () => {
    if (window.confirm("Clear your current entry?")) {
        setEntry("");
        localStorage.removeItem('quick_journal_draft');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#1e1b4b] border-white/10 sm:max-w-lg text-white">

        <div className="space-y-6 pt-6">
          <div className="space-y-2">
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <Sparkles className="text-yellow-400" size={20} />
              Quick Journal
            </DialogTitle>
            <DialogDescription className="text-white/60 text-sm">
              Take a minute to clear your mind. No pressure, just thoughts.
            </DialogDescription>
          </div>

          <div className="bg-white/5 p-4 rounded-xl border border-white/10">
            <p className="text-cyan-300 text-sm font-medium mb-3">
              Prompt: {prompt}
            </p>
            <textarea
              value={entry}
              onChange={handleChange}
              placeholder="Start writing here..."
              className="w-full h-40 bg-transparent resize-none focus:outline-none text-white/90 placeholder:text-white/20 text-base leading-relaxed"
            />
          </div>

          <div className="flex justify-between items-center">
            <button 
                onClick={handleClear}
                className="text-white/40 hover:text-red-400 transition-colors"
                title="Clear entry"
            >
                <Trash2 size={18} />
            </button>
            <button
              onClick={handleSave}
              disabled={!entry.trim()}
              className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full font-bold text-white shadow-lg hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save size={16} />
              Save Entry
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}