// Sends what the visualiser hears and does to the local server (serve.py), which saves it
// to logs/ so Claude can read it afterwards. Numbers, events and typed notes only.

export class Feedback {
  constructor() {
    this.q = []; this.ok = true; this.sent = 0;
    setInterval(() => this.flush(), 2000);
    addEventListener('error', e => this.event('error', { msg: e.message, src: (e.filename || '').split('/').pop(), line: e.lineno }));
    addEventListener('unhandledrejection', e => this.event('error', { msg: String(e.reason?.message || e.reason) }));
    addEventListener('pagehide', () => { if (this.q.length && this.ok) navigator.sendBeacon('/log', new Blob([JSON.stringify(this.q.splice(0))], { type: 'application/json' })); });
  }
  event(type, data = {}) { this.q.push({ t: new Date().toISOString(), type, ...data }); if (this.q.length > 400) this.q.splice(0, this.q.length - 400); }
  async flush() {
    if (!this.q.length || !this.ok) return;
    const items = this.q.splice(0);
    try {
      const r = await fetch('/log', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(items) });
      if (r.ok) this.sent += items.length;
      else if (r.status === 501 || r.status === 404 || r.status === 405) this.ok = false; // plain server without /log
    } catch { this.q.unshift(...items); }
  }
}
