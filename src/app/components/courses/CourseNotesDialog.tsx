import { X, NotebookPen } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';

interface CourseNotesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  courseTitle: string;
  onNavigate?: (page: string) => void;
}

export function CourseNotesDialog({ isOpen, onClose, courseTitle, onNavigate }: CourseNotesDialogProps) {
  return (
    <Dialog.Root open={isOpen} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50" />
        <Dialog.Content 
          className="fixed top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] w-full max-w-2xl bg-[#1e1b4b] border border-white/10 rounded-3xl p-8 shadow-2xl z-50 focus:outline-none"
        >
          <Dialog.Description className="sr-only">
            View and edit notes for your course
          </Dialog.Description>
          
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400">
                <NotebookPen size={20} />
              </div>
              <Dialog.Title className="text-xl font-bold text-white">
                Course Notes
              </Dialog.Title>
            </div>
            <button 
              onClick={onClose}
              className="text-white/40 hover:text-white transition-colors"
            >
              <X size={24} />
            </button>
          </div>

          <div className="text-white/80 space-y-4 max-h-[60vh] overflow-y-auto pr-4 custom-scrollbar">
            <h3 className="text-lg font-semibold text-white">{courseTitle}</h3>
            
            <div className="bg-white/5 p-6 rounded-xl border border-white/5 font-mono text-sm leading-relaxed text-white/70">
                <p className="mb-4">
                    <span className="text-purple-400 font-bold">10/24/2025:</span> Remember to review the mediastinum divisions. The sternal angle is the key landmark.
                </p>
                <p className="mb-4">
                    <span className="text-purple-400 font-bold">10/25/2025:</span> Superior mediastinum contains:
                    <br/>- Thymus
                    <br/>- Great vessels
                    <br/>- Trachea
                    <br/>- Esophagus
                </p>
                <p>
                    <span className="text-purple-400 font-bold">Note:</span> Focus on the relationship between the aortic arch and the recurrent laryngeal nerve for the exam.
                </p>
            </div>
            
            <p className="text-sm text-white/40 italic mt-4">
                Tip: These are your personal notes. You can edit them in the full editor.
            </p>
          </div>

          <div className="flex justify-end mt-8 gap-3">
             <button 
              onClick={() => {
                  onClose();
                  onNavigate?.('NotesEditor');
              }}
              className="px-6 py-2 bg-transparent hover:bg-white/5 text-white/60 hover:text-white border border-transparent hover:border-white/10 rounded-xl font-medium transition-colors"
            >
              Edit in Full Page
            </button>
            <button 
              onClick={onClose}
              className="px-6 py-2 bg-gradient-to-r from-[#d946ef] to-[#8b5cf6] text-white rounded-xl font-bold shadow-lg shadow-purple-500/20 hover:opacity-90 transition-opacity"
            >
              Done
            </button>
          </div>

        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}