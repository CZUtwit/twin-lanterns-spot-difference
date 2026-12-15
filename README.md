# Twin Lanterns — Spot the Difference

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/CZUtwit/twin-lanterns-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/CZUtwit/twin-lanterns-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

Two pictures, lit by the same festival. One of them is lying.

**Twin Lanterns** is an original spot-the-difference game for the desktop
browser: six hand-drawn festival scenes — a lantern market, a harbor at dusk,
a mountain village, a snow shrine, a garden teahouse and a desert oasis —
each hiding 7 to 11 differences between the original and its twin.

## How it plays

- Click either picture where the two differ. Found spots ring in gold on both.
- A big counter always shows how many differences are still hiding.
- Wrong clicks cost 5 seconds and break your combo; chain finds inside
  7 seconds to raise the combo multiplier up to ×8.
- Three hints per scene ring one hiding spot, at 150 points each.
- Every scene is timed; finish fast with few mistakes for three stars.
  Stars persist between visits.
- Keyboard play: WASD or arrows move a crosshair, Tab switches picture,
  Enter marks a spot, H hints, P pauses, M mutes.
- All art is drawn in code on canvas and every sound is synthesized with
  WebAudio — no image or audio files, no network requests.

## Layout

- `game/index.html` — the page: HUD, the two panels, menus and overlays.
- `game/src/scenes.js` — the six scenes and their declared differences.
- `game/src/game.js` — timer, combo scoring, hints, markers and effects.
- `game/src/main.js` — DOM wiring, input, level menu, screenshot poses.
- `game/src/audio.js` — the tiny synth behind every chime and thud.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with `vendor/makefun-game.ts`.

Run it with any static server, e.g. `python3 -m http.server -d game`, then
open the page in desktop Chrome. Entered in the
[make.fun](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
spot-the-difference bounty. MIT licensed.
