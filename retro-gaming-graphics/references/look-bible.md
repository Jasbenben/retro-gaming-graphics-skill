# The look, constraint by constraint

Reproduce the hardware and the look follows. Each row below is one switch in `VIDEO_PRESETS`
or one habit in how assets are made.

## Resolution
PS1 and N64 drew about 320×240; the PS2 drew 640×448 (often 512×448, interlaced). Everything was
then shown on a CRT, which softened it. `RetroPipeline` renders into a target `height` lines tall
(width follows the aspect) and blits it to the canvas, `soft` (linear, CRT-like) or crisp
(nearest, visible pixels). Vertical videos and phones: 640–720 lines keeps text and faces readable
while still reading as retro.

## Texture filtering — the biggest single tell
- **PS1: none.** Nearest texels, so textures go blocky up close and shimmer at a distance.
- **N64: 3-point bilinear.** The N64 blended three texels (the triangle the sample falls in), which
  gives its signature diagonal smear. `RetroMaterial` does it in the shader when `uFilter = 1`.
- **PS2: bilinear with mipmaps.** A tiny texture stretched with linear filtering is the soft,
  "smooshed", painted look.
- Modern trilinear/anisotropic filtering on a 64 px texture looks like a low-quality modern game,
  not an old one. Pick an era.

## Lighting
All three consoles lit per vertex (Gouraud) and interpolated colour across the triangle. Big
polygons therefore have soft gradients that bend along their edges and torches light the
corners of a room unevenly. No specular, no normal maps, no shadow maps; characters had a dark
blob under their feet. Many games baked AO and lighting into vertex colours on top.
Since three.js r144 the built-in Lambert material is per-pixel, so the look needs the custom
`RetroMaterial`.

## PS1 geometry
- **Vertex snapping:** the GTE had no sub-pixel precision, so vertices snap to whole screen pixels
  and wobble as the camera moves. The shader floors projected positions onto the internal grid.
- **Affine texture mapping:** no perspective correction, so textures swim and bend on floors and
  walls near the camera. Classic PS1 games subdivided big polygons to hide it; a little is charming.
- **No z-buffer:** polygons sorted by depth and sometimes popped through each other. Not emulated.

## Colour
PS1 output 15-bit colour with a 4×4 ordered (Bayer) dither: visible crosshatch in dark gradients
and fog. `pipeline.setDither(true, 5)`. N64 had its own dither filter; PS2 was usually 24/32-bit.

## Fog and draw distance
Short fog to a flat colour hid the far clip plane and popping. Make the sky/background the same
colour as the fog so the horizon dissolves. Per-vertex fog means a single huge floor quad fogs
wrong: subdivide.

## Polygon budgets (characters)
PS1 300–800, N64 500–1500, PS2 1500–4000 (Kingdom Hearts ~2–3k, GTA San Andreas ~2k). Props
mostly under 300. Silhouettes were simple and blocky; detail lived in the texture.

## What makes it look fake
- A sphere head with a wrapped face. Faces were painted flat and front-projected (see characters.md).
- High-res textures shrunk with good filtering; PBR materials; SSAO; bloom; anti-aliasing.
- Uniform, perfectly clean textures. Paint grain, posterise, and paint the lighting in.
- Full-resolution rendering with "pixel" post filters on top.
