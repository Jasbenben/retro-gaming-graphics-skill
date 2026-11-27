// Billboard sprites + a small particle system (THREE.Points) for sparks, ash,
// aura motes, tracers. Additive, unlit, raw colours.
import * as THREE from 'three';
import { glowSprite } from './paint.js';

let glowTex = null;
export function getGlowTexture() {
  if (!glowTex) glowTex = glowSprite(32);
  return glowTex;
}

/** A simple additive billboard. */
export function makeSprite(color, size = 1, opacity = 1, texture = null) {
  const mat = new THREE.SpriteMaterial({
    map: texture || getGlowTexture(),
    color: new THREE.Color(color),
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.set(size, size, 1);
  return s;
}

const particleVertex = /* glsl */ `
attribute float size;
attribute vec3 pcolor;
attribute float alpha;
varying vec3 vColor;
varying float vAlpha;
uniform float uScale;
void main() {
  vColor = pcolor;
  vAlpha = alpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size * uScale / max(-mv.z, 0.3);
  gl_Position = projectionMatrix * mv;
}
`;
const particleFragment = /* glsl */ `
precision mediump float;
uniform sampler2D map;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec4 t = texture2D(map, gl_PointCoord);
  gl_FragColor = vec4(vColor * t.a * vAlpha, t.a * vAlpha);
}
`;

export class Particles {
  constructor(max = 2000) {
    this.max = max;
    this.count = 0;
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max);
    this.alpha = new Float32Array(max);
    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.grav = new Float32Array(max);
    this.shrink = new Float32Array(max);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('pcolor', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: particleVertex,
      fragmentShader: particleFragment,
      uniforms: { map: { value: getGlowTexture() }, uScale: { value: 300 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.geo.setDrawRange(0, 0);
    this._c = new THREE.Color();
  }
  setResolutionHeight(h) { this.mat.uniforms.uScale.value = h * 0.7; }
  emit(n, opts) {
    const { pos, color, size = 0.3, life = 0.6, speed = 2, spread = 1, dir = null, gravity = 0, shrink = 1, alpha = 1 } = opts;
    for (let k = 0; k < n; k++) {
      if (this.count >= this.max) return;
      const i = this.count++;
      this.pos[i * 3] = pos.x; this.pos[i * 3 + 1] = pos.y; this.pos[i * 3 + 2] = pos.z;
      const c = this._c.set(Array.isArray(color) ? color[Math.floor(Math.random() * color.length)] : color);
      this.col[i * 3] = c.r; this.col[i * 3 + 1] = c.g; this.col[i * 3 + 2] = c.b;
      this.size[i] = size * (0.7 + Math.random() * 0.6);
      this.alpha[i] = alpha;
      let vx = (Math.random() - 0.5) * 2, vy = (Math.random() - 0.5) * 2, vz = (Math.random() - 0.5) * 2;
      const l = Math.hypot(vx, vy, vz) || 1;
      vx /= l; vy /= l; vz /= l;
      if (dir) { vx = dir.x + vx * spread; vy = dir.y + vy * spread; vz = dir.z + vz * spread; }
      const s = speed * (0.5 + Math.random());
      this.vel[i * 3] = vx * s; this.vel[i * 3 + 1] = vy * s; this.vel[i * 3 + 2] = vz * s;
      this.life[i] = this.maxLife[i] = life * (0.6 + Math.random() * 0.8);
      this.grav[i] = gravity;
      this.shrink[i] = shrink;
    }
  }
  update(dt) {
    for (let i = this.count - 1; i >= 0; i--) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        // swap with last
        const j = --this.count;
        if (i !== j) {
          for (let k = 0; k < 3; k++) { this.pos[i * 3 + k] = this.pos[j * 3 + k]; this.col[i * 3 + k] = this.col[j * 3 + k]; this.vel[i * 3 + k] = this.vel[j * 3 + k]; }
          this.size[i] = this.size[j]; this.alpha[i] = this.alpha[j]; this.life[i] = this.life[j]; this.maxLife[i] = this.maxLife[j]; this.grav[i] = this.grav[j]; this.shrink[i] = this.shrink[j];
        }
        continue;
      }
      this.vel[i * 3 + 1] -= this.grav[i] * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      const t = this.life[i] / this.maxLife[i];
      this.alpha[i] = Math.min(1, t * 2);
      if (this.shrink[i]) this.size[i] *= 1 - dt * this.shrink[i] * 0.8;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.pcolor.needsUpdate = true;
    this.geo.attributes.size.needsUpdate = true;
    this.geo.attributes.alpha.needsUpdate = true;
    this.geo.setDrawRange(0, this.count);
  }
  clear() { this.count = 0; this.geo.setDrawRange(0, 0); }
}

/** Short-lived line tracers (bullets, beams). */
export class Tracers {
  constructor(max = 64) {
    this.max = max;
    this.items = [];
    this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 6);
    this.col = new Float32Array(max * 6);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.lines = new THREE.LineSegments(this.geo, this.mat);
    this.lines.frustumCulled = false;
    this.geo.setDrawRange(0, 0);
    this._c = new THREE.Color();
  }
  add(a, b, color, life = 0.08) {
    if (this.items.length >= this.max) this.items.shift();
    this.items.push({ a: a.clone(), b: b.clone(), color: new THREE.Color(color), life, max: life });
  }
  update(dt) {
    let n = 0;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const t = this.items[i];
      t.life -= dt;
      if (t.life <= 0) { this.items.splice(i, 1); continue; }
    }
    for (const t of this.items) {
      const k = t.life / t.max;
      this.pos.set([t.a.x, t.a.y, t.a.z, t.b.x, t.b.y, t.b.z], n * 6);
      this._c.copy(t.color).multiplyScalar(k);
      this.col.set([this._c.r, this._c.g, this._c.b, this._c.r, this._c.g, this._c.b], n * 6);
      n++;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
    this.geo.setDrawRange(0, n * 2);
  }
  clear() { this.items.length = 0; this.geo.setDrawRange(0, 0); }
}
