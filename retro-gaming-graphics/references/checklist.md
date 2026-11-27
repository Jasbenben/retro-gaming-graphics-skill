# Review checklist

Run through this with a screenshot of each preset.

- [ ] Rendering goes through `RetroPipeline`; pixel ratio 1; no AA, bloom, SSAO, tone mapping.
- [ ] Every mesh uses `RetroMaterial` (search for MeshStandard/MeshPhong/MeshLambert).
- [ ] `updateSunForCamera` and `lights.update` run every frame.
- [ ] Fog colour equals the background; far plane hidden in fog.
- [ ] Large planes are subdivided (vertex light and fog have vertices).
- [ ] Textures are ≤ 128 px (faces 128), painted, grainy, posterised, registered via `finish`.
- [ ] Characters: lofted skull, modelled nose, painted front-projected face, hair shell, tapered body,
      mitten hands, blob shadow. No sphere heads.
- [ ] Poly budget fits the era (PS2 hero 1.5–4k tris).
- [ ] Emissive used for glowing things; flames are sprites; point lights are few and warm.
- [ ] PS1 preset shows wobble and warp but stays playable (subdivide floors near the camera).
- [ ] UI/HUD fonts and colours match the game, not a generic retro filter.

## Common mistakes
| Looks like | Cause | Fix |
| --- | --- | --- |
| Modern low-poly indie game | full-res render, trilinear filtering, PBR | pipeline + RetroMaterial + preset |
| Plastic, flat faces | sphere head, wrapped face | box-modelled skull + front-projected painted face |
| Muddy faces | subtle realistic painting | bigger eyes, strong brows, a dark mouth line |
| Floor swims too much | PS1 affine on one huge quad | subdivide the floor 16×16 |
| Banding everywhere | 15-bit without dither | `setDither(true, 5)` or use PS2 |
| Black corners | only directional light | add warm point lights + raise ambient / `uExposure` |
| Characters float | no contact shadow | blob shadow under each character |
