# Emberwild — Survive the Long Night

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/kui123456789/makefun-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/kui123456789/makefun-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A complete 2D canvas survival game, built for the [make.fun best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200). One survivor, one valley, one long night.

## Play

Open `game/index.html` from any static server (for example `python3 -m http.server` inside `game/`) and play in desktop Chrome. No build step, no network requests, no external assets — every sound is synthesized with WebAudio.

- **WASD / arrow keys** — move. **Mouse click** — chop trees, mine rocks, pick berries, swing the axe at wolves. **Space** also swings.
- **1–5** — select a hotbar slot. **E** — eat berries or meat from the selected slot.
- **B or Tab** — open the build menu: campfire (5 wood + 3 stone), shelter (12 wood + 4 stone), fence (2 wood), torch (1 wood + 1 fiber).
- **M** — mute. **R** — restart after death.

## Survive

- **Day/night cycle**: 95 seconds of daylight, 55 of night. Wolves slip in from the tree line at dusk and hunt anything outside the firelight.
- **Health & hunger**: hunger drains steadily; an empty stomach eats your health. Berries and wolf meat restore it.
- **Gather → craft → defend**: wood and stone become a campfire whose glow wolves will not enter, a shelter that heals you, and fences wolves must gnaw through.
- **Weather**: some dawns bring rain. **Fiber** gathers itself as you walk through tall grass.

## Structure

```
game/
  index.html          page + canvas
  style.css           page chrome
  src/
    main.js           game loop and wiring
    config.js         every tuning number
    random.js         seeded RNG + math helpers
    world.js          valley generation, ponds, structures
    daynight.js       clock, light level, phases
    player.js         movement, hunger, health, axe swings
    inventory.js      five-slot belt, hotbar, eating
    craft.js          recipes, build ghost, placement
    enemy.js          wolf pack AI: stalk, chase, attack
    audio.js          WebAudio synthesized effects
    input.js          keyboard + mouse
    render.js         world, creatures, light, HUD
    shots.js          deterministic ?shot= presets for screenshots
main.ts               copies game/ + screenshots/ to /output, writes dossier.json
vendor/makefun-game.ts  make.fun dossier library (unchanged)
```

## License

MIT — see [LICENSE](LICENSE).
