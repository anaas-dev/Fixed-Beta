import { useState, useEffect, useRef } from 'react';
import { 
  ArrowLeft, Search, ZoomIn, ZoomOut, Eye, 
  ChevronLeft, ChevronRight, Maximize, Minimize,
  X, Type, Underline, Highlighter, Pencil, Eraser, 
  Image as ImageIcon, MessageSquare, Undo, Redo,
  Plus, Clock, Music, Sun, Moon
} from 'lucide-react';
import clsx from 'clsx';
import { toast } from 'sonner';
import { asset_a50a1cec0906275fefaf97c81f28bc46b854f614 as outlineIcon } from '@/assets/images';
import { asset_9bc4548d103296a86cbcb06b1fc972dc61232dd9 as commentIcon } from '@/assets/images';
import { TextSelectionMenu } from './TextSelectionMenu';
import { useTheme } from '../../context/ThemeContext';
import { List } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface Chapter {
    id: number | string;
    title: string;
    content?: string;
}

interface CourseReaderProps {
  title: string;
  onBack: () => void;
  initialChapterId?: number;
  chapters?: Chapter[];
  onOpenChat?: (message: string) => void;
}

export function CourseReader({ title, onBack, initialChapterId, chapters = [], onOpenChat }: CourseReaderProps) {
  const [zoom, setZoom] = useState(100);
  const [isZoomMenuOpen, setIsZoomMenuOpen] = useState(false);
  const [isOutlineOpen, setIsOutlineOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectionMenu, setSelectionMenu] = useState<{
      position: { x: number; y: number };
      text: string;
  } | null>(null);
  
  // Area Selection State
  const [areaSelection, setAreaSelection] = useState<{
    start: { x: number; y: number } | null;
    current: { x: number; y: number } | null;
    isSelecting: boolean;
  }>({ start: null, current: null, isSelecting: false });
  
  const [completedSelectionBox, setCompletedSelectionBox] = useState<{
      x: number; y: number; width: number; height: number;
  } | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState<string>(initialChapterId ? String(initialChapterId) : '1');
  const { isDarkTheme, toggleTheme } = useTheme();

  const themeClasses = {
    bg: isDarkTheme ? "bg-[#020205]" : "bg-[#1e1b4b]",
    text: "text-white",
    textSecondary: "text-white/60",
    textMuted: "text-white/40",
    textStrong: "text-white/90",
    border: isDarkTheme ? "border-white/5" : "border-white/10",
    borderLight: "border-white/5",
    sidebarBg: isDarkTheme ? "bg-[#050508]" : "bg-[#13112b]",
    contentBg: isDarkTheme ? "bg-[#000000]" : "bg-[#0f0e24]",
    cardBg: isDarkTheme ? "bg-[#0a0a0a]" : "bg-[#1e1b4b]",
    hoverBg: "hover:bg-white/10",
    activeBg: "bg-white/10",
    iconColor: "text-white/60",
    iconHover: "hover:text-white",
    divider: "bg-white/10",
    toolbarBg: isDarkTheme ? "bg-[#050508]/50" : "bg-[#13112b]/50",
    inputBg: isDarkTheme ? "bg-[#0a0a0a]" : "bg-[#0f0e24]",
    cardBorder: "border-white/5",
    shadow: "shadow-2xl",
    glass: isDarkTheme ? "backdrop-blur-xl bg-black/90" : "backdrop-blur-xl bg-[#1e1b4b]/90",
  };

  // Comment System State
  const [comments, setComments] = useState<{ id: string; y: number; text: string; quote: string }[]>([]);
  const [isCommenting, setIsCommenting] = useState(false);
  const [tempComment, setTempComment] = useState<{ y: number; quote: string } | null>(null);
  const [newCommentText, setNewCommentText] = useState("");

  const contentRef = useRef<HTMLDivElement>(null);
  const mainContainerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const zoomMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (zoomMenuRef.current && !zoomMenuRef.current.contains(event.target as Node)) {
            setIsZoomMenuOpen(false);
        }
    };
    if (isZoomMenuOpen) {
        document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
        document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isZoomMenuOpen]);

  const handleHighlight = (color: string) => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) return;

      const range = selection.getRangeAt(0);
      const span = document.createElement('span');
      
      const colorMap: Record<string, string> = {
          red: 'bg-red-500',
          orange: 'bg-orange-500',
          yellow: 'bg-yellow-400',
          green: 'bg-green-500',
          blue: 'bg-blue-500',
          purple: 'bg-purple-500',
          pink: 'bg-pink-500',
      };

      // Using mix-blend-multiply or similar can be nice, but simple background is safer.
      // We use clone to ensure multiline highlights look good.
      span.className = `${colorMap[color] || 'bg-yellow-400'} text-white rounded-[2px] px-1 box-decoration-clone pb-0.5`;

      try {
          range.surroundContents(span);
          selection.removeAllRanges();
          setSelectionMenu(null);
      } catch (e) {
          toast.error("Please select text within a single paragraph to highlight.");
      }
  };

  const handleCommentTrigger = () => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) return;

      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      const card = cardRef.current;

      if (card) {
          const cardRect = card.getBoundingClientRect();
          // Calculate Y relative to the card top
          // We need to account for the zoom level since the card's internal coordinate system is scaled
          const scale = zoom / 100;
          const relativeY = (rect.top - cardRect.top) / scale;
          
          setTempComment({
              y: relativeY,
              quote: selection.toString()
          });
          setIsCommenting(true);
      }
  };

  const saveComment = () => {
      if (tempComment && newCommentText.trim()) {
          setComments([...comments, {
              id: Date.now().toString(),
              y: tempComment.y,
              text: newCommentText,
              quote: tempComment.quote
          }]);
          setNewCommentText("");
          setIsCommenting(false);
          setTempComment(null);
          // Clear selection
          window.getSelection()?.removeAllRanges();
      }
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  useEffect(() => {
    // Handle ESC key for fullscreen
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && isFullscreen) {
            setIsFullscreen(false);
        }
    };

    document.addEventListener('keydown', handleKeyDown);
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

  const scrollToChapter = (id: number | string) => {
    setActiveSection(String(id));
    const element = document.getElementById(`chapter-${id}`);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Scroll to chapter on mount if ID provided
  useEffect(() => {
    if (initialChapterId) {
        // Small timeout to ensure rendering
        setTimeout(() => {
            scrollToChapter(initialChapterId);
        }, 100);
    }
  }, [initialChapterId]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
        const visibleEntry = entries.find(entry => entry.isIntersecting);
        if (visibleEntry) {
            setActiveSection(visibleEntry.target.id.replace('chapter-', ''));
        }
    }, {
        root: contentRef.current,
        rootMargin: '-10% 0px -80% 0px',
        threshold: 0
    });

    const ids = chapters.map(c => `chapter-${c.id}`);
    
    // Give a small delay to ensure DOM is ready
    setTimeout(() => {
        ids.forEach(id => {
            const el = document.getElementById(id);
            if (el) observer.observe(el);
        });
    }, 100);

    return () => observer.disconnect();
  }, [chapters]);

  // If no chapters, we might want to default to something, or just wait.
  // The scroll handler above handles updating active section.

  useEffect(() => {
    const handleSelection = () => {
        // If focusing on an input in the selection menu, ignore selection changes
        // This prevents the menu from closing when typing in the comment box
        if (document.activeElement && document.activeElement.closest('.text-selection-menu')) {
            return;
        }

        const selection = window.getSelection();
        
        if (!selection || selection.isCollapsed || !selection.toString().trim()) {
            setSelectionMenu(null);
            return;
        }

        // Ensure selection is within our content area
        const range = selection.getRangeAt(0);
        const container = contentRef.current;
        
        if (container && !container.contains(range.commonAncestorContainer)) {
            setSelectionMenu(null);
            return;
        }

        const rect = range.getBoundingClientRect();
        
        // Calculate position relative to viewport
        // We want the menu to appear above the selection
        setSelectionMenu({
            position: {
                x: rect.left + rect.width / 2,
                y: rect.top
            },
            text: selection.toString()
        });
    };

    const handleMouseDown = (e: MouseEvent) => {
        // Ignore clicks inside the selection menu
        if ((e.target as HTMLElement).closest('.text-selection-menu')) {
            return;
        }

        // Clear menu when starting a new selection
        if (selectionMenu) {
            setSelectionMenu(null);
        }

        // Handle clearing of area selection when clicking outside
        if (completedSelectionBox && contentRef.current) {
            const rect = contentRef.current.getBoundingClientRect();
            const clickX = e.clientX - rect.left + contentRef.current.scrollLeft;
            const clickY = e.clientY - rect.top + contentRef.current.scrollTop;
            
            const insideBox = 
                clickX >= completedSelectionBox.x && 
                clickX <= completedSelectionBox.x + completedSelectionBox.width &&
                clickY >= completedSelectionBox.y && 
                clickY <= completedSelectionBox.y + completedSelectionBox.height;

            // Check if the click is on the "Clear Selection" button (which is physically outside but logically part of it)
            // But since the button has its own handler, we can just let it handle it.
            // Or better, checking if we clicked outside:
            if (!insideBox) {
                 setCompletedSelectionBox(null);
            }
        }
        
        // Handle Area Selection Start
        // We only start if clicking on the container or non-text elements
        const target = e.target as HTMLElement;
        const isTextElement = ['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'SPAN', 'STRONG', 'EM'].includes(target.tagName);
        
        if (!isTextElement && contentRef.current && contentRef.current.contains(target)) {
            // Calculate coordinates relative to the content container
            const rect = contentRef.current.getBoundingClientRect();
            const x = e.clientX - rect.left + contentRef.current.scrollLeft;
            const y = e.clientY - rect.top + contentRef.current.scrollTop;
            
            // Check if we are clicking inside an existing box.
            // If so, do NOT start a new selection (unless we want to support drawing over it, but usually clicking inside selects/activates it).
            // For now, if we click inside, we keep it and DON'T start a new selection.
            // If we click outside, we cleared it above, and now we start a new one.
            if (completedSelectionBox) {
                 const insideBox = 
                    x >= completedSelectionBox.x && 
                    x <= completedSelectionBox.x + completedSelectionBox.width &&
                    y >= completedSelectionBox.y && 
                    y <= completedSelectionBox.y + completedSelectionBox.height;
                 
                 if (insideBox) {
                     return;
                 }
            }

            setAreaSelection({
                start: { x, y },
                current: { x, y },
                isSelecting: true
            });
            
            // We already cleared previous box above if outside.
        }
    };
    
    const handleMouseMove = (e: MouseEvent) => {
        if (areaSelection.isSelecting && areaSelection.start && contentRef.current) {
            const rect = contentRef.current.getBoundingClientRect();
            const x = e.clientX - rect.left + contentRef.current.scrollLeft;
            const y = e.clientY - rect.top + contentRef.current.scrollTop;
            
            setAreaSelection(prev => ({
                ...prev,
                current: { x, y }
            }));
        }
    };
    
    const handleMouseUp = (e: MouseEvent) => {
        if (areaSelection.isSelecting && areaSelection.start && areaSelection.current) {
            const width = Math.abs(areaSelection.current.x - areaSelection.start.x);
            const height = Math.abs(areaSelection.current.y - areaSelection.start.y);
            
            if (width > 5 && height > 5) { // Minimum size threshold
                const x = Math.min(areaSelection.start.x, areaSelection.current.x);
                const y = Math.min(areaSelection.start.y, areaSelection.current.y);
                
                setCompletedSelectionBox({ x, y, width, height });
            }
            
            setAreaSelection({ start: null, current: null, isSelecting: false });
        }
    };

    document.addEventListener('selectionchange', handleSelection);
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    
    // Also listen to scroll on the content container to update/hide menu
    const container = contentRef.current;
    const handleScroll = () => {
        if (selectionMenu) {
            setSelectionMenu(null);
        }
        
        if (container) {
            const { scrollTop, scrollHeight, clientHeight } = container;
            const progress = scrollHeight - clientHeight > 0 
                ? (scrollTop / (scrollHeight - clientHeight)) * 100 
                : 0;
            setScrollProgress(progress);
        }
    };

    if (container) {
        container.addEventListener('scroll', handleScroll);
    }

    return () => {
        document.removeEventListener('selectionchange', handleSelection);
        document.removeEventListener('mousedown', handleMouseDown);
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        if (container) {
            container.removeEventListener('scroll', handleScroll);
        }
    };
  }, [selectionMenu, areaSelection]);

  const content = (
    <div 
        className={clsx(
            "flex flex-col h-screen overflow-hidden transition-colors duration-300",
            themeClasses.bg,
            themeClasses.text,
            isFullscreen && "fixed inset-0 z-[200] w-screen h-screen"
        )}
    >
      {/* Top Bar - Only visible when NOT in fullscreen */}
      {!isFullscreen && (
      <div className={clsx("flex flex-col border-b transition-colors duration-300", themeClasses.borderLight, themeClasses.bg)}>
        {/* Title Row */}
        <div className="flex items-center gap-4 p-4">
          <button 
            onClick={onBack}
            className={clsx("p-2 rounded-full transition-colors", themeClasses.hoverBg)}
          >
            <ChevronLeft size={24} />
          </button>
          <h1 className="text-2xl font-bold">{title}</h1>
          
          <div className="ml-auto flex items-center gap-4">
            <button 
                onClick={toggleFullscreen}
                className={clsx("p-2 rounded-full transition-colors", themeClasses.hoverBg, themeClasses.iconColor, themeClasses.iconHover)}
                title="Full Screen"
            >
                <Maximize size={20} />
            </button>

            <div className={clsx("w-px h-6 mx-2", themeClasses.divider)}></div>

            <button 
                onClick={toggleTheme}
                className={clsx("w-10 h-10 rounded-full flex items-center justify-center transition-colors", themeClasses.iconColor, themeClasses.hoverBg, themeClasses.iconHover)}
                title={isDarkTheme ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
                {isDarkTheme ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            <button className={clsx("w-10 h-10 rounded-full flex items-center justify-center transition-colors", themeClasses.iconColor, themeClasses.hoverBg, themeClasses.iconHover)}>
                <Plus size={20} />
            </button>
            <button className={clsx("w-10 h-10 rounded-full flex items-center justify-center transition-colors", themeClasses.iconColor, themeClasses.hoverBg, themeClasses.iconHover)}>
                <Clock size={20} />
            </button>
            <button className={clsx("w-10 h-10 rounded-full flex items-center justify-center transition-colors", themeClasses.iconColor, themeClasses.hoverBg, themeClasses.iconHover)}>
                <Music size={20} />
            </button>
            
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-indigo-500 flex items-center justify-center text-white font-bold ml-2 shadow-lg cursor-pointer hover:ring-2 ring-purple-500/20 transition-all">
                J
            </div>
          </div>
        </div>

        {/* Toolbar Row */}
        <div className={clsx("flex items-center gap-4 px-6 py-3 transition-colors duration-300", themeClasses.toolbarBg)}>
          <button 
             onClick={() => setIsOutlineOpen(!isOutlineOpen)}
             className="group relative transition-transform active:scale-95"
             title="Toggle Chapter Outline"
          >
             <div className={clsx(
                 "absolute inset-0 bg-purple-600/50 rounded-xl blur-md transition-opacity duration-300",
                 isOutlineOpen ? "opacity-50" : "opacity-0 group-hover:opacity-30"
             )} />
             <img 
                src={outlineIcon} 
                alt="Sidebar" 
                className={clsx(
                    "w-10 h-10 relative z-10 transition-all duration-300",
                    isOutlineOpen ? "opacity-100 scale-100" : "opacity-70 grayscale scale-95 hover:grayscale-0 hover:scale-100"
                )} 
             />
          </button>
          <button className={clsx("p-2 rounded-lg transition-colors", themeClasses.hoverBg, themeClasses.iconColor, themeClasses.iconHover)}>
            <Search size={20} />
          </button>
          
          <div className={clsx("h-6 w-px mx-2", themeClasses.divider)}></div>
          
          <div className="flex items-center gap-2">
            <button onClick={() => setZoom(Math.max(50, zoom - 10))} className={clsx("p-1.5 rounded transition-colors", themeClasses.hoverBg, themeClasses.iconColor, themeClasses.iconHover)}>
                <ZoomOut size={18} />
            </button>
            
            <div className="relative" ref={zoomMenuRef}>
                <button 
                    onClick={() => setIsZoomMenuOpen(!isZoomMenuOpen)}
                    className={clsx("text-sm font-medium w-14 text-center hover:text-purple-400 transition-colors py-1 rounded-md hover:bg-white/5", themeClasses.text)}
                >
                    {zoom}%
                </button>
                
                {isZoomMenuOpen && (
                    <div className={clsx(
                        "absolute top-full left-1/2 -translate-x-1/2 mt-2 w-32 py-1 rounded-xl shadow-2xl border overflow-hidden z-50 flex flex-col animate-in fade-in zoom-in-95 duration-200",
                        themeClasses.cardBg,
                        themeClasses.border
                    )}>
                        {[50, 75, 100, 125, 150, 200].map(level => (
                            <button
                                key={level}
                                onClick={() => {
                                    setZoom(level);
                                    setIsZoomMenuOpen(false);
                                }}
                                className={clsx(
                                    "px-4 py-2 text-sm text-left hover:bg-white/10 transition-colors flex items-center justify-between",
                                    themeClasses.text,
                                    zoom === level && "bg-white/5 text-purple-400 font-medium"
                                )}
                            >
                                {level}%
                                {zoom === level && <span className="text-xs">✓</span>}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <button onClick={() => setZoom(Math.min(200, zoom + 10))} className={clsx("p-1.5 rounded transition-colors", themeClasses.hoverBg, themeClasses.iconColor, themeClasses.iconHover)}>
                <ZoomIn size={18} />
            </button>
          </div>

          <div className="flex-1 mx-8 flex items-center gap-4">
             <div className={clsx("flex-1 h-2 rounded-full overflow-hidden", themeClasses.activeBg)}>
                <div 
                    className="h-full bg-[#d946ef] rounded-full transition-all duration-100 ease-out"
                    style={{ width: `${scrollProgress}%` }}
                ></div>
             </div>
          </div>

          <button className={clsx("p-2 rounded-lg transition-colors", themeClasses.hoverBg, themeClasses.iconColor, themeClasses.iconHover)}>
            <Eye size={20} />
          </button>
        </div>
      </div>
      )}

      {/* Fullscreen Floating Bar - Only visible in fullscreen */}
      {isFullscreen && (
          <div className="fixed top-0 left-0 w-full z-[210] flex justify-center pointer-events-none">
              {/* Trigger Zone & Container - Expands on hover to allow interaction with the bar */}
              <div className="pointer-events-auto w-full h-6 hover:h-32 transition-[height] duration-0 delay-500 hover:delay-0 group flex justify-center items-start pt-6">
                  <div className={clsx("rounded-full pl-2 pr-2 py-2 flex items-center gap-2 transform -translate-y-24 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 ease-out pointer-events-auto", themeClasses.glass, themeClasses.border, themeClasses.shadow)}>
                  {/* Sidebar Toggle */}
                  <button 
                     onClick={() => setIsOutlineOpen(!isOutlineOpen)}
                     className="group/btn relative transition-transform active:scale-95 mx-1"
                     title="Toggle Chapter Outline"
                  >
                     <img 
                        src={outlineIcon} 
                        alt="Sidebar" 
                        className={clsx(
                            "w-9 h-9 transition-all duration-300",
                            isOutlineOpen ? "opacity-100 scale-100" : "opacity-70 grayscale scale-95 hover:grayscale-0 hover:scale-100"
                        )} 
                     />
                  </button>
                  
                  {/* Search */}
                  <button className={clsx("p-2 rounded-lg transition-colors", themeClasses.hoverBg, themeClasses.iconColor, themeClasses.iconHover)}>
                    <Search size={20} />
                  </button>
                  
                  {/* Divider */}
                  <div className={clsx("w-px h-6 mx-1", themeClasses.divider)} />
                  
                  {/* Zoom Controls */}
                  <div className="flex items-center gap-2">
                    <button onClick={() => setZoom(Math.max(50, zoom - 10))} className={clsx("p-1.5 rounded transition-colors", themeClasses.hoverBg, themeClasses.iconColor, themeClasses.iconHover)}>
                        <ZoomOut size={18} />
                    </button>
                    
                    <div className="relative" ref={zoomMenuRef}>
                        <button 
                            onClick={() => setIsZoomMenuOpen(!isZoomMenuOpen)}
                            className={clsx("text-sm font-medium w-14 text-center hover:text-purple-400 transition-colors py-1 rounded-md hover:bg-white/5", themeClasses.text)}
                        >
                            {zoom}%
                        </button>
                        
                        {isZoomMenuOpen && (
                            <div className={clsx(
                                "absolute top-full left-1/2 -translate-x-1/2 mt-2 w-32 py-1 rounded-xl shadow-2xl border overflow-hidden z-50 flex flex-col animate-in fade-in zoom-in-95 duration-200",
                                themeClasses.cardBg,
                                themeClasses.border
                            )}>
                                {[50, 75, 100, 125, 150, 200].map(level => (
                                    <button
                                        key={level}
                                        onClick={() => {
                                            setZoom(level);
                                            setIsZoomMenuOpen(false);
                                        }}
                                        className={clsx(
                                            "px-4 py-2 text-sm text-left hover:bg-white/10 transition-colors flex items-center justify-between",
                                            themeClasses.text,
                                            zoom === level && "bg-white/5 text-purple-400 font-medium"
                                        )}
                                    >
                                        {level}%
                                        {zoom === level && <span className="text-xs">✓</span>}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <button onClick={() => setZoom(Math.min(200, zoom + 10))} className={clsx("p-1.5 rounded transition-colors", themeClasses.hoverBg, themeClasses.iconColor, themeClasses.iconHover)}>
                        <ZoomIn size={18} />
                    </button>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className={clsx("w-48 h-1.5 rounded-full mx-2 overflow-hidden", themeClasses.activeBg)}>
                     <div 
                         className="h-full bg-[#d946ef] rounded-full transition-all duration-100 ease-out"
                         style={{ width: `${scrollProgress}%` }}
                     />
                  </div>
                  
                  {/* Eye */}
                  <button className={clsx("p-2 rounded-lg transition-colors", themeClasses.hoverBg, themeClasses.iconColor, themeClasses.iconHover)}>
                    <Eye size={20} />
                  </button>
                  
                  {/* Divider */}
                  <div className={clsx("w-px h-6 mx-1", themeClasses.divider)} />
                  
                  {/* Close Button */}
                  <button 
                    onClick={toggleFullscreen} 
                    className={clsx("p-2 rounded-lg transition-colors ml-1", themeClasses.hoverBg, themeClasses.text)}
                    title="Exit Full Screen"
                  >
                     <X size={20} />
                  </button>
              </div>
              </div>
          </div>
      )}

      {/* Main Content Area */}
      <div 
        ref={mainContainerRef} 
        className={clsx("flex-1 flex overflow-hidden relative transition-all duration-300", themeClasses.contentBg)}
      >
        
        {/* Left Sidebar - Outline */}
        <div 
          className={clsx(
            "border-r flex flex-col shrink-0 transition-all duration-300 ease-in-out overflow-hidden",
            themeClasses.sidebarBg,
            themeClasses.borderLight,
            isOutlineOpen ? "w-80 opacity-100" : "w-0 opacity-0 border-none"
          )}
        >
          <div className="w-80 flex flex-col h-full">
            <div className="overflow-y-auto flex-1 pt-4">
                  <div className="px-4 space-y-4">
                    {chapters.length > 0 ? (
                        chapters.map((chapter) => (
                            <div 
                                key={chapter.id}
                                onClick={() => scrollToChapter(chapter.id)} 
                                className={clsx(
                                    "text-sm cursor-pointer transition-colors px-3 py-2 rounded-lg border border-transparent", 
                                    activeSection === String(chapter.id) 
                                        ? "text-purple-400 font-bold bg-purple-500/10 border-purple-500/20" 
                                        : clsx("font-medium hover:text-purple-400 hover:bg-white/5", themeClasses.textSecondary)
                                )}
                            >
                                {chapter.title}
                            </div>
                        ))
                    ) : (
                        <div className={clsx("text-sm italic p-4", themeClasses.textMuted)}>No chapters available</div>
                    )}
                  </div>
            </div>
          </div>
        </div>

        {/* Center Content */}
        <div ref={contentRef} className={clsx("flex-1 overflow-y-auto p-12 relative cursor-crosshair [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]", themeClasses.contentBg)}>
           {/* Area Selection Box - Live */}
           {areaSelection.isSelecting && areaSelection.start && areaSelection.current && (
               <div 
                  className="absolute border-2 border-purple-500 border-dashed bg-purple-500/10 pointer-events-none z-10"
                  style={{
                      left: Math.min(areaSelection.start.x, areaSelection.current.x),
                      top: Math.min(areaSelection.start.y, areaSelection.current.y),
                      width: Math.abs(areaSelection.current.x - areaSelection.start.x),
                      height: Math.abs(areaSelection.current.y - areaSelection.start.y),
                  }}
               />
           )}
           
           {/* Completed Selection Box */}
           {completedSelectionBox && (
               <div 
                  className="absolute border-2 border-purple-500 border-dashed bg-purple-500/10 pointer-events-none z-10 animate-in fade-in zoom-in-95 duration-200"
                  style={{
                      left: completedSelectionBox.x,
                      top: completedSelectionBox.y,
                      width: completedSelectionBox.width,
                      height: completedSelectionBox.height,
                  }}
               >
                   {/* Optional: Add actions for the box here if needed later */}
                   <div className={clsx("absolute -top-8 right-0 border rounded-md px-2 py-1 text-xs shadow-lg pointer-events-auto cursor-pointer transition-colors", themeClasses.cardBg, themeClasses.border, themeClasses.text, themeClasses.hoverBg)} onClick={() => setCompletedSelectionBox(null)}>
                       Clear Selection
                   </div>
               </div>
           )}

           <div 
             ref={cardRef} 
             className={clsx(
                 "mx-auto rounded-[32px] p-12 min-h-full transition-colors duration-300 cursor-crosshair relative group/card origin-top",
                 themeClasses.cardBg,
                 themeClasses.cardBorder,
                 themeClasses.shadow,
                 isFullscreen ? "max-w-none w-full" : "max-w-4xl"
             )}
             style={{ zoom: zoom / 100 }}
           >
                 {/* Render Comments */}
                 {comments.map((comment) => (
                    <div 
                        key={comment.id}
                        className="absolute right-0 translate-x-14 z-20 group/comment"
                        style={{ top: comment.y }}
                    >
                        <button 
                            className={clsx("p-2 border rounded-xl shadow-lg hover:scale-110 transition-transform group-hover/comment:border-purple-500", themeClasses.cardBg, themeClasses.border, themeClasses.hoverBg)}
                            onClick={() => toast.info(comment.text)}
                        >
                            <img src={commentIcon} alt="Comment" className="w-5 h-5 opacity-70 group-hover/comment:opacity-100" />
                        </button>
                        
                        {/* Tooltip for comment */}
                        <div className={clsx("absolute right-full mr-3 top-1/2 -translate-y-1/2 w-64 p-3 rounded-xl opacity-0 invisible group-hover/comment:opacity-100 group-hover/comment:visible transition-all duration-200 shadow-xl pointer-events-none z-30 translate-x-2 group-hover/comment:translate-x-0", themeClasses.glass, themeClasses.border)}>
                            <p className={clsx("text-xs mb-1 border-b pb-1 line-clamp-2 italic", themeClasses.textMuted, themeClasses.borderLight)}>"{comment.quote}"</p>
                            <p className={clsx("text-sm", themeClasses.textStrong)}>{comment.text}</p>
                        </div>
                    </div>
                 ))}
                <h1 className={clsx("text-4xl font-bold mb-12 cursor-text", themeClasses.text)}>{title}</h1>

                <div className="space-y-16 [&_p]:cursor-text [&_h2]:cursor-text [&_h3]:cursor-text [&_div]:cursor-text">
                    {chapters.length > 0 ? (
                        chapters.map((chapter) => (
                            <section id={`chapter-${chapter.id}`} key={chapter.id} className="scroll-mt-32">
                                <h2 className="text-2xl font-bold text-[#d946ef] mb-6">{chapter.title}</h2>
                                <div className={clsx(
                                    "leading-relaxed prose prose-invert max-w-none",
                                    "prose-p:text-white/80 prose-p:text-lg prose-p:leading-[3rem] prose-p:mb-10", 
                                    "prose-headings:text-white prose-headings:font-bold",
                                    "prose-h1:text-4xl prose-h1:mt-20 prose-h1:mb-10",
                                    "prose-h2:text-3xl prose-h2:mt-20 prose-h2:mb-8",
                                    "prose-h3:text-2xl prose-h3:mt-16 prose-h3:mb-6",
                                    "prose-h4:text-xl prose-h4:mt-12 prose-h4:mb-6",
                                    "prose-strong:text-white prose-strong:font-bold",
                                    "prose-a:text-purple-400 prose-a:no-underline hover:prose-a:underline",
                                    "prose-ul:list-disc prose-ul:pl-6 prose-li:text-white/80 prose-li:leading-[2.5rem] prose-li:my-4",
                                    themeClasses.textSecondary
                                )}>
                                    <ReactMarkdown>{chapter.content || "*No content available for this section.*"}</ReactMarkdown>
                                </div>
                            </section>
                        ))
                    ) : (
                        <div className="text-center py-12">
                            <p className={themeClasses.textSecondary}>This course has no content yet. Add documents to generate content.</p>
                        </div>
                    )}
                </div>
           </div>
        </div>
      </div>
      
      <TextSelectionMenu 
        position={selectionMenu?.position || null}
        selectedText={selectionMenu?.text || ''}
        onClose={() => setSelectionMenu(null)}
        onComment={handleCommentTrigger}
        onHighlight={handleHighlight}
        onAiQuery={onOpenChat}
      />

      {/* Comment Input Modal */}
      {isCommenting && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
              <div className={clsx("border rounded-2xl p-6 w-full max-w-md shadow-2xl scale-100 animate-in zoom-in-95 duration-200", themeClasses.cardBg, themeClasses.border)}>
                  <h3 className={clsx("text-lg font-bold mb-4 flex items-center gap-2", themeClasses.text)}>
                      <img src={commentIcon} className="w-5 h-5 opacity-70" alt="Comment" />
                      Add Comment
                  </h3>
                  
                  <div className={clsx("mb-4 p-3 rounded-xl border", themeClasses.activeBg, themeClasses.borderLight)}>
                      <p className={clsx("text-sm italic border-l-2 border-purple-500 pl-3 line-clamp-3", themeClasses.textSecondary)}>
                          "{tempComment?.quote}"
                      </p>
                  </div>
                  
                  <textarea
                      autoFocus
                      value={newCommentText}
                      onChange={(e) => setNewCommentText(e.target.value)}
                      placeholder="Type your comment..."
                      className={clsx(
                        "w-full border rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-purple-500/50 min-h-[120px] resize-none mb-4",
                        themeClasses.inputBg, themeClasses.border, themeClasses.text, "placeholder:text-white/30"
                      )}
                  />
                  
                  <div className="flex justify-end gap-3">
                      <button 
                          onClick={() => {
                              setIsCommenting(false);
                              setTempComment(null);
                              setNewCommentText("");
                          }}
                          className={clsx("px-4 py-2 rounded-lg transition-colors", themeClasses.textSecondary, themeClasses.hoverBg)}
                      >
                          Cancel
                      </button>
                      <button 
                          onClick={saveComment}
                          disabled={!newCommentText.trim()}
                          className="px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-500/20"
                      >
                          Save Comment
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );

  return content;
}