# makefun-best-soccer-game-20261207

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/0xPaasepp/makefun-best-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/0xPaasepp/makefun-best-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

STREETLIGHT CUP — Ember FC vs Azure FC: a 5-a-side night soccer game for make.fun best-soccer-game-20261207-1600.

## Run it

```sh
node serve.ts --port 8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=ddn7bre1&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>

## Play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and play in desktop Chrome. No network requests:
every script, sound and pixel is a file under `game/` or synthesised at
runtime.

- **Move** — WASD or arrow keys (Shift to sprint)
- **Shoot** — Space, or click on the pitch to shoot toward that spot
- **Switch player** — Q / Tab (control auto-follows the Ember player
  nearest the ball)
- **Pause** — P or Escape; **Mute** — M
- **Kick Off / Play Again** — Enter or click the button

## The match

Ember FC (red) vs Azure FC (blue), five players a side with a keeper,
two defenders, a midfielder and a striker each, all with original names.
The ball has real physics — friction, lofted shots, post bounces, keeper
smothers — and the AI chases, defends, dribbles and shoots. The scoreboard
shows the score and a 2:00 clock; at 00:00 the whistle blows and the
full-time screen shows the result plus shots, saves and possession.
Goals trigger a banner, confetti, crowd cheer and screen shake, then a
kick-off for the conceding team. Synthesised Web Audio sounds: kick,
whistle, crowd cheer, UI click — no audio files.

## Screenshots

Real renders of the game's own code (`tools/capture.mjs`, headless
Chrome, `?shot=...&seed=7`):

1. `1-goal.jpg` — GOAL! R. Voss scores, Ember lead 2–1 (cover)
2. `2-kickoff.jpg` — title screen, kick-off
3. `3-play.jpg` — midfield battle, Ember lead 1–0, 01:12 left
4. `4-fulltime.jpg` — full time, Ember win the cup 3–2

## Verify

```sh
node serve.ts --port 8080   # in one terminal
node tools/playtest.mjs     # title, move, shoot, goal, pause, switch, full time, restart
node tools/capture.mjs      # re-takes the four screenshots
MAKEFUN_OUTPUT_DIR=out node main.ts   # builds /output with dossier.json
```

## Layout

- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's copy, unchanged
- `game/index.html`, `game/src/` — the game (config, random, input, sound, world, render, shots, main)
- `screenshots/` — 4 JPEGs, 1280×720, each under 256 KiB
- `tools/` — `playtest.mjs`, `capture.mjs` (Playwright + the cached Chromium)

## License

MIT — see `LICENSE`.
