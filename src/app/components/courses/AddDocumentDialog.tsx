import React, { useState, useRef } from 'react';
import { X, Upload, Check, Plus, Link, Video } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../ui/dialog";
import { toast } from "sonner";

interface AddDocumentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (title: string, file: File | null, url?: string) => void;
}

export function AddDocumentDialog({ isOpen, onClose, onAdd }: AddDocumentDialogProps) {
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [mode, setMode] = useState<'file' | 'url'>('file');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      if (!title) {
        setTitle(selectedFile.name.split('.')[0]);
      }
    }
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setUrl(e.target.value);
  };

  const handleSubmit = () => {
    if (!title.trim()) {
      toast.error("Please enter a document title");
      return;
    }

    if (mode === 'file') {
        if (!file) {
            toast.error("Please select a file");
            return;
        }
        onAdd(title, file);
    } else {
        if (!url.trim()) {
            toast.error("Please enter a URL");
            return;
        }
        // Basic validation
        try {
            new URL(url);
        } catch (_) {
            toast.error("Please enter a valid URL");
            return;
        }
        onAdd(title, null, url);
    }
    
    handleClose();
  };

  const handleClose = () => {
    setTitle('');
    setFile(null);
    setUrl('');
    setMode('file');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent 
        className="bg-[#121212] border border-[#2e1065] text-white max-w-md p-6 gap-6 rounded-2xl shadow-2xl [&>button]:hidden"
      >
        <DialogDescription className="sr-only">
            Add a new document or URL to your course
        </DialogDescription>
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <DialogTitle className="text-xl font-bold">Add Document</DialogTitle>
                <button 
                onClick={handleClose}
                className="text-white/40 hover:text-white transition-colors"
                >
                <X size={20} />
                </button>
            </div>

            {/* Mode Switcher */}
            <div className="flex p-1 bg-[#18122B] rounded-xl border border-[#2e1065]">
                <button
                    onClick={() => setMode('file')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'file' ? 'bg-[#2e1065] text-white shadow-sm' : 'text-white/60 hover:text-white hover:bg-white/5'}`}
                >
                    <Upload size={16} /> Upload File
                </button>
                <button
                    onClick={() => setMode('url')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'url' ? 'bg-[#2e1065] text-white shadow-sm' : 'text-white/60 hover:text-white hover:bg-white/5'}`}
                >
                    <Link size={16} /> YouTube Link
                </button>
            </div>

            <div className="space-y-4">
                <div className="space-y-2">
                    <label className="text-sm font-medium text-white/70">Document Title</label>
                    <input 
                        type="text" 
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Enter document title"
                        className="w-full bg-[#18122B] border border-[#2e1065] rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#8b5cf6] transition-colors"
                    />
                </div>

                {mode === 'file' ? (
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/70">Import Document</label>
                        <div 
                            onClick={() => fileInputRef.current?.click()}
                            className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all duration-200 ${file ? 'border-[#10b981] bg-[#10b981]/5' : 'border-[#2e1065] hover:border-[#8b5cf6] hover:bg-[#2e1065]/20'}`}
                        >
                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                onChange={handleFileChange} 
                                className="hidden" 
                                accept=".pdf,.doc,.docx,.txt,.ppt,.pptx"
                            />
                            
                            {file ? (
                                <div className="flex flex-col items-center gap-2 text-[#10b981] animate-in fade-in zoom-in-95 duration-200">
                                    <div className="w-12 h-12 rounded-full bg-[#10b981]/20 flex items-center justify-center mb-1">
                                        <Check size={24} />
                                    </div>
                                    <span className="text-sm font-medium text-center break-all line-clamp-1 max-w-[200px]">{file.name}</span>
                                    <span className="text-xs opacity-70 hover:opacity-100 underline decoration-dashed">Click to replace</span>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center gap-2 text-white/50">
                                    <div className="w-12 h-12 rounded-full bg-[#2e1065] flex items-center justify-center text-[#8b5cf6] mb-1 group-hover:scale-110 transition-transform">
                                        <Upload size={24} />
                                    </div>
                                    <span className="text-sm font-medium text-white/80">Click to upload</span>
                                    <span className="text-xs opacity-50">PDF, Word, PPT, TXT</span>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/70">YouTube URL</label>
                        <input 
                            type="url" 
                            value={url}
                            onChange={handleUrlChange}
                            placeholder="https://www.youtube.com/watch?v=..."
                            className="w-full bg-[#18122B] border border-[#2e1065] rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-[#8b5cf6] transition-colors"
                        />
                        <p className="text-xs text-white/40">Paste a link to a YouTube video to import its content.</p>
                    </div>
                )}
            </div>

            <button 
                onClick={handleSubmit}
                className="w-full bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-bold py-3 rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 shadow-lg shadow-purple-500/20"
            >
                <Plus size={18} />
                <span>{mode === 'file' ? 'Add Document' : 'Add Link'}</span>
            </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}