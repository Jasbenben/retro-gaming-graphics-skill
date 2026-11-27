// Retro Gaming Graphics starter: a small chantry room, four box-modelled characters with
// painted faces, torches, crystals and fog, rendered with switchable PS1 / N64 / PS2 / modern
// looks. Replace buildRoom() and the cast with your game; keep src/retro/ as the style.
import * as THREE from 'three';
import { RetroMaterial, RetroPipeline, VIDEO_PRESETS, shared, lights, setFog, setSun, updateSunForCamera } from './retro/engine/retro.js';
import { applyTextureFilter } from './retro/engine/paint.js';
import { loftProfile } from './retro/engine/mesh.js';
import { makeSprite } from './retro/engine/sprites.js';
import { buildHumanoid, animateHumanoid } from './retro/entities/humanoid.js';
import { CHARACTERS } from './retro/entities/characters.js';
import { chantryTheme } from './retro/world/themes/chantry.js';
import { propTextures as P } from './retro/world/themes/props.js';

// --- renderer + retro pipeline -------------------------------------------------
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1); // the retro pipeline renders low-res on purpose
app.appendChild(renderer.domElement);
const pipeline = new RetroPipeline(renderer);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 80);

// --- the look: one call switches every era-specific setting --------------------
export function applyPreset(name) {
  const p = VIDEO_PRESETS[name] || VIDEO_PRESETS.ps2;
  pipeline.height = p.resolution;            // internal lines (0 = full resolution)
  pipeline.soft = p.soft;                    // CRT-soft upscale vs crisp pixels
  pipeline.resize();
  pipeline.setDither(p.dither, 5);           // 15-bit colour + 4x4 Bayer dither (PS1)
  pipeline.setScanlines(p.scanlines ? 1 : 0);
  applyTextureFilter(p.filter);              // nearest / N64 3-point / bilinear+mips / trilinear
  shared.uFilter.value = p.filter === 'n64' ? 1 : 0;
  shared.uGouraud.value = p.gouraud ? 1 : 0; // per-vertex lighting
  shared.uSnap.value = p.snap ? 1 : 0;       // PS1 vertex snapping (wobble)
  shared.uAffine.value = p.affine ? 1 : 0;   // PS1 affine texture warp
  document.querySelectorAll('#ui button').forEach((b) => b.classList.toggle('on', b.dataset.p === name));
}

// --- the room ------------------------------------------------------------------
function buildRoom() {
  const tex = chantryTheme.load();
  const W = 14, D = 14, H = 4.2;
  const floorMat = RetroMaterial({ map: tex.floor, repeat: [W / 2, D / 2] });
  const wallMat = RetroMaterial({ map: tex.wall, repeat: [W / 2, H / 2] });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D, 14, 14), floorMat); // subdivided: Gouraud + fog need vertices
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  for (const [x, z, ry] of [[0, -D / 2, 0], [0, D / 2, Math.PI], [-W / 2, 0, Math.PI / 2], [W / 2, 0, -Math.PI / 2]]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 14, 4), wallMat);
    wall.position.set(x, H / 2, z); wall.rotation.y = ry; scene.add(wall);
  }
  const pillarGeo = loftProfile([{ y: 0, w: 0.42, f: 0.42, b: 0.42, pf: 3, pb: 3 }, { y: 0.3, w: 0.3, f: 0.3, b: 0.3 }, { y: H - 0.3, w: 0.3, f: 0.3, b: 0.3 }, { y: H, w: 0.44, f: 0.44, b: 0.44, pf: 3, pb: 3 }], { n: 8, uv: 'cylindrical', uvRange: [0, 2, 0, 1] });
  const pillarMat = RetroMaterial({ map: tex.pillar });
  for (const [x, z] of [[-4, -4], [4, -4], [-4, 3], [4, 3]]) { const m = new THREE.Mesh(pillarGeo, pillarMat); m.position.set(x, 0, z); scene.add(m); }
  // torches: a flame sprite + a vertex point light that flickers
  for (const [x, z] of [[-6.8, -3], [6.8, -3], [-6.8, 3], [6.8, 3], [0, -6.8]]) {
    const f = makeSprite(0xffa040, 0.7, 0.95); f.position.set(x, 2.3, z); scene.add(f);
    lights.add({ pos: new THREE.Vector3(x, 2.3, z), color: 0xffa040, range: 7, intensity: 1.1, flicker: 0.3 });
  }
  // crystals: emissive, with a cold light
  const cryMat = RetroMaterial({ map: P.crystal('#9a60ff'), emissive: 0.6 });
  for (const [x, z] of [[-3, -5.5], [3, -5.5]]) {
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), cryMat); c.position.set(x, 0.6, z); c.scale.y = 1.8; scene.add(c);
    lights.add({ pos: new THREE.Vector3(x, 1, z), color: 0x9a60ff, range: 5, intensity: 0.8, flicker: 0.1 });
  }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.1), RetroMaterial({ map: P.glass('violet'), emissive: 0.8, alphaTest: 0.5 }));
  glass.position.set(0, 2.2, -D / 2 + 0.02); scene.add(glass);
  setFog(chantryTheme.fog.color, 7, 22);
  setSun(chantryTheme.ambient, chantryTheme.sun.dir0, chantryTheme.sun.color0, chantryTheme.sun.dir1, chantryTheme.sun.color1);
  scene.background = new THREE.Color(chantryTheme.fog.color);
}

// --- the cast: four box-modelled characters with painted faces -------------------
const cast = ['acolyte', 'reeve', 'cartographer', 'oracle'].map((id, i) => {
  const h = buildHumanoid(CHARACTERS[id].spec);
  h.root.position.set((i - 1.5) * 1.3, 0, 0);
  scene.add(h.root);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.set(h.root.position.x, 0.01, 0); scene.add(blob); // PS2-era blob shadow
  return { h, t: i * 0.7 };
});
buildRoom();

// --- UI + input -----------------------------------------------------------------
const ui = document.getElementById('ui');
for (const [id, label] of [['ps1', 'PS1'], ['n64', 'N64'], ['ps2', 'PS2'], ['modern', 'Modern']]) {
  const b = document.createElement('button'); b.textContent = label; b.dataset.p = id; b.onclick = () => applyPreset(id); ui.appendChild(b);
}
let walking = false, yaw = 0.35, pitch = 0.12, dist = 5.2, drag = null;
addEventListener('keydown', (e) => { const k = { Digit1: 'ps1', Digit2: 'n64', Digit3: 'ps2', Digit4: 'modern' }[e.code]; if (k) applyPreset(k); if (e.code === 'Space') walking = !walking; });
renderer.domElement.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', () => { drag = null; });
addEventListener('pointermove', (e) => { if (!drag) return; yaw -= (e.clientX - drag.x) * 0.005; pitch = Math.max(-0.2, Math.min(0.8, pitch + (e.clientY - drag.y) * 0.004)); drag = { x: e.clientX, y: e.clientY }; });
addEventListener('wheel', (e) => { dist = Math.max(2, Math.min(10, dist + Math.sign(e.deltaY) * 0.4)); });
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); pipeline.resize(); }
addEventListener('resize', resize); resize();
applyPreset(new URLSearchParams(location.search).get('preset') || 'ps2');

// --- loop -------------------------------------------------------------------------
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!drag) yaw += dt * 0.08;
  camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, 1.3 + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
  camera.lookAt(0, 1.05, 0);
  camera.updateMatrixWorld();
  updateSunForCamera(camera);              // directional lights are in view space
  for (const c of cast) { c.t += dt; animateHumanoid(c.h.parts, walking ? 'walk' : 'idle', c.t); }
  lights.update(dt, camera, new THREE.Vector3(0, 1, 0)); // feed the 8 nearest point lights
  pipeline.render(scene, camera);
});
