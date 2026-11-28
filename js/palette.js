// One palette drives everything on screen (shadow, voice, spikes, seed) so it all feels
// part of the same whole. Five colours each, from deepest (0) to brightest (4).

export const PALETTES = [
  ['scene', 'Match the background'],
  ['neon', 'Neon urchin'],
  ['ember', 'Ember and teal'],
  ['ice', 'Ice crystal'],
  ['ink', 'Ink and smoke'],
  ['primary', 'Painted primaries'],
];

const SETS = {
  bristol: ['#241c3e', '#9a5fb8', '#e2574c', '#f2a24e', '#ffe2b8'],
  london: ['#0f1a3a', '#4b5d9a', '#e8956a', '#f6d58a', '#fff3d6'],
  dusk: ['#1e1230', '#7a3f6e', '#e0796a', '#f6a97a', '#ffe0c8'],
  dawn: ['#1d1836', '#5d5288', '#c98a9a', '#ffb38a', '#fff0dc'],
  storm: ['#121318', '#4f5466', '#7f8aa6', '#b9c3d9', '#eef2fa'],
  night: ['#070b18', '#1d2b55', '#5b7bd6', '#a9c4ff', '#f0f5ff'],
  aurora: ['#030c0f', '#0e3a3f', '#3ef0a0', '#9a6cff', '#e6fff5'],
  pillar: ['#06162c', '#2a8aa0', '#c87a40', '#f2c46a', '#fff0d0'],
  cluster: ['#140806', '#8a3c18', '#e0a060', '#8ac8ff', '#ffffff'],
  deepfield: ['#040407', '#3a3a6a', '#e0903a', '#f0d080', '#ffffff'],
  cosmos: ['#08060e', '#8a2a4a', '#ff7a3a', '#8ab8ff', '#fff0e0'],
  soul: ['#021009', '#2a7a3a', '#d0401c', '#b0d070', '#e0f0ff'],
  dark: ['#0a0614', '#3a2a9a', '#ff4fd8', '#4fe6ff', '#fff0ff'],
  neon: ['#0c0a2a', '#4a2cff', '#ff4fc8', '#4ff0d0', '#ffffff'],
  ember: ['#140a1a', '#1aa3c8', '#e0284e', '#ff7a3a', '#ffd84a'],
  ice: ['#0a1424', '#3a5a8a', '#8ab4e8', '#cfe4ff', '#ffffff'],
  ink: ['#101014', '#3a3a40', '#8a8a92', '#c8c8cc', '#f4f4f6'],
  primary: ['#14161c', '#2a4a9a', '#d8282e', '#f2d43a', '#eef0f4'],
};

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixC = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));
const NB = 6;
// the warmth inside every figure: constant, whatever the scene
const WARM = [255, 158, 82], WARM_HI = [255, 214, 160];
const cache = {};

export function getPalette(key, bgKey) {
  const id = key === 'scene' ? bgKey : key;
  if (cache[id]) return cache[id];
  const c = (SETS[id] || SETS.dark).map(hex);
  const col = i => i === 'w' ? WARM : c[i];
  const str = i => col(i).join(',');
  // gradient from colour i (near the body) to colour j (the tips), one entry per alpha bucket.
  // 'w' is the constant inner warmth, the same in every palette.
  const grad = (i, j) => Array.from({ length: NB }, (_, b) => mixC(col(i), col(j), b / (NB - 1)).join(','));
  return cache[id] = {
    c, str, grad, warm: WARM.join(','), warmHi: WARM_HI.join(','),
    mix: (i, j, f) => mixC(c[i], c[j], f).join(','),
    dark: mixC(c[0], [0, 0, 0], 0.35).join(','),
    light: mixC(c[4], [235, 240, 255], 0.45).join(','),
  };
}
