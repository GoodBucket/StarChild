// Layered vector backgrounds. Every layer that should move with depth carries data-d
// (0 = infinitely far, 1 = nearest). Each <svg> carries data-k = parallax strength in viewBox units.

import { SPACE } from './space.js';

const NS = 'xmlns="http://www.w3.org/2000/svg"';

const BRISTOL = `<svg ${NS} viewBox="40 -67.5 600 337.5" preserveAspectRatio="xMidYMid slice" data-k="18">
<rect x="0" y="-120" width="680" height="230" fill="#27406b"/><rect x="0" y="110" width="680" height="50" fill="#5a6fa0"/><rect x="0" y="160" width="680" height="45" fill="#e9a27a"/><rect x="0" y="205" width="680" height="90" fill="#f7c99a"/>
<g id="bal" data-d="0.05"><g class="bl"><ellipse cx="150" cy="40" rx="9" ry="11" fill="#e2574c"/><rect x="147" y="53" width="6" height="4" fill="#5a3a2a"/></g><g class="bl"><ellipse cx="500" cy="10" rx="7" ry="9" fill="#f2c14e"/><rect x="498" y="20" width="4" height="3" fill="#5a3a2a"/></g><g class="bl"><ellipse cx="560" cy="60" rx="5" ry="6.5" fill="#6cc3b5"/><rect x="558.5" y="67" width="3" height="2.5" fill="#5a3a2a"/></g></g>
<g data-d="0.15"><path d="M300 290 L300 200 Q380 178 460 192 Q540 202 680 186 L1080 186 L1080 290 Z" fill="#9a8fb8"/><rect x="416" y="152" width="8" height="35" fill="#9a8fb8"/><polygon points="415,152 420,140 425,152" fill="#9a8fb8"/><rect x="532" y="162" width="16" height="40" fill="#9a8fb8"/><rect x="535" y="150" width="10" height="12" fill="#9a8fb8"/><polygon points="535,150 537,144 539,150" fill="#9a8fb8"/><polygon points="541,150 543,144 545,150" fill="#9a8fb8"/></g>
<g data-d="0.35"><path d="M-400 290 L-400 148 L0 148 Q70 146 100 160 L118 170 L135 290 Z" fill="#6d5f93"/><path d="M255 290 L266 172 L290 161 Q302 158 312 166 L322 290 Z" fill="#6d5f93"/><rect x="113" y="135" width="10" height="36" fill="#4a3f70"/><rect x="263" y="135" width="10" height="36" fill="#4a3f70"/><line x1="118" y1="168" x2="268" y2="168" stroke="#4a3f70" stroke-width="2.5"/><path d="M118 137 Q193 180 268 137" fill="none" stroke="#4a3f70" stroke-width="1.3"/><g stroke="#4a3f70" stroke-width="0.8"><line x1="143" y1="147.5" x2="143" y2="168"/><line x1="163" y1="154.5" x2="163" y2="168"/><line x1="183" y1="158" x2="183" y2="168"/><line x1="203" y1="158" x2="203" y2="168"/><line x1="223" y1="154.5" x2="223" y2="168"/><line x1="243" y1="147.5" x2="243" y2="168"/></g></g>
<g data-d="0.6"><path d="M330 262 L330 230 Q450 205 680 215 L1080 215 L1080 262 Z" fill="#3f3363"/>
<g fill="#2e2550"><polygon points="340,216 347,210 354,216"/><polygon points="360,213 367,207 374,213"/><polygon points="380,209 387,203 394,209"/><polygon points="400,207 407,201 414,207"/><polygon points="420,205 427,199 434,205"/><polygon points="440,203 447,197 454,203"/><polygon points="460,202 467,196 474,202"/><polygon points="480,201 487,195 494,201"/><polygon points="500,200 507,194 514,200"/><polygon points="520,200 527,194 534,200"/><polygon points="540,200 547,194 554,200"/><polygon points="560,201 567,195 574,201"/><polygon points="580,201 587,195 594,201"/><polygon points="600,202 607,196 614,202"/><polygon points="620,202 627,196 634,202"/><polygon points="640,203 647,197 654,203"/></g>
<rect x="340" y="216" width="14" height="12" fill="#f2a0a8"/><rect x="360" y="213" width="14" height="12" fill="#f6d27a"/><rect x="380" y="209" width="14" height="12" fill="#8fc1e3"/><rect x="400" y="207" width="14" height="12" fill="#a8d5a2"/><rect x="420" y="205" width="14" height="12" fill="#c6a8e0"/><rect x="440" y="203" width="14" height="12" fill="#f2a0a8"/><rect x="460" y="202" width="14" height="12" fill="#f6d27a"/><rect x="480" y="201" width="14" height="12" fill="#8fc1e3"/><rect x="500" y="200" width="14" height="12" fill="#a8d5a2"/><rect x="520" y="200" width="14" height="12" fill="#c6a8e0"/><rect x="540" y="200" width="14" height="12" fill="#f2a0a8"/><rect x="560" y="201" width="14" height="12" fill="#f6d27a"/><rect x="580" y="201" width="14" height="12" fill="#8fc1e3"/><rect x="600" y="202" width="14" height="12" fill="#a8d5a2"/><rect x="620" y="202" width="14" height="12" fill="#c6a8e0"/><rect x="640" y="203" width="14" height="12" fill="#f2a0a8"/>
<g fill="#2e2550"><polygon points="350,232 357,226 364,232"/><polygon points="370,229 377,223 384,229"/><polygon points="390,225 397,219 404,225"/><polygon points="410,223 417,217 424,223"/><polygon points="430,221 437,215 444,221"/><polygon points="450,219 457,213 464,219"/><polygon points="470,218 477,212 484,218"/><polygon points="490,217 497,211 504,217"/><polygon points="510,216 517,210 524,216"/><polygon points="530,216 537,210 544,216"/><polygon points="550,217 557,211 564,217"/><polygon points="570,217 577,211 584,217"/><polygon points="590,218 597,212 604,218"/><polygon points="610,218 617,212 624,218"/><polygon points="630,219 637,213 644,219"/></g>
<rect x="350" y="232" width="14" height="12" fill="#c6a8e0"/><rect x="370" y="229" width="14" height="12" fill="#f2a0a8"/><rect x="390" y="225" width="14" height="12" fill="#f6d27a"/><rect x="410" y="223" width="14" height="12" fill="#8fc1e3"/><rect x="430" y="221" width="14" height="12" fill="#a8d5a2"/><rect x="450" y="219" width="14" height="12" fill="#c6a8e0"/><rect x="470" y="218" width="14" height="12" fill="#f2a0a8"/><rect x="490" y="217" width="14" height="12" fill="#f6d27a"/><rect x="510" y="216" width="14" height="12" fill="#8fc1e3"/><rect x="530" y="216" width="14" height="12" fill="#a8d5a2"/><rect x="550" y="217" width="14" height="12" fill="#c6a8e0"/><rect x="570" y="217" width="14" height="12" fill="#f2a0a8"/><rect x="590" y="218" width="14" height="12" fill="#f6d27a"/><rect x="610" y="218" width="14" height="12" fill="#8fc1e3"/><rect x="630" y="219" width="14" height="12" fill="#a8d5a2"/></g>
<g data-d="1"><rect x="0" y="244" width="330" height="11" fill="#241c3e"/><polygon points="60,244 122,244 116,236 66,236" fill="#241c3e"/><g stroke="#241c3e" stroke-width="1.6"><line x1="76" y1="236" x2="76" y2="204"/><line x1="91" y1="236" x2="91" y2="200"/><line x1="106" y1="236" x2="106" y2="206"/><line x1="70" y1="212" x2="82" y2="212"/><line x1="84" y1="208" x2="98" y2="208"/><line x1="100" y1="214" x2="112" y2="214"/></g><g fill="#241c3e"><rect x="167" y="222" width="6" height="22"/><rect x="164" y="215" width="12" height="9"/><rect x="202" y="222" width="6" height="22"/><rect x="199" y="215" width="12" height="9"/><rect x="237" y="222" width="6" height="22"/><rect x="234" y="215" width="12" height="9"/></g><g stroke="#241c3e" stroke-width="2.5" stroke-linecap="round"><line x1="174" y1="217" x2="198" y2="194"/><line x1="209" y1="217" x2="233" y2="194"/><line x1="244" y1="217" x2="266" y2="196"/></g><rect x="-400" y="255" width="1480" height="40" fill="#2c2550"/><g id="brefl" stroke="#f7c99a" stroke-width="1" opacity="0.35"><line x1="90" y1="260" x2="120" y2="260"/><line x1="200" y1="264" x2="240" y2="264"/><line x1="380" y1="261" x2="410" y2="261"/><line x1="520" y1="265" x2="565" y2="265"/></g></g>
</svg>`;

const LONDON = `<svg ${NS} viewBox="40 222.5 600 337.5" preserveAspectRatio="xMidYMid slice" data-k="18">
<rect x="0" y="170" width="680" height="230" fill="#0f1a3a"/><rect x="0" y="400" width="680" height="50" fill="#23356a"/><rect x="0" y="450" width="680" height="40" fill="#4b5d9a"/><rect x="0" y="490" width="680" height="35" fill="#e8956a"/>
<g data-d="0.03" fill="#ffffff"><circle cx="80" cy="250" r="0.8"/><circle cx="150" cy="275" r="1"/><circle cx="230" cy="240" r="0.7"/><circle cx="330" cy="262" r="1.1"/><circle cx="420" cy="245" r="0.8"/><circle cx="520" cy="270" r="1"/><circle cx="600" cy="250" r="0.9"/><circle cx="560" cy="300" r="0.7"/><circle cx="190" cy="310" r="0.7"/></g>
<g data-d="0.15" fill="#5b6aa3"><rect x="86" y="422" width="8" height="98"/><rect x="82" y="432" width="16" height="4"/><rect x="82" y="442" width="16" height="4"/><rect x="88" y="412" width="4" height="10"/><rect x="250" y="470" width="30" height="50"/><rect x="372" y="462" width="30" height="58"/><rect x="460" y="478" width="40" height="42"/><rect x="20" y="480" width="50" height="40"/><rect x="610" y="470" width="50" height="50"/><path d="M290 520 Q284 470 302 445 Q320 470 314 520 Z"/><path d="M338 520 L340 456 Q350 441 368 449 L365 520 Z"/><polygon points="410,520 427,392 431,386 433,394 450,520"/></g>
<g data-d="0.35"><g fill="#3a467a"><rect x="190" y="482" width="60" height="38"/><rect x="202" y="467" width="36" height="15"/><path d="M200 468 Q220 432 240 468 Z"/><rect x="217" y="428" width="6" height="12"/><rect x="219" y="421" width="2" height="7"/></g><circle cx="500" cy="455" r="38" fill="none" stroke="#3a467a" stroke-width="2.5"/><g stroke="#3a467a" stroke-width="0.8"><line x1="462" y1="455" x2="538" y2="455"/><line x1="500" y1="417" x2="500" y2="493"/><line x1="473" y1="428" x2="527" y2="482"/><line x1="527" y1="428" x2="473" y2="482"/></g><g fill="#3a467a"><circle cx="500" cy="417" r="2.5"/><circle cx="527" cy="428" r="2.5"/><circle cx="538" cy="455" r="2.5"/><circle cx="527" cy="482" r="2.5"/><circle cx="473" cy="482" r="2.5"/><circle cx="462" cy="455" r="2.5"/><circle cx="473" cy="428" r="2.5"/></g><g stroke="#3a467a" stroke-width="2.5"><line x1="500" y1="455" x2="486" y2="520"/><line x1="500" y1="455" x2="514" y2="520"/></g></g>
<g data-d="0.6"><g fill="#232a52"><rect x="40" y="482" width="140" height="38"/><polygon points="60,482 64,472 68,482"/><polygon points="84,482 88,474 92,482"/><polygon points="130,482 134,474 138,482"/><polygon points="160,482 164,470 168,482"/><polygon points="172,482 176,472 180,482"/><rect x="104" y="412" width="14" height="70"/><polygon points="103,412 111,386 119,412"/><rect x="574" y="456" width="14" height="64"/><polygon points="573,456 581,440 589,456"/><rect x="622" y="456" width="14" height="64"/><polygon points="621,456 629,440 637,456"/><rect x="588" y="464" width="34" height="3"/><rect x="540" y="500" width="540" height="4"/></g><circle id="clkh" cx="111" cy="427" r="12" fill="#f6d58a" opacity="0"/><circle id="clk" cx="111" cy="427" r="5" fill="#f6d58a"/><g fill="#f6d58a" opacity="0.7"><rect x="70" y="490" width="2" height="3"/><rect x="90" y="496" width="2" height="3"/><rect x="150" y="492" width="2" height="3"/><rect x="200" y="494" width="2" height="3"/><rect x="230" y="500" width="2" height="3"/></g></g>
<g data-d="1"><rect x="-400" y="516" width="1480" height="6" fill="#141a3a"/><rect x="-400" y="522" width="1480" height="60" fill="#1a2148"/><g id="lrefl" stroke="#f6d58a" stroke-width="1" opacity="0.45"><line x1="104" y1="530" x2="118" y2="530"/><line x1="108" y1="538" x2="114" y2="538"/><line x1="210" y1="534" x2="230" y2="534"/><line x1="420" y1="532" x2="440" y2="532"/><line x1="490" y1="540" x2="512" y2="540"/><line x1="580" y1="530" x2="630" y2="530"/><line x1="595" y1="538" x2="615" y2="538"/></g></g>
</svg>`;

// Generic layered-hills scenes for the story moods.
const MOODS = {
  dusk:   { sky: ['#2b1d4f', '#6b3f78', '#e0796a', '#f6a97a'], sun: { x: 1150, y: 600, r: 70, c: '#ffd8a0' }, hills: ['#b46a86', '#7a3f6e', '#43234f', '#1e1230'], clouds: '#f3c9c0' },
  dawn:   { sky: ['#1b2a5a', '#4a4580', '#c98a9a', '#ffb38a'], sun: { x: 480, y: 640, r: 60, c: '#ffe7bd' }, hills: ['#8a7aa8', '#5d5288', '#38305e', '#1d1836'], clouds: '#f3c9c0', stars: 40 },
  storm:  { sky: ['#15161d', '#2e3142', '#4f5466', '#5d6273'], hills: ['#3a3d4c', '#2c2f3b', '#1f212a', '#121318'], clouds: '#5d6273', heavy: true, rain: true },
  night:  { sky: ['#04060f', '#0c1633', '#1d2b55', '#2a3a6a'], moon: { x: 360, y: 200, r: 42 }, stars: 260, hills: ['#1b2547', '#141c38', '#0d1328', '#070b18'] },
  aurora: { sky: ['#020a12', '#06202a', '#0e3a3f', '#13474a'], stars: 180, aurora: true, hills: ['#0f2e33', '#0b2328', '#07181c', '#030c0f'] },
};

function seeded(seed) { let x = seed % 2147483647; if (x <= 0) x += 2147483646; return () => (x = (x * 16807) % 2147483647) / 2147483647; }

function hillPath(rand, baseY, amp) {
  const pts = [];
  for (let x = -1000; x <= 2600; x += 210) pts.push([x, baseY - rand() * amp]);
  let d = `M${pts[0][0]} ${pts[0][1].toFixed(0)}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    d += ` Q${x0} ${y0.toFixed(0)} ${(x0 + x1) / 2} ${((y0 + y1) / 2).toFixed(0)}`;
  }
  return d + ' L2600 1000 L-1000 1000 Z';
}

function moodSVG(key, m) {
  const rand = seeded(key.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  let s = `<svg ${NS} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" data-k="48">`;
  s += `<defs><linearGradient id="sky_${key}" x1="0" y1="0" x2="0" y2="1">${m.sky.map((c, i) => `<stop offset="${[0, 0.4, 0.68, 0.85][i]}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`;
  s += `<rect x="-100" y="-100" width="1800" height="1100" fill="url(#sky_${key})"/>`;
  if (m.stars) {
    s += '<g data-d="0.03" fill="#ffffff">';
    for (let i = 0; i < m.stars; i++) s += `<circle cx="${(rand() * 2400 - 400).toFixed(0)}" cy="${(rand() * 520).toFixed(0)}" r="${(0.6 + rand() * 1.6).toFixed(1)}" opacity="${(0.3 + rand() * 0.7).toFixed(2)}"/>`;
    s += '</g>';
  }
  if (m.aurora) {
    s += '<g data-d="0.08" data-drift="1" class="aur" fill="none">';
    s += '<path d="M-700 300 Q300 180 700 280 T1500 240 T2300 260" stroke="#3ef0a0" stroke-width="70" opacity="0.18"/>';
    s += '<path d="M-700 300 Q300 180 700 280 T1500 240 T2300 260" stroke="#7dffcf" stroke-width="6" opacity="0.5"/>';
    s += '<path d="M-700 380 Q350 280 800 360 T1700 330 T2500 340" stroke="#9a6cff" stroke-width="55" opacity="0.16"/>';
    s += '</g>';
  }
  if (m.sun) s += `<g data-d="0.06"><circle cx="${m.sun.x}" cy="${m.sun.y}" r="${m.sun.r * 2.4}" fill="${m.sun.c}" opacity="0.12"/><circle cx="${m.sun.x}" cy="${m.sun.y}" r="${m.sun.r * 1.6}" fill="${m.sun.c}" opacity="0.25"/><circle cx="${m.sun.x}" cy="${m.sun.y}" r="${m.sun.r}" fill="${m.sun.c}"/></g>`;
  if (m.moon) s += `<g data-d="0.06"><circle cx="${m.moon.x}" cy="${m.moon.y}" r="${m.moon.r * 2}" fill="#dfe8ff" opacity="0.1"/><circle cx="${m.moon.x}" cy="${m.moon.y}" r="${m.moon.r}" fill="#dfe8ff"/></g>`;
  if (m.clouds) {
    s += `<g data-d="0.15" data-drift="1" fill="${m.clouds}">`;
    const n = m.heavy ? 14 : 6;
    for (let i = 0; i < n; i++) {
      const cx = rand() * 2600 - 500, cy = (m.heavy ? 60 : 120) + rand() * (m.heavy ? 260 : 300);
      const rx = (m.heavy ? 160 : 90) + rand() * 160, ry = rx * (m.heavy ? 0.28 : 0.14);
      s += `<ellipse cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${ry.toFixed(0)}" opacity="${m.heavy ? (0.7 + rand() * 0.3).toFixed(2) : (0.3 + rand() * 0.35).toFixed(2)}"/>`;
    }
    s += '</g>';
  }
  const base = [610, 680, 760, 840], amp = [170, 130, 95, 50], depth = [0.2, 0.4, 0.65, 1];
  m.hills.forEach((c, i) => { s += `<g data-d="${depth[i]}"><path d="${hillPath(rand, base[i], amp[i])}" fill="${c}"/></g>`; });
  if (m.rain) {
    s += '<g class="rain" stroke="#b9c3d9" stroke-width="1.5" opacity="0.35">';
    for (let i = 0; i < 140; i++) { const x = rand() * 1800 - 100, y = rand() * 900; s += `<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x - 8).toFixed(0)}" y2="${(y + 26).toFixed(0)}" style="animation-delay:-${(rand() * 0.7).toFixed(2)}s"/>`; }
    s += '</g>';
  }
  return s + '</svg>';
}

const DARK = `<svg ${NS} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" data-k="20">
<defs><radialGradient id="darkstage" cx="50%" cy="62%" r="75%"><stop offset="0" stop-color="#141c38"/><stop offset="0.55" stop-color="#070a18"/><stop offset="1" stop-color="#010207"/></radialGradient></defs>
<rect x="-100" y="-100" width="1800" height="1100" fill="url(#darkstage)"/>
<g data-d="0.4"><ellipse cx="800" cy="860" rx="520" ry="40" fill="#1b2446" opacity="0.6"/></g>
</svg>`;

// bright: does a dark shadow read well on it? (used for "auto" shadow tone)
export const BACKGROUNDS = [
  ...SPACE,
  { key: 'bristol', name: 'Bristol · golden hour', svg: BRISTOL, bright: true },
  { key: 'london', name: 'London · dusk on the Thames', svg: LONDON, bright: false },
  { key: 'dusk', name: 'Dusk hills', svg: moodSVG('dusk', MOODS.dusk), bright: true, organic: true },
  { key: 'dawn', name: 'Dawn · beginnings', svg: moodSVG('dawn', MOODS.dawn), bright: true, organic: true },
  { key: 'storm', name: 'Storm · struggle', svg: moodSVG('storm', MOODS.storm), bright: false, organic: true },
  { key: 'night', name: 'Night sky · memory', svg: moodSVG('night', MOODS.night), bright: false, organic: true },
  { key: 'aurora', name: 'Aurora · wonder', svg: moodSVG('aurora', MOODS.aurora), bright: false, organic: true },
  { key: 'dark', name: 'Plain dark stage', svg: DARK, bright: false },
];

export function buildBackgrounds(container) {
  const out = {};
  for (const b of BACKGROUNDS) {
    container.insertAdjacentHTML('beforeend', b.svg);
    const svg = container.lastElementChild;
    const vb = svg.viewBox.baseVal;
    out[b.key] = {
      ...b, el: svg, k: +svg.dataset.k,
      cx: vb.x + vb.width / 2, by: vb.y + vb.height,
      layers: [...svg.querySelectorAll('[data-d]')].map((g, i) => ({ g, d: +g.dataset.d, drift: !!g.dataset.drift, ph: i * 1.7 })),
    };
  }
  return out;
}
