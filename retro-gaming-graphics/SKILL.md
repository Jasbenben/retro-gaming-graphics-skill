---
name: retro-gaming-graphics
description: Make three.js / WebGL games look like real PS1, N64 or PS2 games — low internal resolution, per-vertex (Gouraud) lighting, tiny hand-painted textures with era-correct filtering (PS1 nearest, N64 3-point, PS2 bilinear), PS1 vertex wobble and affine texture warp, 15-bit dither, vertex fog, blob shadows, and characters built the old way (box-modelled heads with a painted, front-projected face, never a sphere with eyes). Ships a drop-in renderer (RetroMaterial + RetroPipeline + one-call console presets), a loft-based low-poly modelling kit, a canvas texture painter, a humanoid builder with walk/run/idle poses, and a runnable starter. Use whenever the user wants a retro, low-poly, PS1/PSX, N64, PS2, Y2K, early-3D or "old console" look, wants a modern scene to look like 1996–2004, or wants characters/textures that match that era, even if they don't name a console.
---

# Retro Gaming Graphics (PS1 / N64 / PS2 for three.js)

The retro look is not a filter. It is a short list of **hardware constraints**. Reproduce the
constraints and the look appears by itself; skip one and the scene reads as "modern low-poly".

| Constraint | PS1 | N64 | PS2 |
| --- | --- | --- | --- |
| Internal resolution | 240 lines | 240 lines | 448 lines |
| Texture filter | nearest (crunchy) | 3-point bilinear (smeared) | bilinear + mipmaps (soft) |
| Textures | 32–128 px, posterised | 32–64 px | 64–256 px |
| Lighting | per-vertex (Gouraud) | per-vertex | per-vertex, 1–3 lights + a few point lights |
| Vertex precision | snapped to the pixel grid (wobble) | sub-pixel | sub-pixel |
| Perspective-correct UVs | no (affine warp) | yes | yes |
| Colour | 15-bit + 4×4 dither | 16-bit | 24/32-bit |
| Fog | short, hides draw distance | yes | yes |
| Characters | 300–800 tris | 500–1500 | 1500–4000 |

`references/look-bible.md` explains each row and why it matters.

## Start from the starter

`assets/starter/` runs on its own: a chantry room, four characters, torches, crystals, fog,
and buttons/keys 1–4 for **PS1 / N64 / PS2 / modern**.

1. Copy `assets/starter/` into the project. `npm install`, `npm run dev` → http://127.0.0.1:5190.
2. Check the four presets switch the look. Then replace `buildRoom()` and the `cast` in
   `src/main.js` with the game. Leave `src/retro/` alone unless deliberately changing the style.

To retrofit an **existing** three.js game: copy `src/retro/`, then do the four steps below.

## The four steps (existing game)

1. **Render through `RetroPipeline`.** `renderer.setPixelRatio(1)`, `antialias: false`, then
   `pipeline.render(scene, camera)` instead of `renderer.render`. It draws into a low-res target
   and upscales (soft for CRT, nearest for pixels), with optional dither and scanlines.
   First-person weapons go in as `pipeline.render(scene, camera, viewmodelScene, viewmodelCamera)`.
2. **Every surface uses `RetroMaterial`** (`{ map, color, repeat, emissive, vertexColors, alphaTest }`).
   It does Gouraud lighting in the vertex shader from `shared` uniforms: ambient, two directional
   lights (call `setSun(...)` once and `updateSunForCamera(camera)` every frame) and the 8 nearest
   point lights (`lights.add({ pos, color, range, intensity, flicker })`, then
   `lights.update(dt, camera, focus)` every frame). No PBR, no tone mapping, no shadow maps.
   For imported GLTF: traverse and swap each mesh's material for `RetroMaterial({ map: oldMap })`.
3. **Fog to a flat colour** with `setFog(color, near, far)` and the same colour as `scene.background`.
   Keep `far` short (20–35 units indoors). Fog is per-vertex, so big flat surfaces need subdivisions.
4. **One preset call** switches the era (`applyPreset('ps1' | 'n64' | 'ps2' | 'modern')` in the
   starter's `main.js`): resolution, upscale softness, texture filter, dither, snapping, affine UVs.

## Characters: build them the way the old games did

Never a sphere with a face texture. `buildHumanoid(spec)` (in `src/retro/entities/humanoid.js`) does it right:

- **Head**: a skull lofted from horizontal loops (jaw, mouth, cheekbones, eye line, brow, crown),
  flatter at the front, a small modelled nose wedge, ear flaps. ~250 tris.
- **Face**: painted as a flat **front-view portrait** on a 128 px canvas (`skins.faceTexture`) and
  **front-projected** onto the face loops; the sides and back use a plain skin/hair strip. Big
  simple features (large eyes, strong brows, a dark mouth line) — subtle realism turns to mud.
- **Hair/helmets/hoods** are separate shells on the skull. Bodies are tapered lofted sections
  (chest → shoulders → waist, thigh → knee → calf), mitten hands, lofted shoes, a blob shadow.
- Spec fields: `head` (`face`/`helm`/`skull`), `hair`, `hood`, `torso` (`jacket`/`robe`/`armor`),
  `legs`, `pauldrons`, `accessories` (`crest`, `visor`, `crown`, `cape`, `cables`, `lantern`, `chains`),
  `scale`, and per-part texture colours. `CHARACTERS` in `characters.js` has four worked examples.
- Animate with `animateHumanoid(parts, mode, t, opts)`: `idle`, `walk`, `run`, `hold`, `cast`,
  `attack`, `hit`, `down`, `dead`, `wave`, `shamble`, `lunge`, `tpose`.

`references/characters.md` covers the loft tool (`loop`, `loft`, `loftProfile`, `profileAt`) for new
parts and creatures.

## Textures: paint them small

Use the canvas helpers in `src/retro/engine/paint.js`: `canvas(w,h)`, `rect/ellipse/stroke/vgrad`,
then `addNoise` (painted grain) and `posterize` (fake 4/8-bit palette), then `finish(c, name)` which
makes the `CanvasTexture` (no colour-space conversion, repeat wrap) and registers it so the preset
can switch its filtering. Sizes: walls/floors 64–128 px tiled, props 32–64 px, faces 128 px.
Paint the lighting in (darker edges, AO under ledges); paint details instead of modelling them.
`world/themes/props.js` and `chantry.js` are ~40 worked examples. More in `references/textures.md`.

## Rules that keep it looking right

- Keep `renderer.setPixelRatio(1)` — the pipeline decides resolution. Don't add FXAA/SMAA/bloom.
- Light with a cool ambient, one warm key, a dim fill, and small warm point lights (torches) —
  the Gouraud gradients across big polygons are part of the look. Bake AO into vertex colours.
- Subdivide large planes (8–16 segments) so vertex lighting and fog have vertices to work with.
- Emissive for anything that glows (stained glass, crystals, eyes); sprites for flames and halos.
- Blob shadows (a soft dark circle), not shadow maps.
- Low poly, but not *no* poly: silhouettes need loops at the joints and a waist.

`references/checklist.md` is a pass/fail list for reviewing a scene, with the common mistakes.

## Files

| Path | What |
| --- | --- |
| `assets/starter/src/retro/engine/retro.js` | `RetroMaterial`, `RetroPipeline`, `VIDEO_PRESETS`, `lights`, `setFog`, `setSun`, `updateSunForCamera`, `shared` |
| `assets/starter/src/retro/engine/mesh.js` | Loft modelling kit: `loop`, `loft`, `loftProfile`, `profileAt`, `mergeGeometries`, `trianglesGeometry` |
| `assets/starter/src/retro/engine/paint.js` | Canvas texture painter + `applyTextureFilter` |
| `assets/starter/src/retro/engine/sprites.js` | Glow sprites, particles, tracers |
| `assets/starter/src/retro/entities/humanoid.js` | `buildHumanoid`, `animateHumanoid`, `buildArmPiece` (first-person arms) |
| `assets/starter/src/retro/entities/skins.js` | Painted faces, clothes, armour, hair textures |
| `assets/starter/src/retro/world/themes/*.js` | Example painted environment and prop textures |
| `references/` | Look bible, characters, textures, renderer internals, review checklist |
