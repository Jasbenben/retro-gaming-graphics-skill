# Renderer internals and tuning

## `shared` uniforms (one set for every RetroMaterial)
`uResolution` (internal size), `uSnap` (PS1 snapping 0/1), `uAffine` (0/1), `uGouraud` (0 = per-pixel
for the modern preset), `uFilter` (1 = N64 3-point), `uFogOn/Near/Far/Color`, `uAmbient`,
`uLightDir0/1` + `uLightColor0/1` (view space: call `updateSunForCamera(camera)` each frame),
`uPointCount/Pos/Color/Range` (filled by `lights.update`), `uExposure` (global brightness, 1.0–1.4).

## `RetroMaterial(opts)`
`map`, `color`, `repeat: [x, y]`, `offset`, `alphaTest`, `side`, `transparent`, `opacity`,
`vertexColors` (baked AO), `emissive` (0–1, floor on lighting; also resists fog), `lightScale`
(boost for first-person viewmodels drawn in their own scene), `depthWrite`, `name`.
Material uniforms: `uMap`, `uColor` (tint; flash white/red on hit), `uEmissive`.

## `RetroPipeline(renderer)`
`height` (0 = full res), `soft` (linear vs nearest upscale), `resize()`, `setDither(on, bits)`,
`setScanlines(0..1)`, `setVignette(0..1)` (damage), `setFlash(r,g,b)` (screen flashes),
`render(scene, camera, overlayScene?, overlayCamera?)`, `internalSize`.

## `lights`
`add({ pos, color, range, intensity, flicker, life })` returns a light you can move;
`flash(pos, color, range, intensity, life)` for muzzle flashes and explosions; `remove(l)`;
`clear()`; `update(dt, camera, focus)` picks the 8 nearest to `focus` each frame.

## Presets
| | resolution | soft | filter | snap | affine | dither |
| --- | --- | --- | --- | --- | --- | --- |
| ps1 | 240 | no | nearest | yes | yes | yes |
| n64 | 240 | yes | n64 | no | no | no |
| ps2 | 448 | yes | bilinear-mip | no | no | no |
| modern | full | no | trilinear | no | no | no |
Add your own: e.g. `dreamcast: { resolution: 480, soft: true, filter: 'bilinear', gouraud: true }`.

## Performance
Cheap by design: low-res target, vertex lighting, 8 lights max. On phones keep `height` ≤ 480,
`setPixelRatio(1)`, and drop `height` when the frame rate falls.
