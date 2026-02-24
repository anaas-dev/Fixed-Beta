// Utility to generate sounds using Web Audio API to avoid external dependencies
const audioContext = typeof window !== 'undefined' ? new (window.AudioContext || (window as any).webkitAudioContext)() : null;

const playTone = (freq: number, type: OscillatorType, duration: number, startTime: number) => {
  if (!audioContext) return;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  
  gain.gain.setValueAtTime(0.1, startTime);
  gain.gain.exponentialRampToValueAtTime(0.00001, startTime + duration);

  osc.connect(gain);
  gain.connect(audioContext.destination);

  osc.start(startTime);
  osc.stop(startTime + duration);
};

export const playFocusEndSound = () => {
  if (!audioContext) return;
  if (audioContext.state === 'suspended') audioContext.resume();
  
  const now = audioContext.currentTime;
  // Ascending chime "Success"
  playTone(523.25, 'sine', 0.6, now);       // C5
  playTone(659.25, 'sine', 0.6, now + 0.1); // E5
  playTone(783.99, 'sine', 0.8, now + 0.2); // G5
  playTone(1046.50, 'sine', 1.2, now + 0.3); // C6
};

export const playShortBreakEndSound = () => {
  if (!audioContext) return;
  if (audioContext.state === 'suspended') audioContext.resume();

  const now = audioContext.currentTime;
  // Two beeps "Get back to work"
  playTone(880, 'square', 0.1, now);
  playTone(880, 'square', 0.1, now + 0.2);
};

export const playLongBreakEndSound = () => {
  if (!audioContext) return;
  if (audioContext.state === 'suspended') audioContext.resume();

  const now = audioContext.currentTime;
  // Three beeps "Long break over"
  playTone(440, 'triangle', 0.2, now);
  playTone(440, 'triangle', 0.2, now + 0.3);
  playTone(440, 'triangle', 0.4, now + 0.6);
};
