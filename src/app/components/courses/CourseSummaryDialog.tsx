import { X, FileText, Network, LoaderCircle, Globe, ZoomIn, ZoomOut, RotateCcw, Maximize2, Minimize2 } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import Markdown from 'react-markdown';
import { useState, useRef, useEffect } from 'react';
import { Mermaid } from '../ui/Mermaid';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { toast } from 'sonner';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';

interface CourseSummaryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  courseTitle: string;
  summary?: string;
  chapters?: { title: string; content?: string }[];
}

export function CourseSummaryDialog({ isOpen, onClose, courseTitle, summary, chapters }: CourseSummaryDialogProps) {
  const [viewMode, setViewMode] = useState<'text' | 'diagram'>('text');
  const [diagramCode, setDiagramCode] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);

  // If no explicit summary is provided, we can try to construct one from chapters or show a fallback
  const displaySummary = summary || (chapters && chapters.length > 0 
    ? chapters.map(c => `### ${c.title}\n\n${c.content?.slice(0, 200)}...`).join('\n\n')
    : "No summary available for this course.");

  const handleSwitchToDiagram = async () => {
    setViewMode('diagram');
    if (diagramCode) return;

    setIsGenerating(true);
    try {
        const res = await fetch(`${supabaseFunctionsUrl}/diagram/generate`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${publicAnonKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                type: 'mindmap', // Default for summary
                title: courseTitle,
                context: displaySummary
            })
        });

        if (!res.ok) throw new Error("Failed to generate diagram");
        
        const data = await res.json();
        if (data.chart) {
            setDiagramCode(data.chart);
        }
    } catch (error) {
        console.error(error);
        toast.error("Failed to generate diagram");
        setViewMode('text');
    } finally {
        setIsGenerating(false);
    }
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50" />
        <Dialog.Content 
          className={`fixed left-[50%] top-[50%] translate-x-[-50%] translate-y-[-50%] bg-[#1e1b4b] border border-white/10 shadow-2xl z-50 focus:outline-none transition-all duration-300 flex flex-col
            ${isMaximized 
                ? 'w-screen h-screen rounded-none' 
                : 'w-full max-w-4xl rounded-3xl max-h-[85vh]'
            }`}
        >
          
          {/* Header */}
          <div className="flex items-center justify-between p-6 pb-4 border-b border-white/5">
            <div className="flex items-center gap-3">
              {viewMode === 'diagram' ? (
                  <>
                    <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400">
                        <Network size={20} />
                    </div>
                    <div>
                        <Dialog.Title className="text-xl font-bold text-white">
                            Mind Map
                        </Dialog.Title>
                        <Dialog.Description className="text-sm text-white/50">Visual overview of {courseTitle}</Dialog.Description>
                    </div>
                  </>
              ) : (
                  <>
                    <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400">
                        <FileText size={20} />
                    </div>
                    <div>
                        <Dialog.Title className="text-xl font-bold text-white">
                            Course Summary
                        </Dialog.Title>
                        <Dialog.Description className="sr-only">Detailed summary of the course content including chapters and key points.</Dialog.Description>
                    </div>
                  </>
              )}
            </div>
            
            <div className="flex items-center gap-2">
                <div className="flex bg-black/20 rounded-lg p-1 border border-white/10 mr-4">
                    <button 
                        onClick={() => setViewMode('text')}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === 'text' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white'}`}
                    >
                        Text
                    </button>
                    <button 
                        onClick={handleSwitchToDiagram}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1 ${viewMode === 'diagram' ? 'bg-blue-500/20 text-blue-200' : 'text-white/40 hover:text-white'}`}
                    >
                        <Network size={12} />
                        Diagram
                    </button>
                </div>

                <button 
                  onClick={() => setIsMaximized(!isMaximized)}
                  className="text-white/40 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-lg"
                >
                  {isMaximized ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
                </button>
                
                <button 
                  onClick={onClose}
                  className="text-white/40 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-lg"
                >
                  <X size={20} />
                </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden relative bg-[#0f172a]">
            {viewMode === 'text' && (
                <div className="h-full overflow-y-auto p-8 custom-scrollbar">
                    <h3 className="text-lg font-semibold text-white mb-4">{courseTitle}</h3>
                    <div className="leading-loose prose prose-invert prose-p:text-white/80 prose-headings:text-white max-w-none prose-p:leading-loose prose-li:leading-relaxed">
                        <Markdown>{displaySummary}</Markdown>
                    </div>
                </div>
            )}
            
            {viewMode === 'diagram' && (
                <div className="h-full w-full flex items-center justify-center relative bg-[#0f172a]">
                    {isGenerating ? (
                        <div className="flex flex-col items-center gap-4 text-white/50">
                            <LoaderCircle className="w-8 h-8 animate-spin text-blue-500" />
                            <span className="text-sm font-medium animate-pulse">Generating visual map...</span>
                        </div>
                    ) : (
                        diagramCode ? (
                            <TransformWrapper
                                initialScale={1}
                                minScale={0.5}
                                maxScale={4}
                                centerOnInit
                            >
                                {({ zoomIn, zoomOut, resetTransform, state }) => (
                                    <>
                                        <div className="absolute bottom-6 right-6 z-10 flex items-center gap-2 bg-[#1e1b4b] border border-white/10 p-1.5 rounded-xl shadow-xl">
                                            <button onClick={() => zoomOut()} className="p-2 hover:bg-white/10 rounded-lg text-white/70 hover:text-white transition-colors">
                                                <ZoomOut size={18} />
                                            </button>
                                            <div className="px-2 min-w-[60px] text-center text-xs font-mono text-white/70">
                                                {Math.round(state.scale * 100)}%
                                            </div>
                                            <button onClick={() => zoomIn()} className="p-2 hover:bg-white/10 rounded-lg text-white/70 hover:text-white transition-colors">
                                                <ZoomIn size={18} />
                                            </button>
                                            <div className="w-[1px] h-4 bg-white/10 mx-1" />
                                            <button onClick={() => resetTransform()} className="p-2 hover:bg-white/10 rounded-lg text-white/70 hover:text-white transition-colors">
                                                <RotateCcw size={16} />
                                            </button>
                                        </div>

                                        <TransformComponent wrapperClass="w-full h-full" contentClass="w-full h-full flex items-center justify-center">
                                            <div className="min-w-full min-h-full flex items-center justify-center p-10">
                                                <Mermaid chart={diagramCode} />
                                            </div>
                                        </TransformComponent>
                                    </>
                                )}
                            </TransformWrapper>
                        ) : (
                            <div className="text-white/30">Failed to load diagram</div>
                        )
                    )}
                </div>
            )}
          </div>

          {viewMode !== 'diagram' && (
            <div className="p-6 pt-4 border-t border-white/5 flex justify-end bg-[#1e1b4b]">
                <button 
                onClick={onClose}
                className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl font-medium transition-colors"
                >
                Close
                </button>
            </div>
          )}

        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}