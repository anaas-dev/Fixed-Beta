import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { Network, LoaderCircle, Maximize2, Minimize2, ZoomIn, ZoomOut, RefreshCw, X } from 'lucide-react';
import { Mermaid } from "../ui/Mermaid";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { toast } from 'sonner';
import { useSidebar } from '../../context/SidebarContext';
import { useSubscription } from '../../context/SubscriptionContext';

interface MindMapDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  courseTitle: string;
  courseId?: string | number;
  sourceId?: string;
  initialData?: any; // The mermaid string object { mermaid: string } or just string
}

export function MindMapDialog({ isOpen, onOpenChange, courseTitle, courseId, sourceId, initialData }: MindMapDialogProps) {
  const { isCollapsed } = useSidebar();
  const { checkAccess } = useSubscription();
  const [loading, setLoading] = useState(false);
  const [isFetchingStored, setIsFetchingStored] = useState(false);
  const [chart, setChart] = useState<string | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    if (initialData) {
        if (typeof initialData === 'string') setChart(initialData);
        else if (initialData.mermaid) setChart(initialData.mermaid);
    }
  }, [initialData]);

  // Fetch stored mind map on open
  useEffect(() => {
    const fetchStoredMindMap = async () => {
      if (!isOpen || !courseId || chart || initialData) return;
      
      setIsFetchingStored(true);
      try {
        const res = await fetch(`${supabaseFunctionsUrl}/courses/${courseId}/mindmap`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`
          }
        });
        
        if (res.ok) {
          const data = await res.json();
          if (data.mindmap) {
            // MindMapDialog expects mermaid string format
            if (typeof data.mindmap === 'string') {
              setChart(data.mindmap);
            } else if (data.mindmap.mermaid) {
              setChart(data.mindmap.mermaid);
            }
          }
        }
      } catch (error) {
        console.error("Failed to fetch stored mind map:", error);
      } finally {
        setIsFetchingStored(false);
      }
    };
    
    fetchStoredMindMap();
  }, [isOpen, courseId]);

  useEffect(() => {
    if (isOpen && !chart && !initialData && !isFetchingStored && (sourceId || courseTitle)) {
      generateMindMap();
    }
  }, [isOpen, sourceId, courseTitle, isFetchingStored]);

  const generateMindMap = async () => {
    // If we have a chart, it means we are regenerating. Check access.
    if (chart && !checkAccess('regenerate')) return;

    setLoading(true);
    try {
      const res = await fetch(`${supabaseFunctionsUrl}/chatpdf/generate-mindmap`, {
        method: 'POST',
        headers: { 
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json' 
        },
        body: JSON.stringify({ sourceId, courseTitle })
      });

      if (!res.ok) throw new Error("Failed to generate mind map");

      const data = await res.json();
      setChart(data.mermaid);
      
    } catch (error) {
      console.error("Mind Map Error:", error);
      toast.error("Failed to generate mind map");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const content = (
    <div className="flex flex-col h-full w-full bg-[#0f0e24]">
        {/* Header - Hidden when maximized */}
        {!isMaximized && (
        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-[#17153b] z-50 relative">
        <div className="space-y-1">
            <div className="text-xl font-bold flex items-center gap-3 text-white">
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                    <Network className="text-blue-400" size={18} />
                </div>
                Mind Map
            </div>
            <div className="text-white/60 text-sm">
                Visual overview of {courseTitle}
            </div>
        </div>
        <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setIsMaximized(!isMaximized)} className="text-white/60 hover:text-white hover:bg-white/10">
                <Maximize2 size={20} />
            </Button>
        </div>
        </div>
        )}

        {/* Maximized Controls - Top Right Overlay */}
        {isMaximized && (
             <div className="absolute top-4 right-4 z-50 flex gap-2">
                <Button variant="ghost" size="icon" onClick={() => setIsMaximized(false)} className="bg-black/50 hover:bg-black/70 text-white rounded-full">
                    <Minimize2 size={20} />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)} className="bg-black/50 hover:bg-black/70 text-white rounded-full">
                    <X size={20} />
                </Button>
             </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-hidden relative bg-[#0f0e24] flex items-center justify-center">
        {loading ? (
            <div className="flex flex-col items-center gap-4 text-white/50">
                <LoaderCircle className="animate-spin text-blue-500" size={40} />
                <p>Generating Mind Map...</p>
            </div>
        ) : chart ? (
            <TransformWrapper
                initialScale={1}
                minScale={0.2}
                maxScale={8}
                centerOnInit={true}
                wheel={{ step: 0.2 }}
            >
                {({ zoomIn, zoomOut, resetTransform }) => (
                    <>
                        <div className="absolute inset-0">
                            <TransformComponent
                                wrapperClass="!w-full !h-full"
                                contentClass="!w-full !h-full flex items-center justify-center"
                            >
                                <div className="p-20 min-w-max min-h-max">
                                    <Mermaid 
                                        chart={chart} 
                                        config={{ fontFamily: "'Courier New', Courier, monospace" }}
                                    />
                                </div>
                            </TransformComponent>
                        </div>

                        {/* Controls Overlay */}
                        <div className="absolute bottom-6 right-6 flex items-center gap-2 bg-[#1e1b4b]/80 backdrop-blur-md p-2 rounded-lg border border-white/10 shadow-xl z-50">
                            <Button variant="ghost" size="icon" onClick={() => zoomOut()} className="h-8 w-8 hover:bg-white/10 text-white/80">
                                <ZoomOut size={18} />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => zoomIn()} className="h-8 w-8 hover:bg-white/10 text-white/80">
                                <ZoomIn size={18} />
                            </Button>
                            <div className="w-px h-4 bg-white/10 mx-1" />
                            <Button variant="ghost" size="icon" onClick={() => { resetTransform(); generateMindMap(); }} className="h-8 w-8 hover:bg-white/10 text-white/80" title="Regenerate">
                                <RefreshCw size={16} />
                            </Button>
                        </div>
                    </>
                )}
            </TransformWrapper>
        ) : (
            <div className="text-center text-white/40">
                <p>No map available.</p>
                <Button onClick={generateMindMap} variant="link" className="text-blue-400">Retry</Button>
            </div>
        )}
        </div>
    </div>
  );

  if (isMaximized) {
      return createPortal(
          <div 
            className="fixed inset-0 z-[2000] bg-[#0f0e24] flex flex-col animate-in fade-in duration-200"
          >
              {content}
          </div>,
          document.body
      );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent 
        className="bg-[#0f0e24] border-white/10 text-white p-0 overflow-hidden shadow-2xl transition-all duration-300 sm:max-w-[900px] h-[80vh] rounded-xl"
      >
        <DialogTitle className="sr-only">Mind Map</DialogTitle>
        <DialogDescription className="sr-only">
            Mind Map for {courseTitle}
        </DialogDescription>
        {content}
      </DialogContent>
    </Dialog>
  );
}