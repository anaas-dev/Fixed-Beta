import { createContext, useContext, useState, ReactNode } from 'react';

interface UploadProgressContextType {
  isUploading: boolean;
  progress: number;
  fileName: string;
  startUpload: (fileName: string) => void;
  updateProgress: (progress: number) => void;
  finishUpload: () => void;
  hideUpload: () => void;
}

const UploadProgressContext = createContext<UploadProgressContextType | undefined>(undefined);

export function UploadProgressProvider({ children }: { children: ReactNode }) {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState('');

  const startUpload = (fileName: string) => {
    setFileName(fileName);
    setProgress(0);
    setIsUploading(true);
  };

  const updateProgress = (newProgress: number) => {
    setProgress(newProgress);
  };

  const finishUpload = () => {
    setProgress(100);
    setTimeout(() => {
      setIsUploading(false);
      setProgress(0);
      setFileName('');
    }, 1500);
  };

  const hideUpload = () => {
    setIsUploading(false);
    setProgress(0);
    setFileName('');
  };

  return (
    <UploadProgressContext.Provider
      value={{
        isUploading,
        progress,
        fileName,
        startUpload,
        updateProgress,
        finishUpload,
        hideUpload,
      }}
    >
      {children}
    </UploadProgressContext.Provider>
  );
}

export function useUploadProgress() {
  const context = useContext(UploadProgressContext);
  if (context === undefined) {
    throw new Error('useUploadProgress must be used within an UploadProgressProvider');
  }
  return context;
}
