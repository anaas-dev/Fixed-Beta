import React, { useState } from 'react';
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { cn } from "../ui/utils";
import { LearningAsset, MaskRect } from "../../types/learning-assets";

interface SmartImageProps {
  asset: LearningAsset;
  mode: 'question' | 'answer';
  className?: string;
  onMaskClick?: (mask: MaskRect) => void;
}

export const SmartImage: React.FC<SmartImageProps> = ({ asset, mode, className, onMaskClick }) => {
  const [isZoomed, setIsZoomed] = useState(false);

  return (
    <div className={cn("relative w-full h-full overflow-hidden bg-gray-100 dark:bg-gray-900 rounded-lg", className)}>
       <TransformWrapper
          initialScale={1}
          minScale={1}
          maxScale={4}
          disabled={!isZoomed} // Disable zoom unless activated? Or always active. Let's keep it active but user can reset.
          onZoom={(ref) => setIsZoomed(ref.state.scale > 1)}
        >
          {({ zoomIn, zoomOut, resetTransform }) => (
            <>
              <div className="absolute top-2 right-2 z-20 flex gap-2">
                  <button onClick={() => zoomIn()} className="p-1 bg-white/80 rounded shadow text-xs">Zoom In</button>
                  <button onClick={() => resetTransform()} className="p-1 bg-white/80 rounded shadow text-xs">Reset</button>
              </div>
              <TransformComponent wrapperClass="w-full h-full" contentClass="w-full h-full flex items-center justify-center">
                 <div className="relative inline-block max-w-full max-h-full">
                    <img 
                      src={asset.url} 
                      alt={asset.fileName} 
                      className="max-w-full max-h-[80vh] object-contain block select-none"
                      draggable={false}
                    />
                    
                    {/* Masks Layer */}
                    <div className="absolute inset-0 w-full h-full pointer-events-none">
                       {asset.masks.map((mask) => (
                          <div
                            key={mask.id}
                            className={cn(
                              "absolute border transition-all duration-300 pointer-events-auto cursor-pointer",
                              mode === 'question' 
                                ? "bg-black border-black hover:bg-black/90" 
                                : "bg-transparent border-green-500 border-2 shadow-[0_0_10px_rgba(34,197,94,0.5)]"
                            )}
                            style={{
                              left: `${mask.x}%`,
                              top: `${mask.y}%`,
                              width: `${mask.width}%`,
                              height: `${mask.height}%`,
                            }}
                            onClick={(e) => {
                                e.stopPropagation();
                                if (onMaskClick) onMaskClick(mask);
                            }}
                          >
                            {mode === 'answer' && mask.label && (
                                <div className="absolute -top-6 left-0 bg-black text-white text-xs px-2 py-1 rounded whitespace-nowrap z-10">
                                    {mask.label}
                                </div>
                            )}
                          </div>
                       ))}
                    </div>
                 </div>
              </TransformComponent>
            </>
          )}
        </TransformWrapper>
    </div>
  );
};