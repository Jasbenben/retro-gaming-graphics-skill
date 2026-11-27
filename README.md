# Retro Gaming Graphics — a Claude skill

Make any three.js / WebGL game look like it came off a **PS1, N64 or PS2**: low internal
resolution, per-vertex lighting, tiny hand-painted textures with era-correct filtering, PS1 vertex
wobble and affine texture warp, 15-bit dither, vertex fog, blob shadows — and characters built the
way those games built them (box-modelled heads with a painted face, not a sphere with eyes).

One call switches the console:

```js
applyPreset('ps1');   // 240 lines, nearest filtering, wobble, warp, dither
applyPreset('n64');   // 240 lines, 3-point filtering, soft
applyPreset('ps2');   // 448 lines, bilinear + mipmaps, soft
applyPreset('modern');
```

## What's inside

- `SKILL.md` — how Claude applies the look, step by step, with the rules that keep it right.
- `assets/starter/` — a runnable three.js project (a chantry room, four characters, torches,
  crystals, fog, keys 1–4 for PS1 / N64 / PS2 / modern).
- `src/retro/` — `RetroMaterial` (Gouraud lighting, snapping, affine UVs, N64 3-point filter,
  vertex fog, point lights), `RetroPipeline` (low-res target, dither, scanlines), a loft-based
  low-poly modelling kit, a canvas texture painter, a humanoid builder with poses, and ~40 example
  painted textures.
- `references/` — the look bible (each hardware constraint and why it matters), characters,
  textures, renderer internals and a review checklist.

## Install

Claude Code:

```bash
git clone https://github.com/Jasbenben/retro-gaming-graphics-skill.git
cp -r retro-gaming-graphics-skill/retro-gaming-graphics ~/.claude/skills/
```

Then ask Claude something like *"make my three.js game look like a PS2 game"* or *"give these
characters PS1-style heads"*. The skill also works as a plain library: copy
`retro-gaming-graphics/assets/starter/src/retro/` into any three.js project.

Try the starter on its own:

```bash
cd retro-gaming-graphics/assets/starter && npm install && npm run dev   # http://127.0.0.1:5190
```

## Credits

Built for and extracted from *The Hollow Chantry*, a PS2-style co-op browser game. Techniques
follow the community's retro-3D knowledge (Polycount's Retro 3D Art FAQ, Roman Liutikov's PS1
three.js article, James Bowcott's N64 filtering write-up). MIT licensed.
