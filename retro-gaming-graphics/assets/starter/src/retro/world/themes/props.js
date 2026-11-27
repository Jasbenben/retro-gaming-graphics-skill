// Prop textures shared by every map: the fusion layer (stained glass with
// machine saints, banners, books, idols, gears, crystals, water, rune decals).
import { canvas, rnd, addNoise, posterize, finish, ellipse, stroke, rect, vgrad, hgrad } from '../../engine/paint.js';

const cache = new Map();
const memo = (key, fn) => { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };

export const propTextures = {
  /** Stained glass: a machine saint in a pointed arch. 64x96, bright (emissive). */
  glass: (hue = 'blue') => memo('glass' + hue, () => {
    const W = 64, H = 96; const [c, ctx] = canvas(W, H);
    rect(ctx, 0, 0, W, H, '#14121a');
    const pal = hue === 'blue' ? ['#2a5fd0', '#5ad0ff', '#c9a040', '#8a2a5a', '#e8e0c0'] : hue === 'violet' ? ['#6a2ad0', '#ff7ad9', '#c9a040', '#2a8aa0', '#e8e0c0'] : ['#d06a2a', '#ffd060', '#5ad0ff', '#8a2a2a', '#e8e0c0'];
    // leaded panes
    for (let y = 8; y < H - 4; y += 12) for (let x = 6; x < W - 4; x += 10) {
      const col = pal[Math.floor(rnd() * 3)];
      ctx.fillStyle = col; ctx.globalAlpha = 0.85; ctx.fillRect(x, y, 9, 11); ctx.globalAlpha = 1;
    }
    // arch mask
    ctx.globalCompositeOperation = 'destination-in';
    ctx.beginPath(); ctx.moveTo(4, H); ctx.lineTo(4, 30); ctx.quadraticCurveTo(4, 4, 32, 4); ctx.quadraticCurveTo(60, 4, 60, 30); ctx.lineTo(60, H); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    // the saint: halo, hooded figure, a gear in the halo
    ellipse(ctx, 32, 30, 13, 13, pal[2]); ellipse(ctx, 32, 30, 9, 9, pal[3]);
    ctx.strokeStyle = pal[4]; ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; stroke(ctx, [[32 + Math.cos(a) * 9, 30 + Math.sin(a) * 9], [32 + Math.cos(a) * 12, 30 + Math.sin(a) * 12]], pal[4], 1.5); }
    ctx.fillStyle = '#1a1420';
    ctx.beginPath(); ctx.moveTo(32, 20); ctx.lineTo(44, 44); ctx.lineTo(48, 92); ctx.lineTo(16, 92); ctx.lineTo(20, 44); ctx.closePath(); ctx.fill();
    ellipse(ctx, 32, 34, 5, 6, pal[4]); // face
    stroke(ctx, [[32, 50], [32, 86]], pal[2], 1.5); // staff/cable
    for (let y = 54; y < 86; y += 8) ellipse(ctx, 32, y, 1.5, 1.5, pal[1]);
    // lead lines
    ctx.strokeStyle = '#0a0a10'; ctx.lineWidth = 1.2;
    for (let y = 8; y < H; y += 12) stroke(ctx, [[0, y], [W, y]], '#0a0a10', 1.2);
    for (let x = 6; x < W; x += 10) stroke(ctx, [[x, 0], [x, H]], '#0a0a10', 1);
    // frame
    ctx.strokeStyle = '#3a3a44'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(4, H); ctx.lineTo(4, 30); ctx.quadraticCurveTo(4, 4, 32, 4); ctx.quadraticCurveTo(60, 4, 60, 30); ctx.lineTo(60, H); ctx.stroke();
    posterize(ctx, W, H, 20);
    return finish(c, 'glass' + hue, { clamp: true });
  }),
  /** Hanging banner with the sun-and-gear. 32x64 */
  banner: (base = '#1d2a5a', sigil = '#e6c468') => memo('banner' + base, () => {
    const W = 32, H = 64; const [c, ctx] = canvas(W, H);
    ctx.clearRect(0, 0, W, H);
    vgrad(ctx, W, H, [[0, base], [0.7, base], [1, '#0a0a12']]);
    // pointed bottom
    ctx.globalCompositeOperation = 'destination-in';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 52); ctx.lineTo(16, 64); ctx.lineTo(0, 52); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    rect(ctx, 0, 0, W, 4, sigil); rect(ctx, 1, 4, 1, 48, 'rgba(0,0,0,0.4)'); rect(ctx, W - 2, 4, 1, 48, 'rgba(0,0,0,0.4)');
    ctx.strokeStyle = sigil; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(16, 26, 8, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; stroke(ctx, [[16 + Math.cos(a) * 9, 26 + Math.sin(a) * 9], [16 + Math.cos(a) * 12, 26 + Math.sin(a) * 12]], sigil, 1.5); }
    ellipse(ctx, 16, 26, 3, 3, sigil);
    for (let i = 0; i < 6; i++) stroke(ctx, [[4 + rnd() * 24, 36], [4 + rnd() * 24, 60]], 'rgba(0,0,0,0.3)', 2);
    addNoise(ctx, W, H, 0.05);
    return finish(c, 'banner', { clamp: true });
  }),
  /** Bookshelf front: rows of spines. 64x64 */
  books: () => memo('books', () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    rect(ctx, 0, 0, W, H, '#2a1c10');
    const cols = ['#5a2a2a', '#2a3a5a', '#4a3a1a', '#1e3a2a', '#5a4a2a', '#3a2a4a', '#6a5a3a'];
    for (let shelf = 0; shelf < 4; shelf++) {
      const y = shelf * 16;
      for (let x = 2; x < W - 2; ) {
        const w = 3 + Math.floor(rnd() * 4);
        const h = 10 + Math.floor(rnd() * 4);
        rect(ctx, x, y + 14 - h, w, h, cols[Math.floor(rnd() * cols.length)]);
        rect(ctx, x, y + 14 - h, 1, h, 'rgba(255,255,255,0.15)');
        if (rnd() > 0.6) rect(ctx, x + 1, y + 14 - h + 3, w - 2, 1, '#c9a040');
        x += w + 1;
      }
      rect(ctx, 0, y + 14, W, 2, '#4a3418');
    }
    addNoise(ctx, W, H, 0.05); posterize(ctx, W, H, 20);
    return finish(c, 'books');
  }),
  /** Machine idol: iron reliquary with a lens face and cable throat. 32x64 */
  idol: () => memo('idol', () => {
    const W = 32, H = 64; const [c, ctx] = canvas(W, H);
    vgrad(ctx, W, H, [[0, '#2a2c38'], [0.5, '#1a1c26'], [1, '#0c0d12']]);
    for (let y = 6; y < H; y += 14) { rect(ctx, 0, y, W, 2, '#4a4c5a'); rect(ctx, 0, y + 2, W, 2, 'rgba(0,0,0,0.5)'); }
    ellipse(ctx, 16, 16, 7, 7, '#0a0a12'); ellipse(ctx, 16, 16, 4, 4, '#5ad0ff'); ellipse(ctx, 15, 15, 1.5, 1.5, '#ffffff');
    for (let i = 0; i < 5; i++) stroke(ctx, [[8 + i * 4, 30], [8 + i * 4 + (rnd() - 0.5) * 4, 62]], i % 2 ? '#3a2234' : '#2a1a28', 2.5);
    rect(ctx, 4, 44, 24, 3, '#c9a040');
    addNoise(ctx, W, H, 0.05); posterize(ctx, W, H, 16);
    return finish(c, 'idol');
  }),
  /** Big iron gear face. 64x64 */
  gear: () => memo('gear', () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#2a2c38';
    ctx.beginPath();
    for (let i = 0; i < 12; i++) { const a0 = (i / 12) * Math.PI * 2, a1 = a0 + 0.26, a2 = a0 + 0.52; const R = 30, r = 25; ctx.lineTo(32 + Math.cos(a0) * r, 32 + Math.sin(a0) * r); ctx.lineTo(32 + Math.cos(a0 + 0.08) * R, 32 + Math.sin(a0 + 0.08) * R); ctx.lineTo(32 + Math.cos(a1 - 0.08) * R, 32 + Math.sin(a1 - 0.08) * R); ctx.lineTo(32 + Math.cos(a1) * r, 32 + Math.sin(a1) * r); ctx.lineTo(32 + Math.cos(a2) * r, 32 + Math.sin(a2) * r); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a5c6c'; ctx.lineWidth = 1.5; ctx.stroke();
    ellipse(ctx, 32, 32, 14, 14, '#14161e'); ellipse(ctx, 32, 32, 5, 5, '#c9a040');
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; stroke(ctx, [[32 + Math.cos(a) * 6, 32 + Math.sin(a) * 6], [32 + Math.cos(a) * 14, 32 + Math.sin(a) * 14]], '#4a4c5a', 3); }
    addNoise(ctx, W, H, 0.04);
    return finish(c, 'gear', { clamp: true });
  }),
  crystal: (col = '#ff7ad9') => memo('crystal' + col, () => {
    const W = 16, H = 16; const [c, ctx] = canvas(W, H);
    vgrad(ctx, W, H, [[0, '#ffffff'], [0.4, col], [1, '#2a0a3a']]);
    stroke(ctx, [[3, 0], [8, 16]], 'rgba(255,255,255,0.5)', 1);
    return finish(c, 'crystal');
  }),
  /** Water surface: ripples, tiling. 64x64 */
  water: () => memo('water', () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    rect(ctx, 0, 0, W, H, '#0c1a2a');
    for (let i = 0; i < 9; i++) { const x = rnd() * W, y = rnd() * H, r = 6 + rnd() * 14; ctx.strokeStyle = 'rgba(120,180,230,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.4, 0, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x - W, y, r, r * 0.4, 0, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, y - H, r, r * 0.4, 0, 0, Math.PI * 2); ctx.stroke(); }
    for (let i = 0; i < 20; i++) ellipse(ctx, rnd() * W, rnd() * H, 1 + rnd() * 2, 0.6, 'rgba(160,210,255,0.5)');
    addNoise(ctx, W, H, 0.03);
    return finish(c, 'water');
  }),
  /** Floor rune circle decal (alpha). 64x64 */
  runeCircle: (col = '#9a60ff') => memo('rune' + col, () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = col; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(32, 32, 29, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(32, 32, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; stroke(ctx, [[32 + Math.cos(a) * 22, 32 + Math.sin(a) * 22], [32 + Math.cos(a + 2.094) * 22, 32 + Math.sin(a + 2.094) * 22]], col, 1.1); }
    // circuit traces between the rings
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; stroke(ctx, [[32 + Math.cos(a) * 23, 32 + Math.sin(a) * 23], [32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28]], col, i % 2 ? 1 : 2); ellipse(ctx, 32 + Math.cos(a) * 25.5, 32 + Math.sin(a) * 25.5, 1, 1, '#ffffff'); }
    ellipse(ctx, 32, 32, 3, 3, '#ffffff');
    return finish(c, 'runeCircle', { clamp: true, keepSoft: true });
  }),
  /** Holographic sigil (additive sprite). 64x64 */
  holoSigil: (col = '#5ad0ff') => memo('holo' + col, () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = col; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(32, 32, 28, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(32, 6); ctx.lineTo(55, 45); ctx.lineTo(9, 45); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(32, 58); ctx.lineTo(9, 19); ctx.lineTo(55, 19); ctx.closePath(); ctx.stroke();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; ellipse(ctx, 32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28, 1.5, 1.5, '#ffffff'); }
    for (let y = 0; y < H; y += 3) rect(ctx, 0, y, W, 1, 'rgba(0,0,0,0.25)'); // scanlines
    return finish(c, 'holo', { clamp: true, keepSoft: true });
  }),
  /** Brazier bowl iron. 32x32 */
  brazier: () => memo('brazier', () => {
    const W = 32, H = 32; const [c, ctx] = canvas(W, H);
    vgrad(ctx, W, H, [[0, '#3a3a44'], [0.5, '#1c1c24'], [1, '#0c0c12']]);
    for (let i = 0; i < 6; i++) ellipse(ctx, 4 + i * 5, 8, 1, 1, '#6a6a78');
    rect(ctx, 0, 14, W, 2, '#c9a040');
    addNoise(ctx, W, H, 0.05);
    return finish(c, 'brazier');
  }),
  /** Lectern / wood with brass. 32x32 */
  lectern: () => memo('lectern', () => {
    const W = 32, H = 32; const [c, ctx] = canvas(W, H);
    vgrad(ctx, W, H, [[0, '#4a3018'], [1, '#2a1a0c']]);
    for (let i = 0; i < 6; i++) stroke(ctx, [[0, rnd() * H], [W, rnd() * H]], 'rgba(0,0,0,0.3)', 1);
    rect(ctx, 0, 4, W, 2, '#c9a040'); rect(ctx, 0, 26, W, 2, '#c9a040');
    addNoise(ctx, W, H, 0.05);
    return finish(c, 'lectern');
  }),
  /** Bone wall: stacked skulls and femurs. 64x64 */
  boneWall: () => memo('boneWall', () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    rect(ctx, 0, 0, W, H, '#1a1612');
    for (let y = 0; y < H; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < W; x += 16) {
      const k = 0.8 + rnd() * 0.3;
      ellipse(ctx, x + 8, y + 8, 7, 6, `rgb(${Math.round(210 * k)},${Math.round(196 * k)},${Math.round(160 * k)})`);
      ellipse(ctx, x + 5.5, y + 7, 1.8, 2.2, '#1a1612'); ellipse(ctx, x + 10.5, y + 7, 1.8, 2.2, '#1a1612');
      rect(ctx, x + 6, y + 11, 4, 1.5, '#5a5040');
      ellipse(ctx, x + 8, y + 15.5, 6, 1.6, '#c0b090');
    }
    addNoise(ctx, W, H, 0.07); posterize(ctx, W, H, 16);
    return finish(c, 'boneWall');
  }),
  /** Iron grating floor with cables for machine rooms in the Chantry. 64x64 */
  ironFloor: () => memo('ironFloor', () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    rect(ctx, 0, 0, W, H, '#101218');
    for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) { rect(ctx, x + 1, y + 1, 6, 6, '#24262e'); rect(ctx, x + 1, y + 1, 6, 1, 'rgba(255,255,255,0.1)'); }
    stroke(ctx, [[0, 20], [W, 24]], '#3a2234', 3); stroke(ctx, [[0, 44], [W, 40]], '#2a1a28', 3);
    ctx.strokeStyle = '#38d8ff'; ctx.lineWidth = 1.2;
    stroke(ctx, [[8, 4], [8, 30], [30, 30], [30, 60]], 'rgba(56,216,255,0.7)', 1.2);
    ellipse(ctx, 8, 4, 1.6, 1.6, '#c0f4ff');
    addNoise(ctx, W, H, 0.05); posterize(ctx, W, H, 16);
    return finish(c, 'ironFloor');
  }),
  /** Iron wall panel with gothic rib cast in. 64x64 */
  ironWall: () => memo('ironWall', () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    vgrad(ctx, W, H, [[0, '#1c1e28'], [1, '#0c0d12']]);
    for (let y = 0; y < H; y += 32) for (let x = (y / 32) % 2 ? -16 : 0; x < W; x += 32) { rect(ctx, x + 1, y + 1, 30, 30, `rgba(255,255,255,${0.02 + rnd() * 0.05})`); for (const [rx, ry] of [[4, 4], [28, 4], [4, 28], [28, 28]]) ellipse(ctx, x + rx, y + ry, 1.2, 1.2, '#6a7088'); }
    // a gothic arch cast into the iron
    ctx.strokeStyle = '#3a3c4c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(12, H); ctx.lineTo(12, 28); ctx.quadraticCurveTo(12, 10, 32, 10); ctx.quadraticCurveTo(52, 10, 52, 28); ctx.lineTo(52, H); ctx.stroke();
    ellipse(ctx, 32, 40, 2.5, 2.5, '#ff3050');
    stroke(ctx, [[0, 56], [W, 58]], '#3a2234', 3);
    addNoise(ctx, W, H, 0.05); posterize(ctx, W, H, 16);
    return finish(c, 'ironWall');
  }),
  /** Chrome panel for the Observatory. 64x64 */
  chromeWall: () => memo('chromeWall', () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    const g = ctx.createLinearGradient(0, 0, W, H);
    ['#5ad0ff', '#d8d0e8', '#ff7ad9', '#8a6bff', '#5aff9a', '#d8d0e8'].forEach((col, i) => g.addColorStop(i / 5, col));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 16) { rect(ctx, 0, y, W, 1, 'rgba(255,255,255,0.6)'); rect(ctx, 0, y + 15, W, 1, 'rgba(40,20,60,0.5)'); }
    for (let i = 0; i < 8; i++) ellipse(ctx, 4 + i * 8, 8, 1.2, 1.2, '#f5e3a0');
    addNoise(ctx, W, H, 0.03); posterize(ctx, W, H, 24);
    return finish(c, 'chromeWall');
  }),
  /** Gold star-chart floor for the Observatory. 64x64 */
  starFloor: () => memo('starFloor', () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    vgrad(ctx, W, H, [[0, '#1a1440'], [1, '#0a0828']]);
    ctx.strokeStyle = '#d7b35a'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(32, 32, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(32, 32, 16, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; stroke(ctx, [[32 + Math.cos(a) * 16, 32 + Math.sin(a) * 16], [32 + Math.cos(a) * 26, 32 + Math.sin(a) * 26]], '#d7b35a', 0.8); }
    for (let i = 0; i < 24; i++) ellipse(ctx, rnd() * W, rnd() * H, 0.8, 0.8, '#ffffff');
    ellipse(ctx, 32, 32, 3, 3, '#ff7ad9');
    addNoise(ctx, W, H, 0.03); posterize(ctx, W, H, 20);
    return finish(c, 'starFloor');
  }),
  /** Crimson rune floor for the Engine's core rooms. 64x64 */
  crimsonFloor: () => memo('crimsonFloor', () => {
    const W = 64, H = 64; const [c, ctx] = canvas(W, H);
    rect(ctx, 0, 0, W, H, '#0e0a10');
    for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) { rect(ctx, x + 1, y + 1, 6, 6, '#1e1620'); }
    ctx.strokeStyle = '#ff3050'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(32, 32, 24, 0, Math.PI * 2); ctx.stroke();
    stroke(ctx, [[8, 32], [56, 32]], 'rgba(255,48,80,0.7)', 1); stroke(ctx, [[32, 8], [32, 56]], 'rgba(255,48,80,0.7)', 1);
    for (let i = 0; i < 6; i++) ellipse(ctx, 32 + Math.cos(i) * 24, 32 + Math.sin(i) * 24, 1.5, 1.5, '#ffc0c8');
    addNoise(ctx, W, H, 0.05); posterize(ctx, W, H, 16);
    return finish(c, 'crimsonFloor');
  }),
};
