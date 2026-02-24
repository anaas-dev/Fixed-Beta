import React, { useState, useEffect } from 'react';
import { X, FileText, Link, Trash2, Save, ChevronDown, Youtube } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { cn } from "../ui/utils";

interface EditCourseInfoDialogProps {
  isOpen: boolean;
  onClose: () => void;
  course: any;
  onSave: (updatedCourse: any) => void;
  documents: any[];
  onRemoveDocument: (id: string) => void;
  onAddDocument: () => void;
}

export function EditCourseInfoDialog({ isOpen, onClose, course, onSave, documents, onRemoveDocument, onAddDocument }: EditCourseInfoDialogProps) {
  const [formData, setFormData] = useState({
    title: '',
    subject: '',
  });

  useEffect(() => {
    if (course) {
      setFormData({
        title: course.title || '',
        subject: course.subject || course.category || 'Mathematics',
      });
    }
  }, [course]);

  const handleSubmit = () => {
    onSave({ ...course, ...formData });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-[#121212] border border-[#2e1065] text-white max-w-md p-0 gap-0 overflow-hidden rounded-2xl max-h-[90vh] flex flex-col shadow-2xl [&>button[data-slot=dialog-close]]:top-6 [&>button[data-slot=dialog-close]]:right-6">
        <DialogHeader className="p-6 pb-2 flex flex-col space-y-2 shrink-0 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="text-[#a78bfa]">
                <FileText size={24} />
              </div>
              <DialogTitle className="text-xl font-bold">Edit Course Info</DialogTitle>
            </div>
            <button 
              onClick={onAddDocument}
              className="px-3 py-1.5 rounded-lg bg-[#2e1065] border border-[#d946ef]/20 text-white text-xs font-bold hover:bg-[#3b177a] transition-colors flex items-center gap-2"
            >
              <span>+ Add document</span>
            </button>
          </div>
          <DialogDescription className="text-white/50 text-sm font-medium">
            Update your course details and study resources.
          </DialogDescription>
        </DialogHeader>

        <div className="p-6 pt-2 space-y-6 overflow-y-auto custom-scrollbar">
          {/* Course Name */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/40 uppercase tracking-wider">
              Course Name
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full bg-[#1e1e24] border border-[#3f3f46] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#8b5cf6] focus:ring-1 focus:ring-[#8b5cf6] transition-all placeholder:text-white/20"
            />
          </div>

          {/* Subject */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/40 uppercase tracking-wider">
              Subject
            </label>
            <div className="relative">
              <select
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full bg-[#1e1e24] border border-[#3f3f46] rounded-xl px-4 py-3 text-white appearance-none focus:outline-none focus:border-[#8b5cf6] focus:ring-1 focus:ring-[#8b5cf6] transition-all cursor-pointer"
              >
                {!['Mathematics', 'Physics', 'History', 'Biology'].includes(formData.subject) && formData.subject && (
                    <option value={formData.subject}>{formData.subject}</option>
                )}
                <option value="Mathematics">Mathematics</option>
                <option value="Physics">Physics</option>
                <option value="History">History</option>
                <option value="Biology">Biology</option>
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" size={16} />
            </div>
          </div>

          {/* Documents */}
          <div className="space-y-3">
            <div>
              <label className="text-lg font-bold text-white block">
                Documents
              </label>
              <span className="text-white/40 text-sm font-medium">
                Import up to 5 documents (PDF, PPT, Word, TXT, or URL)
              </span>
            </div>
            
            <div className="space-y-3">
              {documents && documents.length > 0 ? (
                documents.map((doc) => (
                  <div key={doc.id} className="bg-[#18122B] border border-[#2e1065] rounded-2xl p-3 flex items-center gap-4 hover:bg-[#201838] transition-colors group">
                    <div className="w-12 h-12 rounded-xl bg-[#2e1065]/50 flex items-center justify-center shrink-0 border border-white/5 text-[#a78bfa]">
                      {doc.type === 'url' ? (
                        <Youtube size={20} className="text-white/80 group-hover:text-white transition-colors" />
                      ) : (
                        <FileText size={20} className="text-white/80 group-hover:text-white transition-colors" />
                      )}
                    </div>
                    <div className="flex flex-col overflow-hidden flex-1">
                      <span className="text-white font-bold text-sm truncate" title={doc.title}>{doc.title}</span>
                      <span className="text-white/40 text-[10px] font-bold uppercase tracking-wider">{doc.type === 'url' ? 'URL' : 'FILE'}</span>
                    </div>
                    <button 
                      onClick={() => onRemoveDocument(doc.id)}
                      className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center text-red-400 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500/20"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-white/40 text-sm">
                  No documents added yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 pt-2 flex items-center gap-3 mt-auto bg-[#121212]">
          <button className="w-12 h-12 flex items-center justify-center rounded-xl bg-[#2e1065] border border-[#d946ef]/20 text-[#ef4444] hover:bg-[#3b177a] transition-colors shrink-0">
            <Trash2 size={20} />
          </button>
          
          <button 
            onClick={handleSubmit}
            className="flex-1 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-bold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-purple-500/20"
          >
            <Save size={18} />
            <span>Save Changes</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}