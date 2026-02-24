import { useState, useEffect } from 'react';
import { FileText, X, Loader2, AlertCircle } from 'lucide-react';
import { Progress } from './progress';
import { motion, AnimatePresence } from 'motion/react';

interface UploadProgressProps {
  isUploading: boolean;
  progress: number;
  fileName?: string;
  onClose?: () => void;
}

export function UploadProgress({ isUploading, progress, fileName, onClose }: UploadProgressProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isUploading) {
      setVisible(true);
    } else {
      // Keep visible for a moment after completion
      const timer = setTimeout(() => setVisible(false), 1500);
      return () => clearTimeout(timer);
    }
  }, [isUploading]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 100 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="fixed bottom-6 right-6 z-50 w-[420px] max-w-[90vw]"
        >
          <div className="bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden">
            {/* Content */}
            <div className="flex items-start gap-3 p-4">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-900 flex items-center justify-center">
                {progress < 100 ? (
                  <Loader2 className="w-4 h-4 text-white animate-spin" />
                ) : (
                  <FileText className="w-4 h-4 text-white" />
                )}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      {progress < 100 ? 'Uploading and analyzing' : 'Upload complete'}
                    </p>
                    {fileName && (
                      <p className="text-xs text-gray-600 mt-0.5 font-medium">
                        <span className="italic">{fileName}</span>... this may take a moment.
                      </p>
                    )}
                  </div>
                  {onClose && (
                    <button
                      onClick={onClose}
                      className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
                      title="Hide progress indicator"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            {progress < 100 && (
              <div className="px-4 pb-4">
                <div className="relative">
                  <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-blue-600 transition-all duration-300 ease-out rounded-full"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
