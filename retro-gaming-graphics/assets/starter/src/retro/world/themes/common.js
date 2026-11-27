// Textures shared between themes (interactables, props, effects).
import { canvas, rnd, addNoise, posterize, finish, ellipse, stroke, rect, vgrad, hgrad } from '../../engine/paint.js';

const cache = new Map();
const memo = (key, fn) => { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };

export const commonTextures = {
  /** Ornate gold-and-black chest (the Reliquary). */
  reliquary: () => memo('reliquary', () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    vgrad(ctx, W, H, [[0, '#2a1e12'], [0.5, '#1a1208'], [1, '#0d0905']]);
    // gold bands
    for (const y of [4, 30, 56]) { rect(ctx, 0, y, W, 5, '#c9a040'); rect(ctx, 0, y + 1, W, 1, '#f0d070'); rect(ctx, 0, y + 4, W, 1, '#6a4a10'); }
    for (const x of [4, 56]) { rect(ctx, x, 0, 5, H, '#c9a040'); rect(ctx, x + 1, 0, 1, H, '#f0d070'); }
    // sigil
    ctx.strokeStyle = '#d7b35a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(32, 18, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(32, 18, 5, 0, Math.PI * 2); ctx.stroke();
    stroke(ctx, [[32, 9], [32, 27]], '#d7b35a', 1); stroke(ctx, [[23, 18], [41, 18]], '#d7b35a', 1);
    // rivets
    for (let i = 8; i < W; i += 12) for (const y of [6, 32, 58]) ellipse(ctx, i, y, 1.2, 1.2, '#f5e3a0');
    addNoise(ctx, W, H, 0.05); posterize(ctx, W, H, 20);
    return finish(c, 'reliquary');
  }),
  /** Dark stone shrine pedestal with a rune ring. */
  shrine: () => memo('shrine', () => {
    const W = 32, H = 64; const [c, ctx] = canvas(W, H);
    vgrad(ctx, W, H, [[0, '#5a5560'], [0.2, '#3c3844'], [1, '#1c1a22']]);
    rect(ctx, 0, 10, W, 3, '#6a6474'); rect(ctx, 0, 50, W, 4, '#6a6474');
    for (let i = 0; i < 8; i++) stroke(ctx, [[2 + i * 4, 20], [2 + i * 4, 44]], 'rgba(0,0,0,0.3)', 1);
    // glyphs
    ctx.fillStyle = '#9fd8ff';
    for (let i = 0; i < 5; i++) ctx.fillRect(4 + i * 5, 30 + (i % 2) * 3, 2, 3);
    addNoise(ctx, W, H, 0.05); posterize(ctx, W, H, 16);
    return finish(c, 'shrine');
  }),
  /** Brass altar with crystal (the Transmuter). */
  transmuter: () => memo('transmuter', () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    vgrad(ctx, W, H, [[0, '#8a6a2a'], [0.5, '#5a4418'], [1, '#2c200a']]);
    for (let y = 8; y < H; y += 16) { rect(ctx, 0, y, W, 2, '#d7b35a'); rect(ctx, 0, y + 2, W, 1, '#2a1a05'); }
    for (let i = 0; i < 12; i++) { const x = rnd() * W, y = rnd() * H; ellipse(ctx, x, y, 1.5, 1.5, '#f5e3a0'); }
    // pipes
    for (const x of [10, 30, 50]) { rect(ctx, x, 0, 6, H, '#a07a30'); rect(ctx, x + 1, 0, 1, H, '#f0d070'); rect(ctx, x + 5, 0, 1, H, '#4a3410'); }
    addNoise(ctx, W, H, 0.06); posterize(ctx, W, H, 16);
    return finish(c, 'transmuter');
  }),
  /** Chalk weapon glyph on stone for wall-buys. `draw(ctx)` paints the weapon. */
  wallbuy: (key, draw) => memo('wallbuy_' + key, () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    vgrad(ctx, W, H, [[0, '#2c2a36'], [1, '#17161f']]);
    ctx.strokeStyle = 'rgba(245,240,220,0.9)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.setLineDash([3, 2]);
    draw(ctx);
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(245,240,220,0.5)'; ctx.lineWidth = 1;
    ctx.strokeRect(3, 3, W - 6, H - 6);
    addNoise(ctx, W, H, 0.06); posterize(ctx, W, H, 16);
    return finish(c, 'wallbuy_' + key);
  }),
  /** Iron gate with a glowing sigil (doors). 64x128 */
  door: () => memo('door', () => {
    const W = 64, H = 128; const [c, ctx] = canvas(W, H);
    vgrad(ctx, W, H, [[0, '#1a1c26'], [1, '#0b0c12']]);
    for (let x = 6; x < W; x += 10) { rect(ctx, x, 0, 4, H, '#3a3d4c'); rect(ctx, x + 1, 0, 1, H, '#6a6f84'); rect(ctx, x + 3, 0, 1, H, '#15171f'); }
    for (const y of [12, 64, 116]) { rect(ctx, 0, y, W, 6, '#2e3140'); rect(ctx, 0, y + 1, W, 1, '#6a6f84'); }
    // sigil circle
    ctx.strokeStyle = '#a070ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(32, 64, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(32, 64, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; stroke(ctx, [[32 + Math.cos(a) * 10, 64 + Math.sin(a) * 10], [32 + Math.cos(a + 2.1) * 10, 64 + Math.sin(a + 2.1) * 10]], '#d0b0ff', 1.2); }
    ellipse(ctx, 32, 64, 3, 3, '#f0e0ff');
    addNoise(ctx, W, H, 0.05); posterize(ctx, W, H, 20);
    return finish(c, 'door');
  }),
  /** Portal ring: brass with runes. */
  portalRing: () => memo('portalRing', () => {
    const W = 64, H = 16; const [c, ctx] = canvas(W, H);
    vgrad(ctx, W, H, [[0, '#8a6a2a'], [0.5, '#c9a040'], [1, '#5a4418']]);
    for (let x = 4; x < W; x += 8) { rect(ctx, x, 4, 3, 8, '#2a1a05'); rect(ctx, x + 1, 5, 1, 6, '#80e0ff'); }
    addNoise(ctx, W, H, 0.05);
    return finish(c, 'portalRing');
  }),
  /** Swirling portal disc (additive sprite). */
  portalDisc: () => memo('portalDisc', () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(120,200,255,0.9)'); g.addColorStop(0.7, 'rgba(120,40,255,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let a = 0; a < Math.PI * 4; a += 0.1) { const r = a * 2.2 + k * 3; ctx.lineTo(32 + Math.cos(a + k * 2) * r, 32 + Math.sin(a + k * 2) * r); } ctx.stroke(); }
    return finish(c, 'portalDisc', { clamp: true, keepSoft: true });
  }),
  /** Rift crack decal (alpha). */
  rift: () => memo('rift', () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(140,60,255,0.9)'); g.addColorStop(0.5, 'rgba(60,10,120,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#e0c0ff'; ctx.lineWidth = 1.6;
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + rnd();
      const pts = [[32, 32]];
      let x = 32, y = 32;
      for (let s = 0; s < 4; s++) { x += Math.cos(a + (rnd() - 0.5)) * 6; y += Math.sin(a + (rnd() - 0.5)) * 6; pts.push([x, y]); }
      stroke(ctx, pts, '#e0c0ff', 1.4 - s01(k));
    }
    function s01(k) { return (k % 3) * 0.3; }
    return finish(c, 'rift', { clamp: true, keepSoft: true });
  }),
  flame: () => memo('flame', () => {
    const W = 16, H = 32; const [c, ctx] = canvas(W, H);
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createRadialGradient(8, 20, 1, 8, 16, 14);
    g.addColorStop(0, 'rgba(255,250,200,1)'); g.addColorStop(0.35, 'rgba(255,170,50,0.9)'); g.addColorStop(0.7, 'rgba(220,60,10,0.4)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    return finish(c, 'flame', { clamp: true, keepSoft: true });
  }),
  metal: (base = '#5a5d6a', accent = '#c9a040') => memo('metal' + base + accent, () => {
    const W = 32, H = 32; const [c, ctx] = canvas(W, H);
    vgrad(ctx, W, H, [[0, base], [0.5, shade(base, 1.25)], [1, shade(base, 0.6)]]);
    rect(ctx, 0, 14, W, 3, accent); rect(ctx, 0, 15, W, 1, shade(accent, 1.4));
    for (let i = 0; i < 6; i++) ellipse(ctx, 4 + i * 5, 6, 1, 1, shade(base, 1.6));
    for (let i = 0; i < 6; i++) ellipse(ctx, 4 + i * 5, 26, 1, 1, shade(base, 0.4));
    addNoise(ctx, W, H, 0.05); posterize(ctx, W, H, 16);
    return finish(c, 'metal');
  }),
  wood: () => memo('wood', () => {
    const W = 32, H = 32; const [c, ctx] = canvas(W, H);
    rect(ctx, 0, 0, W, H, '#5a3a1e');
    for (let i = 0; i < 10; i++) stroke(ctx, [[0, rnd() * H], [W, rnd() * H]], 'rgba(30,15,5,0.35)', 1 + rnd());
    addNoise(ctx, W, H, 0.07); posterize(ctx, W, H, 16);
    return finish(c, 'wood');
  }),
  bone: () => memo('bone', () => {
    const W = 16, H = 16; const [c, ctx] = canvas(W, H);
    vgrad(ctx, W, H, [[0, '#e8dcc0'], [1, '#a89878']]);
    ellipse(ctx, 5, 7, 2, 2.5, '#2a2218'); ellipse(ctx, 11, 7, 2, 2.5, '#2a2218');
    rect(ctx, 6, 12, 4, 2, '#6a5a40');
    addNoise(ctx, W, H, 0.06);
    return finish(c, 'bone');
  }),
  lore: () => memo('lore', () => {
    const W = 32, H = 32; const [c, ctx] = canvas(W, H);
    rect(ctx, 0, 0, W, H, '#d8c8a0');
    for (let y = 6; y < H - 4; y += 4) stroke(ctx, [[5, y], [5 + 10 + rnd() * 14, y]], '#3a2a10', 1);
    ellipse(ctx, 24, 24, 4, 4, '#8a1020');
    addNoise(ctx, W, H, 0.05);
    return finish(c, 'lore');
  }),
  powerup: (color) => memo('powerup' + color, () => {
    const W = 32, H = 32; const [c, ctx] = canvas(W, H);
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createRadialGradient(16, 16, 2, 16, 16, 16);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    return finish(c, 'powerup', { clamp: true, keepSoft: true });
  }),
};

export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * k));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * k));
  const b = Math.min(255, Math.round((n & 255) * k));
  return `rgb(${r},${g},${b})`;
}

// weapon glyph painters for wall-buys (64x64 canvases)
export const weaponGlyphs = {
  pistol_ammo: (ctx) => { stroke(ctx, [[14, 30], [44, 30], [44, 38], [30, 38], [28, 50], [20, 50], [22, 38], [14, 38], [14, 30]], ctx.strokeStyle, 2.2); },
  repeater: (ctx) => { stroke(ctx, [[8, 28], [50, 28], [54, 32], [50, 36], [34, 36], [34, 46], [28, 46], [28, 36], [20, 36], [18, 44], [12, 44], [12, 36], [8, 36], [8, 28]], ctx.strokeStyle, 2.2); },
  blunderbuss: (ctx) => { stroke(ctx, [[6, 30], [34, 30], [40, 24], [56, 22], [56, 36], [40, 34], [34, 36], [26, 36], [22, 48], [14, 48], [16, 36], [6, 36], [6, 30]], ctx.strokeStyle, 2.2); },
  sigil: (ctx) => { stroke(ctx, [[4, 30], [40, 30], [58, 28], [58, 34], [40, 36], [30, 36], [28, 44], [20, 44], [20, 36], [12, 36], [10, 42], [4, 42], [4, 30]], ctx.strokeStyle, 2.2); ctx.beginPath(); ctx.arc(34, 24, 4, 0, Math.PI * 2); ctx.stroke(); },
  scythe: (ctx) => { stroke(ctx, [[20, 56], [44, 8]], ctx.strokeStyle, 2.5); ctx.beginPath(); ctx.arc(30, 14, 16, Math.PI * 1.1, Math.PI * 1.95); ctx.stroke(); },
};
