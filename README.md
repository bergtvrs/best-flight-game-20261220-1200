# BARA PADAM: scoop 9 lakes, drown 7 fire lines — 48 water drops, 6 heat columns, 18 refits, 24 feats in a pine-ridge water bomber

![competition](https://make.fun/badge/best-flight-game-20261220-1200.svg)
![rank](https://make.fun/badge/best-flight-game-20261220-1200/bergtvrs/best-flight-game-20261220-1200/rank.svg)
![reward](https://make.fun/badge/best-flight-game-20261220-1200/bergtvrs/best-flight-game-20261220-1200/reward.svg)

Competition: https://make.fun/c/best-flight-game-20261220-1200

A pseudo-3D chase-view flight game written from scratch in plain Canvas 2D.
You pilot a twin-prop water bomber over a pine ridge at dusk: **9 named
lakes**, **7 fire lines** (intensity 1–5, spreading every tick), **6 heat
columns** that lift and shake the aircraft, **48 water drops**, **18 refits**
and **24 feats** — every number is real in the game and visible on the HUD.

## How to play

1. Fly low over a lake and hold **Shift** to scoop-lock: the tank fills
   0–100% while drag builds.
2. Climb to a fire line and press **Space** to drop. The plume drifts with
   the phase wind, so lead your target.
3. Watch fuel and hull heat. Land low and slow on the refuel strip to
   refuel and repair; the watchtower marks it.
4. **Win:** all 7 fire lines extinguished. **Lose:** hull heat maxes out,
   fuel runs dry, or all 48 drops are spent.

## Controls

- **Arrow keys / A, D** — pitch and bank
- **W / S** — throttle up / down
- **Shift** — scoop-lock over a lake
- **Space** — drop water
- **Mouse** — move to bank/pitch, click to drop
- **M** — tactical map with all 18 refits and 24 feats
- **P** — pause · **R** — restart · **Enter** — start
- **G** — deterministic autopilot demo (lake → scoop → fire → drop)

## Running locally

Serve the `game/` folder with any static server, e.g. `node serve.ts`, then
open the page. No build step, no network calls, no external assets; sound is
procedural WebAudio (engine, scoop spray, drop, alarm) and starts after the
first interaction. Showcase scenes: `?shot=scoop`, `?shot=drop`,
`?shot=map`, `?shot=win`; autopilot demo: `?demo=1`.
