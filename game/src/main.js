// ASHEN SIGILS — boot, input, and the animation conductor.
// Rules live in game.js, drawing in render.js, sound in audio.js, cards in cards.js.

import { CARD_BY_ID } from './cards.js';
import {
  newGame, startDuel, playCard, playable, resolveClash, regentStep, instantiate, log,
} from './game.js';
import {
  W, H, BUTTONS, handRects, boardRect, drawScene, drawTitle, drawHow, drawEnd, isValidTarget,
} from './render.js';
import { sfx, startMusic, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? (Date.now() % 2147483647));

let state = newGame(seed);
state.showcase = ['sigil-dragon', 'ember-knight', 'frost-revenant', 'verdant-titan', 'gloom-archer']
  .map((id) => CARD_BY_ID[id]);

const fx = {
  time: 0, shake: 0, particles: [], floaters: [], anims: new Map(),
  banner: null, hoverBtn: null, muted: false,
  embers: Array.from({ length: 70 }, (_, i) => ({
    x: (i * 173) % W, y: (i * 97) % H, r: 1 + (i % 3) * 0.7,
    tw: 1.5 + (i % 5) * 0.5, ph: i * 1.7, hue: (i % 7) / 7, vy: 6 + (i % 4) * 4,
  })),
};
let busy = false;
let howReturn = 'title';

function announce(s) { if (statusEl) statusEl.textContent = s; }

// ---------- layout / scaling ----------
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
}
window.addEventListener('resize', resize);
resize();

function toGame(ev) {
  const scale = Math.min(canvas.width / W, canvas.height / H);
  const ox = (canvas.width - W * scale) / 2;
  const oy = (canvas.height - H * scale) / 2;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  return { x: (ev.clientX * dpr - ox) / scale, y: (ev.clientY * dpr - oy) / scale };
}

// ---------- fx helpers ----------
function burst(x, y, color, n = 22, speed = 190) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.9);
    fx.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      r: 2 + Math.random() * 3.4, color, life: 0.55 + Math.random() * 0.5, maxLife: 1.05,
    });
  }
}
function floater(x, y, text, color, size = 30) {
  fx.floaters.push({ x, y, text, color, size, life: 1.15 });
}
function snapshotPositions() {
  const map = new Map();
  for (const who of ['player', 'regent']) {
    state[who].board.forEach((inst, lane) => {
      if (!inst) return;
      const r = boardRect(who, lane);
      map.set(inst.uid, { x: r.x + r.w / 2, y: r.y + r.h / 2, who, lane });
    });
  }
  return map;
}
function heroPos(who) { return who === 'regent' ? { x: 148, y: 196 } : { x: 148, y: 492 }; }

// Play a list of rules events as animation + sound, then call done().
function animateEvents(events, snap, done) {
  const queue = [...events];
  const step = () => {
    const ev = queue.shift();
    if (!ev) { done?.(); return; }
    let delay = 90;
    const pos = ev.uid != null ? (snap.get(ev.uid) ?? snapshotPositions().get(ev.uid)) : null;
    switch (ev.type) {
      case 'banner':
        fx.banner = { text: ev.text, sub: ev.sub, t: 1.6 };
        delay = ev.text === 'CLASH!' ? 620 : 780;
        break;
      case 'play': {
        const r = boardRect(ev.who, ev.lane);
        burst(r.x + r.w / 2, r.y + r.h / 2, ev.who === 'player' ? '#ffb054' : '#c99aff', 18, 150);
        fx.anims.set(ev.uid, { dy: ev.who === 'player' ? 26 : -26, ttl: 0.45 });
        sfx.play();
        delay = 340;
        break;
      }
      case 'spell':
        sfx.spell();
        if (ev.lane >= 0) {
          const who = ev.who === 'player' ? 'regent' : 'player';
          const r = boardRect(who, ev.lane);
          burst(r.x + r.w / 2, r.y + r.h / 2, '#9fd8ff', 26, 210);
        }
        delay = 380;
        break;
      case 'laneClash': {
        const a = state.player.board[ev.lane];
        const b = state.regent.board[ev.lane];
        // creatures may already be swept; use snapshot uids for the lunge
        for (const [uid, p] of snap) {
          if (p.lane === ev.lane) fx.anims.set(uid, { dy: p.who === 'player' ? -34 : 34, ttl: 0.5 });
        }
        if (a && b) delay = 300; else delay = 240;
        break;
      }
      case 'hurt':
        if (pos) { floater(pos.x, pos.y - 46, `-${ev.amount}`, '#ff7a5c', 32); burst(pos.x, pos.y, '#ff9a5c', 16, 170); }
        sfx.hit();
        fx.shake = Math.max(fx.shake, 5);
        delay = 300;
        break;
      case 'face': {
        const p = heroPos(ev.who);
        floater(p.x, p.y - 74, `-${ev.amount}`, '#ff5040', 40);
        burst(p.x, p.y, '#ff6a4e', 30, 230);
        sfx.faceHit();
        fx.shake = Math.max(fx.shake, 10);
        delay = 420;
        break;
      }
      case 'heal': {
        const p = heroPos(ev.who);
        if (ev.amount > 0) floater(p.x, p.y - 74, `+${ev.amount}`, '#7de89a', 32);
        sfx.heal();
        delay = 320;
        break;
      }
      case 'death': {
        const r = boardRect(ev.who, ev.lane);
        burst(r.x + r.w / 2, r.y + r.h / 2, `hsl(${ev.hue},85%,65%)`, 34, 220);
        floater(r.x + r.w / 2, r.y + 30, 'ASHES', '#e8dcc0', 19);
        sfx.death();
        delay = 360;
        break;
      }
      case 'shieldPop':
        if (pos) { floater(pos.x, pos.y - 46, 'SHIELD!', '#9fe2ff', 22); burst(pos.x, pos.y, '#9fe2ff', 18, 160); }
        sfx.shield();
        delay = 300;
        break;
      case 'freeze':
        if (pos) { floater(pos.x, pos.y - 46, 'FROZEN', '#bfeaff', 22); burst(pos.x, pos.y, '#bfeaff', 20, 140); }
        sfx.freeze();
        delay = 320;
        break;
      case 'frozenSkip':
        if (pos) floater(pos.x, pos.y - 46, '❄ no strike', '#bfeaff', 19);
        delay = 260;
        break;
      case 'buff':
        if (pos) { floater(pos.x, pos.y - 46, '+0/+3 🛡', '#9fe8a8', 23); burst(pos.x, pos.y, '#9fe8a8', 16, 130); }
        delay = 300;
        break;
      case 'draw':
        if (ev.who === 'player') sfx.draw();
        delay = 70;
        break;
      case 'gameOver':
        if (ev.result === 'win') sfx.win(); else sfx.lose();
        delay = 500;
        break;
      default:
        delay = 60;
    }
    announce(state.log[state.log.length - 1] ?? '');
    setTimeout(step, delay);
  };
  step();
}

// ---------- turn flow ----------
function afterAction() {
  busy = false;
  if (state.over) announce(state.over === 'win' ? 'Victory!' : 'Defeat.');
}

function doPlay(handIdx, choice) {
  const snap = snapshotPositions();
  const { ok, events } = playCard(state, state.player, handIdx, choice);
  if (!ok) { sfx.error(); return false; }
  state.selected = null;
  busy = true;
  animateEvents(events, snap, afterAction);
  return true;
}

function endTurn() {
  if (state.phase !== 'player' || busy || state.over) return;
  state.selected = null;
  state.phase = 'ai';
  busy = true;
  sfx.turn();
  log(state, 'You end your turn. The Regent stirs…');
  const regentLoop = () => {
    if (state.over) { afterAction(); return; }
    const stepChoice = regentStep(state);
    if (!stepChoice) {
      state.phase = 'clash';
      const snap = snapshotPositions();
      const events = resolveClash(state);
      animateEvents(events, snap, afterAction);
      return;
    }
    const snap = snapshotPositions();
    const { ok, events } = playCard(state, state.regent, stepChoice.handIdx, stepChoice.choice);
    if (!ok) { // should not happen; fall through to the clash rather than stall
      state.phase = 'clash';
      const events2 = resolveClash(state);
      animateEvents(events2, snap, afterAction);
      return;
    }
    animateEvents(events, snap, () => setTimeout(regentLoop, 160));
  };
  setTimeout(regentLoop, 520);
}

function beginDuel() {
  const keepShowcase = state.showcase;
  state = newGame(seed + Math.floor(Math.random() * 100000));
  state.showcase = keepShowcase;
  const events = startDuel(state);
  busy = true;
  sfx.unlock();
  startMusic();
  animateEvents(events, snapshotPositions(), afterAction);
  announce('The duel begins. Your move.');
}

// ---------- input ----------
function inRect(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }

function clickButton(name) {
  sfx.unlock();
  if (name === 'mute') {
    fx.muted = !fx.muted;
    setMuted(fx.muted);
    if (!fx.muted) startMusic();
    return true;
  }
  if (name === 'how') { howReturn = state.screen; state.screen = 'how'; sfx.select(); return true; }
  if (name === 'closeHow') { state.screen = howReturn === 'how' ? 'title' : howReturn; sfx.select(); return true; }
  if (name === 'play' || name === 'again') { beginDuel(); return true; }
  if (name === 'howTitle') { howReturn = 'title'; state.screen = 'how'; sfx.select(); return true; }
  if (name === 'endTurn') { endTurn(); return true; }
  return false;
}

function onClick(p) {
  sfx.unlock();
  if (state.screen === 'title') {
    if (inRect(p, BUTTONS.play)) return clickButton('play');
    if (inRect(p, BUTTONS.howTitle)) return clickButton('howTitle');
    return;
  }
  if (state.screen === 'how') {
    if (inRect(p, BUTTONS.closeHow)) clickButton('closeHow');
    return;
  }
  if (state.screen === 'win' || state.screen === 'loss') {
    if (inRect(p, BUTTONS.again)) clickButton('again');
    return;
  }
  // in game
  if (inRect(p, BUTTONS.mute)) return clickButton('mute');
  if (inRect(p, BUTTONS.how)) return clickButton('how');
  if (busy || state.phase !== 'player' || state.over) return;
  if (inRect(p, BUTTONS.endTurn)) return clickButton('endTurn');

  // hand cards (topmost last drawn = hovered first)
  const rects = handRects(state);
  for (let i = rects.length - 1; i >= 0; i--) {
    if (!inRect(p, rects[i])) continue;
    const inst = state.player.hand[i];
    if (!playable(state, state.player, i)) {
      sfx.error();
      floater(rects[i].x + rects[i].w / 2, rects[i].y - 8,
        inst.def.cost > state.player.energy ? 'Not enough energy' : 'No valid lane / target', '#ffb0a0', 19);
      return;
    }
    if (state.selected === i && inst.def.kind === 'spell' && !inst.def.target) {
      doPlay(i, {});
      return;
    }
    state.selected = state.selected === i ? null : i;
    sfx.select();
    return;
  }

  if (state.selected != null) {
    const sel = state.player.hand[state.selected];
    if (!sel) { state.selected = null; return; }
    if (sel.def.kind === 'creature') {
      for (let lane = 0; lane < 3; lane++) {
        if (inRect(p, boardRect('player', lane)) && !state.player.board[lane]) {
          doPlay(state.selected, { lane });
          return;
        }
      }
    } else if (sel.def.target) {
      for (const who of ['player', 'regent']) {
        for (let lane = 0; lane < 3; lane++) {
          if (inRect(p, boardRect(who, lane)) && isValidTarget(state, who, lane)) {
            doPlay(state.selected, { lane });
            return;
          }
        }
      }
      // Ember Lance may strike the Regent directly
      const rp = heroPos('regent');
      if (sel.def.target === 'enemy-any' && Math.hypot(p.x - rp.x, p.y - rp.y) < 66) {
        doPlay(state.selected, { face: true });
        return;
      }
    }
    state.selected = null;
  }
}

canvas.addEventListener('pointerdown', (ev) => { if (!shot) onClick(toGame(ev)); });
canvas.addEventListener('pointermove', (ev) => {
  if (shot) return;
  const p = toGame(ev);
  fx.hoverBtn = null;
  const names = state.screen === 'title' ? ['play', 'howTitle']
    : state.screen === 'how' ? ['closeHow']
    : (state.screen === 'win' || state.screen === 'loss') ? ['again']
    : ['endTurn', 'how', 'mute'];
  for (const name of names) if (inRect(p, BUTTONS[name])) fx.hoverBtn = name;
  canvas.style.cursor = fx.hoverBtn ? 'pointer' : 'default';
  if (state.screen === 'game') {
    const rects = handRects(state);
    let hover = -1;
    for (let i = rects.length - 1; i >= 0; i--) if (inRect(p, rects[i])) { hover = i; break; }
    if (hover !== state.hoverHand) {
      state.hoverHand = hover;
      if (hover >= 0) sfx.hover();
    }
  }
});

window.addEventListener('keydown', (ev) => {
  if (shot) return;
  const k = ev.key.toLowerCase();
  sfx.unlock();
  if (k === 'm') { clickButton('mute'); return; }
  if (k === 'h') {
    if (state.screen === 'how') clickButton('closeHow');
    else if (state.screen === 'game' || state.screen === 'title') clickButton('how');
    return;
  }
  if (state.screen === 'title' && (k === 'enter' || k === ' ')) { ev.preventDefault(); beginDuel(); return; }
  if ((state.screen === 'win' || state.screen === 'loss') && (k === 'enter' || k === 'r')) { beginDuel(); return; }
  if (state.screen !== 'game' || busy || state.phase !== 'player' || state.over) return;
  if (k === ' ') { ev.preventDefault(); endTurn(); return; }
  if (k === 'escape') { state.selected = null; return; }
  if (/^[1-8]$/.test(k)) {
    const i = Number(k) - 1;
    if (i < state.player.hand.length) {
      if (!playable(state, state.player, i)) { sfx.error(); return; }
      const inst = state.player.hand[i];
      if (state.selected === i && inst.def.kind === 'spell' && !inst.def.target) { doPlay(i, {}); return; }
      state.selected = state.selected === i ? null : i;
      sfx.select();
    }
    return;
  }
  const laneKeys = { q: 0, w: 1, e: 2 };
  if (k in laneKeys && state.selected != null) {
    const sel = state.player.hand[state.selected];
    const lane = laneKeys[k];
    if (sel?.def.kind === 'creature' && !state.player.board[lane]) doPlay(state.selected, { lane });
    else if (sel?.def.target === 'ally' && isValidTarget(state, 'player', lane)) doPlay(state.selected, { lane });
    else if (sel?.def.target && isValidTarget(state, 'regent', lane)) doPlay(state.selected, { lane });
    else sfx.error();
  }
});

// ---------- screenshot staging (?shot=title|table|win|loss) ----------
// Real renders of the game's own code with a staged mid-duel state, so the maker
// screenshots show exactly what a player sees: title, table, victory and defeat.
function stageShot(kind) {
  const keepShowcase = state.showcase;
  state = newGame(seed);
  state.showcase = keepShowcase;
  if (kind === 'title') { state.screen = 'title'; return; }
  state.screen = 'game';
  state.round = 4;
  state.phase = 'player';
  const P = state.player;
  const R = state.regent;
  P.life = 14; R.life = 15;
  P.maxEnergy = 6; P.energy = 4;
  R.maxEnergy = 5; R.energy = 1;
  const put = (side, lane, id, tweak) => {
    const inst = instantiate(id, 3);
    if (tweak) tweak(inst);
    side.board[lane] = inst;
    return inst;
  };
  put(P, 0, 'ember-knight');
  put(P, 1, 'night-oracle', (i) => { i.hp = 3; });
  put(R, 0, 'gloom-archer');
  put(R, 1, 'stone-warden');
  put(R, 2, 'ash-hound');
  P.hand = ['duelist-dawn', 'ember-lance', 'frost-revenant', 'mending-ash', 'sigil-dragon']
    .map((id) => instantiate(id, 4));
  R.hand = ['kindle', 'ironbark', 'storm-herald', 'grave-bloom'].map((id) => instantiate(id, 4));
  P.deck = P.deck.slice(0, 17);
  R.deck = R.deck.slice(0, 15);
  log(state, 'Ember Lane: Ember Knight 4 ⇄ 2 Gloom Archer.');
  log(state, 'Ash Hound strikes you for 5 (Surge).');
  log(state, 'Round 4: energy 6, draw two. Your move, Ashbound.');
  state.stats = { dealt: 7, taken: 7, played: 6, kills: 3, rounds: 4 };
  // a frozen moment just after a clash hit
  const r0 = boardRect('regent', 0);
  burst(r0.x + r0.w / 2, r0.y + r0.h / 2, '#ff9a5c', 26, 200);
  floater(r0.x + r0.w / 2, r0.y + 18, '-4', '#ff7a5c', 34);
  floater(148, 122, '-3', '#ff5040', 36);
  if (kind === 'win') {
    R.life = 0; P.life = 9; state.round = 7; state.over = 'win'; state.screen = 'win'; state.phase = 'over';
    state.stats = { dealt: 18, taken: 11, played: 14, kills: 9, rounds: 7 };
  }
  if (kind === 'loss') {
    P.life = 0; R.life = 11; state.round = 8; state.over = 'loss'; state.screen = 'loss'; state.phase = 'over';
    state.stats = { dealt: 12, taken: 20, played: 15, kills: 6, rounds: 8 };
  }
}
if (shot) stageShot(shot);

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  fx.time += dt;
  fx.shake *= Math.pow(0.001, dt * 2.2);
  if (fx.banner) fx.banner.t -= dt;
  for (const e of fx.embers) {
    e.y -= e.vy * dt;
    e.x += Math.sin(fx.time + e.ph) * 6 * dt;
    if (e.y < -6) { e.y = H + 6; e.x = Math.random() * W; }
  }
  fx.particles = fx.particles.filter((p) => {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.vx *= 0.96;
    return p.life > 0;
  });
  fx.floaters = fx.floaters.filter((f) => {
    f.life -= dt;
    f.y -= 44 * dt;
    return f.life > 0;
  });
  for (const [uid, anim] of fx.anims) {
    anim.ttl -= dt;
    anim.dy = (anim.dy ?? 0) * Math.pow(0.0001, dt * 1.6);
    if (anim.ttl <= 0) fx.anims.delete(uid);
  }

  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#06081a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);

  if (state.screen === 'title') drawTitle(ctx, state, fx);
  else if (state.screen === 'how') drawHow(ctx, state, fx);
  else if (state.screen === 'win') drawEnd(ctx, state, fx, true);
  else if (state.screen === 'loss') drawEnd(ctx, state, fx, false);
  else drawScene(ctx, state, fx);

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
