import {
  createGame,
  submitGuess,
  setGuessDigit,
  clearGuess,
  getGameDurationSeconds,
  getMaxGuesses,
  pauseTimer,
  resumeTimer,
  DIGITS,
  type GameState,
  type Digit,
  type DigitResult,
} from '../games/codebreaker';
import { submitScore } from '../api/client';
import type { DifficultyPreset, DifficultyConfig } from '../types/shared';

let state: GameState;
let selectedSlot = 0;
let currentDifficulty: DifficultyConfig | null = null;
let visibilityHandler: (() => void) | null = null;
let keyboardHandler: ((e: KeyboardEvent) => void) | null = null;
let lastAnimatedGuessIndex = -1;

function setupVisibilityTracking() {
  cleanupVisibilityTracking();
  visibilityHandler = () => {
    if (!state || state.status !== 'playing') return;
    if (document.hidden) {
      state = pauseTimer(state);
    } else {
      state = resumeTimer(state);
    }
  };
  document.addEventListener('visibilitychange', visibilityHandler);
}

function cleanupVisibilityTracking() {
  if (visibilityHandler) {
    document.removeEventListener('visibilitychange', visibilityHandler);
    visibilityHandler = null;
  }
}

function setupKeyboard(container: HTMLElement) {
  cleanupKeyboard();
  keyboardHandler = (e: KeyboardEvent) => {
    if (!state || state.status !== 'playing') return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

    const key = e.key;

    if (/^[0-9]$/.test(key)) {
      const digit = Number(key) as Digit;
      state = setGuessDigit(state, selectedSlot, digit);
      advanceSlot();
      renderBoard(container);
      return;
    }

    if (key === 'Backspace') {
      e.preventDefault();
      if (state.currentGuess[selectedSlot] !== null) {
        state = setGuessDigit(state, selectedSlot, null as unknown as Digit);
        const cg = [...state.currentGuess];
        cg[selectedSlot] = null;
        state = { ...state, currentGuess: cg };
      } else if (selectedSlot > 0) {
        selectedSlot--;
        const cg = [...state.currentGuess];
        cg[selectedSlot] = null;
        state = { ...state, currentGuess: cg };
      }
      renderBoard(container);
      return;
    }

    if (key === 'Enter') {
      if (state.currentGuess.every((d) => d !== null)) {
        doSubmit(container);
      }
      return;
    }

    if (key === 'ArrowLeft' && selectedSlot > 0) {
      selectedSlot--;
      renderBoard(container);
    } else if (key === 'ArrowRight' && selectedSlot < state.codeLength - 1) {
      selectedSlot++;
      renderBoard(container);
    }
  };
  document.addEventListener('keydown', keyboardHandler);
}

function cleanupKeyboard() {
  if (keyboardHandler) {
    document.removeEventListener('keydown', keyboardHandler);
    keyboardHandler = null;
  }
}

function advanceSlot() {
  for (let j = selectedSlot + 1; j < state.codeLength; j++) {
    if (state.currentGuess[j] === null) { selectedSlot = j; return; }
  }
  for (let j = 0; j < state.codeLength; j++) {
    if (state.currentGuess[j] === null) { selectedSlot = j; return; }
  }
}

function doSubmit(container: HTMLElement) {
  state = submitGuess(state);
  lastAnimatedGuessIndex = state.guesses.length - 1;
  selectedSlot = 0;

  if (state.status === 'won' || state.status === 'lost') {
    state = pauseTimer(state);
    cleanupVisibilityTracking();
    cleanupKeyboard();
    submitScore({
      difficulty: currentDifficulty!.preset,
      codeLength: state.codeLength,
      maxGuesses: state.maxGuesses,
      won: state.status === 'won',
      attempts: state.guesses.length,
      durationSeconds: getGameDurationSeconds(state),
    });
  }

  renderBoard(container);
}

function getDifficultyConfig(preset: DifficultyPreset, customLength?: number): DifficultyConfig {
  const lengths: Record<DifficultyPreset, number> = { easy: 3, medium: 4, hard: 5, custom: 4 };
  const codeLength = preset === 'custom' ? (customLength ?? 4) : lengths[preset];
  return { preset, codeLength, maxGuesses: getMaxGuesses(codeLength) };
}

function resultClass(result: DigitResult): string {
  switch (result) {
    case 'correct':
      return 'digit-correct';
    case 'misplaced':
      return 'digit-misplaced';
    case 'wrong':
      return 'digit-wrong';
  }
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function renderDifficultySelector(container: HTMLElement) {
  cleanupKeyboard();
  container.innerHTML = '';

  const wrapper = document.createElement('div');
  wrapper.className = 'cb-wrapper';

  wrapper.innerHTML = `
    <div class="cb-header">
      <a href="#" class="cb-back">&larr; Back to Games</a>
      <h1>Codebreaker</h1>
    </div>
    <div class="cb-difficulty">
      <h2>// SELECT DIFFICULTY</h2>
      <div class="cb-diff-options">
        <button class="cb-diff-btn" data-preset="easy">
          <span class="cb-diff-name">Easy</span>
          <span class="cb-diff-desc">3 digits &middot; 8 attempts</span>
        </button>
        <button class="cb-diff-btn" data-preset="medium">
          <span class="cb-diff-name">Medium</span>
          <span class="cb-diff-desc">4 digits &middot; 10 attempts</span>
        </button>
        <button class="cb-diff-btn" data-preset="hard">
          <span class="cb-diff-name">Hard</span>
          <span class="cb-diff-desc">5 digits &middot; 12 attempts</span>
        </button>
        <button class="cb-diff-btn" data-preset="custom">
          <span class="cb-diff-name">Custom</span>
          <span class="cb-diff-desc">Pick your challenge</span>
        </button>
      </div>
      <div class="cb-custom-config" style="display:none">
        <label class="cb-custom-label">
          Code Length:
          <input type="range" min="3" max="8" value="4" class="cb-custom-slider" />
          <span class="cb-custom-value">4</span>
        </label>
        <p class="cb-custom-info">4 digits &middot; 10 attempts</p>
        <button class="cb-btn cb-btn-submit cb-custom-start">Start Game</button>
      </div>
    </div>
  `;

  for (const btn of wrapper.querySelectorAll<HTMLButtonElement>('.cb-diff-btn')) {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.preset as DifficultyPreset;
      if (preset === 'custom') {
        wrapper.querySelector<HTMLElement>('.cb-custom-config')!.style.display = '';
        return;
      }
      startGame(getDifficultyConfig(preset), container);
    });
  }

  const slider = wrapper.querySelector<HTMLInputElement>('.cb-custom-slider')!;
  const valueDisplay = wrapper.querySelector('.cb-custom-value')!;
  const infoDisplay = wrapper.querySelector('.cb-custom-info')!;

  slider.addEventListener('input', () => {
    const len = Number(slider.value);
    valueDisplay.textContent = String(len);
    infoDisplay.textContent = `${len} digits \u00b7 ${getMaxGuesses(len)} attempts`;
  });

  wrapper.querySelector('.cb-custom-start')!.addEventListener('click', () => {
    startGame(getDifficultyConfig('custom', Number(slider.value)), container);
  });

  container.appendChild(wrapper);
}

function startGame(config: DifficultyConfig, container: HTMLElement) {
  currentDifficulty = config;
  state = createGame(config.codeLength, config.maxGuesses);
  selectedSlot = 0;
  lastAnimatedGuessIndex = -1;
  setupVisibilityTracking();
  setupKeyboard(container);
  renderBoard(container);
}

function renderBoard(container: HTMLElement) {
  container.innerHTML = '';

  const wrapper = document.createElement('div');
  wrapper.className = 'cb-wrapper';

  wrapper.innerHTML = `
    <div class="cb-header">
      <a href="#" class="cb-back">&larr; Back to Games</a>
      <h1>Codebreaker</h1>
    </div>
    <div class="cb-instructions">
      <p>A secret <strong>${state.codeLength}-digit code</strong> has been generated.
      Guess the code &mdash; your digits will be highlighted:</p>
      <div class="cb-legend">
        <span class="legend-item"><span class="legend-box digit-correct">4</span> Correct spot</span>
        <span class="legend-item"><span class="legend-box digit-misplaced">7</span> Wrong spot</span>
        <span class="legend-item"><span class="legend-box digit-wrong">2</span> Not in code</span>
      </div>
      <p>You have <strong>${state.maxGuesses} attempts</strong>. Crack the code!
      <span class="cb-kb-hint">Type digits on your keyboard, or use the buttons below.</span></p>
    </div>
  `;

  const gameArea = document.createElement('div');
  gameArea.className = 'cb-game';

  const guessHistory = document.createElement('div');
  guessHistory.className = 'cb-history';

  for (let i = 0; i < state.guesses.length; i++) {
    const guess = state.guesses[i];
    const row = document.createElement('div');
    row.className = 'cb-guess-row';

    const num = document.createElement('span');
    num.className = 'cb-guess-num';
    num.textContent = `${i + 1}.`;
    row.appendChild(num);

    const digits = document.createElement('div');
    digits.className = 'cb-digits';
    for (let d = 0; d < guess.digits.length; d++) {
      const ed = guess.digits[d];
      const cell = document.createElement('span');
      cell.className = `cb-digit ${resultClass(ed.result)}`;
      cell.textContent = String(ed.digit);
      if (i === lastAnimatedGuessIndex) {
        cell.classList.add('cb-digit-reveal');
        cell.style.animationDelay = `${d * 0.1}s`;
      }
      digits.appendChild(cell);
    }
    row.appendChild(digits);
    guessHistory.appendChild(row);
  }
  gameArea.appendChild(guessHistory);

  if (state.status === 'playing') {
    const currentArea = document.createElement('div');
    currentArea.className = 'cb-current';

    const label = document.createElement('p');
    label.className = 'cb-current-label';
    label.textContent = `Attempt ${state.guesses.length + 1} of ${state.maxGuesses}`;
    currentArea.appendChild(label);

    const slots = document.createElement('div');
    slots.className = 'cb-slots';
    for (let i = 0; i < state.codeLength; i++) {
      const slot = document.createElement('button');
      const hasValue = state.currentGuess[i] !== null;
      slot.className = `cb-slot${i === selectedSlot ? ' cb-slot-selected' : ''}${hasValue ? ' cb-slot-filled' : ''}`;
      slot.textContent = hasValue ? String(state.currentGuess[i]) : '_';
      slot.setAttribute('aria-label', `Slot ${i + 1}: ${hasValue ? state.currentGuess[i] : 'empty'}`);
      slot.addEventListener('click', () => {
        selectedSlot = i;
        renderBoard(container);
      });
      slots.appendChild(slot);
    }
    currentArea.appendChild(slots);

    const pad = document.createElement('div');
    pad.className = 'cb-numpad';
    for (const digit of DIGITS) {
      const btn = document.createElement('button');
      btn.className = 'cb-num-btn';
      btn.textContent = String(digit);
      btn.setAttribute('aria-label', `Pick ${digit}`);
      btn.addEventListener('click', () => {
        state = setGuessDigit(state, selectedSlot, digit);
        advanceSlot();
        renderBoard(container);
      });
      pad.appendChild(btn);
    }
    currentArea.appendChild(pad);

    const actions = document.createElement('div');
    actions.className = 'cb-actions';

    const clearBtn = document.createElement('button');
    clearBtn.className = 'cb-btn cb-btn-clear';
    clearBtn.textContent = 'Clear';
    clearBtn.addEventListener('click', () => {
      state = clearGuess(state);
      selectedSlot = 0;
      renderBoard(container);
    });
    actions.appendChild(clearBtn);

    const submitBtn = document.createElement('button');
    submitBtn.className = 'cb-btn cb-btn-submit';
    submitBtn.textContent = 'Submit Guess';
    submitBtn.disabled = state.currentGuess.some((d) => d === null);
    submitBtn.addEventListener('click', () => {
      doSubmit(container);
    });
    actions.appendChild(submitBtn);

    currentArea.appendChild(actions);
    gameArea.appendChild(currentArea);
  }

  if (state.status === 'won') {
    const duration = getGameDurationSeconds(state);
    const banner = document.createElement('div');
    banner.className = 'cb-banner cb-banner-won cb-banner-reveal';
    banner.innerHTML = `
      <h2>// CODE CRACKED</h2>
      <p>Decrypted in <strong>${state.guesses.length}</strong> attempt${state.guesses.length > 1 ? 's' : ''}
      &middot; ${formatDuration(duration)}</p>
      <div class="cb-banner-actions">
        <button class="cb-btn cb-btn-new">New Code</button>
        <button class="cb-btn cb-btn-clear cb-btn-change-diff">Change Difficulty</button>
      </div>
    `;
    banner.querySelector('.cb-btn-new')!.addEventListener('click', () => {
      startGame(currentDifficulty!, container);
    });
    banner.querySelector('.cb-btn-change-diff')!.addEventListener('click', () => {
      renderDifficultySelector(container);
    });
    gameArea.appendChild(banner);
  } else if (state.status === 'lost') {
    const duration = getGameDurationSeconds(state);
    const secret = state.secret.join('');
    const banner = document.createElement('div');
    banner.className = 'cb-banner cb-banner-lost cb-banner-reveal';
    banner.innerHTML = `
      <h2>// ACCESS DENIED</h2>
      <p>The code was: <strong class="cb-secret-reveal">${secret}</strong>
      &middot; ${formatDuration(duration)}</p>
      <div class="cb-banner-actions">
        <button class="cb-btn cb-btn-new">Try Again</button>
        <button class="cb-btn cb-btn-clear cb-btn-change-diff">Change Difficulty</button>
      </div>
    `;
    banner.querySelector('.cb-btn-new')!.addEventListener('click', () => {
      startGame(currentDifficulty!, container);
    });
    banner.querySelector('.cb-btn-change-diff')!.addEventListener('click', () => {
      renderDifficultySelector(container);
    });
    gameArea.appendChild(banner);
  }

  wrapper.appendChild(gameArea);
  container.appendChild(wrapper);

  lastAnimatedGuessIndex = -1;
}

export function renderCodebreaker(container: HTMLElement) {
  cleanupVisibilityTracking();
  cleanupKeyboard();
  currentDifficulty = null;
  renderDifficultySelector(container);
}
