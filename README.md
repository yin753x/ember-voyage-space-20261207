# Ember Voyage

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/yin753x/ember-voyage-space-20261207/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/yin753x/ember-voyage-space-20261207/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

An original space exploration game built for the [make.fun bounty: Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200) ($175 prize pool, 50 paid places).

## The game

Pilot the survey ship **Ember** across a seeded star chart. Thirteen places are
worth reaching — eight planets, two space stations and three anomalies, each with
its own colour, size, shape and story.

- **Fly** with WASD / arrow keys, or click anywhere to autopilot there.
- **Scan** a world by flying close (E / Space) to log what it holds — richer
  worlds lie farther out and pay more credits.
- **Fuel** burns with every thrust; dock at a station at low speed to refuel
  and repair.
- **Hull** takes damage from asteroid strikes in the belt; the clock gives you
  5:00 to chart as much of the system as you can.
- **Settle** when the clock runs out and see your score, discoveries and rank
  title — press R to fly again.

## Play it

Open `game/index.html` in a desktop browser. No network requests, no build step.

## How it was built

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
into the output directory and generates `dossier.json`. The game itself is
plain JavaScript and Canvas under `game/src/`. Screenshots are real renders of
the game in Chromium via Playwright.
