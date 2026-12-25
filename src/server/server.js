// Spielserver: hält den einzigen gültigen Spielstand, prüft jeden Befehl, speichert auf Platte.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws'; import { Core } from '../shared/core.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist');

export function startServer({ port = 4173, saveDir = path.resolve('save'), host = '127.0.0.1' } = {}) {
  fs.mkdirSync(saveDir, { recursive: true }); const file = path.join(saveDir, 'spielstand.json');
  const read = f => { try { const s = JSON.parse(fs.readFileSync(f, 'utf8')); return s?.v ? s : null; } catch { return null; } };
  let core = new Core(read(file) || read(file + '.bak'));
  const save = () => { const t = file + '.tmp'; fs.writeFileSync(t, JSON.stringify(core.s)); if (fs.existsSync(file)) fs.copyFileSync(file, file + '.bak'); fs.renameSync(t, file); };
  const srv = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x').pathname, f = path.join(ROOT, path.normalize(u === '/' ? 'game.html' : u));
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  // Nur Verbindungen der eigenen Seite annehmen, damit fremde Webseiten nicht mitspielen.
  const wss = new WebSocketServer({ server: srv, maxPayload: 4096, verifyClient: ({ origin, req }) => !origin || origin === `http://${req.headers.host}` });
  const send = (w, o) => w.readyState === 1 && w.send(JSON.stringify(o));
  wss.on('connection', w => {
    send(w, { s: core.s, e: [] });
    w.on('message', b => {
      let c; try { c = JSON.parse(b); } catch { return; }
      if (c?.t === 'reset') { core = new Core(); save(); return send(w, { i: c.i, a: { ok: true } }); }
      let a; try { a = core.exec(c); } catch (e) { console.error(e); a = { ok: false, error: 'Interner Fehler.' }; }
      send(w, { i: c?.i, a });
    });
  });
  let last = performance.now(), acc = 0, dirty = 0;
  const loop = setInterval(() => {
    const n = performance.now(), dt = (n - last) / 1000; last = n; if (!wss.clients.size) return;  // Pause ohne Spieler
    core.tick(dt); const e = core.drain(), msg = JSON.stringify({ s: core.s, e }); for (const w of wss.clients) if (w.readyState === 1) w.send(msg);
    if ((acc += dt) > 5) { acc = 0; save(); }
  }, 66);
  return new Promise((ok, no) => { srv.once('error', no); srv.listen(port, host, () => ok({ port: srv.address().port, core: () => core, save, close: () => { clearInterval(loop); save(); for (const w of wss.clients) w.terminate(); wss.close(); return new Promise(r => srv.close(r)); } })); });
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const s = await startServer({ port: +(process.env.PORT || 4173) }); console.log(`Giesswerk läuft: http://localhost:${s.port}`);
  for (const g of ['SIGINT', 'SIGTERM']) process.on(g, async () => { await s.close(); process.exit(0); });
}
