import React, { useState, useRef, useEffect } from 'react';
import { LearningAsset, MaskRect } from "../../types/learning-assets";
import { cn } from "../../utils/cn";
import { Trash2, Check, X, Tag } from "lucide-react";

interface ImageMaskEditorProps {
  asset: LearningAsset;
  onSave: (masks: MaskRect[]) => void;
  onCancel: () => void;
}

export const ImageMaskEditor: React.FC<ImageMaskEditorProps> = ({ asset, onSave, onCancel }) => {
  const [masks, setMasks] = useState<MaskRect[]>(asset.masks || []);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState<{ x: number, y: number } | null>(null);
  const [currentRect, setCurrentRect] = useState<{ x: number, y: number, w: number, h: number } | null>(null);
  const [selectedMaskId, setSelectedMaskId] = useState<string | null>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const getRelativeCoords = (e: React.MouseEvent) => {
    if (!imageRef.current) return { x: 0, y: 0 };
    const rect = imageRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    return { x, y };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (selectedMaskId) {
        // If clicking outside, deselect?
        // Let's handle selection logic carefully.
    }
    const coords = getRelativeCoords(e);
    setStartPoint(coords);
    setIsDrawing(true);
    setCurrentRect({ x: coords.x, y: coords.y, w: 0, h: 0 });
    setSelectedMaskId(null);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawing || !startPoint) return;
    const coords = getRelativeCoords(e);
    const x = Math.min(startPoint.x, coords.x);
    const y = Math.min(startPoint.y, coords.y);
    const w = Math.abs(coords.x - startPoint.x);
    const h = Math.abs(coords.y - startPoint.y);
    setCurrentRect({ x, y, w, h });
  };

  const handleMouseUp = () => {
    if (isDrawing && currentRect && (currentRect.w > 1 || currentRect.h > 1)) {
        // Add new mask
        const newMask: MaskRect = {
            id: crypto.randomUUID(),
            x: currentRect.x,
            y: currentRect.y,
            width: currentRect.w,
            height: currentRect.h,
            type: 'occlusion'
        };
        setMasks([...masks, newMask]);
    }
    setIsDrawing(false);
    setCurrentRect(null);
    setStartPoint(null);
  };

  const deleteMask = (id: string) => {
    setMasks(masks.filter(m => m.id !== id));
    setSelectedMaskId(null);
  };

  const updateLabel = (id: string, label: string) => {
      setMasks(masks.map(m => m.id === id ? { ...m, label } : m));
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-800 rounded-lg shadow-xl overflow-hidden">
        <div className="p-4 border-b flex justify-between items-center bg-gray-50 dark:bg-gray-900">
            <div>
                <h3 className="font-semibold text-lg">Edit Image Masks</h3>
                <p className="text-xs text-gray-500">Draw boxes over the parts you want to hide in "Question Mode".</p>
            </div>
            <div className="flex gap-2">
                <button onClick={onCancel} className="px-3 py-1 text-sm rounded border hover:bg-gray-100">Cancel</button>
                <button onClick={() => onSave(masks)} className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center gap-1">
                    <Check size={14} /> Save Changes
                </button>
            </div>
        </div>
        
        <div className="flex-1 relative overflow-auto p-4 flex items-center justify-center bg-gray-100 dark:bg-gray-950">
             <div 
                ref={containerRef} 
                className="relative inline-block shadow-lg"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
            >
                <img 
                    ref={imageRef}
                    src={asset.url} 
                    alt="Editor" 
                    className="max-h-[70vh] object-contain select-none block"
                    draggable={false}
                />
                
                {/* Drawn Masks */}
                {masks.map(mask => (
                    <div
                        key={mask.id}
                        className={cn(
                            "absolute border-2 bg-black/40 hover:bg-black/60 transition-colors group cursor-pointer",
                            selectedMaskId === mask.id ? "border-yellow-400 z-10" : "border-red-500"
                        )}
                        style={{
                            left: `${mask.x}%`,
                            top: `${mask.y}%`,
                            width: `${mask.width}%`,
                            height: `${mask.height}%`
                        }}
                        onClick={(e) => {
                            e.stopPropagation();
                            setSelectedMaskId(mask.id);
                        }}
                    >
                        {selectedMaskId === mask.id && (
                            <div className="absolute -top-10 left-0 bg-white dark:bg-gray-800 p-1 rounded shadow-lg flex gap-2 items-center z-50">
                                <input 
                                    type="text" 
                                    placeholder="Label (optional)" 
                                    className="text-xs border p-1 rounded w-24"
                                    value={mask.label || ''}
                                    onChange={(e) => updateLabel(mask.id, e.target.value)}
                                    onClick={(e) => e.stopPropagation()}
                                />
                                <button 
                                    onClick={(e) => { e.stopPropagation(); deleteMask(mask.id); }}
                                    className="text-red-500 hover:text-red-700"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        )}
                    </div>
                ))}

                {/* Current Drawing Rect */}
                {currentRect && (
                    <div 
                        className="absolute border-2 border-blue-500 bg-blue-500/20"
                        style={{
                            left: `${currentRect.x}%`,
                            top: `${currentRect.y}%`,
                            width: `${currentRect.w}%`,
                            height: `${currentRect.h}%`
                        }}
                    />
                )}
             </div>
        </div>
        
        <div className="p-2 text-center text-xs text-gray-400 bg-gray-50 dark:bg-gray-900 border-t">
            {masks.length} masks created. Click a mask to edit/delete.
        </div>
    </div>
  );
};