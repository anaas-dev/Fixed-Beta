import { Plus, FileText, Play, Eye } from 'lucide-react';

interface Chapter {
  id: number;
  title: string;
  documentId?: string;
  content?: string;
}

interface ChapterListProps {
  chapters?: Chapter[];
  onLaunchPractice?: (chapterId: number) => void;
  onViewSummary?: (chapter: Chapter) => void;
  onViewChapter?: (chapterId: number) => void;
  documents?: { id: string; title: string; type?: 'file' | 'url'; url?: string }[];
  onAddDocument?: () => void;
  onViewDocument?: (doc: { id: string; title: string; type?: 'file' | 'url'; url?: string }) => void;
  totalDocumentCount?: number;
}

export function ChapterList({ 
  chapters = [],
  onLaunchPractice, 
  onViewSummary, 
  onViewChapter,
  documents = [],
  onAddDocument,
  onViewDocument,
  totalDocumentCount
}: ChapterListProps) {
  const effectiveCount = totalDocumentCount ?? documents.length;

  const getDocumentType = (doc: { title: string; type?: 'file' | 'url'; url?: string }) => {
    if (doc.type === 'url') {
       if (doc.url?.includes('youtube') || doc.url?.includes('vimeo') || doc.url?.endsWith('.mp4')) return 'video';
       return 'link';
    }
    if (doc.title.toLowerCase().endsWith('.mp4') || doc.title.toLowerCase().endsWith('.mov')) return 'video';
    return 'document';
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-white">Your course's chapters</h2>
        <button 
          onClick={onAddDocument}
          className={`flex items-center gap-2 px-4 py-2 bg-[#2e1065] text-white text-sm font-bold rounded-xl transition-colors border border-white/10 ${effectiveCount >= 5 ? 'opacity-50 cursor-not-allowed' : 'hover:bg-[#3b157a]'}`}
        >
          <Plus size={16} />
          <span>Add document</span>
        </button>
      </div>

      <div className="space-y-4">
        {/* Chapters */}
        {chapters.map((chapter) => (
            <div key={chapter.id} className="space-y-4">
              <div className="bg-[#2e1065]/40 border border-white/5 rounded-[24px] p-6 space-y-4 hover:bg-[#2e1065]/60 transition-colors">
                  <h3 className="text-white font-semibold text-sm md:text-base">{chapter.title}</h3>
                  
                  <div className="flex flex-wrap items-center gap-3">
                      <button 
                          onClick={() => onLaunchPractice?.(chapter.id)}
                          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#d946ef] to-[#8b5cf6] hover:opacity-90 text-white text-xs font-bold rounded-full transition-opacity shadow-[0_0_10px_rgba(139,92,246,0.3)]"
                      >
                          <Play size={14} fill="currentColor" />
                          <span>Practice</span>
                      </button>

                      <button 
                          onClick={() => onViewSummary?.(chapter)}
                          className="flex items-center gap-2 px-4 py-2 bg-[#06b6d4] hover:bg-[#0891b2] text-white text-xs font-bold rounded-full transition-colors shadow-[0_0_10px_rgba(6,182,212,0.3)]"
                      >
                          <FileText size={14} />
                          <span>Summary</span>
                      </button>

                      <button 
                          onClick={() => onViewChapter?.(chapter.id)}
                          className="flex items-center gap-2 px-4 py-2 bg-[#10b981] hover:bg-[#059669] text-white text-xs font-bold rounded-full transition-colors shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                      >
                          <Eye size={14} />
                          <span>Read Chapter</span>
                      </button>
                  </div>
              </div>
            </div>
        ))}
        
        {/* Documents List */}
        {documents.length > 0 && (
            <div className="pt-4 border-t border-white/10">
                <h3 className="text-sm font-bold text-white/60 uppercase tracking-wider mb-4">Source Documents</h3>
                <div className="space-y-3">
                    {documents.map((doc) => {
                        const docType = getDocumentType(doc);
                        return (
                        <div 
                          key={doc.id} 
                          onClick={() => onViewDocument?.(doc)}
                          className="bg-[#2e1065]/20 border border-white/5 rounded-[20px] p-4 flex items-center justify-between group hover:bg-[#2e1065]/40 transition-colors cursor-pointer"
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-lg bg-[#2e1065] flex items-center justify-center text-purple-400 border border-white/5">
                                    {docType === 'video' ? <Play size={20} /> : <FileText size={20} />}
                                </div>
                                <span className="text-white font-medium text-sm md:text-base">{doc.title}</span>
                            </div>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                onViewDocument?.(doc);
                              }}
                              className="px-4 py-2 bg-[#2e1065] text-white text-xs font-bold rounded-lg hover:bg-[#3b157a] transition-colors border border-white/5"
                            >
                                {docType === 'video' ? 'View Video' : 'View Document'}
                            </button>
                        </div>
                    )})}
                </div>
            </div>
        )}
      </div>
    </div>
  );
}