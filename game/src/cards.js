// cards.js — the four suits and every card definition in Emberfall Duel.
// Suits are told apart by colour AND shape: Ember triangle, Tide drop,
// Thorn diamond-leaf, Star star. Shapes are inline SVG paths, no emoji.

export const SUITS = {
  ember: { name: "Ember", color: "#ff7a1a", dark: "#8a2f00", beats: "thorn",
           shape: "M50 6 L92 86 L8 86 Z" },
  tide:  { name: "Tide",  color: "#1ea7ff", dark: "#064a7a", beats: "ember",
           shape: "M50 4 C50 4 88 48 88 68 A38 30 0 1 1 12 68 C12 48 50 4 50 4 Z" },
  thorn: { name: "Thorn", color: "#35d461", dark: "#0d5c27", beats: "tide",
           shape: "M50 4 L88 50 L50 96 L12 50 Z" },
  star:  { name: "Star",  color: "#ffc21c", dark: "#7a5600", beats: null,
           shape: "M50 2 L62 36 L98 36 L69 57 L80 92 L50 70 L20 92 L31 57 L2 36 L38 36 Z" },
};

// kind: "creature" fights in a lane; "spell" resolves at once.
// ability codes are interpreted in state.js: burn, heal, draw, shield, surge, mend-lane.
export const CARD_LIBRARY = [
  { id: "cinder-imp",     name: "Cinder Imp",     suit: "ember", cost: 1, power: 2, kind: "creature", text: "Quick spark. Kindle bait." },
  { id: "ash-lancer",     name: "Ash Lancer",     suit: "ember", cost: 2, power: 3, kind: "creature", text: "Charges the lane head-on." },
  { id: "magma-brute",    name: "Magma Brute",    suit: "ember", cost: 4, power: 6, kind: "creature", text: "Slow, enormous, furious." },
  { id: "ember-phoenix",  name: "Ember Phoenix",  suit: "ember", cost: 5, power: 7, kind: "creature", text: "Returns as fire and feathers." },
  { id: "kindle-burst",   name: "Kindle Burst",   suit: "ember", cost: 2, power: 0, kind: "spell", ability: "burn", amount: 3, text: "Deal 3 to the Warden." },
  { id: "reef-sprite",    name: "Reef Sprite",    suit: "tide",  cost: 1, power: 2, kind: "creature", text: "Darts between the waves." },
  { id: "tide-knight",    name: "Tide Knight",    suit: "tide",  cost: 3, power: 4, kind: "creature", text: "Armour of living water." },
  { id: "abyss-serpent",  name: "Abyss Serpent",  suit: "tide",  cost: 5, power: 8, kind: "creature", text: "It was never really asleep." },
  { id: "healing-rain",   name: "Healing Rain",   suit: "tide",  cost: 2, power: 0, kind: "spell", ability: "heal", amount: 4, text: "Restore 4 life." },
  { id: "deep-current",   name: "Deep Current",   suit: "tide",  cost: 1, power: 0, kind: "spell", ability: "draw", amount: 2, text: "Draw 2 cards." },
  { id: "thorn-scout",    name: "Thorn Scout",    suit: "thorn", cost: 1, power: 2, kind: "creature", text: "Knows every root by name." },
  { id: "briar-golem",    name: "Briar Golem",    suit: "thorn", cost: 3, power: 5, kind: "creature", text: "A hedge that decided to walk." },
  { id: "elder-treant",   name: "Elder Treant",   suit: "thorn", cost: 5, power: 7, kind: "creature", text: "Older than the Warden's grudge." },
  { id: "bark-aegis",     name: "Bark Aegis",     suit: "thorn", cost: 2, power: 0, kind: "spell", ability: "shield", amount: 5, text: "Gain 5 shield." },
  { id: "star-acolyte",   name: "Star Acolyte",   suit: "star",  cost: 2, power: 3, kind: "creature", text: "Reads tomorrow in tonight." },
  { id: "comet-rider",    name: "Comet Rider",    suit: "star",  cost: 4, power: 6, kind: "creature", text: "Arrives exactly once, loudly." },
  { id: "nova-herald",    name: "Nova Herald",    suit: "star",  cost: 6, power: 9, kind: "creature", text: "The sky sends its regards." },
  { id: "starlight-surge",name: "Starlight Surge",suit: "star",  cost: 2, power: 0, kind: "spell", ability: "surge", amount: 2, text: "+2 power to your lanes." },
];

// The Warden's deck leans heavier and meaner; same suits, own names.
export const WARDEN_LIBRARY = [
  { id: "w-ember-hound",  name: "Ember Hound",    suit: "ember", cost: 2, power: 3, kind: "creature", text: "It hunts by smell of ash." },
  { id: "w-furnace-ogre", name: "Furnace Ogre",   suit: "ember", cost: 4, power: 6, kind: "creature", text: "The gate itself, walking." },
  { id: "w-drown-witch",  name: "Drown Witch",    suit: "tide",  cost: 3, power: 4, kind: "creature", text: "She collects last breaths." },
  { id: "w-reef-titan",   name: "Reef Titan",     suit: "tide",  cost: 5, power: 7, kind: "creature", text: "The tide stands up." },
  { id: "w-thorn-warden", name: "Thorn Warden",   suit: "thorn", cost: 3, power: 5, kind: "creature", text: "No path stays open long." },
  { id: "w-briar-hydra",  name: "Briar Hydra",    suit: "thorn", cost: 5, power: 8, kind: "creature", text: "Cut one head, plant two." },
  { id: "w-void-herald",  name: "Void Herald",    suit: "star",  cost: 4, power: 6, kind: "creature", text: "A star that fell wrong." },
  { id: "w-eclipse",      name: "Eclipse Herald", suit: "star",  cost: 6, power: 9, kind: "creature", text: "Daylight, cancelled." },
  { id: "w-ash-volley",   name: "Ash Volley",     suit: "ember", cost: 2, power: 0, kind: "spell", ability: "burn", amount: 2, text: "Deal 2 to you." },
];

export function suitSvg(suitKey, size = 44) {
  const suit = SUITS[suitKey];
  return `<svg class="suit-shape" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><path d="${suit.shape}" fill="${suit.color}" stroke="${suit.dark}" stroke-width="5" stroke-linejoin="round"/></svg>`;
}

export function buildDeck(library, copies, rng) {
  const deck = [];
  for (let copy = 0; copy < copies; copy++) {
    for (const def of library) deck.push({ ...def, uid: `${def.id}-${copy}-${deck.length}`, bonus: 0 });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardById(id) {
  return CARD_LIBRARY.find((c) => c.id === id) || WARDEN_LIBRARY.find((c) => c.id === id);
}

export function freshCard(id, uid) {
  return { ...cardById(id), uid, bonus: 0 };
}
