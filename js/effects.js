// Voice effects grown from the body's emitters. Every style is nearly transparent close to the
// body and strongest at its outer edge (the opposite of the shadow, which fades outward).

export const STYLES = [
  ['bars', 'Spectrum bars'],
  ['wire', 'Wireframe membrane'],
  ['strands', 'Flowing strands'],
  ['glass', 'Liquid glass'],
  ['rings', 'Neon rings'],
];

const NB = 6; // alpha buckets (inner → outer)
const bucketAlpha = b => 0.04 + 0.86 * Math.pow((b + 1) / NB, 1.3);
const newBuckets = () => Array.from({ length: NB }, () => new Path2D());
const bk = f => Math.min(NB - 1, Math.max(0, Math.floor(f * NB)));
const noise = (a, b) => Math.sin(a * 1.7 + Math.sin(b * 1.3 + a * 0.7) * 2.1) * 0.5 + 0.5;

// How far each emitter reaches, from the voice state.
export function emitterAmp(p, V, set, t, hist) {
  const m = V.modes;
  const band = p.region === 'leg' ? V.bands[0] : p.region === 'head' ? V.bands[2] : V.bands[1];
  let pulse;
  if (set.pulse === 'pitch') pulse = band * (0.4 + V.e) * 1.4;
  else if (set.pulse === 'syllable') pulse = V.syll * 1.5 + V.e * 0.5;
  else { const d = Math.min(hist.length - 1, Math.round(Math.abs(p.u - 0.15) * 36)); pulse = hist[d] * 1.4 + V.e * 0.3; }
  let A = 0.1 * m.mumble + 0.05 * m.whisper
    + m.talk * (0.2 + pulse * 0.85)
    + m.shout * (p.region === 'head' ? 2.1 : 0.4) * (0.6 + V.e)
    + m.scream * 2.3 * (0.75 + V.e * 0.5) * (0.85 + 0.3 * noise(t * 9, p.i))
    + m.growl * (p.region === 'core' ? 1.7 : 0.3) * (0.55 + 0.45 * Math.abs(Math.sin(t * 19)));
  if (p.ext) A += m.whisper * 2.6 * (0.7 + 0.3 * Math.sin(t * 0.9 + p.i));
  return A;
}

export function drawStyle(ctx, style, E, amps, V, t, S, an) {
  const off = (6 + 10 * V.modes.mumble) * S;
  const unit = 95 * S;
  if (style === 'bars') return bars(ctx, E, amps, off, unit, S);
  if (style === 'wire') return wire(ctx, E, amps, off, unit, S, t);
  if (style === 'strands') return strands(ctx, E, amps, off, unit, S, t, V);
  if (style === 'glass') return glass(ctx, E, amps, off, unit, S, t, V);
  if (style === 'rings') return rings(ctx, E, amps, off, unit, S, t, V, an);
}

function bars(ctx, E, amps, off, unit, S) {
  const B = newBuckets(), step = 6 * S, dash = 3.6 * S;
  for (let i = 0; i < E.length; i++) {
    const p = E[i], L = amps[i] * unit; if (L < 2) continue;
    const n = Math.max(1, Math.floor(L / step));
    for (let k = 0; k < n; k++) {
      const d0 = off + k * step, d1 = d0 + dash, b = B[bk((k + 0.5) / Math.max(n, 6))];
      b.moveTo(p.x + p.nx * d0, p.y + p.ny * d0); b.lineTo(p.x + p.nx * d1, p.y + p.ny * d1);
    }
  }
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'butt'; ctx.lineWidth = 3.2 * S;
  B.forEach((path, b) => { ctx.strokeStyle = `rgba(105,185,255,${bucketAlpha(b)})`; ctx.stroke(path); });
}

function wire(ctx, E, amps, off, unit, S, t) {
  const K = 5, B = newBuckets(), P = [];
  for (let i = 0; i < E.length; i++) {
    const p = E[i], L = amps[i] * unit * 0.9, row = [];
    for (let k = 0; k <= K; k++) {
      const f = k / K, d = off + f * L * (0.7 + 0.3 * noise(t * 2 + k, i * 0.7));
      const tw = Math.sin(t * 1.5 + i * 0.6 + k) * 4 * S * f;
      row.push([p.x + p.nx * d - p.ny * tw, p.y + p.ny * d + p.nx * tw]);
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
  ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 1 * S + 0.4;
  B.forEach((path, b) => { ctx.strokeStyle = `rgba(150,240,255,${bucketAlpha(b) * 0.9})`; ctx.stroke(path); });
}

const STRAND_COLS = ['156,195,107', '214,194,122', '231,166,200', '184,216,200', '199,162,106'];
function strands(ctx, E, amps, off, unit, S, t, V) {
  const C = STRAND_COLS.map(() => newBuckets()), N = 12;
  for (let i = 0; i < E.length; i++) {
    const p = E[i], L = amps[i] * unit * 1.5; if (L < 3) continue;
    for (let s = 0; s < 2; s++) {
      let x = p.x + p.nx * off, y = p.y + p.ny * off, ang = Math.atan2(p.ny, p.nx) + (s - 0.5) * 0.3;
      const B = C[(i + s * 2) % C.length], stepL = L / N;
      for (let k = 0; k < N; k++) {
        ang += Math.sin(t * 0.8 + i * 0.37 + k * 0.45 + s * 2) * 0.22;
        const nx = x + Math.cos(ang) * stepL, ny = y + Math.sin(ang) * stepL;
        const b = B[bk(k / N)]; b.moveTo(x, y); b.lineTo(nx, ny); x = nx; y = ny;
      }
    }
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round'; ctx.lineWidth = 1.3 * S + 0.3;
  C.forEach((B, c) => B.forEach((path, b) => { ctx.strokeStyle = `rgba(${STRAND_COLS[c]},${bucketAlpha(b)})`; ctx.stroke(path); }));
}

function glass(ctx, E, amps, off, unit, S, t) {
  const tube = newBuckets(), clear = newBuckets(), hi = newBuckets(), N = 10;
  for (let i = 0; i < E.length; i += 2) {
    const p = E[i], L = amps[i] * unit * 1.4; if (L < 4) continue;
    let x = p.x + p.nx * off, y = p.y + p.ny * off, ang = Math.atan2(p.ny, p.nx);
    const T = (i / 2) % 3 === 0 ? clear : tube, stepL = L / N;
    for (let k = 0; k < N; k++) {
      ang += Math.sin(t * 0.6 + i * 0.5 + k * 0.6) * 0.38;
      const nx = x + Math.cos(ang) * stepL, ny = y + Math.sin(ang) * stepL, b = bk(k / N);
      T[b].moveTo(x, y); T[b].lineTo(nx, ny);
      const ox = -Math.sin(ang) * 3 * S, oy = Math.cos(ang) * 3 * S;
      hi[b].moveTo(x + ox, y + oy); hi[b].lineTo(nx + ox, ny + oy);
      x = nx; y = ny;
    }
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = 11 * S; tube.forEach((path, b) => { ctx.strokeStyle = `rgba(150,70,235,${bucketAlpha(b) * 0.55})`; ctx.stroke(path); });
  ctx.lineWidth = 9 * S; clear.forEach((path, b) => { ctx.strokeStyle = `rgba(215,222,245,${bucketAlpha(b) * 0.35})`; ctx.stroke(path); });
  ctx.lineWidth = 2 * S; hi.forEach((path, b) => { ctx.strokeStyle = `rgba(255,255,255,${bucketAlpha(b) * 0.75})`; ctx.stroke(path); });
}

function rings(ctx, E, amps, off, unit, S, t, V, an) {
  const reg = { core: 0, head: 0, arm: 0, leg: 0 }, cnt = { core: 0, head: 0, arm: 0, leg: 0 };
  for (let i = 0; i < E.length; i++) { reg[E[i].region] += amps[i]; cnt[E[i].region]++; }
  for (const k in reg) reg[k] /= cnt[k] || 1;
  const cols = ['80,235,255', '255,70,220', '255,150,60'];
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
  // waveform lines flowing out sideways from head, chest and hips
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

// Swearing: sharp spikes, a gut reaction. Strongest at the tips.
export function drawSpikes(ctx, sp, origin, S, t) {
  if (sp.k <= 0.01) return;
  const k = sp.k, grow = Math.min(1, (1 - k) * 6 + 0.25);
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < sp.rays.length; i++) {
    const r = sp.rays[i], a = r.a + Math.sin(t * 3 + i) * 0.02;
    const r0 = 18 * S, L = r0 + r.len * S * grow * (0.6 + 0.4 * k), w = r.w * S;
    const c = Math.cos(a), s = Math.sin(a), px = -s, py = c;
    const mx = origin.x + c * (r0 + (L - r0) * 0.45), my = origin.y + s * (r0 + (L - r0) * 0.45);
    ctx.fillStyle = `rgba(255,235,220,${0.12 * k})`;
    ctx.beginPath(); ctx.moveTo(origin.x + c * r0 + px * w, origin.y + s * r0 + py * w); ctx.lineTo(mx + px * w * 0.6, my + py * w * 0.6); ctx.lineTo(mx - px * w * 0.6, my - py * w * 0.6); ctx.lineTo(origin.x + c * r0 - px * w, origin.y + s * r0 - py * w); ctx.fill();
    ctx.fillStyle = `rgba(255,${90 + r.h * 120},${70 + r.h * 60},${0.85 * k})`;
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

export function drawSeed(ctx, kind, x, y, alpha, t, V, rgb) {
  if (alpha <= 0.01) return;
  const hb = heartbeat(t), R = 46 * (1 + 0.07 * hb + 0.15 * V.e);
  ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'source-over';
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 2.6);
  glow.addColorStop(0, `rgba(${rgb},${0.28 * alpha})`); glow.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, R * 2.6, 0, 7); ctx.fill();
  if (kind === 'nucleus') {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, `rgba(${rgb},${0.75 * alpha})`); g.addColorStop(0.6, `rgba(${rgb},${0.35 * alpha})`); g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(${rgb},${0.35 * alpha * (0.5 + hb * 0.5)})`; ctx.lineWidth = 1.5;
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
