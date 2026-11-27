// Painted character textures with palette parameters, so the same painters
// make the Pilgrims (players) and the Hollowed (enemies).
import { canvas, rnd, addNoise, posterize, finish, ellipse, stroke, rect, vgrad, hgrad } from '../engine/paint.js';

// ---------------------------------------------------------------------------
// FACE: flat front-view portrait projected on the front of the lofted skull.
//   u = 0.5 + x / (2 * HEAD.W), v = y / HEAD.H
// ---------------------------------------------------------------------------
export function faceTexture(HEAD, p = {}) {
  const skin = p.skin ?? '#efc098', skinDark = p.skinDark ?? '#c68e66', eye = p.eye ?? '#2d62c8';
  const hair = p.hair ?? '#6b3f1a', brow = p.brow ?? '#4e2c12';
  const hollow = !!p.hollow; // undead: sunken black eyes, grey skin, mouth stitched
  const W = 128, H = 128;
  const [c, ctx] = canvas(W, H);
  const X = (x) => W * (0.5 + x / (2 * HEAD.W));
  const Y = (y) => H * (1 - y / HEAD.H);
  const SX = W / (2 * HEAD.W), SY = H / HEAD.H;

  vgrad(ctx, W, H, [[0, lighten(skin, 1.03)], [0.5, skin], [0.8, mix(skin, skinDark, 0.5)], [1, skinDark]]);
  const gs = ctx.createLinearGradient(0, 0, W, 0);
  gs.addColorStop(0, 'rgba(60,30,30,0.5)'); gs.addColorStop(0.22, 'rgba(60,30,30,0)'); gs.addColorStop(0.78, 'rgba(60,30,30,0)'); gs.addColorStop(1, 'rgba(60,30,30,0.5)');
  ctx.fillStyle = gs; ctx.fillRect(0, 0, W, H);

  // hairline / scalp
  const hl = Y(HEAD.hairlineY);
  if (!p.bald) {
    ctx.fillStyle = hair;
    ctx.fillRect(0, 0, W, hl);
    ctx.beginPath(); ctx.moveTo(0, hl);
    for (let x = 0; x <= W; x += 8) ctx.lineTo(x + 4, hl + ((x / 8) % 2 ? 7 : 2));
    ctx.lineTo(W, hl); ctx.closePath(); ctx.fill();
    const sbW = X(-HEAD.W + 0.03);
    ctx.fillRect(0, hl, sbW, Y(HEAD.earY - 0.01) - hl);
    ctx.fillRect(W - sbW, hl, sbW, Y(HEAD.earY - 0.01) - hl);
  } else {
    // bald: veins / grime
    for (let i = 0; i < 6; i++) stroke(ctx, [[rnd() * W, 0], [rnd() * W, hl + 20]], 'rgba(60,70,60,0.25)', 1);
  }

  if (!hollow) {
    for (const s of [-1, 1]) {
      ellipse(ctx, X(s * 0.085), Y(HEAD.eyeY - 0.045), 0.03 * SX, 0.016 * SY, 'rgba(225,120,105,0.25)');
      ellipse(ctx, X(s * 0.07), Y(HEAD.eyeY - 0.02), 0.025 * SX, 0.01 * SY, 'rgba(255,230,210,0.25)');
    }
  } else {
    // sunken cheeks, bruising
    for (const s of [-1, 1]) ellipse(ctx, X(s * 0.08), Y(HEAD.eyeY - 0.05), 0.035 * SX, 0.02 * SY, 'rgba(30,40,50,0.45)');
    for (let i = 0; i < 5; i++) stroke(ctx, [[rnd() * W, Y(0.05) + rnd() * 20], [rnd() * W, Y(0.0)]], 'rgba(40,20,30,0.35)', 1.5);
  }

  // brows
  for (const s of [-1, 1]) {
    const y0 = Y(HEAD.browY);
    if (hollow) stroke(ctx, [[X(s * 0.085), y0 - 2], [X(s * 0.05), y0 + 2], [X(s * 0.02), y0 + 1]], '#1a1a22', 3.2);
    else stroke(ctx, [[X(s * 0.085), y0 + 3], [X(s * 0.05), y0 - 2], [X(s * 0.02), y0 + 1]], brow, 3.2);
  }

  // eyes
  for (const s of [-1, 1]) {
    const ex = X(s * HEAD.eyeX), ey = Y(HEAD.eyeY);
    const rx = HEAD.eyeW * SX, ry = HEAD.eyeH * SY;
    if (p.mask) {
      // porcelain mask: a single glowing slit per eye, no features
      ellipse(ctx, ex, ey, rx + 2, 2.2, '#05050a');
      ellipse(ctx, ex, ey, rx, 1.2, p.eyeGlow ?? '#5fe3ff');
      continue;
    }
    if (hollow) {
      ellipse(ctx, ex, ey + 1, rx + 4, ry + 4, 'rgba(10,10,18,0.9)');
      ellipse(ctx, ex, ey, rx * 0.8, ry * 0.9, '#05050a');
      ellipse(ctx, ex, ey, 2, 2, p.eyeGlow ?? '#9a60ff');
    } else {
      ellipse(ctx, ex, ey + 1, rx + 3, ry + 3, 'rgba(120,70,50,0.22)');
      ellipse(ctx, ex, ey, rx, ry, '#f6f6f4');
      ellipse(ctx, ex + s * 0.5, ey + 0.5, ry * 0.95, ry * 1.0, eye);
      ellipse(ctx, ex + s * 0.5, ey + 1, ry * 0.5, ry * 0.55, '#0c1a36');
      ellipse(ctx, ex - 2 + s * 0.5, ey - 2, 1.8, 1.4, '#ffffff');
      stroke(ctx, [[ex - rx, ey - 1], [ex - rx * 0.5, ey - ry], [ex + rx * 0.5, ey - ry], [ex + rx, ey - 1]], '#3a2211', 2.2);
      stroke(ctx, [[ex - rx * 0.8, ey + ry * 0.8], [ex, ey + ry + 0.5], [ex + rx * 0.8, ey + ry * 0.8]], 'rgba(90,50,35,0.6)', 1.2);
    }
  }

  // nose
  const nb = Y(HEAD.noseBridgeY), nt = Y(HEAD.noseTipY), nn = Y(HEAD.nostrilY);
  stroke(ctx, [[X(0), nb], [X(0), nt - 2]], 'rgba(255,235,215,0.3)', 3);
  stroke(ctx, [[X(-0.012), nb + 4], [X(-0.02), nt]], 'rgba(60,30,30,0.35)', 2);
  stroke(ctx, [[X(0.012), nb + 4], [X(0.02), nt]], 'rgba(60,30,30,0.35)', 2);
  for (const s of [-1, 1]) ellipse(ctx, X(s * HEAD.nostrilX * 0.8), nn, 2.4, 1.6, 'rgba(40,20,20,0.75)');
  ellipse(ctx, X(0), nn + 4, 0.03 * SX, 2.2, 'rgba(60,30,30,0.3)');

  // mouth
  const my = Y(HEAD.mouthY), mw = HEAD.mouthW * SX;
  if (p.mask) {
    // mask seam + rivets instead of a mouth
    stroke(ctx, [[X(-0.1), my], [X(0.1), my]], 'rgba(0,0,0,0.5)', 1.5);
    for (const s of [-1, 1]) ellipse(ctx, X(s * 0.08), my, 1.5, 1.5, '#8a8a98');
  } else if (hollow) {
    stroke(ctx, [[X(0) - mw, my], [X(0) + mw, my]], '#1a0a10', 2.5);
    for (let x = X(0) - mw + 3; x < X(0) + mw; x += 5) stroke(ctx, [[x, my - 4], [x + 2, my + 4]], '#3a3040', 1.2);
    for (let x = X(0) - mw + 2; x < X(0) + mw; x += 4) rect(ctx, x, my - 2, 2, 2, '#d8d0b0');
  } else {
    stroke(ctx, [[X(0) - mw, my - 1], [X(0), my + 2], [X(0) + mw, my - 1]], p.lip ?? '#7d3a35', 2.2);
    ellipse(ctx, X(0), my + 4.5, mw * 0.8, 2.4, 'rgba(205,115,105,0.55)');
    stroke(ctx, [[X(0) - mw * 0.7, my - 3.5], [X(0), my - 2], [X(0) + mw * 0.7, my - 3.5]], 'rgba(255,220,200,0.3)', 1.2);
  }
  ellipse(ctx, X(0), Y(0.035), 0.02 * SX, 2, 'rgba(60,30,30,0.25)');
  rect(ctx, 0, Y(0.02), W, H - Y(0.02), 'rgba(40,20,20,0.35)');

  if (p.beard) {
    ctx.fillStyle = p.beard;
    ctx.beginPath();
    ctx.moveTo(X(-0.1), Y(HEAD.mouthY + 0.03)); ctx.lineTo(X(0.1), Y(HEAD.mouthY + 0.03)); ctx.lineTo(X(0.06), H); ctx.lineTo(X(-0.06), H); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 10; i++) stroke(ctx, [[X(-0.08 + rnd() * 0.16), Y(HEAD.mouthY)], [X(-0.05 + rnd() * 0.1), H]], 'rgba(255,255,255,0.25)', 1);
    rect(ctx, X(-mw / SX), my - 2, 2 * mw, 4, p.beard);
  }

  addNoise(ctx, W, H, 0.03);
  posterize(ctx, W, H, 28);
  return finish(c, 'face');
}

export function headBackTexture(HEAD, p = {}) {
  const skin = p.skin ?? '#e9b991', skinDark = p.skinDark ?? '#c48c62', hair = p.hair ?? '#6b3f1a';
  const W = 64, H = 64;
  const [c, ctx] = canvas(W, H);
  const Y = (y) => H * (1 - y / HEAD.H);
  vgrad(ctx, W, H, [[0, skin], [1, skinDark]]);
  if (!p.bald) {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, Y(HEAD.earY + 0.02));
    ctx.quadraticCurveTo(W * 0.75, Y(0.1), W * 0.5, Y(0.1));
    ctx.quadraticCurveTo(W * 0.25, Y(0.1), 0, Y(HEAD.earY + 0.02));
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < 16; i++) { const x = rnd() * W; stroke(ctx, [[x, 0], [x + (rnd() - 0.5) * 6, Y(0.12)]], rnd() > 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.35)', 1 + rnd()); }
  }
  addNoise(ctx, W, H, 0.04);
  posterize(ctx, W, H, 20);
  return finish(c, 'headBack');
}

export function hairTexture(color = '#7a4a1f') {
  const W = 32, H = 32;
  const [c, ctx] = canvas(W, H);
  rect(ctx, 0, 0, W, H, color);
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W;
    stroke(ctx, [[x, 0], [x + (rnd() - 0.5) * 6, H]], rnd() > 0.5 ? 'rgba(255,220,160,0.35)' : 'rgba(0,0,0,0.4)', 1 + rnd() * 1.5);
  }
  rect(ctx, 0, 10, W, 5, 'rgba(255,255,255,0.15)');
  addNoise(ctx, W, H, 0.05);
  posterize(ctx, W, H, 16);
  return finish(c, 'hair');
}

// ---------------------------------------------------------------------------
// TORSO garments. The torso wraps the texture with the FRONT at x=64 and the
// BACK at x=0/128 (sides at 32 / 96).
// ---------------------------------------------------------------------------
function torsoBase(ctx, W, H, base, baseDark) {
  vgrad(ctx, W, H, [[0, lighten(base, 1.15)], [0.35, base], [1, baseDark]]);
  const gs = ctx.createLinearGradient(0, 0, W, 0);
  gs.addColorStop(0, 'rgba(0,0,0,0.2)'); gs.addColorStop(0.25, 'rgba(0,0,0,0.45)'); gs.addColorStop(0.5, 'rgba(0,0,0,0)'); gs.addColorStop(0.75, 'rgba(0,0,0,0.45)'); gs.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = gs; ctx.fillRect(0, 0, W, H);
}

export function jacketTexture(p = {}) {
  const base = p.base ?? '#22305a', baseDark = p.baseDark ?? '#141d3a', accent = p.accent ?? '#9aa3b8';
  const W = 128, H = 128;
  const [c, ctx] = canvas(W, H);
  torsoBase(ctx, W, H, base, baseDark);
  rect(ctx, 0, 0, W, 9, darken(base, 0.5));
  stroke(ctx, [[48, 9], [64, 24], [80, 9]], darken(base, 0.5), 3);
  stroke(ctx, [[64, 10], [64, 122]], accent, 2.5);
  for (let y = 12; y < 122; y += 4) stroke(ctx, [[62.5, y], [65.5, y]], lighten(accent, 1.3), 1);
  stroke(ctx, [[60, 12], [60, 122]], 'rgba(0,0,0,0.35)', 2);
  stroke(ctx, [[68, 12], [68, 122]], 'rgba(0,0,0,0.35)', 2);
  for (const px of [38, 72]) { rect(ctx, px, 84, 18, 22, 'rgba(0,0,0,0.3)'); stroke(ctx, [[px, 84], [px + 18, 84]], darken(base, 0.4), 2); }
  rect(ctx, 0, 118, W, 10, darken(base, 0.55));
  stroke(ctx, [[0, 10], [0, 118]], 'rgba(0,0,0,0.3)', 3); stroke(ctx, [[W, 10], [W, 118]], 'rgba(0,0,0,0.3)', 3);
  for (let i = 0; i < 10; i++) { const x = 10 + rnd() * 108, y = 30 + rnd() * 70; stroke(ctx, [[x, y], [x + (rnd() - 0.5) * 14, y + 14 + rnd() * 20]], 'rgba(0,0,0,0.25)', 2); }
  if (p.emblem) { ellipse(ctx, 52, 40, 4.5, 4.5, p.emblem); ellipse(ctx, 52, 40, 2.2, 2.2, base); }
  addNoise(ctx, W, H, 0.05);
  posterize(ctx, W, H, 20);
  return finish(c, 'jacket');
}

/** Wizard / acolyte robe: deep colour, gold trim, embroidered sigils, torn hem option. */
export function robeTexture(p = {}) {
  const base = p.base ?? '#2a1e5a', baseDark = p.baseDark ?? '#150e30', trim = p.trim ?? '#c9a040';
  const W = 128, H = 128;
  const [c, ctx] = canvas(W, H);
  torsoBase(ctx, W, H, base, baseDark);
  // collar + front panel
  rect(ctx, 0, 0, W, 8, darken(base, 0.5));
  stroke(ctx, [[50, 8], [50, 120]], trim, 1.6); stroke(ctx, [[78, 8], [78, 120]], trim, 1.6);
  stroke(ctx, [[54, 8], [54, 120]], 'rgba(0,0,0,0.3)', 2); stroke(ctx, [[74, 8], [74, 120]], 'rgba(0,0,0,0.3)', 2);
  // belt / sash
  rect(ctx, 0, 66, W, 9, p.sash ?? '#5a1e2a'); rect(ctx, 0, 66, W, 1, trim); rect(ctx, 0, 74, W, 1, trim);
  // sigils on the chest panel
  ctx.strokeStyle = trim; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(64, 36, 7, 0, Math.PI * 2); ctx.stroke();
  stroke(ctx, [[64, 29], [64, 43]], trim, 1); stroke(ctx, [[57, 36], [71, 36]], trim, 1);
  for (let i = 0; i < 3; i++) { ellipse(ctx, 64, 88 + i * 10, 1.5, 1.5, trim); }
  // folds
  for (let i = 0; i < 14; i++) { const x = rnd() * W; stroke(ctx, [[x, 76], [x + (rnd() - 0.5) * 10, 128]], 'rgba(0,0,0,0.28)', 2); }
  // the Engine's corruption: cables stitched through the chest with cyan nodes
  if (p.cables) {
    for (let i = 0; i < 4; i++) {
      const y = 20 + i * 18;
      stroke(ctx, [[40 + (i % 2) * 10, y], [60, y + 12], [88 - (i % 2) * 10, y + 4]], '#2a1a28', 3);
      stroke(ctx, [[40 + (i % 2) * 10, y], [60, y + 12], [88 - (i % 2) * 10, y + 4]], '#3a2a3a', 1.5);
      ellipse(ctx, 60, y + 12, 2.2, 2.2, '#5fe3ff');
    }
  }
  // torn hem (undead)
  if (p.torn) {
    ctx.fillStyle = darken(base, 0.35);
    for (let x = 0; x < W; x += 6) rect(ctx, x, 110 + ((x / 6) % 3) * 5, 3, 18, 'rgba(0,0,0,0.5)');
    for (let i = 0; i < 8; i++) ellipse(ctx, rnd() * W, 40 + rnd() * 70, 3 + rnd() * 4, 2 + rnd() * 3, 'rgba(0,0,0,0.45)');
  }
  addNoise(ctx, W, H, 0.05);
  posterize(ctx, W, H, 20);
  return finish(c, 'robe');
}

/** Plate armour: blackened or rusted steel with a heraldic tabard panel. */
export function armorTexture(p = {}) {
  const base = p.base ?? '#3a3d4a', baseDark = p.baseDark ?? '#1a1c24', rust = p.rust ?? null, sigil = p.sigil ?? '#c9a040';
  const W = 128, H = 128;
  const [c, ctx] = canvas(W, H);
  torsoBase(ctx, W, H, base, baseDark);
  // plates
  for (const y of [10, 44, 78, 108]) { rect(ctx, 0, y, W, 2, lighten(base, 1.6)); rect(ctx, 0, y + 2, W, 3, 'rgba(0,0,0,0.5)'); }
  for (let i = 0; i < 14; i++) ellipse(ctx, 8 + (i % 7) * 18, 14 + Math.floor(i / 7) * 34, 1.3, 1.3, lighten(base, 1.8));
  // tabard panel with a sun-and-gear sigil
  rect(ctx, 46, 12, 36, 92, p.tabard ?? '#1d2a5a');
  stroke(ctx, [[46, 12], [46, 104]], sigil, 1.2); stroke(ctx, [[82, 12], [82, 104]], sigil, 1.2);
  ctx.strokeStyle = sigil; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(64, 46, 10, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; stroke(ctx, [[64 + Math.cos(a) * 11, 46 + Math.sin(a) * 11], [64 + Math.cos(a) * 15, 46 + Math.sin(a) * 15]], sigil, 1.6); }
  ellipse(ctx, 64, 46, 4, 4, sigil);
  if (rust) {
    for (let i = 0; i < 24; i++) ellipse(ctx, rnd() * W, rnd() * H, 2 + rnd() * 5, 1.5 + rnd() * 3, rust);
    for (let i = 0; i < 8; i++) stroke(ctx, [[rnd() * W, 0], [rnd() * W, H]], 'rgba(120,60,20,0.3)', 2);
  }
  addNoise(ctx, W, H, 0.05);
  posterize(ctx, W, H, 20);
  return finish(c, 'armor');
}

export function jeansTexture(p = {}) {
  const base = p.base ?? '#375a8a';
  const W = 64, H = 64;
  const [c, ctx] = canvas(W, H);
  vgrad(ctx, W, H, [[0, lighten(base, 1.12)], [0.5, base], [1, darken(base, 0.75)]]);
  stroke(ctx, [[1, 0], [1, H]], darken(base, 0.5), 2); stroke(ctx, [[W - 1, 0], [W - 1, H]], darken(base, 0.5), 2);
  stroke(ctx, [[3, 0], [3, H]], p.seam ?? '#c9b36b', 1);
  ellipse(ctx, 32, 30, 14, 9, 'rgba(255,255,255,0.12)');
  for (let i = 0; i < 6; i++) stroke(ctx, [[8 + rnd() * 48, rnd() * 64], [8 + rnd() * 48, rnd() * 64]], 'rgba(0,0,0,0.2)', 1.5);
  addNoise(ctx, W, H, 0.08);
  posterize(ctx, W, H, 16);
  return finish(c, 'jeans');
}

export function legArmorTexture(p = {}) {
  const base = p.base ?? '#3a3d4a';
  const W = 64, H = 64;
  const [c, ctx] = canvas(W, H);
  vgrad(ctx, W, H, [[0, lighten(base, 1.2)], [0.5, base], [1, darken(base, 0.6)]]);
  for (const y of [14, 36, 54]) { rect(ctx, 0, y, W, 2, lighten(base, 1.7)); rect(ctx, 0, y + 2, W, 3, 'rgba(0,0,0,0.5)'); }
  if (p.rust) for (let i = 0; i < 10; i++) ellipse(ctx, rnd() * W, rnd() * H, 2 + rnd() * 4, 1.5 + rnd() * 3, p.rust);
  addNoise(ctx, W, H, 0.06);
  posterize(ctx, W, H, 16);
  return finish(c, 'legarmor');
}

export function shoeTexture(p = {}) {
  const base = p.base ?? '#e8e8e6', sole = p.sole ?? '#2a2a2a', stripe = p.stripe ?? '#1a1a1a';
  const W = 64, H = 64;
  const [c, ctx] = canvas(W, H);
  rect(ctx, 0, 0, W, H, base);
  rect(ctx, 24, 0, 16, H, sole);
  rect(ctx, 22, 0, 2, H, lighten(sole, 2.5)); rect(ctx, 40, 0, 2, H, lighten(sole, 2.5));
  for (const x of [9, 15, 47, 53]) rect(ctx, x, 6, 3, H - 20, stripe);
  rect(ctx, 0, 0, W, 10, darken(base, 0.88));
  rect(ctx, 0, H - 6, W, 6, darken(base, 0.4));
  addNoise(ctx, W, H, 0.04);
  posterize(ctx, W, H, 16);
  return finish(c, 'shoe');
}

export function skinTexture(p = {}) {
  const skin = p.skin ?? '#efc098', skinDark = p.skinDark ?? '#d9a376';
  const W = 16, H = 16;
  const [c, ctx] = canvas(W, H);
  vgrad(ctx, W, H, [[0, skin], [1, skinDark]]);
  stroke(ctx, [[3, 10], [13, 10]], 'rgba(60,30,30,0.35)', 1);
  addNoise(ctx, W, H, 0.05);
  return finish(c, 'skin');
}

/** Dark leather glove with brass stitching (viewmodel hands). */
export function gloveTexture() {
  const W = 32, H = 32;
  const [c, ctx] = canvas(W, H);
  vgrad(ctx, W, H, [[0, '#4a3324'], [0.5, '#3a2718'], [1, '#22160c']]);
  for (let i = 0; i < 8; i++) stroke(ctx, [[rnd() * W, 0], [rnd() * W, H]], 'rgba(0,0,0,0.25)', 1.5);
  stroke(ctx, [[2, 10], [30, 10]], '#c9a040', 1); stroke(ctx, [[2, 22], [30, 22]], '#c9a040', 1);
  for (let x = 4; x < W; x += 4) { rect(ctx, x, 9, 1, 1, '#f0d070'); rect(ctx, x, 23, 1, 1, '#f0d070'); }
  addNoise(ctx, W, H, 0.06);
  posterize(ctx, W, H, 16);
  return finish(c, 'glove');
}

/** Bucket helm with a glowing visor slit (knights, Rusted Knight). */
export function helmTexture(p = {}) {
  const base = p.base ?? '#4a4d5a', glow = p.glow ?? '#9a60ff';
  const W = 64, H = 64;
  const [c, ctx] = canvas(W, H);
  vgrad(ctx, W, H, [[0, lighten(base, 1.3)], [0.5, base], [1, darken(base, 0.55)]]);
  rect(ctx, 0, 20, W, 2, lighten(base, 1.7)); rect(ctx, 0, 40, W, 2, lighten(base, 1.7));
  // visor slit at the front (u 0.5 -> x 32)
  rect(ctx, 20, 28, 24, 3, '#05050a'); rect(ctx, 22, 29, 20, 1, glow);
  rect(ctx, 31, 31, 2, 10, '#05050a');
  for (let i = 0; i < 8; i++) ellipse(ctx, 6 + i * 7, 46, 1.2, 1.2, lighten(base, 1.8));
  if (p.rust) for (let i = 0; i < 12; i++) ellipse(ctx, rnd() * W, rnd() * H, 2 + rnd() * 4, 1.5 + rnd() * 2, p.rust);
  addNoise(ctx, W, H, 0.05);
  posterize(ctx, W, H, 16);
  return finish(c, 'helm');
}

export function hoodTexture(p = {}) {
  const base = p.base ?? '#2a3a2a';
  const W = 32, H = 32;
  const [c, ctx] = canvas(W, H);
  vgrad(ctx, W, H, [[0, lighten(base, 1.2)], [1, darken(base, 0.5)]]);
  for (let i = 0; i < 8; i++) stroke(ctx, [[rnd() * W, 0], [rnd() * W, H]], 'rgba(0,0,0,0.3)', 1.5);
  addNoise(ctx, W, H, 0.05);
  return finish(c, 'hood');
}

export function skullTexture() {
  const W = 128, H = 128;
  const [c, ctx] = canvas(W, H);
  vgrad(ctx, W, H, [[0, '#e8e0c8'], [0.6, '#cfc4a4'], [1, '#8a8068']]);
  const gs = ctx.createLinearGradient(0, 0, W, 0);
  gs.addColorStop(0, 'rgba(40,30,20,0.5)'); gs.addColorStop(0.25, 'rgba(40,30,20,0)'); gs.addColorStop(0.75, 'rgba(40,30,20,0)'); gs.addColorStop(1, 'rgba(40,30,20,0.5)');
  ctx.fillStyle = gs; ctx.fillRect(0, 0, W, H);
  ellipse(ctx, 42, 56, 13, 11, '#0a0a10'); ellipse(ctx, 86, 56, 13, 11, '#0a0a10');
  ellipse(ctx, 42, 56, 3, 3, '#9a60ff'); ellipse(ctx, 86, 56, 3, 3, '#9a60ff');
  ctx.beginPath(); ctx.moveTo(64, 70); ctx.lineTo(56, 86); ctx.lineTo(72, 86); ctx.closePath(); ctx.fillStyle = '#1a1418'; ctx.fill();
  rect(ctx, 44, 94, 40, 10, '#1a1418');
  for (let x = 46; x < 84; x += 5) rect(ctx, x, 93, 3, 11, '#e0d8c0');
  for (let i = 0; i < 6; i++) stroke(ctx, [[20 + rnd() * 88, 10], [20 + rnd() * 88, 50]], 'rgba(60,40,20,0.3)', 1);
  addNoise(ctx, W, H, 0.05);
  posterize(ctx, W, H, 20);
  return finish(c, 'skull');
}

// --- colour helpers ----------------------------------------------------------
function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export function lighten(h, k) { const [r, g, b] = hexToRgb(h).map((v) => Math.min(255, Math.round(v * k))); return `rgb(${r},${g},${b})`; }
export function darken(h, k) { return lighten(h, k); }
export function mix(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; }
