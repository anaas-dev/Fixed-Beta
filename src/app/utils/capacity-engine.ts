import { addMinutes, format, getHours } from 'date-fns';

export type CapacityMode = 'HIGH' | 'MEDIUM' | 'LOW';
export type ChronotypeType = 'LION' | 'BEAR' | 'WOLF' | 'UNKNOWN';
export type EnergyPhase = 'PEAK' | 'STABLE' | 'DECLINE' | 'LOW' | 'RISING' | 'UNKNOWN';

export interface WellbeingScores {
  energy: number; // 0-100
  focus: number; // 0-100
  calmness: number; // 0-100
  stress?: number; // 0-100
  mentalFatigue?: number; // 0-100
  negativePatterns?: number; // 0-100
}

export interface MusicConfig {
  enabled: boolean;
  intent: 'FOCUS' | 'FLOW' | 'MOTIVATION';
  type: 'AMBIENT' | 'WHITE_NOISE' | 'LOFI' | 'PROGRESSIVE' | 'BINAURAL';
  profileId: string;
}

export interface CapacityConfig {
  mode: CapacityMode;
  energyPhase: EnergyPhase;
  focusDuration: number;
  recommendedFocusIntensity: number; // 0-100
  nudge: string;
  interactionConfig: {
    scaffolding: 'MINIMAL' | 'NORMAL' | 'HIGH';
    hintsVisible: boolean;
    formats: 'ACTIVE' | 'MIXED' | 'PASSIVE';
  };
  musicConfig: MusicConfig;
}

// Energy Phases Definition
const ENERGY_PHASES: Record<ChronotypeType, { start: number; end: number; phase: EnergyPhase }[]> = {
  LION: [
    { start: 6, end: 10, phase: 'PEAK' },
    { start: 10, end: 14, phase: 'STABLE' },
    { start: 14, end: 17, phase: 'DECLINE' },
    { start: 17, end: 24, phase: 'LOW' },
    { start: 0, end: 6, phase: 'LOW' }
  ],
  BEAR: [
    { start: 9, end: 12, phase: 'PEAK' },
    { start: 12, end: 16, phase: 'STABLE' },
    { start: 16, end: 20, phase: 'DECLINE' },
    { start: 20, end: 24, phase: 'LOW' },
    { start: 0, end: 9, phase: 'LOW' }
  ],
  WOLF: [
    { start: 8, end: 12, phase: 'LOW' },
    { start: 12, end: 16, phase: 'RISING' },
    { start: 16, end: 22, phase: 'PEAK' },
    { start: 22, end: 24, phase: 'DECLINE' },
    { start: 0, end: 8, phase: 'LOW' } // Assuming low at night/morning for Wolf? Prompt says "After 22:00 -> Decline". Wolf sleeps late. Let's assume Low/Sleep until 8.
  ],
  UNKNOWN: [
    { start: 9, end: 12, phase: 'PEAK' },
    { start: 12, end: 17, phase: 'STABLE' },
    { start: 17, end: 24, phase: 'LOW' },
    { start: 0, end: 9, phase: 'LOW' }
  ]
};

function getEnergyPhase(chronotype: ChronotypeType, hour: number): EnergyPhase {
  const schedule = ENERGY_PHASES[chronotype] || ENERGY_PHASES.UNKNOWN;
  const match = schedule.find(s => hour >= s.start && hour < s.end);
  return match ? match.phase : 'LOW';
}

function getRecommendedDuration(chronotype: ChronotypeType, phase: EnergyPhase): number {
  if (chronotype === 'LION') {
    if (phase === 'PEAK') return 50; // 50-60
    if (phase === 'STABLE') return 45;
    if (phase === 'DECLINE') return 30;
    return 25; // LOW
  }
  if (chronotype === 'BEAR') {
    if (phase === 'PEAK') return 60;
    if (phase === 'STABLE') return 50;
    if (phase === 'DECLINE') return 40;
    return 25; // LOW
  }
  if (chronotype === 'WOLF') {
    if (phase === 'PEAK') return 75; // 75-90
    if (phase === 'RISING') return 45;
    if (phase === 'DECLINE') return 40;
    return 25; // LOW
  }
  // Default/Unknown
  if (phase === 'PEAK') return 50;
  if (phase === 'STABLE') return 40;
  return 25;
}

function getRecommendedIntensity(chronotype: ChronotypeType, phase: EnergyPhase): number {
  if (chronotype === 'LION') {
    if (phase === 'PEAK') return 72; // 65-80
    if (phase === 'STABLE') return 60; // 55-65
    if (phase === 'DECLINE') return 47; // 40-55
    return 27; // 20-35
  }
  if (chronotype === 'BEAR') {
    if (phase === 'PEAK') return 62; // 55-70
    if (phase === 'STABLE') return 55; // 50-60
    if (phase === 'DECLINE') return 42; // 35-50
    return 25; // 20-30
  }
  if (chronotype === 'WOLF') {
    if (phase === 'PEAK') return 82; // 75-90
    if (phase === 'RISING') return 57; // 50-65
    if (phase === 'DECLINE') return 57; // 50-65 (Decline for Wolf is still high focus usually?) Prompt says Decline -> 50-65.
    return 32; // 25-40 (Low)
  }
  // Default
  return 50;
}

export function computeCapacity(
  scores: WellbeingScores,
  chronotype: ChronotypeType,
  currentDate: Date = new Date(),
  isPreferredTime: boolean = false
): CapacityConfig {
  
  // 1. Calculate Real-time Chronotype State
  const currentHour = currentDate.getHours() + (currentDate.getMinutes() / 60);
  const energyPhase = getEnergyPhase(chronotype, currentHour);
  const recommendedDuration = getRecommendedDuration(chronotype, energyPhase);
  const recommendedIntensity = getRecommendedIntensity(chronotype, energyPhase);

  // 2. Map Phase to CapacityMode (for backward compatibility / general UI)
  let mode: CapacityMode = 'MEDIUM';
  if (energyPhase === 'PEAK') mode = 'HIGH';
  else if (energyPhase === 'LOW') mode = 'LOW';
  
  // 3. Generate Nudge
  let nudge = "Good time to consolidate.";
  if (energyPhase === 'PEAK') nudge = "Peak energy window detected.";
  else if (energyPhase === 'STABLE') nudge = "Steady energy. Good for maintenance.";
  else if (energyPhase === 'RISING') nudge = "Energy is rising. Warming up.";
  else if (energyPhase === 'DECLINE') nudge = "Energy winding down. Easing intensity.";
  else if (energyPhase === 'LOW') nudge = "Low energy phase. Focusing on easy tasks.";

  // 4. Configure Interaction
  let interactionConfig: CapacityConfig['interactionConfig'] = {
    scaffolding: 'NORMAL',
    hintsVisible: false,
    formats: 'MIXED'
  };

  if (mode === 'HIGH') {
    interactionConfig = { scaffolding: 'MINIMAL', hintsVisible: false, formats: 'ACTIVE' };
  } else if (mode === 'LOW') {
    interactionConfig = { scaffolding: 'HIGH', hintsVisible: true, formats: 'PASSIVE' };
  }

  // 5. Music Configuration (for initial setup)
  // We use the recommendedIntensity to derive the initial type
  let musicType: MusicConfig['type'] = 'LOFI';
  if (recommendedIntensity < 20) musicType = 'AMBIENT';
  else if (recommendedIntensity < 40) musicType = 'WHITE_NOISE';
  else if (recommendedIntensity < 60) musicType = 'LOFI';
  else if (recommendedIntensity < 80) musicType = 'PROGRESSIVE';
  else musicType = 'BINAURAL';

  const musicConfig: MusicConfig = {
      enabled: true,
      intent: mode === 'HIGH' ? 'FOCUS' : mode === 'LOW' ? 'MOTIVATION' : 'FLOW',
      type: musicType,
      profileId: `music-auto-${musicType.toLowerCase()}`
  };

  return {
    mode,
    energyPhase,
    focusDuration: recommendedDuration,
    recommendedFocusIntensity: recommendedIntensity,
    nudge,
    interactionConfig,
    musicConfig
  };
}
