// Deep-space scenes, drawn as vectors: soft gas built from many overlapping radial-gradient
// clouds (ethereal, but still crisp at any size), crisp stars with diffraction spikes, galaxies.
// Layers carry data-d (depth for parallax) and data-drift (slow drifting gas).

const NS = 'xmlns="http://www.w3.org/2000/svg"';

function seeded(seed) { let x = seed % 2147483647; if (x <= 0) x += 2147483646; return () => (x = (x * 16807) % 2147483647) / 2147483647; }
const f1 = v => v.toFixed(1);

function scene(key, build) {
  const R = seeded(key.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 11));
  const gauss = () => (R() + R() + R() - 1.5) / 1.5;
  const grads = new Map();
  // one soft radial gradient per colour, shared by every cloud of that colour
  const g = col => {
    if (!grads.has(col)) grads.set(col, `${key}_${grads.size}`);
    return `url(#${grads.get(col)})`;
  };
  const cloud = (x, y, rx, ry, rot, col, op) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" transform="rotate(${f1(rot)} ${f1(x)} ${f1(y)})" fill="${g(col)}" opacity="${op.toFixed(2)}"/>`;
  const dot = (x, y, r, col, op = 1) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r.toFixed(2)}" fill="${col}" opacity="${op.toFixed(2)}"/>`;
  // a bright star: soft glow, hard core, and the four-point diffraction spikes of a telescope image
  const star = (x, y, r, col, spikes = true, twinkle = true) => {
    let s = `<g${twinkle ? ` class="tw" style="animation-delay:-${(R() * 6).toFixed(2)}s;animation-duration:${(3 + R() * 5).toFixed(1)}s"` : ''}>`;
    s += cloud(x, y, r * 5, r * 5, 0, col, 0.55) + dot(x, y, r, '#ffffff');
    if (spikes) {
      const L = r * (7 + R() * 6), w = Math.max(0.35, r * 0.18);
      s += `<path d="M${f1(x - L)} ${f1(y)}L${f1(x)} ${f1(y - w)}L${f1(x + L)} ${f1(y)}L${f1(x)} ${f1(y + w)}Z M${f1(x)} ${f1(y - L)}L${f1(x + w)} ${f1(y)}L${f1(x)} ${f1(y + L)}L${f1(x - w)} ${f1(y)}Z" fill="${col}" opacity="0.75"/>`;
    }
    return s + '</g>';
  };
  const galaxy = (x, y, rx, rot, col, flat = 0.3 + R() * 0.7) => cloud(x, y, rx, rx * flat, rot, col, 0.85) + cloud(x, y, rx * 0.32, rx * 0.32 * flat, rot, '#fff6e8', 0.9);
  const layer = (d, inner, drift = false) => `<g data-d="${d}"${drift ? ' data-drift="1"' : ''}>${inner}</g>`;
  const T = { R, gauss, cloud, dot, star, galaxy, layer };
  const { base, body } = build(T);
  const defs = [...grads].map(([col, id]) => `<radialGradient id="${id}"><stop offset="0" stop-color="${col}" stop-opacity="1"/><stop offset="0.45" stop-color="${col}" stop-opacity="0.45"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`).join('');
  return `<svg ${NS} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" data-k="60"><defs>${defs}${base.defs || ''}</defs>${base.rect}${body}</svg>`;
}

const pick = (R, a) => a[Math.floor(R() * a.length)];
const X = R => R() * 3000 - 700; // x across the over-scanned width
const many = (n, f) => { let s = ''; for (let i = 0; i < n; i++) s += f(i); return s; };

// 1. The pillar: teal space, a glowing golden column rising from below
const PILLAR = scene('pillar', ({ R, gauss, cloud, dot, star, layer }) => {
  const base = {
    defs: '<linearGradient id="pillar_bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#11606a"/><stop offset="0.5" stop-color="#0b3552"/><stop offset="1" stop-color="#06162c"/></linearGradient>',
    rect: '<rect x="-800" y="-200" width="3200" height="1300" fill="url(#pillar_bg)"/>',
  };
  let body = layer(0.03, many(520, () => dot(X(R), R() * 900, 0.4 + R() * 0.8, pick(R, ['#ffffff', '#ffe2d6', '#d8f0ff']), 0.4 + R() * 0.6)));
  body += layer(0.1, many(34, () => cloud(X(R), R() * 900, 160 + R() * 320, 90 + R() * 200, R() * 180, pick(R, ['#3fb5b0', '#2a8aa0', '#1d6a8a', '#4cc0b0']), 0.12 + R() * 0.2))
    + many(14, () => cloud(X(R), R() * 900, 120 + R() * 220, 80 + R() * 160, R() * 180, '#061430', 0.25 + R() * 0.3)), true);
  body += layer(0.22, many(18, () => { const x = X(R), y = R() * 900; return cloud(x, y, 20 + R() * 50, 8 + R() * 18, R() * 180, pick(R, ['#d88a50', '#e0b070', '#6aa0a0']), 0.35 + R() * 0.3); }), true);
  // the column: a golden halo, then dusty brown body, rising and widening into a head
  let halo = '', col = '', rim = '';
  for (let i = 0; i < 70; i++) {
    const f = i / 69, x = 1330 - f * 170 + gauss() * (30 + 70 * f), y = 960 - f * 560 + gauss() * 30, w = 50 + 110 * f * f;
    halo += cloud(x, y, w * 1.6, w * 1.3, R() * 180, '#f2c46a', 0.14 + 0.1 * f);
    col += cloud(x, y, w * (0.7 + R() * 0.5), w * (0.6 + R() * 0.4), R() * 180, pick(R, ['#7a4a34', '#5a3426', '#94603e', '#6a3e2c']), 0.55 + R() * 0.3);
    if (f > 0.6) rim += cloud(x + gauss() * w * 0.6, y - w * 0.5, w * 0.5, w * 0.25, R() * 180, '#ffd58a', 0.25 + R() * 0.25);
  }
  for (let i = 0; i < 16; i++) { const f = i / 15, x = 300 + f * 50 + gauss() * 10, y = 900 - f * 200; col += cloud(x, y, 24, 20, R() * 180, '#6a3e2c', 0.7); halo += cloud(x, y, 40, 36, 0, '#f2c46a', 0.1); }
  body += layer(0.45, halo + col + rim);
  body += layer(0.6, many(28, () => star(X(R), R() * 900, 1 + R() * 2.2, pick(R, ['#ffc8d8', '#ffffff', '#ffd6b0']))));
  return { base, body };
});

// 2. The star cluster: rust and amber clouds one side, a dense spray of blue-white stars the other
const CLUSTER = scene('cluster', ({ R, gauss, cloud, dot, star, layer }) => {
  const base = {
    defs: '<radialGradient id="cluster_bg" cx="0.45" cy="0.55" r="0.8"><stop offset="0" stop-color="#2a100a"/><stop offset="0.6" stop-color="#1a0a08"/><stop offset="1" stop-color="#0c0605"/></radialGradient>',
    rect: '<rect x="-800" y="-200" width="3200" height="1300" fill="url(#cluster_bg)"/>',
  };
  let body = layer(0.03, many(400, () => dot(X(R), R() * 900, 0.4 + R() * 0.7, pick(R, ['#ffffff', '#cfe4ff']), 0.3 + R() * 0.6)));
  body += layer(0.1,
    many(60, () => { const x = -700 + Math.abs(gauss()) * 1300, y = R() * 900; return cloud(x, y, 120 + R() * 260, 70 + R() * 180, R() * 180, pick(R, ['#b5632a', '#d89a5a', '#e8c090', '#8a3c18', '#c07840']), 0.14 + R() * 0.28); })
    + many(22, () => cloud(200 + R() * 1600, -60 + R() * 260, 200 + R() * 260, 60 + R() * 90, R() * 30 - 15, pick(R, ['#e8d8c0', '#cfc0a8', '#b8c0b0']), 0.12 + R() * 0.2))
    + many(26, () => cloud(1000 + R() * 1300, R() * 900, 150 + R() * 250, 100 + R() * 180, R() * 180, pick(R, ['#8a90a0', '#a0a4b0', '#6a6e80']), 0.08 + R() * 0.14)), true);
  body += layer(0.2, many(20, () => cloud(400 + R() * 1300, 200 + R() * 700, 60 + R() * 160, 20 + R() * 50, R() * 180, pick(R, ['#160604', '#200a06', '#2a1210']), 0.4 + R() * 0.35)), true);
  body += layer(0.35, many(760, () => { const x = 1350 + gauss() * 380, y = 700 + gauss() * 320; return dot(x, y, 0.6 + R() * 1.4, pick(R, ['#9ad0ff', '#ffffff', '#c8e4ff', '#7ab8ff']), 0.5 + R() * 0.5); }));
  body += layer(0.55, many(46, () => star(1350 + gauss() * 520, 650 + gauss() * 420, 1 + R() * 2.4, pick(R, ['#8ac8ff', '#bfe0ff', '#ffffff'])))
    + star(840, 420, 2.6, '#ff9a40'));
  return { base, body };
});

// 3. The deep field: black, scattered with tiny galaxies and a few bright stars
const DEEPFIELD = scene('deepfield', ({ R, cloud, dot, star, galaxy, layer }) => {
  const base = { rect: '<rect x="-800" y="-200" width="3200" height="1300" fill="#040407"/>' };
  const cols = ['#e8a050', '#f0d090', '#ffffff', '#c07040', '#8ab0ff', '#e07a3a', '#ffd8a0'];
  let body = layer(0.02, many(300, () => dot(X(R), R() * 900, 0.3 + R() * 0.6, '#ffffff', 0.25 + R() * 0.5)));
  body += layer(0.12, many(300, () => { const rx = 2 + R() * 6; return cloud(X(R), R() * 900, rx, rx * (0.3 + R() * 0.7), R() * 180, pick(R, cols), 0.6 + R() * 0.35); }), true);
  body += layer(0.3, many(36, () => galaxy(X(R), R() * 900, 7 + R() * 14, R() * 180, pick(R, cols))));
  body += layer(0.55, many(12, () => star(X(R), R() * 900, 1.2 + R() * 2, pick(R, ['#bcd6ff', '#ffffff', '#ffd8b0']))));
  return { base, body };
});

// 4. The cosmos: a sweeping horizon of galaxies and glowing dust
const COSMOS = scene('cosmos', ({ R, gauss, cloud, dot, star, galaxy, layer }) => {
  const base = {
    defs: '<linearGradient id="cosmos_bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#08060e"/><stop offset="0.55" stop-color="#1a1020"/><stop offset="1" stop-color="#0a0810"/></linearGradient>',
    rect: '<rect x="-800" y="-200" width="3200" height="1300" fill="url(#cosmos_bg)"/>',
  };
  const gcols = ['#ff8a5a', '#ff6aa0', '#8ab8ff', '#ffd0a0', '#c070ff'];
  let body = layer(0.04, many(420, () => dot(X(R), R() * 900, 0.3 + R() * 0.8, pick(R, ['#ffffff', '#ffd8c0', '#c8d8ff']), 0.3 + R() * 0.6)));
  body += layer(0.12, many(28, () => galaxy(X(R), R() * 480, 18 + R() * 70, R() * 180, pick(R, gcols), 0.2 + R() * 0.5))
    + many(20, () => cloud(X(R), R() * 500, 140 + R() * 260, 60 + R() * 120, R() * 180, pick(R, ['#3a2040', '#2a2a50', '#4a2030']), 0.25 + R() * 0.25)), true);
  body += layer(0.28,
    cloud(800, 590, 1300, 120, 0, '#ffd8b0', 0.32) + cloud(820, 600, 520, 60, 0, '#ffffff', 0.45)
    + many(700, () => { const x = X(R), y = 590 + gauss() * 50; return dot(x, y, 0.5 + R() * 1.3, pick(R, ['#ffffff', '#ffc890', '#ff9a70', '#a8c8ff']), 0.35 + R() * 0.6); }), true);
  body += layer(0.5, many(46, () => cloud(X(R), 650 + R() * 300, 120 + R() * 260, 18 + R() * 40, R() * 30 - 15, pick(R, ['#d0602a', '#8a2a1a', '#f0a060', '#4a1810', '#c04030']), 0.25 + R() * 0.35))
    + many(14, () => cloud(X(R), 680 + R() * 260, 100 + R() * 200, 20 + R() * 40, R() * 30 - 15, '#120608', 0.45 + R() * 0.3)), true);
  body += layer(0.7, galaxy(120, 820, 140, 25, '#ff6ab0', 0.55) + galaxy(1540, 860, 120, -20, '#ffa060', 0.4) + galaxy(1380, 140, 70, 35, '#a0c0ff', 0.35)
    + many(10, () => star(X(R), R() * 900, 1.2 + R() * 1.8, pick(R, ['#bcd6ff', '#ffffff']))));
  return { base, body };
});

// 5. The soul nebula: a green and red cloud ring full of blue stars
const SOUL = scene('soul', ({ R, gauss, cloud, dot, star, layer }) => {
  const base = {
    defs: '<radialGradient id="soul_bg" cx="0.45" cy="0.48" r="0.85"><stop offset="0" stop-color="#0d4426"/><stop offset="0.55" stop-color="#062a18"/><stop offset="1" stop-color="#021009"/></radialGradient>',
    rect: '<rect x="-800" y="-200" width="3200" height="1300" fill="url(#soul_bg)"/>',
  };
  let body = layer(0.03, many(460, () => dot(X(R), R() * 900, 0.5 + R() * 1, pick(R, ['#5a9aff', '#8ab8ff', '#ffffff']), 0.4 + R() * 0.6)));
  body += layer(0.1, many(40, () => cloud(X(R), R() * 900, 140 + R() * 300, 90 + R() * 200, R() * 180, pick(R, ['#2a7a3a', '#1f5e30', '#3a8a40']), 0.12 + R() * 0.2)), true);
  let ring = '';
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2 + gauss() * 0.1, rr = 1 + gauss() * 0.12, x = 700 + Math.cos(a) * 340 * rr, y = 430 + Math.sin(a) * 300 * rr;
    ring += cloud(x, y, 40 + R() * 70, 14 + R() * 26, a * 180 / Math.PI + 90, pick(R, ['#b0d070', '#e0e8a0', '#7aa040', '#c8e090']), 0.25 + R() * 0.35);
  }
  body += layer(0.25, ring, true);
  body += layer(0.32, many(26, () => cloud(700 + gauss() * 160, 450 + gauss() * 160, 60 + R() * 120, 40 + R() * 90, R() * 180, pick(R, ['#d0401c', '#a02810', '#e85a30', '#801808']), 0.3 + R() * 0.35))
    + many(10, () => cloud(560 + gauss() * 120, 360 + gauss() * 120, 40 + R() * 70, 30 + R() * 50, R() * 180, '#fff0d8', 0.15 + R() * 0.2)), true);
  body += layer(0.55, many(34, () => star(X(R), R() * 900, 1 + R() * 2, pick(R, ['#6aa8ff', '#9ac4ff', '#ffffff']))));
  return { base, body };
});

export const SPACE = [
  { key: 'pillar', name: 'Pillar · teal and gold', svg: PILLAR },
  { key: 'cluster', name: 'Star cluster · rust and blue', svg: CLUSTER },
  { key: 'deepfield', name: 'Deep field · tiny galaxies', svg: DEEPFIELD },
  { key: 'cosmos', name: 'Cosmos · horizon of galaxies', svg: COSMOS },
  { key: 'soul', name: 'Soul nebula · green and red', svg: SOUL },
].map(b => ({ ...b, bright: false, space: true }));
