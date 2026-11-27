// Parametric PS2-style humanoid built from lofted cross-section loops.
// One builder makes the Pilgrims and the Hollowed: heads (face / skull / helm /
// hood), hair, garments, armour pieces, scale, hollow-eyed undead variants.
import * as THREE from 'three';
import { RetroMaterial } from '../engine/retro.js';
import { loop, loft, loftProfile, profileAt, trianglesGeometry } from '../engine/mesh.js';
import * as S from './skins.js';
import { propTextures as P } from '../world/themes/props.js';
import { commonTextures } from '../world/themes/common.js';
import { makeSprite } from '../engine/sprites.js';
let chromeMat = null, brassMat = null;

/** tube along points (weapons/accessories) */
function tube(points, r, n = 6) {
  const loops = [];
  const UP = new THREE.Vector3(0, 1, 0), tangent = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const next = points[Math.min(i + 1, points.length - 1)], prev = points[Math.max(i - 1, 0)];
    tangent.subVectors(next, prev).normalize();
    side.crossVectors(UP, tangent);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize();
    up.crossVectors(tangent, side).normalize();
    const pts = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      pts.push([p.x + (side.x * Math.cos(a) + up.x * Math.sin(a)) * r, p.y + (side.y * Math.cos(a) + up.y * Math.sin(a)) * r, p.z + (side.z * Math.cos(a) + up.z * Math.sin(a)) * r]);
    }
    loops.push(pts);
  }
  return loft(loops, { uv: 'cylindrical', uvRange: [0, 1, 0, points.length * 0.5] });
}

export const HEAD = {
  W: 0.137, H: 0.335,
  eyeY: 0.195, eyeX: 0.05, eyeW: 0.025, eyeH: 0.017,
  browY: 0.235,
  noseBridgeY: 0.215, noseTipY: 0.148, nostrilY: 0.122, nostrilX: 0.024,
  mouthY: 0.093, mouthW: 0.034,
  hairlineY: 0.265,
  earY: 0.19,
};

const HEAD_PROFILE = [
  { y: 0.030, w: 0.058, f: 0.100, b: 0.040, pf: 2.7, pb: 2.0 },
  { y: 0.075, w: 0.094, f: 0.126, b: 0.112, pf: 2.6, pb: 2.0 },
  { y: 0.115, w: 0.120, f: 0.134, b: 0.150, pf: 2.5, pb: 2.0 },
  { y: 0.155, w: 0.136, f: 0.136, b: 0.162, pf: 2.5, pb: 2.0 },
  { y: 0.195, w: 0.137, f: 0.124, b: 0.170, pf: 2.6, pb: 2.0 },
  { y: 0.235, w: 0.134, f: 0.138, b: 0.170, pf: 2.5, pb: 2.0 },
  { y: 0.275, w: 0.124, f: 0.126, b: 0.163, pf: 2.3, pb: 2.0 },
  { y: 0.310, w: 0.098, f: 0.090, b: 0.128, pf: 2.2, pb: 2.0 },
];
const HEAD_N = 16;
const faceUV = (p) => [0.5 + p[0] / (2 * HEAD.W), p[1] / HEAD.H];

let headGeoCache = null, noseGeoCache = null, earGeoCache = {};
function headGeometry() {
  if (headGeoCache) return headGeoCache;
  const loops = HEAD_PROFILE.map((row) => loop({ n: HEAD_N, ...row }));
  const FACE_ANGLE = THREE.MathUtils.degToRad(62);
  const sideStart = 3 / HEAD_N, sideEnd = 13 / HEAD_N;
  headGeoCache = loft(loops, {
    bottom: [0, 0.0, 0.068],
    top: [0, HEAD.H, -0.025],
    group: (c) => (Math.abs(Math.atan2(c[0], c[2])) < FACE_ANGLE ? 0 : 1),
    uv: (p, loopIdx, around, centroid) => {
      const isFace = Math.abs(Math.atan2(centroid[0], centroid[2])) < FACE_ANGLE;
      if (isFace) return faceUV(p);
      return [(around - sideStart) / (sideEnd - sideStart), p[1] / HEAD.H];
    },
  });
  return headGeoCache;
}
function noseGeometry() {
  if (noseGeoCache) return noseGeoCache;
  const H = HEAD;
  const Bt = [0, H.noseBridgeY, 0.131];
  const Ls = [-0.017, H.noseBridgeY - 0.015, 0.129], Rs = [0.017, H.noseBridgeY - 0.015, 0.129];
  const Tp = [0, H.noseTipY, 0.167];
  const Lb = [-H.nostrilX, H.nostrilY, 0.141], Rb = [H.nostrilX, H.nostrilY, 0.141];
  const Ub = [0, H.nostrilY - 0.004, 0.149];
  noseGeoCache = trianglesGeometry([[Ls, Lb, Tp], [Ls, Tp, Bt], [Bt, Tp, Rs], [Tp, Rb, Rs], [Tp, Lb, Ub], [Tp, Ub, Rb]], faceUV, true);
  return noseGeoCache;
}
function earGeometry(side) {
  if (earGeoCache[side]) return earGeoCache[side];
  const H = HEAD;
  const x0 = H.W * 0.985 * side;
  const c = [x0 + 0.016 * side, H.earY + 0.005, -0.02];
  let ring = [[x0, H.earY + 0.037, -0.022], [x0, H.earY + 0.028, 0.002], [x0, H.earY - 0.02, 0.004], [x0, H.earY - 0.033, -0.018], [x0, H.earY + 0.002, -0.044]];
  if (side < 0) ring = ring.reverse();
  const tris = [];
  for (let i = 0; i < ring.length; i++) tris.push([c, ring[i], ring[(i + 1) % ring.length]]);
  earGeoCache[side] = trianglesGeometry(tris, (p) => [0.5 + (0.11 * side) / (2 * H.W) + (p[2] + 0.02) * 0.3, p[1] / H.H], true);
  return earGeoCache[side];
}

// skull-shaped helmet shell (for knights / the boss)
function helmGeometry() {
  const rows = HEAD_PROFILE.map((r) => ({ ...r, w: r.w * 1.12 + 0.01, f: r.f * 1.12 + 0.01, b: r.b * 1.1 + 0.01 }));
  rows[0] = { y: 0.06, w: 0.12, f: 0.15, b: 0.15, pf: 2.6, pb: 2.2 };
  rows[1] = { y: 0.09, w: 0.13, f: 0.16, b: 0.17, pf: 2.6, pb: 2.2 };
  return loft(rows.map((r) => loop({ n: 12, ...r })), { top: [0, HEAD.H + 0.045, -0.02], uv: 'cylindrical', uvRange: [0.5, 1.5, 0, 1] });
}
// hood: a cone-ish shell with an open face
function hoodGeometry() {
  const rows = [
    { y: -0.05, w: 0.24, f: 0.2, b: 0.24, pf: 2.4, pb: 2.2 },
    { y: 0.1, w: 0.19, f: 0.17, b: 0.21, pf: 2.4, pb: 2.2 },
    { y: 0.25, w: 0.165, f: 0.15, b: 0.2, pf: 2.4, pb: 2.2 },
    { y: 0.36, w: 0.12, f: 0.1, b: 0.16, pf: 2.4, pb: 2.2 },
  ];
  // open the front: push front vertices back so the face shows
  const loops = rows.map((r) => loop({ n: 12, ...r }).map(([x, y, z]) => (z > 0.05 && y > -0.02 && y < 0.3 ? [x * 1.05, y, Math.min(z, 0.06)] : [x, y, z])));
  return loft(loops, { top: [0, 0.46, -0.08], uv: 'cylindrical' });
}

function buildHair(mat, matDouble, style, color) {
  const group = new THREE.Group();
  const rimY = (a, c) => {
    const front = Math.max(c, 0), back = Math.max(-c, 0), side = 1 - Math.abs(c);
    let y = HEAD.hairlineY * front + 0.2 * side + 0.105 * back;
    const k = Math.round((a / (Math.PI * 2)) * HEAD_N);
    if (c < 0.6 && k % 2 === 0) y -= 0.022;
    return y;
  };
  const scaleRow = (y, s, extra = {}) => { const r = profileAt(HEAD_PROFILE, y); return { y, w: r.w * s, f: r.f * s, b: r.b * s, pf: r.pf, pb: r.pb, n: HEAD_N, ...extra }; };
  const loops = [loop(scaleRow(0.21, 1.06, { yFn: rimY })), loop(scaleRow(0.268, 1.09)), loop(scaleRow(0.3, 1.11)), loop(scaleRow(0.325, 1.1))];
  group.add(new THREE.Mesh(loft(loops, { top: [0, 0.372, -0.02], uv: 'cylindrical' }), mat));
  if (style === 'spiky') {
    const spikeGeo = new THREE.ConeGeometry(0.075, 0.3, 4, 1);
    spikeGeo.translate(0, 0.15, 0);
    const centre = new THREE.Vector3(0, 0.23, -0.02);
    const spikes = [[0, 80, 1.1, 1.1], [40, 66, 1.15, 1.0], [-40, 66, 1.15, 1.0], [85, 50, 0.95, 0.95], [-85, 50, 0.95, 0.95], [130, 52, 1.05, 1.0], [-130, 52, 1.05, 1.0], [180, 58, 1.0, 1.1], [22, 48, 0.85, 0.85], [-24, 48, 0.85, 0.85]];
    const dir = new THREE.Vector3(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
    spikes.forEach(([az, el, len, wid], i) => {
      const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
      dir.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).normalize();
      const s = new THREE.Mesh(spikeGeo, mat);
      s.position.copy(centre).addScaledVector(dir, 0.13);
      q.setFromUnitVectors(UP, dir); s.quaternion.copy(q); s.rotateY(i * 0.7);
      s.scale.set(wid, len, wid * 0.8);
      group.add(s);
    });
  } else if (style === 'long') {
    // long hair: a cape of hair down the back
    const rows = [{ y: 0.02, w: 0.16, f: -0.02, b: 0.2, pf: 2.4, pb: 2.0 }, { y: 0.12, w: 0.165, f: 0.0, b: 0.2 }, { y: 0.22, w: 0.15, f: 0.05, b: 0.19 }];
    group.add(new THREE.Mesh(loft(rows.map((r) => loop({ n: 10, ...r })), { uv: 'cylindrical' }), mat));
  } else if (style === 'wisps') {
    // undead: a few lank strands
    const strands = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const x0 = Math.sin(a) * 0.13, z0 = Math.cos(a) * 0.13 - 0.02;
      strands.push([[x0 - 0.02, 0.3, z0], [x0 * 1.3, 0.1, z0 * 1.3], [x0 + 0.02, 0.3, z0]]);
    }
    group.add(new THREE.Mesh(trianglesGeometry(strands, (p) => [0.5 + p[0], p[1] * 2], false), matDouble));
  }
  const zAt = (y) => profileAt(HEAD_PROFILE, y).f + 0.014;
  if (style === 'spiky' || style === 'long') {
    const bangs = [];
    const topY = HEAD.hairlineY + 0.015;
    [-0.085, -0.035, 0.03, 0.08].forEach((tx, i) => {
      const x0 = tx - 0.045, x1 = tx + 0.045, tipY = 0.212 + (i % 2) * 0.012;
      bangs.push([[x0, topY, zAt(topY) * (1 - Math.abs(x0) * 0.9)], [tx, tipY, zAt(tipY) + 0.006], [x1, topY, zAt(topY) * (1 - Math.abs(x1) * 0.9)]]);
    });
    group.add(new THREE.Mesh(trianglesGeometry(bangs, (p) => [0.5 + p[0] * 2, (p[1] - 0.2) * 6], false), matDouble));
  }
  return group;
}

const TORSO = [
  { y: -0.05, w: 0.195, f: 0.115, b: 0.115, pf: 2.3, pb: 2.3 }, { y: 0.10, w: 0.185, f: 0.112, b: 0.115, pf: 2.3, pb: 2.3 },
  { y: 0.26, w: 0.215, f: 0.130, b: 0.125, pf: 2.4, pb: 2.3 }, { y: 0.40, w: 0.245, f: 0.125, b: 0.125, pf: 2.5, pb: 2.4 },
  { y: 0.49, w: 0.270, f: 0.110, b: 0.110, pf: 2.6, pb: 2.5 }, { y: 0.555, w: 0.190, f: 0.090, b: 0.095, pf: 2.3, pb: 2.3 },
];
const ROBE_SKIRT = [
  { y: -0.66, w: 0.4, f: 0.36, b: 0.36, pf: 2.3, pb: 2.3 }, { y: -0.44, w: 0.34, f: 0.29, b: 0.29, pf: 2.3, pb: 2.3 }, { y: -0.22, w: 0.27, f: 0.2, b: 0.2, pf: 2.3, pb: 2.3 }, { y: 0.0, w: 0.2, f: 0.12, b: 0.12, pf: 2.3, pb: 2.3 },
];
const UPPER_ARM = [{ y: 0.0, w: 0.082, f: 0.08, b: 0.08 }, { y: -0.12, w: 0.068, f: 0.066, b: 0.066 }, { y: -0.30, w: 0.056, f: 0.055, b: 0.055 }];
const LOWER_ARM = [{ y: 0.03, w: 0.058, f: 0.057, b: 0.057 }, { y: -0.14, w: 0.053, f: 0.052, b: 0.052 }, { y: -0.26, w: 0.043, f: 0.042, b: 0.042 }];
const HAND = [{ y: 0.0, w: 0.038, f: 0.024, b: 0.024, pf: 2.6, pb: 2.6 }, { y: -0.045, w: 0.05, f: 0.027, b: 0.027, pf: 2.8, pb: 2.8 }, { y: -0.095, w: 0.047, f: 0.023, b: 0.023, pf: 2.8, pb: 2.8 }, { y: -0.13, w: 0.032, f: 0.016, b: 0.016, pf: 2.4, pb: 2.4 }];
const THIGH = [{ y: 0.0, w: 0.105, f: 0.10, b: 0.108 }, { y: -0.2, w: 0.092, f: 0.088, b: 0.095 }, { y: -0.42, w: 0.076, f: 0.074, b: 0.076 }];
const SHIN = [{ y: 0.02, w: 0.078, f: 0.076, b: 0.078 }, { y: -0.14, w: 0.077, f: 0.072, b: 0.088 }, { y: -0.30, w: 0.06, f: 0.058, b: 0.064 }, { y: -0.40, w: 0.052, f: 0.052, b: 0.055 }];

let shoeGeoCache = null;
function shoeGeometry() {
  if (shoeGeoCache) return shoeGeoCache;
  const stations = [[-0.095, 0.055, 0.078], [-0.045, 0.07, 0.088], [0.03, 0.073, 0.082], [0.09, 0.066, 0.062], [0.14, 0.046, 0.036]];
  const n = 8;
  const loops = stations.map(([z, w, h]) => {
    const pts = [];
    for (let k = 0; k < n; k++) {
      const t = (k / n) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t);
      pts.push([-w * Math.sign(s) * Math.pow(Math.abs(s), 2 / 2.8), h / 2 + (h / 2) * Math.sign(c) * Math.pow(Math.abs(c), 2 / 2.6), z]);
    }
    return pts;
  });
  shoeGeoCache = loft(loops, { bottom: [0, 0.042, -0.112], top: [0, 0.016, 0.163], uv: 'cylindrical' });
  return shoeGeoCache;
}

const geoCache = {};
const cachedProfile = (key, table, opts) => (geoCache[key] ||= loftProfile(table, opts));
let gloveMat = null;

/**
 * @param {object} spec
 *  head: 'face' | 'skull' | 'helm'      hood: bool        hair: 'spiky'|'long'|'wisps'|'none'
 *  face: { skin, skinDark, eye, hair, brow, hollow, bald, beard, eyeGlow }
 *  torso: 'jacket' | 'robe' | 'armor'   torsoTex: {...}   legs: 'jeans' | 'armor' | 'robe'
 *  pauldrons: bool   scale: number      tint: hex (material colour)
 */
export function buildHumanoid(spec = {}) {
  const face = spec.face ?? {};
  const skin = { skin: face.skin ?? '#efc098', skinDark: face.skinDark ?? '#d9a376' };
  const tex = {};
  const mat = {};
  const mk = (map, name, extra = {}) => RetroMaterial({ map, name, ...extra });

  // --- head materials
  if (spec.head === 'skull') { tex.face = S.skullTexture(); mat.face = mk(tex.face, 'skull'); mat.headBack = mat.face; }
  else {
    tex.face = S.faceTexture(HEAD, { ...face, hair: face.hair ?? '#6b3f1a' });
    tex.headBack = S.headBackTexture(HEAD, { ...skin, hair: face.hair ?? '#6b3f1a', bald: face.bald });
    mat.face = mk(tex.face, 'face'); mat.headBack = mk(tex.headBack, 'headBack');
  }
  tex.skin = S.skinTexture(skin); mat.skin = mk(tex.skin, 'skin');
  // --- torso
  if (spec.torso === 'robe') tex.torso = S.robeTexture(spec.torsoTex);
  else if (spec.torso === 'armor') tex.torso = S.armorTexture(spec.torsoTex);
  else tex.torso = S.jacketTexture(spec.torsoTex);
  mat.torso = mk(tex.torso, 'torso');
  mat.sleeve = mk(tex.torso, 'sleeve', { repeat: [0.2, 0.3], offset: [0.0, 0.4] });
  // --- legs
  if (spec.legs === 'armor') tex.legs = S.legArmorTexture(spec.legsTex);
  else tex.legs = S.jeansTexture(spec.legsTex);
  mat.legs = mk(tex.legs, 'legs');
  tex.shoe = S.shoeTexture(spec.shoeTex); mat.shoe = mk(tex.shoe, 'shoe');
  const hairColor = face.hair ?? '#7a4a1f';
  tex.hair = S.hairTexture(hairColor); mat.hair = mk(tex.hair, 'hair'); mat.hairDouble = mk(tex.hair, 'hairD', { side: THREE.DoubleSide });

  const root = new THREE.Group();
  root.name = spec.name || 'humanoid';
  const scale = spec.scale ?? 1;
  const parts_extra = {};
  const body = new THREE.Group();
  body.scale.setScalar(scale);
  root.add(body);
  const HIP_Y = 0.9;
  const hips = new THREE.Group();
  hips.position.y = HIP_Y;
  body.add(hips);

  const torsoGeo = cachedProfile('torso', TORSO, { n: 8, top: [0, 0.585, -0.01], uv: 'cylindrical', uvRange: [0.5, 1.5, 0, 1] });
  hips.add(new THREE.Mesh(torsoGeo, mat.torso));
  if (spec.torso === 'robe') {
    const skirt = new THREE.Mesh(cachedProfile('skirt', ROBE_SKIRT, { n: 8, uv: 'cylindrical', uvRange: [0.5, 1.5, 0.0, 0.55] }), mat.torso);
    skirt.position.y = -0.3;
    hips.add(skirt);
  } else {
    const hem = new THREE.Mesh(cachedProfile('hem', [{ y: -0.07, w: 0.19, f: 0.112, b: 0.112, pf: 2.3, pb: 2.3 }, { y: -0.02, w: 0.197, f: 0.117, b: 0.117, pf: 2.3, pb: 2.3 }], { n: 8, uv: 'cylindrical', uvRange: [0, 2, 0.2, 0.4] }), mat.legs);
    hips.add(hem);
  }
  if (spec.pauldrons) {
    const pg = cachedProfile('pauldron', [{ y: -0.12, w: 0.11, f: 0.12, b: 0.12, pf: 2.4, pb: 2.4 }, { y: 0.0, w: 0.14, f: 0.14, b: 0.14, pf: 2.6, pb: 2.6 }], { n: 7, top: [0, 0.06, 0], uv: 'cylindrical' });
    const gearMat = spec.pauldrons === 'gear' ? RetroMaterial({ map: P.gear(), alphaTest: 0.5, side: THREE.DoubleSide, name: 'gearp' }) : null;
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(pg, mat.sleeve); m.position.set(s * 0.28, 0.54, 0); m.rotation.z = -s * 0.25; hips.add(m);
      if (gearMat) { const gm = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), gearMat); gm.position.set(s * 0.4, 0.58, 0); gm.rotation.y = s * Math.PI / 2; hips.add(gm); }
    }
  }

  // neck + head
  hips.add(new THREE.Mesh(cachedProfile('neck', [{ y: 0.52, w: 0.062, f: 0.06, b: 0.062 }, { y: 0.66, w: 0.055, f: 0.052, b: 0.056 }], { n: 7, uv: 'cylindrical' }), mat.skin));
  const head = new THREE.Group();
  head.position.set(0, 0.615, 0.012);
  hips.add(head);
  const headMesh = new THREE.Mesh(headGeometry(), [mat.face, mat.headBack]);
  head.add(headMesh);
  if (spec.head !== 'skull') {
    head.add(new THREE.Mesh(noseGeometry(), mat.face));
    head.add(new THREE.Mesh(earGeometry(-1), mat.face), new THREE.Mesh(earGeometry(1), mat.face));
  }
  if (spec.head === 'helm') {
    tex.helm = S.helmTexture(spec.helmTex); mat.helm = mk(tex.helm, 'helm', { emissive: 0.0 });
    head.add(new THREE.Mesh(helmGeometry(), mat.helm));
  } else if (spec.hood) {
    tex.hood = S.hoodTexture(spec.hoodTex); mat.hood = mk(tex.hood, 'hood', { side: THREE.DoubleSide });
    const hm = new THREE.Mesh(hoodGeometry(), mat.hood);
    head.add(hm);
  } else if (spec.hair && spec.hair !== 'none') {
    head.add(buildHair(mat.hair, mat.hairDouble, spec.hair, hairColor));
  }

  // --- accessories: the "second age" on every outfit --------------------------
  const acc = spec.accessories || [];
  if (acc.includes('crest')) {
    // celestial half-helm: an iridescent shell over the skull with a swept fin (the Gilbert Williams helm)
    chromeMat ||= RetroMaterial({ map: P.chromeWall(), name: 'chrome' });
    const rows = [0.21, 0.26, 0.3, 0.325].map((y) => { const r = profileAt(HEAD_PROFILE, y); return loop({ y, w: r.w * 1.1, f: r.f * 1.08, b: r.b * 1.12, pf: r.pf, pb: r.pb, n: 12 }); });
    const shell = new THREE.Mesh(loft(rows, { top: [0, 0.385, -0.03], uv: 'cylindrical' }), chromeMat);
    head.add(shell);
    const fin = trianglesGeometry([
      [[0, 0.36, -0.02], [0, 0.56, -0.32], [0, 0.3, -0.2]],
      [[0, 0.3, -0.2], [0, 0.56, -0.32], [0, 0.42, -0.5]],
      [[-0.1, 0.33, 0.0], [-0.02, 0.5, -0.1], [-0.12, 0.36, -0.18]],
      [[0.1, 0.33, 0.0], [0.12, 0.36, -0.18], [0.02, 0.5, -0.1]],
    ], (p) => [0.5 + p[2] * 0.8, p[1] * 1.5], false);
    const finMesh = new THREE.Mesh(fin, RetroMaterial({ map: P.chromeWall(), side: THREE.DoubleSide, name: 'chromeD' }));
    head.add(finMesh);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), RetroMaterial({ map: S.skinTexture({ skin: '#5fe3ff', skinDark: '#2a90b0' }), emissive: 0.8, name: 'lens' }));
    lens.position.set(0, 0.3, 0.12);
    head.add(lens);
  }
  if (acc.includes('visor')) {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.08), RetroMaterial({ map: S.skinTexture({ skin: '#ff7ad9', skinDark: '#5fe3ff' }), emissive: 0.85, name: 'visor' }));
    visor.position.set(0, HEAD.eyeY, 0.11);
    head.add(visor);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 4, 12), chromeMat || (chromeMat = RetroMaterial({ map: P.chromeWall(), name: 'chrome' })));
    band.position.y = HEAD.eyeY + 0.01; band.rotation.x = Math.PI / 2;
    head.add(band);
  }
  if (acc.includes('crown')) {
    brassMat ||= RetroMaterial({ map: commonTextures.metal('#9a7a30', '#5fe3ff'), name: 'brass' });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.015, 4, 14), brassMat);
    ring.position.y = 0.3; ring.rotation.x = Math.PI / 2;
    head.add(ring);
    const lensMat = RetroMaterial({ map: S.skinTexture({ skin: '#ffd0f0', skinDark: '#ff7ad9' }), emissive: 0.8, name: 'lens' });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; const l = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 5), lensMat); l.position.set(Math.cos(a) * 0.16, 0.32 + Math.abs(Math.sin(a)) * 0.03, Math.sin(a) * 0.16); head.add(l); }
  }
  if (acc.includes('cape')) {
    const capeMat = RetroMaterial({ map: P.banner(spec.capeColor || '#1d2a5a', '#e6c468'), alphaTest: 0.4, side: THREE.DoubleSide, name: 'cape' });
    const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.95, 1, 3), capeMat);
    cape.position.set(0, 0.1, -0.16); cape.rotation.x = 0.12;
    hips.add(cape);
    parts_extra.cape = cape;
  }
  if (acc.includes('cables')) {
    const cableMat = RetroMaterial({ map: commonTextures.metal('#2a2a30', '#5fe3ff'), name: 'cables' });
    for (let k = 0; k < 3; k++) {
      const pts = [new THREE.Vector3((k - 1) * 0.09, 0.5, -0.12), new THREE.Vector3((k - 1) * 0.12, 0.25, -0.2), new THREE.Vector3((k - 1) * 0.1, 0.0, -0.17), new THREE.Vector3((k - 1) * 0.08, -0.25, -0.12)];
      hips.add(new THREE.Mesh(tube(pts, 0.022, 5), cableMat));
    }
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.12), mat.sleeve);
    pack.position.set(0, 0.36, -0.17);
    hips.add(pack);
  }
  if (acc.includes('lantern')) {
    brassMat ||= RetroMaterial({ map: commonTextures.metal('#9a7a30', '#5fe3ff'), name: 'brass' });
    const lan = new THREE.Group();
    lan.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.03, 6), brassMat));
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; const bar = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.16, 0.008), brassMat); bar.position.set(Math.cos(a) * 0.05, -0.08, Math.sin(a) * 0.05); lan.add(bar); }
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.03, 6), brassMat); bot.position.y = -0.17; lan.add(bot);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), RetroMaterial({ map: S.skinTexture({ skin: '#9affc0', skinDark: '#30a060' }), emissive: 0.9, name: 'lcore' }));
    core.position.y = -0.08; lan.add(core);
    const glow = makeSprite(0x60ff90, 0.6, 0.8); glow.position.y = -0.08; lan.add(glow);
    parts_extra.lantern = lan;
  }
  if (acc.includes('chains')) {
    const chainMat = RetroMaterial({ map: commonTextures.metal('#3a3d4c', '#6a6f84'), name: 'chain' });
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      const pts = [new THREE.Vector3(Math.cos(a) * 0.2, -0.05, Math.sin(a) * 0.14), new THREE.Vector3(Math.cos(a) * 0.3, -0.4, Math.sin(a) * 0.25), new THREE.Vector3(Math.cos(a) * 0.5, -0.85, Math.sin(a) * 0.4)];
      hips.add(new THREE.Mesh(tube(pts, 0.018, 4), chainMat));
    }
  }

  // arms
  const arms = {};
  for (const side of [-1, 1]) {
    const key = side < 0 ? 'L' : 'R';
    const upper = new THREE.Group(); upper.position.set(side * 0.265, 0.5, 0); hips.add(upper);
    upper.add(new THREE.Mesh(cachedProfile('uarm', UPPER_ARM, { n: 7, top: [0, 0.065, 0], uv: 'cylindrical' }), mat.sleeve));
    const lower = new THREE.Group(); lower.position.y = -0.3; upper.add(lower);
    lower.add(new THREE.Mesh(cachedProfile('larm', LOWER_ARM, { n: 7, top: [0, 0.07, 0], uv: 'cylindrical' }), mat.sleeve));
    lower.add(new THREE.Mesh(cachedProfile('cuff', [{ y: -0.29, w: 0.046, f: 0.045, b: 0.045 }, { y: -0.245, w: 0.049, f: 0.048, b: 0.048 }], { n: 7, uv: 'cylindrical', uvRange: [0, 2, 0.1, 0.3] }), mat.legs));
    const hand = new THREE.Group(); hand.position.y = -0.275; lower.add(hand);
    hand.add(new THREE.Mesh(cachedProfile('hand', HAND, { n: 6, top: [0, 0.02, 0], bottom: [0, -0.148, 0], uv: 'cylindrical' }), mat.skin));
    if (side < 0 && parts_extra.lantern) { parts_extra.lantern.position.set(0, -0.12, 0.05); hand.add(parts_extra.lantern); }
    const thumb = new THREE.Mesh(cachedProfile('thumb', [{ y: 0.0, w: 0.016, f: 0.015, b: 0.015 }, { y: -0.05, w: 0.011, f: 0.011, b: 0.011 }], { n: 5, top: [0, 0.012, 0], bottom: [0, -0.06, 0], uv: 'cylindrical' }), mat.skin);
    thumb.position.set(0, -0.045, 0.028); thumb.rotation.x = -0.55; thumb.rotation.z = side * 0.25; hand.add(thumb);
    const grip = new THREE.Group(); grip.position.set(0, -0.07, 0.03); hand.add(grip); // weapon attach point
    arms[key] = { upper, lower, hand, grip };
  }
  // legs
  const legs = {};
  for (const side of [-1, 1]) {
    const key = side < 0 ? 'L' : 'R';
    const upper = new THREE.Group(); upper.position.set(side * 0.1, 0, 0); hips.add(upper);
    const thigh = new THREE.Mesh(cachedProfile('thigh', THIGH, { n: 8, top: [0, 0.04, 0], uv: 'cylindrical' }), mat.legs);
    upper.add(thigh);
    const lower = new THREE.Group(); lower.position.y = -0.42; upper.add(lower);
    const shin = new THREE.Mesh(cachedProfile('shin', SHIN, { n: 8, top: [0, 0.075, 0], uv: 'cylindrical' }), mat.legs);
    lower.add(shin);
    // under a robe the legs stay (they show below the hem); the hem is wide enough to walk in
    const foot = new THREE.Group(); foot.position.y = -0.4; lower.add(foot);
    const shoe = new THREE.Mesh(shoeGeometry(), mat.shoe); shoe.position.set(0, -0.09, 0.02); foot.add(shoe);
    legs[key] = { upper, lower, foot };
  }

  let tris = 0;
  root.traverse((o) => { if (o.isMesh) { const g = o.geometry; tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3; } });

  const parts = { root, body, hips, head, headMesh, arms, legs, HIP_Y, scale, legSwing: spec.torso === 'robe' ? 0.7 : 1 };
  const materials = Object.values(mat);
  const api = {
    root, parts, materials, textures: tex, triangles: Math.round(tris),
    /** flash tint on all materials (hit feedback) */
    setTint(hex) { for (const m of materials) m.uniforms.uColor.value.set(hex); },
    setEmissive(v) { for (const m of materials) m.uniforms.uEmissive.value = v; },
    dispose() { for (const m of materials) m.dispose(); for (const t of Object.values(tex)) t.dispose(); },
  };
  return api;
}

/**
 * A forearm + hand for the first-person viewmodel, built from the same lofts
 * and materials as the character so sleeves and skin match. The group's
 * origin is the elbow; the arm points down -z (toward the screen centre when
 * placed in camera space). `grip` is the weapon attach point.
 */
export function buildArmPiece(api, side = 'R') {
  const s = side === 'R' ? 1 : -1;
  const mat = {};
  for (const m of api.materials) mat[m.name] = m;
  // viewmodel copies of the materials with a light boost + emissive floor (the hands are
  // always close to the camera and must read even in a dark crypt)
  const vmMat = (src, name, extra = {}) => RetroMaterial({ map: src.uniforms.map.value, name, lightScale: 1.7, emissive: 0.22, repeat: [src.uniforms.uMapRepeat.value.x, src.uniforms.uMapRepeat.value.y], offset: [src.uniforms.uMapOffset.value.x, src.uniforms.uMapOffset.value.y], ...extra });
  const sleeve = vmMat(mat.sleeve, 'vm_sleeve'), cuffMat = vmMat(mat.legs, 'vm_cuff');
  // gloved hands: dark leather with a brass stitch line reads far better up close than 16 px skin
  gloveMat ||= RetroMaterial({ map: S.gloveTexture(), name: 'glove', lightScale: 1.7, emissive: 0.22 });
  const skin = gloveMat;
  const group = new THREE.Group();
  const arm = new THREE.Group(); // the loft hangs down -y; the viewmodel aims the group
  group.add(arm);
  arm.add(new THREE.Mesh(cachedProfile('larm_vm', [{ y: 0.06, w: 0.07, f: 0.07, b: 0.07 }, { y: -0.14, w: 0.058, f: 0.056, b: 0.056 }, { y: -0.28, w: 0.047, f: 0.046, b: 0.046 }], { n: 7, top: [0, 0.1, 0], uv: 'cylindrical' }), sleeve));
  arm.add(new THREE.Mesh(cachedProfile('cuff_vm', [{ y: -0.31, w: 0.05, f: 0.049, b: 0.049 }, { y: -0.265, w: 0.053, f: 0.052, b: 0.052 }], { n: 7, uv: 'cylindrical', uvRange: [0, 2, 0.1, 0.3] }), cuffMat));
  const hand = new THREE.Group();
  hand.position.y = -0.295;
  hand.rotation.z = s * 0.15;
  arm.add(hand);
  hand.add(new THREE.Mesh(cachedProfile('hand', HAND, { n: 6, top: [0, 0.02, 0], bottom: [0, -0.148, 0], uv: 'cylindrical' }), skin));
  // fingers curled: three small lofts across the front
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(cachedProfile('finger', [{ y: 0, w: 0.014, f: 0.014, b: 0.014 }, { y: -0.055, w: 0.011, f: 0.011, b: 0.011 }], { n: 5, bottom: [0, -0.065, 0], uv: 'cylindrical' }), skin);
    f.position.set((i - 1) * 0.03, -0.1, 0.028);
    f.rotation.x = -1.4;
    hand.add(f);
  }
  const thumb = new THREE.Mesh(cachedProfile('thumb', [{ y: 0.0, w: 0.016, f: 0.015, b: 0.015 }, { y: -0.05, w: 0.011, f: 0.011, b: 0.011 }], { n: 5, top: [0, 0.012, 0], bottom: [0, -0.06, 0], uv: 'cylindrical' }), skin);
  thumb.position.set(-s * 0.04, -0.05, 0.02); thumb.rotation.x = -0.6; thumb.rotation.z = -s * 0.9;
  hand.add(thumb);
  const grip = new THREE.Group();
  grip.position.set(0, -0.08, 0.02);
  hand.add(grip);
  return { group, arm, hand, grip };
}

// ---------------------------------------------------------------------------
// Animation: procedural poses. `mode`: idle | walk | run | shamble | lunge |
// attack | dead | hold (aim pose) | wave | tpose. `t` seconds, `opts.speed`.
// ---------------------------------------------------------------------------
const _tmp = {};
export function animateHumanoid(parts, mode, t, opts = {}) {
  const { hips, head, arms, legs, HIP_Y } = parts;
  const L = arms.L, R = arms.R, lL = legs.L, lR = legs.R;
  const phaseSpeed = opts.speed ?? 1;

  hips.position.set(0, HIP_Y, 0);
  hips.rotation.set(0, 0, 0);
  head.rotation.set(0, 0, 0);
  for (const a of [L, R]) { a.upper.rotation.set(0, 0, 0); a.lower.rotation.set(0, 0, 0); a.hand.rotation.set(0, 0, 0); }
  for (const l of [lL, lR]) { l.upper.rotation.set(0, 0, 0); l.lower.rotation.set(0, 0, 0); l.foot.rotation.set(0, 0, 0); }
  parts.root.rotation.x = 0; parts.root.rotation.z = 0;

  const relax = () => {
    L.upper.rotation.z = -0.2; R.upper.rotation.z = 0.2;
    L.upper.rotation.x = 0.05; R.upper.rotation.x = 0.05;
    L.lower.rotation.x = -0.25; R.lower.rotation.x = -0.25;
    L.lower.rotation.z = 0.08; R.lower.rotation.z = -0.08;
  };
  // two-handed gun hold: right arm forward, left supporting
  const hold = (aimPitch = 0) => {
    R.upper.rotation.x = -1.35 + aimPitch; R.upper.rotation.z = 0.12; R.upper.rotation.y = 0.15;
    R.lower.rotation.x = -0.35; R.hand.rotation.x = 0.2;
    L.upper.rotation.x = -1.1 + aimPitch; L.upper.rotation.z = -0.25; L.upper.rotation.y = -0.6;
    L.lower.rotation.x = -1.05; L.lower.rotation.z = 0.25;
  };
  const legsWalk = (ph, amp) => {
    amp *= parts.legSwing ?? 1; // robes take shorter steps so the hem stays over the legs
    const s = Math.sin(ph), c = Math.cos(ph);
    lL.upper.rotation.x = -s * amp; lR.upper.rotation.x = s * amp;
    lL.lower.rotation.x = Math.max(0, c) * amp * 1.5; lR.lower.rotation.x = Math.max(0, -c) * amp * 1.5;
    lL.foot.rotation.x = -Math.max(0, c) * 0.4; lR.foot.rotation.x = -Math.max(0, -c) * 0.4;
    hips.position.y = HIP_Y + Math.abs(s) * 0.035 * amp - 0.015 * amp;
    hips.rotation.y = s * 0.08; hips.rotation.z = c * 0.03;
    return { s, c };
  };

  switch (mode) {
    case 'tpose': L.upper.rotation.z = -Math.PI / 2; R.upper.rotation.z = Math.PI / 2; break;
    case 'idle': {
      relax();
      hips.position.y = HIP_Y + Math.sin(t * 2.0) * 0.006;
      head.rotation.y = Math.sin(t * 0.6) * 0.1; head.rotation.x = Math.sin(t * 0.9) * 0.03;
      L.upper.rotation.x += Math.sin(t * 1.4) * 0.04; R.upper.rotation.x += Math.sin(t * 1.4 + 1) * 0.04;
      hips.rotation.y = Math.sin(t * 0.5) * 0.03;
      break;
    }
    case 'hold': { hold(opts.pitch ?? 0); hips.position.y = HIP_Y + Math.sin(t * 2.0) * 0.005; break; }
    case 'walk': case 'run': {
      const run = mode === 'run';
      const ph = t * Math.PI * 2 * (run ? 2.4 : 1.6) * phaseSpeed;
      const { s } = legsWalk(ph, run ? 0.85 : 0.6);
      if (opts.hold) { hold(opts.pitch ?? 0); R.upper.rotation.x += s * 0.05; L.upper.rotation.x += s * 0.05; }
      else {
        L.upper.rotation.x = s * (run ? 0.9 : 0.5); R.upper.rotation.x = -s * (run ? 0.9 : 0.5);
        L.upper.rotation.z = -0.16; R.upper.rotation.z = 0.16;
        L.lower.rotation.x = -0.35 - Math.max(0, s) * 0.3; R.lower.rotation.x = -0.35 - Math.max(0, -s) * 0.3;
      }
      if (run) hips.rotation.x = 0.12;
      head.rotation.y = -s * 0.06;
      break;
    }
    case 'shamble': {
      // the classic: arms out, head lolling, dragging gait
      const ph = t * Math.PI * 2 * 1.2 * phaseSpeed;
      const { s } = legsWalk(ph, 0.45);
      lR.lower.rotation.x += 0.25;
      L.upper.rotation.x = -1.3 + Math.sin(ph) * 0.15; R.upper.rotation.x = -1.2 + Math.sin(ph + 1) * 0.15;
      L.upper.rotation.z = -0.1; R.upper.rotation.z = 0.15;
      L.lower.rotation.x = -0.3; R.lower.rotation.x = -0.5;
      L.hand.rotation.x = 0.5; R.hand.rotation.x = 0.5;
      head.rotation.z = 0.25 + Math.sin(ph * 0.5) * 0.1; head.rotation.x = 0.15;
      hips.rotation.x = 0.18; hips.rotation.z = s * 0.06;
      break;
    }
    case 'lunge': {
      // fast runner
      const ph = t * Math.PI * 2 * 2.6 * phaseSpeed;
      legsWalk(ph, 0.9);
      L.upper.rotation.x = -1.6; R.upper.rotation.x = -1.6; L.upper.rotation.z = -0.4; R.upper.rotation.z = 0.4;
      L.lower.rotation.x = -0.2; R.lower.rotation.x = -0.2;
      hips.rotation.x = 0.35; head.rotation.x = -0.2;
      break;
    }
    case 'attack': {
      const k = opts.phase ?? 0; // 0..1
      const swing = Math.sin(k * Math.PI);
      R.upper.rotation.x = -2.2 + swing * 2.4; R.upper.rotation.z = 0.5 - swing * 0.6;
      R.lower.rotation.x = -0.6 + swing * 0.3;
      L.upper.rotation.x = -1.0; L.upper.rotation.z = -0.3;
      hips.rotation.x = 0.1 + swing * 0.25; hips.rotation.y = -0.3 + swing * 0.5;
      head.rotation.x = 0.1;
      lL.upper.rotation.x = -0.3; lR.upper.rotation.x = 0.3; lR.lower.rotation.x = 0.4;
      break;
    }
    case 'hit': {
      relax();
      hips.rotation.x = -0.2; head.rotation.x = -0.3;
      L.upper.rotation.x = -0.6; R.upper.rotation.x = -0.6;
      break;
    }
    case 'dead': {
      // fall backwards and lie flat
      const k = Math.min(1, opts.phase ?? 1);
      const e = 1 - Math.pow(1 - k, 3);
      parts.root.rotation.x = -Math.PI / 2 * e;
      hips.position.y = HIP_Y * (1 - e) + 0.25 * e;
      L.upper.rotation.z = -0.9 * e; R.upper.rotation.z = 0.9 * e;
      L.upper.rotation.x = -0.5 * e; R.upper.rotation.x = -0.3 * e;
      lL.upper.rotation.z = -0.2 * e; lR.upper.rotation.z = 0.2 * e; lR.lower.rotation.x = 0.4 * e;
      head.rotation.z = 0.3 * e;
      break;
    }
    case 'down': {
      // on one knee, bleeding out
      hips.position.y = HIP_Y - 0.35; hips.rotation.x = 0.35;
      lL.upper.rotation.x = -1.4; lL.lower.rotation.x = 1.9; lR.upper.rotation.x = 0.2; lR.lower.rotation.x = 1.4;
      L.upper.rotation.x = -0.3; R.upper.rotation.x = -0.8; R.lower.rotation.x = -0.6;
      head.rotation.x = 0.4;
      break;
    }
    case 'wave': {
      relax();
      R.upper.rotation.z = 2.35; R.upper.rotation.x = 0.1; R.lower.rotation.z = 0.5 + Math.sin(t * 9) * 0.45; R.lower.rotation.x = 0;
      R.hand.rotation.z = Math.sin(t * 9) * 0.25; head.rotation.z = 0.12;
      hips.position.y = HIP_Y + Math.sin(t * 2.0) * 0.006;
      break;
    }
    case 'cast': {
      // both arms raised, staff pose
      R.upper.rotation.x = -2.4; R.upper.rotation.z = 0.5; L.upper.rotation.x = -2.0; L.upper.rotation.z = -0.5;
      R.lower.rotation.x = -0.4; L.lower.rotation.x = -0.6; head.rotation.x = -0.25;
      hips.position.y = HIP_Y + Math.sin(t * 3) * 0.01;
      break;
    }
    default: relax();
  }
}
