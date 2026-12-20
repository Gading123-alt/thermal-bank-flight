# thermal-bank-flight

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Gading123-alt/thermal-bank-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Gading123-alt/thermal-bank-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**THERMAL BANK — height is currency.** A dawn-post mail plane over a
volcanic archipelago: ride 14 gold thermals to bank altitude, spend the
bank on boost, thread 24 rings around 7 named islands through dawn, noon,
dusk and night, dodge 5 bird flocks, and land at Home Strip for a grade.

One mechanic runs the whole game: rising air is income, boost and steep
climbs are spending, and the HEIGHT BANK meter is always on screen. The
route forces the trade — high rings after a thermal, low fast rings where
you spend what you saved. An autopilot flies the demo behind the title and
the cold-play self test (`?test=1`) proves the full route is flyable:
24 rings and a landing with no human input.

## Play

Open `game/index.html` in a desktop browser, or serve it:

```sh
node serve.ts        # then open http://localhost:8080
```

- Mouse or A/D — bank and turn; mouse up/down or W/S — climb and dive
- SHIFT — spend banked height on boost
- SPACE — flap the mail wings for a small lift
- C — chase / cockpit view, P — pause, M — mute, R — restart

Static files only, no network requests, no libraries: vanilla canvas with
a real projected chart (every island, ring, thermal, house and bird lives
at world coordinates), synthesised engine/thermal/ring audio, a chart
minimap, combo scoring, hull damage from bird strikes and rough landings,
and S/A/B/C postmaster grades.

## Layout

- `game/src/config.js` — palettes, islands, runway, grades
- `game/src/world.js` — terrain, the 24-ring route, 14 thermals, dressing
- `game/src/physics.js` — energy-trade flight model, thermal economy, autopilot
- `game/src/render.js` / `render2.js` — sky, sea, islands, thermals, rings, runway
- `game/src/plane.js` — the mail plane and cockpit, drawn large
- `game/src/hud.js` — ALT/SPD/HDG instruments, height bank, chart minimap
- `game/src/input.js`, `audio.js`, `main.js` — controls, synth sound, loop,
  screenshot staging (`?shot=1..4`) and the `?test=1` cold-play test

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
