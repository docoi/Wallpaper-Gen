export enum AppMode {
  HOME = 'HOME',
  ENGINE_A = 'ENGINE_A', // Upload & Convert
  ENGINE_B = 'ENGINE_B', // Generative FX
  VALIDATION = 'VALIDATION' // Test Suite
}

export interface Preset {
  id: string;
  name: string;
  bpm: number;
  description: string;
  prompt: string;
}

export interface GeneratedAsset {
  videoUrl: string;
  posterUrl: string;
  type: 'upload' | 'gen';
  aspectRatio: string;
  uuid: string; // Required for Live Photo pairing
}

export type ProcessingStatus = 'idle' | 'generating_code' | 'rendering_video' | 'complete' | 'error';

export interface ValidationLog {
  id: number;
  test: string;
  status: 'pass' | 'fail' | 'running' | 'pending';
  details: string;
}

// Augment the global AIStudio interface to ensure helper methods are available.
// We avoid redeclaring window.aistudio to prevent type mismatch errors with existing declarations.
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
}