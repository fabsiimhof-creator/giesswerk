import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import WebSocket from 'ws'; import { startServer } from '../src/server/server.js';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gw-'));
const dial = (port, h) => new Promise((ok, no) => { const w = new WebSocket(`ws://127.0.0.1:${port}`, h); w.once('open', () => ok(w)); w.once('error', no); });
const ask = (w, c) => new Promise(ok => { const i = Math.random(); const f = b => { const m = JSON.parse(b); if (m.i === i) { w.off('message', f); ok(m.a); } }; w.on('message', f); w.send(JSON.stringify({ ...c, i })); });
test('Server prüft Käufe, speichert und lädt', async () => {
  let s = await startServer({ port: 0, saveDir: dir }), w = await dial(s.port);
  assert.deepEqual((await ask(w, { t: 'buyTool', id: 'pick_steel' })).ok, false); w.send('kaputt{'); w.send(JSON.stringify({ t: 'pos', x: 'a' }));
  assert.ok((await ask(w, { t: 'buyTool', id: 'shovel_iron' })).ok); const money = s.core().s.money; assert.equal(money, 205); w.close(); await s.close();
  s = await startServer({ port: 0, saveDir: dir }); assert.equal(s.core().s.money, money); assert.ok(s.core().s.tools.shovel_iron);
  await assert.rejects(dial(s.port, { origin: 'http://boese.example' })); await s.close();
  fs.writeFileSync(path.join(dir, 'spielstand.json'), '{kaputt'); s = await startServer({ port: 0, saveDir: dir }); assert.ok(s.core().s.tools.shovel_iron, 'Sicherung greift'); await s.close();
});
