// Voice effects grown from the body's emitters. Every style is nearly transparent close to the
// body and strongest at its outer edge (the opposite of the shadow, which fades outward).
// All colours come from the shared palette (palette.js).

export const STYLES = [
  ['puff', 'Spikes · soft puffs'],
  ['urchin', 'Spikes · neon urchin'],
  ['crystal', 'Spikes · glass crystal'],
  ['shards', 'Spikes · painted shards'],
  ['bars', 'Spectrum bars'],
  ['wire', 'Wireframe membrane'],
  ['rings', 'Neon rings'],
];
// how much bloom each style gets
export const STYLE_GLOW = { urchin: 0.85, puff: 0.35, crystal: 0.6, shards: 0.25, bars: 0.75, wire: 0.75, rings: 0.75 };

const NB = 6; // alpha buckets (inner → outer)
const bucketAlpha = b => 0.04 + 0.86 * Math.pow((b + 1) / NB, 1.3);
const newBuckets = () => Array.from({ length: NB }, () => new Path2D());
const bk = f => Math.min(NB - 1, Math.max(0, Math.floor(f * NB)));
const noise = (a, b) => Math.sin(a * 1.7 + Math.sin(b * 1.3 + a * 0.7) * 2.1) * 0.5 + 0.5;
const sm = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
function rng(seed) { let x = seed; return () => (x = (x * 16807) % 2147483647) / 2147483647; }

// How far each emitter reaches, from the voice state.
export function emitterAmp(p, V, set, t, hist) {
  const m = V.modes;
  const band = p.region === 'leg' ? V.bands[0] : p.region === 'head' ? V.bands[2] : V.bands[1];
  let pulse;
  if (set.pulse === 'pitch') pulse = band * (0.4 + V.e) * 1.4;
  else if (set.pulse === 'syllable') pulse = V.syll * 1.5 + V.e * 0.5;
  else { const d = Math.min(hist.length - 1, Math.round(Math.abs(p.u - 0.15) * 36)); pulse = hist[d] * 1.4 + V.e * 0.3; }
  let A = 0.1 * m.mumble + m.whisper * 0.26 * (0.85 + 0.15 * Math.sin(t * 0.5 + p.i * 0.7))
    + m.talk * (0.2 + pulse * 0.85)
    + m.shout * (p.region === 'head' ? 2.1 : 0.4) * (0.6 + V.e)
    + m.scream * 2.3 * (0.75 + V.e * 0.5) * (0.85 + 0.3 * noise(t * 9, p.i))
    + m.growl * (p.region === 'core' ? 1.7 : 0.3) * (0.55 + 0.45 * Math.abs(Math.sin(t * 19)));
  if (p.ext) A += m.whisper * 0.18 * (0.7 + 0.3 * Math.sin(t * 0.6 + p.i));
  return A;
}

// ctx: target; E: emitters; amps: smoothed reach per emitter; pal: palette;
// lean: {x,y} motion of the body (spikes stream back from the direction of travel); bright: light background
export function drawStyle(ctx, style, E, amps, V, t, S, an, pal, lean, bright, opts = {}) {
  const off = (6 + 10 * V.modes.mumble) * S;
  const unit = 95 * S;
  if (FLAV[style]) return spikes(ctx, FLAV[style], E, amps, off, unit, S, t, V, pal, lean, bright, opts.flow, opts.tail);
  if (style === 'bars') return bars(ctx, E, amps, off, unit, S, pal);
  if (style === 'wire') return wire(ctx, E, amps, off, unit, S, t, pal);
  if (style === 'rings') return rings(ctx, E, amps, off, unit, S, t, V, an, pal);
}

// ---------- spikes ----------
// Each emitter owns a fixed set of needles with their own angle, length and threshold. Quiet voices
// show only the first needle; louder voices let more through, so the figure gets denser and
// spikier as intensity rises. Needles are straight and stiff: they grow and shrink, never wriggle.
const R = rng(911);
const NEED = Array.from({ length: 512 }, () => Array.from({ length: 6 }, (_, k) => ({
  j: R() * 2 - 1, lf: 0.45 + Math.pow(R(), 1.6) * 1.1, w: 0.5 + R(), th: k === 0 ? 0 : R() * 0.7, g: Math.floor(R() * 3), ink: R() < 0.14,
})));

const FLAV = {
  urchin: { n: 4, len: 1.35, w: 4.2, jit: 0.35, alpha: 1, shim: 6, add: true, grads: [['w', 2], ['w', 4]] },
  puff: { n: 6, len: 1.4, w: 1.9, jit: 0.6, alpha: 0.9, shim: 3, blur: 1.4, grads: [['w', 4], ['w', 3]] },
  crystal: { n: 2, len: 1.25, w: 9, jit: 0.25, alpha: 0.7, shim: 2, facet: true, grads: [['w', 3], ['w', 4]] },
  shards: { n: 3, len: 1.6, w: 7, jit: 0.7, alpha: 0.9, shim: 1.5, ink: true, grads: [['w', 2], ['w', 3], ['w', 4]] },
};

// One tapered blade as nested layers: layer k runs from k/SB of the way out to the tip, so layers
// pile up towards the tip. That gives a smooth fade from clear (body) to solid (tip) with no seams.
// side: 0 whole, 1 / -1 one half (crystal facets).
const SB = 8;
const target = f => 0.02 + 0.88 * Math.pow(f, 1.6);
const LAYER_A = Array.from({ length: SB }, (_, k) => 1 - (1 - target((k + 1) / SB)) / (1 - (k ? target(k / SB) : 0)));
const newLayers = () => Array.from({ length: SB }, () => new Path2D());
function blade(B, x, y, dx, dy, r0, L, w, side) {
  const px = -dy, py = dx, wl = side === 1 ? 0 : 1, wr = side === -1 ? 0 : 1;
  const tx = x + dx * (r0 + L), ty = y + dy * (r0 + L);
  for (let k = 0; k < SB; k++) {
    const f0 = k / SB, d0 = r0 + L * f0, w0 = w * (1 - f0), ax = x + dx * d0, ay = y + dy * d0, b = B[k];
    b.moveTo(ax + px * w0 * wl, ay + py * w0 * wl); b.lineTo(tx, ty); b.lineTo(ax - px * w0 * wr, ay - py * w0 * wr); b.closePath();
  }
}

function fillLayers(ctx, B, gr, alpha) {
  B.forEach((path, k) => { ctx.fillStyle = `rgba(${gr[Math.round(k / (SB - 1) * (gr.length - 1))]},${LAYER_A[k] * alpha})`; ctx.fill(path); });
}

// Flow mode: every needle is a travelling streak. It is born slowly deep inside, speeds up as it
// nears the edge and leaves the body fast. Louder voices send them faster.
const PH = Float32Array.from({ length: 512 * 6 }, () => Math.random());
let lastFlowT = null;

function spikes(ctx, F, E, amps, off, unit, S, t, V, pal, lean, bright, flow, tail) {
  const fdt = lastFlowT == null ? 0 : Math.min(0.1, Math.max(0, t - lastFlowT)); lastFlowT = t;
  const G = F.grads.map(() => newLayers());
  const dark = F.facet ? newLayers() : null, spine = F.facet ? newBuckets() : null, ink = F.ink ? newLayers() : null;
  const lm = Math.hypot(lean.x, lean.y), wh = V.modes.whisper;
  for (let i = 0; i < E.length; i++) {
    const p = E[i], a = amps[i]; if (a < 0.02) continue;
    const ns = NEED[i % NEED.length], base = Math.atan2(p.ny, p.nx);
    for (let k = 0; k < F.n; k++) {
      const nd = ns[k], vis = sm(nd.th, nd.th + 0.2, a); if (vis <= 0) continue;
      // whispers: long extremities that sway slowly, like a held breath
      const sway = wh * 0.12 * Math.sin(t * 0.5 + i * 0.3 + k);
      const jit = nd.j * F.jit * (1 - 0.5 * wh);
      let dx = Math.cos(base + jit + sway), dy = Math.sin(base + jit + sway);
      // motion: spikes facing the way of travel shorten, the ones behind stream out and lean back
      const facing = lm > 0 ? -(dx * lean.x + dy * lean.y) / lm : 0;
      const stretch = Math.min(2.2, Math.max(0.3, 1 - facing * lm * 1.3));
      dx += lean.x * 0.8; dy += lean.y * 0.8; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      const L = unit * (a / (1 + 0.6 * a)) * 1.3 * F.len * nd.lf * vis * stretch * (0.9 + 0.1 * noise(t * F.shim, i * 3 + k));
      if (L < 2) continue;
      let w = F.w * nd.w * S * (0.6 + 0.4 * Math.min(1, a)) * (1 - 0.45 * wh);
      // reverb tail: as a spike dies away it breaks up into fine, flickering grain (the hiss)
      const tl = tail ? tail[i] : 0;
      if (tl > 0.35) {
        const g = noise(t * 31 + k * 7.3, i * 1.7 + k);
        if (g < (tl - 0.35) * 1.1) continue;
        w *= 0.45 + 0.55 * g;
      }
      // from within: the spike starts at the emitter inside the body and runs out through the edge
      const depth = p.depth || 0;
      let r0 = depth ? 0 : off, len = L + (depth ? depth + off : 0);
      if (flow) {
        const pi = (i % 512) * 6 + k;
        PH[pi] = (PH[pi] + fdt * (0.25 + 1.1 * a) * (1 - 0.55 * wh)) % 1;
        const ph = PH[pi], u = Math.pow(ph, 2.2) * 1.1, streak = len * (0.3 + 0.45 * u);
        const s1 = len * u; r0 = Math.max(0, s1 - streak); len = s1 - r0;
        w *= sm(0, 0.12, ph) * (1 - sm(0.8, 1, ph));
        if (len < 2 || w < 0.2) continue;
      }
      if (F.ink && nd.ink) { blade(ink, p.x, p.y, dx, dy, r0, len * 1.15, w * 0.8, 0); continue; }
      const g = G[nd.g % G.length];
      if (F.facet) {
        blade(g, p.x, p.y, dx, dy, r0, len, w, 1); blade(dark, p.x, p.y, dx, dy, r0, len, w, -1);
        for (let b = 0; b < NB; b++) { spine[b].moveTo(p.x + dx * (r0 + len * b / NB), p.y + dy * (r0 + len * b / NB)); spine[b].lineTo(p.x + dx * (r0 + len * (b + 1) / NB), p.y + dy * (r0 + len * (b + 1) / NB)); }
      } else blade(g, p.x, p.y, dx, dy, r0, len, w, 0);
    }
  }
  ctx.globalCompositeOperation = F.add && !bright ? 'lighter' : 'source-over';
  if (F.blur) ctx.filter = `blur(${(F.blur * S).toFixed(2)}px)`;
  G.forEach((B, gi) => fillLayers(ctx, B, pal.grad(...F.grads[gi]), F.alpha));
  ctx.filter = 'none';
  if (dark) fillLayers(ctx, dark, pal.grad(0, 1), 0.75);
  if (spine) { ctx.lineWidth = 1 * S + 0.3; spine.forEach((path, b) => { ctx.strokeStyle = `rgba(${pal.str(4)},${bucketAlpha(b) * 0.8})`; ctx.stroke(path); }); }
  if (ink) fillLayers(ctx, ink, pal.grad(0, 0), 0.85);
  ctx.globalCompositeOperation = 'source-over';
}

// ---------- other styles ----------
function bars(ctx, E, amps, off, unit, S, pal) {
  const B = newBuckets(), step = 6 * S, dash = 3.6 * S;
  for (let i = 0; i < E.length; i++) {
    const p = E[i], L = amps[i] * unit; if (L < 2) continue;
    const n = Math.max(1, Math.floor(L / step));
    for (let k = 0; k < n; k++) {
      const d0 = off + (p.depth || 0) + k * step, d1 = d0 + dash, b = B[bk((k + 0.5) / Math.max(n, 6))];
      b.moveTo(p.x + p.nx * d0, p.y + p.ny * d0); b.lineTo(p.x + p.nx * d1, p.y + p.ny * d1);
    }
  }
  const gr = pal.grad(2, 4);
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'butt'; ctx.lineWidth = 3.2 * S;
  B.forEach((path, b) => { ctx.strokeStyle = `rgba(${gr[b]},${bucketAlpha(b)})`; ctx.stroke(path); });
}

function wire(ctx, E, amps, off, unit, S, t, pal) {
  const K = 5, B = newBuckets(), P = [];
  for (let i = 0; i < E.length; i++) {
    const p = E[i], L = amps[i] * unit * 0.9, row = [];
    for (let k = 0; k <= K; k++) {
      const f = k / K, d = off + (p.depth || 0) + f * L * (0.7 + 0.3 * noise(t * 2 + k, i * 0.7));
      row.push([p.x + p.nx * d, p.y + p.ny * d]);
    }
    P.push(row);
  }
  for (let i = 0; i < E.length; i++) {
    if (amps[i] * unit < 2) continue;
    const nxt = i + 1 < E.length && E[i + 1].chain === E[i].chain ? i + 1 : -1;
    for (let k = 0; k <= K; k++) {
      const a = P[i][k], b = B[bk(k / (K + 0.01))];
      if (k < K) { const c = P[i][k + 1]; b.moveTo(a[0], a[1]); b.lineTo(c[0], c[1]); }
      if (nxt >= 0) { const c = P[nxt][k]; b.moveTo(a[0], a[1]); b.lineTo(c[0], c[1]); if (k < K) { const d = P[nxt][k + 1]; b.moveTo(a[0], a[1]); b.lineTo(d[0], d[1]); } }
    }
  }
  const gr = pal.grad(3, 4);
  ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 1 * S + 0.4;
  B.forEach((path, b) => { ctx.strokeStyle = `rgba(${gr[b]},${bucketAlpha(b) * 0.9})`; ctx.stroke(path); });
}

function rings(ctx, E, amps, off, unit, S, t, V, an, pal) {
  const reg = { core: 0, head: 0, arm: 0, leg: 0 }, cnt = { core: 0, head: 0, arm: 0, leg: 0 };
  for (let i = 0; i < E.length; i++) { reg[E[i].region] += amps[i]; cnt[E[i].region]++; }
  for (const k in reg) reg[k] /= cnt[k] || 1;
  const cols = [pal.str(3), pal.str(2), pal.str(4)];
  ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 2 * S;
  const W = V.wave, ring = (cx, cy, R, amp, col, a, ph) => {
    ctx.strokeStyle = `rgba(${col},${a})`; ctx.beginPath();
    for (let i = 0; i <= 96; i++) {
      const th = i / 96 * Math.PI * 2, j = (i * 4 + ph) & 127;
      const w = (W[(j + 126) & 127] + 2 * W[(j + 127) & 127] + 3 * W[j] + 2 * W[(j + 1) & 127] + W[(j + 2) & 127]) / 9;
      const r = R + w * amp * 26 * S;
      const x = cx + Math.cos(th) * r, y = cy + Math.sin(th) * r * 1.05;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  };
  const torsoR = Math.hypot(an.head.x - an.pelvis.x, an.head.y - an.pelvis.y) * 0.55;
  for (let j = 0; j < 4; j++) {
    const A = reg.core + reg.arm * 0.5 + reg.leg * 0.3;
    ring(an.chest.x, an.chest.y, torsoR + off + j * 22 * S + A * 38 * S * (j + 1) / 2, A * (0.4 + j * 0.3), cols[j % 2], bucketAlpha(Math.min(NB - 1, 1 + j)) * Math.min(1, 0.25 + A), j * 17);
  }
  for (let j = 0; j < 3; j++) {
    const A = reg.head;
    ring(an.head.x, an.head.y, 48 * S + off + j * 16 * S + A * 30 * S * (j + 1) / 2, A * (0.5 + j * 0.3), cols[(j + 1) % 2], bucketAlpha(Math.min(NB - 1, 2 + j)) * Math.min(1, 0.2 + A), j * 29);
  }
  const lines = [[an.head, reg.head, 0], [an.chest, reg.core, 1], [an.pelvis, (reg.leg + reg.core) / 2, 2]];
  for (const [p, A, ci] of lines) {
    if (A < 0.03) continue;
    const reach = (180 + A * 260) * S, half = 46 * S;
    for (const dir of [-1, 1]) {
      for (let b = 0; b < NB; b++) {
        ctx.strokeStyle = `rgba(${cols[ci]},${bucketAlpha(b) * Math.min(1, A * 1.2)})`; ctx.beginPath();
        for (let s = 0; s <= 10; s++) {
          const f = (b + s / 10) / NB, x = p.x + dir * (half + f * reach), w = W[Math.floor(f * 127)];
          const y = p.y + w * A * 70 * S * Math.sin(f * Math.PI);
          s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    }
  }
}

// Swearing: a sudden burst of long spikes, a gut reaction. Strongest at the tips.
export function drawSpikes(ctx, sp, origin, S, t, pal) {
  if (sp.k <= 0.01) return;
  const k = sp.k, grow = Math.min(1, (1 - k) * 6 + 0.25), tipA = pal.grad(2, 4);
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < sp.rays.length; i++) {
    const r = sp.rays[i], a = r.a;
    const r0 = 18 * S, L = r0 + r.len * S * grow * (0.6 + 0.4 * k), w = r.w * S;
    const c = Math.cos(a), s = Math.sin(a), px = -s, py = c;
    const mx = origin.x + c * (r0 + (L - r0) * 0.45), my = origin.y + s * (r0 + (L - r0) * 0.45);
    ctx.fillStyle = `rgba(${pal.str(4)},${0.12 * k})`;
    ctx.beginPath(); ctx.moveTo(origin.x + c * r0 + px * w, origin.y + s * r0 + py * w); ctx.lineTo(mx + px * w * 0.6, my + py * w * 0.6); ctx.lineTo(mx - px * w * 0.6, my - py * w * 0.6); ctx.lineTo(origin.x + c * r0 - px * w, origin.y + s * r0 - py * w); ctx.fill();
    ctx.fillStyle = `rgba(${tipA[Math.floor(r.h * 5.99)]},${0.85 * k})`;
    ctx.beginPath(); ctx.moveTo(mx + px * w * 0.6, my + py * w * 0.6); ctx.lineTo(origin.x + c * L, origin.y + s * L); ctx.lineTo(mx - px * w * 0.6, my - py * w * 0.6); ctx.fill();
  }
}
export function newSpikes() {
  const rays = [];
  for (let i = 0; i < 30; i++) rays.push({ a: (i / 30) * Math.PI * 2 + (Math.random() - 0.5) * 0.18, len: 60 + Math.random() * Math.random() * 260, w: 3 + Math.random() * 5, h: Math.random() });
  return { k: 1, rays };
}

// The seed: what remains in silence, and what waits on an empty stage.
export const SEEDS = [['cluster', 'Breathing cluster'], ['nucleus', 'Pulsing nucleus'], ['spiral', 'Curled spiral']];
const heartbeat = t => { const f = (t * 1.15) % 1; return Math.exp(-(((f - 0.08) / 0.035) ** 2)) + 0.6 * Math.exp(-(((f - 0.24) / 0.035) ** 2)); };
const SEED_PTS = Array.from({ length: 90 }, (_, i) => ({ a: Math.random() * Math.PI * 2, r: Math.sqrt(Math.random()), ph: Math.random() * 6.28, s: 0.6 + Math.random() * 1.6 }));

export function drawSeed(ctx, kind, x, y, alpha, t, V, rgb, accent = rgb) {
  if (alpha <= 0.01) return;
  const hb = heartbeat(t), R = 46 * (1 + 0.07 * hb + 0.15 * V.e);
  ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'source-over';
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 2.6);
  glow.addColorStop(0, `rgba(${accent},${0.28 * alpha})`); glow.addColorStop(1, `rgba(${accent},0)`);
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, R * 2.6, 0, 7); ctx.fill();
  if (kind === 'nucleus') {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, `rgba(${rgb},${0.75 * alpha})`); g.addColorStop(0.6, `rgba(${rgb},${0.35 * alpha})`); g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(${accent},${0.35 * alpha * (0.5 + hb * 0.5)})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, R * (1.3 + hb * 0.15), 0, 7); ctx.stroke();
  } else if (kind === 'spiral') {
    ctx.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const f = i / 70, a = f * Math.PI * 3.2 + t * 0.25, r = R * (0.12 + f * 0.95);
      const a2 = (i + 1) / 70 * Math.PI * 3.2 + t * 0.25, r2 = R * (0.12 + (i + 1) / 70 * 0.95);
      ctx.strokeStyle = `rgba(${rgb},${alpha * (0.85 - f * 0.6)})`; ctx.lineWidth = (7 - f * 5) * (1 + hb * 0.12);
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.85); ctx.lineTo(Math.cos(a2) * r2, Math.sin(a2) * r2 * 0.85); ctx.stroke();
    }
  } else {
    // a curled, C-shaped cluster: a vague, early human form
    for (const p of SEED_PTS) {
      const th = 0.6 + p.a * 0.78, rr = R * (0.55 + 0.3 * p.r);
      let px = Math.cos(th) * rr * 0.8, py = Math.sin(th) * rr;
      px += Math.sin(t * 0.7 + p.ph) * 3; py += Math.cos(t * 0.6 + p.ph) * 3;
      const hx = -R * 0.15, hy = -R * 0.55; // head of the curl
      if (p.r < 0.3) { px = hx + Math.cos(p.a) * R * 0.32 * p.r * 3; py = hy + Math.sin(p.a) * R * 0.32 * p.r * 3; }
      const sz = p.s * (1 + hb * 0.25);
      ctx.fillStyle = `rgba(${rgb},${alpha * (0.35 + 0.5 * (1 - p.r))})`;
      ctx.beginPath(); ctx.arc(px, py, sz * 1.6, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

// ---------- the thinking core ----------
// Always present inside the head, because the mind is always there. It has its own slow motion
// and no single centre. In silence it drifts down and becomes the seed.
export const CORES = [['cloud', 'Churning cloud'], ['thoughts', 'Drifting thoughts'], ['glow', 'Swelling glow'], ['none', 'None']];
const THOUGHTS = Array.from({ length: 42 }, (_, i) => ({ a: 0.08 + Math.random() * 0.3, b: 0.07 + Math.random() * 0.28, p: Math.random() * 6.28, q: Math.random() * 6.28, s: 0.8 + Math.random() * 2.2, tw: 0.3 + Math.random() * 0.8, out: Math.random() }));

export function drawCore(ctx, kind, x, y, R, t, e, pal, alpha, additive) {
  if (kind === 'none' || alpha <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = additive ? 'lighter' : 'source-over';
  const blob = (bx, by, r, col, a) => {
    const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.5, `rgba(${col},${a * 0.45})`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill();
  };
  const A = alpha * (0.55 + 0.45 * Math.min(1, e * 1.5));
  if (kind === 'cloud') {
    // several soft masses folding over each other, slowly, never settling on one middle
    for (let j = 0; j < 6; j++) {
      const ang = t * 0.17 * (j % 2 ? 1 : -1) + j * 1.05 + 0.7 * Math.sin(t * 0.23 + j);
      const rr = R * 0.38 * (0.55 + 0.45 * Math.sin(t * 0.31 + j * 2.1));
      const r = R * (0.62 + 0.16 * Math.sin(t * 0.4 + j * 1.3) + 0.2 * e);
      blob(Math.cos(ang) * rr, Math.sin(ang) * rr * 1.15, r, j % 2 ? pal.warm : pal.warmHi, A * 0.24);
    }
  } else if (kind === 'thoughts') {
    blob(0, 0, R * 1.05, pal.warm, A * 0.16);
    for (const d of THOUGHTS) {
      // each thought wanders on its own slow path; when the voice rises some drift outward
      let px = (Math.sin(t * d.a + d.p) * 0.6 + Math.sin(t * d.b * 0.7 + d.q * 2) * 0.4) * R * 0.75, py = (Math.sin(t * d.b + d.q) * 0.6 + Math.sin(t * d.a * 0.8 + d.p * 2) * 0.4) * R * 0.85;
      const push = 1 + e * 0.9 * d.out; px *= push; py *= push;
      const tw = 0.5 + 0.5 * Math.sin(t * d.tw + d.p * 3);
      blob(px, py, d.s * 2.6, pal.warmHi, A * (0.2 + 0.45 * tw));
    }
  } else {
    const wx = Math.sin(t * 0.21) * R * 0.12, wy = Math.cos(t * 0.17) * R * 0.14;
    const r = R * (0.95 + 0.12 * Math.sin(t * 0.5) + 0.35 * e);
    blob(wx, wy, r, pal.warm, A * 0.42); blob(-wx * 0.6, -wy * 0.6, r * 0.55, pal.warmHi, A * 0.3);
  }
  ctx.restore();
}

// ---------- interior texture ----------
// Very fine, faint puffs scattered through the inside of the body: a texture rather than a shape.
// They drift slowly and brighten a little with the voice, so the inside is never an empty gap.
export function drawTexture(ctx, pts, S, t, e, vis, pal, additive) {
  if (vis <= 0.01) return;
  const B = newLayers(), A = vis * (0.55 + 0.45 * Math.min(1, e * 1.6));
  for (const q of pts) {
    const ang = q.a + Math.sin(t * 0.3 + q.p) * 0.6;
    const L = (5 + 9 * q.z + 8 * e) * S, w = (0.7 + 0.6 * q.z) * S;
    const dx = Math.cos(ang), dy = Math.sin(ang), x = q.x - dx * L * 0.5, y = q.y - dy * L * 0.5;
    blade(B, x, y, dx, dy, 0, L, w, 0);
  }
  ctx.save(); ctx.globalCompositeOperation = additive ? 'lighter' : 'source-over'; ctx.filter = `blur(${(0.8 * S).toFixed(2)}px)`;
  fillLayers(ctx, B, pal.grad('w', 4), 0.32 * A);
  ctx.restore();
}
