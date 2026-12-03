// Keyboard and mouse input: every press and click lands in a queue that main.js
// drains once a frame, so a fast typist never loses a letter between frames.
import { VIEW_H, VIEW_W } from './config.js';

export const ACTION_CONFIRM = 1 << 0;
export const ACTION_BACKSPACE = 1 << 1;
export const ACTION_CLEAR = 1 << 2;
export const ACTION_PAUSE = 1 << 3;

export function createInput(canvas) {
  const keys = [];
  const clicks = [];
  const actions = [];

  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW_W,
      y: ((clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(canvasPoint(event.clientX, event.clientY));
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key === 'Enter' || key === ' ') {
      actions.push(ACTION_CONFIRM);
      event.preventDefault();
    } else if (key === 'Backspace') {
      actions.push(ACTION_BACKSPACE);
      event.preventDefault();
    } else if (key === 'Escape') {
      actions.push(ACTION_CLEAR);
    } else if (key === 'p' || key === 'P') {
      actions.push(ACTION_PAUSE);
    } else if (/^[a-zA-Z]$/.test(key)) {
      keys.push(key.toLowerCase());
    }
  });

  return {
    takeKeys() {
      return keys.splice(0, keys.length);
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    takeActions() {
      let flags = 0;
      for (const a of actions.splice(0, actions.length)) flags |= a;
      return flags;
    },
  };
}
