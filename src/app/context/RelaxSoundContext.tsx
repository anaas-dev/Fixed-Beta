import { createContext, useContext, useRef, useState, useEffect, ReactNode } from 'react';
import { toast } from 'sonner';

// Web Audio API noise generator
class NoiseGenerator {
  private audioContext: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private oscillatorNode: OscillatorNode | null = null;
  private filterNode: BiquadFilterNode | null = null;

  start(type: string, volume: number) {
    this.stop();
    
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.gainNode = this.audioContext.createGain();
      this.gainNode.gain.value = volume;
      this.gainNode.connect(this.audioContext.destination);

      if (type === 'white') {
        this.createWhiteNoise();
      } else if (type === 'pink') {
        this.createPinkNoise();
      } else if (type === 'brown') {
        this.createBrownNoise();
      } else if (type === 'ocean') {
        this.createOceanWaves();
      } else if (type === 'rain') {
        this.createRainSound();
      }
    } catch (err) {
      console.error("Failed to start audio:", err);
      toast.error("Audio playback not supported");
    }
  }

  private createWhiteNoise() {
    if (!this.audioContext || !this.gainNode) return;
    
    const bufferSize = 2 * this.audioContext.sampleRate;
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const output = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    
    this.sourceNode = this.audioContext.createBufferSource();
    this.sourceNode.buffer = buffer;
    this.sourceNode.loop = true;
    this.sourceNode.connect(this.gainNode);
    this.sourceNode.start(0);
  }

  private createPinkNoise() {
    if (!this.audioContext || !this.gainNode) return;
    
    const bufferSize = 2 * this.audioContext.sampleRate;
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const output = buffer.getChannelData(0);
    
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      output[i] *= 0.11;
      b6 = white * 0.115926;
    }
    
    this.sourceNode = this.audioContext.createBufferSource();
    this.sourceNode.buffer = buffer;
    this.sourceNode.loop = true;
    this.sourceNode.connect(this.gainNode);
    this.sourceNode.start(0);
  }

  private createBrownNoise() {
    if (!this.audioContext || !this.gainNode) return;
    
    const bufferSize = 2 * this.audioContext.sampleRate;
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const output = buffer.getChannelData(0);
    
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = output[i];
      output[i] *= 3.5;
    }
    
    this.sourceNode = this.audioContext.createBufferSource();
    this.sourceNode.buffer = buffer;
    this.sourceNode.loop = true;
    this.sourceNode.connect(this.gainNode);
    this.sourceNode.start(0);
  }

  private createOceanWaves() {
    if (!this.audioContext || !this.gainNode) return;
    
    // Create low frequency oscillator for wave effect
    this.oscillatorNode = this.audioContext.createOscillator();
    this.oscillatorNode.type = 'sine';
    this.oscillatorNode.frequency.value = 0.2; // Slow wave
    
    const lfoGain = this.audioContext.createGain();
    lfoGain.gain.value = 0.5;
    
    this.oscillatorNode.connect(lfoGain);
    
    // Create brown noise for water sound
    const bufferSize = 2 * this.audioContext.sampleRate;
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const output = buffer.getChannelData(0);
    
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = output[i];
      output[i] *= 2.5;
    }
    
    this.sourceNode = this.audioContext.createBufferSource();
    this.sourceNode.buffer = buffer;
    this.sourceNode.loop = true;
    
    // Filter for water-like sound
    this.filterNode = this.audioContext.createBiquadFilter();
    this.filterNode.type = 'lowpass';
    this.filterNode.frequency.value = 800;
    
    this.sourceNode.connect(this.filterNode);
    this.filterNode.connect(this.gainNode);
    lfoGain.connect(this.filterNode.frequency);
    
    this.oscillatorNode.start(0);
    this.sourceNode.start(0);
  }

  private createRainSound() {
    if (!this.audioContext || !this.gainNode) return;
    
    // Create filtered white noise for rain
    const bufferSize = 2 * this.audioContext.sampleRate;
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const output = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    
    this.sourceNode = this.audioContext.createBufferSource();
    this.sourceNode.buffer = buffer;
    this.sourceNode.loop = true;
    
    // Bandpass filter for rain-like sound
    this.filterNode = this.audioContext.createBiquadFilter();
    this.filterNode.type = 'bandpass';
    this.filterNode.frequency.value = 1200;
    this.filterNode.Q.value = 0.5;
    
    this.sourceNode.connect(this.filterNode);
    this.filterNode.connect(this.gainNode);
    this.sourceNode.start(0);
  }

  setVolume(volume: number) {
    if (this.gainNode) {
      this.gainNode.gain.value = volume;
    }
  }

  stop() {
    if (this.sourceNode) {
      try {
        this.sourceNode.stop();
        this.sourceNode.disconnect();
      } catch (e) {
        // Ignore if already stopped
      }
      this.sourceNode = null;
    }
    if (this.oscillatorNode) {
      try {
        this.oscillatorNode.stop();
        this.oscillatorNode.disconnect();
      } catch (e) {
        // Ignore if already stopped
      }
      this.oscillatorNode = null;
    }
    if (this.filterNode) {
      this.filterNode.disconnect();
      this.filterNode = null;
    }
    if (this.gainNode) {
      this.gainNode.disconnect();
      this.gainNode = null;
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }

  isActive(): boolean {
    return this.audioContext !== null && this.audioContext.state === 'running';
  }
}

interface RelaxSoundContextType {
  activeSound: string | null;
  isPlaying: boolean;
  volume: number;
  toggleSound: (soundId: string) => void;
  stopSound: () => void;
  setVolume: (volume: number) => void;
}

// Default context value for React Fast Refresh compatibility
const defaultContextValue: RelaxSoundContextType = {
  activeSound: null,
  isPlaying: false,
  volume: 0.5,
  toggleSound: () => {},
  stopSound: () => {},
  setVolume: () => {},
};

const RelaxSoundContext = createContext<RelaxSoundContextType>(defaultContextValue);

export function RelaxSoundProvider({ children }: { children: ReactNode }) {
  const [activeSound, setActiveSound] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolumeState] = useState(0.5);
  const noiseGeneratorRef = useRef<NoiseGenerator | null>(null);

  useEffect(() => {
    // Create noise generator instance
    noiseGeneratorRef.current = new NoiseGenerator();
    
    return () => {
      if (noiseGeneratorRef.current) {
        noiseGeneratorRef.current.stop();
      }
    };
  }, []);

  const setVolume = (newVolume: number) => {
    setVolumeState(newVolume);
    if (noiseGeneratorRef.current) {
      noiseGeneratorRef.current.setVolume(newVolume);
    }
  };

  const toggleSound = (soundId: string) => {
    if (!noiseGeneratorRef.current) return;

    if (activeSound === soundId) {
      // Toggle play/pause for current
      if (isPlaying) {
        noiseGeneratorRef.current.stop();
        setIsPlaying(false);
      } else {
        noiseGeneratorRef.current.start(soundId, volume);
        setIsPlaying(true);
      }
    } else {
      // Switch sound
      noiseGeneratorRef.current.stop();
      noiseGeneratorRef.current.start(soundId, volume);
      setActiveSound(soundId);
      setIsPlaying(true);
    }
  };

  const stopSound = () => {
    if (noiseGeneratorRef.current) {
      noiseGeneratorRef.current.stop();
      setIsPlaying(false);
      setActiveSound(null);
    }
  };

  return (
    <RelaxSoundContext.Provider
      value={{
        activeSound,
        isPlaying,
        volume,
        toggleSound,
        stopSound,
        setVolume,
      }}
    >
      {children}
    </RelaxSoundContext.Provider>
  );
}

export function useRelaxSound() {
  const context = useContext(RelaxSoundContext);
  return context;
}
