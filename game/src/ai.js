// ai.js — the Warden: telegraphed intent the player can read and counter.
// At the start of each player turn the Warden shows exactly which cards it
// will play (and into which lane) after the clash. No hidden tricks.

import { SUITS } from "./cards.js";
import { effectivePower, energyForRound, resolveSpell } from "./state.js";

// Choose the Warden's next plays within its energy, preferring lanes where
// it currently loses and suits that beat the player's lane card.
export function planWardenIntent(state) {
  const budget = energyForRound(state.round);
  const hand = [...state.warden.hand].sort((a, b) => b.power - a.power);
  const intent = [];
  let spent = 0;
  const takenLanes = new Set();
  for (const card of hand) {
    if (spent + card.cost > budget) continue;
    if (card.kind === "spell") {
      if (intent.length < 2) { intent.push({ card, lane: -1 }); spent += card.cost; }
      continue;
    }
    const lane = bestLaneFor(state, card, takenLanes);
    if (lane === -1) continue;
    takenLanes.add(lane);
    intent.push({ card, lane });
    spent += card.cost;
    if (intent.length >= 2) break;
  }
  state.intent = intent;
  return intent;
}

function bestLaneFor(state, card, takenLanes) {
  let best = -1;
  let bestScore = -Infinity;
  state.lanes.forEach((lane, index) => {
    if (takenLanes.has(index)) return;
    let score = card.power;
    if (lane.player && SUITS[card.suit].beats === lane.player.suit) score += 3;
    if (!lane.player) score += 2; // unopposed strike next clash
    if (lane.player && effectivePower(card, lane.player) > effectivePower(lane.player, card)) score += 2;
    if (score > bestScore) { bestScore = score; best = index; }
  });
  return best;
}

export function intentSummary(state) {
  if (!state.intent.length) return "The Warden gathers strength — no play telegraphed.";
  return state.intent.map(({ card, lane }) =>
    lane === -1
      ? `Next: ${card.name} (${card.text})`
      : `Next: ${card.name} ${card.power} into lane ${lane + 1}`,
  ).join("  ·  ");
}

// After the clash, the Warden plays its telegraphed cards for real.
export function executeWardenIntent(state) {
  const played = [];
  for (const { card, lane } of state.intent) {
    const handIndex = state.warden.hand.findIndex((c) => c.uid === card.uid);
    if (handIndex === -1) continue;
    state.warden.hand.splice(handIndex, 1);
    if (card.kind === "creature" && lane >= 0 && !state.lanes[lane].warden) {
      card.justPlayed = true;
      state.lanes[lane].warden = card;
      played.push(`${card.name} takes lane ${lane + 1}`);
    } else if (card.kind === "spell") {
      resolveSpell(state, card, "warden");
      state.warden.discard.push(card);
      played.push(`${card.name} resolves`);
    } else {
      state.warden.discard.push(card);
    }
  }
  state.intent = [];
  return played;
}
