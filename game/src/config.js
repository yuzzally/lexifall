// LEXIFALL tuning: every number the game balances on lives here.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const ROUND_SECONDS = 90;
export const TRAY_SLOTS = 8;
export const MIN_WORD_LEN = 3;

export const DROP_START_MS = 3000;
export const DROP_MIN_MS = 1400;
export const DROP_STEP_MS = 250;
export const WORDS_PER_LEVEL = 4;

export const FALL_MS = 650;
export const HOT_CHANCE = 0.16;
export const HOT_FUSE_MS = 12000;
export const HOT_MULTIPLIER = 3;

export const BEST_KEY = 'lexifall.best';

// Fixed simulation step: the world advances in 1/60 s slices.
export const STEP = 1 / 60;

// Length bonus on a banked word, by word length.
export function lengthBonus(len) {
  if (len <= 3) return 1;
  if (len === 4) return 1.5;
  if (len === 5) return 2;
  if (len === 6) return 2.5;
  return 3;
}

// Streak multiplier: +10% per word in a row, capped at double.
export function streakMultiplier(streak) {
  return Math.min(2, 1 + 0.1 * Math.max(0, streak - 1));
}

// How often a new letter drops, by level.
export function dropIntervalMs(level) {
  return Math.max(DROP_MIN_MS, DROP_START_MS - (level - 1) * DROP_STEP_MS);
}
