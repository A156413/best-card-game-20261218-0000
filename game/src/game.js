// ASHEN SIGILS — rules engine and the Hollow Regent's brain.
//
// The duel: three lanes. Each round both duelists refill energy (2, growing to 7) and draw.
// You play creatures into your lanes and cast spells; then the Regent answers; then the CLASH:
// in every lane, opposing creatures strike each other at once, and a creature facing an empty
// lane strikes the enemy hero. Reduce the Regent from 18 life to 0 before your 20 runs out.
//
// Logic functions mutate state and append presentation events ({type, ...}) that main.js
// animates in order. Nothing here touches the DOM or canvas.

import { CARD_BY_ID, deckRecipe } from './cards.js';

export const LANES = [
  { name: 'Ember Lane', hue: 18 },
  { name: 'Frost Lane', hue: 198 },
  { name: 'Thorn Lane', hue: 135 },
];
export const HAND_LIMIT = 8;

let uidCounter = 1;

// Small deterministic RNG so ?seed= screenshot staging and tests are reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function instantiate(defId, round) {
  const def = CARD_BY_ID[defId];
  return {
    uid: uidCounter++, def, atk: def.atk ?? 0, hp: def.hp ?? 0, maxHp: def.hp ?? 0,
    shieldUp: (def.keywords ?? []).includes('shield'),
    frozen: false, playedRound: round ?? 0, frenzyBonus: 0, dead: false,
  };
}

export function effAtk(state, inst) {
  let a = inst.atk + inst.frenzyBonus;
  const onBoard = state.player.board.includes(inst) || state.regent.board.includes(inst);
  if (onBoard && (inst.def.keywords ?? []).includes('surge') && inst.playedRound === state.round) a += 2;
  return a;
}

function newSide(isRegent, rng) {
  return {
    isRegent,
    name: isRegent ? 'The Hollow Regent' : 'You, the Ashbound',
    life: isRegent ? 18 : 20, maxLife: isRegent ? 18 : 20,
    energy: 0, maxEnergy: 0,
    hand: [], deck: shuffle(deckRecipe(isRegent), rng),
    board: [null, null, null], fatigue: 0,
  };
}

export function newGame(seed = Date.now() % 2147483647) {
  const rng = makeRng(seed);
  const state = {
    screen: 'title', round: 0, phase: 'player', rng, seed,
    player: newSide(false, rng), regent: newSide(true, rng),
    log: [], selected: null, hoverHand: -1, hoverLane: -1, hoverTarget: null,
    stats: { dealt: 0, taken: 0, played: 0, kills: 0, rounds: 0 },
    banner: null, shake: 0, over: null,
  };
  return state;
}

export function startDuel(state) {
  const events = [];
  state.screen = 'game';
  state.round = 1;
  state.phase = 'player';
  // The Regent reacts to your plays before every clash, so you run one energy ahead.
  state.player.maxEnergy = 3; state.player.energy = 3;
  state.regent.maxEnergy = 2; state.regent.energy = 2;
  // The Ashbound moves first but the Regent reacts, so the Ashbound opens with an extra card.
  drawCards(state, state.player, 5, events, true);
  drawCards(state, state.regent, 4, events, true);
  log(state, 'The duel begins. Play cards, then press End Turn — the clash follows.');
  events.push({ type: 'banner', text: 'ROUND 1', sub: 'Your move, Ashbound' });
  return events;
}

export function log(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function drawCards(state, side, n, events, silent = false) {
  for (let i = 0; i < n; i++) {
    if (side.deck.length === 0) {
      side.fatigue += 1;
      side.life -= side.fatigue;
      log(state, `${side.isRegent ? 'The Regent' : 'You'} draw on empty ash — ${side.fatigue} fatigue damage.`);
      events.push({ type: 'face', who: side.isRegent ? 'regent' : 'player', amount: side.fatigue, fatigue: true });
      continue;
    }
    const id = side.deck.pop();
    if (side.hand.length >= HAND_LIMIT) {
      log(state, `${CARD_BY_ID[id].name} burns away — hand is full.`);
      continue;
    }
    side.hand.push(instantiate(id, state.round));
    if (!silent) events.push({ type: 'draw', who: side.isRegent ? 'regent' : 'player' });
  }
}

// Damage one creature, honouring Shield. Returns the damage actually dealt.
function hurtCreature(state, inst, amount, events, source) {
  if (!inst || amount <= 0 || inst.dead) return 0;
  if (inst.shieldUp) {
    inst.shieldUp = false;
    events.push({ type: 'shieldPop', uid: inst.uid });
    log(state, `${inst.def.name}'s Shield shatters, unharmed.`);
    return 0;
  }
  inst.hp -= amount;
  events.push({ type: 'hurt', uid: inst.uid, amount, source });
  if (inst.hp <= 0) inst.dead = true;
  return amount;
}

function hurtHero(state, side, amount, events) {
  if (amount <= 0) return;
  side.life -= amount;
  if (side.isRegent) state.stats.dealt += amount; else state.stats.taken += amount;
  events.push({ type: 'face', who: side.isRegent ? 'regent' : 'player', amount });
}

// Remove the dead, resolve Echo, report kills. Call after any damage batch.
export function sweepDead(state, events) {
  for (const side of [state.player, state.regent]) {
    for (let lane = 0; lane < 3; lane++) {
      const inst = side.board[lane];
      if (inst && inst.dead) {
        side.board[lane] = null;
        if (side.isRegent) state.stats.kills += 1;
        log(state, `${inst.def.name} crumbles to ash.`);
        events.push({ type: 'death', uid: inst.uid, lane, who: side.isRegent ? 'regent' : 'player', hue: inst.def.hue });
        if ((inst.def.keywords ?? []).includes('echo')) {
          log(state, `${inst.def.name}'s Echo draws a card.`);
          drawCards(state, side, 1, events);
        }
      }
    }
  }
}

export function checkOver(state, events) {
  if (state.over) return true;
  if (state.regent.life <= 0) {
    state.over = 'win';
    state.screen = 'win';
    state.phase = 'over';
    events.push({ type: 'gameOver', result: 'win' });
    return true;
  }
  if (state.player.life <= 0) {
    state.over = 'loss';
    state.screen = 'loss';
    state.phase = 'over';
    events.push({ type: 'gameOver', result: 'loss' });
    return true;
  }
  return false;
}

// Can `side` play hand[handIdx] right now (ignoring target choice)?
export function playable(state, side, handIdx) {
  const inst = side.hand[handIdx];
  if (!inst || inst.def.cost > side.energy) return false;
  const def = inst.def;
  if (def.kind === 'creature') return side.board.some((b) => !b);
  switch (def.spell) {
    case 'ironbark': return side.board.some(Boolean);
    case 'frostbind': case 'mirror': {
      const foe = side.isRegent ? state.player : state.regent;
      return foe.board.some(Boolean) && (def.spell !== 'mirror' || side.board.some((b) => !b));
    }
    case 'storm': {
      const foe = side.isRegent ? state.player : state.regent;
      return foe.board.some(Boolean);
    }
    case 'bloom': return side.board.some((b) => !b);
    default: return true;
  }
}

// Play hand[handIdx] for `side`. choice: {lane} for creatures, {lane, who} for targeted spells.
// Returns {ok, events} — on failure nothing is mutated.
export function playCard(state, side, handIdx, choice = {}) {
  const events = [];
  const inst = side.hand[handIdx];
  if (!inst || !playable(state, side, handIdx)) return { ok: false, events };
  const def = inst.def;
  const foe = side.isRegent ? state.player : state.regent;
  const who = side.isRegent ? 'regent' : 'player';

  if (def.kind === 'creature') {
    let lane = choice.lane;
    if (lane == null || side.board[lane]) lane = side.board.findIndex((b) => !b);
    if (lane < 0) return { ok: false, events };
    side.energy -= def.cost;
    side.hand.splice(handIdx, 1);
    inst.playedRound = state.round;
    inst.hp = def.hp; inst.maxHp = def.hp; inst.atk = def.atk;
    inst.shieldUp = (def.keywords ?? []).includes('shield');
    side.board[lane] = inst;
    if (!side.isRegent) state.stats.played += 1;
    log(state, `${side.isRegent ? 'Regent plays' : 'You play'} ${def.name} (${effAtk(state, inst)}/${inst.hp}) in the ${LANES[lane].name}.`);
    events.push({ type: 'play', who, uid: inst.uid, lane, defId: def.id });
    if (def.arrival === 'freeze' && foe.board[lane]) {
      foe.board[lane].frozen = true;
      log(state, `${foe.board[lane].def.name} is frozen solid.`);
      events.push({ type: 'freeze', uid: foe.board[lane].uid });
    }
    if (def.arrival === 'wisp') {
      const empty = side.board.findIndex((b) => !b);
      if (empty >= 0) {
        const wisp = instantiate('ash-wisp', state.round);
        side.board[empty] = wisp;
        log(state, `An Ash Wisp kindles in the ${LANES[empty].name}.`);
        events.push({ type: 'play', who, uid: wisp.uid, lane: empty, defId: 'ash-wisp', summoned: true });
      }
    }
    return { ok: true, events };
  }

  // spells
  const targetLane = choice.lane;
  side.energy -= def.cost;
  side.hand.splice(handIdx, 1);
  if (!side.isRegent) state.stats.played += 1;
  events.push({ type: 'spell', who, defId: def.id, lane: targetLane ?? -1 });
  log(state, `${side.isRegent ? 'Regent casts' : 'You cast'} ${def.name}.`);
  switch (def.spell) {
    case 'kindle':
      side.energy += 2;
      log(state, `${side.isRegent ? 'The Regent gains' : 'You gain'} 2 energy.`);
      break;
    case 'ironbark': {
      const t = side.board[targetLane] ?? side.board.find(Boolean);
      if (t) {
        t.hp += 3; t.maxHp += 3; t.shieldUp = true;
        log(state, `${t.def.name} grows ironbark (+0/+3, Shield).`);
        events.push({ type: 'buff', uid: t.uid });
      }
      break;
    }
    case 'lance': {
      if (choice.face) {
        hurtHero(state, foe, 3, events);
        log(state, `Ember Lance strikes ${foe.isRegent ? 'the Regent' : 'you'} for 3.`);
      } else {
        const t = foe.board[targetLane] ?? foe.board.find(Boolean);
        if (t) { hurtCreature(state, t, 3, events, 'lance'); log(state, `Ember Lance hits ${t.def.name} for 3.`); }
      }
      break;
    }
    case 'mend': {
      const healed = Math.min(5, side.maxLife - side.life);
      side.life += healed;
      log(state, `${side.isRegent ? 'The Regent heals' : 'You heal'} ${healed}.`);
      events.push({ type: 'heal', who, amount: healed });
      drawCards(state, side, 1, events);
      break;
    }
    case 'frostbind': {
      const t = foe.board[targetLane] ?? foe.board.find(Boolean);
      if (t) { t.frozen = true; log(state, `${t.def.name} is frostbound.`); events.push({ type: 'freeze', uid: t.uid }); }
      break;
    }
    case 'mirror': {
      const src = foe.board[targetLane] ?? foe.board.find(Boolean);
      const lane = side.board.findIndex((b) => !b);
      if (src && lane >= 0) {
        const copy = instantiate(src.def.id, state.round);
        copy.atk = src.atk; copy.hp = src.hp; copy.maxHp = src.maxHp;
        side.board[lane] = copy;
        log(state, `Mirror Sigil copies ${src.def.name} into the ${LANES[lane].name}.`);
        events.push({ type: 'play', who, uid: copy.uid, lane, defId: src.def.id, summoned: true });
      }
      break;
    }
    case 'storm': {
      for (const t of foe.board) if (t) hurtCreature(state, t, 2, events, 'storm');
      log(state, 'Sigil Storm rakes the enemy lanes for 2.');
      break;
    }
    case 'bloom': {
      for (let lane = 0; lane < 3; lane++) {
        if (!side.board[lane]) {
          const wisp = instantiate('ash-wisp', state.round);
          side.board[lane] = wisp;
          events.push({ type: 'play', who, uid: wisp.uid, lane, defId: 'ash-wisp', summoned: true });
        }
      }
      log(state, 'Grave Bloom kindles wisps in every empty lane.');
      break;
    }
    default: break;
  }
  sweepDead(state, events);
  checkOver(state, events);
  return { ok: true, events };
}

// The clash: every lane resolves at once; events are ordered lane by lane for the animation.
export function resolveClash(state) {
  const events = [{ type: 'banner', text: 'CLASH!', sub: 'Every lane strikes at once' }];
  state.stats.rounds = state.round;
  for (let lane = 0; lane < 3; lane++) {
    const a = state.player.board[lane];
    const b = state.regent.board[lane];
    if (!a && !b) continue;
    events.push({ type: 'laneClash', lane });
    if (a && b) {
      const aDmg = a.frozen ? 0 : effAtk(state, a);
      const bDmg = b.frozen ? 0 : effAtk(state, b);
      const dealtToB = hurtCreature(state, b, aDmg, events, 'clash');
      const dealtToA = hurtCreature(state, a, bDmg, events, 'clash');
      if (dealtToB > 0 && (a.def.keywords ?? []).includes('venom') && !b.dead) {
        b.dead = true;
        log(state, `${a.def.name}'s venom finishes ${b.def.name}.`);
      }
      if (dealtToA > 0 && (b.def.keywords ?? []).includes('venom') && !a.dead) {
        a.dead = true;
        log(state, `${b.def.name}'s venom finishes ${a.def.name}.`);
      }
      if (dealtToB > 0 && (b.def.keywords ?? []).includes('thorns')) {
        hurtCreature(state, a, b.def.thorns ?? 1, events, 'thorns');
      }
      if (dealtToA > 0 && (a.def.keywords ?? []).includes('thorns')) {
        hurtCreature(state, b, a.def.thorns ?? 1, events, 'thorns');
      }
      log(state, `${LANES[lane].name}: ${a.def.name} ${aDmg} ⇄ ${bDmg} ${b.def.name}.`);
    } else {
      const attacker = a ?? b;
      const defenderSide = a ? state.regent : state.player;
      const dmg = attacker.frozen ? 0 : effAtk(state, attacker);
      if (dmg > 0) {
        hurtHero(state, defenderSide, dmg, events);
        log(state, `${attacker.def.name} strikes ${defenderSide.isRegent ? 'the Regent' : 'you'} for ${dmg}.`);
        if ((attacker.def.keywords ?? []).includes('drain')) {
          const owner = a ? state.player : state.regent;
          const healed = Math.min(dmg, owner.maxLife - owner.life);
          owner.life += healed;
          if (healed > 0) events.push({ type: 'heal', who: owner.isRegent ? 'regent' : 'player', amount: healed });
        }
      } else if (attacker.frozen) {
        log(state, `${attacker.def.name} is frozen and cannot strike.`);
        events.push({ type: 'frozenSkip', uid: attacker.uid });
      }
    }
  }
  // Frenzy grows, frost thaws.
  for (const side of [state.player, state.regent]) {
    for (const inst of side.board) {
      if (!inst) continue;
      if (!inst.dead && (inst.def.keywords ?? []).includes('frenzy')) inst.frenzyBonus += 1;
      inst.frozen = false;
    }
  }
  sweepDead(state, events);
  if (!checkOver(state, events)) {
    state.round += 1;
    state.phase = 'player';
    for (const side of [state.player, state.regent]) {
      side.maxEnergy = side.isRegent ? Math.min(1 + state.round, 7) : Math.min(2 + state.round, 8);
      side.energy = side.maxEnergy;
      drawCards(state, side, 2, events);
    }
    log(state, `Round ${state.round}: energy ${state.player.maxEnergy}, draw two.`);
    events.push({ type: 'banner', text: `ROUND ${state.round}`, sub: 'Your move, Ashbound' });
    if (checkOver(state, events)) { /* fatigue can end it */ }
  }
  return events;
}

// ---------------- the Hollow Regent ----------------
// One greedy-but-fallible decision per call; main.js calls it on a timer so the player
// watches each card land. Returns {handIdx, choice} or null when the Regent is done.
export function regentStep(state) {
  const side = state.regent;
  const foe = state.player;
  const options = [];
  const rng = state.rng;

  side.hand.forEach((inst, handIdx) => {
    if (!playable(state, side, handIdx)) return;
    const def = inst.def;
    if (def.kind === 'creature') {
      for (let lane = 0; lane < 3; lane++) {
        if (side.board[lane]) continue;
        const opp = foe.board[lane];
        const atk = def.atk + ((def.keywords ?? []).includes('surge') ? 2 : 0);
        let score = atk * 1.15 + def.hp * 0.9 + def.cost * 0.4;
        if ((def.keywords ?? []).includes('shield')) score += 1.6;
        if ((def.keywords ?? []).includes('venom')) score += 2.2;
        if ((def.keywords ?? []).includes('drain')) score += 1.2;
        if ((def.keywords ?? []).includes('echo')) score += 1.0;
        if (opp) {
          if (atk >= opp.hp && def.hp > effAtk(state, opp)) score += 4;       // clean kill, survives
          else if (atk >= opp.hp) score += 2.2;                               // trades up
          else if (effAtk(state, opp) >= 5) score += 1.6;                     // chump-block a monster
          else score -= 0.8;                                                  // prefer going face
          if (def.arrival === 'freeze' && effAtk(state, opp) >= 4) score += 2.5;
        } else {
          score += atk * 0.55;                                                // face pressure
          if (atk >= foe.life) score += 30;                                   // lethal lane
        }
        options.push({ handIdx, choice: { lane }, score: score + rng() * 1.4 });
      }
      return;
    }
    // spells
    let score = -1;
    let choice = {};
    switch (def.spell) {
      case 'kindle': {
        const bigger = side.hand.some((h, i) => i !== handIdx && h.def.cost > side.energy - 1 && h.def.cost <= side.energy + 1);
        score = bigger ? 3.2 : -1;
        break;
      }
      case 'lance': {
        if (foe.life <= 3) { score = 40; choice = { face: true }; break; }
        let best = -1;
        foe.board.forEach((t, lane) => {
          if (!t) return;
          const v = t.hp <= 3 ? effAtk(state, t) * 1.3 + 2 : effAtk(state, t) * 0.4;
          if (v > best) { best = v; choice = { lane }; }
        });
        score = best > 2.4 ? best : (foe.life <= 9 ? 2.6 : -1);
        if (score === 2.6) choice = { face: true };
        break;
      }
      case 'mend':
        score = side.life <= 13 ? 4.5 : side.life <= 18 ? 1.8 : -1;
        break;
      case 'frostbind': {
        let best = -1;
        foe.board.forEach((t, lane) => {
          if (!t || t.frozen) return;
          const v = effAtk(state, t);
          if (v > best) { best = v; choice = { lane }; }
        });
        score = best >= 4 ? best * 0.9 : -1;
        break;
      }
      case 'ironbark': {
        let best = -1;
        side.board.forEach((t, lane) => {
          if (!t) return;
          const opp = foe.board[lane];
          const v = effAtk(state, t) + (opp && opp.hp > effAtk(state, t) && effAtk(state, opp) >= t.hp ? 3 : 0);
          if (v > best) { best = v; choice = { lane }; }
        });
        score = best >= 3 ? 2.8 : -1;
        break;
      }
      case 'storm': {
        const targets = foe.board.filter(Boolean);
        const kills = targets.filter((t) => t.hp <= 2).length;
        score = targets.length >= 2 ? 2 + kills * 2.4 : kills === 1 ? 2.2 : -1;
        break;
      }
      case 'mirror': {
        let best = -1;
        foe.board.forEach((t, lane) => {
          if (!t) return;
          const v = effAtk(state, t) + t.hp;
          if (v > best) { best = v; choice = { lane }; }
        });
        score = best >= 7 ? best * 0.55 : -1;
        break;
      }
      case 'bloom': {
        const empty = side.board.filter((b) => !b).length;
        score = empty >= 2 ? 3.6 : -1;
        break;
      }
      default: break;
    }
    if (score > 0) options.push({ handIdx, choice, score: score + rng() * 1.2 });
  });

  if (!options.length) return null;
  options.sort((x, y) => y.score - x.score);
  // The Regent is proud, not perfect: sometimes takes the second-best line.
  if (options.length > 1 && rng() < 0.22) return options[1];
  return options[0];
}
