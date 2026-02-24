import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../../components/ui/dialog";
import { Button } from "../../components/ui/button";
import { LoaderCircle, ChevronLeft, ChevronRight, Presentation, FileText, Download, X, Maximize2, Minimize2 } from 'lucide-react';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { toast } from 'sonner';
import { useSidebar } from '../../context/SidebarContext';
import Reveal from 'reveal.js';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// Reveal.js Styles (theme CSS removed to avoid font loading issues)

// Reveal.js Plugins
import RevealMarkdown from 'reveal.js/plugin/markdown/markdown.esm.js';
import RevealHighlight from 'reveal.js/plugin/highlight/highlight.esm.js';
import RevealMath from 'reveal.js/plugin/math/math.esm.js';

interface Slide {
  layout?: 'title' | 'default' | 'two-column' | 'code' | 'quote' | 'big-number';
  title: string;
  bullets?: string[]; // Legacy
  content?: string;
  contentLeft?: string;
  contentRight?: string;
  code?: string;
  language?: string;
  speakerNotes: string;
}

interface CourseSlidesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  courseTitle: string;
  courseId?: string | number;
  sourceIds?: string[];
  initialSlides?: Slide[];
}

export function CourseSlidesDialog({ isOpen, onClose, courseTitle, courseId, sourceIds, initialSlides }: CourseSlidesDialogProps) {
  const { isCollapsed } = useSidebar();
  const [slides, setSlides] = useState<Slide[]>(initialSlides || []);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingStored, setIsFetchingStored] = useState(false);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isMaximized, setIsMaximized] = useState(false);
  const deckDiv = useRef<HTMLDivElement>(null);
  const revealRef = useRef<Reveal.Api | null>(null);

  useEffect(() => {
    if (initialSlides) {
        setSlides(initialSlides);
    }
  }, [initialSlides]);

  // Fetch stored slides on open
  useEffect(() => {
    const fetchStoredSlides = async () => {
      if (!isOpen || !courseId || slides.length > 0 || initialSlides) return;
      
      setIsFetchingStored(true);
      try {
        const res = await fetch(`${supabaseFunctionsUrl}/courses/${courseId}/slides`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`
          }
        });
        
        if (res.ok) {
          const data = await res.json();
          if (data.slides && data.slides.length > 0) {
            setSlides(data.slides);
          }
        }
      } catch (error) {
        console.error("Failed to fetch stored slides:", error);
      } finally {
        setIsFetchingStored(false);
      }
    };
    
    fetchStoredSlides();
  }, [isOpen, courseId]);

  useEffect(() => {
    if (isOpen && slides.length === 0 && !isLoading && !initialSlides && !isFetchingStored) {
      generateSlides();
    }
  }, [isOpen, isFetchingStored]);

  useEffect(() => {
    if (isOpen && slides.length > 0 && deckDiv.current && !revealRef.current) {
        // Give a small delay to ensure DOM is ready
        setTimeout(() => {
            if (!deckDiv.current) return;
            const deck = new Reveal(deckDiv.current, {
                embedded: true,
                controls: false, // We use custom controls
                keyboard: false, // Disable native keyboard handling to prevent permission errors in iframe
                progress: false,
                center: true,
                hash: false,
                transition: 'slide',
                backgroundTransition: 'slide',
                display: 'flex',
                margin: 0.1,
                width: 1200,
                height: 800,
                plugins: [ RevealMarkdown, RevealHighlight, RevealMath.KaTeX ] // Removed Notes/Zoom plugins to prevent permission errors
            });
            
            deck.initialize().then(() => {
                revealRef.current = deck;
                deck.slide(currentSlideIndex, 0, 0);
                deck.on('slidechanged', (event: any) => {
                    setCurrentSlideIndex(event.indexh);
                });
            });
        }, 100);
    }
    
    // Add safe keyboard event listener for navigation
    const handleKeyDown = (e: KeyboardEvent) => {
        if (!isOpen) return;
        if (e.key === 'ArrowRight' || e.key === ' ') {
            revealRef.current?.next();
        } else if (e.key === 'ArrowLeft') {
            revealRef.current?.prev();
        }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
        window.removeEventListener('keydown', handleKeyDown);
        if (revealRef.current) {
            try {
                revealRef.current.destroy();
                revealRef.current = null;
            } catch (e) {
                console.error("Error destroying reveal instance", e);
            }
        }
    };
  }, [isOpen, slides, isMaximized]);

  // Cleanup on unmount/close
  useEffect(() => {
      if (!isOpen && revealRef.current) {
         try {
             revealRef.current.destroy();
             revealRef.current = null;
         } catch(e) {}
         setCurrentSlideIndex(0);
      }
  }, [isOpen]);

  const generateSlides = async () => {
    if (!sourceIds || sourceIds.length === 0) return;

    setIsLoading(true);
    try {
      const res = await fetch(`${supabaseFunctionsUrl}/chatpdf/generate-slides`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sourceIds,
          courseTitle
        })
      });

      if (!res.ok) throw new Error("Failed to generate slides");
      
      const data = await res.json();
      if (data.slides) {
        setSlides(data.slides);
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate slides. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const nextSlide = () => revealRef.current?.next();
  const prevSlide = () => revealRef.current?.prev();

  const renderSlideContent = (slide: Slide) => {
    // Legacy support
    if (!slide.layout && slide.bullets) {
        return (
            <div className="h-full flex flex-col justify-center p-8 text-left">
                <h2 className="text-5xl font-bold mb-10 text-white leading-tight">{slide.title}</h2>
                <ul className="list-none space-y-6 p-0 m-0">
                    {slide.bullets.map((bullet, i) => (
                         <li key={i} className="text-2xl text-gray-300 flex items-start gap-4">
                            <span className="mt-3 w-2.5 h-2.5 rounded-full bg-teal-500 shrink-0" />
                            <span>{bullet}</span>
                        </li>
                    ))}
                </ul>
            </div>
        );
    }

    const MarkdownContent = ({ content }: { content?: string }) => {
        if (!content) return null;
        return (
            <div className="prose prose-invert prose-lg max-w-none">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
            </div>
        );
    };

    switch (slide.layout) {
        case 'title':
            return (
                <div className="h-full flex flex-col justify-center items-center text-center p-8">
                    <h1 className="text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-blue-500 mb-6">
                        {slide.title}
                    </h1>
                    {slide.content && <div className="text-2xl text-white/60 max-w-2xl"><ReactMarkdown>{slide.content}</ReactMarkdown></div>}
                </div>
            );
        
        case 'two-column':
            return (
                <div className="h-full flex flex-col p-8">
                    <h2 className="text-4xl font-bold mb-8 text-white text-left">{slide.title}</h2>
                    <div className="flex-1 grid grid-cols-2 gap-12 items-center">
                        <div className="text-left text-xl text-gray-300">
                             <MarkdownContent content={slide.contentLeft || slide.content} />
                        </div>
                        <div className="text-left text-xl text-gray-300">
                             <MarkdownContent content={slide.contentRight} />
                        </div>
                    </div>
                </div>
            );

        case 'code':
             return (
                <div className="h-full flex flex-col p-8 text-left">
                    <h2 className="text-4xl font-bold mb-6 text-white">{slide.title}</h2>
                    <div className="flex-1 overflow-auto">
                        <pre className="h-full shadow-xl rounded-lg border border-white/10">
                            <code className={slide.language || 'javascript'} style={{ maxHeight: '600px', fontSize: '1.2rem', lineHeight: '1.5' }}>
                                {slide.code || slide.content}
                            </code>
                        </pre>
                    </div>
                </div>
            );

        case 'quote':
            return (
                <div className="h-full flex flex-col justify-center items-center p-12 text-center">
                    <blockquote className="border-l-4 border-teal-500 pl-8 italic text-4xl text-white leading-relaxed font-light">
                        "{slide.content}"
                    </blockquote>
                    <h2 className="text-2xl font-bold mt-8 text-teal-400">— {slide.title}</h2>
                </div>
            );

        case 'big-number':
            return (
                 <div className="h-full flex flex-col justify-center items-center p-8 text-center">
                    <div className="text-[12rem] font-black text-teal-500 leading-none mb-4">
                        {slide.content}
                    </div>
                    <h2 className="text-4xl font-bold text-white">{slide.title}</h2>
                </div>
            );

        case 'default':
        default:
             return (
                <div className="h-full flex flex-col p-8 text-left">
                    <h2 className="text-5xl font-bold mb-10 text-white leading-tight">{slide.title}</h2>
                    <div className="text-2xl text-gray-300 leading-relaxed">
                         <MarkdownContent content={slide.content} />
                    </div>
                </div>
            );
    }
  };

  const content = (
    <div className={`flex flex-col text-white overflow-hidden bg-[#1e1b4b] ${isMaximized ? 'h-full w-full' : 'h-[80vh]'}`}>
        {/* Header */}
        {!isMaximized && (
        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-[#2e1065]/30">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-teal-500/20 text-teal-400">
                <Presentation size={20} />
            </div>
            <div>
                <h2 className="text-xl font-bold">{courseTitle}</h2>
                <p className="text-xs text-white/40">AI Generated Slides</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setIsMaximized(!isMaximized)} className="hover:bg-white/10 text-white/60">
                {isMaximized ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose} className="hover:bg-white/10 text-white/60">
                <X size={20} />
            </Button>
          </div>
        </div>
        )}

        {isMaximized && (
             <div className="absolute top-4 right-4 z-50 flex gap-2">
                <Button variant="ghost" size="icon" onClick={() => setIsMaximized(false)} className="bg-black/50 hover:bg-black/70 text-white rounded-full">
                    <Minimize2 size={20} />
                </Button>
                <Button variant="ghost" size="icon" onClick={onClose} className="bg-black/50 hover:bg-black/70 text-white rounded-full">
                    <X size={20} />
                </Button>
             </div>
        )}

        {/* Content */}
        <div className={`flex-1 flex flex-col items-center justify-center bg-gradient-to-br from-[#1e1b4b] to-[#0f0e26] relative ${isMaximized ? 'p-0' : 'p-8'}`}>
          {isLoading ? (
            <div className="flex flex-col items-center gap-4">
              <LoaderCircle size={48} className="text-teal-400 animate-spin" />
              <p className="text-white/60 animate-pulse">Analyzing course content and generating slides...</p>
            </div>
          ) : slides.length > 0 ? (
            <div className={`w-full aspect-[16/9] flex flex-col overflow-hidden relative group ${isMaximized ? 'h-full max-w-none rounded-none' : 'max-w-5xl rounded-xl shadow-2xl bg-[#1e1b4b]'}`}>
                <div className="reveal flex-1 h-full w-full" ref={deckDiv} key={isMaximized ? 'fullscreen' : 'windowed'}>
                    <div className="slides">
                        {slides.map((slide, idx) => (
                            <section key={idx} data-transition="slide" data-auto-animate={slide.layout === 'code' ? true : undefined}>
                                {renderSlideContent(slide)}
                                <aside className="notes">{slide.speakerNotes}</aside>
                            </section>
                        ))}
                    </div>
                </div>

                {/* Footer/Progress */}
                <div className="h-2 bg-white/10 flex relative z-10">
                     <div 
                        className="h-full bg-teal-500 transition-all duration-300" 
                        style={{ width: `${((currentSlideIndex + 1) / slides.length) * 100}%` }}
                     />
                </div>
                <div className="absolute bottom-4 right-4 text-xs text-gray-400 font-mono z-10 pointer-events-none">
                    {currentSlideIndex + 1} / {slides.length}
                </div>
            </div>
          ) : (
            <div className="text-center space-y-4">
                <p className="text-white/40">No slides generated.</p>
                <Button onClick={generateSlides}>Try Again</Button>
            </div>
          )}
        </div>

        {/* Controls & Notes */}
        {!isMaximized && (
        <div className="h-48 border-t border-white/10 bg-[#0f0e26] flex shrink-0">
            {/* Speaker Notes */}
            <div className="flex-1 p-6 border-r border-white/10 overflow-y-auto">
                <h4 className="text-xs font-bold text-white/40 uppercase mb-2 flex items-center gap-2">
                    <FileText size={12} /> Speaker Notes
                </h4>
                <p className="text-sm text-white/80 leading-relaxed font-serif">
                    {slides[currentSlideIndex]?.speakerNotes || "No notes for this slide."}
                </p>
            </div>

            {/* Navigation */}
            <div className="w-64 p-6 flex flex-col justify-center gap-4 bg-[#1e1b4b]">
                <div className="flex items-center justify-between gap-2">
                    <Button 
                        variant="outline" 
                        onClick={prevSlide} 
                        disabled={currentSlideIndex === 0 || isLoading}
                        className="flex-1 border-white/10 hover:bg-white/5"
                    >
                        <ChevronLeft size={20} />
                    </Button>
                    <span className="text-sm font-bold w-12 text-center">
                        {currentSlideIndex + 1}/{slides.length}
                    </span>
                    <Button 
                        variant="outline" 
                        onClick={nextSlide} 
                        disabled={currentSlideIndex === slides.length - 1 || isLoading}
                        className="flex-1 border-white/10 hover:bg-white/5"
                    >
                        <ChevronRight size={20} />
                    </Button>
                </div>
                <Button variant="ghost" className="w-full text-xs text-white/40 hover:text-white hover:bg-white/5">
                    <Download size={14} className="mr-2" /> Download PDF (Coming Soon)
                </Button>
            </div>
        </div>
        )}
    </div>
  );

  if (isMaximized) {
      return createPortal(
          <div 
            className="fixed inset-0 z-[2000] bg-[#1e1b4b] flex flex-col animate-in fade-in duration-200"
          >
              {content}
          </div>,
          document.body
      );
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-6xl bg-[#1e1b4b] border-white/10 text-white p-0 overflow-hidden shadow-2xl">
        <DialogTitle className="sr-only">{courseTitle}</DialogTitle>
        <DialogDescription className="sr-only">
            AI Generated Slides for {courseTitle}
        </DialogDescription>
        {content}
      </DialogContent>
    </Dialog>
  );
}