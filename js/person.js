// The person: a skeleton of joints in stage pixels (1280×720), drawn as a soft shadow,
// plus "emitters" just outside the body outline where the voice effects grow from.

export const JOINTS = ['head', 'neck', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'hipL', 'hipR', 'knL', 'knR', 'anL', 'anR'];

// Poses relative to the pelvis (y down), body ~450 px tall.
const NEUTRAL = { head: [0, -330], neck: [0, -282], shL: [-58, -268], shR: [58, -268], elL: [-88, -178], elR: [88, -178], wrL: [-104, -94], wrR: [104, -94], hipL: [-32, 0], hipR: [32, 0], knL: [-36, 118], knR: [36, 118], anL: [-40, 232], anR: [40, 232] };
const POSES = {
  scream: { head: [0, -338], elL: [-112, -330], wrL: [-150, -425], elR: [112, -330], wrR: [150, -425], knL: [-58, 114], anL: [-80, 228], knR: [58, 114], anR: [80, 228] },
  shout: { head: [0, -334], elL: [-122, -232], wrL: [-182, -262], elR: [122, -232], wrR: [182, -262], knL: [-44, 116], anL: [-52, 230], knR: [44, 116], anR: [52, 230] },
  whisper: { head: [6, -320], neck: [3, -276], elL: [-52, -192], wrL: [-14, -250], elR: [52, -192], wrR: [16, -254] },
  growl: { head: [0, -296], neck: [0, -258], shL: [-64, -248], shR: [64, -248], elL: [-100, -170], wrL: [-86, -98], elR: [100, -170], wrR: [86, -98], knL: [-50, 110], knR: [50, 110], anL: [-56, 232], anR: [56, 232] },
};
const POSE_KEYS = Object.keys(POSES);

export class SimFigure {
  constructor() {
    this.w = { scream: 0, shout: 0, whisper: 0, growl: 0, talk: 0 };
    this.x = 640; this.depth = 0; this.J = {};
    JOINTS.forEach(j => this.J[j] = { x: 0, y: 0 });
    this.headR = 36; this.present = true;
  }
  update(dt, t, V, targetX, targetDepth) {
    const m = V.modes;
    for (const k of POSE_KEYS) this.w[k] += (m[k] - this.w[k]) * Math.min(1, dt * 2.2);
    this.w.talk += (m.talk - this.w.talk) * Math.min(1, dt * 3);
    this.x += (targetX - this.x) * Math.min(1, dt * 3);
    this.depth += (targetDepth - this.depth) * Math.min(1, dt * 3);
    const s = 1 + this.depth * 0.14;
    const sway = Math.sin(t * 0.6) * 6, bob = Math.sin(t * 1.2) * 2;
    const px = this.x + sway, py = 690 - 232 * s;
    for (const j of JOINTS) {
      let [x, y] = NEUTRAL[j];
      for (const k of POSE_KEYS) { const p = POSES[k][j]; if (p) { x += (p[0] - NEUTRAL[j][0]) * this.w[k]; y += (p[1] - NEUTRAL[j][1]) * this.w[k]; } }
      if (j === 'wrL' || j === 'elL') { x += Math.sin(t * 2.3) * 18 * this.w.talk * (j === 'wrL' ? 1 : 0.4); y += Math.cos(t * 1.7) * 22 * this.w.talk * (j === 'wrL' ? 1 : 0.4); }
      if (j === 'wrR' || j === 'elR') { x += Math.sin(t * 1.9 + 2) * 16 * this.w.talk * (j === 'wrR' ? 1 : 0.4); y += Math.cos(t * 2.4 + 1) * 26 * this.w.talk * (j === 'wrR' ? 1 : 0.4); }
      if (j === 'head' || j === 'neck') { x += Math.sin(t * 0.9) * 4; y += bob; }
      this.J[j].x = px + x * s; this.J[j].y = py + y * s;
    }
    this.headR = 36 * s; this.scale = s;
    return this;
  }
}

const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
export function anchors(J) {
  const pelvis = mid(J.hipL, J.hipR), neck = J.neck;
  return { pelvis, chest: { x: neck.x * 0.6 + pelvis.x * 0.4, y: neck.y * 0.6 + pelvis.y * 0.4 }, head: J.head };
}

// Apply presence/size scaling around an anchor point.
export function transformJoints(J, a, S, out) {
  for (const j of JOINTS) { out[j] = out[j] || { x: 0, y: 0 }; out[j].x = a.x + (J[j].x - a.x) * S; out[j].y = a.y + (J[j].y - a.y) * S; }
  return out;
}

// Draw the body silhouette (k scales limb thickness: 1 = full outline, ~0.45 = inner core).
export function drawBody(ctx, J, headR, S, k, color) {
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const seg = (a, b, w) => { ctx.lineWidth = w * S * k; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
  const pel = mid(J.hipL, J.hipR);
  // torso
  const tk = k;
  ctx.beginPath();
  const c = { x: (J.shL.x + J.shR.x + J.hipL.x + J.hipR.x) / 4, y: (J.shL.y + J.shR.y + J.hipL.y + J.hipR.y) / 4 };
  const sh = p => ({ x: c.x + (p.x - c.x) * tk, y: c.y + (p.y - c.y) * (0.75 + 0.25 * tk) });
  const pts = [sh({ x: J.shL.x - 6 * S, y: J.shL.y }), sh({ x: J.shR.x + 6 * S, y: J.shR.y }), sh({ x: J.hipR.x + 14 * S, y: J.hipR.y + 8 * S }), sh({ x: J.hipL.x - 14 * S, y: J.hipL.y + 8 * S })];
  ctx.moveTo(pts[0].x, pts[0].y); pts.slice(1).forEach(p => ctx.lineTo(p.x, p.y)); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 30 * S * k; ctx.stroke();
  seg(J.neck, mid(J.shL, J.shR), 30);
  seg(J.neck, { x: J.neck.x + (J.head.x - J.neck.x) * 0.45, y: J.neck.y + (J.head.y - J.neck.y) * 0.45 }, 26);
  seg(J.shL, J.elL, 30); seg(J.elL, J.wrL, 23);
  seg(J.shR, J.elR, 30); seg(J.elR, J.wrR, 23);
  seg(J.hipL, J.knL, 42); seg(J.knL, J.anL, 31);
  seg(J.hipR, J.knR, 42); seg(J.knR, J.anR, 31);
  seg(J.hipL, J.hipR, 44); seg(pel, mid(J.shL, J.shR), 40);
  // hands and feet
  ctx.beginPath(); ctx.arc(J.wrL.x, J.wrL.y, 13 * S * k, 0, 7); ctx.arc(J.wrR.x, J.wrR.y, 13 * S * k, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(J.anL.x - 8 * S, J.anL.y + 6 * S, 22 * S * k, 10 * S * k, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(J.anR.x + 8 * S, J.anR.y + 6 * S, 22 * S * k, 10 * S * k, 0, 0, 7); ctx.fill();
  // the head has no edge: it fades out from the middle (the colour is replaced later, alpha is kept)
  const hr = headR * S * k * 1.3;
  if (hr > 0.5) {
    ctx.save(); ctx.translate(J.head.x, J.head.y); ctx.scale(1, 1.18);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, hr);
    g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.45, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, hr, 0, 7); ctx.fill(); ctx.restore();
  }
}

// Emitters: fixed counts per segment so smoothing arrays stay aligned frame to frame.
// Points scattered through the inside of the body (torso, limbs, head) for the fine interior
// texture. Fixed random positions per segment, so they move with the body instead of flickering.
const SEGS = [['neck', 'pel', 50, 70], ['shL', 'elL', 15, 14], ['elL', 'wrL', 12, 12], ['shR', 'elR', 15, 14], ['elR', 'wrR', 12, 12],
  ['hipL', 'knL', 20, 18], ['knL', 'anL', 15, 16], ['hipR', 'knR', 20, 18], ['knR', 'anR', 15, 16]];
const IPTS = []; { let k = 0; for (let s = 0; s < SEGS.length; s++) for (let i = 0; i < SEGS[s][3]; i++, k++) IPTS.push({ s, f: Math.random(), l: Math.random() * 2 - 1, a: Math.random() * 6.283, p: Math.random() * 6.283, z: Math.random() }); for (let i = 0; i < 30; i++) IPTS.push({ s: -1, f: Math.random(), l: Math.random(), a: Math.random() * 6.283, p: Math.random() * 6.283, z: Math.random() }); }
export function interiorPoints(J, headR, S, out = []) {
  const pel = mid(J.hipL, J.hipR), get = k => k === 'pel' ? pel : J[k];
  for (let i = 0; i < IPTS.length; i++) {
    const q = IPTS[i], o = out[i] || (out[i] = {});
    if (q.s < 0) { const r = Math.sqrt(q.l) * headR * 0.85 * S; o.x = J.head.x + Math.cos(q.a) * r; o.y = J.head.y + Math.sin(q.a) * r * 1.18; }
    else {
      const [ka, kb, w] = SEGS[q.s], a = get(ka), b = get(kb), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
      o.x = a.x + dx * q.f - dy / L * q.l * w * S * 0.85; o.y = a.y + dy * q.f + dx / L * q.l * w * S * 0.85;
    }
    o.a = q.a; o.p = q.p; o.z = q.z;
  }
  out.length = IPTS.length;
  return out;
}

// within: emitters sit inside the body (on the limb's centre line, scattered through the head)
// and carry `depth`, the distance their spikes travel before they leave the body. Otherwise
// they sit on the outline, as before.
const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function buildEmitters(J, headR, S, out = [], within = false) {
  let n = 0;
  const put = (x, y, nx, ny, region, u, ext, chain, depth = 0) => {
    const e = out[n] || (out[n] = {});
    e.x = x; e.y = y; e.nx = nx; e.ny = ny; e.region = region; e.u = u; e.ext = ext; e.chain = chain; e.i = n; e.depth = depth; n++;
  };
  let chain = 0;
  const side = (a, b, w, region, u0, u1, count, extEnd) => {
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    for (const sg of [1, -1]) {
      chain++;
      for (let i = 0; i < count; i++) {
        const f = i / (count - 1);
        // within: each spike starts somewhere across the limb's width, some even past the middle,
        // so there is no line (no spine) where they all begin
        const o = within ? hash(n * 7 + 3) * 1.3 - 0.45 : 1;
        put(a.x + dx * f + sg * nx * w * S * o, a.y + dy * f + sg * ny * w * S * o, sg * nx, sg * ny, region, u0 + (u1 - u0) * f, extEnd && f > 0.75 ? 1 : 0, chain, within ? w * S * (1 - o) * 0.9 : 0);
      }
    }
  };
  const cap = (a, b, r, region) => { // fan of emitters beyond the end of a limb (hands, feet)
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx);
    chain++;
    for (let i = 0; i < 5; i++) {
      const a2 = ang + (i - 2) * 0.55, c = Math.cos(a2), s = Math.sin(a2);
      if (within) put(b.x, b.y, c, s, region, 1, 1, chain, r * S);
      else put(b.x + c * r * S, b.y + s * r * S, c, s, region, 1, 1, chain);
    }
  };
  const pel = mid(J.hipL, J.hipR);
  side(J.neck, pel, 58, 'core', 0.05, 0.3, 10, false);
  side(J.shL, J.elL, 16, 'arm', 0.35, 0.65, 6, false); side(J.elL, J.wrL, 13, 'arm', 0.65, 1, 6, true);
  side(J.shR, J.elR, 16, 'arm', 0.35, 0.65, 6, false); side(J.elR, J.wrR, 13, 'arm', 0.65, 1, 6, true);
  side(J.hipL, J.knL, 22, 'leg', 0.35, 0.7, 7, false); side(J.knL, J.anL, 17, 'leg', 0.7, 1, 7, true);
  side(J.hipR, J.knR, 22, 'leg', 0.35, 0.7, 7, false); side(J.knR, J.anR, 17, 'leg', 0.7, 1, 7, true);
  cap(J.elL, J.wrL, 18, 'arm'); cap(J.elR, J.wrR, 18, 'arm');
  cap(J.knL, J.anL, 16, 'leg'); cap(J.knR, J.anR, 16, 'leg');
  chain++;
  const hr = headR + 5;
  for (let i = 0; i < 22; i++) {
    const a = -Math.PI / 2 + (i / 22) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    if (within) {
      // scattered through the head, so the spikes have no single centre they converge on
      const ja = hash(i) * Math.PI * 2, jr = Math.sqrt(hash(i + 50)) * hr * 0.45 * S;
      const x = J.head.x + Math.cos(ja) * jr, y = J.head.y + Math.sin(ja) * jr * 1.18;
      put(x, y, c, s, 'head', 0.15, s < -0.55 ? 1 : 0, chain, Math.max(4, hr * S * 1.1 - jr * (Math.cos(ja) * c + Math.sin(ja) * s)));
    } else put(J.head.x + c * hr * S, J.head.y + s * hr * 1.18 * S, c, s, 'head', 0.15, s < -0.55 ? 1 : 0, chain);
  }
  out.length = n;
  return out;
}
