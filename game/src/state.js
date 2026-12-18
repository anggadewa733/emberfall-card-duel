// state.js — Emberfall Duel game state and rules: turns, lanes, clashes,
// Kindle combo, suit triangle, spells, shield, win and loss.

import { CARD_LIBRARY, WARDEN_LIBRARY, SUITS, buildDeck, freshCard } from "./cards.js";

export const LANE_NAMES = ["Ember Lane", "Tide Lane", "Thorn Lane"];
export const START_LIFE = 20;
export const MAX_ENERGY = 8;

export function seededRng(seed) {
  let value = seed >>> 0 || 1;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function newGame(seed = 1) {
  const rng = seededRng(seed);
  const state = {
    screen: "title",
    seed,
    round: 1,
    phase: "player",
    player: makeSide(buildDeck(CARD_LIBRARY, 2, rng)),
    warden: makeSide(buildDeck(WARDEN_LIBRARY, 3, rng)),
    lanes: [emptyLane(), emptyLane(), emptyLane()],
    selected: -1,
    suitsPlayedThisTurn: [],
    banner: "",
    log: "The Warden waits beyond the three lanes.",
    floaters: [],
    stats: { played: 0, kindles: 0, clashesWon: 0, damageDealt: 0, damageTaken: 0 },
    intent: [],
    rngState: seed,
  };
  drawCards(state, state.player, 5);
  drawCards(state, state.warden, 5);
  state.player.energy = energyForRound(1);
  state.player.maxEnergy = energyForRound(1);
  return state;
}

function makeSide(deck) {
  return { life: START_LIFE, shield: 0, energy: 3, maxEnergy: 3, hand: [], deck, discard: [] };
}

function emptyLane() {
  return { player: null, warden: null };
}

export function energyForRound(round) {
  return Math.min(MAX_ENERGY, 2 + round);
}

export function drawCards(state, side, count) {
  for (let i = 0; i < count; i++) {
    if (side.deck.length === 0 && side.discard.length > 0) {
      side.deck = side.discard.splice(0).reverse();
    }
    const card = side.deck.pop();
    if (card && side.hand.length < 7) side.hand.push(card);
    else if (card) side.discard.push(card);
  }
}

export function effectivePower(card, opposingCard) {
  if (!card) return 0;
  let power = card.power + (card.bonus || 0);
  if (opposingCard && SUITS[card.suit].beats === opposingCard.suit) power += 1;
  return power;
}

export function suitAdvantage(card, opposingCard) {
  return Boolean(card && opposingCard && SUITS[card.suit].beats === opposingCard.suit);
}

export function canAfford(state, handIndex) {
  const card = state.player.hand[handIndex];
  return Boolean(card && card.cost <= state.player.energy && state.phase === "player");
}

// Play a hand card: creatures need a free lane, spells resolve instantly.
// Returns an event string for sound/animation, or null when illegal.
export function playPlayerCard(state, handIndex, laneIndex) {
  if (!canAfford(state, handIndex)) return null;
  const card = state.player.hand[handIndex];
  if (card.kind === "creature" && state.lanes[laneIndex].player) return null;
  state.player.hand.splice(handIndex, 1);
  state.player.energy -= card.cost;
  state.selected = -1;
  state.stats.played += 1;

  const kindled = state.suitsPlayedThisTurn.includes(card.suit);
  state.suitsPlayedThisTurn.push(card.suit);
  if (kindled && card.kind === "creature") {
    card.bonus += 2;
    state.stats.kindles += 1;
    state.banner = `KINDLE! Second ${SUITS[card.suit].name} card: +2 power`;
  } else if (kindled) {
    state.banner = `KINDLE! ${SUITS[card.suit].name} chain grows`;
  } else {
    state.banner = "";
  }

  if (card.kind === "creature") {
    card.justPlayed = true;
    state.lanes[laneIndex].player = card;
    state.log = `You play ${card.name} (${effectivePower(card, state.lanes[laneIndex].warden)}) into ${LANE_NAMES[laneIndex]}.`;
    return "play-creature";
  }
  resolveSpell(state, card, "player");
  state.player.discard.push(card);
  return "play-spell";
}

export function resolveSpell(state, card, caster) {
  const self = caster === "player" ? state.player : state.warden;
  const foe = caster === "player" ? state.warden : state.player;
  if (card.ability === "burn") {
    dealDamage(state, foe, card.amount, caster === "player" ? "warden" : "player");
    state.log = `${card.name} burns for ${card.amount}.`;
  } else if (card.ability === "heal") {
    self.life = Math.min(START_LIFE + 5, self.life + card.amount);
    addFloater(state, caster, `+${card.amount} LIFE`, "heal");
    state.log = `${card.name} restores ${card.amount} life.`;
  } else if (card.ability === "draw") {
    drawCards(state, self, card.amount);
    state.log = `${card.name}: draw ${card.amount}.`;
  } else if (card.ability === "shield") {
    self.shield += card.amount;
    addFloater(state, caster, `+${card.amount} SHIELD`, "shield");
    state.log = `${card.name} raises ${card.amount} shield.`;
  } else if (card.ability === "surge") {
    for (const lane of state.lanes) {
      const mine = caster === "player" ? lane.player : lane.warden;
      if (mine) mine.bonus += card.amount;
    }
    state.banner = `STARLIGHT SURGE: your lanes +${card.amount} power`;
    state.log = `${card.name} empowers every lane you hold.`;
  }
  checkEnd(state);
}

export function dealDamage(state, side, amount, sideName) {
  const blocked = Math.min(side.shield, amount);
  side.shield -= blocked;
  const through = amount - blocked;
  side.life -= through;
  addFloater(state, sideName, blocked ? `-${through} (${blocked} blocked)` : `-${through} LIFE`, "damage");
  if (sideName === "warden") state.stats.damageDealt += through;
  else state.stats.damageTaken += through;
  checkEnd(state);
  return through;
}

export function addFloater(state, side, text, kind) {
  state.floaters.push({ side, text, kind, id: Math.random().toString(36).slice(2) });
}

// End of the player's turn: every occupied lane clashes, excess power
// spills into life, both creatures then fall to discard.
export function resolveClashes(state) {
  const events = [];
  state.lanes.forEach((lane, index) => {
    const mine = lane.player;
    const theirs = lane.warden;
    if (!mine && !theirs) return;
    const myPower = effectivePower(mine, theirs);
    const theirPower = effectivePower(theirs, mine);
    if (mine && theirs) {
      if (myPower > theirPower) {
        dealDamage(state, state.warden, myPower - theirPower, "warden");
        state.stats.clashesWon += 1;
        events.push(`${LANE_NAMES[index]}: ${mine.name} ${myPower} beats ${theirs.name} ${theirPower}`);
      } else if (theirPower > myPower) {
        dealDamage(state, state.player, theirPower - myPower, "player");
        events.push(`${LANE_NAMES[index]}: ${theirs.name} ${theirPower} beats ${mine.name} ${myPower}`);
      } else {
        events.push(`${LANE_NAMES[index]}: ${myPower} vs ${theirPower} — both fall, no spill`);
      }
    } else if (mine) {
      dealDamage(state, state.warden, myPower, "warden");
      state.stats.clashesWon += 1;
      events.push(`${LANE_NAMES[index]}: ${mine.name} strikes unopposed for ${myPower}`);
    } else {
      dealDamage(state, state.player, theirPower, "player");
      events.push(`${LANE_NAMES[index]}: ${theirs.name} strikes unopposed for ${theirPower}`);
    }
    if (mine) state.player.discard.push(mine);
    if (theirs) state.warden.discard.push(theirs);
    lane.player = null;
    lane.warden = null;
  });
  state.log = events.join(" · ") || "No lane clashed.";
  return events;
}

export function startPlayerTurn(state) {
  state.round += 1;
  state.phase = "player";
  state.suitsPlayedThisTurn = [];
  state.banner = "";
  state.player.maxEnergy = energyForRound(state.round);
  state.player.energy = state.player.maxEnergy;
  drawCards(state, state.player, 2);
  drawCards(state, state.warden, 1);
  state.log = `Round ${state.round}. The Warden's intent is face-up — counter it.`;
}

export function checkEnd(state) {
  if (state.warden.life <= 0 && state.screen === "table") state.screen = "win";
  else if (state.player.life <= 0 && state.screen === "table") state.screen = "loss";
  return state.screen;
}

// Deterministic mid-game table for the cover screenshot: round 4,
// lives 16 vs 11, every lane filled on both sides, intent face-up.
export function coverState() {
  const state = newGame(1);
  state.screen = "table";
  state.round = 4;
  state.player.life = 16;
  state.player.shield = 3;
  state.warden.life = 11;
  state.player.energy = 4;
  state.player.maxEnergy = 6;
  state.player.hand = [
    freshCard("ash-lancer", "h1"), freshCard("healing-rain", "h2"),
    freshCard("briar-golem", "h3"), freshCard("starlight-surge", "h4"),
    freshCard("ember-phoenix", "h5"),
  ];
  state.warden.hand = state.warden.hand.slice(0, 4);
  state.lanes[0].player = freshCard("magma-brute", "l0p");
  state.lanes[0].warden = freshCard("w-thorn-warden", "l0w");
  state.lanes[1].player = freshCard("tide-knight", "l1p");
  state.lanes[1].warden = freshCard("w-ember-hound", "l1w");
  state.lanes[2].player = freshCard("star-acolyte", "l2p");
  state.lanes[2].player.bonus = 2;
  state.lanes[2].warden = freshCard("w-drown-witch", "l2w");
  state.intent = [
    { card: freshCard("w-furnace-ogre", "i1"), lane: 0 },
    { card: freshCard("w-ash-volley", "i2"), lane: -1 },
  ];
  state.banner = "KINDLE! Second Star card: +2 power";
  state.log = "Round 4 — counter the Warden's face-up intent, then end turn to clash.";
  state.stats = { played: 9, kindles: 2, clashesWon: 4, damageDealt: 9, damageTaken: 4 };
  return state;
}

export function endState(won) {
  const state = coverState();
  state.screen = won ? "win" : "loss";
  state.warden.life = won ? 0 : 6;
  state.player.life = won ? 13 : 0;
  state.round = won ? 7 : 8;
  return state;
}
