import { TimerConfig } from './types';

export const WORKOUT_CONFIG: TimerConfig = {
  warmupSeconds: 20,
  workSeconds: 60,
  restSeconds: 20,
  totalSets: 10,
};

// Tactical Green Palette
export const COLORS = {
  primary: '#00ff41',
  dim: '#003b00',
  alert: '#ff3333',
  bg: '#050505',
  panel: '#0a0a0a'
};

export const GEMINI_MODEL_TTS = 'gemini-2.5-flash-preview-tts';
export const GEMINI_MODEL_TEXT = 'gemini-3-flash-preview';

export const SYSTEM_INSTRUCTION_PUMP = `
You are a hardcore, elite military drill sergeant (female). 
Your job is to motivate a soldier about to start a grueling plank workout.
Keep it short (under 2 sentences), intense, and authorized. 
Use military jargon. No markdown.
`;

export const SYSTEM_INSTRUCTION_REST = `
You are a military drill sergeant.
Tell the soldier to recover briefly. 
Keep it very short (1 sentence). 
Mention breathing or shaking it off.
`;
