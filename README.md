# Gavel & Gold — 8-Lot Auction Duel (40 coins · 5-card hands · +10 sets)

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/anggadewa733/emberfall-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/anggadewa733/emberfall-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Entered in the [make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000).

A complete, original auction-duel card game that runs in the browser from
its own files. **Scope: 8 lots · 40 coins each · 5-card hands, both
face-up · set of 3 = +10 · score = coins + collection value.** Eight lots
go under the hammer at a midnight auction; the bid panel always shows
`BID vs EST VALUE` with the margin, plus Madame Vex's intent (she
overpays for ROYAL lots, blocks your set completions, and her top card
is on the table) — the only secret is how much she wants the crown.

![Mid-auction: Crown of Embers on the block, Vex bidding 12, both hands face-up](screenshots/1-cover.jpg)

## How to play

- **A number card is your bid.** Vex opens every lot; play a bigger number
  to lead, or fold and let her pay. She raises, bluffs, snipes or folds
  back — she overpays for ROYAL lots and blocks your set completions.
- **Score = coins + collection value**, shown at all times. Completing a
  set of three (ROYAL, GEM, SEA, TIME) adds **+10**.
- **Estimates lie.** The lot card shows an estimated value; the true value
  is revealed when the gavel falls — `SOLD to YOU for 9 — value 14 ·
  PROFIT +5`, or the overpay trap, `OVERPAID -7`.
- **Special cards:** **BLUFF** jumps your bid +5 fake (win and you pay 5
  less; get called and lose 3 coins), **SNIPER** steals the lot instantly
  for current bid +2, **FOLD** walks away with +2 coins and 2 cards,
  **APPRAISE** reveals the true value for free.
- **Controls:** click a card or press `1`–`5`, `F` folds the lot,
  `Enter` starts, `R` restarts. After eight lots the richer collector wins.

![Title screen](screenshots/2-title.jpg)
![Victory screen](screenshots/3-win.jpg)
![Defeat screen](screenshots/4-loss.jpg)

## Run it

No build step and no network: open `game/index.html` in a desktop
browser, or serve the folder with any static server. All art is original
inline SVG; sound is synthesized with WebAudio. There are no image,
font or audio assets. Add `?seed=N` for a reproducible auction,
`?shot=cover|title|win|loss&seed=1` for the screenshot states, or
`?test=1` to watch a greedy auto-player finish a whole game.

Source is split one job per file under `game/src/`: `cards.js` (lots, bid
cards, icons), `state.js` (auction rules and scoring), `ai.js` (Madame
Vex's bidding personality), `render.js` (every screen), `audio.js`
(gavel, coins, bleeps), `input.js` (keyboard) and `main.js` (the loop).

## Hand-in program

`main.ts` at the repository root copies `game/` and `screenshots/` to the
output directory (`/output`, or `MAKEFUN_OUTPUT_DIR` outside the grader)
and writes `dossier.json` with `buildDossier` from
`vendor/makefun-game.ts` (the kit copy, unchanged).

```sh
MAKEFUN_OUTPUT_DIR=/tmp/card-out node main.ts
```

## License

MIT — see `LICENSE`.
