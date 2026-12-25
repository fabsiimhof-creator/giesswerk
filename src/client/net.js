// Verbindung zum Kern. Desktop: WebSocket zum Spielserver. Browser-Demo: Kern läuft in der Seite.
import { Core } from '../shared/core.js';
const KEY = 'giesswerk.save.v1';
export class LocalNet {
  constructor() { let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch { } this.core = new Core(s); this.s = this.core.s; this.q = []; this.acc = 0; this.mode = 'Browser'; const sv = () => this.save(); addEventListener('pagehide', sv); document.addEventListener('visibilitychange', () => document.hidden && sv()); }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.core.s)); return true; } catch { return false; } }
  async send(c) { if (c.t === 'reset') { this.core = new Core(); this.s = this.core.s; this.save(); return { ok: true }; } return this.core.exec(JSON.parse(JSON.stringify(c))); }
  tick(dt) { this.core.tick(dt); this.s = this.core.s; if ((this.acc += dt) > 5) { this.acc = 0; this.save(); } return this.core.drain(); }
}
export class WsNet {
  static open() { return new Promise((ok, no) => { const w = new WebSocket(`ws://${location.host}`), n = new WsNet(); let i = 0; n.w = w; n.cb = {}; n.ev = []; n.mode = 'Server'; const to = setTimeout(no, 1500); w.onmessage = m => { const d = JSON.parse(m.data); if (d.s) { n.s = d.s; n.ev.push(...d.e); clearTimeout(to); ok(n); } else if (n.cb[d.i]) { n.cb[d.i](d.a); delete n.cb[d.i]; } }; w.onerror = no; w.onclose = () => { n.lost = true; for (const k in n.cb) n.cb[k]({ ok: false, error: 'Verbindung zum Spielserver verloren.' }); n.cb = {}; }; n.send = c => new Promise(r => { if (w.readyState !== 1) return r({ ok: false, error: 'Verbindung zum Spielserver verloren.' }); n.cb[++i] = r; w.send(JSON.stringify({ ...c, i })); }); }); }
  tick() { const e = this.ev; this.ev = []; return e; }
}
export async function connect() { if (location.protocol === 'http:') try { return await WsNet.open(); } catch { } return new LocalNet(); }
