// Gavel & Gold — auction rules: lots, bids, specials, settling, scoring.
// Pure state transitions; Madame Vex lives in ai.js, pixels in render.js.

import { LOT_POOL, SET_BONUS, SET_SIZE, bidDeck, makeRng, shuffled } from "./cards.js";

export const START_COINS = 40;
export const HAND_SIZE = 5;
export const TOTAL_LOTS = 8;
export const BLUFF_BONUS = 5;   // fake coins a bluff adds to the shown bid
export const BLUFF_PENALTY = 3; // coins lost when a bluff is called
export const SNIPER_MARKUP = 2; // steal price = current bid + this

function freshPlayer(rng) {
  const deck = bidDeck(rng);
  return { coins: START_COINS, deck, hand: deck.splice(0, HAND_SIZE), collection: [] };
}

export function drawUp(player, count = HAND_SIZE) {
  while (player.hand.length < count && player.deck.length > 0) {
    player.hand.push(player.deck.pop());
  }
}

function drawCards(player, n) {
  for (let i = 0; i < n && player.deck.length > 0; i++) player.hand.push(player.deck.pop());
}

// Eight lots: two complete sets to fight over, plus two spoilers.
function dealLots(rng) {
  const sets = shuffled([...new Set(LOT_POOL.map((l) => l.set))], rng);
  const bySet = (s) => shuffled(LOT_POOL.filter((l) => l.set === s), rng);
  const picked = [...bySet(sets[0]), ...bySet(sets[1]), ...bySet(sets[2]).slice(0, 2)];
  return shuffled(picked, rng).map((lot) => {
    const delta = Math.round((rng() + rng() - 1) * 4); // true value hides near estimate
    return { ...lot, trueVal: Math.max(4, lot.est + delta), soldTo: null, price: null };
  });
}

export function newGame(seed = 1) {
  const rng = makeRng(seed);
  return {
    screen: "title",
    seed,
    rng,
    lots: dealLots(rng),
    round: 0,
    you: freshPlayer(rng),
    vex: freshPlayer(rng),
    bid: { amount: 0, by: null, bluff: false },
    phase: "your-move", // your-move | vex-thinking | sold | end
    appraised: false,
    banner: null,
    log: [],
    winner: null,
  };
}

export function currentLot(state) {
  return state.lots[state.round];
}

export function setCounts(state, who) {
  const counts = {};
  for (const i of state[who].collection) {
    const set = state.lots[i].set;
    counts[set] = (counts[set] || 0) + 1;
  }
  return counts;
}

// Score is always on screen: coins in hand + true value of the collection
// + 10 for each completed set of three.
export function scoreOf(state, who) {
  const player = state[who];
  const goods = player.collection.reduce((sum, i) => sum + state.lots[i].trueVal, 0);
  const sets = Object.values(setCounts(state, who))
    .filter((n) => n >= SET_SIZE).length;
  return player.coins + goods + sets * SET_BONUS;
}

export function collectionValue(state, who) {
  return state[who].collection.reduce((sum, i) => sum + state.lots[i].trueVal, 0);
}

// --- bidding ---------------------------------------------------------------

// Place a leading bid. Raising over a bluff calls it: the bluffer pays.
export function applyBid(state, who, amount, bluff = false) {
  const events = [];
  if (state.bid.bluff && state.bid.by && state.bid.by !== who) {
    const bluffer = state[state.bid.by];
    const fine = Math.min(BLUFF_PENALTY, bluffer.coins);
    bluffer.coins -= fine;
    events.push({ type: "bluff-called", who: state.bid.by, fine });
  }
  state.bid = { amount, by: who, bluff };
  state.banner = null;
  return events;
}

export function canPlay(state, card) {
  if (state.phase !== "your-move") return { ok: false, reason: "Wait for the gavel" };
  const { bid, you } = state;
  switch (card.kind) {
    case "bid":
      if (card.value <= bid.amount) return { ok: false, reason: `Must beat ${bid.amount}` };
      if (card.value > you.coins) return { ok: false, reason: "Not enough coins" };
      return { ok: true };
    case "bluff":
      if (bid.amount > you.coins) return { ok: false, reason: "Not enough coins" };
      return { ok: true };
    case "sniper":
      if (bid.by !== "vex") return { ok: false, reason: "Nothing to steal" };
      if (bid.amount + SNIPER_MARKUP > you.coins) return { ok: false, reason: "Not enough coins" };
      return { ok: true };
    case "fold":
      return { ok: true };
    case "appraise":
      if (state.appraised) return { ok: false, reason: "Already appraised" };
      return { ok: true };
    default:
      return { ok: false, reason: "Unknown card" };
  }
}

// Play one of your hand cards. Returns { ok, events, vexToMove }.
export function playerPlay(state, index) {
  const card = state.you.hand[index];
  if (!card) return { ok: false, events: [] };
  const check = canPlay(state, card);
  if (!check.ok) return { ok: false, reason: check.reason, events: [] };
  state.you.hand.splice(index, 1);
  const events = [];

  if (card.kind === "appraise") {
    state.appraised = true;
    drawCards(state.you, 1);
    events.push({ type: "appraise", trueVal: currentLot(state).trueVal });
    return { ok: true, events, vexToMove: false };
  }
  if (card.kind === "fold") {
    state.you.coins += 2;
    drawCards(state.you, 2);
    events.push({ type: "fold-card" });
    settleLot(state, state.bid.by, events);
    return { ok: true, events, vexToMove: false };
  }
  if (card.kind === "sniper") {
    const price = state.bid.amount + SNIPER_MARKUP;
    events.push({ type: "snipe", who: "you", price });
    settleLot(state, "you", events, price);
    return { ok: true, events, vexToMove: false };
  }
  const amount = card.kind === "bluff" ? state.bid.amount + BLUFF_BONUS : card.value;
  events.push(...applyBid(state, "you", amount, card.kind === "bluff"));
  events.push({ type: card.kind === "bluff" ? "bluff" : "bid", who: "you", amount });
  drawCards(state.you, 1);
  state.phase = "vex-thinking";
  return { ok: true, events, vexToMove: true };
}

// Plain fold: Madame Vex takes the lot at her current bid (or it passes).
export function playerFold(state) {
  if (state.phase !== "your-move") return { ok: false, events: [] };
  const events = [{ type: "fold", who: "you" }];
  settleLot(state, state.bid.by, events);
  return { ok: true, events, vexToMove: false };
}

// --- settling ---------------------------------------------------------------

// The gavel falls. Winner pays the bid (bluffs pay BLUFF_BONUS less),
// the true value is revealed, profit or overpay goes on the banner.
export function settleLot(state, winner, events = [], forcedPrice = null) {
  const lot = currentLot(state);
  if (!winner) {
    lot.soldTo = "none";
    lot.price = 0;
    state.banner = { tone: "pass", text: `UNSOLD — ${lot.name} passes. True value ${lot.trueVal}.` };
    events.push({ type: "unsold" });
  } else {
    const shown = forcedPrice ?? state.bid.amount;
    const price = forcedPrice ?? (state.bid.bluff ? Math.max(0, shown - BLUFF_BONUS) : shown);
    const player = state[winner];
    player.coins -= price;
    player.collection.push(state.round);
    lot.soldTo = winner;
    lot.price = price;
    const diff = lot.trueVal - price;
    const who = winner === "you" ? "YOU" : "MADAME VEX";
    const verdict = diff > 0 ? `PROFIT +${diff}` : diff < 0 ? `OVERPAID ${diff}` : "BREAK EVEN";
    state.banner = {
      tone: winner === "you" ? (diff >= 0 ? "good" : "bad") : (diff >= 0 ? "bad" : "good"),
      text: `SOLD to ${who} for ${price} — value ${lot.trueVal} · ${verdict}`,
    };
    events.push({ type: "sold", who: winner, price, trueVal: lot.trueVal, diff });
  }
  state.phase = "sold";
  state.log.push(state.banner.text);
  return events;
}

// Advance after the sold banner: refill hands, reset the bid, or end.
export function nextLot(state) {
  state.round += 1;
  state.bid = { amount: 0, by: null, bluff: false };
  state.appraised = false;
  state.vexAppraised = false;
  if (state.round >= TOTAL_LOTS) {
    state.phase = "end";
    state.screen = "end";
    const you = scoreOf(state, "you");
    const vex = scoreOf(state, "vex");
    state.winner = you > vex ? "you" : vex > you ? "vex" : "draw";
    return { ended: true };
  }
  drawUp(state.you);
  drawUp(state.vex);
  state.phase = "your-move";
  return { ended: false };
}

// --- deterministic screenshot states -----------------------------------------

function lot(name, icon, set, est, trueVal, soldTo = null, price = null) {
  return { name, icon, set, est, trueVal, soldTo, price };
}

const bid = (value) => ({ kind: "bid", value });
const special = (kind) => ({ kind });

// Cover: round 5 of 8, mid-auction. Crown of Embers (ROYAL, est 18) is on
// the block, Vex leads at 12, you hold two Royals and a bluff.
export function coverState() {
  const state = newGame(1);
  state.screen = "play";
  state.lots = [
    lot("Gilded Chalice", "chalice", "ROYAL", 12, 12, "you", 7),
    lot("Star Sapphire", "gem", "GEM", 16, 16, "vex", 13),
    lot("Moonstone Mask", "mask", "GEM", 11, 11, "vex", 8),
    lot("Sceptre of the Ninth King", "sceptre", "ROYAL", 15, 14, "you", 9),
    lot("Crown of Embers", "crown", "ROYAL", 18, 19),
    lot("Clock That Ticks Backwards", "clock", "TIME", 17, 15),
    lot("Jade Egg of Lian", "egg", "GEM", 13, 14),
    lot("Chart of Drowned Isles", "map", "SEA", 10, 9),
  ];
  state.round = 4;
  state.you.coins = 34;
  state.you.collection = [0, 3];
  state.you.hand = [bid(7), bid(9), bid(12), bid(16), special("bluff")];
  state.vex.coins = 29;
  state.vex.collection = [1, 2];
  state.vex.hand = [bid(5), bid(10), bid(14), special("sniper"), special("appraise")];
  state.bid = { amount: 12, by: "vex", bluff: false };
  state.phase = "your-move";
  state.banner = { tone: "good", text: "SOLD to YOU for 9 — value 14 · PROFIT +5" };
  return state;
}

export function endState(won) {
  const state = coverState();
  const rest = won
    ? [["you", 14], ["vex", 16], ["you", 10], ["vex", 6]]   // Crown, Clock, Egg, Chart
    : [["vex", 13], ["you", 17], ["vex", 11], ["you", 12]];
  rest.forEach(([winner, price], i) => {
    const idx = 4 + i;
    state.lots[idx].soldTo = winner;
    state.lots[idx].price = price;
    state[winner].collection.push(idx);
    state[winner].coins -= price;
  });
  state.round = TOTAL_LOTS;
  state.bid = { amount: 0, by: null, bluff: false };
  state.phase = "end";
  state.screen = "end";
  state.winner = won ? "you" : "vex";
  state.banner = null;
  return state;
}
