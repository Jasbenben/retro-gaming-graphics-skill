// Map 1 — The Sunken Chantry: a drowned gothic crypt where the first machine
// parts show through the stone. Cold blue ambient, warm candle light, violet runes.
import { canvas, rnd, addNoise, posterize, finish, ellipse, stroke, rect, vgrad } from '../../engine/paint.js';

function floor() {
  const W = 64, H = 64; const [c, ctx] = canvas(W, H);
  rect(ctx, 0, 0, W, H, '#1c1d28');
  const cells = [[0, 0, 32, 32], [32, 0, 32, 32], [0, 32, 32, 32], [32, 32, 32, 32]];
  cells.forEach(([x, y, w, h], i) => {
    const k = 0.8 + rnd() * 0.35;
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, `rgb(${Math.round(70 * k)},${Math.round(74 * k)},${Math.round(96 * k)})`);
    g.addColorStop(1, `rgb(${Math.round(44 * k)},${Math.round(46 * k)},${Math.round(64 * k)})`);
    ctx.fillStyle = g;
    ctx.fillRect(x + 1, y + 1, w - 3, h - 3);
    rect(ctx, x + 1, y + 1, w - 3, 1, 'rgba(255,255,255,0.14)');
    rect(ctx, x + 1, y + h - 3, w - 3, 1, 'rgba(0,0,0,0.4)');
    // cracks
    if (i % 2) stroke(ctx, [[x + 4 + rnd() * 10, y + 4], [x + 10 + rnd() * 10, y + 14 + rnd() * 10], [x + 20, y + 28]], 'rgba(0,0,0,0.35)', 1);
  });
  // wet puddle highlight + a faint rune
  ellipse(ctx, 40, 44, 9, 5, 'rgba(120,150,210,0.18)');
  ctx.strokeStyle = 'rgba(140,100,220,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(16, 16, 7, 0, Math.PI * 2); ctx.stroke();
  stroke(ctx, [[12, 12], [20, 20]], 'rgba(140,100,220,0.35)', 1);
  addNoise(ctx, W, H, 0.07); posterize(ctx, W, H, 16);
  return finish(c, 'chantry_floor');
}

function wall() {
  const W = 64, H = 64; const [c, ctx] = canvas(W, H);
  rect(ctx, 0, 0, W, H, '#14151e');
  const rows = 3;
  for (let r = 0; r < rows; r++) {
    const bh = Math.floor(H / rows);
    const off = r % 2 ? 16 : 0;
    for (let x = -16; x < W; x += 32) {
      const k = 0.78 + rnd() * 0.35;
      const g = ctx.createLinearGradient(0, r * bh, 0, r * bh + bh);
      g.addColorStop(0, `rgb(${Math.round(78 * k)},${Math.round(80 * k)},${Math.round(104 * k)})`);
      g.addColorStop(1, `rgb(${Math.round(48 * k)},${Math.round(50 * k)},${Math.round(70 * k)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x + off + 1, r * bh + 1, 30, bh - 3);
      rect(ctx, x + off + 1, r * bh + 1, 30, 1, 'rgba(255,255,255,0.16)');
      rect(ctx, x + off + 1, r * bh + 1, 1, bh - 3, 'rgba(255,255,255,0.1)');
    }
  }
  // moss / verdigris streaks
  for (let i = 0; i < 5; i++) stroke(ctx, [[rnd() * W, 0], [rnd() * W, H]], 'rgba(40,110,90,0.18)', 2 + rnd() * 3);
  // brass pipe peeking through at the bottom row
  rect(ctx, 0, 54, W, 4, 'rgba(160,120,40,0.35)');
  addNoise(ctx, W, H, 0.07); posterize(ctx, W, H, 16);
  return finish(c, 'chantry_wall');
}

function ceiling() {
  const W = 64, H = 64; const [c, ctx] = canvas(W, H);
  rect(ctx, 0, 0, W, H, '#101119');
  vgrad(ctx, W, H, [[0, '#2a2b3a'], [0.5, '#1d1e2a'], [1, '#2a2b3a']]);
  // vault ribs
  stroke(ctx, [[0, 0], [W, H]], '#3e4055', 4); stroke(ctx, [[W, 0], [0, H]], '#3e4055', 4);
  stroke(ctx, [[0, 0], [W, H]], '#565872', 1); stroke(ctx, [[W, 0], [0, H]], '#565872', 1);
  ellipse(ctx, 32, 32, 5, 5, '#5a5c78'); ellipse(ctx, 32, 32, 2, 2, '#a070ff');
  addNoise(ctx, W, H, 0.06); posterize(ctx, W, H, 14);
  return finish(c, 'chantry_ceiling');
}

function pillar() {
  const W = 32, H = 64; const [c, ctx] = canvas(W, H);
  vgrad(ctx, W, H, [[0, '#6a6c88'], [0.1, '#4c4e68'], [0.9, '#3a3c52'], [1, '#2a2c3c']]);
  for (let x = 0; x < W; x += 8) { rect(ctx, x, 6, 1, H - 12, 'rgba(255,255,255,0.12)'); rect(ctx, x + 4, 6, 1, H - 12, 'rgba(0,0,0,0.35)'); }
  rect(ctx, 0, 0, W, 6, '#7a7c98'); rect(ctx, 0, H - 6, W, 6, '#30324a');
  // carved rune
  ctx.strokeStyle = 'rgba(160,112,255,0.6)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(16, 30, 4, 0, Math.PI * 2); ctx.stroke();
  addNoise(ctx, W, H, 0.06); posterize(ctx, W, H, 16);
  return finish(c, 'chantry_pillar');
}

function coffin() {
  const W = 64, H = 32; const [c, ctx] = canvas(W, H);
  vgrad(ctx, W, H, [[0, '#3a2a1a'], [1, '#1e140a']]);
  for (let i = 0; i < 8; i++) stroke(ctx, [[0, rnd() * H], [W, rnd() * H]], 'rgba(0,0,0,0.3)', 1);
  for (const x of [8, 56]) { rect(ctx, x, 0, 4, H, '#4a4a58'); rect(ctx, x + 1, 0, 1, H, '#8a8a98'); }
  stroke(ctx, [[32, 6], [32, 26]], '#8a8a98', 2); stroke(ctx, [[24, 12], [40, 12]], '#8a8a98', 2);
  addNoise(ctx, W, H, 0.06); posterize(ctx, W, H, 16);
  return finish(c, 'chantry_coffin');
}

function cable() {
  const W = 16, H = 16; const [c, ctx] = canvas(W, H);
  vgrad(ctx, W, H, [[0, '#2a2a30'], [0.5, '#44444c'], [1, '#1a1a20']]);
  for (let x = 0; x < W; x += 4) rect(ctx, x, 0, 1, H, 'rgba(0,0,0,0.5)');
  rect(ctx, 0, 7, W, 2, 'rgba(120,80,255,0.5)');
  return finish(c, 'cable');
}

function pipe() {
  const W = 16, H = 16; const [c, ctx] = canvas(W, H);
  vgrad(ctx, W, H, [[0, '#4a3410'], [0.4, '#c9a040'], [0.6, '#a07a30'], [1, '#2a1a05']]);
  rect(ctx, 6, 0, 4, H, 'rgba(0,0,0,0.25)');
  addNoise(ctx, W, H, 0.05);
  return finish(c, 'pipe');
}

function torch() {
  const W = 16, H = 32; const [c, ctx] = canvas(W, H);
  vgrad(ctx, W, H, [[0, '#2a1a08'], [0.7, '#4a3014'], [1, '#2a1a08']]);
  rect(ctx, 0, 0, W, 6, '#3a3a44'); rect(ctx, 0, 1, W, 1, '#7a7a88');
  return finish(c, 'torch');
}

function engine() {
  // the buried engine: dark iron plates with violet rune circuitry
  const W = 64, H = 64; const [c, ctx] = canvas(W, H);
  vgrad(ctx, W, H, [[0, '#262a36'], [1, '#0e1018']]);
  for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) { rect(ctx, x + 1, y + 1, 14, 14, `rgba(255,255,255,${0.03 + rnd() * 0.05})`); ellipse(ctx, x + 3, y + 3, 1, 1, '#8a8ea8'); }
  ctx.strokeStyle = '#9a60ff'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) { const pts = [[rnd() * W, rnd() * H]]; for (let k = 0; k < 3; k++) { const p = pts[pts.length - 1]; pts.push(rnd() > 0.5 ? [p[0] + (rnd() - 0.5) * 30, p[1]] : [p[0], p[1] + (rnd() - 0.5) * 30]); } stroke(ctx, pts, '#9a60ff', 1.5); ellipse(ctx, pts[0][0], pts[0][1], 2, 2, '#e0c8ff'); }
  addNoise(ctx, W, H, 0.05); posterize(ctx, W, H, 20);
  return finish(c, 'engine');
}

export const chantryTheme = {
  id: 'chantry',
  name: 'The Sunken Chantry',
  subtitle: 'Beneath the drowned cathedral',
  fog: { color: 0x090a14, near: 9, far: 30 },
  ambient: 0x8a90b8,
  sun: { dir0: [0.3, 1, 0.2], color0: 0xa0a8d8, dir1: [-0.5, 0.3, -0.6], color1: 0x4a4068 },
  indoor: true,
  torchColor: 0xffa040,
  runeColor: 0x9a60ff,
  drone: 49,
  wallH: 3.6,
  textures: null,
  load() {
    if (!this.textures) this.textures = { floor: floor(), wall: wall(), ceiling: ceiling(), pillar: pillar(), coffin: coffin(), cable: cable(), pipe: pipe(), torch: torch(), engine: engine() };
    return this.textures;
  },
};
