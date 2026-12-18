// ASHEN SIGILS — all drawing. A candle-lit arcane table rendered on one canvas:
// felt and gold trim, three sigil lanes, procedural creature emblems on every card,
// drifting embers, clash particles and floating damage numbers. No image files.

import { effAtk, LANES } from './game.js';

export const W = 1280;
export const H = 720;
export const LANE_X = [428, 640, 852];
export const BOARD_Y = { regent: 238, player: 452 };
export const BOARD_W = 122;
export const BOARD_H = 168;
export const HAND_W = 124;
export const HAND_H = 168;

const GOLD = '#d8a94e';
const PARCH = '#f3e5c3';
const RARITY = { common: '#8b93a7', rare: '#4f9dd8', epic: '#a86fe0', legend: '#e8b64c' };

export function handRects(state) {
  const n = state.player.hand.length;
  const rects = [];
  if (!n) return rects;
  const spacing = Math.min(112, 720 / Math.max(1, n));
  const total = spacing * (n - 1) + HAND_W;
  const x0 = 640 - total / 2;
  for (let i = 0; i < n; i++) {
    const lift = state.hoverHand === i || state.selected === i ? 30 : 0;
    const tilt = (i - (n - 1) / 2) * 0.022;
    rects.push({ x: x0 + i * spacing, y: 548 - lift, w: HAND_W, h: HAND_H, tilt });
  }
  return rects;
}

export function boardRect(who, lane) {
  return { x: LANE_X[lane] - BOARD_W / 2, y: BOARD_Y[who] - BOARD_H / 2, w: BOARD_W, h: BOARD_H };
}

export const BUTTONS = {
  endTurn: { x: 1072, y: 548, w: 172, h: 58, label: 'END TURN ▸' },
  how: { x: 1148, y: 18, w: 52, h: 34, label: '?' },
  mute: { x: 1208, y: 18, w: 52, h: 34, label: '♪' },
  play: { x: 490, y: 452, w: 300, h: 68, label: '⚔  BEGIN THE DUEL' },
  howTitle: { x: 540, y: 538, w: 200, h: 48, label: 'HOW TO PLAY' },
  again: { x: 490, y: 500, w: 300, h: 64, label: 'DUEL AGAIN' },
  closeHow: { x: 540, y: 596, w: 200, h: 50, label: 'TO THE TABLE' },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, { size = 16, color = PARCH, align = 'center', weight = 600, font = 'Georgia, "Times New Roman", serif', shadow = true } = {}) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2; }
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
  ctx.restore();
}

function wrapText(ctx, s, x, y, maxW, lineH, opts) {
  const words = s.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    ctx.font = `${opts.weight ?? 500} ${opts.size}px Georgia, serif`;
    if (ctx.measureText(test).width > maxW && line) {
      text(ctx, line, x, yy, opts);
      line = word;
      yy += lineH;
    } else line = test;
  }
  if (line) text(ctx, line, x, yy, opts);
  return yy;
}

// ---------- procedural creature emblems ----------
function creatureArt(ctx, art, hue, cx, cy, s, t) {
  ctx.save();
  ctx.translate(cx, cy);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 1.15);
  glow.addColorStop(0, `hsla(${hue},85%,62%,.85)`);
  glow.addColorStop(0.55, `hsla(${hue},75%,38%,.45)`);
  glow.addColorStop(1, 'hsla(0,0%,0%,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, s * 1.15, 0, Math.PI * 2); ctx.fill();
  const dark = `hsl(${hue},45%,16%)`;
  const mid = `hsl(${hue},65%,34%)`;
  const lite = `hsl(${hue},90%,72%)`;
  const bob = Math.sin(t * 2 + hue) * s * 0.03;
  ctx.translate(0, bob);
  ctx.fillStyle = dark;
  ctx.strokeStyle = lite;
  ctx.lineWidth = Math.max(1.4, s * 0.035);
  const eye = (x, y, r = 0.055) => {
    ctx.save();
    ctx.fillStyle = '#ffe9a8';
    ctx.shadowColor = '#ffb347'; ctx.shadowBlur = s * 0.22;
    ctx.beginPath(); ctx.arc(x * s, y * s, r * s, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  const poly = (pts, fill = dark, stroke = true) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)));
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) ctx.stroke();
  };
  const circ = (x, y, r, fill = dark) => {
    ctx.beginPath(); ctx.arc(x * s, y * s, r * s, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
  };

  switch (art) {
    case 'imp': // horned spark-body
      poly([[-0.34, -0.52], [-0.1, -0.22], [-0.42, -0.14]]);
      poly([[0.34, -0.52], [0.1, -0.22], [0.42, -0.14]]);
      circ(0, -0.05, 0.34);
      poly([[-0.3, 0.2], [0.3, 0.2], [0.12, 0.62], [-0.12, 0.62]], mid);
      eye(-0.13, -0.1); eye(0.13, -0.1);
      break;
    case 'sprite': // leaf-winged thorn sprite
      poly([[-0.1, -0.1], [-0.72, -0.55], [-0.55, 0.05], [-0.15, 0.18]], mid);
      poly([[0.1, -0.1], [0.72, -0.55], [0.55, 0.05], [0.15, 0.18]], mid);
      circ(0, -0.18, 0.24);
      poly([[-0.16, 0.02], [0.16, 0.02], [0.05, 0.6], [-0.05, 0.6]]);
      eye(-0.09, -0.2, 0.045); eye(0.09, -0.2, 0.045);
      break;
    case 'hound': // ash hound, profile
      poly([[-0.62, 0.28], [-0.5, -0.12], [0.05, -0.22], [0.42, -0.42], [0.72, -0.3], [0.55, -0.08], [0.3, 0.05], [0.42, 0.55], [0.22, 0.55], [0.05, 0.18], [-0.3, 0.2], [-0.38, 0.55], [-0.56, 0.55]]);
      poly([[0.38, -0.42], [0.3, -0.72], [0.55, -0.5]], mid); // ear
      poly([[-0.62, 0.28], [-0.88, -0.05], [-0.55, -0.02]], mid); // tail flame
      eye(0.5, -0.32, 0.05);
      break;
    case 'warden': // stone gate-golem
      rr(ctx, -0.42 * s, -0.55 * s, 0.84 * s, 1.05 * s, 0.16 * s); ctx.fillStyle = dark; ctx.fill(); ctx.stroke();
      poly([[-0.42, -0.55], [0, -0.82], [0.42, -0.55]], mid);
      eye(-0.16, -0.28, 0.06); eye(0.16, -0.28, 0.06);
      ctx.strokeStyle = lite; ctx.lineWidth = s * 0.045;
      ctx.beginPath(); ctx.moveTo(-0.2 * s, 0.05 * s); ctx.lineTo(0.2 * s, 0.05 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0.05 * s); ctx.lineTo(0, 0.42 * s); ctx.stroke();
      break;
    case 'archer': // hooded bowman
      poly([[0, -0.68], [0.34, -0.1], [0.26, 0.6], [-0.26, 0.6], [-0.34, -0.1]]);
      circ(0, -0.3, 0.2, `hsl(${hue},40%,8%)`);
      eye(-0.08, -0.3, 0.045); eye(0.08, -0.3, 0.045);
      ctx.strokeStyle = lite; ctx.lineWidth = s * 0.05;
      ctx.beginPath(); ctx.arc(0.48 * s, 0, 0.55 * s, -1.15, 1.15); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0.68 * s, -0.5 * s); ctx.lineTo(0.68 * s, 0.5 * s); ctx.stroke();
      break;
    case 'knight': // plumed helm and shield
      poly([[-0.05, -0.62], [0.45, -0.85], [0.3, -0.45], [0.05, -0.4]], mid);
      circ(0, -0.28, 0.3);
      poly([[-0.42, 0.05], [0.42, 0.05], [0.36, 0.45], [0, 0.72], [-0.36, 0.45]]);
      ctx.strokeStyle = lite; ctx.lineWidth = s * 0.06;
      ctx.beginPath(); ctx.moveTo(-0.18 * s, -0.3 * s); ctx.lineTo(0.18 * s, -0.3 * s); ctx.stroke();
      eye(0, 0.28, 0.09);
      break;
    case 'revenant': // frost wraith
      poly([[0, -0.72], [0.36, -0.2], [0.3, 0.35], [0.14, 0.18], [0, 0.45], [-0.14, 0.18], [-0.3, 0.35], [-0.36, -0.2]], `hsl(${hue},60%,24%)`);
      circ(0, -0.34, 0.22, `hsl(${hue},70%,82%)`);
      eye(-0.09, -0.36, 0.05); eye(0.09, -0.36, 0.05);
      poly([[-0.3, -0.6], [-0.55, -0.95], [-0.12, -0.72]], lite, false);
      poly([[0.3, -0.6], [0.55, -0.95], [0.12, -0.72]], lite, false);
      break;
    case 'oracle': // hooded seer with orb
      poly([[0, -0.7], [0.4, 0.05], [0.3, 0.62], [-0.3, 0.62], [-0.4, 0.05]]);
      circ(0, -0.32, 0.21, `hsl(${hue},45%,10%)`);
      eye(-0.08, -0.32, 0.045); eye(0.08, -0.32, 0.045);
      circ(0, 0.22, 0.17, lite);
      circ(-0.05, 0.16, 0.05, '#ffffff');
      break;
    case 'caller': // antlered grave caller
      poly([[-0.12, -0.45], [-0.5, -0.85], [-0.32, -0.4], [-0.62, -0.55], [-0.28, -0.3]], mid);
      poly([[0.12, -0.45], [0.5, -0.85], [0.32, -0.4], [0.62, -0.55], [0.28, -0.3]], mid);
      circ(0, -0.28, 0.26);
      poly([[-0.3, 0], [0.3, 0], [0.22, 0.62], [-0.22, 0.62]]);
      eye(-0.1, -0.3, 0.05); eye(0.1, -0.3, 0.05);
      circ(0.42, 0.3, 0.1, lite);
      break;
    case 'duelist': // dawn duelist, rapier raised
      circ(0, -0.42, 0.22);
      poly([[-0.24, -0.18], [0.24, -0.18], [0.16, 0.62], [-0.16, 0.62]]);
      ctx.strokeStyle = lite; ctx.lineWidth = s * 0.055;
      ctx.beginPath(); ctx.moveTo(0.2 * s, -0.05 * s); ctx.lineTo(0.72 * s, -0.72 * s); ctx.stroke();
      circ(0.24, -0.02, 0.09, mid);
      eye(-0.08, -0.44, 0.045); eye(0.08, -0.44, 0.045);
      break;
    case 'herald': // storm herald with wings
      poly([[-0.12, -0.15], [-0.85, -0.6], [-0.7, 0.15], [-0.18, 0.25]], mid);
      poly([[0.12, -0.15], [0.85, -0.6], [0.7, 0.15], [0.18, 0.25]], mid);
      circ(0, -0.38, 0.23);
      poly([[-0.22, -0.12], [0.22, -0.12], [0.14, 0.62], [-0.14, 0.62]]);
      poly([[0.05, -0.05], [-0.14, 0.3], [0.02, 0.3], [-0.08, 0.58], [0.18, 0.22], [0.03, 0.22]], '#ffe9a8', false);
      eye(-0.08, -0.4, 0.045); eye(0.08, -0.4, 0.045);
      break;
    case 'colossus': // pyre giant
      poly([[-0.5, 0.62], [-0.55, -0.3], [-0.25, -0.62], [0.25, -0.62], [0.55, -0.3], [0.5, 0.62]]);
      circ(0, -0.42, 0.24, mid);
      eye(-0.1, -0.44, 0.06); eye(0.1, -0.44, 0.06);
      poly([[-0.18, 0.05], [0, -0.3], [0.18, 0.05], [0.08, 0.4], [-0.08, 0.4]], lite, false);
      break;
    case 'titan': // verdant titan, tree giant
      poly([[-0.16, 0.62], [-0.1, -0.05], [-0.55, -0.35], [-0.4, -0.5], [-0.08, -0.25], [-0.05, -0.62], [0.05, -0.62], [0.08, -0.25], [0.4, -0.5], [0.55, -0.35], [0.1, -0.05], [0.16, 0.62]]);
      circ(-0.32, -0.62, 0.3, mid); circ(0.32, -0.62, 0.3, mid); circ(0, -0.8, 0.34, mid);
      eye(-0.07, -0.28, 0.05); eye(0.07, -0.28, 0.05);
      break;
    case 'dragon': // sigil dragon
      poly([[-0.15, -0.1], [-0.9, -0.72], [-0.62, -0.05], [-0.85, 0.12], [-0.2, 0.28]], mid);
      poly([[0.15, -0.1], [0.9, -0.72], [0.62, -0.05], [0.85, 0.12], [0.2, 0.28]], mid);
      poly([[-0.2, 0.62], [-0.14, -0.3], [0.1, -0.62], [0.42, -0.55], [0.3, -0.32], [0.16, -0.18], [0.22, 0.62]]);
      poly([[0.08, -0.6], [-0.08, -0.92], [0.24, -0.68]], lite, false);
      eye(0.24, -0.5, 0.055);
      break;
    case 'wisp': // floating ash wisp
      poly([[0, -0.62], [0.34, -0.05], [0.18, 0.4], [0.05, 0.22], [-0.05, 0.52], [-0.18, 0.3], [-0.34, -0.05]], mid);
      eye(-0.11, -0.08, 0.06); eye(0.11, -0.08, 0.06);
      break;
    // ---- spell emblems ----
    case 'flame': poly([[0, -0.75], [0.38, 0.05], [0.2, 0.5], [-0.2, 0.5], [-0.38, 0.05]], mid); poly([[0, -0.25], [0.18, 0.2], [0.08, 0.48], [-0.08, 0.48], [-0.18, 0.2]], lite, false); break;
    case 'bark': poly([[-0.3, 0.62], [-0.22, -0.5], [0, -0.72], [0.22, -0.5], [0.3, 0.62]]); ctx.strokeStyle = lite; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.moveTo(0, -0.6 * s); ctx.lineTo(0, 0.55 * s); ctx.stroke(); break;
    case 'lance': poly([[0.55, -0.75], [0.68, -0.62], [-0.3, 0.45], [-0.45, 0.3]], lite, false); poly([[-0.3, 0.45], [-0.62, 0.68], [-0.45, 0.3]], mid); break;
    case 'mend': circ(0, 0, 0.42, mid); poly([[-0.12, -0.34], [0.12, -0.34], [0.12, -0.12], [0.34, -0.12], [0.34, 0.12], [0.12, 0.12], [0.12, 0.34], [-0.12, 0.34], [-0.12, 0.12], [-0.34, 0.12], [-0.34, -0.12], [-0.12, -0.12]], lite, false); break;
    case 'frost':
      ctx.strokeStyle = lite; ctx.lineWidth = s * 0.07;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 0.62 * s, Math.sin(a) * 0.62 * s); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 0.4 * s, Math.sin(a) * 0.4 * s);
        ctx.lineTo(Math.cos(a + 0.6) * 0.55 * s, Math.sin(a + 0.6) * 0.55 * s);
        ctx.moveTo(Math.cos(a) * 0.4 * s, Math.sin(a) * 0.4 * s);
        ctx.lineTo(Math.cos(a - 0.6) * 0.55 * s, Math.sin(a - 0.6) * 0.55 * s);
        ctx.stroke();
      }
      break;
    case 'mirror': rr(ctx, -0.34 * s, -0.62 * s, 0.68 * s, 1.05 * s, 0.3 * s); ctx.fillStyle = mid; ctx.fill(); ctx.stroke(); poly([[-0.2, 0.3], [0.15, -0.45], [0.28, -0.45], [-0.05, 0.3]], lite, false); break;
    case 'storm': poly([[0.12, -0.78], [-0.34, 0.12], [-0.02, 0.12], [-0.2, 0.78], [0.4, -0.14], [0.06, -0.14]], lite, false); break;
    case 'bloom':
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        circ(Math.cos(a) * 0.34, Math.sin(a) * 0.34 - 0.1, 0.24, mid);
      }
      circ(0, -0.1, 0.2, lite);
      poly([[-0.05, 0.15], [0.05, 0.15], [0.03, 0.68], [-0.03, 0.68]], mid);
      break;
    default: circ(0, 0, 0.4, mid); eye(-0.12, -0.05); eye(0.12, -0.05);
  }
  ctx.restore();
}

// ---------- cards ----------
export function drawCardFace(ctx, state, inst, x, y, w, h, opts = {}) {
  const def = inst.def;
  const t = opts.time ?? 0;
  ctx.save();
  if (opts.tilt) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.tilt); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  // shadow + frame
  ctx.shadowColor = 'rgba(0,0,0,.6)';
  ctx.shadowBlur = opts.glow ? 26 : 12;
  ctx.shadowOffsetY = 5;
  if (opts.glow) ctx.shadowColor = opts.glow;
  const frame = ctx.createLinearGradient(x, y, x, y + h);
  frame.addColorStop(0, `hsl(${def.hue},38%,26%)`);
  frame.addColorStop(0.5, `hsl(${def.hue},42%,17%)`);
  frame.addColorStop(1, `hsl(${def.hue},48%,11%)`);
  rr(ctx, x, y, w, h, w * 0.09);
  ctx.fillStyle = frame;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = Math.max(2, w * 0.022);
  ctx.strokeStyle = opts.selected ? '#ffe9a8' : RARITY[def.rarity];
  ctx.stroke();
  rr(ctx, x + 4, y + 4, w - 8, h - 8, w * 0.07);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(216,169,78,.55)';
  ctx.stroke();

  // art window
  const ax = x + w * 0.08, ay = y + h * 0.155, aw = w * 0.84, ah = h * 0.42;
  const sky = ctx.createLinearGradient(ax, ay, ax, ay + ah);
  sky.addColorStop(0, `hsl(${def.hue},55%,30%)`);
  sky.addColorStop(0.7, `hsl(${def.hue},60%,16%)`);
  sky.addColorStop(1, `hsl(${def.hue},65%,9%)`);
  rr(ctx, ax, ay, aw, ah, 7);
  ctx.fillStyle = sky; ctx.fill();
  ctx.save();
  rr(ctx, ax, ay, aw, ah, 7); ctx.clip();
  // distant spires + ground mist inside the art
  ctx.fillStyle = `hsla(${def.hue},40%,8%,.8)`;
  for (let i = 0; i < 4; i++) {
    const sx = ax + aw * (0.08 + i * 0.26);
    const sh = ah * (0.32 + ((i * 37 + def.hue) % 30) / 100);
    ctx.beginPath();
    ctx.moveTo(sx, ay + ah); ctx.lineTo(sx + aw * 0.07, ay + ah - sh); ctx.lineTo(sx + aw * 0.14, ay + ah);
    ctx.closePath(); ctx.fill();
  }
  creatureArt(ctx, def.art, def.hue, ax + aw / 2, ay + ah * 0.52, Math.min(aw, ah) * 0.52, t + inst.uid);
  ctx.restore();
  rr(ctx, ax, ay, aw, ah, 7);
  ctx.strokeStyle = 'rgba(216,169,78,.7)'; ctx.lineWidth = 1.4; ctx.stroke();

  // name plate (offset so the cost gem never covers the first letters)
  const nameSize = Math.min(w * 0.105, (w * 0.64) / Math.max(6, def.name.length * 0.52));
  text(ctx, def.name, x + w * 0.59, y + h * 0.082, { size: Math.max(10, nameSize), color: PARCH, weight: 700 });
  // cost gem
  const cr = w * 0.145;
  const gem = ctx.createRadialGradient(x + cr * 0.7, y + cr * 0.7, 2, x + cr, y + cr, cr * 1.15);
  gem.addColorStop(0, '#bfe9ff'); gem.addColorStop(0.55, '#2f7fc4'); gem.addColorStop(1, '#144a7d');
  ctx.beginPath(); ctx.arc(x + cr * 0.92, y + cr * 0.92, cr, 0, Math.PI * 2);
  ctx.fillStyle = gem; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = GOLD; ctx.stroke();
  text(ctx, String(def.cost), x + cr * 0.92, y + cr * 0.95, { size: w * 0.17, color: '#fff', weight: 800, font: 'Arial, sans-serif' });
  // rarity pip
  ctx.beginPath(); ctx.arc(x + w - cr * 0.75, y + cr * 0.8, w * 0.035, 0, Math.PI * 2);
  ctx.fillStyle = RARITY[def.rarity]; ctx.fill();

  // rules text
  const ty = y + h * 0.63;
  wrapText(ctx, def.text, x + w / 2, ty, w * 0.84, h * 0.085, { size: Math.max(9.5, w * 0.082), color: '#e8dcc0', weight: 500 });
  if (h >= 200) {
    text(ctx, def.flavor, x + w / 2, y + h * 0.862, { size: Math.max(8.5, w * 0.068), color: 'rgba(220,200,160,.62)', weight: 400 });
  }

  if (def.kind === 'creature') {
    const atk = state ? effAtk(state, inst) : inst.atk;
    const badge = (bx, val, hue, hurt) => {
      const r = w * 0.155;
      const g = ctx.createRadialGradient(bx - r * 0.3, y + h - r * 1.25, 2, bx, y + h - r * 0.95, r * 1.2);
      g.addColorStop(0, `hsl(${hue},80%,58%)`); g.addColorStop(1, `hsl(${hue},75%,30%)`);
      ctx.beginPath(); ctx.arc(bx, y + h - r * 0.95, r, 0, Math.PI * 2);
      ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = hurt ? '#ff5a4e' : GOLD; ctx.stroke();
      text(ctx, String(val), bx, y + h - r * 0.92, { size: w * 0.19, color: '#fff', weight: 800, font: 'Arial, sans-serif' });
    };
    badge(x + w * 0.16, atk, 32, false);
    badge(x + w * 0.84, inst.hp, 355, inst.hp < inst.maxHp);
    if (inst.shieldUp) {
      ctx.save();
      ctx.strokeStyle = 'rgba(150,220,255,.95)';
      ctx.lineWidth = 2.4;
      ctx.shadowColor = '#7fd4ff'; ctx.shadowBlur = 10;
      rr(ctx, x + 2, y + 2, w - 4, h - 4, w * 0.09);
      ctx.stroke();
      ctx.restore();
      text(ctx, '🛡', x + w * 0.84, y + h * 0.13, { size: w * 0.13, shadow: false });
    }
    if (inst.frozen) {
      ctx.save();
      rr(ctx, x, y, w, h, w * 0.09);
      ctx.fillStyle = 'rgba(140,210,255,.34)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(200,240,255,.9)'; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, '❄ FROZEN', x + w / 2, y + h * 0.52, { size: w * 0.11, color: '#eaf7ff', weight: 800, font: 'Arial, sans-serif' });
      ctx.restore();
    }
  } else {
    text(ctx, '✦ SPELL ✦', x + w / 2, y + h * 0.955, { size: Math.max(9, w * 0.075), color: GOLD, weight: 700, font: 'Arial, sans-serif' });
  }
  if (opts.dim) {
    rr(ctx, x, y, w, h, w * 0.09);
    ctx.fillStyle = 'rgba(8,10,20,.55)';
    ctx.fill();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h, tilt = 0) {
  ctx.save();
  if (tilt) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(tilt); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#3a1f4d'); g.addColorStop(0.5, '#241233'); g.addColorStop(1, '#170b24');
  rr(ctx, x, y, w, h, w * 0.09);
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2; ctx.strokeStyle = GOLD; ctx.stroke();
  rr(ctx, x + 5, y + 5, w - 10, h - 10, w * 0.06);
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(216,169,78,.6)'; ctx.stroke();
  // sigil star
  const cx = x + w / 2, cy = y + h / 2, r = w * 0.3;
  ctx.strokeStyle = GOLD; ctx.lineWidth = Math.max(1.4, w * 0.03);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i <= 5; i++) {
    const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5;
    const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

// ---------- the table ----------
function background(ctx, t, fx) {
  const g = ctx.createRadialGradient(640, 330, 120, 640, 380, 820);
  g.addColorStop(0, '#232a4a');
  g.addColorStop(0.55, '#141830');
  g.addColorStop(1, '#080a18');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // candle-glow corners
  for (const [x, y] of [[70, 60], [1210, 60], [70, 660], [1210, 660]]) {
    const c = ctx.createRadialGradient(x, y, 4, x, y, 260);
    const flicker = 0.16 + Math.sin(t * 7 + x) * 0.025;
    c.addColorStop(0, `rgba(255,176,84,${flicker})`);
    c.addColorStop(1, 'rgba(255,176,84,0)');
    ctx.fillStyle = c;
    ctx.fillRect(x - 260, y - 260, 520, 520);
  }
  // drifting embers
  ctx.save();
  for (const e of fx.embers) {
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * e.tw + e.ph));
    ctx.fillStyle = e.hue > 0.5 ? '#ffb054' : '#ffd9a0';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function table(ctx, t) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.7)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  const felt = ctx.createRadialGradient(640, 345, 80, 640, 360, 640);
  felt.addColorStop(0, '#1d4a44');
  felt.addColorStop(0.65, '#14332f');
  felt.addColorStop(1, '#0b201d');
  ctx.beginPath();
  ctx.ellipse(640, 360, 618, 318, 0, 0, Math.PI * 2);
  ctx.fillStyle = felt;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#6e4f22';
  ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = GOLD;
  ctx.beginPath();
  ctx.ellipse(640, 360, 600, 302, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(216,169,78,.35)';
  ctx.beginPath();
  ctx.ellipse(640, 360, 560, 272, 0, 0, Math.PI * 2);
  ctx.stroke();
  // centre sigil ring, slowly turning
  ctx.save();
  ctx.translate(640, 345);
  ctx.rotate(t * 0.05);
  ctx.strokeStyle = 'rgba(216,169,78,.28)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 64, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i <= 5; i++) {
    const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5;
    const px = Math.cos(a) * 64, py = Math.sin(a) * 64;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function laneSlot(ctx, state, who, lane, t) {
  const r = boardRect(who, lane);
  const occupied = !!state[who].board[lane];
  const targeting = state.selected != null && state.phase === 'player' && !occupied && who === 'player'
    && state.player.hand[state.selected]?.def.kind === 'creature';
  ctx.save();
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fillStyle = targeting ? `hsla(${LANES[lane].hue},80%,55%,${0.16 + Math.sin(t * 6) * 0.07})` : 'rgba(0,0,0,.28)';
  ctx.fill();
  ctx.lineWidth = targeting ? 3 : 1.6;
  ctx.strokeStyle = targeting ? '#ffe9a8' : `hsla(${LANES[lane].hue},60%,60%,.5)`;
  if (!occupied) ctx.setLineDash([7, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  if (!occupied) {
    text(ctx, LANES[lane].name.replace(' Lane', '').toUpperCase(), r.x + r.w / 2, r.y + r.h / 2, {
      size: 15, color: `hsla(${LANES[lane].hue},75%,72%,.75)`, weight: 700, font: 'Arial, sans-serif',
    });
    text(ctx, lane === 0 ? '🔥' : lane === 1 ? '❄' : '🌿', r.x + r.w / 2, r.y + r.h / 2 - 30, { size: 26, shadow: false });
  }
  ctx.restore();
}

function heroPanel(ctx, state, who, t) {
  const side = state[who];
  const isRegent = who === 'regent';
  const cx = 148;
  const cy = isRegent ? 196 : 492;
  ctx.save();
  // portrait medallion
  const g = ctx.createRadialGradient(cx - 16, cy - 20, 8, cx, cy, 66);
  if (isRegent) { g.addColorStop(0, '#4a2a63'); g.addColorStop(1, '#1c0f2e'); }
  else { g.addColorStop(0, '#7a3c1e'); g.addColorStop(1, '#2e1508'); }
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
  ctx.beginPath(); ctx.arc(cx, cy, 60, 0, Math.PI * 2);
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 3.4; ctx.strokeStyle = GOLD; ctx.stroke();
  ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(216,169,78,.5)';
  ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.stroke();
  // face: hollow mask for the Regent, ember hood for the Ashbound
  ctx.save();
  ctx.translate(cx, cy);
  if (isRegent) {
    ctx.fillStyle = '#e9e2d0';
    ctx.beginPath(); ctx.ellipse(0, 2, 27, 36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
    // crown
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(-30, -30); ctx.lineTo(-30, -52); ctx.lineTo(-15, -38); ctx.lineTo(0, -58);
    ctx.lineTo(15, -38); ctx.lineTo(30, -52); ctx.lineTo(30, -30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#14101f';
    ctx.beginPath(); ctx.ellipse(-11, -6, 6, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(11, -6, 6, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#14101f'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 22, 11, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    const eyeGlow = 0.55 + Math.sin(t * 3) * 0.3;
    ctx.fillStyle = `rgba(190,90,255,${eyeGlow})`;
    ctx.beginPath(); ctx.arc(-11, -6, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -6, 2.6, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#3a2113';
    ctx.beginPath();
    ctx.moveTo(0, -46); ctx.quadraticCurveTo(40, -30, 34, 34); ctx.quadraticCurveTo(0, 50, -34, 34);
    ctx.quadraticCurveTo(-40, -30, 0, -46);
    ctx.fill();
    ctx.strokeStyle = '#c47b3a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#20130b';
    ctx.beginPath(); ctx.ellipse(0, 0, 22, 28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb054';
    ctx.shadowColor = '#ff8c2e'; ctx.shadowBlur = 9;
    ctx.beginPath(); ctx.arc(-8.5, -3, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8.5, -3, 3, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#c47b3a'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 13, 8, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  }
  ctx.restore();
  // name + life + energy
  text(ctx, side.name, cx, cy + 82, { size: 17, color: PARCH, weight: 700 });
  const lifeR = 25;
  const lg = ctx.createRadialGradient(cx - 52, cy + 100, 3, cx - 44, cy + 108, 30);
  lg.addColorStop(0, '#ff9a8a'); lg.addColorStop(0.55, '#d83a2e'); lg.addColorStop(1, '#7d160f');
  ctx.beginPath(); ctx.arc(cx - 44, cy + 108, lifeR, 0, Math.PI * 2);
  ctx.fillStyle = lg; ctx.fill();
  ctx.lineWidth = 2.4; ctx.strokeStyle = GOLD; ctx.stroke();
  text(ctx, String(Math.max(0, side.life)), cx - 44, cy + 109, { size: 24, color: '#fff', weight: 800, font: 'Arial, sans-serif' });
  text(ctx, 'LIFE', cx - 44, cy + 144, { size: 10.5, color: 'rgba(243,229,195,.75)', weight: 700, font: 'Arial, sans-serif' });
  // energy crystals
  for (let i = 0; i < Math.max(side.maxEnergy, 1); i++) {
    const ex = cx + 2 + i * 21;
    const ey = cy + 108;
    const on = i < side.energy;
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(Math.PI / 4);
    const s = 8.5;
    const eg = ctx.createLinearGradient(-s, -s, s, s);
    if (on) { eg.addColorStop(0, '#bfe9ff'); eg.addColorStop(1, '#2f7fc4'); }
    else { eg.addColorStop(0, '#3a4157'); eg.addColorStop(1, '#232839'); }
    ctx.fillStyle = eg;
    if (on) { ctx.shadowColor = '#5db9ff'; ctx.shadowBlur = 8; }
    ctx.fillRect(-s / 1.4, -s / 1.4, s * 1.42, s * 1.42);
    ctx.strokeStyle = on ? '#dff3ff' : '#4a526b';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-s / 1.4, -s / 1.4, s * 1.42, s * 1.42);
    ctx.restore();
  }
  text(ctx, `ENERGY ${side.energy}/${side.maxEnergy}`, cx + 44, cy + 144, { size: 10.5, color: 'rgba(190,225,255,.85)', weight: 700, font: 'Arial, sans-serif' });
  ctx.restore();
}

function deckPile(ctx, side, x, y, label) {
  ctx.save();
  for (let i = 2; i >= 0; i--) drawCardBack(ctx, x + i * 3, y - i * 3, 64, 90);
  text(ctx, String(side.deck.length), x + 32, y + 45, { size: 22, color: '#fff', weight: 800, font: 'Arial, sans-serif' });
  text(ctx, label, x + 32, y + 106, { size: 11, color: 'rgba(243,229,195,.8)', weight: 700, font: 'Arial, sans-serif' });
  ctx.restore();
}

function button(ctx, r, opts = {}) {
  ctx.save();
  const enabled = opts.enabled !== false;
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = opts.hover && enabled ? 20 : 10;
  ctx.shadowOffsetY = 4;
  if (opts.glow) ctx.shadowColor = 'rgba(255,180,84,.8)';
  const g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  if (opts.primary) { g.addColorStop(0, '#a86f24'); g.addColorStop(0.5, '#7d4f14'); g.addColorStop(1, '#5c390c'); }
  else { g.addColorStop(0, '#2c3352'); g.addColorStop(1, '#1a1f38'); }
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fillStyle = g;
  ctx.globalAlpha = enabled ? 1 : 0.45;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = opts.hover && enabled ? '#ffe9a8' : GOLD;
  ctx.stroke();
  text(ctx, r.label, r.x + r.w / 2, r.y + r.h / 2 + 1, {
    size: opts.size ?? Math.min(21, r.h * 0.36), color: enabled ? '#fff3d6' : 'rgba(255,243,214,.6)',
    weight: 800, font: 'Georgia, serif',
  });
  ctx.restore();
}

export function drawScene(ctx, state, fx) {
  const t = fx.time;
  ctx.save();
  if (fx.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);
  }
  background(ctx, t, fx);
  table(ctx, t);

  // lane name plates between the rows
  for (let lane = 0; lane < 3; lane++) {
    text(ctx, LANES[lane].name.toUpperCase(), LANE_X[lane], 345, {
      size: 13, color: `hsla(${LANES[lane].hue},80%,74%,.9)`, weight: 800, font: 'Arial, sans-serif',
    });
  }
  for (const who of ['regent', 'player']) {
    for (let lane = 0; lane < 3; lane++) laneSlot(ctx, state, who, lane, t);
  }

  // board creatures (with clash lunge offsets from fx)
  for (const who of ['regent', 'player']) {
    for (let lane = 0; lane < 3; lane++) {
      const inst = state[who].board[lane];
      if (!inst) continue;
      const r = boardRect(who, lane);
      const anim = fx.anims.get(inst.uid) ?? {};
      const targetable = state.selected != null && state.phase === 'player' && isValidTarget(state, who, lane);
      drawCardFace(ctx, state, inst, r.x + (anim.dx ?? 0), r.y + (anim.dy ?? 0), r.w, r.h, {
        time: t, glow: targetable ? 'rgba(255,90,78,.95)' : anim.glow, alpha: anim.alpha,
      });
      if (targetable) {
        ctx.save();
        ctx.strokeStyle = `rgba(255,120,100,${0.65 + Math.sin(t * 7) * 0.3})`;
        ctx.lineWidth = 3.4;
        rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  heroPanel(ctx, state, 'regent', t);
  heroPanel(ctx, state, 'player', t);
  deckPile(ctx, state.regent, 1096, 168, 'REGENT DECK');
  deckPile(ctx, state.player, 1096, 392, 'YOUR DECK');

  // the Regent's hand — backs, fanned across the top
  const rn = state.regent.hand.length;
  if (rn) {
    const spacing = Math.min(46, 420 / rn);
    const x0 = 640 - (spacing * (rn - 1) + 56) / 2;
    for (let i = 0; i < rn; i++) {
      drawCardBack(ctx, x0 + i * spacing, 14 + Math.abs(i - (rn - 1) / 2) * 3, 56, 78, (i - (rn - 1) / 2) * 0.03);
    }
    text(ctx, `The Regent holds ${rn} card${rn === 1 ? '' : 's'}`, 640, 106, { size: 13, color: 'rgba(230,205,255,.85)', weight: 600 });
  }

  // round / phase ribbon
  const phaseText = state.phase === 'player' ? 'YOUR MOVE — play cards, then End Turn'
    : state.phase === 'ai' ? 'THE REGENT MOVES…'
    : state.phase === 'clash' ? 'THE CLASH!'
    : '';
  rr(ctx, 440, 116, 400, 34, 17);
  ctx.fillStyle = 'rgba(10,12,28,.72)';
  ctx.fill();
  ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(216,169,78,.65)'; ctx.stroke();
  text(ctx, `ROUND ${state.round}   ·   ${phaseText}`, 640, 134, { size: 14.5, color: PARCH, weight: 700, font: 'Arial, sans-serif' });

  // battle log, last three lines
  ctx.save();
  rr(ctx, 22, 646, 372, 62, 10);
  ctx.fillStyle = 'rgba(8,10,24,.66)';
  ctx.fill();
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(216,169,78,.4)'; ctx.stroke();
  const lines = state.log.slice(-3);
  lines.forEach((line, i) => {
    text(ctx, line.length > 58 ? `${line.slice(0, 57)}…` : line, 34, 662 + i * 17, {
      size: 12.5, color: i === lines.length - 1 ? '#f3e5c3' : 'rgba(220,205,175,.62)',
      align: 'left', weight: 500, font: 'Arial, sans-serif', shadow: false,
    });
  });
  ctx.restore();

  // your hand
  const rects = handRects(state);
  const order = rects.map((r, i) => i).sort((a, b) => {
    const ah = a === state.hoverHand || a === state.selected ? 1 : 0;
    const bh = b === state.hoverHand || b === state.selected ? 1 : 0;
    return ah - bh;
  });
  for (const i of order) {
    const inst = state.player.hand[i];
    const r = rects[i];
    const canPlay = state.phase === 'player' && inst.def.cost <= state.player.energy;
    drawCardFace(ctx, state, inst, r.x, r.y, r.w, r.h, {
      time: t, tilt: r.tilt, selected: state.selected === i,
      glow: state.selected === i ? 'rgba(255,210,110,.95)' : canPlay ? 'rgba(120,220,160,.45)' : null,
      dim: state.phase === 'player' && !canPlay,
    });
    text(ctx, String(i + 1), r.x + r.w - 13, r.y + 14, { size: 12, color: 'rgba(255,255,255,.75)', weight: 700, font: 'Arial, sans-serif' });
  }
  if (state.selected != null && state.player.hand[state.selected]) {
    const def = state.player.hand[state.selected].def;
    const hint = def.kind === 'creature'
      ? `Choose a glowing lane for ${def.name}  (Q / W / E, Esc to cancel)`
      : def.target ? `Choose a target for ${def.name}  (Esc to cancel)` : `Click ${def.name} again to cast it`;
    rr(ctx, 390, 540, 500, 32, 16);
    ctx.fillStyle = 'rgba(10,12,28,.85)';
    ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = GOLD; ctx.stroke();
    text(ctx, hint, 640, 557, { size: 14.5, color: '#ffe9a8', weight: 700, font: 'Arial, sans-serif' });
  }

  // enlarged preview of the hovered / selected card, left of the table centre
  const previewIdx = state.hoverHand >= 0 ? state.hoverHand : state.selected;
  if (previewIdx != null && previewIdx >= 0 && state.player.hand[previewIdx] && state.screen === 'game') {
    drawCardFace(ctx, state, state.player.hand[previewIdx], 286, 218, 176, 246, { time: t, glow: 'rgba(255,210,110,.55)' });
  }

  // buttons
  button(ctx, BUTTONS.endTurn, {
    primary: true, enabled: state.phase === 'player',
    hover: fx.hoverBtn === 'endTurn', glow: state.phase === 'player',
  });
  button(ctx, BUTTONS.how, { hover: fx.hoverBtn === 'how', size: 19 });
  button(ctx, { ...BUTTONS.mute, label: fx.muted ? '✕' : '♪' }, { hover: fx.hoverBtn === 'mute', size: 19 });
  text(ctx, 'Keys: 1–8 select · Q/W/E lane · Space end turn · H help · M mute', 1266, 634, {
    size: 11.5, color: 'rgba(220,205,175,.66)', weight: 500, font: 'Arial, sans-serif', align: 'right',
  });

  drawFx(ctx, fx);
  ctx.restore();
}

export function isValidTarget(state, who, lane) {
  const sel = state.player.hand[state.selected];
  if (!sel) return false;
  const def = sel.def;
  if (def.kind !== 'spell' || !def.target) return false;
  if (def.target === 'ally') return who === 'player' && !!state.player.board[lane];
  if (def.target === 'enemy') return who === 'regent' && !!state.regent.board[lane];
  if (def.target === 'enemy-any') return who === 'regent' && !!state.regent.board[lane];
  return false;
}

function drawFx(ctx, fx) {
  for (const p of fx.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const f of fx.floaters) {
    const a = Math.max(0, Math.min(1, f.life / 0.5));
    ctx.save();
    ctx.globalAlpha = a;
    text(ctx, f.text, f.x, f.y, { size: f.size, color: f.color, weight: 800, font: 'Arial, sans-serif' });
    ctx.restore();
  }
  if (fx.banner && fx.banner.t > 0) {
    const b = fx.banner;
    const inT = Math.min(1, (1.6 - b.t) / 0.25);
    const outT = Math.min(1, b.t / 0.35);
    const a = Math.min(inT, outT);
    ctx.save();
    ctx.globalAlpha = a;
    const scale = 0.92 + 0.08 * inT;
    ctx.translate(640, 330);
    ctx.scale(scale, scale);
    rr(ctx, -300, -52, 600, 104, 18);
    const g = ctx.createLinearGradient(0, -52, 0, 52);
    g.addColorStop(0, 'rgba(30,20,52,.94)');
    g.addColorStop(1, 'rgba(16,10,34,.94)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2.4; ctx.strokeStyle = GOLD; ctx.stroke();
    text(ctx, b.text, 0, -14, { size: 46, color: '#ffe9a8', weight: 800 });
    if (b.sub) text(ctx, b.sub, 0, 28, { size: 17, color: PARCH, weight: 600 });
    ctx.restore();
  }
}

// ---------- title / help / end screens ----------
export function drawTitle(ctx, state, fx) {
  const t = fx.time;
  background(ctx, t, fx);
  table(ctx, t);
  // a fan of hero cards behind the title
  const showcase = ['sigil-dragon', 'ember-knight', 'frost-revenant', 'verdant-titan', 'gloom-archer'];
  showcase.forEach((id, i) => {
    const fake = { uid: 900 + i, def: undefined, atk: 0, hp: 0, maxHp: 0, shieldUp: false, frozen: false };
    fake.def = state.showcase?.[i];
    if (!fake.def) return;
    fake.atk = fake.def.atk; fake.hp = fake.def.hp; fake.maxHp = fake.def.hp;
    const x = 640 + (i - 2) * 168 - 74;
    const y = 126 + Math.abs(i - 2) * 22 + Math.sin(t * 1.6 + i) * 5;
    drawCardFace(ctx, null, fake, x, y, 148, 206, { time: t, tilt: (i - 2) * 0.06, glow: 'rgba(255,190,90,.35)' });
  });
  ctx.save();
  const shade = ctx.createLinearGradient(0, 330, 0, 720);
  shade.addColorStop(0, 'rgba(6,8,20,0)');
  shade.addColorStop(0.35, 'rgba(6,8,20,.78)');
  shade.addColorStop(1, 'rgba(6,8,20,.94)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 330, W, 390);
  text(ctx, 'A S H E N   S I G I L S', 640, 408, { size: 74, color: '#ffe9a8', weight: 800 });
  text(ctx, 'A lane-dueling card game against the Hollow Regent', 640, 448, { size: 21, color: PARCH, weight: 600 });
  ctx.restore();
  button(ctx, BUTTONS.play, { primary: true, hover: fx.hoverBtn === 'play', glow: true, size: 24 });
  button(ctx, BUTTONS.howTitle, { hover: fx.hoverBtn === 'howTitle', size: 17 });
  text(ctx, 'Mouse or keys 1–8 + Q/W/E · Space ends your turn · sound on for the full duel', 640, 622, {
    size: 14, color: 'rgba(220,205,175,.75)', weight: 500, font: 'Arial, sans-serif',
  });
  drawFx(ctx, fx);
}

export function drawHow(ctx, state, fx) {
  drawScene(ctx, state, fx);
  ctx.save();
  ctx.fillStyle = 'rgba(5,6,16,.78)';
  ctx.fillRect(0, 0, W, H);
  rr(ctx, 300, 62, 680, 560, 20);
  const g = ctx.createLinearGradient(0, 62, 0, 622);
  g.addColorStop(0, '#241a3e');
  g.addColorStop(1, '#140f28');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2.6; ctx.strokeStyle = GOLD; ctx.stroke();
  text(ctx, 'HOW THE DUEL WORKS', 640, 104, { size: 32, color: '#ffe9a8', weight: 800 });
  const lines = [
    ['Goal', 'Reduce the Hollow Regent from 18 life to 0. You start at 20, with 5 cards.'],
    ['Each round', 'Energy refills and grows each round — you run one ahead. Draw 2.'],
    ['Your move', 'Click a card (or press 1–8), then click a glowing lane or target.'],
    ['Then', 'The Regent plays its cards. Then the CLASH: in every lane,'],
    ['', 'opposing creatures strike each other at once. A creature facing'],
    ['', 'an empty lane strikes the enemy hero for its ATK.'],
    ['Keywords', 'Shield blocks one hit · Venom kills what it wounds · Thorns'],
    ['', 'reflects · Drain heals you · Surge +2 ATK on arrival · Echo'],
    ['', 'draws on death · Frenzy grows after each clash it survives.'],
    ['Frozen', 'A frozen creature deals no clash damage that round.'],
    ['Fatigue', 'Drawing from an empty deck wounds your hero, worse each time.'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 152 + i * 36;
    if (head) text(ctx, head, 452, y, { size: 16.5, color: GOLD, weight: 800, align: 'right', font: 'Arial, sans-serif' });
    text(ctx, body, 472, y, { size: 16.5, color: PARCH, weight: 500, align: 'left', font: 'Arial, sans-serif' });
  });
  ctx.restore();
  button(ctx, BUTTONS.closeHow, { primary: true, hover: fx.hoverBtn === 'closeHow', size: 18 });
}

export function drawEnd(ctx, state, fx, won) {
  drawScene(ctx, state, fx);
  const t = fx.time;
  ctx.save();
  ctx.fillStyle = won ? 'rgba(20,14,4,.62)' : 'rgba(8,4,14,.72)';
  ctx.fillRect(0, 0, W, H);
  if (won) {
    for (let i = 0; i < 26; i++) {
      const x = ((i * 197 + t * 40) % 1280);
      const y = ((i * 131 + t * 90) % 720);
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + i);
      ctx.fillStyle = i % 3 ? '#ffd76a' : '#ffb054';
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  rr(ctx, 340, 168, 600, 300, 22);
  const g = ctx.createLinearGradient(0, 168, 0, 468);
  if (won) { g.addColorStop(0, 'rgba(66,44,10,.96)'); g.addColorStop(1, 'rgba(34,22,6,.96)'); }
  else { g.addColorStop(0, 'rgba(38,20,58,.96)'); g.addColorStop(1, 'rgba(18,10,34,.96)'); }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = GOLD; ctx.stroke();
  text(ctx, won ? '👑  VICTORY' : '💀  DEFEAT', 640, 238, { size: 58, color: won ? '#ffe9a8' : '#cdbcf5', weight: 800 });
  text(ctx, won
    ? 'The Hollow Regent crumbles. The ash settles — the court is yours.'
    : 'The Regent keeps the ashen court… this time. Shuffle up, Ashbound.',
  640, 292, { size: 18, color: PARCH, weight: 600 });
  const s = state.stats;
  const rows = [
    [`Rounds fought`, String(state.round)],
    [`Damage dealt to the Regent`, String(s.dealt)],
    [`Enemy creatures destroyed`, String(s.kills)],
    [`Cards you played`, String(s.played)],
    [`Your life remaining`, String(Math.max(0, state.player.life))],
  ];
  rows.forEach(([k, v], i) => {
    const y = 338 + i * 26;
    text(ctx, k, 620, y, { size: 16, color: 'rgba(243,229,195,.85)', align: 'right', weight: 500, font: 'Arial, sans-serif' });
    text(ctx, v, 648, y, { size: 17, color: '#ffe9a8', align: 'left', weight: 800, font: 'Arial, sans-serif' });
  });
  ctx.restore();
  button(ctx, BUTTONS.again, { primary: true, hover: fx.hoverBtn === 'again', glow: true, size: 22 });
}
