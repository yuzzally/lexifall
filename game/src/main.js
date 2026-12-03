// Boot and the one loop: input is drained every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and game over.
//
// ?seed=N fixes the rain of letters. ?round=N sets the round length in seconds
// (90 by default). ?shot=howto|cover|play|end stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, ROUND_SECONDS, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_FLOOD, EVENT_INVALID, EVENT_SHORT, EVENT_TIMEOUT, EVENT_WORD,
  createWorld, readBest, saveBest,
} from './world.js';
import {
  ACTION_BACKSPACE, ACTION_CLEAR, ACTION_CONFIRM, ACTION_PAUSE, createInput,
} from './input.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
  createRenderer, hitButton, hitTraySlot,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const roundParam = Number.parseInt(params.get('round') ?? '', 10);
const roundSeconds = Number.isInteger(roundParam) && roundParam > 0 ? roundParam : ROUND_SECONDS;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed), roundSeconds);
const renderer = createRenderer(canvas);
let screen = SCREEN_TITLE;

function runShot(name) {
  const scene = stageShot(name, world);
  world.state.best = scene.best;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, performance.now());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    world.state.best = best;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Bank words to drain the tide.');
  }

  function endGame(reason) {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    world.state.best = best;
    announce(reason === 'flood'
      ? `The tide flooded the game. Score ${world.state.score}. Best ${best}.`
      : `Time is up. Score ${world.state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      else if (screen === SCREEN_PLAY) submitCurrentWord();
    }
    if (actions & ACTION_BACKSPACE && screen === SCREEN_PLAY) world.deselectLast();
    if (actions & ACTION_CLEAR && screen === SCREEN_PLAY) world.clearSelection();
  }

  function submitCurrentWord() {
    const events = world.submitWord();
    if (events & EVENT_WORD) {
      announce(`Banked a word. Score ${world.state.score}. Streak ${world.state.streak}.`);
    } else if (events & EVENT_INVALID) {
      announce('Not a word. Streak lost.');
    } else if (events & EVENT_SHORT) {
      announce('Too short. Words need three letters.');
    }
  }

  function handleKeys() {
    for (const key of input.takeKeys()) {
      if (screen === SCREEN_PLAY) world.selectLetter(key);
    }
  }

  function handleClicks() {
    for (const point of input.takeClicks()) {
      if (screen === SCREEN_PLAY) {
        const button = hitButton(SCREEN_PLAY, point);
        if (button === 'submit') {
          submitCurrentWord();
          continue;
        }
        if (button === 'clear') {
          world.clearSelection();
          continue;
        }
        if (button === 'pause') {
          screen = SCREEN_PAUSED;
          announce('Paused.');
          continue;
        }
        const slot = hitTraySlot(point);
        if (slot >= 0) world.selectSlot(slot);
      } else if (screen === SCREEN_TITLE) {
        if (hitButton(SCREEN_TITLE, point) === 'play') startGame();
      } else if (screen === SCREEN_OVER) {
        if (hitButton(SCREEN_OVER, point) === 'again') startGame();
      } else if (screen === SCREEN_PAUSED) {
        if (hitButton(SCREEN_PAUSED, point) === 'resume') screen = SCREEN_PLAY;
      }
    }
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    const events = world.step(STEP * 1000);
    if (events & EVENT_TIMEOUT) endGame('time');
    else if (events & EVENT_FLOOD) endGame('flood');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleKeys();
    handleClicks();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, now);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('LEXIFALL. Press Space or click to start.');
  requestAnimationFrame(frame);
}

// A small handle for scripted playtests: the world and the current screen.
window.__lexifall = { world, screen: () => screen };

if (shot) runShot(shot);
else runGame();
