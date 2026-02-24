import React, { useEffect } from 'react';
import { useProcessing, ProcessState } from '../../context/ProcessingContext';
import { LoaderCircle, CircleCheck, CircleAlert, X, ChevronUp } from 'lucide-react';

function ProcessItem({ process }: { process: ProcessState }) {
  const { message, type, progress, estimatedTime } = process;
  const { stopProcess, hideProcess } = useProcessing();
  
  // Sound effect on success
  useEffect(() => {
    if (type === 'success') {
      try {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContext) {
          const ctx = new AudioContext();
          const oscillator = ctx.createOscillator();
          const gainNode = ctx.createGain();

          oscillator.connect(gainNode);
          gainNode.connect(ctx.destination);

          // Nice "ding" sound
          oscillator.type = 'sine';
          oscillator.frequency.setValueAtTime(880, ctx.currentTime);
          oscillator.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.1);

          gainNode.gain.setValueAtTime(0.05, ctx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.5);

          oscillator.start();
          oscillator.stop(ctx.currentTime + 1.5);
        }
      } catch (e) {
        console.error("Audio playback failed", e);
      }
    }
  }, [type]);

  return (
    <div className="bg-[#1e1b4b] border border-white/10 rounded-2xl shadow-2xl p-4 flex items-center gap-4 min-w-[320px] max-w-md backdrop-blur-xl pointer-events-auto animate-in slide-in-from-bottom-20 fade-in duration-300">
      <div className="flex-shrink-0">
        {type === 'loading' && (
          <div className="relative">
            <LoaderCircle className="w-6 h-6 text-purple-400 animate-spin" />
          </div>
        )}
        {type === 'success' && <CircleCheck className="w-6 h-6 text-green-400" />}
        {type === 'error' && <CircleAlert className="w-6 h-6 text-red-400" />}
      </div>

      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-white/90 truncate flex justify-between items-center gap-4">
          <span>{message}</span>
          {estimatedTime && <span className="text-white/50 text-xs font-normal whitespace-nowrap">{estimatedTime}</span>}
        </div>
        {type === 'loading' && (
          <div className="mt-2 h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
            {progress !== undefined ? (
              <div 
                className="h-full bg-purple-500 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            ) : (
              <div className="h-full bg-gradient-to-r from-transparent via-purple-500 to-transparent w-[50%] animate-shimmer" />
            )}
          </div>
        )}
      </div>
      
      {/* Hide button - collapses to bottom indicator */}
      <button
        onClick={() => hideProcess(process.id)}
        className="flex-shrink-0 text-white/40 hover:text-white/80 transition-colors p-1 rounded-lg hover:bg-white/5"
        title="Minimize notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function ProcessingStatus() {
  const { processes, hiddenProcesses, showProcess, stopProcess } = useProcessing();

  const visibleProcesses = processes.filter(p => !p.hidden);

  if (processes.length === 0) return null;

  return (
    <>
      {/* Main processing notifications */}
      <div 
        className="fixed bottom-0 left-0 right-0 z-[100] pointer-events-none flex flex-col items-center gap-2 pb-8"
      >
        {visibleProcesses.map(p => (
          <ProcessItem key={p.id} process={p} />
        ))}
      </div>

      {/* Hidden processes indicator */}
      {hiddenProcesses.length > 0 && (
        <div className="fixed bottom-6 right-6 z-[100] pointer-events-auto flex gap-2">
          {/* Dismiss all hidden button */}
          <button
            onClick={() => {
              hiddenProcesses.forEach(p => stopProcess(p.id));
            }}
            className="bg-[#1e1b4b] border border-white/10 rounded-full shadow-2xl p-2 hover:bg-[#2e1b5b] transition-colors backdrop-blur-xl"
            title="Dismiss all hidden notifications"
          >
            <X className="w-4 h-4 text-red-400" />
          </button>

          {/* Show hidden button */}
          <button
            onClick={() => {
              hiddenProcesses.forEach(p => showProcess(p.id));
            }}
            className="bg-[#1e1b4b] border border-white/10 rounded-full shadow-2xl px-4 py-2 flex items-center gap-2 hover:bg-[#2e1b5b] transition-colors backdrop-blur-xl"
            title="Show hidden notifications"
          >
            <ChevronUp className="w-4 h-4 text-purple-400" />
            <span className="text-sm font-medium text-white/90">
              {hiddenProcesses.length} hidden
            </span>
          </button>
        </div>
      )}
    </>
  );
}
