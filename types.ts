export enum AppState {
  IDLE = 'IDLE',
  INITIALIZING = 'INITIALIZING',
  WARMUP = 'WARMUP',
  WORK = 'WORK',
  REST = 'REST',
  COMPLETE = 'COMPLETE'
}

export interface TimerConfig {
  warmupSeconds: number;
  workSeconds: number;
  restSeconds: number;
  totalSets: number;
}

export interface AudioQueueItem {
  audioBuffer: AudioBuffer;
  priority: number; // Higher plays first
}
