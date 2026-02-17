export interface UserInfo {
  username: string;
  displayName: string;
}

export type DifficultyPreset = 'easy' | 'medium' | 'hard' | 'custom';

export interface DifficultyConfig {
  preset: DifficultyPreset;
  codeLength: number;
  maxGuesses: number;
}

export interface ScoreEntry {
  id: string;
  username: string;
  difficulty: DifficultyPreset;
  codeLength: number;
  maxGuesses: number;
  won: boolean;
  attempts: number;
  durationSeconds: number;
  date: string;
}
