import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../ui/dialog";
import { FileText } from 'lucide-react';
// import Markdown from 'react-markdown';

interface ChapterSummaryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  chapterTitle: string;
  chapterContent?: string;
}

export function ChapterSummaryDialog({ isOpen, onClose, chapterTitle, chapterContent }: ChapterSummaryDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-[#1e1b4b] border border-white/10 text-white max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <FileText className="text-cyan-400" size={24} />
            Summary: {chapterTitle || "Chapter"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Summary content for {chapterTitle || "Chapter"}
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto py-4 pr-2 custom-scrollbar">
            <div className="leading-loose prose prose-invert prose-p:text-white/80 prose-headings:text-white max-w-none prose-p:leading-loose prose-li:leading-relaxed">
                {chapterContent ? (
                    <div className="whitespace-pre-wrap">{chapterContent}</div>
                ) : (
                    <div className="text-white/60 italic">
                        No content available for this chapter summary.
                    </div>
                )}
            </div>
        </div>
        
        <DialogFooter>
            <button 
                onClick={onClose}
                className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg font-medium transition-colors"
            >
                Close
            </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}