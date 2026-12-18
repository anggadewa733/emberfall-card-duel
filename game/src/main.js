// main.js — Emberfall Duel entry point: wires state, Warden AI, rendering,
// input and sound into the turn loop, plus deterministic screenshot states.

import { newGame, coverState, endState, playPlayerCard, resolveClashes, startPlayerTurn, checkEnd } from "./state.js";
import { planWardenIntent, executeWardenIntent } from "./ai.js";
import { renderApp } from "./render.js";
import { bindKeyboard } from "./input.js";
import { sfx } from "./audio.js";

const root = document.getElementById("app");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 1);
let state = initialState();
let busy = false;

function initialState() {
  const shot = params.get("shot");
  if (shot === "cover") return coverState();
  if (shot === "win") return endState(true);
  if (shot === "loss") return endState(false);
  if (shot === "title") return newGame(seed);
  return newGame(seed);
}

function draw() {
  if (params.get("shot")) document.body.classList.add("shot-mode");
  renderApp(root, state, { onAction });
  window.__emberfall = { state, selectCard, playToLane, endTurn, startDuel };
}

function startDuel() {
  state = newGame(seed + Math.floor(Math.random() * 1000));
  state.screen = "table";
  planWardenIntent(state);
  sfx.deal();
  draw();
}

function selectCard(index) {
  if (state.screen !== "table" || busy) return;
  const card = state.player.hand[index];
  if (!card) return;
  if (card.kind === "spell") { castSpell(index); return; }
  state.selected = state.selected === index ? -1 : index;
  sfx.select();
  draw();
}

function castSpell(index) {
  const card = state.player.hand[index];
  const event = playPlayerCard(state, index, -1);
  if (!event) { state.log = `Not enough energy for ${card.name} (cost ${card.cost}).`; draw(); return; }
  if (state.banner.includes("KINDLE")) sfx.kindle(); else sfx.playSpell();
  checkEnd(state);
  if (state.screen === "win") sfx.win();
  draw();
}

function playToLane(laneIndex) {
  if (state.screen !== "table" || busy || state.selected < 0) return;
  const card = state.player.hand[state.selected];
  if (state.lanes[laneIndex].player) {
    state.log = `Lane ${laneIndex + 1} is occupied — pick a free lane.`;
    draw();
    return;
  }
  const event = playPlayerCard(state, state.selected, laneIndex);
  if (!event) {
    state.log = `Not enough energy for ${card.name} (cost ${card.cost}, you have ${state.player.energy}).`;
    draw();
    return;
  }
  if (state.banner.includes("KINDLE")) sfx.kindle(); else sfx.playCreature();
  draw();
}

function endTurn() {
  if (state.screen !== "table" || busy) return;
  busy = true;
  state.selected = -1;
  sfx.clash();
  resolveClashes(state);
  draw();
  setTimeout(() => {
    if (checkEnd(state) !== "table") { finishSound(); busy = false; draw(); return; }
    const played = executeWardenIntent(state);
    if (played.length) state.log = `Warden plays its intent: ${played.join(", ")}.`;
    if (checkEnd(state) !== "table") { finishSound(); busy = false; draw(); return; }
    startPlayerTurn(state);
    planWardenIntent(state);
    sfx.deal();
    busy = false;
    draw();
  }, 650);
}

function finishSound() {
  if (state.screen === "win") sfx.win();
  if (state.screen === "loss") sfx.loss();
}

function onAction(action, dataset) {
  if (action === "start" || action === "restart") startDuel();
  else if (action === "hand") selectCard(Number(dataset.index));
  else if (action === "lane") playToLane(Number(dataset.lane));
  else if (action === "end-turn") endTurn();
}

bindKeyboard({
  selectCard,
  playToLane,
  confirm() {
    if (state.screen === "title" || state.screen === "win" || state.screen === "loss") startDuel();
    else endTurn();
  },
  restart: startDuel,
  deselect() { state.selected = -1; draw(); },
});

draw();
