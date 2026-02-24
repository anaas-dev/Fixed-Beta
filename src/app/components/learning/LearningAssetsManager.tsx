import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogTrigger, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { fetchLearningAssets, createLearningAsset, updateLearningAsset, uploadImageFile } from '../../utils/learning-assets';
import { LearningAsset, MaskRect } from '../../types/learning-assets';
import { Loader2, Plus, Image as ImageIcon, FileText, Edit, Trash2, Sparkles } from 'lucide-react';
import { ImageMaskEditor } from './ImageMaskEditor';
import { PDFImporter } from './PDFImporter';
import { SmartImage } from './SmartImage';
import { SlideGenerator } from './SlideGenerator';
import { cn } from '../../utils/cn';

interface LearningAssetsManagerProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export const LearningAssetsManager: React.FC<LearningAssetsManagerProps> = ({ isOpen, onOpenChange }) => {
  const [assets, setAssets] = useState<LearningAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<'list' | 'edit' | 'import_pdf' | 'presentation'>('list');
  const [selectedAsset, setSelectedAsset] = useState<LearningAsset | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  useEffect(() => {
    if (isOpen) {
        loadAssets();
    }
  }, [isOpen]);

  const loadAssets = async () => {
    setLoading(true);
    const data = await fetchLearningAssets();
    setAssets(data);
    setLoading(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type === 'application/pdf') {
        setPdfFile(file);
        setView('import_pdf');
        return;
    }

    // Direct Image Upload
    setLoading(true);
    const url = await uploadImageFile(file);
    if (url) {
        const newAsset: LearningAsset = {
            id: crypto.randomUUID(),
            userId: 'current', // Handled by server context usually, or irrelevant for global KV
            url: url,
            fileName: file.name,
            sourceType: 'upload',
            createdAt: new Date().toISOString(),
            masks: [],
            tags: [],
            status: 'ready'
        };
        await createLearningAsset(newAsset);
        await loadAssets();
    }
    setLoading(false);
  };

  const handlePDFImport = async (blobs: Blob[]) => {
      setLoading(true);
      setView('list'); // Switch back immediately while processing
      
      for (let i = 0; i < blobs.length; i++) {
          const blob = blobs[i];
          const file = new File([blob], `${pdfFile?.name.replace('.pdf', '')}_page_${i+1}.jpg`, { type: 'image/jpeg' });
          const url = await uploadImageFile(file);
          if (url) {
              const newAsset: LearningAsset = {
                  id: crypto.randomUUID(),
                  userId: 'current',
                  url: url,
                  fileName: file.name,
                  sourceType: 'pdf_extraction',
                  createdAt: new Date().toISOString(),
                  masks: [],
                  tags: ['PDF Import'],
                  status: 'ready'
              };
              await createLearningAsset(newAsset);
          }
      }
      await loadAssets();
      setLoading(false);
      setPdfFile(null);
  };

  const handleSmartImport = async (images: { url: string, name: string }[]) => {
      setLoading(true);
      setView('list');
      
      for (const img of images) {
          const newAsset: LearningAsset = {
              id: crypto.randomUUID(),
              userId: 'current',
              url: img.url,
              fileName: img.name,
              sourceType: 'smart_extraction',
              createdAt: new Date().toISOString(),
              masks: [],
              tags: ['Smart Extracted', 'PDF'],
              status: 'ready'
          };
          await createLearningAsset(newAsset);
      }
      await loadAssets();
      setLoading(false);
      setPdfFile(null);
  };

  const handleSaveMasks = async (masks: MaskRect[]) => {
      if (!selectedAsset) return;
      
      const updated = { ...selectedAsset, masks };
      // Optimistic update
      setAssets(assets.map(a => a.id === selectedAsset.id ? updated : a));
      
      await updateLearningAsset(selectedAsset.id, { masks });
      setView('list');
      setSelectedAsset(null);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl h-[90vh] flex flex-col p-0 overflow-hidden">
            <DialogTitle className="sr-only">Learning Assets Manager</DialogTitle>
            <DialogDescription className="sr-only">Manage your learning assets, upload images, and extract content from PDFs.</DialogDescription>
            {view === 'list' && (
                <div className="flex flex-col h-full">
                    <div className="p-6 border-b flex justify-between items-center bg-gray-50 dark:bg-gray-900">
                        <div>
                            <h2 className="text-xl font-bold">Learning Assets</h2>
                            <p className="text-sm text-gray-500">Upload images or extract from PDF. Configure masks for questions.</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => setView('presentation')}
                                disabled={assets.length === 0}
                                className="mr-2"
                            >
                                <Sparkles size={16} className="mr-2 text-purple-500" />
                                Generate Slides
                            </Button>
                            <label className="cursor-pointer bg-black text-white px-4 py-2 rounded hover:bg-gray-800 flex items-center gap-2">
                                <Plus size={16} /> Upload / Import
                                <input type="file" className="hidden" accept="image/*,.pdf" onChange={handleFileUpload} />
                            </label>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 bg-gray-100 dark:bg-gray-950">
                        {loading && assets.length === 0 ? (
                            <div className="flex justify-center p-10"><Loader2 className="animate-spin" /></div>
                        ) : (
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                                {assets.map(asset => (
                                    <div key={asset.id} className="group bg-white dark:bg-gray-800 rounded-lg shadow border overflow-hidden flex flex-col">
                                        <div className="aspect-video relative bg-gray-200 overflow-hidden">
                                            <SmartImage asset={asset} mode="question" className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                                <Button size="sm" variant="secondary" onClick={() => { setSelectedAsset(asset); setView('edit'); }}>
                                                    <Edit size={14} className="mr-1" /> Edit Masks
                                                </Button>
                                            </div>
                                        </div>
                                        <div className="p-3">
                                            <div className="text-sm font-medium truncate" title={asset.fileName}>{asset.fileName}</div>
                                            <div className="text-xs text-gray-500 flex justify-between mt-1">
                                                <span>{new Date(asset.createdAt).toLocaleDateString()}</span>
                                                <span className="bg-blue-100 text-blue-800 px-1 rounded">{asset.sourceType}</span>
                                            </div>
                                            <div className="mt-2 text-xs text-gray-400">
                                                {asset.masks.length} masks defined
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {assets.length === 0 && !loading && (
                                    <div className="col-span-full text-center py-20 text-gray-500">
                                        No assets found. Upload a file to get started.
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {view === 'edit' && selectedAsset && (
                <ImageMaskEditor 
                    asset={selectedAsset} 
                    onSave={handleSaveMasks} 
                    onCancel={() => { setView('list'); setSelectedAsset(null); }} 
                />
            )}

            {view === 'import_pdf' && pdfFile && (
                <PDFImporter 
                    file={pdfFile} 
                    onImport={handlePDFImport} 
                    onSmartImport={handleSmartImport}
                    onCancel={() => { setView('list'); setPdfFile(null); }} 
                />
            )}

            {view === 'presentation' && (
                <SlideGenerator 
                    assets={assets} 
                    onClose={() => setView('list')} 
                />
            )}
        </DialogContent>
    </Dialog>
  );
};