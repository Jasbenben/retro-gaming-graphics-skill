// Playable Pilgrims and their humanoid specs (see WORLD.md §4: every outfit
// mixes at least two ages and carries one signature colour).
export const CHARACTERS = {
  acolyte: {
    id: 'acolyte', name: 'The Acolyte', cost: 0,
    blurb: 'A scholar of the celestial school. Cobalt robe, gold trim, an iridescent half-helm with a cyan lens. +10% weapon damage.',
    bonus: { damage: 0.1 },
    spec: {
      name: 'acolyte', head: 'face', hair: 'none', torso: 'robe', legs: 'jeans', accessories: ['crest'],
      face: { skin: '#efc098', skinDark: '#d9a376', eye: '#5fe3ff', hair: '#6b3f1a', brow: '#4e2c12' },
      torsoTex: { base: '#1f2f7a', baseDark: '#0f163e', trim: '#e6c468', sash: '#5a1e2a' },
      legsTex: { base: '#1c1c30', seam: '#e6c468' },
      shoeTex: { base: '#2a1e14', sole: '#100c08', stripe: '#8a6a2a' },
    },
  },
  reeve: {
    id: 'reeve', name: 'The Reeve', cost: 1200,
    blurb: 'A knight of the Sun-and-Gear. Blackened plate etched with circuitry, cobalt tabard, a cape and a visored helm. +15 max health.',
    bonus: { health: 15 },
    spec: {
      name: 'reeve', head: 'helm', hair: 'none', torso: 'armor', legs: 'armor', pauldrons: true, accessories: ['cape'], capeColor: '#1d2a5a',
      face: { skin: '#d9b08c', skinDark: '#b58a66', eye: '#5a8a4a', hair: '#1a1410', brow: '#1a1410' },
      helmTex: { base: '#2a2c36', glow: '#5fe3ff' },
      torsoTex: { base: '#2c2e3a', baseDark: '#14151c', tabard: '#1d2a5a', sigil: '#e6c468' },
      legsTex: { base: '#2c2e3a' },
      shoeTex: { base: '#22242c', sole: '#0a0a10', stripe: '#5a5d6a' },
    },
  },
  cartographer: {
    id: 'cartographer', name: 'The Cartographer', cost: 1200,
    blurb: 'A technomancer who maps the Engine. Teal coat with cable bundles down the back, an iridescent visor, white hair. +10% reload speed.',
    bonus: { reload: 0.1 },
    spec: {
      name: 'cartographer', head: 'face', hair: 'long', torso: 'jacket', legs: 'jeans', accessories: ['visor', 'cables'],
      face: { skin: '#f2d2c2', skinDark: '#d0aa98', eye: '#ff7ad9', hair: '#e8e8f4', brow: '#8a8aa0' },
      torsoTex: { base: '#143a3e', baseDark: '#0a1c1e', accent: '#5fe3ff', emblem: '#ff7ad9' },
      legsTex: { base: '#1a1a26', seam: '#5fe3ff' },
      shoeTex: { base: '#e8e8e6', sole: '#2a2a2a', stripe: '#5fe3ff' },
    },
  },
  oracle: {
    id: 'oracle', name: 'The Oracle', cost: 2400,
    blurb: 'An astral seer with a crown of lenses. Pearl robes, a single black Engine cable for a belt, pink aura. Starts every run with 300 essence.',
    bonus: { essence: 300 },
    spec: {
      name: 'oracle', head: 'face', hair: 'long', torso: 'robe', legs: 'jeans', accessories: ['crown'],
      face: { skin: '#f6e2d6', skinDark: '#d8b8a8', eye: '#ff7ad9', hair: '#f0e8ff', brow: '#c0b0d0' },
      torsoTex: { base: '#d8d0e8', baseDark: '#9a8fb4', trim: '#ff7ad9', sash: '#1a1a22' },
      legsTex: { base: '#c8c0d8', seam: '#ff7ad9' },
      shoeTex: { base: '#f0e8ff', sole: '#6b2a6a', stripe: '#ff7ad9' },
    },
  },
};

export const RELICS = {
  pendant: { id: 'pendant', name: 'Astrolabe Pendant', cost: 800, blurb: 'Begin every run with 500 essence.' },
  oath: { id: 'oath', name: "Knight's Oath", cost: 1000, blurb: '+25 max health for the whole run.' },
  secondwind: { id: 'secondwind', name: 'Phial of Second Wind', cost: 1500, blurb: 'One free self-revive per run.' },
  lens: { id: 'lens', name: "Cartographer's Lens", cost: 600, blurb: 'The Reliquary and the Transmuter glow through walls.' },
};

export const STARTERS = {
  pistol: { id: 'pistol', name: "Pilgrim's Pistol", cost: 0 },
  repeater: { id: 'repeater', name: 'Rune Repeater', cost: 2000 },
  blunderbuss: { id: 'blunderbuss', name: 'Ironclad Blunderbuss', cost: 2600 },
  arbalest: { id: 'arbalest', name: 'Sanctified Arbalest', cost: 3400 },
};
