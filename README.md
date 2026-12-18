# Emberfall Duel — a three-lane card game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/anggadewa733/emberfall-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/anggadewa733/emberfall-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Entered in the [make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000).

A complete, original card battler that runs in the browser from its own
files. You and the Warden each hold 20 life across three lanes. The
Warden's next plays are always face-up as telegraphed intent — read them,
counter them, and kindle your suits.

![Mid-duel table: both hands, three filled lanes, Warden intent face-up](screenshots/1-cover.jpg)

## How to play

- **Four suits, told by colour and shape:** Ember (orange triangle) beats
  Thorn (green diamond), Thorn beats Tide (blue drop), Tide beats Ember;
  Star (gold star) empowers every lane. A suit win is +1 power.
- **Kindle combo:** the second card of the same suit you play in a turn
  gains +2 power, announced with a banner.
- **Lanes clash** when you end the turn: power against power, and the
  excess spills into life. Unopposed creatures strike life directly.
- **Spells** burn, heal, draw, shield and surge. Energy grows from 3 to 8.
- **Counter the intent:** the Warden shows exactly which cards it will
  play next, and into which lane, before you commit.
- **Controls:** click a card then a lane, or keys `1`–`5` select,
  `Q`/`W`/`E` choose a lane, `Enter` ends the turn, `R` restarts.
  Spells cast on click.

![Title screen](screenshots/2-title.jpg)
![Victory screen](screenshots/3-win.jpg)
![Defeat screen](screenshots/4-loss.jpg)

## Run it

No build step and no network: open `game/index.html` in a desktop
browser, or serve the folder with any static server. All art is original
inline SVG; sound is synthesized with WebAudio. There are no image,
font or audio assets.

Source is split one job per file under `game/src/`: `cards.js` (suits and
deck definitions), `state.js` (rules and clashes), `ai.js` (the Warden's
telegraphed intent), `render.js` (every screen), `audio.js` (bleeps),
`input.js` (keyboard) and `main.js` (the turn loop).

## Hand-in program

`main.ts` at the repository root copies `game/` and `screenshots/` to the
output directory (`/output`, or `MAKEFUN_OUTPUT_DIR` outside the grader)
and writes `dossier.json` with `buildDossier` from
`vendor/makefun-game.ts` (the kit copy, unchanged).

```sh
MAKEFUN_OUTPUT_DIR=/tmp/card-out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
