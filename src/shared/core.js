// Autoritativer Spielkern. Kennt keine Grafik. Läuft im Node-Server (Desktop) oder im Browser (Demo).
// Der Client schickt nur Befehle; jede Prüfung (Level, Geld, Material, Entfernung, Temperatur) passiert hier.
import * as D from './data.js';
const { ITEMS, TOOLS, MACHINES, RECIPES, MELT, LATENT } = D;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const r2 = v => Math.round(v * 100) / 100;
class Deny extends Error {}
const need = (c, msg) => { if (!c) throw new Deny(msg); };

export function newState() {
  const s = {
    v: D.VERSION, time: 0, seq: 1, seed: 20251, money: 250, level: 1, xp: 0, totalXp: 0,
    pos: { x: 0, z: 5 }, inv: {}, store: {}, cart: { x: 7, z: 10, r: 0, inv: {} }, crates: {},
    tools: {}, equip: 'pick_iron', nodes: {}, drops: [], machines: [], moulds: [], ladle: null, held: null,
    market: {}, orders: [], orderT: 0, ledger: [], hall: 0, tower: {}, install: null, site: {}, basket: {}, winch: 0, gym: { run: 0, lift: 0, best: { run: 0, lift: 0 }, on: null }, stats: {}, goal: 0,
  };
  for (const t of ['axe_stone', 'pick_iron', 'hammer_wood']) s.tools[t] = { up: 0, dur: TOOLS[t].dur };
  const M = (type, x, z, r = 0) => s.machines.push(blankMachine('m' + s.seq++, type, x, z, r));
  M('furnace', -7, -4.5); M('caster', -2, -5.2); M('cooler', 2.6, -5.2); M('press', 7, -5); M('bench', 9, 0.5, 1); M('shelf', -9.2, 2.5, 3);
  const c = s.machines[1].id;
  s.moulds.push(blankMould('f1', c, 0), blankMould('f2', c, 1));
  s.ladle = { at: s.machines[0].id, kg: 0, T: 20, solid: 0 };
  return s;
}
const blankMould = (id, mid, slot) => ({ id, at: mid, slot, kg: 0, T: 20, solid: 0, spill: 0 });
function blankMachine(id, type, x, z, r) {
  const m = { id, type, x, z, r, up: 0 }, k = MACHINES[type].kind;
  if (k === 'furnace') Object.assign(m, { coal: 0, ore: 0, scrap: 0, melt: 0, T: 20, lit: false, air: 0, tap: false });
  if (k === 'press') Object.assign(m, { item: false, ram: 0, force: 0, prog: 0, out: 0, run: false });
  if (k === 'roller') Object.assign(m, { q: 0, prog: 0, out: 0 });
  if (k === 'saw' || k === 'bench') Object.assign(m, { job: null, prog: 0, left: 0, out: {}, busy: false });
  return m;
}

// Leitfaden durch die Kupferkette. Jeder Schritt prüft den echten Zustand, spätere Schritte zählen mit.
const fur = s => s.machines.filter(m => MACHINES[m.type].kind === 'furnace'), sum = (s, k) => fur(s).reduce((a, m) => a + m[k], 0), st = (s, k) => s.stats[k] || 0;
const later = s => st(s, 'tapped') > 0;
export const GOALS = [
  ['Baue 15 kg Kohle ab', 'Schwarzes Gestein links vor der Halle. Mit der Spitzhacke schlagen, Brocken mit E aufheben.', s => later(s) || (s.inv.coal || 0) + sum(s, 'coal') >= 15, 'coal'],
  ['Baue 10 kg Kupfererz ab', 'Grünliches Gestein links neben der Halle.', s => later(s) || (s.inv.copper_ore || 0) + sum(s, 'ore') >= 10, 'copper'],
  ['Lege Kohle und Erz in den Schmelzofen', 'Auf die Ofentür schauen und E drücken, je einmal für Kohle und Erz.', s => later(s) || sum(s, 'coal') >= 8 && sum(s, 'ore') >= 10, 'furnace'],
  ['Zünde den Ofen an', 'Auf die Ofentür schauen und E drücken.', s => later(s) || fur(s).some(m => m.lit), 'furnace'],
  ['Bringe den Ofen auf 1085 °C', 'Am Blasebalg links am Ofen E gedrückt halten. Ohne Luft reicht die Hitze nicht.', s => later(s) || fur(s).some(m => m.T >= MELT), 'furnace'],
  ['Schmelze alles Erz und erhitze auf 1130 °C', 'Weiter Luft geben. Zu kaltes Kupfer erstarrt beim Gießen.', s => later(s) || fur(s).some(m => m.melt >= 4.5 && !m.ore && m.T >= 1130), 'furnace'],
  ['Lass Kupfer in die Gießpfanne', 'Am roten Abstichhebel rechts am Ofen E gedrückt halten.', s => st(s, 'bars') > 0 || s.ladle.kg >= 4.9 || s.moulds.some(f => f.kg > 1), 'furnace'],
  ['Gieße eine Form voll', 'Pfanne mit E nehmen, auf eine Form am Gießtisch zielen, linke Maustaste halten.', s => st(s, 'bars') > 0 || s.moulds.some(f => f.kg >= 4.7), 'caster'],
  ['Bringe die erstarrte Form ins Kühlbecken', 'Warten, bis das Kupfer fest ist. Form mit E nehmen und im Becken absetzen.', s => st(s, 'bars') > 0 || s.moulds.some(f => f.kg > 1 && MACHINES[s.machines.find(m => m.id === f.at)?.type]?.kind === 'cooler'), 'cooler'],
  ['Entnimm den fertigen Barren', 'Sobald er unter 60 °C abgekühlt ist: E an der Form.', s => st(s, 'bars') > 0, 'cooler'],
  ['Presse den Barren zu Platten', 'Barren mit E einlegen, dann am Hebel der Presse E gedrückt halten.', s => st(s, 'plates') > 0, 'press'],
  ['Fertige Kupferklammern', 'An der Werkbank Rezept wählen, dann E gedrückt halten zum Hämmern.', s => (s.inv.copper_clamp || 0) + (s.store.copper_clamp || 0) > 0 || st(s, 'built') > 0, 'bench'],
  ['Erfülle einen Auftrag', 'Mit Tab ins Menü, Reiter Aufträge.', s => st(s, 'orders') > 0, ''],
  ['Setze das erste Fundamentsegment', 'Ab Level 3 auf dem Bauplatz vor der Halle.', s => st(s, 'built') > 0, 'tower'],
  ['Vollende den Schiefen Turm', 'Jedes Bauteil einzeln einsetzen. Der Reiter Bauprojekt zeigt, was fehlt.', s => Object.keys(s.tower).length >= D.PIECES.length, 'tower'],
];

export class Core {
  constructor(state) { this.s = state && state.v === D.VERSION ? state : newState();
    // Ältere Spielstände ergänzen
    const o = this.s; o.site ||= {}; o.gym ||= { run: 0, lift: 0, best: { run: 0, lift: 0 } }; o.gym.on = null; o.basket ||= {}; o.winch ||= 0; o.pos.y ||= 0; if (o.install && o.install.step === undefined) o.install = { id: o.install.id, step: 0, p: 0 }; this.events = []; this.hold = {}; this.lastHit = -9; }
  ev(t, o = {}) { this.events.push({ t, ...o }); }
  drain() { const e = this.events; this.events = []; return e; }
  rnd() { const s = this.s; s.seed = (s.seed * 1664525 + 1013904223) >>> 0; return s.seed / 4294967296; }

  // ---------- Hilfen ----------
  m(id) { const m = this.s.machines.find(m => m.id === id); need(m, 'Maschine nicht gefunden.'); return m; }
  near(x, z, d = 5.5) { need(Math.hypot(this.s.pos.x - x, this.s.pos.z - z) <= d, 'Zu weit entfernt.'); }
  kind(id, kind, d) { const m = this.m(id); need(MACHINES[m.type].kind === kind, 'Falsche Maschine.'); this.near(m.x, m.z, d); return m; }
  weight(inv) { let w = 0; for (const k in inv) w += ITEMS[k].kg * inv[k]; return w; }
  storeCap() { const s = this.s; let c = D.BASE_STORE; for (const m of s.machines) if (m.type === 'shelf') c += MACHINES.shelf.store * (1 + 0.5 * m.up); for (let i = 0; i < s.hall; i++) c += D.HALL_UP[i].store; return c; }
  add(inv, k, n) { inv[k] = r2((inv[k] || 0) + n); if (inv[k] <= 0) delete inv[k]; }
  carry() { return D.CARRY + D.GYM.carry * D.gymLevel(this.s.gym.lift); }
  fits(k, n) { return this.weight(this.s.inv) + ITEMS[k].kg * n <= this.carry() + 1e-6; }
  give(k, n) { need(this.fits(k, n), 'Zu schwer. Lege etwas ins Regal oder auf den Wagen.'); this.add(this.s.inv, k, n); this.ev('item', { k, n }); }
  // Gesamtbestand aus Inventar und Lager
  have(k) { return (this.s.inv[k] || 0) + (this.s.store[k] || 0); }
  takeAll(k, n) { const a = Math.min(n, this.s.inv[k] || 0); this.add(this.s.inv, k, -a); if (n - a > 1e-6) this.add(this.s.store, k, -(n - a)); }
  needMats(mats, get = k => this.have(k)) { for (const k in mats) need(get(k) >= mats[k], `Es fehlt: ${mats[k]} × ${ITEMS[k].name} (vorhanden: ${r2(get(k))}).`); }
  pay(n, text) { n = r2(n); need(this.s.money >= n, `Nicht genug Geld. Es kostet ${n.toFixed(2)} Taler.`); this.book(-n, text); }
  book(n, text) { const s = this.s; s.money = r2(s.money + n); s.ledger.unshift({ d: Math.round(s.time), n: r2(n), text, bal: s.money }); s.ledger.length = Math.min(60, s.ledger.length); this.ev('money', { n: r2(n) }); }
  stat(k, n = 1) { this.s.stats[k] = r2((this.s.stats[k] || 0) + n); }
  xp(n, why) {
    const s = this.s; if (s.level >= D.MAX_LEVEL) return;
    s.xp += n; s.totalXp += n; this.ev('xp', { n, why });
    while (s.level < D.MAX_LEVEL && s.xp >= D.xpNeed(s.level)) { s.xp -= D.xpNeed(s.level); s.level++; this.ev('level', { level: s.level, unlocks: D.unlocksAt(s.level) }); }
    if (s.level >= D.MAX_LEVEL) s.xp = 0;
  }
  lvl(l) { need(this.s.level >= l, `Gesperrt: erst ab Level ${l}.`); }
  toolOf(kinds) { const s = this.s, e = s.equip; if (e && kinds.includes(TOOLS[e].kind)) return e; return null; }
  bestTool(kind) { return Object.keys(this.s.tools).filter(t => TOOLS[t].kind === kind).sort((a, b) => (this.s.tools[b].dur > 0) - (this.s.tools[a].dur > 0) || TOOLS[b].level - TOOLS[a].level)[0]; }
  // Abgenutzte Werkzeuge gehen nie ganz verloren: sie arbeiten mit halbem Tempo weiter.
  tspeed(id) { const t = this.s.tools[id]; return TOOLS[id].speed * (1 + 0.15 * t.up) * (t.dur > 0 ? 1 : 0.5); }
  tmax(id) { return Math.round(TOOLS[id].dur * (1 + 0.25 * this.s.tools[id].up)); }
  wear(id, n = 1) { const t = this.s.tools[id], b = t.dur; t.dur = Math.max(0, r2(t.dur - n)); if (b > 0 && !t.dur) this.ev('msg', { text: `${TOOLS[id].name} ist abgenutzt. Im Werkzeug-Shop reparieren.`, bad: 1 }); }
  rate(m) { return (MACHINES[m.type].rate || 1) * (1 + 0.2 * m.up); }

  // ---------- Markt ----------
  f(k) { return this.s.market[k] ?? 1; }
  // Preis über die Preisänderung gemittelt, damit Kaufen und Zurückverkaufen nie Gewinn bringt.
  quote(k, n, dir) { const f0 = this.f(k), f1 = clamp(f0 + dir * n / ITEMS[k].depth, 0.4, 2); return { f1, sum: r2(ITEMS[k].price * (f0 + f1) / 2 * n * (dir > 0 ? 1.35 : 1)) }; }

  // ---------- Befehle ----------
  exec(c) {
    try {
      need(c && typeof c === 'object' && typeof c.t === 'string' && Object.hasOwn(COMMANDS, c.t), 'Unbekannter Befehl.');
      const r = COMMANDS[c.t].call(this, c);
      return { ok: true, r };
    } catch (e) { if (e instanceof Deny) return { ok: false, error: e.message }; throw e; }
  }
  held(what, id) { const h = this.hold[what]; return h && h.id === id && this.s.time - h.at < 0.45 ? h.v : 0; }

  // ---------- Simulation ----------
  tick(dt) { dt = clamp(dt, 0, 5); while (dt > 1e-9) { const h = Math.min(dt, 0.1); this.step(h); dt -= h; } }
  step(dt) {
    const s = this.s; s.time += dt;
    for (const m of s.machines) this['tick_' + MACHINES[m.type].kind]?.(m, dt);
    this.tickLadle(dt); for (const f of s.moulds) this.tickMould(f, dt);
    for (const id in s.nodes) { const n = s.nodes[id]; if (n.hp <= 0 && s.time >= n.back) delete s.nodes[id]; }
    this.tickBuild(dt); const g = s.gym.on; if (g && s.time - g.last > 6 / g.speed) this.gymMiss();
    if (GOALS[s.goal]?.[2](s)) { this.ev('goal', { i: s.goal }); s.goal++; this.xp(10, 'Etappenziel'); }
    if ((s.orderT -= dt) <= 0) { s.orderT = 45; this.fillOrders(); this.drift(); }
  }
  // ---------- Fitnessstudio ----------
  // Je mehr Treffer, desto schmaler der Bereich und desto schneller der Zeiger. Wer fit ist, startet schwerer.
  gymNext(g) {
    const m = g.t0 === null ? 0 : D.gymMark(g, this.s.time), up = g.t0 === null || ((this.s.time - g.t0) * g.speed % 2 + 2) % 2 < 1; g.speed = Math.min(1.9, 0.55 + 0.04 * g.diff); g.t0 = this.s.time - (up ? m : 2 - m) / g.speed; g.last = this.s.time;
    g.w = Math.max(0.07, 0.3 * Math.pow(0.95, g.diff)); let c, i = 0; do c = g.w / 2 + 0.03 + this.rnd() * (0.94 - g.w); while (Math.abs(c - m) < 0.22 && i++ < 20); g.c = c;
  }
  gymMiss() { const g = this.s.gym.on; g.lives--; g.streak = 0; g.last = this.s.time; this.ev('gym', { q: 'miss' }); if (g.lives <= 0) this.gymEnd(); }
  gymEnd() {
    const G = this.s.gym, g = G.on; if (!g) return; G.on = null; const k = g.kind, a = D.gymLevel(G[k]); G[k] += g.score; const b = D.gymLevel(G[k]), rec = g.hits > G.best[k]; if (rec) G.best[k] = g.hits; if (g.score) this.xp(Math.min(80, g.score * 2), D.GYM.name[k]); this.stat('gym'); this.ev('gymEnd', { kind: k, hits: g.hits, rec, load: D.gymLoad(g), up: b > a ? b : 0 });
  }
  drift() { for (const k in ITEMS) { const f = this.f(k); this.s.market[k] = clamp(r2(f + (1 - f) * 0.12 + (this.rnd() - 0.5) * 0.06), 0.4, 2); } }
  fillOrders() {
    const s = this.s; while (s.orders.length < 5) {
      const t = D.ORDER_TPL.filter(o => o.level <= s.level); const o = t[Math.floor(this.rnd() * t.length)];
      const q = Math.round(o.q[0] + this.rnd() * (o.q[1] - o.q[0])), val = ITEMS[o.item].price * q;
      s.orders.push({ id: 'o' + s.seq++, kind: o.kind, who: o.who, item: o.item, q, pay: Math.round(val * (1.35 + this.rnd() * 0.35)) + 5, xp: Math.round(15 + val * 0.35), on: false });
    }
  }

  // Ofen: Wärmebilanz aus Verbrennung, Verlusten und Schmelzwärme.
  tick_furnace(m, dt) {
    const d = MACHINES[m.type], up = 1 + 0.2 * m.up;
    m.air = this.held('air', m.id) ? Math.min(1, m.air + dt * 0.7) : Math.max(0, m.air - dt * 0.1);
    if (d.blower && m.lit) m.air = Math.max(m.air, Math.min(1, m.air + dt * 0.5));
    let heat = 0;
    if (m.lit) { const burn = Math.min(m.coal, (0.05 + 0.07 * m.air) * dt * Math.sqrt(d.rate)); m.coal -= burn; heat = 900 + 480 * m.air; if (m.coal <= 1e-4) { m.coal = 0; m.lit = false; this.ev('msg', { text: 'Der Ofen ist aus: keine Kohle mehr.', bad: 1 }); this.ev('fireout', { id: m.id }); } }
    const charge = m.ore + m.scrap + m.melt, C = (18 + 1.1 * charge / d.rate) / up;            // Zeitkonstante in s
    let dT = (heat + 20 - m.T) / C * dt;
    if (!m.lit) dT *= 0.35;
    const solid = m.ore + m.scrap;
    if (dT > 0 && m.T + dT >= MELT && solid > 1e-6) {
      const excess = m.T + dT - Math.max(m.T, MELT) + Math.max(0, m.T - MELT); m.T = MELT;
      let kg = excess * C / 260 * d.rate * up;                                                   // Überschusswärme schmilzt Beschickung
      const free = this.meltCap(m) - m.melt; const a = Math.min(m.scrap, kg, Math.max(0, free)); m.scrap -= a; m.melt += a; kg -= a;
      const b = Math.min(m.ore, kg, Math.max(0, this.meltCap(m) - m.melt) / D.ORE_YIELD); m.ore -= b; m.melt += b * D.ORE_YIELD;
      if (m.ore < 1e-4) m.ore = 0; if (m.scrap < 1e-4) m.scrap = 0;
      if (!m.ore && !m.scrap && a + b > 0) { this.ev('molten', { id: m.id }); this.xp(8, 'Charge geschmolzen'); }
    } else if (dT < 0 && m.melt > 1e-6 && m.T + dT < MELT) {                                    // erstarrt im Ofen, kann wieder geschmolzen werden
      const kg = Math.min(m.melt, (MELT - (m.T + dT)) * C / 260); m.T = MELT; m.melt -= kg; m.scrap += kg; if (m.melt < 1e-4) m.melt = 0;
    } else m.T += dT;
    // Abstich
    const l = this.s.ladle; m.tap = false;
    if (this.held('tap', m.id) && l.at === m.id && m.melt > 0 && l.kg < this.ladleCap()) {
      const kg = Math.min(m.melt, 1.6 * dt, this.ladleCap() - l.kg); m.melt -= kg; l.T = (l.T * l.kg + m.T * kg) / (l.kg + kg); l.kg += kg; m.tap = true; if (m.melt < 1e-3) m.melt = 0; this.stat('tapped', kg);
    }
  }
  meltCap(m) { return MACHINES[m.type].meltCap * (1 + 0.25 * m.up); }
  ladleCap() { return 12; }
  // Newtonsche Abkühlung; am Schmelzpunkt geht die Wärme in die Erstarrung.
  cool(o, k, dt) {
    if (!o.kg) { o.T += (20 - o.T) * Math.min(1, k * dt); o.solid = 0; return; }
    let loss = k * (o.T - 20) * dt;
    if (o.T > MELT) { const a = Math.min(loss, o.T - MELT); o.T -= a; loss -= a; }
    if (loss > 0 && o.solid < 1) { const a = Math.min(loss, (1 - o.solid) * LATENT); o.solid += a / LATENT; loss -= a; if (o.solid > 0.9999) o.solid = 1; }
    if (loss > 0 && o.solid >= 1) o.T -= loss;
  }
  tickLadle(dt) {
    const s = this.s, l = s.ladle, was = l.solid; this.cool(l, 0.0035, dt);
    if (l.kg && was < 1 && l.solid === 1) this.ev('msg', { text: 'Das Kupfer in der Gießpfanne ist erstarrt. Stelle sie an den Ofen und gib es zurück.', bad: 1 });
    // Kippwinkel → Durchfluss: je voller die Pfanne, desto früher läuft sie über die Lippe.
    const h = this.hold.pour; l.flow = 0;
    const tilt = l.at === 'held' && h && s.time - h.at < 0.45 ? h.v : 0;
    if (tilt > 0 && l.kg > 0 && l.solid < 0.6) {
      const start = 0.15 + 0.6 * (1 - l.kg / this.ladleCap()), q = Math.max(0, tilt - start) * 3.2 * (1 - l.solid);
      if (q > 0) {
        const kg = Math.min(l.kg, q * dt); l.kg -= kg; l.flow = q;
        const f = s.moulds.find(f => f.id === h.id);
        const room = f && f.at !== 'held' && f.solid < 0.5 ? Math.max(0, D.BAR_KG - f.kg) : 0, a = Math.min(room, kg);
        if (a > 0) { f.T = f.kg ? (f.T * f.kg + l.T * a) / (f.kg + a) : l.T; f.solid = f.kg ? f.solid * f.kg / (f.kg + a) : l.solid; f.kg += a; if (f.kg > D.BAR_KG - 1e-6) f.kg = D.BAR_KG; }
        if (kg > a) { this.stat('spilled', kg - a); if (f) f.spill += kg - a; }
        if (l.kg < 1e-3) { l.kg = 0; l.solid = 0; }
      }
    }
  }
  tickMould(f, dt) {
    let k = 0.02;
    if (f.at !== 'held') { const m = this.s.machines.find(m => m.id === f.at); if (m && MACHINES[m.type].kind === 'cooler') { f.dip = Math.min(1, (f.dip || 0) + dt * 0.6); k = 0.02 + 0.22 * f.dip * this.rate(m); } else f.dip = 0; }
    const was = f.solid; this.cool(f, k, dt);
    if (f.kg && was < 1 && f.solid === 1) this.ev('solid', { id: f.id });
  }
  // Presse: Stempel fährt, baut Kraft auf, verformt den Barren. Nur solange der Hebel gehalten wird.
  tick_press(m, dt) {
    const d = MACHINES[m.type], r = this.rate(m), on = this.held('press', m.id) || m.run;
    if (on && (m.item || !m.out)) {
      const contact = m.item ? 0.78 + 0.17 * m.prog : 1;
      if (m.ram < contact - 1e-3) { m.ram = Math.min(contact, m.ram + dt * 0.55 * Math.sqrt(r)); m.force = Math.max(0, m.force - dt * d.tons * 2); }
      else if (m.item) { m.force = Math.min(d.tons, m.force + dt * d.tons * 0.7); m.prog += dt * 0.28 * r * (m.force / d.tons); m.ram = 0.78 + 0.17 * Math.min(1, m.prog); if (m.prog >= 1) { m.item = false; m.prog = 0; m.out = 2; m.run = false; m.force = 0; this.ev('pressed', { id: m.id }); this.stat('plates', 2); this.xp(16, 'Platten gepresst'); } }
    } else { m.force = Math.max(0, m.force - dt * d.tons * 2); m.ram = Math.max(0, m.ram - dt * 0.5 * Math.sqrt(r)); }
  }
  tick_roller(m, dt) { if (m.q > 0 && m.out <= 15) { m.prog += dt * this.rate(m) / 7; if (m.prog >= 1) { m.prog = 0; m.q--; m.out += 3; this.stat('plates', 3); this.xp(14, 'Bleche gewalzt'); this.ev('done', { id: m.id }); } } }
  tick_saw(m, dt) { m.busy = !!m.job; if (m.job) this.work(m, dt * this.rate(m)); }
  tick_bench(m, dt) {
    m.busy = false; if (!m.job || !this.held('work', m.id)) return;
    const t = this.bestTool(RECIPES[m.job].tool); if (!t) return; m.busy = true;
    this.wear(t, dt); this.work(m, dt * this.rate(m) * this.tspeed(t));
  }
  work(m, w) { const r = RECIPES[m.job]; m.prog += w / r.time; if (m.prog >= 1) { m.prog = 0; this.add(m.out, r.out[0], r.out[1]); this.stat('crafted'); this.xp(r.xp, r.name); this.ev('done', { id: m.id }); if (--m.left <= 0) { m.left = 0; m.job = null; } } }

  // ---------- Bauprojekt ----------
  stageDone(i) { return D.PIECES.every(p => p.stage !== i || this.s.tower[p.id]); }
  stage() { let i = 0; while (i < D.STAGES.length && this.stageDone(i)) i++; return i; }
  nextKind(i = this.stage()) { const st = D.STAGES[i]; if (!st) return null; return Object.keys(st.kinds).find(k => D.PIECES.some(p => p.stage === i && p.kind === k && !this.s.tower[p.id])); }
  // Material für den Turm: bei dir, auf der Baustelle, bis zum Erdgeschoss auch direkt vom Wagen
  siteCart() { const c = this.s.cart; return this.stage() < 2 && Math.hypot(c.x - D.TOWER.x, c.z - D.TOWER.z) < 14; }
  siteHave(k) { return (this.s.inv[k] || 0) + (this.s.site[k] || 0) + (this.siteCart() ? this.s.cart.inv[k] || 0 : 0); }
  atPiece(p) {
    const s = this.s, n = D.STAGES[p.stage].kinds[p.kind].n, a = (p.i + 0.5) / n * Math.PI * 2, r = n > 1 ? 3.4 : 0, T = D.TOWER;
    need(Math.abs(s.pos.y - D.platY(p.stage)) < 1.5, p.stage < 2 ? 'Dafür musst du unten am Boden stehen.' : 'Klettere zuerst über die Leiter aufs Gerüst.');
    const top = Math.sin(T.tilt * Math.PI / 180 * Object.keys(s.tower).length / D.PIECES.length) * s.pos.y;
    need(Math.hypot(s.pos.x - T.x - top - Math.cos(a) * r, s.pos.z - T.z + Math.sin(a) * r) < (n > 1 ? 5.2 : 7.5), 'Geh näher an die Stelle heran.');
  }
  // Gebaut wird nur, solange der Spieler selbst arbeitet.
  tickBuild(dt) {
    const s = this.s, I = s.install;
    if (I && this.held('build', I.id)) {
      const kind = D.PIECES.find(p => p.id === I.id).kind, st = D.STEPS[kind], [, tool, sec] = st[I.step], t = this.bestTool(tool); if (t) this.wear(t, dt * 0.5);
      I.p += dt * (t ? this.tspeed(t) : 0.6) / sec; if (I.p >= 1) { I.p = 0; I.step++; this.ev('bstep', { id: I.id }); if (I.step >= st.length) this.finishInstall(); }
    }
    if (this.held('winch', 'w')) {
      if (s.winch === 0) { let room = Math.min(D.BASKET, D.SITE_CAP - this.weight(s.site)); for (const k of Object.keys(s.cart.inv)) { const n = Math.min(s.cart.inv[k], Math.floor(room / ITEMS[k].kg + 1e-6)); if (n > 0) { this.add(s.cart.inv, k, -n); this.add(s.basket, k, n); room -= n * ITEMS[k].kg; } } }
      if (Object.keys(s.basket).length) { const t = s.tools.hoist ? 1.8 : 1; s.winch += dt * t / (2 + D.platY(this.stage()) * 0.12); if (s.winch >= 1) { for (const k in s.basket) this.add(s.site, k, s.basket[k]); s.basket = {}; s.winch = 0; this.ev('winched'); } }
    }
  }
  finishInstall() {
    const s = this.s, id = s.install.id, p = D.PIECES.find(p => p.id === id), before = this.stage(); s.tower[id] = 1; s.install = null;
    const k = D.STAGES[p.stage].kinds[p.kind]; this.ev('placed', { id }); this.stat('built'); this.xp(k.xp, k.name + ' eingesetzt');
    if (this.stage() > before) { this.xp(150, D.STAGES[before].name + ' fertig'); this.ev('stage', { name: D.STAGES[before].name, last: this.stage() === D.STAGES.length }); if (this.stage() === D.STAGES.length) this.book(5000, 'Abnahme: Schiefer Turm von Pisa'); }
  }
  // ---------- Platzierung ----------
  footprint(type, r) { const [a, b] = MACHINES[type].size; return r % 2 ? [b, a] : [a, b]; }
  canPlace(type, x, z, r, ignore) {
    const [w, d] = this.footprint(type, r), H = D.HALL, back = H.zBack - H.step * this.s.hall;
    if (x - w / 2 < -H.x + 0.2 || x + w / 2 > H.x - 0.2 || z - d / 2 < back + 0.2 || z + d / 2 > H.zFront - 0.6) return 'Nur innerhalb der Halle.';
    for (const m of this.s.machines) { if (m.id === ignore) continue; const [w2, d2] = this.footprint(m.type, m.r); if (Math.abs(m.x - x) < (w + w2) / 2 + 0.3 && Math.abs(m.z - z) < (d + d2) / 2 + 0.3) return `Zu nah an: ${MACHINES[m.type].name}.`; }
    return '';
  }
  view() { return this.s; }
}

const gymHere = c => { const s = c.s; need(s.pos.y < 1, 'Zu weit entfernt.'); };
const num = v => { need(Number.isFinite(v), 'Ungültiger Wert.'); return v; };
const qty = v => { need(Number.isInteger(v) && v > 0 && v <= 100000, 'Ungültige Menge.'); return v; };
const HOLDS = { air: 'furnace', tap: 'furnace', press: 'press', work: 'bench' };

const COMMANDS = {
  pos({ x, y = 0, z }) { this.s.pos.y = clamp(num(y), 0, 40); this.s.pos.x = clamp(num(x), -90, 90); this.s.pos.z = clamp(num(z), -90, 90); },
  hold({ what, id, v }) {
    if (what === 'pour') { need(this.s.held === 'ladle', 'Keine Gießpfanne in der Hand.'); if (id != null) { const f = this.s.moulds.find(f => f.id === id); need(f && f.at !== 'held', 'Form nicht gefunden.'); const m = this.m(f.at); this.near(m.x, m.z); } }
    else if (what === 'build') { const p = D.PIECES.find(p => p.id === id); need(p && this.s.install?.id === id, 'Dieses Bauteil ist nicht in Arbeit.'); need(!this.s.held, 'Du hast die Hände voll.'); this.atPiece(p); }
    else if (what === 'winch') { const s = this.s; id = 'w'; need(this.stage() >= 2, 'Die Winde brauchst du erst ab der 1. Galerie.'); need(s.pos.y < 1, 'Die Winde wird vom Boden aus bedient.'); this.near(D.TOWER.x + D.WINCH.x, D.TOWER.z + D.WINCH.z, 4); if (s.winch === 0) { need(Math.hypot(s.cart.x - s.pos.x, s.cart.z - s.pos.z) < 9, 'Schiebe den beladenen Wagen neben die Winde.'); need(Object.keys(s.cart.inv).length, 'Der Wagen ist leer.'); need(D.SITE_CAP - this.weight(s.site) >= 40, 'Oben ist kein Platz mehr.'); } }
    else { need(own(HOLDS, what), 'Unbekannte Aktion.'); this.kind(id, HOLDS[what]); if (what === 'tap') { need(this.s.ladle.at === id, 'Stelle zuerst die Gießpfanne unter den Auslauf.'); need(this.m(id).melt > 0, 'Noch kein flüssiges Kupfer im Ofen.'); }
      if (what === 'work') { const m = this.m(id); need(m.job, 'Wähle zuerst ein Rezept.'); need(this.bestTool(RECIPES[m.job].tool), 'Dafür fehlt: ' + D.TOOL_KINDS[RECIPES[m.job].tool] + '.'); } }
    this.hold[what] = { id, v: clamp(num(v ?? 1), 0, 1), at: this.s.time };
  },
  equip({ id }) { need(own(this.s.tools, id), 'Dieses Werkzeug besitzt du nicht.'); this.s.equip = id; },
  mine({ id }) {
    const s = this.s, n = D.NODES.find(n => n.id === id); need(n, 'Nichts zum Abbauen.'); need(!s.held, 'Du hast die Hände voll.');
    this.near(n.x, n.z, n.r + 3.2); const st = s.nodes[id]; need(!st || st.hp > 0, 'Vorkommen erschöpft. Es erholt sich.');
    const t = this.toolOf(D.NODE_TOOLS[n.type]); need(t, 'Dafür brauchst du: ' + D.NODE_TOOLS[n.type].map(k => D.TOOL_KINDS[k]).join(' oder ') + '.');
    need(s.time - this.lastHit >= 1 / this.tspeed(t) - 0.12, 'Zu schnell.'); this.lastHit = s.time;
    const node = s.nodes[id] ||= { hp: D.NODE_HP, acc: 0 }, dmg = Math.min(node.hp, TOOLS[t].power); node.hp -= dmg; node.acc += dmg; this.wear(t);
    const [item, q, xp] = D.NODE_DROP[n.type], out = [];
    while (node.acc >= D.HP_PER_DROP - 1e-6) { node.acc -= D.HP_PER_DROP; const y = q * TOOLS[t].quality, w = Math.floor(y) + (this.rnd() < y % 1 ? 1 : 0); const d = { id: 'd' + s.seq++, item, q: w, node: id }; s.drops.push(d); out.push(d); this.xp(xp, ITEMS[item].name); this.stat('mined'); }
    if (s.drops.length > 40) s.drops.splice(0, s.drops.length - 40);
    if (node.hp <= 0) { node.hp = 0; node.back = s.time + D.NODE_RESPAWN; }
    return out;
  },
  pickup({ id }) { const s = this.s, i = s.drops.findIndex(d => d.id === id); need(i >= 0, 'Schon weg.'); const d = s.drops[i]; this.give(d.item, d.q); s.drops.splice(i, 1); },

  // --- Ofen ---
  load({ id, item }) {
    const m = this.kind(id, 'furnace'), d = MACHINES[m.type], cap = 1 + 0.25 * m.up; need(item === 'coal' || item === 'copper_ore', 'Das gehört nicht in den Ofen.');
    const f = item === 'coal' ? 'coal' : 'ore', room = Math.floor((item === 'coal' ? d.coalCap * cap - m.coal : d.oreCap * cap - m.ore - (m.melt + m.scrap) / D.ORE_YIELD) + 1e-6), n = Math.min(Math.floor(this.s.inv[item] || 0), room);
    need(this.s.inv[item] >= 1, `Du trägst keine ${item === 'coal' ? 'Kohle' : 'Kupfererze'} bei dir.`); need(n > 0, 'Der Ofen ist voll.');
    this.add(this.s.inv, item, -n); m[f] += n; if (f === 'ore') m.T = Math.max(20, m.T - n * 6); this.ev('loaded', { id, item, n }); return n;
  },
  ignite({ id }) { const m = this.kind(id, 'furnace'); need(!m.lit, 'Der Ofen brennt schon.'); need(m.coal >= 3, 'Mindestens 3 kg Kohle einlegen.'); m.lit = true; this.ev('ignite', { id }); this.xp(3, 'Ofen angezündet'); },
  // --- Gießpfanne ---
  takeLadle() { const s = this.s; need(!s.held && !s.gym.on, 'Du hast die Hände voll.'); const m = this.m(s.ladle.at); this.near(m.x, m.z); s.ladle.at = 'held'; s.held = 'ladle'; this.ev('clank'); },
  putLadle({ id }) { const s = this.s; need(s.held === 'ladle', 'Keine Gießpfanne in der Hand.'); this.kind(id, 'furnace'); s.ladle.at = id; s.held = null; this.ev('clank'); },
  returnMelt({ id }) { const s = this.s, l = s.ladle, m = this.kind(id, 'furnace'); need(l.at === id || s.held === 'ladle', 'Gießpfanne fehlt.'); need(l.kg > 0, 'Die Pfanne ist leer.'); m.scrap += l.kg; l.kg = 0; l.solid = 0; this.ev('clank'); },
  // --- Formen ---
  takeMould({ id }) { const s = this.s, f = s.moulds.find(f => f.id === id); need(f && f.at !== 'held', 'Form nicht gefunden.'); need(!s.held, 'Du hast die Hände voll.'); const m = this.m(f.at); this.near(m.x, m.z); need(!f.kg || f.solid >= 1, 'Noch flüssig. Erst erstarren lassen.'); f.at = 'held'; f.slot = 0; s.held = id; this.ev('clank'); },
  putMould({ id, slot }) {
    const s = this.s, f = s.moulds.find(f => f.id === s.held); need(f, 'Du trägst keine Gussform.'); const m = this.m(id), d = MACHINES[m.type]; need(d.kind === 'caster' || d.kind === 'cooler', 'Hier passt keine Form hin.'); this.near(m.x, m.z);
    need(Number.isInteger(slot) && slot >= 0 && slot < d.slots, 'Platz nicht vorhanden.'); need(!s.moulds.some(o => o.at === id && o.slot === slot), 'Platz ist belegt.');
    f.at = id; f.slot = slot; f.dip = 0; s.held = null; this.ev(d.kind === 'cooler' && f.T > 100 ? 'quench' : 'clank', { id });
  },
  demould({ id }) {
    const f = this.s.moulds.find(f => f.id === id); need(f && f.at !== 'held', 'Form nicht gefunden.'); const m = this.m(f.at); this.near(m.x, m.z); need(f.kg > 0, 'Die Form ist leer.'); need(f.solid >= 1, 'Noch flüssig.'); need(f.T <= 60, `Noch ${Math.round(f.T)} °C heiß. Unter 60 °C entnehmen.`);
    if (f.kg >= D.BAR_KG * 0.94) { this.give('copper_bar', 1); this.stat('bars'); const perfect = f.kg >= D.BAR_KG * 0.985 && f.spill < 0.25; this.xp(perfect ? 32 : 22, perfect ? 'Perfekter Guss' : 'Barren gegossen'); this.ev('bar', { perfect }); }
    else { const u = this.s.machines.find(m => MACHINES[m.type].kind === 'furnace'); need(u, 'Kein Ofen für das Restkupfer.'); u.scrap += f.kg; this.ev('msg', { text: `Nur ${f.kg.toFixed(1)} von 5 kg gefüllt. Der Rest geht zurück in den Ofen.`, bad: 1 }); }
    f.kg = 0; f.solid = 0; f.T = 20; f.spill = 0;
  },
  // --- Presse und Walze ---
  loadPress({ id }) { const m = this.kind(id, 'press'); need(!m.item, 'Es liegt schon ein Barren drin.'); need(!m.out, 'Erst die Platten entnehmen.'); need(m.ram < 0.3, 'Stempel fährt noch hoch.'); need(this.s.inv.copper_bar >= 1, 'Du trägst keinen Kupferbarren.'); this.add(this.s.inv, 'copper_bar', -1); m.item = true; m.prog = 0; this.ev('clank'); if (MACHINES[m.type].auto) m.run = true; },
  takePress({ id }) { const m = this.kind(id, 'press'); need(m.out, 'Keine Platten in der Presse.'); need(m.ram < 0.6, 'Hebel loslassen, der Stempel muss hochfahren.'); this.give('copper_plate', m.out); m.out = 0; },
  loadRoller({ id }) { const m = this.kind(id, 'roller'), n = Math.min(this.s.inv.copper_bar || 0, MACHINES[m.type].queue - m.q); need(this.s.inv.copper_bar >= 1, 'Du trägst keinen Kupferbarren.'); need(n > 0, 'Der Einlauf ist voll.'); this.add(this.s.inv, 'copper_bar', -n); m.q += n; this.ev('clank'); },
  takeRoller({ id }) { const m = this.kind(id, 'roller'); need(m.out, 'Noch keine Bleche fertig.'); this.give('copper_plate', m.out); m.out = 0; },
  // --- Werkbank und Säge ---
  craft({ id, recipe, n }) {
    qty(n); need(own(RECIPES, recipe), 'Unbekanntes Rezept.'); const r = RECIPES[recipe], m = this.kind(id, r.at); this.lvl(r.level); need(!m.job, 'Hier läuft schon ein Auftrag.'); if (r.tool) need(this.bestTool(r.tool), 'Dafür fehlt: ' + D.TOOL_KINDS[r.tool] + '.');
    const mats = {}; for (const k in r.in) mats[k] = r.in[k] * n; this.needMats(mats); for (const k in mats) this.takeAll(k, mats[k]); m.job = recipe; m.left = n; m.prog = 0;
  },
  collect({ id }) { const m = this.m(id); this.near(m.x, m.z); need(m.out && typeof m.out === 'object' && Object.keys(m.out).length, 'Nichts zum Entnehmen.'); let any = false; for (const k of Object.keys(m.out)) { const n = Math.min(m.out[k], Math.floor((this.carry() - this.weight(this.s.inv)) / ITEMS[k].kg + 1e-6)); if (n > 0) { this.give(k, n); this.add(m.out, k, -n); any = true; } } need(any, 'Zu schwer. Lege etwas ins Regal oder auf den Wagen.'); },
  // --- Lager und Wagen ---
  move({ from, to, item, n }) {
    qty(n); need(own(ITEMS, item), 'Unbekannter Gegenstand.'); const s = this.s, C = { inv: [s.inv, this.carry()], store: [s.store, this.storeCap()], cart: [s.cart.inv, D.CART_CAP], site: [s.site, D.SITE_CAP] };
    if (from === 'site' || to === 'site') { this.near(D.TOWER.x, D.TOWER.z, 9); need(from !== 'cart' && to !== 'cart' && from !== 'store' && to !== 'store', 'Schweres Material kommt mit der Seilwinde nach oben.'); need(Math.abs(s.pos.y - D.platY(this.stage())) < 1.5, 'Das Material liegt oben auf dem Gerüst.'); } need(own(C, from) && own(C, to) && from !== to, 'Ungültiges Ziel.');
    if (from === 'store' || to === 'store') need(s.machines.some(m => m.type === 'shelf' && Math.hypot(m.x - s.pos.x, m.z - s.pos.z) < 6), 'Geh näher an ein Lagerregal.');
    if (from === 'cart' || to === 'cart') this.near(s.cart.x, s.cart.z, from === 'store' || to === 'store' ? 14 : 6);
    n = Math.min(n, C[from][0][item] || 0); need(n > 0, 'Nicht vorhanden.'); n = Math.min(n, Math.floor((C[to][1] - this.weight(C[to][0])) / ITEMS[item].kg + 1e-6)); need(n > 0, 'Dort ist kein Platz mehr.');
    this.add(C[from][0], item, -n); this.add(C[to][0], item, n); return n;
  },
  cart({ x, z, r }) { const c = this.s.cart; this.near(c.x, c.z, 6); need(Math.hypot(num(x) - this.s.pos.x, num(z) - this.s.pos.z) < 5, 'Wagen außer Reichweite.'); c.x = x; c.z = z; c.r = num(r); },
  // --- Shops (hier wird jeder Kauf geprüft) ---
  buyTool({ id }) { need(own(TOOLS, id), 'Unbekannt.'); const t = TOOLS[id]; this.lvl(t.level); need(!own(this.s.tools, id), 'Besitzt du schon.'); this.pay(t.price, t.name); this.s.tools[id] = { up: 0, dur: t.dur }; this.s.equip = id; this.ev('bought', { name: t.name }); },
  upTool({ id }) { need(own(this.s.tools, id), 'Besitzt du nicht.'); const o = this.s.tools[id], c = toolUp(id, o.up); need(c, 'Voll ausgebaut.'); this.lvl(c.level); this.pay(c.price, TOOLS[id].name + ' verbessert'); o.up++; o.dur = this.tmax(id); this.ev('bought', { name: TOOLS[id].name + ' Stufe ' + o.up }); },
  repair({ id }) { need(own(this.s.tools, id), 'Besitzt du nicht.'); const c = this.repairCost(id); need(c > 0, 'Nicht nötig.'); this.pay(c, TOOLS[id].name + ' repariert'); this.s.tools[id].dur = this.tmax(id); },
  buyMachine({ id }) { need(own(MACHINES, id), 'Unbekannt.'); const m = MACHINES[id]; this.lvl(m.level); this.pay(m.price, m.name); this.s.crates[id] = (this.s.crates[id] || 0) + 1; this.ev('bought', { name: m.name }); },
  buyMould() { const s = this.s; for (const m of s.machines) { const d = MACHINES[m.type]; if (d.kind !== 'caster') continue; for (let i = 0; i < d.slots; i++) if (!s.moulds.some(f => f.at === m.id && f.slot === i)) { need(s.moulds.length < s.machines.reduce((a, m) => a + (MACHINES[m.type].kind === 'caster' ? MACHINES[m.type].slots : 0), 0), 'Alle Gießplätze haben schon eine Form.'); this.pay(D.MOULD_PRICE, 'Gussform'); s.moulds.push(blankMould('f' + s.seq++, m.id, i)); this.ev('bought', { name: 'Gussform' }); return; } } need(false, 'Kein freier Platz auf einem Gießtisch.'); },
  upMachine({ id }) { const m = this.m(id), c = machineUp(m.type, m.up); need(c, 'Voll ausgebaut.'); need(['furnace', 'press', 'roller', 'saw', 'bench', 'cooler', 'shelf'].includes(MACHINES[m.type].kind), 'Lässt sich nicht verbessern.'); this.lvl(c.level); this.pay(c.price, MACHINES[m.type].name + ' verbessert'); m.up++; this.ev('bought', { name: MACHINES[m.type].name + ' Stufe ' + m.up }); },
  place({ type, x, z, r }) { const s = this.s; need(own(s.crates, type), 'Diese Maschine hast du nicht auf Lager.'); need([0, 1, 2, 3].includes(r), 'Ungültige Drehung.'); x = Math.round(num(x) * 4) / 4; z = Math.round(num(z) * 4) / 4; this.near(x, z, 9); const e = this.canPlace(type, x, z, r); need(!e, e); if (!--s.crates[type]) delete s.crates[type]; const m = blankMachine('m' + s.seq++, type, x, z, r); s.machines.push(m); this.xp(10, 'Maschine aufgestellt'); this.ev('placedM', { id: m.id }); return m.id; },
  relocate({ id, x, z, r }) { const m = this.m(id); need([0, 1, 2, 3].includes(r), 'Ungültige Drehung.'); x = Math.round(num(x) * 4) / 4; z = Math.round(num(z) * 4) / 4; this.near(x, z, 9); need(!(m.lit || m.melt > 0 || m.run || m.force > 0), 'Die Maschine läuft gerade.'); const e = this.canPlace(m.type, x, z, r, id); need(!e, e); m.x = x; m.z = z; m.r = r; this.ev('placedM', { id }); },
  buyItem({ id, n }) { qty(n); need(own(ITEMS, id) && ITEMS[id].buy, 'Führt der Baumarkt nicht.'); this.lvl(ITEMS[id].buy); const w = ITEMS[id].kg * n, inInv = this.fits(id, n); need(inInv || this.weight(this.s.store) + w <= this.storeCap(), 'Kein Platz in Inventar oder Lager.'); const q = this.quote(id, n, 1); this.pay(q.sum, `${n} × ${ITEMS[id].name}`); this.s.market[id] = q.f1; this.add(inInv ? this.s.inv : this.s.store, id, n); this.ev('bought', { name: `${n} × ${ITEMS[id].name}`, to: inInv ? 'Inventar' : 'Lager' }); },
  sell({ id, n }) { qty(n); need(own(ITEMS, id), 'Unbekannt.'); need(this.have(id) >= n, 'So viel hast du nicht.'); const q = this.quote(id, n, -1); this.takeAll(id, n); this.s.market[id] = q.f1; this.book(q.sum, `Verkauf ${n} × ${ITEMS[id].name}`); this.stat('sold', n); this.xp(Math.max(1, Math.round(q.sum * 0.08)), 'Verkauf'); },
  gymStart({ kind }) { const s = this.s; need(own(D.GYM.x, kind), 'Unbekanntes Gerät.'); need(!s.held, 'Du hast die Hände voll.'); need(!s.gym.on, 'Du trainierst schon.'); gymHere(this); this.near(D.GYM.x[kind], D.gymZ(s.hall), 4.5); const g = s.gym.on = { kind, hits: 0, score: 0, streak: 0, lives: 3, diff: D.gymLevel(s.gym[kind]), t0: null, speed: 1, last: 0, c: 0.5, w: 0.3 }; this.gymNext(g); this.ev('gymStart', { kind }); },
  // at: Zeitpunkt, den der Spieler gesehen hat. Mehr als 0,25 s Abweichung zählt nicht, damit niemand schummelt.
  gymHit({ at }) {
    const s = this.s, g = s.gym.on; need(g, 'Du trainierst gerade nicht.'); if (s.time - g.last < 0.12) return { q: 'none' }; const t = clamp(Number.isFinite(at) ? at : s.time, s.time - 0.25, s.time + 0.25), d = Math.abs(D.gymMark(g, t) - g.c) / (g.w / 2);
    if (d > 1) { this.gymMiss(); return { q: 'miss' }; } const perfect = d < 0.35; g.hits++; g.streak = perfect ? g.streak + 1 : 0; g.score += perfect ? 2 : 1; g.diff++; if (g.streak && g.streak % 5 === 0 && g.lives < 3) g.lives++; this.gymNext(g); this.ev('gym', { q: perfect ? 'perfect' : 'hit' }); return { q: perfect ? 'perfect' : 'hit' };
  },
  gymStop() { this.gymEnd(); },
  hall() { const u = D.HALL_UP[this.s.hall]; need(u, 'Die Halle ist voll ausgebaut.'); this.lvl(u.level); this.needMats(u.mats); this.pay(u.price, u.name); for (const k in u.mats) this.takeAll(k, u.mats[k]); this.s.hall++; this.xp(120, u.name); this.ev('hall'); },
  // --- Aufträge ---
  accept({ id }) { const o = this.s.orders.find(o => o.id === id); need(o && !o.on, 'Auftrag nicht verfügbar.'); need(this.s.orders.filter(o => o.on).length < 3, 'Höchstens drei Aufträge gleichzeitig.'); o.on = true; },
  drop({ id }) { const i = this.s.orders.findIndex(o => o.id === id); need(i >= 0, 'Auftrag nicht gefunden.'); this.s.orders.splice(i, 1); },
  deliver({ id }) { const s = this.s, i = s.orders.findIndex(o => o.id === id && o.on); need(i >= 0, 'Auftrag nicht angenommen.'); const o = s.orders[i]; this.needMats({ [o.item]: o.q }); this.takeAll(o.item, o.q); s.orders.splice(i, 1); this.book(o.pay, `Auftrag ${o.who}`); this.xp(o.xp, 'Auftrag erfüllt'); this.stat('orders'); this.ev('order'); },
  // --- Turmbau ---
  build({ id }) {
    const s = this.s, p = D.PIECES.find(p => p.id === id); need(p, 'Bauteil unbekannt.'); need(!s.tower[id], 'Schon eingesetzt.'); need(!s.install, 'Stelle zuerst das angefangene Bauteil fertig.'); need(!s.held, 'Du hast die Hände voll.');
    const st = this.stage(), S = D.STAGES[p.stage]; need(p.stage === st, `Erst „${D.STAGES[st].name}“ fertigstellen.`); this.lvl(S.level); const k = this.nextKind(st); need(p.kind === k, `Zuerst: ${S.kinds[k].name}.`); this.atPiece(p);
    const mats = S.kinds[k].need, cart = this.siteCart(); this.needMats(mats, k => this.siteHave(k));
    for (const i in mats) { let n = mats[i]; for (const src of [s.site, cart ? s.cart.inv : {}, s.inv]) { const a = Math.min(n, src[i] || 0); if (a > 0) { this.add(src, i, -a); n -= a; } } }
    s.install = { id, step: 0, p: 0 }; this.ev('begin', { id });
  },
};
export const toolUp = (id, up) => up >= D.MAX_TOOL_UP ? null : { price: Math.round(TOOLS[id].price * 0.4 * (up + 1)), level: TOOLS[id].level + 2 * up + 1 };
export const machineUp = (type, up) => up >= D.MAX_MACHINE_UP ? null : { price: Math.round(MACHINES[type].price * 0.5 * (up + 1)), level: MACHINES[type].level + 2 * up + 2 };
Core.prototype.repairCost = function (id) { const m = this.tmax(id); return r2(TOOLS[id].price * 0.3 * (1 - this.s.tools[id].dur / m)); };
