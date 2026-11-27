// Loft-based low-poly mesh generation.
//
// Old console characters were box-modelled: a handful of cross-section loops
// (jaw, mouth, cheekbones, brow, crown ...) joined into quads. This module lets
// us describe a part as a list of loops and turns it into a non-indexed
// BufferGeometry with smooth (Gouraud-friendly) normals and either cylindrical
// or planar-projected UVs. Triangles can also be split into material groups
// (e.g. face-front vs back-of-head) by a classifier.

import * as THREE from 'three';

/**
 * Superellipse cross-section loop.
 * @param {object} o
 * @param {number} o.y      height of the loop
 * @param {number} o.w      half-width (x extent)
 * @param {number} o.f      front depth (+z extent, from cz)
 * @param {number} o.b      back depth  (-z extent, positive number)
 * @param {number} [o.cx]   centre x
 * @param {number} [o.cz]   centre z
 * @param {number} [o.pf]   squareness of the front half (2 = ellipse, 3 = boxy)
 * @param {number} [o.pb]   squareness of the back half
 * @param {number} [o.n]    points around (angle 0 = front +z, increasing toward +x)
 * @param {function} [o.yFn] optional per-angle y override: (angle, cosA) => y
 */
export function loop(o) {
  const n = o.n ?? 12;
  const pf = o.pf ?? 2.2, pb = o.pb ?? 2.0;
  const pts = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const s = Math.sin(a), c = Math.cos(a);
    const front = c >= 0;
    const p = front ? pf : pb;
    const x = (o.cx ?? 0) + o.w * Math.sign(s) * Math.pow(Math.abs(s), 2 / p);
    const depth = front ? o.f : o.b;
    const z = (o.cz ?? 0) + Math.sign(c) * depth * Math.pow(Math.abs(c), 2 / p);
    const y = o.yFn ? o.yFn(a, c) : o.y;
    pts.push([x, y, z]);
  }
  return pts;
}

/**
 * Interpolate a profile table by y. Each entry: { y, ...params }. Returns the
 * params linearly interpolated at height y (clamped).
 */
export function profileAt(table, y) {
  if (y <= table[0].y) return { ...table[0] };
  if (y >= table[table.length - 1].y) return { ...table[table.length - 1] };
  for (let i = 0; i < table.length - 1; i++) {
    const a = table[i], b = table[i + 1];
    if (y >= a.y && y <= b.y) {
      const t = (y - a.y) / (b.y - a.y);
      const out = {};
      for (const k of Object.keys(a)) out[k] = typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * t : a[k];
      return out;
    }
  }
  return { ...table[table.length - 1] };
}

/**
 * Build a loft.
 * @param {Array<Array<number[]>>} loops  ordered bottom -> top, each an array of [x,y,z], same length
 * @param {object} o
 * @param {number[]} [o.bottom]   optional pole vertex [x,y,z] closing the bottom
 * @param {number[]} [o.top]      optional pole vertex closing the top
 * @param {'cylindrical'|'planar'|function} [o.uv]  uv mode; a function gets (pos, loopT, aroundT, centroid) and returns [u,v]
 * @param {function} [o.group]    (centroid) => material index (default 0)
 * @param {number[]} [o.uvRange]  for cylindrical: [u0,u1,v0,v1] to place the strip inside an atlas
 * @param {boolean} [o.flat]      flat shading instead of smooth normals
 */
export function loft(loops, o = {}) {
  const n = loops[0].length;
  const verts = []; // [x,y,z]
  const vLoop = []; // loop index (float, poles = -1 / loops.length)
  const vAround = []; // around parameter 0..1

  for (let i = 0; i < loops.length; i++) {
    for (let j = 0; j < n; j++) {
      verts.push(loops[i][j]);
      vLoop.push(i);
      vAround.push(j / n);
    }
  }
  const bottomIdx = o.bottom ? (verts.push(o.bottom), vLoop.push(-1), vAround.push(0), verts.length - 1) : -1;
  const topIdx = o.top ? (verts.push(o.top), vLoop.push(loops.length), vAround.push(0), verts.length - 1) : -1;

  // triangles as [a, b, c, uAoverride?] ; we track the "around" value per corner
  // explicitly so the seam gets u = 1 instead of wrapping to 0.
  const tris = []; // { idx:[a,b,c], around:[ua,ub,uc] }
  const id = (i, j) => i * n + (j % n);
  for (let i = 0; i < loops.length - 1; i++) {
    for (let j = 0; j < n; j++) {
      const a = id(i, j), b = id(i, j + 1), c = id(i + 1, j + 1), d = id(i + 1, j);
      const u0 = j / n, u1 = (j + 1) / n;
      tris.push({ idx: [a, b, c], around: [u0, u1, u1] });
      tris.push({ idx: [a, c, d], around: [u0, u1, u0] });
    }
  }
  if (bottomIdx >= 0) {
    for (let j = 0; j < n; j++) {
      tris.push({ idx: [bottomIdx, id(0, j + 1), id(0, j)], around: [(j + 0.5) / n, (j + 1) / n, j / n] });
    }
  }
  if (topIdx >= 0) {
    const i = loops.length - 1;
    for (let j = 0; j < n; j++) {
      tris.push({ idx: [topIdx, id(i, j), id(i, j + 1)], around: [(j + 0.5) / n, j / n, (j + 1) / n] });
    }
  }

  // smooth normals on the shared-vertex mesh
  const normals = verts.map(() => [0, 0, 0]);
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nn = new THREE.Vector3();
  const pa = new THREE.Vector3(), pb = new THREE.Vector3(), pc = new THREE.Vector3();
  for (const t of tris) {
    pa.fromArray(verts[t.idx[0]]); pb.fromArray(verts[t.idx[1]]); pc.fromArray(verts[t.idx[2]]);
    e1.subVectors(pb, pa); e2.subVectors(pc, pa); nn.crossVectors(e1, e2);
    t.fn = nn.toArray();
    for (const k of t.idx) { normals[k][0] += nn.x; normals[k][1] += nn.y; normals[k][2] += nn.z; }
  }
  for (const nrm of normals) {
    const l = Math.hypot(nrm[0], nrm[1], nrm[2]) || 1;
    nrm[0] /= l; nrm[1] /= l; nrm[2] /= l;
  }

  // bounds for planar projection
  const box = new THREE.Box3();
  for (const v of verts) box.expandByPoint(pa.fromArray(v));
  const size = box.getSize(new THREE.Vector3());

  const uvRange = o.uvRange ?? [0, 1, 0, 1];
  const loopsMax = Math.max(1, loops.length - 1 + (o.top ? 1 : 0) + (o.bottom ? 1 : 0));
  function uvFor(pos, loopIdx, around, centroid) {
    if (typeof o.uv === 'function') return o.uv(pos, loopIdx, around, centroid, box);
    if (o.uv === 'planar') {
      return [
        (pos[0] - box.min.x) / (size.x || 1),
        (pos[1] - box.min.y) / (size.y || 1),
      ];
    }
    // cylindrical: u around, v by loop height
    const lt = (loopIdx + (o.bottom ? 1 : 0)) / loopsMax;
    return [
      uvRange[0] + around * (uvRange[1] - uvRange[0]),
      uvRange[2] + lt * (uvRange[3] - uvRange[2]),
    ];
  }

  // sort triangles by group so we can emit geometry groups
  const grouped = tris.map((t) => {
    const cx = (verts[t.idx[0]][0] + verts[t.idx[1]][0] + verts[t.idx[2]][0]) / 3;
    const cy = (verts[t.idx[0]][1] + verts[t.idx[1]][1] + verts[t.idx[2]][1]) / 3;
    const cz = (verts[t.idx[0]][2] + verts[t.idx[1]][2] + verts[t.idx[2]][2]) / 3;
    t.centroid = [cx, cy, cz];
    t.group = o.group ? o.group(t.centroid) : 0;
    return t;
  });
  grouped.sort((a, b) => a.group - b.group);

  const pos = [], nor = [], uv = [];
  const geo = new THREE.BufferGeometry();
  let groupStart = 0, currentGroup = grouped.length ? grouped[0].group : 0;
  grouped.forEach((t, ti) => {
    if (t.group !== currentGroup) {
      geo.addGroup(groupStart, ti * 3 - groupStart, currentGroup);
      groupStart = ti * 3;
      currentGroup = t.group;
    }
    for (let k = 0; k < 3; k++) {
      const vi = t.idx[k];
      const v = verts[vi];
      pos.push(v[0], v[1], v[2]);
      const nrm = o.flat ? t.fn : normals[vi];
      const l = o.flat ? (Math.hypot(nrm[0], nrm[1], nrm[2]) || 1) : 1;
      nor.push(nrm[0] / l, nrm[1] / l, nrm[2] / l);
      const li = vLoop[vi] < 0 ? -1 : vLoop[vi];
      const [uu, vv] = uvFor(v, li, t.around[k], t.centroid);
      uv.push(uu, vv);
    }
  });
  geo.addGroup(groupStart, grouped.length * 3 - groupStart, currentGroup);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeBoundingSphere();
  return geo;
}

/** Convenience: loft a vertical profile table of superellipse loops. */
export function loftProfile(table, o = {}) {
  const loops = table.map((row) => loop({ n: o.n ?? 8, ...row }));
  return loft(loops, o);
}

/** Merge several geometries that use the same material (non-indexed). */
export function mergeGeometries(geos) {
  const pos = [], nor = [], uv = [];
  for (const g of geos) {
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    uv.push(...g.attributes.uv.array);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeBoundingSphere();
  return geo;
}

/** Build a geometry straight from explicit triangles: [[x,y,z],[x,y,z],[x,y,z]] with per-vertex uv via fn. */
export function trianglesGeometry(triangles, uvFn, smooth = true) {
  const pos = [], nor = [], uv = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  // smooth normals by position hashing
  const acc = new Map();
  const key = (p) => p.map((v) => v.toFixed(4)).join(',');
  for (const t of triangles) {
    a.fromArray(t[0]); b.fromArray(t[1]); c.fromArray(t[2]);
    n.crossVectors(b.clone().sub(a), c.clone().sub(a));
    for (const p of t) {
      const k = key(p);
      const e = acc.get(k) || [0, 0, 0];
      e[0] += n.x; e[1] += n.y; e[2] += n.z;
      acc.set(k, e);
    }
  }
  for (const t of triangles) {
    a.fromArray(t[0]); b.fromArray(t[1]); c.fromArray(t[2]);
    n.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
    for (const p of t) {
      pos.push(p[0], p[1], p[2]);
      if (smooth) {
        const e = acc.get(key(p));
        const l = Math.hypot(e[0], e[1], e[2]) || 1;
        nor.push(e[0] / l, e[1] / l, e[2] / l);
      } else nor.push(n.x, n.y, n.z);
      const [uu, vv] = uvFn(p);
      uv.push(uu, vv);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeBoundingSphere();
  return geo;
}
