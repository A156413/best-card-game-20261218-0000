// ASHEN SIGILS — the card pool. Every name, creature and effect here is original to this game.
//
// A card definition: { id, name, kind: 'creature'|'spell', cost, atk, hp, hue, art, rarity,
//                       keywords: [...], arrival: 'freeze'|'wisp'|null, spell: '<effect id>',
//                       text: rules text shown on the card, flavor: one italic line }
// Keywords:
//   shield — negates the first damage this creature would take
//   venom  — destroys any creature it damages in the clash
//   thorns — reflects N damage back at its attacker in the clash
//   drain  — your hero heals for the damage this deals to the enemy hero
//   surge  — +2 ATK during the clash of the round it was played
//   echo   — draw a card when this dies
//   frenzy — +1 ATK after each clash it survives

export const KEYWORD_LABEL = {
  shield: 'Shield', venom: 'Venom', thorns: 'Thorns', drain: 'Drain',
  surge: 'Surge', echo: 'Echo', frenzy: 'Frenzy',
};

export const CARDS = [
  // ---- creatures, cheap to dear ----
  { id: 'cinder-imp', name: 'Cinder Imp', kind: 'creature', cost: 1, atk: 2, hp: 1, hue: 18, art: 'imp', rarity: 'common',
    keywords: [], text: 'A spark with opinions.', flavor: 'It giggles before it burns.' },
  { id: 'thorn-sprite', name: 'Thorn Sprite', kind: 'creature', cost: 1, atk: 1, hp: 3, hue: 130, art: 'sprite', rarity: 'common',
    keywords: ['thorns'], thorns: 1, text: 'Thorns 1', flavor: 'Hug at your own risk.' },
  { id: 'ash-hound', name: 'Ash Hound', kind: 'creature', cost: 2, atk: 3, hp: 2, hue: 28, art: 'hound', rarity: 'common',
    keywords: ['surge'], text: 'Surge (+2 ATK the round it is played)', flavor: 'It fetches. It also bites.' },
  { id: 'stone-warden', name: 'Stone Warden', kind: 'creature', cost: 2, atk: 1, hp: 6, hue: 210, art: 'warden', rarity: 'common',
    keywords: ['shield'], text: 'Shield', flavor: 'The gate remembers every knock.' },
  { id: 'gloom-archer', name: 'Gloom Archer', kind: 'creature', cost: 3, atk: 2, hp: 3, hue: 265, art: 'archer', rarity: 'rare',
    keywords: ['venom'], text: 'Venom', flavor: 'One arrow, one ending.' },
  { id: 'ember-knight', name: 'Ember Knight', kind: 'creature', cost: 3, atk: 4, hp: 3, hue: 8, art: 'knight', rarity: 'rare',
    keywords: ['drain'], text: 'Drain', flavor: 'Her oath is written in warm ash.' },
  { id: 'frost-revenant', name: 'Frost Revenant', kind: 'creature', cost: 3, atk: 3, hp: 4, hue: 195, art: 'revenant', rarity: 'rare',
    keywords: [], arrival: 'freeze', text: 'Arrival: freeze the creature across from it.', flavor: 'Winter, given a grudge.' },
  { id: 'night-oracle', name: 'Night Oracle', kind: 'creature', cost: 3, atk: 2, hp: 4, hue: 285, art: 'oracle', rarity: 'rare',
    keywords: ['echo'], text: 'Echo (draw a card when it dies)', flavor: 'She answers questions not yet asked.' },
  { id: 'grave-caller', name: 'Grave Caller', kind: 'creature', cost: 4, atk: 3, hp: 5, hue: 160, art: 'caller', rarity: 'rare',
    keywords: [], arrival: 'wisp', text: 'Arrival: summon a 2/2 Ash Wisp in an empty lane.', flavor: 'The ash always answers.' },
  { id: 'duelist-dawn', name: 'Duelist of Dawn', kind: 'creature', cost: 4, atk: 5, hp: 4, hue: 45, art: 'duelist', rarity: 'rare',
    keywords: ['surge'], text: 'Surge (+2 ATK the round it is played)', flavor: 'First light, first strike.' },
  { id: 'storm-herald', name: 'Storm Herald', kind: 'creature', cost: 4, atk: 4, hp: 5, hue: 220, art: 'herald', rarity: 'epic',
    keywords: ['frenzy'], text: 'Frenzy (+1 ATK after each clash it survives)', flavor: 'Thunder keeps its appointments.' },
  { id: 'pyre-colossus', name: 'Pyre Colossus', kind: 'creature', cost: 5, atk: 7, hp: 6, hue: 14, art: 'colossus', rarity: 'epic',
    keywords: [], text: 'It does not knock.', flavor: 'The horizon, walking closer.' },
  { id: 'verdant-titan', name: 'Verdant Titan', kind: 'creature', cost: 5, atk: 5, hp: 9, hue: 140, art: 'titan', rarity: 'epic',
    keywords: ['thorns'], thorns: 2, text: 'Thorns 2', flavor: 'A forest that decided to move.' },
  { id: 'sigil-dragon', name: 'Sigil Dragon', kind: 'creature', cost: 6, atk: 8, hp: 7, hue: 330, art: 'dragon', rarity: 'legend',
    keywords: ['shield'], text: 'Shield', flavor: 'Every scale is a locked door.' },
  { id: 'ash-wisp', name: 'Ash Wisp', kind: 'creature', cost: 1, atk: 2, hp: 2, hue: 35, art: 'wisp', rarity: 'common',
    keywords: [], token: true, text: 'Summoned from warm ash.', flavor: 'Brief, bright, gone.' },

  // ---- spells ----
  { id: 'kindle', name: 'Kindle', kind: 'spell', cost: 1, hue: 40, art: 'flame', rarity: 'common', spell: 'kindle',
    text: 'Gain 2 energy this round.', flavor: 'Small fire, big plans.' },
  { id: 'ironbark', name: 'Ironbark', kind: 'spell', cost: 1, hue: 120, art: 'bark', rarity: 'common', spell: 'ironbark', target: 'ally',
    text: 'Give a friendly creature +0/+3 and Shield.', flavor: 'Bark like a locked gate.' },
  { id: 'ember-lance', name: 'Ember Lance', kind: 'spell', cost: 2, hue: 16, art: 'lance', rarity: 'common', spell: 'lance', target: 'enemy-any',
    text: 'Deal 3 damage to an enemy creature or the Regent.', flavor: 'Aim where the crown sits.' },
  { id: 'mending-ash', name: 'Mending Ash', kind: 'spell', cost: 2, hue: 55, art: 'mend', rarity: 'common', spell: 'mend',
    text: 'Heal your hero for 5. Draw a card.', flavor: 'Ash remembers being whole.' },
  { id: 'frostbind', name: 'Frostbind', kind: 'spell', cost: 2, hue: 200, art: 'frost', rarity: 'rare', spell: 'frostbind', target: 'enemy',
    text: 'Freeze an enemy creature: it deals no clash damage next clash.', flavor: 'Hold still. Forever, ideally.' },
  { id: 'mirror-sigil', name: 'Mirror Sigil', kind: 'spell', cost: 3, hue: 275, art: 'mirror', rarity: 'epic', spell: 'mirror', target: 'enemy',
    text: 'Copy an enemy creature into your emptiest lane.', flavor: 'Flattery, weaponised.' },
  { id: 'sigil-storm', name: 'Sigil Storm', kind: 'spell', cost: 4, hue: 230, art: 'storm', rarity: 'epic', spell: 'storm',
    text: 'Deal 2 damage to every enemy creature.', flavor: 'The sky signs its name in lightning.' },
  { id: 'grave-bloom', name: 'Grave Bloom', kind: 'spell', cost: 4, hue: 150, art: 'bloom', rarity: 'epic', spell: 'bloom',
    text: 'Summon a 2/2 Ash Wisp in each of your empty lanes.', flavor: 'Flowers grow where battles ended.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// One 26-card deck recipe, shared by both duelists (the Regent swaps in a little more removal).
export function deckRecipe(isRegent) {
  const recipe = [
    ['cinder-imp', 2], ['thorn-sprite', 2], ['ash-hound', 2], ['stone-warden', 2],
    ['gloom-archer', 1], ['ember-knight', 2], ['frost-revenant', 1], ['night-oracle', 1],
    ['grave-caller', 1], ['duelist-dawn', 1], ['storm-herald', 1],
    ['pyre-colossus', 1], ['verdant-titan', 1], ['sigil-dragon', 1],
    ['kindle', 1], ['ironbark', 1], ['ember-lance', 2], ['mending-ash', 1],
    ['frostbind', 1], ['sigil-storm', 1],
  ];
  if (isRegent) recipe.push(['mirror-sigil', 1], ['frostbind', 1]);
  else recipe.push(['grave-bloom', 1], ['mirror-sigil', 1]);
  const deck = [];
  for (const [id, n] of recipe) for (let i = 0; i < n; i++) deck.push(id);
  return deck; // 28 cards each
}
