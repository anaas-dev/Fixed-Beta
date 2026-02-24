import React from 'react';
import { X, FileText, Trash2, Save, Youtube } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";

interface Document {
  id: string;
  title: string;
  type?: 'file' | 'url';
  subtitle?: string;
}

interface CourseDocumentsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: () => void;
  documents: Document[];
  onRemoveDocument?: (id: string) => void;
  onViewDocument?: (document: Document) => void;
}

export function CourseDocumentsDialog({ isOpen, onClose, onSave, documents = [], onRemoveDocument, onViewDocument }: CourseDocumentsDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent 
        className="bg-gradient-to-br from-[#4c1d95] to-[#2e1065] border-none text-white max-w-2xl p-0 gap-0 overflow-hidden rounded-[32px] max-h-[85vh] flex flex-col shadow-2xl [&>button]:hidden"
      >
        <DialogHeader className="p-8 pb-4 flex flex-col space-y-2 shrink-0 relative">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-bold">Documents</DialogTitle>
            <button 
              onClick={onClose}
              className="text-white/40 hover:text-white transition-colors"
            >
              <X size={24} />
            </button>
          </div>
          <DialogDescription className="text-white/60 text-base font-medium">
            Access your course materials and resources
          </DialogDescription>
        </DialogHeader>

        <div className="p-8 pt-2 space-y-4 overflow-y-auto custom-scrollbar min-h-[300px]">
            {documents.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-white/30 text-sm py-10">
                <FileText size={48} className="mb-4 opacity-30" />
                <p className="text-lg">No documents available</p>
              </div>
            )}
            {documents.map((doc) => (
            <div key={doc.id} className="bg-[#5b21b6]/30 backdrop-blur-sm border border-white/5 rounded-[24px] p-4 flex items-center gap-5 hover:bg-[#5b21b6]/50 transition-colors group relative">
                <div className="w-12 h-12 rounded-xl bg-[#7c3aed]/20 flex items-center justify-center shrink-0 border border-white/10 text-purple-300">
                {doc.type === 'url' ? (
                    <Youtube size={24} />
                ) : (
                    <FileText size={24} />
                )}
                </div>
                
                <div className="flex-1 min-w-0 mr-4">
                    <span className="text-white font-bold text-base truncate block">{doc.title}</span>
                </div>
                
                <button 
                    onClick={() => onViewDocument && onViewDocument(doc)}
                    className="shrink-0 bg-[#2e1065] hover:bg-[#1e1b4b] text-white text-xs font-bold px-5 py-2.5 rounded-full transition-colors"
                >
                    View document
                </button>
                
                {/* Optional remove button (hidden by default unless hovered/needed) */}
                {onRemoveDocument && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveDocument(doc.id);
                    }}
                    className="absolute -top-2 -right-2 bg-red-500 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg scale-90 hover:scale-100"
                    title="Remove document"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
            </div>
            ))}
        </div>

        {/* Footer */}
        <div className="p-8 pt-4 flex items-center justify-end gap-3 mt-auto bg-black/10">
          <button 
            onClick={onClose}
            className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold transition-colors"
          >
            Close
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}