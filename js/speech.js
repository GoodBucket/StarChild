// Word listening via the browser's speech recognition (Chrome/Edge send audio to their cloud service).
// Calls onWord(word, kind) for swear words ('swear') and story keywords ('rise', 'time').

const KEYWORDS = { rise: 'rise', rising: 'rise', lift: 'rise', float: 'rise', dream: 'rise', dreams: 'rise', fly: 'rise',
  time: 'time', years: 'time', moment: 'time', clock: 'time', hour: 'time', minutes: 'time' };

export class Words {
  constructor(onWord) { this.onWord = onWord; this.swears = new Set(); this.status = 'off'; this.want = false; this.session = 0; this.seen = new Set(); this.cool = {}; }
  setSwears(text) { this.swears = new Set(text.toLowerCase().split(/[,\n]/).map(s => s.trim()).filter(Boolean)); }
  start() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { this.status = 'not supported in this browser'; return; }
    if (this.r) { this.want = true; try { this.r.start(); } catch {} return; }
    const r = this.r = new SR();
    r.lang = 'en-GB'; r.continuous = true; r.interimResults = true;
    r.onstart = () => { this.status = 'listening'; };
    r.onresult = ev => {
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) this.onTranscript?.(ev.results[i][0].transcript.trim(), ev.results[i][0].confidence);
        const words = ev.results[i][0].transcript.toLowerCase().match(/[a-z*']+/g) || [];
        words.forEach((w, k) => {
          const kind = this.swears.has(w) || w.includes('*') ? 'swear' : KEYWORDS[w];
          if (!kind) return;
          const key = `${this.session}:${i}:${k}:${w}`;
          if (this.seen.has(key)) return;
          this.seen.add(key);
          const now = performance.now();
          if (now - (this.cool[kind] || 0) < 900) return;
          this.cool[kind] = now; this.onWord(w, kind);
        });
      }
    };
    r.onerror = e => { this.status = e.error; if (e.error === 'not-allowed' || e.error === 'service-not-allowed') this.want = false; };
    r.onend = () => { this.session++; if (this.want) setTimeout(() => { try { r.start(); } catch {} }, 300); else this.status = 'off'; };
    this.want = true;
    try { r.start(); } catch {}
  }
  stop() { this.want = false; try { this.r?.stop(); } catch {} }
}
