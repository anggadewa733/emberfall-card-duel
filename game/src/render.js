// render.js — DOM rendering for every screen: title, the dense duel table
// (both hands, three lanes, intent, HUD), win flourish and loss screen.

import { SUITS, suitSvg } from "./cards.js";
import { LANE_NAMES, effectivePower, suitAdvantage } from "./state.js";
import { intentSummary } from "./ai.js";

export function renderApp(root, state, handlers) {
  if (state.screen === "title") root.innerHTML = titleScreen();
  else if (state.screen === "win") root.innerHTML = endScreen(state, true);
  else if (state.screen === "loss") root.innerHTML = endScreen(state, false);
  else root.innerHTML = tableScreen(state);
  bindClicks(root, handlers);
  spawnFloaters(root, state);
  if (state.screen === "win") spawnConfetti(root);
}

function bindClicks(root, handlers) {
  root.querySelectorAll("[data-action]").forEach((el) => {
    el.addEventListener("click", () => handlers.onAction(el.dataset.action, el.dataset));
  });
}

function spawnFloaters(root, state) {
  for (const floater of state.floaters.splice(0)) {
    const host = root.querySelector(floater.side === "warden" ? ".warden-life" : ".player-life");
    if (!host) continue;
    const tag = document.createElement("span");
    tag.className = `floater floater-${floater.kind}`;
    tag.textContent = floater.text;
    host.appendChild(tag);
    host.classList.add("shake");
    setTimeout(() => tag.remove(), 1600);
  }
}

function spawnConfetti(root) {
  const stage = root.querySelector(".end-screen");
  if (!stage || stage.dataset.confetti) return;
  stage.dataset.confetti = "1";
  const colours = ["#ff7a1a", "#1ea7ff", "#35d461", "#ffc21c", "#ffffff"];
  for (let i = 0; i < 90; i++) {
    const piece = document.createElement("i");
    piece.className = "confetti";
    piece.style.left = `${(i * 37) % 100}%`;
    piece.style.background = colours[i % colours.length];
    piece.style.animationDelay = `${(i % 18) * 0.14}s`;
    piece.style.transform = `rotate(${(i * 53) % 360}deg)`;
    stage.appendChild(piece);
  }
}

// One readable card face: cost gem top-left, huge power, suit shape large,
// name and short ability text. Used for hand, lanes and intent alike.
export function cardFace(card, options = {}) {
  const suit = SUITS[card.suit];
  const power = options.power ?? card.power + (card.bonus || 0);
  const classes = ["card", `suit-${card.suit}`, options.extra || ""].join(" ");
  const bonus = card.bonus ? `<span class="bonus">+${card.bonus}</span>` : "";
  const advantage = options.advantage ? `<span class="advantage">SUIT +1</span>` : "";
  const powerBlock = card.kind === "creature"
    ? `<div class="card-power"><span class="power-number">${power}</span>${bonus}<span class="power-label">POWER</span></div>`
    : `<div class="card-power spell-power"><span class="power-number">${card.amount}</span><span class="power-label">${spellLabel(card)}</span></div>`;
  return `<article class="${classes}" ${options.attrs || ""} style="--suit:${suit.color};--suit-dark:${suit.dark}">
    <span class="cost-gem" title="Energy cost">${card.cost}</span>
    <span class="card-suit-name">${suit.name.toUpperCase()}</span>
    <div class="card-art">${suitSvg(card.suit, options.artSize || 52)}</div>
    <h3 class="card-name">${card.name}</h3>
    ${powerBlock}
    <p class="card-text">${card.text}</p>
    ${advantage}
  </article>`;
}

function spellLabel(card) {
  return { burn: "DAMAGE", heal: "HEAL", draw: "DRAW", shield: "SHIELD", surge: "LANE +PWR" }[card.ability] || "SPELL";
}

function cardBack(index) {
  return `<div class="card card-back" style="--deal:${index}"><span class="back-flame">${suitSvg("ember", 34)}</span><span>WARDEN</span></div>`;
}

function energyPips(side) {
  let pips = "";
  for (let i = 0; i < side.maxEnergy; i++) {
    pips += `<i class="pip ${i < side.energy ? "pip-on" : "pip-off"}"></i>`;
  }
  return `<span class="energy-pips" title="Energy">${pips}</span>`;
}

function lifeBlock(side, label, cls) {
  const shield = side.shield ? `<span class="shield-badge">SHIELD ${side.shield}</span>` : "";
  return `<div class="life-block ${cls}"><span class="life-label">${label}</span>
    <span class="life-number">${side.life}</span><span class="life-heart">LIFE</span>${shield}</div>`;
}

function laneColumn(state, index) {
  const lane = state.lanes[index];
  const wardenCard = lane.warden
    ? cardFace(lane.warden, { extra: "lane-card foe", power: effectivePower(lane.warden, lane.player), advantage: suitAdvantage(lane.warden, lane.player), artSize: 40 })
    : `<div class="lane-slot empty-slot">WARDEN<br>EMPTY</div>`;
  const playerCard = lane.player
    ? cardFace(lane.player, { extra: "lane-card mine", power: effectivePower(lane.player, lane.warden), advantage: suitAdvantage(lane.player, lane.warden), artSize: 40 })
    : `<div class="lane-slot empty-slot ${state.selected >= 0 ? "slot-ready" : ""}" data-action="lane" data-lane="${index}">PLAY HERE<br><kbd>${"QWE"[index]}</kbd></div>`;
  const clash = lane.player && lane.warden
    ? `<span class="clash-score">${effectivePower(lane.warden, lane.player)} vs ${effectivePower(lane.player, lane.warden)}</span>`
    : `<span class="clash-score clash-idle">VS</span>`;
  return `<section class="lane" aria-label="${LANE_NAMES[index]}">
    <div class="lane-side">${wardenCard}</div>
    <div class="lane-mid"><span class="lane-name">${LANE_NAMES[index].toUpperCase()}</span>${clash}</div>
    <div class="lane-side">${playerCard}</div>
  </section>`;
}

function handRow(state) {
  return state.player.hand.map((card, index) => {
    const affordable = card.cost <= state.player.energy;
    const selected = state.selected === index;
    return cardFace(card, {
      extra: `hand-card ${selected ? "card-selected" : ""} ${affordable ? "" : "card-dim"}`,
      attrs: `data-action="hand" data-index="${index}" style="--deal:${index};--suit:${SUITS[card.suit].color};--suit-dark:${SUITS[card.suit].dark}"`,
      artSize: 46,
    }).replace("</article>", `<span class="hand-key">${index + 1}</span></article>`);
  }).join("");
}

function intentRow(state) {
  if (!state.intent.length) return `<div class="intent-empty">Warden intent: gathering strength</div>`;
  return state.intent.map(({ card, lane }) => `
    <div class="intent-card-wrap">
      ${cardFace(card, { extra: "intent-card", artSize: 34 })}
      <span class="intent-tag">${lane === -1 ? "CASTS NEXT" : `→ LANE ${lane + 1} NEXT`}</span>
    </div>`).join("");
}

export function tableScreen(state) {
  const banner = state.banner ? `<div class="combo-banner">${state.banner}</div>` : "";
  return `<main class="table">
    <header class="hud">
      <span class="hud-title">EMBERFALL DUEL</span>
      <span class="hud-round">ROUND ${state.round}</span>
      <span class="hud-legend">${suitSvg("ember", 18)} Ember &gt; ${suitSvg("thorn", 18)} Thorn &gt; ${suitSvg("tide", 18)} Tide &gt; ${suitSvg("ember", 18)} Ember · suit win +1 · 2nd same suit = KINDLE +2</span>
      <span class="hud-score">SCORE ${state.stats.damageDealt * 10 + state.stats.clashesWon * 25}</span>
    </header>
    ${banner}
    <section class="warden-row">
      ${lifeBlock(state.warden, "THE WARDEN", "warden-life")}
      <div class="warden-hand" aria-label="Warden hand">${state.warden.hand.map((_, i) => cardBack(i)).join("")}
        <span class="pile-counts">Deck ${state.warden.deck.length} · Discard ${state.warden.discard.length}</span></div>
      <div class="intent-box"><span class="intent-title">WARDEN INTENT — COUNTER IT</span>
        <div class="intent-cards">${intentRow(state)}</div></div>
    </section>
    <section class="lanes">${[0, 1, 2].map((i) => laneColumn(state, i)).join("")}</section>
    <section class="player-row">
      ${lifeBlock(state.player, "YOU", "player-life")}
      <div class="player-controls">
        <span class="energy-label">ENERGY ${state.player.energy}/${state.player.maxEnergy}</span>
        ${energyPips(state.player)}
        <button class="end-turn" data-action="end-turn">END TURN — CLASH <kbd>Enter</kbd></button>
        <span class="pile-counts">Deck ${state.player.deck.length} · Discard ${state.player.discard.length}</span>
      </div>
      <p class="log-line">${state.log}</p>
    </section>
    <section class="hand" aria-label="Your hand">${handRow(state)}</section>
    <footer class="controls-hint">Click a card, then a lane — or keys <kbd>1–5</kbd> select · <kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd> lane · <kbd>Enter</kbd> end turn · <kbd>R</kbd> restart · Spells cast on click</footer>
  </main>`;
}

export function titleScreen() {
  const showcase = ["ember-phoenix", "abyss-serpent", "briar-golem", "nova-herald"];
  return `<main class="title-screen">
    <p class="title-kicker">A THREE-LANE CARD DUEL</p>
    <h1 class="title-logo">EMBERFALL<br><span>DUEL</span></h1>
    <p class="title-sub">Outplay the Warden across three lanes. Its next move is always face-up — read it, counter it, kindle your suits.</p>
    <div class="title-cards">${showcase.map((id, i) => titleCard(id, i)).join("")}</div>
    <button class="start-button" data-action="start">START DUEL <kbd>Enter</kbd></button>
    <div class="title-rules">
      <span>${suitSvg("ember", 22)} Ember beats Thorn</span>
      <span>${suitSvg("thorn", 22)} Thorn beats Tide</span>
      <span>${suitSvg("tide", 22)} Tide beats Ember</span>
      <span>${suitSvg("star", 22)} Star empowers all</span>
      <span>2nd card of a suit = <b>KINDLE +2</b></span>
      <span>Life 20 vs 20 · excess power spills</span>
    </div>
  </main>`;
}

function titleCard(id, index) {
  const names = {
    "ember-phoenix": ["Ember Phoenix", "ember", 5, 7, "Returns as fire and feathers."],
    "abyss-serpent": ["Abyss Serpent", "tide", 5, 8, "It was never really asleep."],
    "briar-golem": ["Briar Golem", "thorn", 3, 5, "A hedge that decided to walk."],
    "nova-herald": ["Nova Herald", "star", 6, 9, "The sky sends its regards."],
  }[id];
  return cardFace(
    { name: names[0], suit: names[1], cost: names[2], power: names[3], kind: "creature", text: names[4], bonus: 0 },
    { extra: "title-card", attrs: `style="--deal:${index};--suit:${SUITS[names[1]].color};--suit-dark:${SUITS[names[1]].dark}"`, artSize: 54 },
  );
}

export function endScreen(state, won) {
  const s = state.stats;
  return `<main class="end-screen ${won ? "end-win" : "end-loss"}">
    <p class="title-kicker">${won ? "THE LANES ARE YOURS" : "THE WARDEN KEEPS THE GATE"}</p>
    <h1 class="end-logo">${won ? "VICTORY!" : "DEFEAT"}</h1>
    <p class="end-sub">${won
      ? `The Warden falls in round ${state.round}. Ember, tide and thorn bow to you.`
      : `Your life reaches 0 in round ${state.round}. The Warden still holds ${state.warden.life} life.`}</p>
    <div class="end-stats">
      <span><b>${state.player.life}</b> your life</span>
      <span><b>${state.warden.life}</b> Warden life</span>
      <span><b>${s.clashesWon}</b> lanes won</span>
      <span><b>${s.kindles}</b> kindles</span>
      <span><b>${s.damageDealt}</b> damage dealt</span>
      <span><b>${s.played}</b> cards played</span>
    </div>
    <button class="start-button" data-action="restart">PLAY AGAIN <kbd>R</kbd></button>
    <p class="controls-hint">Final score ${s.damageDealt * 10 + s.clashesWon * 25 + (won ? 200 : 0)}</p>
  </main>`;
}
