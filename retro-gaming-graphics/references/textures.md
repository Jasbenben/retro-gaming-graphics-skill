# Painting textures in code

All textures are tiny canvases painted at load time — no image files, no downloads.

```js
import { canvas, rect, ellipse, stroke, vgrad, addNoise, posterize, finish } from './retro/engine/paint.js';
export function mossyBrick() {
  const [c, ctx] = canvas(64, 64);
  rect(ctx, 0, 0, 64, 64, '#3a3442');                     // mortar
  for (let row = 0; row < 4; row++) for (let i = 0; i < 3; i++) {
    const x = i * 22 + (row % 2) * 11 - 4, y = row * 16 + 1;
    rect(ctx, x, y, 20, 14, '#5a5262');                    // brick
    rect(ctx, x, y, 20, 2, '#6e6678');                     // lit top edge (painted light)
    rect(ctx, x, y + 12, 20, 2, '#3e3846');                // shadowed bottom edge
  }
  ellipse(ctx, 50, 54, 9, 4, 'rgba(70,110,60,0.6)');       // moss
  addNoise(ctx, 64, 64, 0.08);                             // painted grain
  posterize(ctx, 64, 64, 24);                              // fake palette
  return finish(c, 'mossyBrick');                          // CanvasTexture, NoColorSpace, repeat
}
```

## Sizes
Floors/walls 64–128 px tiled (`RetroMaterial({ map, repeat: [w/2, h/2] })`), props 32–64 px,
faces 128 px (front portrait), clothes 64–128 px wraps, skin 16 px, hair 32 px streaks.

## Style
- Paint the light: brighter top edges, darker bottoms and corners, AO under ledges.
- Paint the detail: stitches, zips, rivets, eyes, runes — never model what a texture can say.
- Limited palette: posterise to 16–32 levels; pick 3–5 hues per material.
- Grain: `addNoise` 0.04–0.1. Clean gradients read as modern.
- Emissive textures (glass, crystals, screens) are bright, saturated, high contrast, used with
  `RetroMaterial({ emissive: 0.6–0.9 })`.
- Alpha-tested cut-outs (gears, banners, chains, leaves) with `alphaTest: 0.5` and
  `side: THREE.DoubleSide` — no alpha blending.

## Filtering is decided by the preset
`finish()` registers every texture; `applyTextureFilter('nearest' | 'n64' | 'bilinear' |
'bilinear-mip' | 'trilinear')` updates them all. Mark sky gradients `finish(c, name, { keepSoft: true })`
so they stay smooth in PS1 mode.
