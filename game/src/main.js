// Gavel & Gold — entry point: wires state, Madame Vex, rendering, input
// and sound into the auction loop, plus deterministic screenshot states
// (?shot=cover|title|win|loss&seed=1) and a headless self-test (?test=1).

import {
  coverState, currentLot, endState, newGame, nextLot, playerFold, playerPlay, scoreOf,
} from "./state.js";
import { vexOpen, vexRespond } from "./ai.js";
import { renderApp } from "./render.js";
import { bindKeyboard } from "./input.js";
import { sfx, sfxForEvent } from "./audio.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 1);
const shot = params.get("shot");
const testMode = params.get("test") === "1";
const root = document.getElementById("app");

let state = initialState();
let timers = [];

function initialState() {
  if (shot === "cover") return coverState();
  if (shot === "win") return endState(true);
  if (shot === "loss") return endState(false);
  return newGame(seed); // title screen over a fresh table
}

function render() {
  renderApp(root, state);
  if (!testMode) {
    document.title = state.screen === "play"
      ? `Gavel & Gold — lot ${Math.min(state.round + 1, 8)}/8 · you ${scoreOf(state, "you")} vs vex ${scoreOf(state, "vex")}`
      : "Gavel & Gold — 8-Lot Auction Duel · 40 Coins · 5-Card Hands · +10 Sets";
  }
}

function later(fn, ms) {
  timers.push(setTimeout(fn, testMode ? 0 : ms));
}

function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
}

function playEvents(events) {
  events.forEach(sfxForEvent);
}

// After the gavel: pause on the banner, then bring out the next lot and
// let Madame Vex open the bidding.
function afterSold() {
  later(() => {
    const { ended } = nextLot(state);
    if (ended) {
      if (state.winner === "you") sfx.win();
      else if (state.winner === "vex") sfx.loss();
      render();
      return;
    }
    playEvents(vexOpen(state));
    render();
  }, 1700);
}

function startGame() {
  clearTimers();
  state = newGame(seed + Math.floor(Math.random() * 100000));
  state.screen = "play";
  playEvents(vexOpen(state));
  render();
}

function playCard(index) {
  if (state.screen !== "play") return;
  const result = playerPlay(state, index);
  if (!result.ok) {
    sfx.denied();
    return;
  }
  playEvents(result.events);
  render();
  if (state.phase === "sold") afterSold();
  else if (result.vexToMove) {
    later(() => {
      playEvents(vexRespond(state));
      render();
      if (state.phase === "sold") afterSold();
    }, 800);
  }
}

function fold() {
  if (state.screen !== "play") return;
  const result = playerFold(state);
  if (!result.ok) return;
  playEvents(result.events);
  render();
  if (state.phase === "sold") afterSold();
}

function confirm() {
  if (state.screen === "title" || state.screen === "end") startGame();
}

root.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  if (action === "play") playCard(Number(button.dataset.index));
  else if (action === "fold") fold();
  else if (action === "start" || action === "restart") startGame();
});

bindKeyboard({ playCard, fold, restart: startGame, confirm });

if (shot) document.body.classList.add("shot-mode");
render();

// Handle for headless verification; harmless in normal play.
window.GG = { get state() { return state; }, playCard, fold, startGame };

// ?test=1 — greedy auto-player: appraise, bid the smallest card that beats
// Vex without passing the estimate, otherwise fold. Writes a JSON verdict
// into #testlog so a headless browser can prove a full game completes.
if (testMode) {
  const errors = [];
  window.addEventListener("error", (e) => errors.push(String(e.message)));
  state = newGame(seed);
  state.screen = "play";
  vexOpen(state);
  render();
  let steps = 0;
  const tick = () => {
    steps += 1;
    if (state.screen === "end" || steps > 300) {
      const log = document.createElement("div");
      log.id = "testlog";
      log.textContent = JSON.stringify({
        screen: state.screen,
        winner: state.winner,
        youScore: scoreOf(state, "you"),
        vexScore: scoreOf(state, "vex"),
        lotsSold: state.lots.filter((l) => l.soldTo).length,
        round: state.round,
        phase: state.phase,
        bid: state.bid,
        yourHand: state.you.hand.map((c) => c.kind + (c.value ?? "")),
        yourCoins: state.you.coins,
        steps,
        errors,
      });
      document.body.appendChild(log);
      document.title = "GG-TEST-DONE";
      return;
    }
    if (state.phase === "your-move") {
      const lot = currentLot(state);
      const hand = state.you.hand;
      const appraiseIdx = hand.findIndex((c) => c.kind === "appraise");
      const cap = Math.min(state.appraised ? lot.trueVal : lot.est, state.you.coins);
      const bids = hand
        .map((c, i) => ({ c, i }))
        .filter(({ c }) => c.kind === "bid" && c.value > state.bid.amount && c.value <= cap)
        .sort((a, b) => a.c.value - b.c.value);
      const sniperIdx = hand.findIndex((c) => c.kind === "sniper");
      const bluffIdx = hand.findIndex((c) => c.kind === "bluff");
      const foldIdx = hand.findIndex((c) => c.kind === "fold");
      if (appraiseIdx >= 0 && !state.appraised) playCard(appraiseIdx);
      else if (bids.length) playCard(bids[0].i);
      else if (sniperIdx >= 0 && state.bid.by === "vex" && state.bid.amount + 2 <= cap) playCard(sniperIdx);
      else if (bluffIdx >= 0 && state.bid.amount + 5 <= cap + 5 && state.bid.amount < cap) playCard(bluffIdx);
      else if (foldIdx >= 0) playCard(foldIdx);
      else fold();
    }
    setTimeout(tick, 5);
  };
  setTimeout(tick, 5);
}
