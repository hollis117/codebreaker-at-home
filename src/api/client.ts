import type { UserInfo, ScoreEntry } from '../types/shared';

export async function fetchUser(): Promise<UserInfo> {
  try {
    const res = await fetch('/api/user');
    if (!res.ok) throw new Error();
    return res.json();
  } catch {
    return { username: 'Guest', displayName: 'Guest' };
  }
}

export async function fetchScores(): Promise<ScoreEntry[]> {
  try {
    const res = await fetch('/api/scores');
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function submitScore(data: {
  difficulty: string;
  codeLength: number;
  maxGuesses: number;
  won: boolean;
  attempts: number;
  durationSeconds: number;
}): Promise<void> {
  try {
    const res = await fetch('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      console.warn('Failed to save score:', res.status, await res.text());
    }
  } catch (e) {
    console.warn('Failed to save score (server unreachable):', e);
  }
}
