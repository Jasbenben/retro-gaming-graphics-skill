// Retro (PS1 / N64 / PS2) rendering for three.js (WebGL).
//
//  RetroMaterial  – ShaderMaterial: per-vertex (Gouraud) lighting with ambient,
//                   2 directional lights and up to 8 vertex point lights (PS2
//                   torches / spell glow), optional vertex colours (baked AO),
//                   emissive term, PS1 vertex snapping, affine UVs, N64 3-point
//                   filtering, per-vertex fog.
//  RetroPipeline  – low-res render target + blit with dither / scanlines.
//  lights         – point-light manager that feeds the 8 nearest lights.
//
// All lighting is "gamma space" on raw 8-bit texture values like the hardware.

import * as THREE from 'three';

export const MAX_POINT = 8;

export const shared = {
  uResolution: { value: new THREE.Vector2(640, 448) },
  uSnap: { value: 0 },
  uSnapScale: { value: 1 },
  uAffine: { value: 0 },
  uGouraud: { value: 1 },
  uFilter: { value: 0 },
  uFogOn: { value: 1 },
  uExposure: { value: 1.3 }, // a global brightness knob: the chantry should read, not just loom
  uFogNear: { value: 6 },
  uFogFar: { value: 22 },
  uFogColor: { value: new THREE.Color(0x0a0c18) },
  uAmbient: { value: new THREE.Color(0x3a4060) },
  uLightDir0: { value: new THREE.Vector3(0.5, 0.8, 0.6) },
  uLightColor0: { value: new THREE.Color(0x8090b0) },
  uLightDir1: { value: new THREE.Vector3(-0.6, 0.2, -0.4) },
  uLightColor1: { value: new THREE.Color(0x202838) },
  uPointCount: { value: 0 },
  uPointPos: { value: Array.from({ length: MAX_POINT }, () => new THREE.Vector3()) },
  uPointColor: { value: Array.from({ length: MAX_POINT }, () => new THREE.Color()) },
  uPointRange: { value: new Float32Array(MAX_POINT) },
};

const vertexShader = /* glsl */ `
uniform vec2 uResolution;
uniform float uSnap;
uniform float uSnapScale;
uniform vec3 uAmbient;
uniform vec3 uLightDir0;
uniform vec3 uLightColor0;
uniform vec3 uLightDir1;
uniform vec3 uLightColor1;
uniform int uPointCount;
uniform vec3 uPointPos[${MAX_POINT}];
uniform vec3 uPointColor[${MAX_POINT}];
uniform float uPointRange[${MAX_POINT}];
uniform float uFogNear;
uniform float uFogFar;
uniform vec2 uMapRepeat;
uniform vec2 uMapOffset;
uniform float uLightScale;

#ifdef USE_VCOLOR
attribute vec3 color;
#endif

varying vec2 vUv;
varying vec3 vUvA;
varying vec3 vLight;
varying float vFog;
varying vec3 vNormalV;
varying vec3 vColorV;

vec3 computeLight(vec3 n, vec3 p) {
  vec3 l = uAmbient
    + uLightColor0 * max(dot(n, normalize(uLightDir0)), 0.0)
    + uLightColor1 * max(dot(n, normalize(uLightDir1)), 0.0);
  for (int i = 0; i < ${MAX_POINT}; i++) {
    if (i >= uPointCount) break;
    vec3 d = uPointPos[i] - p;
    float dist = length(d);
    float att = clamp(1.0 - dist / uPointRange[i], 0.0, 1.0);
    att *= att;
    // PS2-style: a soft wrap term so surfaces facing away still catch a halo
    float ndl = 0.35 + 0.65 * max(dot(n, d / max(dist, 0.001)), 0.0);
    l += uPointColor[i] * att * ndl;
  }
  return l * uLightScale;
}

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vec4 pos = projectionMatrix * mvPosition;
  if (uSnap > 0.5) {
    vec2 grid = uResolution * 0.5 / uSnapScale;
    vec3 ndc = pos.xyz / pos.w;
    ndc.xy = floor(ndc.xy * grid + 0.5) / grid;
    pos.xyz = ndc * pos.w;
  }
  gl_Position = pos;
  vec2 uvT = uv * uMapRepeat + uMapOffset;
  vUv = uvT;
  vUvA = vec3(uvT * pos.w, pos.w);
  vec3 n = normalize(normalMatrix * normal);
  vNormalV = n;
  vLight = computeLight(n, mvPosition.xyz);
  float depth = -mvPosition.z;
  vFog = clamp((depth - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
  #ifdef USE_VCOLOR
  vColorV = color;
  #else
  vColorV = vec3(1.0);
  #endif
}
`;

const fragmentShader = /* glsl */ `
precision highp float;
uniform sampler2D map;
uniform vec2 uMapSize;
uniform vec3 uColor;
uniform float uEmissive;
uniform float uAffine;
uniform float uGouraud;
uniform int uFilter;
uniform float uFogOn;
uniform float uExposure;
uniform vec3 uFogColor;
uniform float uAlphaTest;
uniform float uOpacity;
uniform vec3 uAmbient;
uniform vec3 uLightDir0;
uniform vec3 uLightColor0;
uniform vec3 uLightDir1;
uniform vec3 uLightColor1;
uniform float uLightScale;

varying vec2 vUv;
varying vec3 vUvA;
varying vec3 vLight;
varying float vFog;
varying vec3 vNormalV;
varying vec3 vColorV;

vec4 sample3Point(sampler2D tex, vec2 uv) {
  vec2 texel = 1.0 / uMapSize;
  vec2 p = uv * uMapSize - 0.5;
  vec2 f = fract(p);
  vec2 b = (floor(p) + 0.5) * texel;
  vec4 c00 = texture2D(tex, b);
  vec4 c10 = texture2D(tex, b + vec2(texel.x, 0.0));
  vec4 c01 = texture2D(tex, b + vec2(0.0, texel.y));
  vec4 c11 = texture2D(tex, b + texel);
  if (f.x + f.y < 1.0) return c00 + f.x * (c10 - c00) + f.y * (c01 - c00);
  return c11 + (1.0 - f.x) * (c01 - c11) + (1.0 - f.y) * (c10 - c11);
}

void main() {
  vec2 uv = uAffine > 0.5 ? vUvA.xy / vUvA.z : vUv;
  vec4 tex = (uFilter == 1) ? sample3Point(map, uv) : texture2D(map, uv);
  if (tex.a < uAlphaTest) discard;
  vec3 light = vLight;
  if (uGouraud < 0.5) {
    vec3 n = normalize(vNormalV);
    light = (uAmbient
      + uLightColor0 * max(dot(n, normalize(uLightDir0)), 0.0)
      + uLightColor1 * max(dot(n, normalize(uLightDir1)), 0.0)) * uLightScale
      + (vLight - (uAmbient + uLightColor0 * max(dot(n, normalize(uLightDir0)), 0.0) + uLightColor1 * max(dot(n, normalize(uLightDir1)), 0.0)) * uLightScale);
  }
  light = max(light * uExposure, vec3(uEmissive));
  vec3 col = tex.rgb * uColor * vColorV * light;
  col = mix(col, uFogColor, vFog * uFogOn * (1.0 - uEmissive * 0.5));
  gl_FragColor = vec4(col, tex.a * uOpacity);
}
`;

export const allRetroMaterials = new Set();

/**
 * @param {object} opts  { map, color, repeat, offset, alphaTest, side, transparent,
 *                         vertexColors, emissive, opacity, lightScale, name }
 */
export function RetroMaterial(opts = {}) {
  const map = opts.map;
  const w = map?.image?.width ?? 64;
  const h = map?.image?.height ?? 64;
  const rep = opts.repeat ?? [1, 1];
  const off = opts.offset ?? [0, 0];
  const mat = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      ...shared,
      map: { value: map },
      uMapSize: { value: new THREE.Vector2(w, h) },
      uMapRepeat: { value: new THREE.Vector2(rep[0], rep[1]) },
      uMapOffset: { value: new THREE.Vector2(off[0], off[1]) },
      uColor: { value: new THREE.Color(opts.color ?? 0xffffff) },
      uEmissive: { value: opts.emissive ?? 0 },
      uOpacity: { value: opts.opacity ?? 1 },
      uLightScale: { value: opts.lightScale ?? 1 },
      uAlphaTest: { value: opts.alphaTest ?? 0 },
    },
    defines: opts.vertexColors ? { USE_VCOLOR: 1 } : {},
    side: opts.side ?? THREE.FrontSide,
    transparent: !!opts.transparent,
    depthWrite: opts.depthWrite ?? true,
  });
  mat.name = opts.name || 'RetroMaterial';
  allRetroMaterials.add(mat);
  return mat;
}

export function disposeRetroMaterial(mat) {
  allRetroMaterials.delete(mat);
  mat.dispose();
}

// ---------------------------------------------------------------------------
// Point lights: static torches + short-lived flashes. Each frame the 8 lights
// nearest to the focus point are uploaded (in view space).
// ---------------------------------------------------------------------------
class LightManager {
  constructor() {
    this.lights = [];
    this._tmp = new THREE.Vector3();
  }
  clear() { this.lights.length = 0; }
  /** @returns the light object (mutate .pos / .color / .range / .intensity) */
  add({ pos, color, range = 6, intensity = 1, life = Infinity, flicker = 0 }) {
    const l = { pos: pos.clone(), color: new THREE.Color(color), range, intensity, life, age: 0, flicker, seed: Math.random() * 100 };
    this.lights.push(l);
    return l;
  }
  remove(l) { const i = this.lights.indexOf(l); if (i >= 0) this.lights.splice(i, 1); }
  flash(pos, color, range, intensity, life) { return this.add({ pos, color, range, intensity, life }); }
  update(dt, camera, focus) {
    const t = performance.now() * 0.001;
    for (let i = this.lights.length - 1; i >= 0; i--) {
      const l = this.lights[i];
      l.age += dt;
      if (l.age >= l.life) this.lights.splice(i, 1);
    }
    // pick nearest to focus
    const sorted = this.lights
      .map((l) => ({ l, d: l.pos.distanceToSquared(focus) }))
      .filter((e) => e.d < (e.l.range + 14) * (e.l.range + 14))
      .sort((a, b) => a.d - b.d)
      .slice(0, MAX_POINT);
    shared.uPointCount.value = sorted.length;
    for (let i = 0; i < sorted.length; i++) {
      const l = sorted[i].l;
      this._tmp.copy(l.pos).applyMatrix4(camera.matrixWorldInverse);
      shared.uPointPos.value[i].copy(this._tmp);
      let k = l.intensity;
      if (l.life !== Infinity) k *= Math.max(0, 1 - l.age / l.life);
      if (l.flicker > 0) k *= 1 - l.flicker * (0.5 + 0.5 * Math.sin(t * 13 + l.seed) * Math.sin(t * 7.3 + l.seed * 2));
      shared.uPointColor.value[i].copy(l.color).multiplyScalar(k);
      shared.uPointRange.value[i] = l.range;
    }
  }
}
export const lights = new LightManager();

// ---------------------------------------------------------------------------
// Post pipeline
// ---------------------------------------------------------------------------
const postVertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const postFragment = /* glsl */ `
precision highp float;
uniform sampler2D tDiffuse;
uniform vec2 uResolution;
uniform float uDither;
uniform float uColorBits;
uniform float uScanlines;
uniform float uVignette;
uniform vec3 uFlash;
varying vec2 vUv;
float bayer2(vec2 p) {
  p = mod(floor(p), 2.0);
  return p.x < 0.5 ? (p.y < 0.5 ? 0.0 : 3.0) : (p.y < 0.5 ? 2.0 : 1.0);
}
float bayer4(vec2 p) { return bayer2(p) * 4.0 + bayer2(floor(p / 2.0)); }
void main() {
  vec3 col = texture2D(tDiffuse, vUv).rgb;
  if (uColorBits < 7.5) {
    float levels = pow(2.0, uColorBits) - 1.0;
    vec2 pix = floor(vUv * uResolution);
    float t = ((bayer4(pix) + 0.5) / 16.0 - 0.5) * uDither;
    col = floor(col * levels + t + 0.5) / levels;
  }
  if (uScanlines > 0.0) {
    float line = mod(floor(vUv.y * uResolution.y * 2.0), 2.0);
    col *= 1.0 - uScanlines * 0.35 * line;
  }
  // damage vignette (red) + screen flash
  vec2 c = vUv - 0.5;
  float v = smoothstep(0.25, 0.75, dot(c, c) * 2.2);
  col = mix(col, vec3(0.55, 0.02, 0.02), v * uVignette);
  col += uFlash;
  gl_FragColor = vec4(col, 1.0);
}
`;

export class RetroPipeline {
  constructor(renderer) {
    this.renderer = renderer;
    this.height = 448;
    this.soft = true;
    this.rt = null;
    this.postMat = new THREE.ShaderMaterial({
      vertexShader: postVertex,
      fragmentShader: postFragment,
      uniforms: {
        tDiffuse: { value: null },
        uResolution: { value: new THREE.Vector2(640, 448) },
        uDither: { value: 0 },
        uColorBits: { value: 8 },
        uScanlines: { value: 0 },
        uVignette: { value: 0 },
        uFlash: { value: new THREE.Color(0, 0, 0) },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.quadScene = new THREE.Scene();
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMat));
    this.resize();
  }
  get internalSize() {
    const size = this.renderer.getSize(new THREE.Vector2());
    if (!(size.x > 0) || !(size.y > 0)) size.set(window.innerWidth || 640, window.innerHeight || 480);
    if (this.height === 0) return { w: Math.max(16, Math.round(size.x)), h: Math.max(16, Math.round(size.y)) };
    const aspect = size.x / size.y;
    return { w: Math.max(16, Math.round(this.height * aspect)), h: this.height };
  }
  resize() {
    const { w, h } = this.internalSize;
    if (this.rt) this.rt.dispose();
    const filter = this.soft ? THREE.LinearFilter : THREE.NearestFilter;
    this.rt = new THREE.WebGLRenderTarget(w, h, { minFilter: filter, magFilter: filter, depthBuffer: true, stencilBuffer: false, generateMipmaps: false });
    this.postMat.uniforms.tDiffuse.value = this.rt.texture;
    this.postMat.uniforms.uResolution.value.set(w, h);
    shared.uResolution.value.set(w, h);
  }
  setDither(on, bits = 5) {
    this.postMat.uniforms.uDither.value = on ? 1 : 0;
    this.postMat.uniforms.uColorBits.value = on ? bits : 8;
  }
  setScanlines(s) { this.postMat.uniforms.uScanlines.value = s; }
  setVignette(v) { this.postMat.uniforms.uVignette.value = v; }
  setFlash(r, g, b) { this.postMat.uniforms.uFlash.value.setRGB(r, g, b); }
  /** overlayScene/overlayCamera: a first-person viewmodel drawn after the world with cleared depth */
  render(scene, camera, overlayScene = null, overlayCamera = null) {
    const r = this.renderer;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(scene, camera);
    if (overlayScene && overlayCamera) {
      r.autoClear = false;
      r.clearDepth();
      r.render(overlayScene, overlayCamera);
      r.autoClear = true;
    }
    r.setRenderTarget(null);
    r.render(this.quadScene, this.quadCam);
  }
}

/** Apply a video preset to the pipeline and shared uniforms. */
export const VIDEO_PRESETS = {
  ps2: { resolution: 448, soft: true, filter: 'bilinear-mip', gouraud: true, snap: false, affine: false, dither: false, scanlines: false },
  ps1: { resolution: 240, soft: false, filter: 'nearest', gouraud: true, snap: true, affine: true, dither: true, scanlines: false },
  n64: { resolution: 240, soft: true, filter: 'n64', gouraud: true, snap: false, affine: false, dither: false, scanlines: false },
  modern: { resolution: 0, soft: false, filter: 'trilinear', gouraud: false, snap: false, affine: false, dither: false, scanlines: false },
};

export function setFog(color, near, far) {
  shared.uFogColor.value.set(color);
  shared.uFogNear.value = near;
  shared.uFogFar.value = far;
}

export function setSun(ambient, dir0, color0, dir1, color1) {
  shared.uAmbient.value.set(ambient);
  shared.uLightColor0.value.set(color0);
  shared.uLightColor1.value.set(color1);
  setSun.dir0 = new THREE.Vector3(...dir0).normalize();
  setSun.dir1 = new THREE.Vector3(...dir1).normalize();
}
setSun.dir0 = new THREE.Vector3(0.5, 0.8, 0.6).normalize();
setSun.dir1 = new THREE.Vector3(-0.6, 0.2, -0.4).normalize();
const _tmpDir = new THREE.Vector3();
export function updateSunForCamera(camera) {
  _tmpDir.copy(setSun.dir0).transformDirection(camera.matrixWorldInverse);
  shared.uLightDir0.value.copy(_tmpDir);
  _tmpDir.copy(setSun.dir1).transformDirection(camera.matrixWorldInverse);
  shared.uLightDir1.value.copy(_tmpDir);
}
