import test from 'node:test'; import assert from 'node:assert/strict';
import { Core } from '../src/shared/core.js'; import * as D from '../src/shared/data.js'; import { HOW, getAdvice, advice } from '../src/shared/guide.js';
const ok = (c, cmd) => { const r = c.exec(cmd); assert.ok(r.ok, cmd.t + ': ' + r.error); return r.r; };
const no = (c, cmd, re) => { const r = c.exec(cmd); assert.equal(r.ok, false, cmd?.t + ' hätte abgelehnt werden müssen'); if (re) assert.match(r.error, re); };
const at = (c, id) => { const m = c.m(id); c.s.pos = { x: m.x, y: 0, z: m.z + 2 }; return m; };
const byKind = (c, k) => c.s.machines.find(m => D.MACHINES[m.type].kind === k);
const holdFor = (c, cmd, until, max = 200) => { let t = 0; while (!until() && t < max) { ok(c, cmd); c.tick(0.1); t += 0.1; } assert.ok(until(), 'Zeitüberschreitung ' + JSON.stringify(cmd)); return t; };
const run = (c, until, max = 400) => { let t = 0; while (!until() && t < max) { c.tick(0.1); t += 0.1; } assert.ok(until(), 'Zeitüberschreitung'); return t; };
function mineAll(c, type, amount) {
  const item = D.NODE_DROP[type][0]; let g = 0;
  while ((c.s.inv[item] || 0) < amount && g++ < 500) { const n = D.NODES.find(n => n.type === type && (!c.s.nodes[n.id] || c.s.nodes[n.id].hp > 0)); if (!n) { c.tick(5); continue; } c.s.pos = { x: n.x + n.r + 1, y: 0, z: n.z }; c.tick(1); for (const d of ok(c, { t: 'mine', id: n.id })) ok(c, { t: 'pickup', id: d.id }); }
}

test('Kupferkette von Hand: Abbau bis Platte und Klammern', () => {
  const c = new Core(), F = byKind(c, 'furnace').id;
  mineAll(c, 'coal', 24); mineAll(c, 'copper', 20); assert.ok(c.s.inv.copper_ore >= 20);
  const f = at(c, F); no(c, { t: 'ignite', id: F }, /3 kg/); ok(c, { t: 'load', id: F, item: 'coal' }); ok(c, { t: 'load', id: F, item: 'copper_ore' });
  no(c, { t: 'hold', what: 'tap', id: F }, /flüssiges/); ok(c, { t: 'ignite', id: F });
  c.tick(5); c.tick(5); for (let i = 0; i < 600; i++) c.tick(0.1); assert.ok(f.T < D.MELT, 'ohne Blasebalg bleibt es unter dem Schmelzpunkt'); assert.equal(f.melt, 0);
  const t = holdFor(c, { t: 'hold', what: 'air', id: F }, () => f.melt > 0 && f.ore === 0); console.log('  Schmelzen nach Vorheizen:', t.toFixed(0), 's, Kohle übrig', f.coal.toFixed(1));
  assert.ok(Math.abs(f.melt - 10) < 0.6);
  console.log('  Überhitzen auf 1150 °C:', holdFor(c, { t: 'hold', what: 'air', id: F }, () => f.T > 1150).toFixed(0), 's');
  holdFor(c, { t: 'hold', what: 'tap', id: F }, () => c.s.ladle.kg > 9.95); ok(c, { t: 'takeLadle' });
  const T = byKind(c, 'caster').id; at(c, T);
  for (const m of ['f1', 'f2']) holdFor(c, { t: 'hold', what: 'pour', id: m, v: c.s.ladle.kg > 6 ? 0.6 : 0.85 }, () => c.s.moulds.find(x => x.id === m).kg >= (m === 'f1' ? 5 : 4.75), 40);
  no(c, { t: 'demould', id: 'f1' }); at(c, F); ok(c, { t: 'putLadle', id: F }); at(c, T); no(c, { t: 'takeMould', id: 'f1' }, /flüssig/);
  const mf = c.s.moulds[0]; console.log('  Erstarren:', run(c, () => mf.solid >= 1).toFixed(0), 's'); no(c, { t: 'demould', id: 'f1' }, /heiß/);
  ok(c, { t: 'takeMould', id: 'f1' }); const K = byKind(c, 'cooler').id; at(c, K); ok(c, { t: 'putMould', id: K, slot: 0 }); no(c, { t: 'putMould', id: K, slot: 1 });
  console.log('  Wasserbad:', run(c, () => mf.T <= 60).toFixed(0), 's'); ok(c, { t: 'demould', id: 'f1' }); assert.equal(c.s.inv.copper_bar, 1);
  const P = byKind(c, 'press').id, p = at(c, P); ok(c, { t: 'loadPress', id: P }); assert.ok(!c.s.inv.copper_bar);
  c.tick(5); assert.equal(p.ram, 0, 'Presse fährt nicht von allein'); console.log('  Pressen:', holdFor(c, { t: 'hold', what: 'press', id: P }, () => p.out === 2).toFixed(1), 's');
  no(c, { t: 'takePress', id: P }, /Hebel/); run(c, () => p.ram < 0.6); ok(c, { t: 'takePress', id: P }); assert.equal(c.s.inv.copper_plate, 2);
  const B = byKind(c, 'bench').id, b = at(c, B); ok(c, { t: 'craft', id: B, recipe: 'clamp', n: 2 }); c.tick(5); assert.equal(b.prog, 0, 'Werkbank arbeitet nur von Hand');
  holdFor(c, { t: 'hold', what: 'work', id: B }, () => !b.job); ok(c, { t: 'collect', id: B }); assert.equal(c.s.inv.copper_clamp, 8); console.log('  Level danach:', c.s.level);
});
test('Kupfer geht nicht verloren: Massenbilanz und Erstarren in der Pfanne', () => {
  const c = new Core(), f = byKind(c, 'furnace'); f.melt = 8; f.T = 1200; at(c, f.id); holdFor(c, { t: 'hold', what: 'tap', id: f.id }, () => f.melt === 0); assert.ok(Math.abs(c.s.ladle.kg - 8) < 1e-6);
  run(c, () => c.s.ladle.solid === 1); ok(c, { t: 'returnMelt', id: f.id }); assert.ok(Math.abs(f.scrap - 8) < 1e-6);
});
test('Level: jede Stufe braucht mehr, Ende bei 100', () => { for (let l = 1; l < 99; l++) assert.ok(D.xpNeed(l + 1) > D.xpNeed(l)); const c = new Core(); c.xp(1e8); assert.equal(c.s.level, 100); assert.ok(c.events.filter(e => e.t === 'level').length === 99); });
test('Shops: Sperren, Geld und Doppelkauf werden im Kern geprüft', () => {
  const c = new Core(); c.s.money = 1e6; no(c, { t: 'buyTool', id: 'pick_steel' }, /Level 10/); no(c, { t: 'buyMachine', id: 'press_ind' }, /Level 15/); assert.equal(c.s.money, 1e6);
  c.s.level = 10; ok(c, { t: 'buyTool', id: 'pick_steel' }); no(c, { t: 'buyTool', id: 'pick_steel' }, /schon/); no(c, { t: 'buyMachine', id: 'press_ind' }, /15/); c.s.level = 15; ok(c, { t: 'buyMachine', id: 'press_ind' }); assert.equal(c.s.crates.press_ind, 1);
  c.s.money = 1; no(c, { t: 'buyTool', id: 'axe_steel' }, /Geld/); for (const n of [-5, 0, 1.5, NaN, '3', Infinity]) no(c, { t: 'buyItem', id: 'coal', n }); for (const n of [-5, 1.5]) no(c, { t: 'sell', id: 'coal', n });
  no(c, { t: '__proto__' }); no(c, { t: 'constructor' }); no(c, { t: 'buyTool', id: 'toString' }); no(c, null); no(c, { t: 'move', from: 'inv', to: 'store', item: 'constructor', n: 1 });
});
test('Markt: kein Gewinn durch Kaufen und Zurückverkaufen', () => { for (const k in D.ITEMS) if (D.ITEMS[k].buy) for (const n of [1, 20, 200]) for (const split of [1, 10]) { const c = new Core(); c.s.level = 50; c.s.money = 1e6; c.storeCap = () => 1e9; for (let i = 0; i < split; i++) ok(c, { t: 'buyItem', id: k, n }); for (let i = 0; i < split; i++) ok(c, { t: 'sell', id: k, n }); assert.ok(c.s.money < 1e6, k); } });
test('Werkzeug: Haltbarkeit, Reparatur, Verbesserung', () => { const c = new Core(); c.s.tools.pick_iron.dur = 1; mineAll(c, 'coal', 2); assert.equal(c.s.tools.pick_iron.dur, 0); const v = c.tspeed('pick_iron'); ok(c, { t: 'repair', id: 'pick_iron' }); assert.equal(c.tspeed('pick_iron'), v * 2); c.s.level = 2; ok(c, { t: 'upTool', id: 'pick_iron' }); assert.equal(c.s.tools.pick_iron.dur, 200); });
test('Aufstellen: Halle, Abstand, Verschieben', () => { const c = new Core(); c.s.level = 5; c.s.money = 9e4; ok(c, { t: 'buyMachine', id: 'saw' }); c.s.pos = { x: 0, z: 3 }; no(c, { t: 'place', type: 'saw', x: 0, z: 9, r: 0 }, /Halle/); no(c, { t: 'place', type: 'saw', x: -2, z: -5, r: 0 }, /nah/); const id = ok(c, { t: 'place', type: 'saw', x: 0, z: 2, r: 0 }); assert.ok(!c.s.crates.saw); ok(c, { t: 'relocate', id, x: 0, z: 3, r: 1 }); c.s.store = { steel_beam: 4, screws: 40, glass: 4 }; ok(c, { t: 'hall' }); ok(c, { t: 'buyMachine', id: 'shelf' }); c.s.pos = { x: 0, z: -9 }; ok(c, { t: 'place', type: 'shelf', x: 0, z: -11, r: 0 }); });
test('Aufträge', () => { const c = new Core(); c.tick(0.1); assert.equal(c.s.orders.length, 5); const o = c.s.orders[0]; no(c, { t: 'deliver', id: o.id }); ok(c, { t: 'accept', id: o.id }); no(c, { t: 'deliver', id: o.id }, /fehlt/); c.s.inv[o.item] = o.q; const m = c.s.money; ok(c, { t: 'deliver', id: o.id }); assert.equal(c.s.money, m + o.pay); });
const go = (c, p) => { const T = D.TOWER, n = D.STAGES[p.stage].kinds[p.kind].n, a = (p.i + 0.5) / n * Math.PI * 2, y = D.platY(p.stage), t = Math.sin(T.tilt * Math.PI / 180 * Object.keys(c.s.tower).length / D.PIECES.length) * y; c.s.pos = { x: T.x + t + Math.cos(a) * 5.4, y, z: T.z - Math.sin(a) * 5.4 }; };
test('Turm von Hand: Reihenfolge, Gerüst, Winde, Arbeitsschritte, alle Teile bis zur Fertigstellung', () => {
  const c = new Core(), T = D.TOWER, P = id => D.PIECES.find(p => p.id === id); c.s.level = 20; go(c, P('0:base:0')); no(c, { t: 'build', id: '0:base:0' }, /fehlt/); c.s.cart.inv = { concrete: 40, stone: 400, formwork: 100 }; no(c, { t: 'build', id: '0:base:0' }, /fehlt/);
  c.s.cart.x = T.x + 5; c.s.cart.z = T.z - 8; no(c, { t: 'build', id: '1:wall:0' }, /Fundament/); no(c, { t: 'build', id: '0:base:4' }, /näher/); ok(c, { t: 'build', id: '0:base:0' }); assert.equal(c.s.cart.inv.concrete, 38);
  c.tick(5); c.tick(5); assert.equal(c.s.install.p, 0, 'nichts baut sich von allein'); no(c, { t: 'build', id: '0:base:1' }, /angefangene/); const sec = holdFor(c, { t: 'hold', what: 'build', id: '0:base:0' }, () => c.s.tower['0:base:0']); console.log('  Fundamentsegment von Hand:', sec.toFixed(0), 's');
  for (const k in D.ITEMS) c.s.site[k] = 1e5; no(c, { t: 'build', id: '1:column:0' }); let tot = 0;
  for (const p of D.PIECES) if (!c.s.tower[p.id]) { go(c, p); if (p.stage > 1) { const y = c.s.pos.y; c.s.pos.y = 0; no(c, { t: 'build', id: p.id }, /Leiter/); c.s.pos.y = y; } ok(c, { t: 'build', id: p.id }); tot += holdFor(c, { t: 'hold', what: 'build', id: p.id }, () => c.s.tower[p.id]); } assert.equal(c.stage(), D.STAGES.length); assert.ok(c.events.some(e => e.last)); console.log('  Bauteile:', D.PIECES.length, 'reine Handarbeit:', (tot / 60).toFixed(0), 'min');
});
test('Seilwinde bringt Material nach oben, ohne etwas zu verlieren', () => { const c = new Core(), T = D.TOWER; for (const p of D.PIECES) if (p.stage < 2) c.s.tower[p.id] = 1; c.s.pos = { x: T.x + D.WINCH.x, y: 0, z: T.z + D.WINCH.z - 1 }; no(c, { t: 'hold', what: 'winch' }, /Wagen/); Object.assign(c.s.cart, { x: T.x - 5, z: T.z - 9, inv: { marble_block: 20, mortar: 9 } }); assert.equal(c.siteHave('mortar'), 0); holdFor(c, { t: 'hold', what: 'winch' }, () => !Object.keys(c.s.cart.inv).length && !Object.keys(c.s.basket).length); assert.deepEqual(c.s.site, { marble_block: 20, mortar: 9 }); });
test('Alter Spielstand mit Kran lädt', () => { const o = JSON.parse(JSON.stringify(new Core().s)); delete o.site; delete o.basket; delete o.winch; delete o.pos.y; o.install = { id: '0:base:0', p: 0.4, sp: 1 }; const c = new Core(o); c.tick(1); assert.deepEqual(c.s.install, { id: '0:base:0', step: 0, p: 0 }); });
test('Ratgeber: für jeden Gegenstand und jeden Baustand gibt es einen brauchbaren Hinweis', () => {
  for (const k in D.ITEMS) { assert.ok(HOW[k].short && HOW[k].steps.length, k); for (const level of [1, 5, 20]) { const c = new Core(); c.s.level = level; const a = getAdvice(c.s, c, k, 3); assert.ok(a.t && a.d && (a.at || a.tab), k + level + JSON.stringify(a)); } }
  const c = new Core(); for (let g = 0; g < 13; g++) { c.s.goal = g; assert.ok(advice(c.s, c).t); } c.s.goal = 13; c.s.level = 20; for (const p of D.PIECES) { const a = advice(c.s, c); assert.ok(a.t && (a.at || a.tab), p.id + JSON.stringify(a)); c.s.tower[p.id] = 1; } assert.match(advice(c.s, c).t, /steht/);
  const d = new Core(); d.s.goal = 10; assert.match(advice(d.s, d).t, /Kupfererz/); d.s.inv = { copper_ore: 12, coal: 16 }; assert.match(advice(d.s, d).t, /Schmelzofen/); d.s.inv = { copper_bar: 1 }; assert.match(advice(d.s, d).t, /Presse/);
});
test('Entfernung wird geprüft', () => { const c = new Core(); c.s.pos = { x: 60, z: 60 }; no(c, { t: 'ignite', id: 'm1' }, /entfernt/); no(c, { t: 'mine', id: 'n0' }, /entfernt/); });
test('Speichern und Laden ergibt denselben Stand', () => { const c = new Core(); mineAll(c, 'coal', 6); const d = new Core(JSON.parse(JSON.stringify(c.s))); c.tick(3); d.tick(3); assert.deepEqual(c.s, d.s); });
test('Turm ohne fremde Hilfe erreichbar: jedes Material ist kaufbar oder herstellbar', () => { const src = new Set([...Object.keys(D.ITEMS).filter(k => D.ITEMS[k].buy), ...Object.values(D.NODE_DROP).map(d => d[0]), 'copper_bar', 'copper_plate', ...Object.values(D.RECIPES).map(r => r.out[0])]); for (const s of D.STAGES) for (const k of Object.values(s.kinds)) for (const i in k.need) { assert.ok(src.has(i), i); const r = Object.values(D.RECIPES).filter(r => r.out[0] === i); if (!D.ITEMS[i].buy && r.length) assert.ok(Math.min(...r.map(r => r.level)) <= s.level, i + ' zu spät für ' + s.name); } });
test('Fitnessstudio: Treffer machen es schwerer, Fehler beenden, Training wirkt dauerhaft', () => {
  const c = new Core(), at = k => { c.s.pos = { x: D.GYM.x[k], y: 0, z: D.gymZ(c.s.hall) + 1 }; }; no(c, { t: 'gymStart', kind: 'lift' }, /entfernt/); no(c, { t: 'gymStart', kind: 'constructor' }); at('lift'); no(c, { t: 'gymHit' }, /nicht/); ok(c, { t: 'gymStart', kind: 'lift' }); no(c, { t: 'gymStart', kind: 'run' });
  const wait = f => { let n = 0; while (!f(c.s.gym.on) && n++ < 9000) c.tick(0.01); }; const g = c.s.gym.on, w0 = g.w, v0 = g.speed, l0 = D.gymLoad(g);
  for (let i = 0; i < 20; i++) { wait(g => c.s.time - g.last > 0.15 && Math.abs(D.gymMark(g, c.s.time) - g.c) < g.w * 0.12); assert.equal(ok(c, { t: 'gymHit', at: c.s.time }).q, 'perfect'); } assert.ok(g.w < w0 / 2 && g.speed > v0 * 1.5 && D.gymLoad(g) > l0 + 40, 'wird schwerer'); assert.equal(g.lives, 3);
  for (let i = 0; i < 3; i++) { wait(g => c.s.time - g.last > 0.4 && Math.abs(D.gymMark(g, c.s.time) - g.c) > g.w); assert.equal(ok(c, { t: 'gymHit', at: c.s.time + 99 }).q === 'none', false); if (!c.s.gym.on) break; } if (c.s.gym.on) ok(c, { t: 'gymStop' }); assert.equal(c.s.gym.on, null); assert.ok(c.s.gym.best.lift >= 20); assert.equal(c.carry(), 80 + 4 * D.gymLevel(c.s.gym.lift)); assert.ok(c.carry() > 80);
  at('run'); ok(c, { t: 'gymStart', kind: 'run' }); c.tick(5); c.tick(5); for (let i = 0; i < 60; i++) c.tick(1); assert.equal(c.s.gym.on, null, 'wer nichts drückt, hört auf'); const o = JSON.parse(JSON.stringify(c.s)); delete o.gym; assert.equal(new Core(o).carry(), 80);
});
