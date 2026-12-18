// Gavel & Gold — catalogue: auction lots, bid cards, original SVG icons,
// and the seeded RNG that makes every screenshot state reproducible.

// Deterministic RNG (mulberry32) so ?seed= always deals the same auction.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Original line-art icons, drawn as inline SVG paths on a 100x100 grid.
// No emoji, no image assets: shape + label carry the category.
export const ICONS = {
  crown: "M14 74 L8 34 L32 52 L50 22 L68 52 L92 34 L86 74 Z M14 84 H86",
  gem: "M28 20 H72 L88 42 L50 84 L12 42 Z M12 42 H88 M28 20 L38 42 L50 84 M72 20 L62 42 L50 84",
  vase: "M38 12 H62 M42 12 C42 30 24 36 24 56 C24 76 36 88 50 88 C64 88 76 76 76 56 C76 36 58 30 58 12 M30 52 H70",
  clock: "M50 14 A36 36 0 1 0 50 86 A36 36 0 1 0 50 14 M50 30 V50 L66 60 M50 6 V14 M34 10 L50 14 L66 10",
  map: "M14 24 L38 14 L62 24 L86 14 V76 L62 86 L38 76 L14 86 Z M38 14 V76 M62 24 V86 M26 44 L44 36 L58 50",
  koi: "M12 56 C30 34 58 26 80 40 L92 26 L88 52 L92 78 L80 64 C58 78 30 74 12 56 Z M34 50 A4 4 0 1 0 34 58 A4 4 0 1 0 34 50",
  key: "M34 20 A18 18 0 1 0 34 56 A18 18 0 1 0 34 20 M47 47 L84 84 M70 70 L82 58 M58 58 L68 48",
  mask: "M16 30 C16 66 32 86 50 86 C68 86 84 66 84 30 C68 20 32 20 16 30 Z M30 46 A6 4 0 1 0 42 46 A6 4 0 1 0 30 46 M58 46 A6 4 0 1 0 70 46 A6 4 0 1 0 58 46 M38 68 C44 74 56 74 62 68",
  egg: "M50 10 C66 10 80 40 80 60 A30 26 0 1 1 20 60 C20 40 34 10 50 10 Z M24 52 L38 44 L50 54 L62 44 L76 52",
  chalice: "M26 16 H74 C74 40 64 52 50 52 C36 52 26 40 26 16 Z M50 52 V74 M34 84 H66 M50 74 V84 M20 16 H80",
  sceptre: "M50 34 V88 M50 10 A12 12 0 1 0 50 34 A12 12 0 1 0 50 10 M38 62 H62 M42 76 H58",
  scroll: "M28 14 H74 A10 10 0 0 1 74 34 H34 M28 14 A10 10 0 0 0 28 34 V76 A10 10 0 0 0 38 86 H72 M38 50 H64 M38 64 H58",
};

export function iconSvg(name, cls = "") {
  return `<svg class="icon ${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${ICONS[name]}" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

// The eight lots of a midnight auction. Sets of three compete for the
// +10 completion bonus; estimates are public, true values are not.
export const LOT_POOL = [
  { name: "Crown of Embers", icon: "crown", set: "ROYAL", est: 18 },
  { name: "Sceptre of the Ninth King", icon: "sceptre", set: "ROYAL", est: 15 },
  { name: "Gilded Chalice", icon: "chalice", set: "ROYAL", est: 12 },
  { name: "Star Sapphire", icon: "gem", set: "GEM", est: 16 },
  { name: "Jade Egg of Lian", icon: "egg", set: "GEM", est: 13 },
  { name: "Moonstone Mask", icon: "mask", set: "GEM", est: 11 },
  { name: "Sapphire Koi", icon: "koi", set: "SEA", est: 14 },
  { name: "Chart of Drowned Isles", icon: "map", set: "SEA", est: 10 },
  { name: "Porcelain Tide Vase", icon: "vase", set: "SEA", est: 9 },
  { name: "Clock That Ticks Backwards", icon: "clock", set: "TIME", est: 17 },
  { name: "Key to Yesterday", icon: "key", set: "TIME", est: 12 },
  { name: "Scroll of First Light", icon: "scroll", set: "TIME", est: 10 },
];

export const SET_BONUS = 10; // completing all three lots of one set
export const SET_SIZE = 3;

// Bid cards: a number card IS your bid — play it to lead at that price.
// Specials bend the auction instead of naming a price.
export const SPECIALS = {
  bluff: { label: "BLUFF", tag: "+5 FAKE", text: "Bid jumps +5. Win and you pay 5 less. Called = -3 coins." },
  sniper: { label: "SNIPER", tag: "STEAL +2", text: "Steal the lot now for current bid +2. Gavel falls at once." },
  fold: { label: "FOLD", tag: "+2 COINS", text: "Walk away: +2 coins and draw 2 cards. Rival takes the lot." },
  appraise: { label: "APPRAISE", tag: "TRUE VALUE", text: "Reveal the lot's true value. Free — still your move." },
};

export function bidDeck(rng) {
  const numbers = [3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18]
    .map((v) => ({ kind: "bid", value: v }));
  const specials = ["bluff", "bluff", "sniper", "fold", "appraise", "appraise"]
    .map((s) => ({ kind: s }));
  return shuffled([...numbers, ...specials], rng);
}

export function cardLabel(card) {
  return card.kind === "bid" ? String(card.value) : SPECIALS[card.kind].label;
}
