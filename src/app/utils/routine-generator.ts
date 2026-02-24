// Types
export type Level = 'LOW' | 'MEDIUM' | 'HIGH';
export type RoutineLength = 'SHORT' | 'STANDARD' | 'LONG';

export interface GeneratedRoutineBlock {
    id: string;
    type: 'affirmation' | 'breathing' | 'meditation' | 'movement' | 'journaling';
    title: string;
    duration: number; // seconds
    instruction?: string;
    content?: string; // For affirmations
}

export interface LongTermWellbeing {
  stress_load: number; // 0-100
  mental_fatigue: number; // 0-100
  engagement_level: number; // 0-100
  negative_thought_patterns: number; // 0-100
}

export interface DailyCheckIn {
  energy_level: Level;
  focus_level: Level;
  calmness_level: Level;
}

export interface RoutineContext {
  routine_length: RoutineLength;
}

// --------------------------------------------------------------------
// MORNING ROUTINE GENERATOR
// --------------------------------------------------------------------

export function generateMorningRoutine(
  longTerm: LongTermWellbeing,
  daily: DailyCheckIn,
  context: RoutineContext
): GeneratedRoutineBlock[] {
  const categories: string[] = [];

  // STEP 1 — SELECT CATEGORIES (2–4 MAX)
  // Priority rules

  if (longTerm.stress_load >= 60) {
    categories.push('Emotional Regulation');
  }

  if (longTerm.mental_fatigue >= 60) {
    // Avoid high activation -> Prefer gentle Wake-up & Activation
    // We add it, but implementation will be gentle
    if (!categories.includes('Wake-up & Activation')) {
      categories.push('Wake-up & Activation');
    }
  }

  if (longTerm.engagement_level <= 40) {
    if (!categories.includes('Motivation & Intent')) {
      categories.push('Motivation & Intent');
    }
  }

  if (longTerm.negative_thought_patterns >= 50) {
    if (!categories.includes('Emotional Regulation')) {
      categories.push('Emotional Regulation');
    }
    // Avoid performance framing (handled in task content)
  }

  // Daily modifiers
  if (daily.energy_level === 'LOW') {
    if (!categories.includes('Wake-up & Activation')) {
      categories.push('Wake-up & Activation');
    }
  }

  if (daily.focus_level === 'LOW') {
    if (!categories.includes('Mental Focus & Clarity')) {
      categories.push('Mental Focus & Clarity');
    }
  }

  if (daily.calmness_level === 'LOW') {
    // Emotional Regulation must come FIRST
    if (!categories.includes('Emotional Regulation')) {
      categories.unshift('Emotional Regulation');
    } else {
      // Move to front
      const idx = categories.indexOf('Emotional Regulation');
      categories.splice(idx, 1);
      categories.unshift('Emotional Regulation');
    }
  }

  // Ensure we have at least 2 categories if possible, fill with defaults
  if (categories.length < 2) {
    if (!categories.includes('Planning & Orientation')) categories.push('Planning & Orientation');
  }
  if (categories.length < 2) {
    if (!categories.includes('Physical Energy')) categories.push('Physical Energy');
  }

  // Cap at 4
  const selectedCategories = categories.slice(0, 4);

  // STEP 2 — SELECT TASKS PER CATEGORY
  let tasks: GeneratedRoutineBlock[] = [];

  for (const cat of selectedCategories) {
    const newTasks = getTasksForMorningCategory(cat, context.routine_length, daily, longTerm);
    tasks = [...tasks, ...newTasks];
  }

  // STEP 3 — ADJUST TASKS (MICRO LEVEL)
  tasks = tasks.map(task => adjustTask(task, daily, 'morning'));

  return tasks;
}

function getTasksForMorningCategory(
  category: string,
  length: RoutineLength,
  daily: DailyCheckIn,
  longTerm: LongTermWellbeing
): GeneratedRoutineBlock[] {
  const tasks: GeneratedRoutineBlock[] = [];
  const numTasks = length === 'LONG' ? 2 : 1;

  switch (category) {
    case 'Wake-up & Activation':
        tasks.push({
            id: crypto.randomUUID(),
            type: 'movement',
            title: 'Morning Stretch',
            instruction: longTerm.mental_fatigue >= 60 ? 'Gentle stretching to wake up the body.' : 'Active stretching to get blood flowing.',
            duration: 5 // minutes
        });
        if (numTasks > 1) {
             tasks.push({
                id: crypto.randomUUID(),
                type: 'breathing',
                title: 'Oxygen Boost',
                instruction: 'Deep breaths to oxygenate your brain.',
                duration: 2
            });
        }
        break;
    case 'Physical Energy':
        tasks.push({
            id: crypto.randomUUID(),
            type: 'movement',
            title: 'Energy Movement',
            instruction: 'Jumping jacks or quick yoga flow.',
            duration: 5
        });
        if (numTasks > 1) {
             tasks.push({
                id: crypto.randomUUID(),
                type: 'breathing',
                title: 'Power Breathing',
                instruction: 'Fast paced breathing to increase energy.',
                duration: 3
            });
        }
        break;
    case 'Mental Focus & Clarity':
        tasks.push({
            id: crypto.randomUUID(),
            type: 'breathing',
            title: 'Focus Breathing',
            instruction: 'Box breathing: Inhale 4s, Hold 4s, Exhale 4s, Hold 4s.',
            duration: 3
        });
        if (numTasks > 1) {
             tasks.push({
                id: crypto.randomUUID(),
                type: 'meditation',
                title: 'Attention Priming',
                instruction: 'Visualize your main goal for today with laser focus.',
                duration: 5
            });
        }
        break;
    case 'Emotional Regulation':
        tasks.push({
            id: crypto.randomUUID(),
            type: 'meditation',
            title: 'Emotional Balance',
            instruction: 'Observe your feelings without judgment.',
            duration: 5
        });
        if (numTasks > 1) {
             tasks.push({
                id: crypto.randomUUID(),
                type: 'affirmation',
                title: 'Self-Compassion',
                content: "I am doing my best and that is enough.",
                instruction: 'Repeat this affirmation.',
                duration: 2
            });
        }
        break;
    case 'Motivation & Intent':
        tasks.push({
            id: crypto.randomUUID(),
            type: 'affirmation',
            title: 'Daily Intention',
            content: "I am ready to grow.",
            instruction: 'Set a clear intention for how you want to show up today.',
            duration: 2
        });
        if (numTasks > 1) {
             tasks.push({
                id: crypto.randomUUID(),
                type: 'journaling',
                title: 'Motivation Journal',
                instruction: 'Write down ONE thing you are excited about.',
                duration: 3
            });
        }
        break;
    case 'Planning & Orientation':
        tasks.push({
            id: crypto.randomUUID(),
            type: 'journaling',
            title: 'Daily Priorities',
            instruction: 'List your top 3 priorities for the day.',
            duration: 3
        });
        if (numTasks > 1) {
             tasks.push({
                id: crypto.randomUUID(),
                type: 'journaling',
                title: 'Schedule Review',
                instruction: 'Review your calendar and identify potential blockers.',
                duration: 3
            });
        }
        break;
    default:
        break;
  }

  // Convert minutes to seconds
  return tasks.map(t => ({ ...t, duration: t.duration * 60 }));
}

// --------------------------------------------------------------------
// NIGHT ROUTINE GENERATOR
// --------------------------------------------------------------------

export function generateNightRoutine(
  longTerm: LongTermWellbeing,
  daily: DailyCheckIn,
  context: RoutineContext
): GeneratedRoutineBlock[] {
  const categories: string[] = [];

  // STEP 1 — SELECT CATEGORIES (2–4 MAX)

  if (longTerm.stress_load >= 60) {
    categories.push('Nervous System Calming');
  }

  if (longTerm.mental_fatigue >= 60) {
    if (!categories.includes('Physical Wind-Down')) categories.push('Physical Wind-Down');
    if (!categories.includes('Sleep Preparation')) categories.push('Sleep Preparation');
  }

  if (longTerm.engagement_level <= 40) {
    // Gentle Reflection & Meaning
    if (!categories.includes('Reflection & Meaning')) categories.push('Reflection & Meaning');
  }

  if (longTerm.negative_thought_patterns >= 50) {
    if (!categories.includes('Emotional Processing')) categories.push('Emotional Processing');
    // Learning Consolidation VERY short - handled in task selection
  }

  // Daily modifiers
  if (daily.calmness_level === 'LOW') {
    // Nervous System Calming FIRST
    if (!categories.includes('Nervous System Calming')) {
      categories.unshift('Nervous System Calming');
    } else {
      const idx = categories.indexOf('Nervous System Calming');
      categories.splice(idx, 1);
      categories.unshift('Nervous System Calming');
    }
  }

  // Never include stimulating tasks (handled by not selecting Activation categories)

  // Ensure defaults
  if (categories.length < 2) {
    if (!categories.includes('Mental Unload')) categories.push('Mental Unload');
  }
  if (categories.length < 2) {
    if (!categories.includes('Sleep Preparation')) categories.push('Sleep Preparation');
  }

  // Cap at 4
  const selectedCategories = categories.slice(0, 4);

  // STEP 2 — SELECT TASKS PER CATEGORY
  let tasks: GeneratedRoutineBlock[] = [];

  for (const cat of selectedCategories) {
    const newTasks = getTasksForNightCategory(cat, context.routine_length, daily, longTerm);
    tasks = [...tasks, ...newTasks];
  }

  // STEP 3 & 4 — ADJUST TASKS (MICRO LEVEL)
  tasks = tasks.map(task => adjustTask(task, daily, 'night'));

  return tasks;
}

function getTasksForNightCategory(
  category: string,
  length: RoutineLength,
  daily: DailyCheckIn,
  longTerm: LongTermWellbeing
): GeneratedRoutineBlock[] {
  const tasks: GeneratedRoutineBlock[] = [];
  const numTasks = length === 'LONG' ? 2 : 1;

  switch (category) {
    case 'Physical Wind-Down':
        tasks.push({
            id: crypto.randomUUID(),
            type: 'movement',
            title: 'Gentle Stretching',
            instruction: 'Slow movements to release tension from the day.',
            duration: 5
        });
        break;
    case 'Nervous System Calming':
        tasks.push({
            id: crypto.randomUUID(),
            type: 'breathing',
            title: '4-7-8 Breathing',
            instruction: 'Inhale 4s, Hold 7s, Exhale 8s. Resets the nervous system.',
            duration: 4
        });
        break;
    case 'Mental Unload':
        tasks.push({
            id: crypto.randomUUID(),
            type: 'journaling',
            title: 'Brain Dump',
            instruction: 'Write down everything on your mind to clear it before sleep.',
            duration: 5
        });
        break;
    case 'Emotional Processing':
        tasks.push({
            id: crypto.randomUUID(),
            type: 'journaling',
            title: 'Emotional Check-in',
            instruction: 'How did you feel today? Acknowledge and release.',
            duration: 5
        });
        break;
    case 'Reflection & Meaning':
        tasks.push({
            id: crypto.randomUUID(),
            type: 'journaling',
            title: 'Gratitude',
            instruction: 'Write 3 things you are grateful for today.',
            duration: 3
        });
        break;
    case 'Sleep Preparation':
        tasks.push({
            id: crypto.randomUUID(),
            type: 'meditation',
            title: 'Sleep Affirmation',
            content: "I have done enough. I can rest now.",
            instruction: 'I am done for the day. I give myself permission to rest.',
            duration: 2
        });
        break;
    case 'Learning Consolidation':
        // STRICT RULES: Mistakes only.
        if (longTerm.negative_thought_patterns >= 50) {
            // Very short
             tasks.push({
                id: crypto.randomUUID(),
                type: 'journaling',
                title: 'Mistake Review',
                instruction: 'Briefly note one thing to improve. Be kind to yourself.',
                duration: 2
            });
        } else {
             tasks.push({
                id: crypto.randomUUID(),
                type: 'journaling',
                title: 'Mistake Review',
                instruction: 'Review today\'s learning gaps. No new content.',
                duration: 5
            });
        }
        break;
  }

  // Convert minutes to seconds
  return tasks.map(t => ({ ...t, duration: t.duration * 60 }));
}

function adjustTask(task: GeneratedRoutineBlock, daily: DailyCheckIn, type: 'morning' | 'night'): GeneratedRoutineBlock {
  const newTask = { ...task };

  // If energy LOW
  if (daily.energy_level === 'LOW') {
    // Reduce duration by 30-50%
    newTask.duration = Math.floor(newTask.duration * 0.6);
    // Prefer audio or guided formats -> handled by UI offering audio if available (we don't have audio assets yet, but instruction can change)
    if (type === 'morning') {
        newTask.instruction += ' Take it easy. Gentle effort.';
    } else {
        newTask.instruction += ' Keep your eyes closed if you like.';
    }
  }

  // If focus LOW (Morning)
  if (type === 'morning' && daily.focus_level === 'LOW') {
    newTask.instruction += ' Follow step-by-step. Don\'t overthink.';
  }

  // If calmness LOW
  if (daily.calmness_level === 'LOW') {
    // Slow pacing
    newTask.instruction = 'Slow down. ' + newTask.instruction;
    // No motivational pressure
    if (newTask.type === 'affirmation') {
        newTask.content = "I am safe. I am calm.";
    }
  }

  // If all HIGH (Morning)
  if (type === 'morning' && daily.energy_level === 'HIGH' && daily.focus_level === 'HIGH' && daily.calmness_level === 'HIGH') {
    // Keep concise
    newTask.instruction += ' Keep it snappy.';
  }

  return newTask;
}