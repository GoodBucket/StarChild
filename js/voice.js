// Voice analysis. Both sources (live mic and demo) produce the same `out` shape:
// { e, modes:{silent,whisper,mumble,talk,shout,growl,scream}, bands:[low,mid,high], syll, wave:Float32Array(128), feat:{...} }

export const MODES = ['silent', 'whisper', 'mumble', 'talk', 'shout', 'growl', 'scream'];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function blank() {
  const modes = {}; MODES.forEach(m => modes[m] = m === 'silent' ? 1 : 0);
  return { e: 0, modes, bands: [0, 0, 0], syll: 0, wave: new Float32Array(128), feat: {} };
}

function smoothModes(cur, target, rate) {
  let sum = 0; for (const m of MODES) sum += target[m];
  sum = sum || 1;
  for (const m of MODES) cur[m] += (target[m] / sum - cur[m]) * rate;
}

export class MicVoice {
  constructor() {
    this.kind = 'mic'; this.out = blank();
    this.floorDb = -60; this.refDb = null; this.autoRef = -32; this.refPitch = 150;
    this.pitch = 150; this.eSlow = 0; this.cal = null;
    this.bandFloor = [-60, -60, -60];
  }
  async start() {
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    // Raw signal: no auto gain or noise suppression, so the real dynamics survive.
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    this.src = this.ctx.createMediaStreamSource(stream);
    this.an = this.ctx.createAnalyser(); this.an.fftSize = 2048; this.an.smoothingTimeConstant = 0;
    this.src.connect(this.an);
    this.td = new Float32Array(2048); this.fd = new Float32Array(1024); this.ds = new Float32Array(1024);
    this.sr = this.ctx.sampleRate; this.hz = this.sr / 2048;
  }
  calibrate(sec = 4) { this.cal = { t: 0, dur: sec, db: [], pitch: [] }; }

  update(dt) {
    const o = this.out, td = this.td, fd = this.fd;
    this.an.getFloatTimeDomainData(td); this.an.getFloatFrequencyData(fd);

    // Loudness
    let s = 0, pk = 0;
    for (let i = 0; i < td.length; i++) { const v = td[i]; s += v * v; const a = v < 0 ? -v : v; if (a > pk) pk = a; }
    const rms = Math.sqrt(s / td.length), db = 20 * Math.log10(rms + 1e-9);
    if (db < this.floorDb) this.floorDb += (db - this.floorDb) * Math.min(1, dt * 3);
    else this.floorDb += (db - this.floorDb) * Math.min(1, dt * 0.02);
    const active = sm(db, this.floorDb + 7, this.floorDb + 13);

    // Spectrum: brightness (centroid), noisiness (flatness), bass build-up (proximity), bands
    const hz = this.hz; let sp = 0, sfp = 0, ln = 0, nFl = 0, pFl = 0, pLow = 0, pMid = 0, pHigh = 0, pBass = 0, pBody = 0;
    for (let i = 2; i < fd.length; i++) {
      const f = i * hz; if (f > 8000) break;
      const p = Math.pow(10, fd[i] / 10);
      sp += p; sfp += p * f;
      if (f >= 300 && f <= 6000) { ln += Math.log(p + 1e-20); pFl += p; nFl++; }
      if (f >= 80 && f < 300) pLow += p; else if (f >= 300 && f < 2000) pMid += p; else if (f >= 2000) pHigh += p;
      if (f >= 60 && f < 250) pBass += p; else if (f >= 250 && f < 2000) pBody += p;
    }
    const centroid = sp > 0 ? sfp / sp : 0;
    const flat = nFl ? Math.exp(ln / nFl) / (pFl / nFl + 1e-20) : 0;
    const bassRatio = pBass / (pBody + 1e-20);
    const bdb = [pLow, pMid, pHigh].map(p => 10 * Math.log10(p + 1e-20));
    const bands = bdb.map((v, i) => {
      if (v < this.bandFloor[i]) this.bandFloor[i] += (v - this.bandFloor[i]) * Math.min(1, dt * 3);
      else this.bandFloor[i] += (v - this.bandFloor[i]) * Math.min(1, dt * 0.02);
      return clamp((v - this.bandFloor[i] - 6) / 34);
    });

    // Pitch by autocorrelation (downsampled by 2)
    const ds = this.ds; for (let i = 0; i < 1024; i++) ds[i] = (td[2 * i] + td[2 * i + 1]) * 0.5;
    const sr2 = this.sr / 2, N = 512, minLag = Math.floor(sr2 / 1100), maxLag = Math.min(511, Math.floor(sr2 / 70));
    let r0 = 0; for (let i = 0; i < N; i++) r0 += ds[i] * ds[i];
    let best = 0, bestLag = 0, dipped = false;
    if (r0 > 1e-7) {
      for (let lag = minLag; lag <= maxLag; lag++) {
        let r = 0; for (let i = 0; i < N; i++) r += ds[i] * ds[i + lag];
        const nr = r / r0;
        if (!dipped) { if (nr < 0.25) dipped = true; continue; }
        if (nr > best) { best = nr; bestLag = lag; }
      }
    }
    const clarity = clamp(best);
    if (bestLag && clarity > 0.5 && active > 0.5) this.pitch += (sr2 / bestLag - this.pitch) * Math.min(1, dt * 10);
    const voiced = sm(clarity, 0.45, 0.75) * active;

    // Reference loudness ("normal talking") — from sound check, else slowly learned
    // (the first ~20 s of voiced speech learn fast and from a wide window, then it settles)
    if (active > 0.8 && clarity > 0.6) {
      this.learnT = (this.learnT || 0) + dt;
      const early = this.learnT < 20;
      if (Math.abs(db - this.autoRef) < (early ? 25 : 9)) this.autoRef += (db - this.autoRef) * Math.min(1, dt * (early ? 0.5 : 0.08));
    }
    const ref = this.refDb ?? this.autoRef;
    const rel = db - ref;
    const rough = active * sm(0.8 - clarity, 0.05, 0.35) * (1 - sm(flat, 0.25, 0.45));

    // Classification (soft scores)
    const whisper = active * sm(flat, 0.16, 0.32) * (1 - voiced) * (1 - sm(rel, 6, 12));
    const scream = active * sm(rel, 7, 14) * Math.max(voiced * sm(this.pitch, 340, 520), sm(centroid, 2000, 3200));
    const lowTone = Math.max(voiced * (1 - sm(this.pitch, 115, 185)), (1 - voiced) * (1 - sm(centroid, 700, 1400)));
    const growl = active * (1 - whisper) * sm(rel, -4, 3) * lowTone * Math.max(rough, sm(bassRatio, 1.0, 2.5)) * (1 - scream);
    const shout = active * sm(rel, 4, 10) * (1 - scream) * (1 - growl);
    const mumble = active * (1 - whisper) * (1 - sm(rel, -10, -4)) * (1 - growl);
    const talk = active * Math.max(0, 1 - whisper - scream - growl - shout - mumble);
    smoothModes(o.modes, { silent: 1 - active, whisper, mumble, talk, shout, growl, scream }, Math.min(1, dt * 7));

    // Energy: 0 at floor, ~0.5 at normal talk, 1 at a big shout
    const e = clamp((db - (this.floorDb + 6)) / ((ref + 14) - (this.floorDb + 6)));
    o.e = e;
    this.eSlow += (e - this.eSlow) * Math.min(1, dt * 3);
    o.syll = clamp((e - this.eSlow) * 4);
    o.bands = bands.map(b => b * active);
    for (let i = 0; i < 128; i++) o.wave[i] = td[i * 16] / (pk + 1e-4) * e;
    o.feat = { db, rel, floor: this.floorDb, ref, pitch: this.pitch, clarity, centroid, flat, bassRatio, rough, calibrated: this.refDb != null };

    if (this.cal) {
      this.cal.t += dt;
      if (active > 0.8) { this.cal.db.push(db); if (clarity > 0.6) this.cal.pitch.push(this.pitch); }
      if (this.cal.t >= this.cal.dur) {
        const med = a => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
        if (this.cal.db.length > 20) { this.refDb = med(this.cal.db); if (this.cal.pitch.length > 10) this.refPitch = med(this.cal.pitch); this.autoRef = this.refDb; this.calResult = 'ok'; }
        else this.calResult = 'quiet';
        this.cal = null;
      }
    }
    return o;
  }
}

// Scripted demo voice, plus manual "try a voice" overrides.
const SCRIPT = [['talk', 6], ['silent', 2.5], ['whisper', 5], ['talk', 4], ['shout', 2.2], ['silent', 3], ['growl', 4], ['talk', 3], ['swear', 0.1], ['talk', 2], ['scream', 3], ['silent', 16]];
const LEVEL = { silent: 0, whisper: 0.22, mumble: 0.18, talk: 0.45, shout: 0.82, growl: 0.62, scream: 1 };
const BANDS = { silent: [0, 0, 0], whisper: [0.05, 0.2, 0.75], mumble: [0.4, 0.3, 0.05], talk: [0.4, 0.7, 0.35], shout: [0.45, 0.85, 0.7], growl: [1, 0.45, 0.1], scream: [0.4, 0.8, 1] };

export class DemoVoice {
  constructor() { this.kind = 'demo'; this.out = blank(); this.t = 0; this.i = 0; this.segT = 0; this.force = null; this.forceT = 0; this.onSwear = null; this.eSlow = 0; }
  trigger(mode) {
    if (mode === 'swear') { this.onSwear?.('(demo swear)'); return; }
    this.force = mode; this.forceT = mode === 'silent' ? 20 : 5;
  }
  calibrate() {}
  update(dt) {
    this.t += dt; const t = this.t, o = this.out;
    let mode;
    if (this.force) { mode = this.force; this.forceT -= dt; if (this.forceT <= 0) this.force = null; }
    else {
      this.segT += dt;
      if (this.segT > SCRIPT[this.i][1]) { this.segT = 0; this.i = (this.i + 1) % SCRIPT.length; if (SCRIPT[this.i][0] === 'swear') this.onSwear?.('(demo swear)'); }
      mode = SCRIPT[this.i][0]; if (mode === 'swear') mode = 'talk';
    }
    const speaking = mode !== 'silent';
    const syl = speaking ? Math.abs(Math.sin(t * (mode === 'growl' ? 5 : 8.3))) * (0.55 + 0.45 * Math.sin(t * 2.1 + 1)) : 0;
    const gap = speaking && mode !== 'scream' && mode !== 'growl' && (t % 2.7) > 2.35 ? 0.15 : 1;
    const target = LEVEL[mode] * (0.55 + 0.45 * syl) * gap;
    o.e += (target - o.e) * Math.min(1, dt * (target > o.e ? 14 : 5));
    this.eSlow += (o.e - this.eSlow) * Math.min(1, dt * 3);
    o.syll = clamp((o.e - this.eSlow) * 4);
    const tgt = {}; for (const m of [...Object.keys(LEVEL)]) tgt[m] = m === mode ? 1 : 0;
    if (gap < 1) { tgt.silent = 0.6; }
    smoothModes(o.modes, tgt, Math.min(1, dt * 6));
    o.bands = BANDS[mode].map((b, i) => clamp(b * (0.5 + 0.5 * Math.abs(Math.sin(t * (6 + i * 3.7) + i)))) * (o.e > 0.02 ? 1 : 0));
    const f = { whisper: 9, mumble: 3, talk: 5, shout: 6, growl: 2, scream: 11, silent: 1 }[mode];
    for (let i = 0; i < 128; i++) {
      const x = i / 128;
      let w = Math.sin(x * Math.PI * 2 * f + t * 13) * 0.6 + Math.sin(x * Math.PI * 2 * f * 2.3 - t * 7) * 0.3;
      if (mode === 'whisper' || mode === 'growl') w += (Math.random() - 0.5) * 0.6;
      o.wave[i] = w * o.e;
    }
    o.feat = { demo: mode };
    return o;
  }
}
