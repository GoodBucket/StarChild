import { BACKGROUNDS, buildBackgrounds } from './backgrounds.js';
import { MicVoice, DemoVoice, MODES } from './voice.js';
import { SimFigure, anchors, transformJoints, drawBody, buildEmitters } from './person.js';
import { STYLES, STYLE_GLOW, SEEDS, CORES, emitterAmp, drawStyle, drawSpikes, newSpikes, drawSeed, drawCore } from './effects.js';
import { PALETTES, getPalette } from './palette.js';
import { WebcamBody } from './webcam.js';
import { Words } from './speech.js';
import { Feedback } from './feedback.js';

const fb = new Feedback();
const r2 = x => Math.round(x * 100) / 100;

const $ = s => document.querySelector(s);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = x => x * x * (3 - 2 * x);

// ---------- settings ----------
const DEFAULTS = {
  bg: 'bristol', mood: 'light', style: 'puff', palette: 'scene', follow: 2.5, sceneMove: 2, echo: 1,
  spikeOrigin: 'within', motion: 'flow', core: 'cloud', shadowAmt: 0.55, innerGlow: false,
  source: 'sim', pulse: 'pitch', shadow: 'auto', seed: 'cluster',
  beat: 'freeze', swearFrom: 'voice', shrinkDelay: 4, shrinkDur: 15, words: true, shareSpeech: true,
  swears: 'fuck, fucking, fucker, fucked, shit, shitty, bollocks, bastard, bloody, damn, crap, piss, pissed, arse, arsehole, wanker, twat, bugger, sod, hell',
};
const set = Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem('starchild.v1') || '{}'));
if (!STYLES.some(s => s[0] === set.style) || !set.rev2) { set.style = DEFAULTS.style; set.rev2 = true; }
const save = () => localStorage.setItem('starchild.v1', JSON.stringify(set));

const FIELDS = [
  { k: 'bg', label: 'Background', opts: BACKGROUNDS.map(b => [b.key, b.name]) },
  { k: 'sceneMove', label: 'Scene movement (the curator\'s choice: from a faint breeze to a windy, moving scene)', range: [0, 10, 0.5], unit: '' },
  { k: 'follow', label: 'Background follows the storyteller', range: [0, 6, 0.1], unit: '×' },
  { k: 'mood', label: 'Background mood', opts: [['light', 'Light-hearted: background stays put'], ['story', 'The background tells the story too']] },
  { k: 'style', label: 'Voice style', opts: STYLES },
  { k: 'palette', label: 'Colour palette (everything on screen)', opts: PALETTES },
  { k: 'spikeOrigin', label: 'Spikes start', opts: [['within', 'From within the body'], ['outline', 'At the outline']] },
  { k: 'motion', label: 'Spike movement', opts: [['flow', 'Flow outward: born slowly inside, leaving fast'], ['rooted', 'Rooted: grow and shrink in place']] },
  { k: 'core', label: 'Thinking core (inside the head, always there)', opts: CORES },
  { k: 'shadowAmt', label: 'Shadow darkness', range: [0.1, 1, 0.05], unit: '' },
  { k: 'innerGlow', label: 'Glow from inside (warm core fading to shadow at the edges)', check: true },
  { k: 'echo', label: 'Echo trail behind the storyteller', range: [0, 2, 0.1], unit: '×' },
  { k: 'source', label: 'Person', opts: [['sim', 'Simulated figure (your mouse moves them)'], ['webcam', 'Webcam outline (live body tracking)']] },
  { k: 'pulse', label: 'Limb pulse while talking', opts: [['pitch', 'By pitch range (low legs, high head)'], ['syllable', 'Together, with syllables'], ['ripple', 'Ripple out through the body']] },
  { k: 'shadow', label: 'Shadow tone', opts: [['auto', 'Auto: contrast with the background'], ['dark', 'Dark shadow'], ['light', 'Luminous mist']] },
  { k: 'seed', label: 'Silence form (the seed)', opts: SEEDS },
  { k: 'beat', label: 'Beat after a shout', opts: [['freeze', 'Freeze, then exhale'], ['collapse', 'Collapse inward'], ['echo', 'Echo afterimage']] },
  { k: 'swearFrom', label: 'Swearing spikes come from', opts: [['voice', 'Wherever the voice is'], ['core', 'The core: a gut reaction']] },
  { k: 'shrinkDelay', label: 'Silence before shrinking', range: [1, 15, 0.5], unit: 's' },
  { k: 'shrinkDur', label: 'Time to shrink to the seed', range: [3, 60, 1], unit: 's' },
  { k: 'words', label: 'Listen for words (swearing, keywords)', check: true },
  { k: 'shareSpeech', label: 'Save what I say to the feedback log for Claude', check: true },
];

function buildPanel() {
  const box = $('#fields'); box.innerHTML = '';
  for (const f of FIELDS) {
    const lab = document.createElement('label');
    if (f.check) {
      lab.className = 'check';
      lab.innerHTML = `<input type="checkbox" ${set[f.k] ? 'checked' : ''}> ${f.label}`;
      lab.querySelector('input').onchange = e => apply(f.k, e.target.checked);
    } else if (f.range) {
      lab.innerHTML = `${f.label} <span class="val">${set[f.k]} ${f.unit}</span><input type="range" min="${f.range[0]}" max="${f.range[1]}" step="${f.range[2]}" value="${set[f.k]}">`;
      const val = lab.querySelector('.val');
      lab.querySelector('input').oninput = e => { val.textContent = `${e.target.value} ${f.unit}`; apply(f.k, +e.target.value); };
    } else {
      lab.innerHTML = `${f.label}<select>${f.opts.map(([v, n]) => `<option value="${v}" ${v === set[f.k] ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
      lab.querySelector('select').onchange = e => apply(f.k, e.target.value);
    }
    box.appendChild(lab);
  }
  $('#swears').value = set.swears;
  $('#simButtons').innerHTML = '';
  for (const m of ['whisper', 'mumble', 'talk', 'shout', 'growl', 'scream', 'swear', 'silent']) {
    const b = document.createElement('button'); b.textContent = m === 'silent' ? 'silence' : m;
    b.onclick = () => { if (m === 'swear') onWord('(test)', 'swear'); else if (voice?.kind === 'demo') voice.trigger(m); else chip('Voice buttons drive the demo voice. With the mic on, use your own voice.'); };
    $('#simButtons').appendChild(b);
  }
}

function apply(k, v) {
  set[k] = v; save(); fb.event('setting', { key: k, value: v });
  if (k === 'bg') showBg(); if (k === 'source') setSource(); if (k === 'words') v ? startWords() : words.stop();
  if (k === 'style') chip(STYLES.find(s => s[0] === v)[1]);
  updateBar();
}

// ---------- stage ----------
const cv = $('#cv'), ctx = cv.getContext('2d');
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const shellCv = mk(640, 360), sctx = shellCv.getContext('2d');
const coreCv = mk(640, 360), cctx = coreCv.getContext('2d');
const haloCv = mk(640, 360), hctx = haloCv.getContext('2d');
const fxCv = mk(1280, 720), fctx = fxCv.getContext('2d');
const glowCv = mk(640, 360), gctx = glowCv.getContext('2d');
const echoCv = mk(1280, 720), ectx = echoCv.getContext('2d');
const personCv = mk(1280, 720), pctx = personCv.getContext('2d'); // the composed shadow, before it goes on stage
const pSmall = mk(640, 360), psctx = pSmall.getContext('2d');      // half-size copies for the echo trail
const fSmall = mk(640, 360), fsctx = fSmall.getContext('2d');
const trail = [];                                                   // recent body positions {t, x, y}
let vel = { x: 0, y: 0 }, prevChest = null, trailSpan = 0.4;
const ECHOES = 6;
function trailAt(time) {
  for (let i = trail.length - 1; i >= 0; i--) if (trail[i].t <= time) return trail[i];
  return trail[0];
}

const bgs = buildBackgrounds($('#bg'));
const showBg = () => { for (const k in bgs) bgs[k].el.classList.toggle('on', k === set.bg); updateBar(); };

// ---------- inputs ----------
let voice = null, started = false;
const sim = new SimFigure();
let cam = null, fig = sim;
let mx = 0, my = 0, idleT = 0;
addEventListener('pointermove', e => {
  const r = $('#stage').getBoundingClientRect();
  mx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1); my = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
  idleT = 0; document.body.classList.remove('idle');
});

async function setSource() {
  if (set.source === 'webcam') {
    if (!started) return;
    if (!cam) {
      chip('Starting webcam and body tracking…', 6);
      try { cam = new WebcamBody(); await cam.start(); chip('Webcam on. Step back so your whole body is in view.', 4); fb.event('webcam', { ok: true }); }
      catch (err) { console.error(err); fb.event('webcam', { ok: false, msg: String(err.message || err) }); cam = null; set.source = 'sim'; save(); buildPanel(); chip('Webcam unavailable: ' + (err.message || err), 6); }
    }
    fig = cam || sim;
  } else fig = sim;
}

const words = new Words(onWord);
words.onTranscript = (text, conf) => { if (set.shareSpeech && text) fb.event('said', { text, conf: r2(conf || 0), ...snapshot() }); };
function startWords() { if (!started || !set.words || voice?.kind !== 'mic') return; words.setSwears(set.swears); words.start(); }
$('#swears').onchange = e => { set.swears = e.target.value; save(); words.setSwears(set.swears); };

// ---------- state ----------
const P = { presence: 0, silT: 0, size: 1, core: 0.35, shell: 0.25, sizeKick: 0 };
let spikes = { k: 0, rays: [] };
let freezeT = 0, echoA = 0, loudT = 0, sinceLoud = 99;
let rise = 0, riseT = 0, clockGlow = 0;
const hist = new Float32Array(40);
let ampS = [], E = [], J2 = {};
let t = 0, effT = 0, last = performance.now();

let lastV = null, curMode = 'silent', candMode = 'silent', candT = 0, fpsN = 0, fpsT = 0, fps = 0, sampleT = 0, lastWordsStatus = '', pendingCal = false, milestone = '';
function snapshot() {
  const V = lastV; if (!V) return {};
  const f = V.feat, feat = {};
  for (const k of ['db', 'rel', 'pitch', 'clarity', 'centroid', 'flat', 'bassRatio', 'rough']) if (f[k] != null) feat[k] = r2(f[k]);
  const modes = {}; for (const m of MODES) if (V.modes[m] > 0.05) modes[m] = r2(V.modes[m]);
  return { mode: curMode, modes, e: r2(V.e), feat, presence: r2(P.presence), size: r2(P.size), core: r2(P.core), bg: set.bg, style: set.style, source: set.source };
}

function onWord(w, kind) {
  fb.event('word', { kind, word: kind === 'swear' ? '(swear)' : w });
  if (kind === 'swear') { spikes = newSpikes(); chip(`Heard a swear`); }
  else if (kind === 'rise') { riseT = 4; if (set.bg === 'bristol') chip(`Heard "${w}" · balloons lift`); }
  else if (kind === 'time') { clockGlow = 1; if (set.bg === 'london') chip(`Heard "${w}" · Big Ben glows`); }
}

let chipTimer;
function chip(text, sec = 2.5) { const c = $('#chip'); c.textContent = text; c.classList.add('on'); clearTimeout(chipTimer); chipTimer = setTimeout(() => c.classList.remove('on'), sec * 1000); }

function domMode(V) { let best = 'silent', bv = -1; for (const m of MODES) if (V.modes[m] > bv) { bv = V.modes[m]; best = m; } return best; }

function updateBar() {
  $('#barBg').textContent = bgs[set.bg]?.name || '';
  $('#barStyle').textContent = STYLES.find(s => s[0] === set.style)?.[1] || '';
}

const IDLE_VOICE = { e: 0, modes: Object.fromEntries(MODES.map(m => [m, m === 'silent' ? 1 : 0])), bands: [0, 0, 0], syll: 0, wave: new Float32Array(128), feat: {} };

// ---------- frame ----------
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
  idleT += dt; if (idleT > 2.5 && started) document.body.classList.add('idle');

  const V = voice ? voice.update(dt) : IDLE_VOICE;
  const m = V.modes;

  // body
  if (fig === cam) cam.update(now, dt); else sim.update(dt, t, V, 640 + mx * 430, my);
  const present = fig === sim || cam.present;

  // beats: a loud moment followed by sudden silence
  const loud = m.shout + m.scream;
  if (loud > 0.45) { loudT += dt; sinceLoud = 0; } else sinceLoud += dt;
  if (m.silent > 0.6 && sinceLoud < 0.6 && loudT > 0.3) {
    loudT = 0; fb.event('beat', { response: set.beat });
    if (set.beat === 'freeze') freezeT = 1.4;
    else if (set.beat === 'collapse') P.sizeKick = -0.32;
    else { ectx.clearRect(0, 0, 1280, 720); ectx.drawImage(fxCv, 0, 0); echoA = 1; }
  }
  if (sinceLoud > 1.2) loudT = 0;

  // presence: silence shrinks the being towards the seed, speech grows it back
  const speaking = m.silent < 0.5;
  if (!present) P.presence -= dt / 3;
  else if (!speaking) { P.silT += dt; if (P.silT > set.shrinkDelay) P.presence -= dt / set.shrinkDur; }
  else { P.silT = 0; P.presence += dt * (0.12 + V.e * 0.55); }
  P.presence = clamp(P.presence);
  const vis = smooth(P.presence), presScale = 0.12 + 0.88 * vis;

  // slow, breathing changes in size and solidity
  const kb = Math.min(1, dt / 1.3);
  const sizeT = 1 - 0.16 * m.whisper + 0.08 * m.shout + 0.28 * m.scream + 0.04 * m.growl;
  const coreT = clamp(0.32 + 0.38 * m.whisper + 0.5 * m.growl + 0.12 * m.mumble - 0.08 * m.scream, 0.12, 0.8);
  const shellT = clamp(0.26 + 0.3 * m.whisper + 0.12 * m.mumble + 0.06 * m.talk - 0.06 * m.scream, 0.12, 0.55);
  P.size += (sizeT - P.size) * kb; P.core += (coreT - P.core) * kb; P.shell += (shellT - P.shell) * kb;
  P.sizeKick += (0 - P.sizeKick) * Math.min(1, dt * 0.9);
  const coreA = Math.min(P.core, 1 - 0.18 / (1 - P.shell)); // never fully solid
  const S = presScale * P.size * (1 + P.sizeKick) * (1 + 0.012 * Math.sin(t * 1.6));
  const a0 = anchors(fig.J);
  transformJoints(fig.J, a0.chest, S, J2);
  const an = anchors(J2);
  const S2 = S * (fig.scale || 1);

  // background
  const bg = bgs[set.bg];
  const px = clamp(an.chest.x / 640 - 1, -1, 1), py = fig === sim ? my : clamp((fig.scale - 1) * 2, -1, 1);
  // The scene is always alive: a slow breeze through every layer (nearer layers sway more, and in
  // natural scenes their tops lean like grass), plus a slow sigh that swells the whole scene.
  // "Scene movement" (the curator's slider) turns this from a faint breeze into a moving scene.
  // On top: the storyteller's position. Side to side is strong; forward and back is a gentler zoom.
  const live = 0.3 + set.sceneMove * 0.4, F = set.follow;
  const sigh = Math.sin(t * Math.PI * 2 / 7.5);
  const gust = 0.6 * Math.sin(t * 0.23) + 0.4 * Math.sin(t * 0.37 + 1.3);
  for (const l of bg.layers) {
    const breeze = (0.6 * Math.sin(t * 0.5 + l.ph) + gust) * live;
    let dx = -px * l.d * bg.k * F + breeze * l.d * bg.k * 0.12;
    if (l.drift) dx += Math.sin(t * 0.05 + l.ph) * live * bg.k * 0.5;
    const dy = -py * l.d * bg.k * 0.08 * F + Math.sin(t * 0.4 + l.ph) * live * l.d * bg.k * 0.02;
    const sc = (1 + py * l.d * 0.025 * F) * (1 + sigh * 0.004 * live * (0.3 + l.d));
    const sk = bg.organic ? (0.4 * Math.sin(t * 0.8 + l.ph) + 0.6 * gust) * live * l.d * 0.6 : 0;
    l.g.setAttribute('transform', `translate(${dx.toFixed(2)} ${dy.toFixed(2)}) translate(${bg.cx} ${bg.by}) scale(${sc.toFixed(4)}) skewX(${sk.toFixed(3)}) translate(${-bg.cx} ${-bg.by})`);
  }
  riseT -= dt; rise += ((riseT > 0 ? 1 : 0) - rise) * Math.min(1, dt * (riseT > 0 ? 0.9 : 0.35));
  if (set.bg === 'bristol') document.querySelectorAll('#bal .bl').forEach((g, i) => g.setAttribute('transform', `translate(0 ${(-rise * (40 + i * 10) + Math.sin(t * 0.8 + i * 2) * 2).toFixed(1)})`));
  clockGlow = Math.max(0, clockGlow - dt * 0.35);
  if (set.bg === 'london') { $('#clk').setAttribute('r', (5 + clockGlow * 2.5).toFixed(1)); $('#clkh').setAttribute('opacity', (clockGlow * 0.55).toFixed(2)); $('#clkh').setAttribute('r', (9 + clockGlow * 8).toFixed(1)); }
  if (set.mood === 'story') {
    const b = 0.5 + 0.5 * vis + 0.12 * m.scream - 0.12 * m.growl, s = 0.55 + 0.5 * vis;
    bg.el.style.filter = `brightness(${b.toFixed(2)}) saturate(${s.toFixed(2)})`;
  } else bg.el.style.filter = '';

  // ---- draw ----
  ctx.clearRect(0, 0, 1280, 720); pctx.clearRect(0, 0, 1280, 720);
  const pal = getPalette(set.palette, set.bg);
  const dark = set.shadow === 'dark' || (set.shadow === 'auto' && bg.bright);
  const rgb = dark ? pal.dark : pal.light, col = `rgb(${rgb})`;

  // body motion: drives the echo trail and makes spikes stream back from the direction of travel
  if (prevChest && dt > 0) {
    const k = Math.min(1, dt * 5);
    vel.x += ((an.chest.x - prevChest.x) / dt - vel.x) * k; vel.y += ((an.chest.y - prevChest.y) / dt - vel.y) * k;
  }
  prevChest = { x: an.chest.x, y: an.chest.y };
  const lean = { x: clamp(-vel.x / 900, -0.8, 0.8), y: clamp(-vel.y / 900, -0.8, 0.8) };
  trail.push({ t, x: an.chest.x, y: an.chest.y }); while (trail.length && trail[0].t < t - 3) trail.shift();
  // a faint echo when quiet, a longer one while speaking
  trailSpan += ((0.35 + 1.3 * (1 - m.silent)) - trailSpan) * Math.min(1, dt * 1.2);

  // the seed (silence / empty stage)
  const seedPos = present ? an.chest : { x: 640, y: 470 };
  drawSeed(ctx, set.seed, seedPos.x, seedPos.y, Math.pow(1 - vis, 0.8), t, V, rgb, pal.warm);

  // the person: a soft shadow, solid core fading to nothing at the edges
  if (present && vis > 0.01) {
    for (const [c, k, blur] of [[hctx, 1.15, 22], [sctx, 1, 10], [cctx, 0.42, 13]]) {
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, 640, 360);
      c.setTransform(0.5, 0, 0, 0.5, 0, 0); c.filter = `blur(${blur}px)`;
      if (fig === cam && k >= 1 && cam.hasMask) { c.translate(a0.chest.x, a0.chest.y); c.scale(S, S); c.translate(-a0.chest.x, -a0.chest.y); cam.drawMask(c); }
      else drawBody(c, J2, 36, S2, k, '#fff');
      c.filter = 'none'; c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'source-in'; c.fillStyle = c === cctx && set.innerGlow ? 'rgb(' + pal.warm + ')' : col; c.fillRect(0, 0, 640, 360); c.globalCompositeOperation = 'source-over';
    }
    const sh = set.shadowAmt;
    pctx.globalAlpha = P.shell * 0.45 * vis * sh; pctx.drawImage(haloCv, 0, 0, 1280, 720);
    pctx.globalAlpha = P.shell * 0.7 * vis * sh; pctx.drawImage(shellCv, 0, 0, 1280, 720);
    if (set.innerGlow) {
      // the inside glows warm and fades out into the shadow at the edges
      pctx.globalCompositeOperation = bg.bright ? 'source-over' : 'lighter';
      pctx.globalAlpha = (0.35 + 0.5 * coreA) * vis; pctx.drawImage(coreCv, 0, 0, 1280, 720);
      pctx.globalCompositeOperation = 'source-over';
    } else { pctx.globalAlpha = coreA * vis * Math.min(1, sh * 1.3); pctx.drawImage(coreCv, 0, 0, 1280, 720); }
    pctx.globalAlpha = 1;
  }
  // the thinking core: always there. In silence it drifts down to where the seed forms.
  if (present) {
    const f = 1 - vis, cx = an.head.x + (seedPos.x - an.head.x) * f, cy = an.head.y + (seedPos.y - an.head.y) * f;
    drawCore(pctx, set.core, cx, cy, 36 * Math.max(0.7, S2) * 1.55, t, V.e, pal, 0.55 * (0.45 + 0.55 * vis), !bg.bright);
  }

  // voice effects
  hist.copyWithin(1, 0); hist[0] = V.syll;
  if (freezeT > 0) freezeT -= dt;
  effT += dt * (freezeT > 0 ? 0.05 : 1);
  fctx.clearRect(0, 0, 1280, 720);
  if (present) {
    buildEmitters(J2, 36, S2, E, set.spikeOrigin === 'within');
    if (ampS.length !== E.length) ampS = new Array(E.length).fill(0);
    if (freezeT <= 0) for (let i = 0; i < E.length; i++) {
      const a = emitterAmp(E[i], V, set, effT, hist) * vis;
      ampS[i] += (a - ampS[i]) * Math.min(1, dt * (a > ampS[i] ? 16 : 4.5));
    }
    drawStyle(fctx, set.style, E, ampS, V, effT, S2, an, pal, lean, bg.bright, { flow: set.motion === 'flow' });
  }
  // swearing spikes
  if (spikes.k > 0) {
    let o = an.chest;
    if (!present || vis < 0.3) o = seedPos;
    else if (set.swearFrom === 'voice') {
      const reg = { head: 0, core: 0, leg: 0, arm: 0 }; E.forEach((p, i) => reg[p.region] += ampS[i]);
      o = reg.head > reg.core * 0.6 ? an.head : reg.leg > reg.core ? an.pelvis : an.chest;
    }
    drawSpikes(fctx, spikes, o, Math.max(0.6, S2), t, pal);
    spikes.k -= dt / 1.4;
  }
  // bloom, added into the effects layer so the echo carries it too
  gctx.clearRect(0, 0, 640, 360); gctx.filter = 'blur(5px)'; gctx.drawImage(fxCv, 0, 0, 640, 360); gctx.filter = 'none';
  fctx.globalCompositeOperation = 'lighter'; fctx.globalAlpha = (STYLE_GLOW[set.style] ?? 0.6) * (bg.bright ? 0.45 : 1);
  fctx.drawImage(glowCv, 0, 0, 1280, 720);
  fctx.globalAlpha = 1; fctx.globalCompositeOperation = 'source-over';

  // echo trail: faded copies at where the person was. The voice's echo reaches further back than
  // the body's, so the two read as one thing leaving a wake.
  if (set.echo > 0 && present && vis > 0.01) {
    psctx.clearRect(0, 0, 640, 360); psctx.drawImage(personCv, 0, 0, 640, 360);
    fsctx.clearRect(0, 0, 640, 360); fsctx.drawImage(fxCv, 0, 0, 640, 360);
    for (let j = ECHOES; j >= 1; j--) {
      const f = j / ECHOES, fade = Math.pow(1 - f * 0.85, 1.6) * 0.55 * set.echo;
      for (const [src, span, a] of [[pSmall, trailSpan * 0.55, 0.7], [fSmall, trailSpan, 1]]) {
        const p = trailAt(t - span * f), ox = p.x - an.chest.x, oy = p.y - an.chest.y, d = Math.hypot(ox, oy);
        if (d < 4) continue;
        ctx.globalAlpha = clamp(fade * a * Math.min(1, d / 40)); ctx.drawImage(src, ox, oy, 1280, 720);
      }
    }
    ctx.globalAlpha = 1;
  }
  ctx.drawImage(personCv, 0, 0);
  ctx.drawImage(fxCv, 0, 0);
  if (echoA > 0) {
    const sc = 1 + 0.18 * (1 - echoA);
    ctx.globalAlpha = echoA * 0.6; ctx.save(); ctx.translate(an.chest.x, an.chest.y); ctx.scale(sc, sc); ctx.translate(-an.chest.x, -an.chest.y); ctx.drawImage(echoCv, 0, 0); ctx.restore();
    echoA -= dt / 2.5;
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';

  // feedback log
  lastV = V;
  fpsN++; fpsT += dt; if (fpsT >= 1) { fps = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }
  if (started) {
    const dm = present ? domMode(V) : 'empty';
    if (dm !== candMode) { candMode = dm; candT = 0; } else candT += dt;
    if (candMode !== curMode && candT > 0.3) { fb.event('mode', { from: curMode, to: candMode, ...snapshot(), mode: candMode }); curMode = candMode; }
    sampleT += dt; if (sampleT >= 1) { sampleT = 0; fb.event('sample', { ...snapshot(), fps }); }
    const ms = P.presence < 0.05 ? 'seed' : P.presence > 0.95 ? 'full' : milestone;
    if (ms !== milestone) { milestone = ms; fb.event('presence', { state: ms }); }
    if (words.status !== lastWordsStatus) { lastWordsStatus = words.status; fb.event('words', { status: words.status }); }
    if (pendingCal && voice?.kind === 'mic' && !voice.cal && voice.calResult) { pendingCal = false; fb.event('soundcheck', { result: voice.calResult, refDb: r2(voice.refDb ?? 0), refPitch: r2(voice.refPitch) }); }
  }
  const fs = $('#fbStat');
  fs.className = fb.ok ? 'on' : 'off'; fs.textContent = fb.ok ? '● logging for Claude' : 'not logging: start with Start Star Child.cmd';

  // UI
  $('#meter').style.width = Math.round(V.e * 100) + '%';
  const mode = present ? domMode(V) : 'empty stage';
  $('#barMode').textContent = mode === 'silent' && P.presence < 1 ? (P.presence < 0.05 ? 'seed' : 'silence') : mode;
  if (!$('#hud').hidden) hud(V);
  if (voice?.kind === 'mic') {
    if (voice.cal) $('#calStatus').textContent = `Listening… ${Math.max(0, voice.cal.dur - voice.cal.t).toFixed(1)} s`;
    else if (voice.calResult) { $('#calStatus').textContent = voice.calResult === 'ok' ? `Calibrated: normal talking ≈ ${voice.refDb.toFixed(0)} dB, ${voice.refPitch.toFixed(0)} Hz` : 'Too quiet. Try again, speaking normally.'; }
  }
  requestAnimationFrame(frame);
}

function hud(V) {
  const f = V.feat, bar = v => '█'.repeat(Math.round(clamp(v) * 14)).padEnd(14, '·');
  let s = '';
  if (f.demo) s += `demo voice: ${f.demo}\n\n`;
  else if (f.db != null) s += `level   ${f.db.toFixed(1)} dB   (vs normal ${f.rel >= 0 ? '+' : ''}${f.rel.toFixed(1)})\nfloor   ${f.floor.toFixed(1)} dB   ${f.calibrated ? 'calibrated' : 'learning'}\npitch   ${f.pitch.toFixed(0)} Hz   clarity ${f.clarity.toFixed(2)}\nbright  ${f.centroid.toFixed(0)} Hz\nnoisy   ${f.flat.toFixed(2)}   rough ${f.rough.toFixed(2)}   bass ${f.bassRatio.toFixed(2)}\n\n`;
  for (const m of MODES) s += `${m.padEnd(8)}${bar(V.modes[m])}\n`;
  s += `\nenergy  ${bar(V.e)}\nbands   L ${V.bands[0].toFixed(2)}  M ${V.bands[1].toFixed(2)}  H ${V.bands[2].toFixed(2)}\npresence ${P.presence.toFixed(2)}  size ${P.size.toFixed(2)}  core ${P.core.toFixed(2)}\nwords   ${words.status}`;
  $('#hud').textContent = s;
}

// ---------- start ----------
async function begin(kind) {
  $('#err').textContent = '';
  if (kind === 'mic') {
    const v = new MicVoice();
    try { await v.start(); } catch (err) { $('#err').textContent = 'Microphone unavailable: ' + (err.message || err.name) + '. Try the demo voice.'; return; }
    voice = v;
  } else { voice = new DemoVoice(); voice.onSwear = () => onWord('(demo)', 'swear'); }
  started = true; $('#start').classList.add('gone');
  fb.event('start', { voice: kind, settings: { ...set, swears: undefined }, screen: `${innerWidth}x${innerHeight}` });
  setSource(); startWords();
  chip(kind === 'mic' ? 'Listening. Press S for settings, D for details.' : 'Demo voice. Press S for settings and voice buttons.', 4);
}
$('#goMic').onclick = () => begin('mic');
$('#goDemo').onclick = () => begin('demo');
$('#soundCheck').onclick = () => { if (voice?.kind === 'mic') { voice.calResult = null; voice.calibrate(4); pendingCal = true; } else $('#calStatus').textContent = 'Sound check needs the microphone.'; };

// ---------- keys ----------
const panel = $('#panel');
$('#closePanel').onclick = () => panel.hidden = true;
const noteBox = $('#noteBox'), noteIn = $('#noteIn');
noteIn.addEventListener('keydown', e => {
  if (e.key === 'Enter' && noteIn.value.trim()) { fb.event('note', { text: noteIn.value.trim(), ...snapshot() }); fb.flush(); noteIn.value = ''; noteBox.hidden = true; chip('Note saved for Claude'); }
  else if (e.key === 'Escape') { noteIn.value = ''; noteBox.hidden = true; }
  e.stopPropagation();
});
addEventListener('keydown', e => {
  if (e.target.matches('input, textarea, select')) return;
  const k = e.key.toLowerCase();
  if (k === 'n') { e.preventDefault(); noteBox.hidden = false; noteIn.focus(); }
  else if (k === 's') panel.hidden = !panel.hidden;
  else if (k === 'escape') panel.hidden = true;
  else if (k === 'd') $('#hud').hidden = !$('#hud').hidden;
  else if (k === 'h') $('#bar').classList.toggle('hide');
  else if (k === 'f') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
  else if (k === 'v') { const i = STYLES.findIndex(s => s[0] === set.style); apply('style', STYLES[(i + 1) % STYLES.length][0]); buildPanel(); }
  else if (/^[1-8]$/.test(k)) { apply('bg', BACKGROUNDS[+k - 1].key); buildPanel(); }
});

buildPanel(); showBg(); updateBar();
requestAnimationFrame(frame);
