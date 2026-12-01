# EMBER DRIFT

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/janiyabautista613/best-arcade-game/rank.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/janiyabautista613/best-arcade-game/reward.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)

An original arcade game for the [make.fun best arcade game bounty](https://make.fun/competitions/best-arcade-game-20261201-2000). Pilot a spark-ship through a collapsing starfield: collect ember orbs, slingshot around gravity wells to raise your multiplier, and skim void mines to charge RISK — touch one and you burn.

## How to play

- **Thrust:** WASD or arrow keys — or hold the mouse and the ship steers toward your cursor.
- **Collect** ember orbs to score. Clear the wave's ember quota to advance; every wave adds more mines and a faster drift.
- **Slingshot:** fly fast inside a gravity well's dashed ring to raise your multiplier (up to x5).
- **Risk:** skimming close to a void mine charges the RISK meter. Fill it for 6 seconds of OVERDRIVE — orbs worth 5x.
- **Lives:** 3 spark-ships. A mine hit costs one and tells you exactly why you died.
- **Keys:** `P` pause · `M` mute · `R` instant restart · `Space` / click to launch.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Static files only — `game/index.html` opens in desktop Chrome and plays with no network request. All sound is synthesized live with WebAudio; there are no audio or image assets.

## Layout

| File | Job |
| --- | --- |
| `game/index.html` | Page shell and canvas |
| `game/style.css` | Cabinet chrome around the canvas |
| `game/js/main.js` | Boot, frame loop, state machine |
| `game/js/world.js` | Rules: ship, orbs, wells, mines, waves, risk, scoring |
| `game/js/render.js` | All drawing: sprites, HUD, title and game-over screens |
| `game/js/input.js` | Keyboard + mouse state |
| `game/js/audio.js` | Synthesized sound effects (WebAudio) |
| `main.ts` | Hands the game in: copies `game/` + `screenshots/` and writes `dossier.json` |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged |

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. Built for the make.fun bounty `best-arcade-game-20261201-2000`.
