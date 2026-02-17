export type Digit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export const DIGITS: Digit[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function getMaxGuesses(codeLength: number): number {
  return codeLength * 2 + 2;
}

export type DigitResult = 'correct' | 'misplaced' | 'wrong';

export interface EvaluatedDigit {
  digit: Digit;
  result: DigitResult;
}

export interface Guess {
  digits: EvaluatedDigit[];
}

export interface GameState {
  codeLength: number;
  maxGuesses: number;
  secret: Digit[];
  guesses: Guess[];
  currentGuess: (Digit | null)[];
  status: 'playing' | 'won' | 'lost';
  elapsedMs: number;
  lastResumedAt: number;
}

function generateSecret(codeLength: number): Digit[] {
  const secret: Digit[] = [];
  for (let i = 0; i < codeLength; i++) {
    secret.push(DIGITS[Math.floor(Math.random() * DIGITS.length)]);
  }
  return secret;
}

export function createGame(codeLength: number, maxGuesses?: number): GameState {
  const mg = maxGuesses ?? getMaxGuesses(codeLength);
  return {
    codeLength,
    maxGuesses: mg,
    secret: generateSecret(codeLength),
    guesses: [],
    currentGuess: Array(codeLength).fill(null),
    status: 'playing',
    elapsedMs: 0,
    lastResumedAt: Date.now(),
  };
}

export function evaluateGuess(secret: Digit[], guess: Digit[]): EvaluatedDigit[] {
  const len = secret.length;
  const results: DigitResult[] = new Array(len).fill('wrong');
  const secretUsed: boolean[] = new Array(len).fill(false);
  const guessUsed: boolean[] = new Array(len).fill(false);

  for (let i = 0; i < len; i++) {
    if (guess[i] === secret[i]) {
      results[i] = 'correct';
      secretUsed[i] = true;
      guessUsed[i] = true;
    }
  }

  for (let i = 0; i < len; i++) {
    if (guessUsed[i]) continue;
    for (let j = 0; j < len; j++) {
      if (secretUsed[j]) continue;
      if (guess[i] === secret[j]) {
        results[i] = 'misplaced';
        secretUsed[j] = true;
        break;
      }
    }
  }

  return guess.map((digit, i) => ({ digit, result: results[i] }));
}

export function submitGuess(state: GameState): GameState {
  if (state.status !== 'playing') return state;
  if (state.currentGuess.some((d) => d === null)) return state;

  const guess = state.currentGuess as Digit[];
  const evaluated = evaluateGuess(state.secret, guess);
  const guesses = [...state.guesses, { digits: evaluated }];

  let status: GameState['status'] = 'playing';
  if (evaluated.every((d) => d.result === 'correct')) {
    status = 'won';
  } else if (guesses.length >= state.maxGuesses) {
    status = 'lost';
  }

  return {
    ...state,
    guesses,
    currentGuess: Array(state.codeLength).fill(null),
    status,
  };
}

export function setGuessDigit(
  state: GameState,
  position: number,
  digit: Digit
): GameState {
  if (state.status !== 'playing') return state;
  const currentGuess = [...state.currentGuess];
  currentGuess[position] = digit;
  return { ...state, currentGuess };
}

export function clearGuess(state: GameState): GameState {
  if (state.status !== 'playing') return state;
  return { ...state, currentGuess: Array(state.codeLength).fill(null) };
}

export function pauseTimer(state: GameState): GameState {
  if (state.status !== 'playing') return state;
  const now = Date.now();
  return {
    ...state,
    elapsedMs: state.elapsedMs + (now - state.lastResumedAt),
    lastResumedAt: 0,
  };
}

export function resumeTimer(state: GameState): GameState {
  if (state.status !== 'playing') return state;
  return { ...state, lastResumedAt: Date.now() };
}

export function getGameDurationSeconds(state: GameState): number {
  let total = state.elapsedMs;
  if (state.lastResumedAt > 0) {
    total += Date.now() - state.lastResumedAt;
  }
  return Math.round(total / 1000);
}
