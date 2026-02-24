import React from 'react';
import { usePomodoro } from '../../context/PomodoroContext';
import { cn } from '../ui/utils';

export function GlobalProcessBar() {
  const { isActive, getProgress, mode, timeLeft, focusDuration, shortBreakDuration, longBreakDuration } = usePomodoro();

  // Calculate total duration for current mode to check if timer has started
  const totalDuration = mode === 'focus' 
    ? focusDuration * 60 
    : mode === 'shortBreak' 
      ? shortBreakDuration * 60 
      : longBreakDuration * 60;

  // Show bar if timer is active OR if it's paused but has progress (not at start)
  const shouldShow = isActive || (timeLeft < totalDuration && timeLeft > 0);

  if (!shouldShow) return null;

  const progress = getProgress();

  return (
    <div className="fixed top-0 left-0 w-full h-1.5 bg-black/20 z-[100] pointer-events-none">
      <div 
        className={cn(
          "h-full transition-all duration-1000 ease-linear",
          mode === 'focus' && "bg-gradient-to-r from-purple-500 to-pink-500",
          mode === 'shortBreak' && "bg-gradient-to-r from-blue-400 to-blue-600",
          mode === 'longBreak' && "bg-gradient-to-r from-indigo-400 to-indigo-600"
        )}
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}