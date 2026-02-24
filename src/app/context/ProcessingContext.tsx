import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';

type ProcessType = 'loading' | 'success' | 'error' | 'default';

export interface ProcessState {
  id: string;
  message: string;
  type: ProcessType;
  progress?: number;
  estimatedTime?: string;
  hidden?: boolean;
}

interface ProcessingContextType {
  processes: ProcessState[];
  startProcess: (message: string, progress?: number, estimatedTime?: string) => string;
  updateProcess: (id: string, message: string, type?: ProcessType, progress?: number, estimatedTime?: string) => void;
  stopProcess: (id: string) => void;
  hideProcess: (id: string) => void;
  showProcess: (id: string) => void;
  hiddenProcesses: ProcessState[];
}

const ProcessingContext = createContext<ProcessingContextType | undefined>(undefined);

export function ProcessingProvider({ children }: { children: ReactNode }) {
  const [processes, setProcesses] = useState<ProcessState[]>([]);

  const startProcess = useCallback((message: string, progress?: number, estimatedTime?: string) => {
    const id = Math.random().toString(36).substr(2, 9);
    setProcesses(prev => [...prev, {
      id,
      message,
      type: 'loading',
      progress,
      estimatedTime
    }]);
    return id;
  }, []);

  const updateProcess = useCallback((id: string, message: string, type: ProcessType = 'loading', progress?: number, estimatedTime?: string) => {
    setProcesses(prev => prev.map(p => {
      if (p.id === id) {
        return {
          ...p,
          message,
          type,
          progress: progress !== undefined ? progress : p.progress,
          estimatedTime: estimatedTime !== undefined ? estimatedTime : p.estimatedTime
        };
      }
      return p;
    }));
  }, []);

  const stopProcess = useCallback((id: string) => {
    setProcesses(prev => prev.filter(p => p.id !== id));
  }, []);

  const hideProcess = useCallback((id: string) => {
    setProcesses(prev => prev.map(p => 
      p.id === id ? { ...p, hidden: true } : p
    ));
  }, []);

  const showProcess = useCallback((id: string) => {
    setProcesses(prev => prev.map(p => 
      p.id === id ? { ...p, hidden: false } : p
    ));
  }, []);

  const hiddenProcesses = processes.filter(p => p.hidden);

  return (
    <ProcessingContext.Provider value={{
      processes,
      startProcess,
      updateProcess,
      stopProcess,
      hideProcess,
      showProcess,
      hiddenProcesses
    }}>
      {children}
    </ProcessingContext.Provider>
  );
}

export function useProcessing() {
  const context = useContext(ProcessingContext);
  if (context === undefined) {
    throw new Error('useProcessing must be used within a ProcessingProvider');
  }
  return context;
}
