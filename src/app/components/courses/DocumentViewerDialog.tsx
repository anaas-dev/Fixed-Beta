import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Download, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { asset_f8a529fdfa33b926c941abe70e59d3012f32d0eb as DocumentImage } from '@/assets/images';
import { asset_c32e09ca6f5d07953cdc8430ec2ec6dc4d91268a as exampleImage } from '@/assets/images';

// Set worker source
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

interface Document {
  id: string;
  title: string;
  type?: 'file' | 'url';
  url?: string;
  file?: File;
}

interface DocumentViewerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  document: Document | null;
  initialPage?: number;
}

export function DocumentViewerDialog({ isOpen, onClose, document, initialPage = 1 }: DocumentViewerDialogProps) {
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [numPages, setNumPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [pageRendering, setPageRendering] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Reset current page when document or initialPage changes
  useEffect(() => {
      if (isOpen) {
          setCurrentPage(initialPage);
          setZoomLevel(100);
      }
  }, [isOpen, initialPage]);

  // Load PDF Document
  useEffect(() => {
    if (!isOpen || !document) {
      setPdfDoc(null);
      setNumPages(0);
      return;
    }

    const isPdf = document.file?.type === 'application/pdf' || (document.title && document.title.toLowerCase().endsWith('.pdf'));
    const hasRealContent = !!document.url && document.url !== '#' && isPdf;

    if (hasRealContent) {
      setLoading(true);
      const loadPdf = async () => {
        try {
          let loadingTask;
          if (document.file) {
            const buffer = await document.file.arrayBuffer();
            loadingTask = pdfjsLib.getDocument(buffer);
          } else {
             loadingTask = pdfjsLib.getDocument(document.url!);
          }
          
          const pdf = await loadingTask.promise;
          setPdfDoc(pdf);
          setNumPages(pdf.numPages);
        } catch (error) {
          console.error("Error loading PDF:", error);
        } finally {
          setLoading(false);
        }
      };
      loadPdf();
    } else {
        setPdfDoc(null);
        setNumPages(0);
    }
  }, [isOpen, document]);

  // Render Page
  const renderPage = useCallback(async () => {
    if (!pdfDoc || !canvasRef.current) return;
    
    setPageRendering(true);
    try {
      const page = await pdfDoc.getPage(currentPage);
      const viewport = page.getViewport({ scale: zoomLevel / 100 * 1.5 }); // Higher scale for better quality
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      if (context) {
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        const renderContext = {
          canvasContext: context,
          viewport: viewport,
        };
        await page.render(renderContext).promise;
      }
    } catch (error) {
      console.error("Error rendering page:", error);
    } finally {
      setPageRendering(false);
    }
  }, [pdfDoc, currentPage, zoomLevel]);

  useEffect(() => {
    renderPage();
  }, [renderPage]);
  
  // Thumbnail Renderer Component
  const Thumbnail = ({ pageNum, isSelected, onClick }: { pageNum: number, isSelected: boolean, onClick: () => void }) => {
      const canvasRef = useRef<HTMLCanvasElement>(null);
      
      useEffect(() => {
          if (!pdfDoc || !canvasRef.current) return;
          
          let mounted = true;
          const renderThumb = async () => {
              try {
                  const page = await pdfDoc.getPage(pageNum);
                  if (!mounted) return;
                  const viewport = page.getViewport({ scale: 0.3 });
                  const canvas = canvasRef.current;
                  if (canvas) {
                      const context = canvas.getContext('2d');
                      if (context) {
                          canvas.height = viewport.height;
                          canvas.width = viewport.width;
                          await page.render({ canvasContext: context, viewport }).promise;
                      }
                  }
              } catch (e) {
                  // Ignore errors for thumbs
              }
          };
          renderThumb();
          return () => { mounted = false; };
      }, [pdfDoc, pageNum]);

      return (
          <div 
            onClick={onClick}
            className={`aspect-[3/4] bg-white w-full rounded-sm cursor-pointer transition-all relative overflow-hidden shrink-0 ${isSelected ? 'ring-2 ring-[#8b5cf6] ring-offset-2 ring-offset-[#1e1b4b] opacity-100' : 'opacity-40 hover:opacity-100'}`}
          >
              <canvas ref={canvasRef} className="w-full h-full object-contain" />
              <div className="absolute bottom-1 right-1 bg-black/50 text-white text-[10px] px-1 rounded">
                  {pageNum}
              </div>
          </div>
      );
  };

  if (!document) return null;

  const isPdf = document.file?.type === 'application/pdf' || (document.title && document.title.toLowerCase().endsWith('.pdf'));
  const isImage = document.file?.type.startsWith('image/') || (document.title && document.title.match(/\.(jpeg|jpg|gif|png|webp)$/i));
  const isVideo = (document.type === 'url' && (document.url?.includes('youtube') || document.url?.includes('vimeo') || document.url?.endsWith('.mp4'))) || 
                  document.title?.toLowerCase().endsWith('.mp4') || document.title?.toLowerCase().endsWith('.mov');

  const hasRealContent = !!document.url && document.url !== '#' && (isPdf || isImage || isVideo);

  // Determine content to display
  let contentUrl = DocumentImage;
  if (hasRealContent && document.url) {
      contentUrl = document.url;
      if (isVideo && contentUrl.includes('youtube.com/watch?v=')) {
          contentUrl = contentUrl.replace('watch?v=', 'embed/');
      } else if (isVideo && contentUrl.includes('youtu.be/')) {
          contentUrl = contentUrl.replace('youtu.be/', 'youtube.com/embed/');
      }
  } else if (document.url && document.url !== '#') {
       contentUrl = exampleImage;
  }

  // Use custom PDF renderer if we have a PDF doc loaded
  const shouldUsePdfRenderer = !!pdfDoc;

  const handlePrevPage = () => {
    setCurrentPage(prev => Math.max(1, prev - 1));
  };

  const handleNextPage = () => {
    setCurrentPage(prev => Math.min(numPages || totalPages, prev + 1));
  };

  const totalPages = shouldUsePdfRenderer ? numPages : 5; // Default 5 for mock

  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(200, prev + 25));
  };

  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(50, prev - 25));
  };

  const handleDownload = () => {
    if (!document) return;
    const link = window.document.createElement('a');
    link.href = contentUrl;
    const extension = isPdf ? 'pdf' : 'png';
    link.download = `${document.title || 'document'}.${extension}`;
    window.document.body.appendChild(link);
    link.click();
    window.document.body.removeChild(link);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent 
        className="bg-[#1e1b4b] border border-white/10 text-white max-w-6xl w-[95vw] h-[90vh] p-0 gap-0 overflow-hidden shadow-2xl flex flex-col [&>button]:text-white/60 [&>button]:hover:text-white"
      >
        <DialogDescription className="sr-only">
            Document Viewer for {document.title}
        </DialogDescription>
        {/* Header */}
        <DialogHeader className="p-6 pb-4 border-b border-white/5 flex flex-row items-start justify-between space-y-0 bg-[#1e1b4b] shrink-0">
          <div className="flex flex-col gap-1">
             <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded bg-[#2e1065] flex items-center justify-center text-white/80 font-bold border border-white/10 text-xs">
                    {isPdf ? 'PDF' : isVideo ? 'VID' : 'IMG'}
                </div>
                <DialogTitle className="text-xl font-bold text-white">{document.title}</DialogTitle>
             </div>
          </div>
          
          <div className="flex items-center gap-2 mt-1">
                <button 
                    onClick={handleZoomOut}
                    disabled={zoomLevel <= 50}
                    className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
                >
                    <ZoomOut size={20} />
                </button>
                <span className="text-sm font-medium text-white/60 min-w-[3rem] text-center">{zoomLevel}%</span>
                <button 
                    onClick={handleZoomIn}
                    disabled={zoomLevel >= 200}
                    className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
                >
                    <ZoomIn size={20} />
                </button>
                <div className="w-px h-6 bg-white/10 mx-2" />
                <button 
                    onClick={handleDownload}
                    className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors"
                >
                    <Download size={20} />
                </button>
            </div>
        </DialogHeader>

        {/* Content */}
        <div className="flex-1 bg-[#0a0a0a]/20 overflow-hidden flex relative">
            {shouldUsePdfRenderer ? (
                <>
                {/* Main PDF View */}
                <div className="flex-1 overflow-y-auto custom-scrollbar flex justify-center p-8 bg-[#1e1b4b]/50">
                    <div 
                        className="bg-white shadow-2xl transition-all duration-300 ease-in-out origin-top relative"
                        style={{ 
                            width: `${768 * (zoomLevel / 100)}px`,
                            minHeight: '100%'
                        }}
                    >
                         {loading || pageRendering && (
                            <div className="absolute inset-0 flex items-center justify-center bg-white/50 z-10">
                                <Loader2 className="animate-spin text-purple-600" size={32} />
                            </div>
                        )}
                        <canvas ref={canvasRef} className="w-full h-auto" />
                    </div>
                </div>

                {/* PDF Sidebar Preview */}
                <div className="w-32 border-l border-white/5 bg-[#1e1b4b] hidden md:flex flex-col gap-4 p-4 overflow-y-auto shrink-0">
                    {Array.from({ length: Math.min(numPages, 50) }, (_, i) => i + 1).map((page) => (
                        <Thumbnail 
                            key={page} 
                            pageNum={page} 
                            isSelected={page === currentPage} 
                            onClick={() => setCurrentPage(page)} 
                        />
                    ))}
                </div>
                </>
            ) : isVideo ? (
                <iframe 
                    src={contentUrl} 
                    className="w-full h-full border-none" 
                    title={document.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                />
            ) : (
                <>
                {/* Main Image View */}
                <div className="flex-1 overflow-y-auto custom-scrollbar flex justify-center p-8 bg-[#1e1b4b]/50">
                    <div 
                        className="bg-white shadow-2xl transition-all duration-300 ease-in-out origin-top"
                        style={{ 
                            width: `${768 * (zoomLevel / 100)}px`,
                            minHeight: '100%'
                        }}
                    >
                        <img 
                            src={contentUrl} 
                            alt={`Page ${currentPage}`} 
                            className="w-full h-auto object-contain"
                        />
                    </div>
                </div>

                {/* Sidebar Preview (Mock/Image) */}
                <div className="w-24 border-l border-white/5 bg-[#1e1b4b] hidden md:flex flex-col gap-4 p-4 overflow-y-auto shrink-0">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                        <div 
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`aspect-[3/4] bg-white w-full rounded-sm cursor-pointer transition-all relative overflow-hidden ${page === currentPage ? 'ring-2 ring-[#8b5cf6] ring-offset-2 ring-offset-[#1e1b4b] opacity-100' : 'opacity-40 hover:opacity-100'}`}
                        >
                            <img 
                                src={contentUrl} 
                                alt={`Thumbnail ${page}`}
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute bottom-1 right-1 bg-black/50 text-white text-[10px] px-1 rounded">
                                {page}
                            </div>
                        </div>
                    ))}
                </div>
                </>
            )}
        </div>
        
        {/* Footer */}
        <DialogFooter className="p-4 border-t border-white/5 bg-[#1e1b4b] shrink-0 flex items-center justify-between sm:justify-between relative">
             <div className="flex items-center gap-4 mx-auto absolute left-1/2 -translate-x-1/2">
                <button 
                    onClick={handlePrevPage}
                    disabled={currentPage === 1}
                    className="p-2 hover:bg-white/10 rounded-full text-white/60 hover:text-white transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
                >
                    <ChevronLeft size={20} />
                </button>
                <span className="text-sm font-medium text-white/80">Page {currentPage} of {totalPages}</span>
                <button 
                    onClick={handleNextPage}
                    disabled={currentPage === totalPages}
                    className="p-2 hover:bg-white/10 rounded-full text-white/60 hover:text-white transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
                >
                    <ChevronRight size={20} />
                </button>
             </div>

            <Button 
                onClick={onClose}
                className="bg-white/10 hover:bg-white/20 text-white border-none ml-auto"
            >
              Close
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}