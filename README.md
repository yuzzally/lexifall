# lexifall

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/yuzzally/lexifall/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/yuzzally/lexifall/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

LEXIFALL — an original word game for make.fun's `u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01` bounty ($100). Letters rain from the sky into an 8-slot tray, and the tide rises with every drop. The only pump is a word: tap or type letters to build a word, bank it with ENTER, and the tide drains. A full tray floods and the round ends. Gold letters are HOT, worth triple points but only for 12 seconds. Ninety seconds a round, longer words pay more, and every word in a row multiplies the score.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network, no build step, no files beyond `game/`.

- **Type A–Z or click a tile** — pick letters from the tray, in order.
- **Enter / BANK IT** — bank the word. 3+ letters, real words only.
- **Backspace** — undo the last letter · **Esc** — clear the word.
- **P** pause · **Space** — start.
- Score: letter values x word-length bonus x streak multiplier. Hot (gold) letters are worth x3 while their fuse burns. Every 4 banked words the rain falls faster.

## Run it

```sh
node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `vendor/makefun-game.ts` (unchanged). Set `MAKEFUN_OUTPUT_DIR` to choose where it writes.

## Files

- `game/index.html` + `game/src/` — the game, plain ES modules, no library: `config` (tuning + scoring), `random` (seeded RNG), `letters` (values + rain bag), `words` (the word list), `world` (tray, tide, scoring, timer), `input` (keyboard + mouse), `render` (canvas + HUD + tide meter + screens), `shots` (deterministic screenshot staging), `main` (loop + screens)
- `screenshots/` — 4 real renders of the game (cover: a word banked mid-round, how-to-play title, a word being built, end of round)
- `main.ts` — the hand-in program
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `LICENSE` — MIT

---

<sub>Entered on [make.fun](https://make.fun/?ref=fsk7668w&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
