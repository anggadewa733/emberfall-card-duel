// Gavel & Gold — Madame Vex, the rival bidder. Her hand is face-up, so
// her personality is the hidden part: she overpays for ROYAL lots, blocks
// your set completions, snipes when you creep near her ceiling, and folds
// the moment the price passes what the lot is worth to her.

import {
  BLUFF_BONUS, SNIPER_MARKUP, applyBid, currentLot, settleLot, setCounts,
} from "./state.js";

// What the lot is worth to Vex. She never sees the true value — only the
// estimate, her obsessions, and a little noise.
export function vexCeiling(state) {
  const lot = currentLot(state);
  let value = state.vexAppraised ? lot.trueVal : lot.est;
  const hers = setCounts(state, "vex")[lot.set] || 0;
  const yours = setCounts(state, "you")[lot.set] || 0;
  if (lot.set === "ROYAL") value *= 1.3;          // her famous weakness
  if (hers === 2) value *= 1.35;                  // completing her set: +10
  if (yours === 2) value *= 1.25;                 // blocking your set: spite
  value *= 0.98 + state.rng() * 0.18;             // mood
  return Math.max(0, Math.min(state.vex.coins, Math.floor(value)));
}

function takeCard(state, predicate) {
  const idx = state.vex.hand.findIndex(predicate);
  if (idx < 0) return null;
  const [card] = state.vex.hand.splice(idx, 1);
  if (state.vex.deck.length > 0) state.vex.hand.push(state.vex.deck.pop());
  return card;
}

const smallestRaise = (state, floor, ceiling) => {
  const options = state.vex.hand
    .filter((c) => c.kind === "bid" && c.value > floor && c.value <= ceiling)
    .sort((a, b) => a.value - b.value);
  return options[0] || null;
};

// Vex opens every lot. Sometimes she passes and lets you name a price.
export function vexOpen(state) {
  const lot = currentLot(state);
  // On pricey lots she sometimes burns an APPRAISE first and bids on truth.
  if (lot.est >= 15 && state.rng() < 0.5 && takeCard(state, (c) => c.kind === "appraise")) {
    state.vexAppraised = true;
  }
  const ceiling = vexCeiling(state);
  const floor = Math.max(3, Math.round(lot.est * 0.45));
  const card = smallestRaise(state, floor - 1, ceiling);
  if (card && state.rng() > 0.12) {
    takeCard(state, (c) => c === card);
    const events = applyBid(state, "vex", card.value);
    events.push({ type: "bid", who: "vex", amount: card.value, opening: true });
    return events;
  }
  const bluff = takeCard(state, (c) => c.kind === "bluff");
  if (bluff && lot.est >= 13 && ceiling >= floor) {
    const events = applyBid(state, "vex", floor + BLUFF_BONUS, true);
    events.push({ type: "bluff", who: "vex", amount: floor + BLUFF_BONUS, opening: true });
    return events;
  }
  state.banner = { tone: "pass", text: "MADAME VEX PASSES — the opening bid is yours." };
  return [{ type: "pass", who: "vex" }];
}

// Vex answers your leading bid: raise, bluff, snipe, or fold.
export function vexRespond(state) {
  const ceiling = vexCeiling(state);
  const shown = state.bid.amount;

  // Snipe: you are close to her ceiling and she would rather end it now.
  if (shown + SNIPER_MARKUP <= ceiling && shown >= ceiling - 4 && state.rng() < 0.6) {
    const card = takeCard(state, (c) => c.kind === "sniper");
    if (card) {
      const price = shown + SNIPER_MARKUP;
      const events = [{ type: "snipe", who: "vex", price }];
      settleLot(state, "vex", events, price);
      return events;
    }
  }

  const card = smallestRaise(state, shown, ceiling);
  if (card) {
    takeCard(state, (c) => c === card);
    const events = applyBid(state, "vex", card.value);
    events.push({ type: "bid", who: "vex", amount: card.value });
    state.phase = "your-move";
    return events;
  }

  // No honest raise left: bluff over you if the fake price still scares.
  if (shown + BLUFF_BONUS <= ceiling + BLUFF_BONUS && shown < ceiling + 3 && state.rng() < 0.7) {
    const bluff = takeCard(state, (c) => c.kind === "bluff");
    if (bluff) {
      const events = applyBid(state, "vex", shown + BLUFF_BONUS, true);
      events.push({ type: "bluff", who: "vex", amount: shown + BLUFF_BONUS });
      state.phase = "your-move";
      return events;
    }
  }

  // Price passed her ceiling: she folds, gavel falls for you.
  const events = [{ type: "fold", who: "vex" }];
  settleLot(state, "you", events);
  return events;
}
