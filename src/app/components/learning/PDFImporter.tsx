import React, { useState, useEffect, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { Loader2, Upload, CheckCircle, Sparkles } from 'lucide-react';
import { cn } from '../../utils/cn';
import { smartExtractImages } from '../../utils/learning-assets';

// Set worker source
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

interface PDFImporterProps {
  file: File;
  onImport: (images: Blob[]) => void;
  onSmartImport?: (images: { url: string, name: string }[]) => void;
  onCancel: () => void;
}

export const PDFImporter: React.FC<PDFImporterProps> = ({ file, onImport, onSmartImport, onCancel }) => {
  const [pages, setPages] = useState<{ index: number, image: string, selected: boolean }[]>([]);
  const [loading, setLoading] = useState(true);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCount, setSelectedCount] = useState(0);

  useEffect(() => {
    const loadPdf = async () => {
      try {
        setLoading(true);
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
        const pageCount = pdf.numPages;
        
        const loadedPages = [];
        for (let i = 1; i <= Math.min(pageCount, 1000); i++) { // Limit to 1000 pages for performance
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 2.0 }); // High quality for extraction
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          canvas.height = viewport.height;
          canvas.width = viewport.width;

          if (context) {
              // Set white background to avoid transparent PDF issues
              context.fillStyle = 'white';
              context.fillRect(0, 0, canvas.width, canvas.height);

              await page.render({ canvasContext: context, viewport: viewport }).promise;
              const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
              loadedPages.push({ index: i, image: dataUrl, selected: false });
          }
        }
        setPages(loadedPages);
      } catch (err) {
        console.error(err);
        setError("Failed to load PDF. It might be password protected or corrupted.");
      } finally {
        setLoading(false);
      }
    };

    if (file) loadPdf();
  }, [file]);

  const togglePage = (index: number) => {
    setPages(prev => prev.map(p => {
        if (p.index === index) {
            return { ...p, selected: !p.selected };
        }
        return p;
    }));
  };

  useEffect(() => {
      setSelectedCount(pages.filter(p => p.selected).length);
  }, [pages]);

  const handleImport = async () => {
      const selected = pages.filter(p => p.selected);
      const blobs: Blob[] = [];
      
      for (const p of selected) {
          const res = await fetch(p.image);
          const blob = await res.blob();
          blobs.push(blob);
      }
      onImport(blobs);
  };

  const handleSmartImport = async () => {
      if (!onSmartImport) return;
      setExtracting(true);
      setError(null);
      
      try {
          const selected = pages.filter(p => p.selected);
          const allExtracted: { url: string, name: string }[] = [];
          
          for (const p of selected) {
              const res = await fetch(p.image);
              const blob = await res.blob();
              const pageFile = new File([blob], `page_${p.index}.jpg`, { type: 'image/jpeg' });
              
              const extracted = await smartExtractImages(pageFile);
              allExtracted.push(...extracted);
          }
          
          if (allExtracted.length === 0) {
              setError("No diagrams or images were detected in the selected pages. Use 'Import Pages' to import the full page instead.");
          } else {
              onSmartImport(allExtracted);
          }
      } catch (err: any) {
          console.error(err);
          setError(err.message || "Smart extraction failed. Please try again or use 'Import Pages'.");
      } finally {
          setExtracting(false);
      }
  };

  return (
    <div className="flex flex-col h-[80vh] bg-white dark:bg-gray-800 rounded-lg shadow-xl overflow-hidden w-full max-w-4xl mx-auto">
        <div className="p-4 border-b flex justify-between items-center bg-gray-50 dark:bg-gray-900">
            <div>
                <h3 className="font-semibold text-lg">Import from PDF</h3>
                <p className="text-xs text-gray-500">{file.name} - Select pages to extract as images</p>
            </div>
            <div className="flex gap-3">
                <button 
                    onClick={onCancel} 
                    className="h-14 px-6 rounded-xl border-2 border-gray-200 bg-white text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                >
                    Cancel
                </button>
                {onSmartImport && (
                    <button 
                        onClick={handleSmartImport} 
                        disabled={selectedCount === 0 || extracting || loading}
                        title="Extracts pictures and figures only"
                        className="h-14 px-6 bg-purple-500 text-white rounded-xl hover:bg-purple-600 disabled:opacity-50 flex flex-col items-center justify-center gap-1 shadow-lg shadow-purple-200 font-medium min-w-[120px] transition-all"
                    >
                        {extracting ? <Loader2 size={20} className="animate-spin" /> : <Sparkles size={20} />} 
                        <span className="text-sm leading-none">{extracting ? "Extracting..." : "Smart Extract"}</span>
                    </button>
                )}
                <button 
                    onClick={handleImport} 
                    disabled={selectedCount === 0 || extracting || loading}
                    className="h-14 px-6 bg-blue-500 text-white rounded-xl hover:bg-blue-600 disabled:opacity-50 flex flex-col items-center justify-center gap-1 shadow-lg shadow-blue-200 font-medium min-w-[120px] transition-all"
                >
                    <Upload size={20} /> 
                    <span className="text-sm leading-none">Import {selectedCount} Pages</span>
                </button>
            </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 bg-gray-100 dark:bg-gray-950">
            {loading ? (
                <div className="flex items-center justify-center h-full flex-col gap-2">
                    <Loader2 className="animate-spin text-blue-500" size={32} />
                    <p className="text-gray-500">Rendering PDF pages...</p>
                </div>
            ) : error ? (
                <div className="text-center text-red-500 mt-10">{error}</div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {pages.map((page) => (
                        <div 
                            key={page.index}
                            className={cn(
                                "relative group cursor-pointer border-2 rounded overflow-hidden transition-all",
                                page.selected ? "border-blue-500 ring-2 ring-blue-200" : "border-gray-200 hover:border-gray-400"
                            )}
                            onClick={() => togglePage(page.index)}
                        >
                            <img src={page.image} alt={`Page ${page.index}`} className="w-full h-auto" />
                            <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
                                Page {page.index}
                            </div>
                            {page.selected && (
                                <div className="absolute inset-0 bg-blue-500/20 flex items-center justify-center">
                                    <CheckCircle className="text-blue-600 bg-white rounded-full" size={32} />
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    </div>
  );
};