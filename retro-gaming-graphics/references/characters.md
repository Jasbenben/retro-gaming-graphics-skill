# Characters the PS1/PS2 way

## Why heads go wrong
Every model of the era built heads the same way, and none of them used a sphere:
1. **Skull from horizontal loops**: jaw, mouth, cheekbones, eye line, brow, forehead, crown —
   150–400 triangles, flat-ish at the front and bent back at the sides so painted eyes still
   read from three-quarter views. A recessed eye line gives free eye sockets under Gouraud light.
2. **Only the nose is modelled** (a little wedge). Eyes, brows and mouth are **painted**.
3. **The face is a flat front-view portrait** projected straight onto the face loops (planar UV
   from the front). Sides and back of the head use a separate strip: skin and hairline.
4. Everything shares one small atlas; a face is 64–128 px across. Paint big, simple features.

`humanoid.js` implements exactly this: `HEAD` holds the proportions, `HEAD_PROFILE` the loops,
`headGeometry()` lofts them with a face material group (planar UV) and a side/back group
(cylindrical UV), `skins.faceTexture(HEAD, palette)` paints the portrait in canvas coordinates
that match `HEAD` (eye positions, mouth line), so features land on the right loops.

## The loft kit (`engine/mesh.js`)
- `loop({ y, w, f, b, pf, pb, n })` — one cross-section: half-width `w`, front depth `f`, back depth
  `b`, superellipse powers `pf`/`pb` (2 = round, 3+ = boxier), `n` points.
- `loft(loops, { top, bottom, uv, uvRange })` — skins a list of loops into quads (non-indexed,
  smooth normals) with optional pole caps; `uv: 'cylindrical' | 'planar' | fn`.
- `loftProfile(table, opts)` — loft straight from a table of `{ y, w, f, b, pf, pb }` rows.
- `profileAt(table, y)` — interpolate a profile (fit hats/hair shells to a skull).
- `trianglesGeometry(tris, uvFn)` — hand-placed triangles (noses, ears, spikes, fins).

Typical part: 5–8 loops × 6–10 points. Joints are `Group` pivots, animated by rotation.
For creatures (hounds, drones) build the same way: a lofted body, lofted legs, a box jaw.

## Bodies
Tapered sections: chest widening into shoulders, a waist, hips; thighs tapering to the knee;
calves; mitten hands (a lofted paddle, no fingers); shoes lofted along the foot. Robes are a
flared skirt loft from the hips (shorten the leg swing so the hem stays over the legs).
PS1 segmented the limbs; PS2 skinned one mesh. Either reads right at these poly counts.

## Clothing and the "second age"
Accessories are separate small meshes on the rig: half-helms, visors, crowns of lenses, capes
(a double-sided plane), cable bundles (tubes along points), lanterns, chains, gear pauldrons
(an alpha-tested gear texture on a plane). Simple geometry, strong painted textures.

## Animation
`animateHumanoid(parts, mode, t, opts)` poses the rig procedurally: `idle`, `walk`, `run`,
`hold` (a gun in the right hand, `opts.pitch` aims), `cast`, `attack` (`opts.phase`), `hit`,
`down`, `dead`, `wave`, `shamble`, `lunge`, `tpose`. Poses are bold and readable; small
easing is enough. For imported rigs, Mixamo clips work with the same material.

## Imported models
1. Decimate to the budget above. 2. Bake the texture to 128–256 px and posterise it.
3. Swap materials for `RetroMaterial({ map })`, set `map.colorSpace = NoColorSpace` and register
   the texture with the painter's list (or call `applyTextureFilter` on it yourself).
4. Add a blob shadow.
