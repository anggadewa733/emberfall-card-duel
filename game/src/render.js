// Gavel & Gold — every screen as DOM: the dense auction table (both hands
// face-up, lot centre stage, bid panel, collections, next-lot queue),
// title overlay and the final reckoning. Numbers are big on purpose:
// the whole game must read at thumbnail size.

import { SET_BONUS, SPECIALS, cardLabel, iconSvg } from "./cards.js";
import {
  HAND_SIZE, START_COINS, TOTAL_LOTS, canPlay, collectionValue, currentLot,
  scoreOf, setCounts,
} from "./state.js";

const GAVEL = `<svg class="gavel" viewBox="0 0 100 100" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round">
    <path d="M30 22 L58 50"/><path d="M18 34 L34 18"/><path d="M26 42 L42 26"/>
    <path d="M52 44 L68 60"/><path d="M58 62 L44 76"/>
    <path d="M16 90 H84"/><path d="M28 82 H72"/>
  </g></svg>`;

function coinDisc(amount, cls = "") {
  return `<span class="coins ${cls}"><span class="coin-face">G</span>${amount}</span>`;
}

function collectionChips(state, who) {
  const items = state[who].collection.map((i) => {
    const lot = state.lots[i];
    return `<span class="chip" title="${lot.name}">${iconSvg(lot.icon)}<b>${lot.trueVal}</b><small>${lot.set}</small></span>`;
  });
  return items.length ? items.join("") : `<span class="chip empty">no lots yet</span>`;
}

function setProgress(state, who) {
  const counts = setCounts(state, who);
  const lot = state.round < TOTAL_LOTS ? currentLot(state) : null;
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([set, n]) => {
      const live = lot && lot.set === set && n === 2;
      const done = n >= 3;
      const label = done ? `${set} SET COMPLETE +${SET_BONUS}`
        : `${set} SET ${n}/3${live ? ` — win this lot for +${SET_BONUS}` : ""}`;
      return `<span class="set-tag ${done ? "done" : live ? "live" : ""}">${label}</span>`;
    }).join("");
}

function bidCard(state, card, index, owner) {
  const special = card.kind !== "bid";
  const face = special
    ? `<span class="card-kind">${SPECIALS[card.kind].label}</span>
       <span class="card-tag">${SPECIALS[card.kind].tag}</span>
       <span class="card-text">${SPECIALS[card.kind].text}</span>`
    : `<span class="card-value">${card.value}</span><span class="card-tag">BID</span>`;
  if (owner === "vex") {
    return `<div class="card vex-card ${special ? "special" : ""}">${face}</div>`;
  }
  const check = canPlay(state, card);
  return `<button class="card your-card ${special ? "special" : ""} ${check.ok ? "playable" : "blocked"}"
    data-action="play" data-index="${index}" ${check.ok ? "" : "disabled"}
    title="${check.ok ? "Play this card" : check.reason}">
    ${face}<span class="key-hint">${index + 1}</span>
    ${check.ok ? "" : `<span class="blocked-why">${check.reason}</span>`}
  </button>`;
}

function lotCard(state) {
  // After the final lot the end overlay covers the table; keep showing
  // the last lot underneath instead of reading past the catalogue.
  const lot = state.lots[Math.min(state.round, TOTAL_LOTS - 1)];
  const mine = setCounts(state, "you")[lot.set] || 0;
  const hers = setCounts(state, "vex")[lot.set] || 0;
  const setNote = mine === 2 ? `YOUR ${lot.set} SET 2/3 = +${SET_BONUS} BONUS`
    : hers === 2 ? `VEX ${lot.set} SET 2/3 — BLOCK HER`
    : `${lot.set} SET · collect 3 for +${SET_BONUS}`;
  const value = state.appraised
    ? `<div class="lot-value appraised"><small>TRUE VALUE</small>${lot.trueVal}</div>`
    : `<div class="lot-value"><small>ESTIMATED VALUE</small>${lot.est}</div>`;
  return `<div class="lot-card">
    <div class="lot-head">LOT ${Math.min(state.round + 1, TOTAL_LOTS)} OF ${TOTAL_LOTS}</div>
    ${iconSvg(lot.icon, "lot-icon")}
    <div class="lot-name">${lot.name}</div>
    ${value}
    <div class="lot-set">${setNote}</div>
  </div>`;
}

// Rival intent, readable at a glance: what Vex wants from this lot (the
// same obsessions ai.js prices in) plus the strongest card she is holding
// face-up, so her next move is never a mystery.
function vexIntent(state) {
  const lot = state.lots[Math.min(state.round, TOTAL_LOTS - 1)];
  const hers = setCounts(state, "vex")[lot.set] || 0;
  const yours = setCounts(state, "you")[lot.set] || 0;
  const want = hers === 2 ? `completes her ${lot.set} SET +${SET_BONUS} — she pays up`
    : yours === 2 ? `blocks your ${lot.set} SET — spite bidding`
    : lot.set === "ROYAL" ? "ROYAL lot — she overpays for crowns"
    : "value bidder — folds past the estimate";
  const topBid = Math.max(0, ...state.vex.hand
    .filter((c) => c.kind === "bid").map((c) => c.value));
  const specials = state.vex.hand
    .filter((c) => c.kind !== "bid").map((c) => SPECIALS[c.kind].label);
  const holding = [`top card ${topBid}`, ...specials].join(" · ");
  return `<div class="vex-intent"><b>VEX INTENT:</b> ${want}<br>
    <span>her hand: ${holding} · ${state.vex.coins} coins</span></div>`;
}

function bidPanel(state) {
  const { bid, phase } = state;
  const lot = state.lots[Math.min(state.round, TOTAL_LOTS - 1)];
  const value = state.appraised ? lot.trueVal : lot.est;
  const valueWord = state.appraised ? "TRUE VALUE" : "EST VALUE";
  let headline;
  if (phase === "sold") headline = `<div class="bid-who sold-word">SOLD</div>`;
  else if (bid.by === "vex") headline = `<div class="bid-who vex">MADAME VEX BIDS</div><div class="bid-amount">${bid.amount}</div>`;
  else if (bid.by === "you") headline = `<div class="bid-who you">YOU LEAD AT</div><div class="bid-amount">${bid.amount}</div>`;
  else headline = `<div class="bid-who">NO BID YET</div><div class="bid-amount">0</div>`;
  const margin = value - bid.amount;
  const versus = phase === "sold" ? ""
    : `<div class="bid-versus">BID <b>${bid.amount}</b> vs ${valueWord} <b>${value}</b>
       <span>(${margin >= 0 ? "+" : ""}${margin} margin)</span></div>`;
  const sub = phase === "vex-thinking" ? "Vex is deciding…"
    : phase === "sold" ? "the gavel has fallen"
    : bid.by === "vex" ? `beat ${bid.amount}, bluff +5, snipe at ${bid.amount + 2} — or fold`
    : "name your price";
  return `<div class="bid-panel ${phase === "sold" ? "slammed" : ""}">
    ${GAVEL}${headline}${versus}<div class="bid-sub">${sub}</div>
    ${phase === "sold" ? "" : vexIntent(state)}
  </div>`;
}

function nextQueue(state) {
  const upcoming = state.lots.slice(state.round + 1, state.round + 4);
  if (!upcoming.length) return `<div class="queue"><div class="queue-head">FINAL LOT</div></div>`;
  const rows = upcoming.map((lot) =>
    `<div class="queue-row">${iconSvg(lot.icon)}<span>${lot.name}</span><b>EST ${lot.est}</b><small>${lot.set}</small></div>`);
  return `<div class="queue"><div class="queue-head">NEXT LOTS</div>${rows.join("")}</div>`;
}

function banner(state) {
  if (!state.banner) return `<div class="banner idle">Eight lots. Forty coins. One rival who overpays for crowns.</div>`;
  return `<div class="banner ${state.banner.tone}">${state.banner.text}</div>`;
}

function playerPanel(state, who) {
  const isYou = who === "you";
  const name = isYou ? "YOU" : "MADAME VEX";
  const hand = state[who].hand.map((card, i) => bidCard(state, card, i, who)).join("");
  return `<section class="panel ${who}-panel">
    <div class="panel-head">
      <span class="panel-name ${who}">${name}</span>
      ${coinDisc(state[who].coins)}<span class="coins-word">COINS</span>
      <span class="score">SCORE <b>${scoreOf(state, who)}</b>
        <small>= ${state[who].coins} coins + ${collectionValue(state, who)} collection</small></span>
      <span class="goods">deck ${state[who].deck.length} cards</span>
      ${setProgress(state, who)}
    </div>
    <div class="collection">${collectionChips(state, who)}</div>
    <div class="hand ${who}-hand">${hand}</div>
  </section>`;
}

function table(state) {
  const youScore = scoreOf(state, "you");
  const vexScore = scoreOf(state, "vex");
  return `<div class="table">
    <header class="topbar">
      <div class="logo">GAVEL <span>&amp;</span> GOLD</div>
      <div class="round-pill">ROUND ${Math.min(state.round + 1, TOTAL_LOTS)}/${TOTAL_LOTS}</div>
      <div class="scoreboard"><span class="you">YOU ${youScore}</span><span class="dash">—</span><span class="vex">${vexScore} VEX</span></div>
    </header>
    <div class="scope-strip"><b>${TOTAL_LOTS} LOTS</b> · <b>${START_COINS} COINS</b> EACH ·
      <b>${HAND_SIZE}-CARD</b> HANDS, FACE-UP · SET OF 3 = <b>+${SET_BONUS}</b> ·
      SCORE = COINS + COLLECTION VALUE</div>
    ${playerPanel(state, "vex")}
    ${banner(state)}
    <section class="stage">
      ${lotCard(state)}
      <div class="stage-side">${bidPanel(state)}${nextQueue(state)}</div>
    </section>
    ${playerPanel(state, "you")}
    <footer class="controls">
      <button class="fold-btn" data-action="fold" ${state.phase === "your-move" ? "" : "disabled"}>FOLD LOT <kbd>F</kbd></button>
      <span class="hint">click a card or press <kbd>1</kbd>–<kbd>5</kbd> · number = your bid · <kbd>R</kbd> restart</span>
    </footer>
  </div>`;
}

function titleOverlay() {
  return `<div class="overlay">
    <div class="overlay-card">
      <div class="overlay-kicker">THE MIDNIGHT AUCTION</div>
      <h1>GAVEL <span>&amp;</span> GOLD</h1>
      <p class="overlay-sub">Madame Vex bids against you — and she cannot resist a crown.</p>
      <div class="scope-chips">
        <span><b>${TOTAL_LOTS}</b>LOTS</span>
        <span><b>${START_COINS}</b>COINS EACH</span>
        <span><b>${HAND_SIZE}</b>CARDS, FACE-UP</span>
        <span><b>+${SET_BONUS}</b>PER SET OF 3</span>
      </div>
      <ul class="rules">
        <li><b>Number card = your bid.</b> Beat her price or fold the lot.</li>
        <li><b>Score = coins + collection value.</b> Three of a set: <b>+${SET_BONUS}</b>.</li>
        <li><b>BLUFF</b> +5 fake · <b>SNIPER</b> steals at +2 · <b>FOLD</b> pays +2 · <b>APPRAISE</b> reveals truth.</li>
        <li>Estimates lie. Overpay and the banner will say so.</li>
      </ul>
      <button class="start-btn" data-action="start">ENTER THE AUCTION</button>
      <div class="overlay-keys">click / <kbd>1</kbd>–<kbd>5</kbd> bid · <kbd>F</kbd> fold · <kbd>R</kbd> restart</div>
    </div>
  </div>`;
}

function endOverlay(state) {
  const youScore = scoreOf(state, "you");
  const vexScore = scoreOf(state, "vex");
  const won = state.winner === "you";
  const draw = state.winner === "draw";
  const headline = draw ? "DEAD HEAT" : won ? "YOU WIN THE NIGHT" : "MADAME VEX WINS";
  const sub = draw ? "Same score. The auctioneer keeps the gavel warm."
    : won ? "You outbid, out-bluffed and outlasted her. The crown is yours."
    : "She takes the room — and the crown. Bid colder next time.";
  const ledger = state.lots.map((lot) => {
    const who = lot.soldTo === "you" ? "YOU" : lot.soldTo === "vex" ? "VEX" : "—";
    const diff = lot.soldTo === "none" ? "" : ` (${lot.trueVal - lot.price >= 0 ? "+" : ""}${lot.trueVal - lot.price})`;
    return `<div class="ledger-row ${lot.soldTo}">${iconSvg(lot.icon)}<span>${lot.name}</span><b>${who} ${lot.price ?? 0}</b><small>value ${lot.trueVal}${diff}</small></div>`;
  }).join("");
  return `<div class="overlay">
    <div class="overlay-card end-card">
      <div class="overlay-kicker">FINAL RECKONING</div>
      <h1 class="${won ? "win" : "loss"}">${headline}</h1>
      <div class="final-score"><span class="you">YOU ${youScore}</span><span class="dash">—</span><span class="vex">${vexScore} VEX</span></div>
      <p class="overlay-sub">${sub}</p>
      <div class="ledger">${ledger}</div>
      <button class="start-btn" data-action="restart">AUCTION AGAIN <kbd>R</kbd></button>
    </div>
  </div>`;
}

export function renderApp(root, state) {
  const overlay = state.screen === "title" ? titleOverlay()
    : state.screen === "end" ? endOverlay(state) : "";
  root.innerHTML = table(state) + overlay;
}
