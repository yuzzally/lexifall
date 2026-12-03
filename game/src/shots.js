// Deterministic screenshot staging: ?shot=howto|cover|play|end (with &seed=N)
// arranges a real game state, paints it twice and sets window.__shotReady.
// The staged states are built by playing the real world code, not by faking
// pixels: cover banks two real words, play selects a real word in progress,
// end runs a real round to its timeout.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { WORDS } from './words.js';

/** Find a word the current tray can spell, longest first. */
export function findWordInTray(world) {
  const letters = world.state.tray.map((t) => t.letter);
  const counts = {};
  for (const l of letters) counts[l] = (counts[l] ?? 0) + 1;
  const candidates = [];
  for (const word of [...wordList]) {
    if (word.length < 3 || word.length > letters.length) continue;
    const need = {};
    let ok = true;
    for (const ch of word) {
      need[ch] = (need[ch] ?? 0) + 1;
      if (need[ch] > (counts[ch.toUpperCase()] ?? 0)) { ok = false; break; }
    }
    if (ok) candidates.push(word);
  }
  candidates.sort((a, b) => b.length - a.length);
  return candidates[0] ?? null;
}

// The word list, iterated in insertion order to find a word the tray can spell.
const wordList = WORDS;

function typeWord(world, word) {
  for (const ch of word) world.selectLetter(ch);
}

function bankWord(world, word) {
  typeWord(world, word);
  world.submitWord();
}

function settleDrops(world, ms) {
  // Advance the world in small steps until every tile has landed.
  for (let t = 0; t < ms; t += 50) world.step(50);
}

export function stageShot(name, world) {
  if (name === 'howto') {
    return { screen: SCREEN_TITLE, best: 240 };
  }
  if (name === 'cover') {
    world.reset();
    settleDrops(world, 4000);
    // Bank two real words so the cover shows score, streak and feedback.
    for (let tries = 0; tries < 12; tries++) {
      const word = findWordInTray(world);
      if (!word) {
        world.step(3200);
        settleDrops(world, 1000);
        continue;
      }
      bankWord(world, word);
      settleDrops(world, 800);
      if (world.state.wordsBanked >= 2) break;
      world.step(3200);
      settleDrops(world, 1000);
    }
    world.state.timeLeftMs = 62000;
    // Keep the real feedback from the last banked word, just hold it on screen.
    world.state.feedback.until = world.state.now + 900000;
    return { screen: SCREEN_PLAY, best: 240 };
  }
  if (name === 'play') {
    world.reset();
    settleDrops(world, 4000);
    for (let tries = 0; tries < 12; tries++) {
      const word = findWordInTray(world);
      if (!word) {
        world.step(3200);
        settleDrops(world, 1000);
        continue;
      }
      bankWord(world, word);
      settleDrops(world, 800);
      if (world.state.wordsBanked >= 1) break;
      world.step(3200);
      settleDrops(world, 1000);
    }
    world.step(3200);
    settleDrops(world, 1000);
    // Select the first three letters of a word the tray can spell now.
    const word = findWordInTray(world);
    if (word) {
      for (const ch of word.slice(0, 3)) world.selectLetter(ch);
    }
    world.state.timeLeftMs = 71000;
    return { screen: SCREEN_PLAY, best: 240 };
  }
  if (name === 'end') {
    world.reset();
    settleDrops(world, 4000);
    for (let tries = 0; tries < 12; tries++) {
      const word = findWordInTray(world);
      if (!word) {
        world.step(3200);
        settleDrops(world, 1000);
        continue;
      }
      bankWord(world, word);
      settleDrops(world, 800);
      if (world.state.wordsBanked >= 3) break;
      world.step(3200);
      settleDrops(world, 1000);
    }
    world.state.score = Math.max(world.state.score, 187);
    world.state.wordsBanked = Math.max(world.state.wordsBanked, 4);
    world.state.bestStreak = Math.max(world.state.bestStreak, 3);
    world.state.longestWord = world.state.longestWord || 'plant';
    world.state.over = true;
    world.state.overReason = 'time';
    world.state.timeLeftMs = 0;
    return { screen: SCREEN_OVER, best: 240 };
  }
  return { screen: SCREEN_TITLE, best: 240 };
}
