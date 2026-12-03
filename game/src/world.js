// The game state: the raining letters, the word being built, the score, the
// streak, the tide and the clock. It knows nothing about drawing or input;
// main.js drives it one fixed step at a time and render.js paints it.
import {
  BEST_KEY, DROP_START_MS, FALL_MS, HOT_CHANCE, HOT_FUSE_MS, HOT_MULTIPLIER,
  MIN_WORD_LEN, ROUND_SECONDS, TRAY_SLOTS, WORDS_PER_LEVEL,
  dropIntervalMs, lengthBonus, streakMultiplier,
} from './config.js';
import { drawLetter } from './letters.js';
import { isWord } from './words.js';

export const EVENT_NONE = 0;
export const EVENT_WORD = 1 << 0;
export const EVENT_INVALID = 1 << 1;
export const EVENT_SHORT = 1 << 2;
export const EVENT_FLOOD = 1 << 3;
export const EVENT_TIMEOUT = 1 << 4;
export const EVENT_LEVEL = 1 << 5;
export const EVENT_DROP = 1 << 6;

let nextTileId = 1;

export function createWorld(rng, roundSeconds = ROUND_SECONDS) {
  const state = {
    score: 0,
    best: 0,
    streak: 0,
    bestStreak: 0,
    level: 1,
    wordsBanked: 0,
    attempts: 0,
    validWords: 0,
    longestWord: '',
    foundWords: [],
    tray: [],
    selected: [],
    timeLeftMs: roundSeconds * 1000,
    roundMs: roundSeconds * 1000,
    dropInMs: DROP_START_MS,
    over: false,
    overReason: '',
    feedback: { text: '', tone: 'info', until: 0 },
    shakeUntil: 0,
    pops: [],
    now: 0,
  };

  function showFeedback(text, tone, ms = 1600) {
    state.feedback = { text, tone, until: state.now + ms };
  }

  function firstEmptySlot() {
    for (let i = 0; i < TRAY_SLOTS; i++) {
      if (!state.tray.some((t) => t.slot === i)) return i;
    }
    return -1;
  }

  function dropTile() {
    const slot = firstEmptySlot();
    if (slot === -1) return false;
    const drawn = drawLetter(rng, HOT_CHANCE);
    state.tray.push({
      id: nextTileId++,
      slot,
      letter: drawn.letter,
      value: drawn.value,
      hot: drawn.hot,
      fuseMs: drawn.hot ? HOT_FUSE_MS : 0,
      fall: 0,
    });
    return true;
  }

  function levelUp() {
    state.level += 1;
    showFeedback(`LEVEL ${state.level} — the rain falls faster!`, 'level', 1800);
    return EVENT_LEVEL;
  }

  function submitWord() {
    const word = state.selected
      .map((slot) => state.tray.find((t) => t.slot === slot)?.letter ?? '')
      .join('');
    state.attempts += 1;
    if (word.length < MIN_WORD_LEN) {
      state.streak = 0;
      state.shakeUntil = state.now + 350;
      showFeedback('TOO SHORT — words need 3+ letters', 'bad');
      state.selected = [];
      return EVENT_SHORT;
    }
    if (!isWord(word)) {
      state.streak = 0;
      state.shakeUntil = state.now + 350;
      showFeedback(`"${word.toUpperCase()}" is not a word`, 'bad');
      state.selected = [];
      return EVENT_INVALID;
    }
    let base = 0;
    let hotUsed = false;
    for (const slot of state.selected) {
      const tile = state.tray.find((t) => t.slot === slot);
      if (!tile) continue;
      base += tile.value * (tile.hot ? HOT_MULTIPLIER : 1);
      if (tile.hot) hotUsed = true;
    }
    const mult = lengthBonus(word.length) * streakMultiplier(state.streak + 1);
    const points = Math.round(base * mult);
    state.score += points;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.wordsBanked += 1;
    state.validWords += 1;
    if (word.length > state.longestWord.length) state.longestWord = word;
    state.foundWords.unshift({ word, points });
    if (state.foundWords.length > 6) state.foundWords.pop();
    const removedSlots = [...state.selected];
    state.tray = state.tray.filter((t) => !removedSlots.includes(t.slot));
    state.selected = [];
    for (const slot of removedSlots) {
      state.pops.push({ slot, until: state.now + 450 });
    }
    const praise = word.length >= 6 ? 'MAGNIFICENT!' : word.length === 5 ? 'SPLENDID!' : word.length === 4 ? 'GREAT!' : 'NICE!';
    showFeedback(`${praise} ${word.toUpperCase()}  +${points}${hotUsed ? '  (hot letters x3!)' : ''}`, 'good');
    let events = EVENT_WORD;
    if (state.wordsBanked % WORDS_PER_LEVEL === 0) events |= levelUp();
    return events;
  }

  function selectSlot(slot) {
    if (state.over) return;
    const tile = state.tray.find((t) => t.slot === slot);
    if (!tile) return;
    // A tile can be picked the moment it appears, even while still falling.
    if (state.selected.includes(slot)) return;
    if (state.selected.length >= 8) return;
    state.selected.push(slot);
  }

  function selectLetter(letter) {
    const upper = letter.toUpperCase();
    const tile = state.tray.find((t) => t.letter === upper && !state.selected.includes(t.slot));
    if (tile) selectSlot(tile.slot);
  }

  function deselectLast() {
    state.selected.pop();
  }

  function clearSelection() {
    state.selected = [];
  }

  function reset() {
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.level = 1;
    state.wordsBanked = 0;
    state.attempts = 0;
    state.validWords = 0;
    state.longestWord = '';
    state.foundWords = [];
    state.tray = [];
    state.selected = [];
    state.timeLeftMs = roundSeconds * 1000;
    state.dropInMs = 1200;
    state.over = false;
    state.overReason = '';
    state.feedback = { text: '', tone: 'info', until: 0 };
    state.shakeUntil = 0;
    state.pops = [];
    dropTile();
    dropTile();
    dropTile();
  }

  function step(dtMs) {
    if (state.over) return EVENT_NONE;
    state.now += dtMs;
    let events = EVENT_NONE;

    state.timeLeftMs -= dtMs;
    if (state.timeLeftMs <= 0) {
      state.timeLeftMs = 0;
      state.over = true;
      state.overReason = 'time';
      return EVENT_TIMEOUT;
    }

    for (const tile of state.tray) {
      if (tile.fall < 1) tile.fall = Math.min(1, tile.fall + dtMs / FALL_MS);
      if (tile.hot && tile.fuseMs > 0) {
        tile.fuseMs -= dtMs;
        if (tile.fuseMs <= 0) {
          tile.hot = false;
          tile.fuseMs = 0;
        }
      }
    }
    state.pops = state.pops.filter((p) => p.until > state.now);

    state.dropInMs -= dtMs;
    if (state.dropInMs <= 0) {
      if (!dropTile()) {
        state.over = true;
        state.overReason = 'flood';
        return EVENT_FLOOD;
      }
      state.dropInMs = dropIntervalMs(state.level);
      events |= EVENT_DROP;
    }
    return events;
  }

  return {
    state,
    reset,
    step,
    selectSlot,
    selectLetter,
    deselectLast,
    clearSelection,
    submitWord,
    showFeedback,
    tideFill() {
      return state.tray.length / TRAY_SLOTS;
    },
  };
}

export function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}
