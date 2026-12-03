// The renderer: one canvas, every screen painted from the world state.
// Layout is fixed at 1280x720 and the page scales it to the window, so a
// screenshot always shows the same frame the player sees.
import { TRAY_SLOTS, VIEW_H, VIEW_W } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const FONT = "'Segoe UI', system-ui, Arial, sans-serif";

const INK = '#eef4fb';
const DIM = '#9fb3c8';
const PANEL = '#16283e';
const PANEL_EDGE = '#2b4763';
const TILE = '#fdf6e3';
const TILE_INK = '#1c2b3a';
const HOT = '#f5b301';
const GOOD = '#4ade80';
const BAD = '#f87171';
const ACCENT = '#38bdf8';
const GOLD = '#fbbf24';

const TRAY_X0 = 272;
const TRAY_Y = 556;
const SLOT = 76;
const SLOT_GAP = 8;
const WORD_BAR = { x: 360, y: 462, w: 560, h: 74 };
const LEFT_X = 16;
const LEFT_W = 180;
const RIGHT_X = 1012;
const RIGHT_W = 252;

export function slotRect(i) {
  return { x: TRAY_X0 + i * (SLOT + SLOT_GAP), y: TRAY_Y, w: SLOT, h: SLOT };
}

export function wordBarRect() {
  return WORD_BAR;
}

export function buttonRects(screen) {
  if (screen === SCREEN_TITLE) {
    return { play: { x: 490, y: 596, w: 300, h: 64 } };
  }
  if (screen === SCREEN_PLAY) {
    return {
      submit: { x: 500, y: 652, w: 140, h: 46 },
      clear: { x: 660, y: 652, w: 140, h: 46 },
      pause: { x: 1212, y: 12, w: 52, h: 40 },
    };
  }
  if (screen === SCREEN_OVER) {
    return { again: { x: 490, y: 596, w: 300, h: 64 } };
  }
  if (screen === SCREEN_PAUSED) {
    return { resume: { x: 490, y: 420, w: 300, h: 64 } };
  }
  return {};
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

export function hitButton(screen, point) {
  const rects = buttonRects(screen);
  for (const [name, rect] of Object.entries(rects)) {
    if (inside(point, rect)) return name;
  }
  return null;
}

export function hitTraySlot(point) {
  for (let i = 0; i < TRAY_SLOTS; i++) {
    if (inside(point, slotRect(i))) return i;
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxW, lineH, size, color, weight = 400) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const words = str.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineH;
    } else {
      line = trial;
    }
  }
  ctx.fillText(line, x, cy);
  return cy + lineH;
}

function panel(ctx, x, y, w, h, fill = PANEL, edge = PANEL_EDGE) {
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawButton(ctx, rect, label, fill, ink = '#0b1522') {
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, 22, ink, 800, 'center');
}

function easeOut(t) {
  return 1 - (1 - t) * (1 - t) * (1 - t);
}

function drawTile(ctx, x, y, size, tile, selectedOrder, now) {
  const lift = selectedOrder >= 0 ? -14 : 0;
  roundRect(ctx, x, y + lift, size, size, 12);
  ctx.fillStyle = tile.hot ? HOT : TILE;
  ctx.fill();
  ctx.strokeStyle = selectedOrder >= 0 ? GOOD : tile.hot ? '#b45309' : '#c9b98a';
  ctx.lineWidth = selectedOrder >= 0 ? 4 : 2;
  ctx.stroke();
  const cx = x + size / 2;
  text(ctx, tile.letter, cx, y + lift + size / 2 - 4, 40, tile.hot ? '#3a2503' : TILE_INK, 800, 'center');
  text(ctx, String(tile.value), x + size - 12, y + lift + size - 14, 15, tile.hot ? '#3a2503' : '#7a6a45', 700, 'right');
  if (selectedOrder >= 0) {
    ctx.beginPath();
    ctx.arc(x + size - 8, y + lift + 8, 13, 0, Math.PI * 2);
    ctx.fillStyle = GOOD;
    ctx.fill();
    text(ctx, String(selectedOrder + 1), x + size - 8, y + lift + 9, 15, '#0b1522', 800, 'center');
  }
  if (tile.hot && tile.fuseMs > 0) {
    const frac = Math.max(0, tile.fuseMs / 12000);
    ctx.beginPath();
    ctx.arc(cx, y + lift + size / 2, size / 2 + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
    ctx.strokeStyle = frac < 0.25 ? BAD : '#fff7d6';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
}

function drawBackground(ctx, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#0e1a2b');
  grad.addColorStop(0.55, '#12283f');
  grad.addColorStop(1, '#0a1626');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(56,189,248,0.05)';
  for (let i = 0; i < 6; i++) {
    const x = 120 + i * 210;
    const y = ((now / 40 + i * 130) % 760) - 40;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHud(ctx, state, best, screen) {
  ctx.fillStyle = '#0b1522';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = PANEL_EDGE;
  ctx.fillRect(0, 64, VIEW_W, 2);
  text(ctx, 'LEXIFALL', 24, 33, 30, GOLD, 800);
  text(ctx, 'letters rain · words lift you', 196, 36, 14, DIM, 400);
  text(ctx, 'SCORE', 470, 20, 13, DIM, 700, 'center');
  text(ctx, String(state.score), 470, 46, 30, INK, 800, 'center');
  text(ctx, 'BEST', 580, 20, 13, DIM, 700, 'center');
  text(ctx, String(Math.max(best, state.score)), 580, 46, 24, INK, 800, 'center');
  const streakColor = state.streak >= 3 ? '#fb923c' : DIM;
  text(ctx, 'STREAK', 690, 20, 13, DIM, 700, 'center');
  text(ctx, state.streak > 0 ? `x${state.streak}` : '—', 690, 46, 24, streakColor, 800, 'center');
  text(ctx, 'LEVEL', 800, 20, 13, DIM, 700, 'center');
  text(ctx, String(state.level), 800, 46, 24, INK, 800, 'center');
  const secs = Math.ceil(state.timeLeftMs / 1000);
  const mm = Math.floor(secs / 60);
  const ss = String(secs % 60).padStart(2, '0');
  const timeColor = secs <= 15 ? BAD : INK;
  text(ctx, 'TIME', 920, 20, 13, DIM, 700, 'center');
  text(ctx, `${mm}:${ss}`, 920, 46, 30, timeColor, 800, 'center');
  const frac = Math.max(0, state.timeLeftMs / (state.roundMs || 90 * 1000));
  ctx.fillStyle = '#1e3a52';
  ctx.fillRect(1000, 24, 190, 10);
  ctx.fillStyle = secs <= 15 ? BAD : ACCENT;
  ctx.fillRect(1000, 24, 190 * frac, 10);
  if (screen === SCREEN_PLAY) {
    drawButton(ctx, { x: 1212, y: 12, w: 52, h: 40 }, 'II', '#1e3a52', INK);
  }
}

function drawTidePanel(ctx, state) {
  panel(ctx, LEFT_X, 84, LEFT_W, 340);
  text(ctx, 'THE TIDE', LEFT_X + 16, 108, 16, INK, 800);
  const meter = { x: LEFT_X + 24, y: 128, w: 44, h: 240 };
  roundRect(ctx, meter.x, meter.y, meter.w, meter.h, 10);
  ctx.fillStyle = '#0b1522';
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  const fill = state.tray.length / TRAY_SLOTS;
  const waterH = meter.h * fill;
  if (waterH > 2) {
    roundRect(ctx, meter.x + 3, meter.y + meter.h - waterH + 3, meter.w - 6, waterH - 6, 8);
    ctx.fillStyle = fill >= 0.875 ? '#ef4444' : fill >= 0.5 ? '#38bdf8' : '#2563eb';
    ctx.fill();
  }
  text(ctx, `${state.tray.length}/8`, meter.x + meter.w / 2, meter.y + meter.h + 20, 15, INK, 800, 'center');
  wrapText(ctx, 'Every drop raises the tide. A full tray floods — bank words to drain it.', meter.x + meter.w + 14, 150, 84, 19, 13, DIM);
  text(ctx, 'WORDS BANKED', LEFT_X + 16, 448, 16, INK, 800);
  if (state.foundWords.length === 0) {
    text(ctx, 'No words yet.', LEFT_X + 16, 480, 14, DIM, 400);
    text(ctx, 'Bank your first word', LEFT_X + 16, 502, 14, DIM, 400);
    text(ctx, 'to start the list.', LEFT_X + 16, 524, 14, DIM, 400);
  } else {
    state.foundWords.slice(0, 6).forEach((entry, i) => {
      const y = 478 + i * 26;
      text(ctx, entry.word.toUpperCase(), LEFT_X + 16, y, 17, INK, 700);
      text(ctx, `+${entry.points}`, LEFT_X + LEFT_W - 16, y, 15, GOOD, 700, 'right');
    });
  }
  panel(ctx, LEFT_X, 640, LEFT_W, 64);
  text(ctx, `WORDS  ${state.wordsBanked}`, LEFT_X + 90, 664, 16, INK, 800, 'center');
  text(ctx, `BEST STREAK  ${state.bestStreak}`, LEFT_X + 90, 688, 13, DIM, 700, 'center');
}

function drawHowToPanel(ctx) {
  panel(ctx, RIGHT_X, 84, RIGHT_W, 556);
  text(ctx, 'HOW TO PLAY', RIGHT_X + 16, 110, 17, GOLD, 800);
  let y = wrapText(ctx, 'THE TWIST: letters rain in and the tide keeps rising. Words are the only pump — bank a word to drain the tide.', RIGHT_X + 16, 140, RIGHT_W - 32, 20, 14, INK, 700);
  y += 8;
  ctx.fillStyle = PANEL_EDGE;
  ctx.fillRect(RIGHT_X + 16, y, RIGHT_W - 32, 2);
  y += 18;
  const lines = [
    ['Tap letters or type them', 'to build a word.'],
    ['ENTER banks the word.', '3+ letters, real words only.'],
    ['Longer words pay more.', 'Streaks multiply the score.'],
    ['Gold letters are HOT: x3', 'points, but cool in 12s.'],
    ['Full tray = flood.', 'Game over. 90 seconds a round.'],
  ];
  for (const [a, b] of lines) {
    ctx.beginPath();
    ctx.arc(RIGHT_X + 22, y - 4, 4, 0, Math.PI * 2);
    ctx.fillStyle = ACCENT;
    ctx.fill();
    text(ctx, a, RIGHT_X + 34, y, 14, INK, 600);
    text(ctx, b, RIGHT_X + 34, y + 17, 14, DIM, 400);
    y += 44;
  }
  y += 6;
  ctx.fillStyle = PANEL_EDGE;
  ctx.fillRect(RIGHT_X + 16, y, RIGHT_W - 32, 2);
  y += 22;
  text(ctx, 'CONTROLS', RIGHT_X + 16, y, 15, GOLD, 800);
  y += 24;
  const controls = [
    'A–Z / click tiles — pick letters',
    'ENTER — bank the word',
    'Backspace — undo a letter',
    'Esc — clear the word',
    'P — pause · Space — start',
  ];
  for (const line of controls) {
    text(ctx, line, RIGHT_X + 16, y, 13, DIM, 400);
    y += 20;
  }
}

function drawTray(ctx, state, now) {
  for (let i = 0; i < TRAY_SLOTS; i++) {
    const rect = slotRect(i);
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  for (const tile of state.tray) {
    const rect = slotRect(tile.slot);
    const order = state.selected.indexOf(tile.slot);
    const y = -80 + (rect.y + 80) * easeOut(Math.min(1, tile.fall));
    drawTile(ctx, rect.x, y, SLOT, tile, order, now);
  }
  for (const pop of state.pops) {
    const rect = slotRect(pop.slot);
    const left = Math.max(0, pop.until - state.now);
    const frac = 1 - left / 450;
    ctx.beginPath();
    ctx.arc(rect.x + SLOT / 2, rect.y + SLOT / 2, 20 + frac * 34, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(74,222,128,${1 - frac})`;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
}

function drawWordBar(ctx, state, now) {
  const rect = WORD_BAR;
  let shakeX = 0;
  if (state.now < state.shakeUntil) {
    shakeX = Math.sin(state.now / 28) * 7;
  }
  roundRect(ctx, rect.x + shakeX, rect.y, rect.w, rect.h, 14);
  ctx.fillStyle = '#0b1522';
  ctx.fill();
  ctx.strokeStyle = state.selected.length > 0 ? GOOD : PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  const word = state.selected
    .map((slot) => state.tray.find((t) => t.slot === slot)?.letter ?? '')
    .join('');
  if (word) {
    text(ctx, word.toUpperCase(), rect.x + rect.w / 2 + shakeX, rect.y + rect.h / 2, 38, INK, 800, 'center');
  } else {
    text(ctx, 'type or tap letters to build a word…', rect.x + rect.w / 2, rect.y + rect.h / 2, 17, DIM, 400, 'center');
  }
  text(ctx, 'YOUR WORD', rect.x + 14, rect.y - 14, 13, DIM, 700);
}

function drawFeedback(ctx, state, now) {
  if (!state.feedback.text || state.now >= state.feedback.until) return;
  const age = state.feedback.until - state.now;
  const total = 1600;
  const born = total - age;
  const scale = born < 160 ? 1 + (1 - born / 160) * 0.18 : 1;
  const color = state.feedback.tone === 'good' ? GOOD : state.feedback.tone === 'bad' ? BAD : state.feedback.tone === 'level' ? GOLD : INK;
  ctx.save();
  ctx.translate(VIEW_W / 2, 330);
  ctx.scale(scale, scale);
  ctx.font = `800 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(state.feedback.text).width + 56;
  roundRect(ctx, -w / 2, -34, w, 68, 16);
  ctx.fillStyle = 'rgba(11,21,34,0.92)';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(state.feedback.text, 0, 2);
  ctx.restore();
}

function drawPlay(ctx, state, best, now) {
  drawBackground(ctx, now);
  drawHud(ctx, state, best, SCREEN_PLAY);
  drawTidePanel(ctx, state);
  drawHowToPanel(ctx);
  drawTray(ctx, state, now);
  drawWordBar(ctx, state, now);
  drawFeedback(ctx, state, now);
  const rects = buttonRects(SCREEN_PLAY);
  drawButton(ctx, rects.submit, 'BANK IT', GOOD);
  drawButton(ctx, rects.clear, 'CLEAR', '#334155', INK);
}

function drawTitle(ctx, state, best, now) {
  drawBackground(ctx, now);
  const deco = ['L', 'E', 'X', 'I', 'F', 'A', 'L', 'L', 'W', 'O', 'R', 'D'];
  deco.forEach((letter, i) => {
    const x = 90 + i * 100;
    const y = ((now / 55 + i * 97) % 780) - 60;
    ctx.globalAlpha = 0.16;
    roundRect(ctx, x, y, 52, 52, 10);
    ctx.fillStyle = TILE;
    ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, letter, x + 26, y + 28, 30, TILE_INK, 800, 'center');
  });
  text(ctx, 'LEXIFALL', VIEW_W / 2, 118, 92, GOLD, 800, 'center');
  text(ctx, 'Letters rain. Words lift you.', VIEW_W / 2, 178, 26, INK, 600, 'center');
  panel(ctx, 290, 208, 700, 74, '#1a2f0a', '#4ade80');
  wrapText(ctx, 'THE TWIST: letters fall like rain and the tide keeps rising. The only pump is a word — bank words to drain the tide before it floods.', 314, 232, 652, 22, 15, INK, 700);
  panel(ctx, 190, 302, 440, 268);
  text(ctx, 'HOW TO PLAY', 214, 330, 18, GOLD, 800);
  const rules = [
    'Letters rain into the 8-slot tray.',
    'Tap or type letters to build a word.',
    'ENTER banks it: 3+ letters, real words.',
    'Longer words pay more; streaks multiply.',
    'Gold letters are HOT: worth x3 for 12s.',
    'A full tray floods. 90 seconds a round.',
  ];
  rules.forEach((line, i) => {
    ctx.beginPath();
    ctx.arc(222, 360 + i * 32, 4, 0, Math.PI * 2);
    ctx.fillStyle = ACCENT;
    ctx.fill();
    text(ctx, line, 236, 360 + i * 32, 15, INK, 400);
  });
  panel(ctx, 650, 302, 440, 268);
  text(ctx, 'CONTROLS', 674, 330, 18, GOLD, 800);
  const controls = [
    ['A–Z keys', 'pick a letter from the tray'],
    ['Click a tile', 'same as typing its letter'],
    ['ENTER / BANK IT', 'bank the word for points'],
    ['Backspace', 'undo the last letter'],
    ['Esc', 'clear the word'],
    ['P', 'pause the round'],
  ];
  controls.forEach(([key, desc], i) => {
    text(ctx, key, 674, 360 + i * 32, 15, INK, 700);
    text(ctx, desc, 830, 360 + i * 32, 15, DIM, 400);
  });
  const rects = buttonRects(SCREEN_TITLE);
  drawButton(ctx, rects.play, 'PLAY', GOOD);
  text(ctx, 'Space or click to start', VIEW_W / 2, 682, 14, DIM, 400, 'center');
  if (best > 0) text(ctx, `BEST SCORE  ${best}`, VIEW_W / 2, 580, 16, GOLD, 800, 'center');
}

function drawOver(ctx, state, best, now) {
  drawBackground(ctx, now);
  drawHud(ctx, state, best, SCREEN_OVER);
  panel(ctx, 260, 96, 760, 480, '#12233a', PANEL_EDGE);
  const flooded = state.overReason === 'flood';
  text(ctx, flooded ? 'THE TIDE GOT YOU!' : "TIME'S UP!", 640, 150, 44, flooded ? BAD : GOLD, 800, 'center');
  text(ctx, flooded ? 'The tray filled up and the tide flooded the game.' : 'Ninety seconds of rain — here is how you did.', 640, 196, 16, DIM, 400, 'center');
  text(ctx, 'SCORE', 640, 246, 15, DIM, 700, 'center');
  text(ctx, String(state.score), 640, 292, 64, INK, 800, 'center');
  const isBest = state.score > 0 && state.score >= best;
  text(ctx, isBest ? 'NEW BEST!' : `BEST  ${Math.max(best, state.score)}`, 640, 342, 17, GOLD, 800, 'center');
  const stats = [
    ['WORDS BANKED', String(state.wordsBanked)],
    ['LONGEST WORD', state.longestWord ? state.longestWord.toUpperCase() : '—'],
    ['BEST STREAK', `x${state.bestStreak}`],
    ['ACCURACY', state.attempts === 0 ? '—' : `${Math.round((state.validWords / state.attempts) * 100)}%`],
  ];
  stats.forEach(([label, value], i) => {
    const x = 360 + i * 190;
    text(ctx, label, x, 400, 12, DIM, 700, 'center');
    text(ctx, value, x, 432, 24, INK, 800, 'center');
  });
  if (state.foundWords.length > 0) {
    const line = state.foundWords.slice(0, 5).map((e) => `${e.word.toUpperCase()} +${e.points}`).join('   ·   ');
    text(ctx, line, 640, 480, 15, DIM, 400, 'center');
  }
  const rects = buttonRects(SCREEN_OVER);
  drawButton(ctx, rects.again, 'PLAY AGAIN', GOOD);
  text(ctx, 'or press Enter', 640, 682, 14, DIM, 400, 'center');
}

function drawPaused(ctx, state, best, now) {
  drawPlay(ctx, state, best, now);
  ctx.fillStyle = 'rgba(5,10,18,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'PAUSED', VIEW_W / 2, 300, 56, INK, 800, 'center');
  text(ctx, 'The rain waits for you.', VIEW_W / 2, 352, 18, DIM, 400, 'center');
  const rects = buttonRects(SCREEN_PAUSED);
  drawButton(ctx, rects.resume, 'RESUME', GOOD);
  text(ctx, 'P or Enter to resume', VIEW_W / 2, 510, 14, DIM, 400, 'center');
}

export function createRenderer(canvas) {
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen, best, now) {
      if (screen === SCREEN_TITLE) drawTitle(ctx, state, best, now);
      else if (screen === SCREEN_PLAY) drawPlay(ctx, state, best, now);
      else if (screen === SCREEN_PAUSED) drawPaused(ctx, state, best, now);
      else if (screen === SCREEN_OVER) drawOver(ctx, state, best, now);
    },
  };
}
