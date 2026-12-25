// Alle Spieldaten an einem Ort. Neue Inhalte werden hier eingetragen, der Kern (core.js) bleibt unverändert.
export const VERSION = 1;
export const MELT = 1085;            // Schmelzpunkt Kupfer °C
export const LATENT = 532;           // Schmelzwärme / Wärmekapazität in K (205 kJ/kg ÷ 0,385 kJ/kgK)
export const ORE_YIELD = 0.5;        // kg Kupfer je kg Erz
export const BAR_KG = 5;
export const CARRY = 80, CART_CAP = 400;

// kg: Gewicht je Einheit, price: Grundpreis, buy: Level im Baumarkt (fehlt = nicht kaufbar), depth: Markttiefe
export const ITEMS = {
  coal:        { name: 'Kohle', kg: 1, price: 1, buy: 1, depth: 300, cat: 'Rohstoff' },
  copper_ore:  { name: 'Kupfererz', kg: 1, price: 2, depth: 300, cat: 'Rohstoff' },
  stone:       { name: 'Bruchstein', kg: 2, price: 1.5, buy: 1, depth: 300, cat: 'Rohstoff' },
  marble:      { name: 'Rohmarmor', kg: 3, price: 4, buy: 4, depth: 250, cat: 'Rohstoff' },
  sand:        { name: 'Sand', kg: 1, price: 1, buy: 1, depth: 300, cat: 'Rohstoff' },
  wood:        { name: 'Rundholz', kg: 3, price: 4, buy: 1, depth: 200, cat: 'Rohstoff' },
  copper_bar:  { name: 'Kupferbarren', kg: 5, price: 42, depth: 60, cat: 'Metall' },
  copper_plate:{ name: 'Kupferplatte', kg: 2.5, price: 26, depth: 90, cat: 'Metall' },
  steel_beam:  { name: 'Stahlträger', kg: 25, price: 60, buy: 2, depth: 60, cat: 'Metall' },
  screws:      { name: 'Schrauben', kg: 0.02, price: 0.6, buy: 1, depth: 1500, cat: 'Kleinteile' },
  nails:       { name: 'Nägel', kg: 0.01, price: 0.4, buy: 1, depth: 1500, cat: 'Kleinteile' },
  glass:       { name: 'Glasscheibe', kg: 3, price: 12, buy: 2, depth: 120, cat: 'Baustoff' },
  concrete:    { name: 'Beton', kg: 10, price: 14, buy: 2, depth: 200, cat: 'Baustoff' },
  mortar:      { name: 'Mörtel', kg: 2, price: 3, buy: 3, depth: 250, cat: 'Baustoff' },
  plank:       { name: 'Bretter', kg: 1.5, price: 2, buy: 1, depth: 300, cat: 'Baustoff' },
  formwork:    { name: 'Schalung', kg: 6, price: 14, depth: 80, cat: 'Bauteil' },
  copper_clamp:{ name: 'Kupferklammer', kg: 0.5, price: 7.5, depth: 200, cat: 'Bauteil' },
  marble_block:{ name: 'Marmorblock', kg: 12, price: 20, depth: 80, cat: 'Bauteil' },
  column:      { name: 'Säulenpaar', kg: 20, price: 27, depth: 80, cat: 'Bauteil' },
  floor_slab:  { name: 'Bodenplatte', kg: 18, price: 46, depth: 60, cat: 'Bauteil' },
  roof_sheet:  { name: 'Kupferdachblech', kg: 5, price: 62, depth: 60, cat: 'Bauteil' },
  bell:        { name: 'Kupferglocke', kg: 40, price: 340, depth: 12, cat: 'Bauteil' },
  crate:       { name: 'Transportkiste', kg: 7, price: 30, depth: 60, cat: 'Ware' },
  lantern:     { name: 'Kupferlaterne', kg: 5, price: 62, depth: 60, cat: 'Ware' },
};

export const TOOL_KINDS = { axe: 'Äxte', pick: 'Spitzhacken', hammer: 'Hämmer', shovel: 'Schaufeln', saw: 'Sägen', drill: 'Bohrmaschinen', build: 'Bauwerkzeuge' };
// dur: Haltbarkeit (Einsätze), speed: Schläge pro Sekunde, power: Schaden je Schlag, quality: Ertragsfaktor
export const TOOLS = {
  axe_stone:   { kind: 'axe', name: 'Steinaxt', level: 1, price: 40, dur: 120, speed: 1.2, power: 20, quality: 1 },
  axe_steel:   { kind: 'axe', name: 'Stahlaxt', level: 6, price: 420, dur: 320, speed: 1.6, power: 30, quality: 1.3 },
  pick_iron:   { kind: 'pick', name: 'Eisenspitzhacke', level: 1, price: 60, dur: 160, speed: 1.2, power: 20, quality: 1 },
  pick_copper: { kind: 'pick', name: 'Kupferbeschlagene Spitzhacke', level: 4, price: 260, dur: 240, speed: 1.5, power: 25, quality: 1.2 },
  pick_steel:  { kind: 'pick', name: 'Stahlspitzhacke', level: 10, price: 980, dur: 480, speed: 1.8, power: 34, quality: 1.5 },
  hammer_wood: { kind: 'hammer', name: 'Schlosserhammer', level: 1, price: 35, dur: 200, speed: 1, power: 1, quality: 1 },
  hammer_steel:{ kind: 'hammer', name: 'Stahlhammer', level: 5, price: 340, dur: 500, speed: 1.6, power: 1, quality: 1.2 },
  shovel_iron: { kind: 'shovel', name: 'Eisenschaufel', level: 1, price: 45, dur: 160, speed: 1.2, power: 20, quality: 1 },
  shovel_steel:{ kind: 'shovel', name: 'Stahlschaufel', level: 8, price: 480, dur: 400, speed: 1.8, power: 34, quality: 1.4 },
  saw_hand:    { kind: 'saw', name: 'Handsäge', level: 2, price: 70, dur: 160, speed: 1, power: 1, quality: 1 },
  saw_frame:   { kind: 'saw', name: 'Gestellsäge', level: 9, price: 520, dur: 420, speed: 1.8, power: 1, quality: 1.3 },
  drill_air:   { kind: 'drill', name: 'Drucklufthammer', level: 14, price: 2600, dur: 1500, speed: 5, power: 14, quality: 1.3 },
  drill_rotary:{ kind: 'drill', name: 'Schlagbohrmaschine', level: 20, price: 6400, dur: 3000, speed: 7, power: 18, quality: 1.6 },
  trowel:      { kind: 'build', name: 'Maurerkelle', level: 3, price: 120, dur: 200, speed: 1.3, power: 1, quality: 1 },
  hoist:       { kind: 'build', name: 'Hebezeug-Satz', level: 11, price: 1500, dur: 600, speed: 2.4, power: 1, quality: 1.2 },
};
export const NODE_TOOLS = { coal: ['pick', 'drill'], copper: ['pick', 'drill'], stone: ['pick', 'drill'], marble: ['pick', 'drill'], sand: ['shovel'], tree: ['axe'] };
export const NODE_DROP = { coal: ['coal', 2, 2], copper: ['copper_ore', 2, 3], stone: ['stone', 2, 2], marble: ['marble', 2, 4], sand: ['sand', 3, 2], tree: ['wood', 2, 4] }; // Item, Menge, XP
export const NODES = [
  ['coal', -21, 15, 1.7], ['coal', -24, 17.5, 1.5], ['coal', -20.5, 19, 1.4], ['coal', -25, 13.5, 1.8],
  ['copper', -24, 4, 1.8], ['copper', -21, 1.5, 1.5], ['copper', -25.5, 0, 1.7], ['copper', -21.5, 6.5, 1.4],
  ['marble', 25, 3, 2.0], ['marble', 22, 0.5, 1.6], ['marble', 26.5, -2, 2.1], ['marble', 22.5, 5, 1.6],
  ['stone', 25, 12, 1.6], ['stone', 28, 10, 1.8], ['stone', 27.5, 14, 1.5],
  ['sand', 21, 20, 2.2], ['sand', 25, 22, 2.4],
  ['tree', -16, 29, 0.45], ['tree', -20, 32, 0.5], ['tree', -24, 28, 0.45], ['tree', -18, 36, 0.5], ['tree', -26, 34, 0.5], ['tree', -22, 40, 0.45], ['tree', -28, 40, 0.5], ['tree', -30, 30, 0.45],
].map(([type, x, z, r], i) => ({ id: 'n' + i, type, x, z, r }));
export const NODE_HP = 100, NODE_RESPAWN = 45, HP_PER_DROP = 20;

// Maschinen. size: Grundfläche [x,z]. rate: Grundtempo.
export const MACHINES = {
  furnace:     { kind: 'furnace', name: 'Schmelzofen', level: 1, price: 600, size: [2.6, 2.6], coalCap: 25, oreCap: 24, meltCap: 12, rate: 1, blower: 0, desc: 'Kohlebefeuert, Luft über den Blasebalg von Hand.' },
  furnace_ind: { kind: 'furnace', name: 'Gebläseofen', level: 12, price: 5200, size: [2.6, 2.6], coalCap: 60, oreCap: 80, meltCap: 40, rate: 2, blower: 1, desc: 'Elektrisches Gebläse hält die Luftzufuhr von allein.' },
  caster:      { kind: 'caster', name: 'Gießtisch', level: 1, price: 220, size: [3.2, 1.2], slots: 3, desc: 'Drei Plätze für Gussformen.' },
  caster_big:  { kind: 'caster', name: 'Gießbank', level: 7, price: 900, size: [5, 1.2], slots: 5, desc: 'Fünf Plätze für Gussformen.' },
  cooler:      { kind: 'cooler', name: 'Kühlbecken', level: 1, price: 260, size: [2.6, 1.4], slots: 2, rate: 1, desc: 'Wasserbad mit Absenkrost für zwei Formen.' },
  press:       { kind: 'press', name: 'Hydraulische Presse', level: 1, price: 800, size: [1.8, 1.6], rate: 1, tons: 80, auto: 0, desc: '80 Tonnen, Handhebel.' },
  press_ind:   { kind: 'press', name: 'Industrielle Presse', level: 15, price: 7800, size: [1.8, 1.6], rate: 2.6, tons: 400, auto: 1, desc: '400 Tonnen, fährt den Hub selbstständig.' },
  roller:      { kind: 'roller', name: 'Walzmaschine', level: 8, price: 2400, size: [3, 1.4], rate: 1, queue: 6, desc: 'Walzt drei statt zwei Platten aus einem Barren.' },
  saw:         { kind: 'saw', name: 'Schneidemaschine', level: 5, price: 1100, size: [2.8, 1.6], rate: 1, desc: 'Sägt Marmor zu Säulen und Bodenplatten.' },
  bench:       { kind: 'bench', name: 'Werkbank', level: 1, price: 150, size: [2.4, 1], rate: 1, desc: 'Handarbeit: Klammern, Bretter, Mörtel.' },
  shelf:       { kind: 'shelf', name: 'Lagerregal', level: 2, price: 180, size: [2.4, 0.8], store: 600, desc: 'Erweitert das Lager um 600 kg.' },
};
export const MOULD_PRICE = 90;
export const MAX_MACHINE_UP = 3, MAX_TOOL_UP = 3;

export const RECIPES = {
  clamp:   { at: 'bench', name: 'Kupferklammern', in: { copper_plate: 1 }, out: ['copper_clamp', 4], tool: 'hammer', time: 5, level: 1, xp: 12 },
  mortar:  { at: 'bench', name: 'Mörtel mischen', in: { sand: 2, stone: 1 }, out: ['mortar', 2], tool: 'shovel', time: 4, level: 1, xp: 5 },
  plank:   { at: 'bench', name: 'Bretter sägen', in: { wood: 1 }, out: ['plank', 2], tool: 'saw', time: 4, level: 2, xp: 6 },
  crate:   { at: 'bench', name: 'Transportkiste', in: { plank: 4, nails: 8 }, out: ['crate', 1], tool: 'hammer', time: 6, level: 2, xp: 16 },
  formwork:{ at: 'bench', name: 'Schalung', in: { plank: 3, nails: 6 }, out: ['formwork', 1], tool: 'hammer', time: 5, level: 2, xp: 12 },
  block:   { at: 'bench', name: 'Marmorblock behauen', in: { marble: 4 }, out: ['marble_block', 1], tool: 'hammer', time: 7, level: 3, xp: 14 },
  lantern: { at: 'bench', name: 'Kupferlaterne', in: { copper_plate: 1, glass: 1, screws: 4 }, out: ['lantern', 1], tool: 'hammer', time: 8, level: 4, xp: 30 },
  roof:    { at: 'bench', name: 'Kupferdachblech', in: { copper_plate: 2, nails: 6 }, out: ['roof_sheet', 1], tool: 'hammer', time: 8, level: 9, xp: 34 },
  bell:    { at: 'bench', name: 'Glocke treiben', in: { copper_plate: 10, formwork: 1 }, out: ['bell', 1], tool: 'hammer', time: 25, level: 11, xp: 220 },
  block2:  { at: 'saw', name: 'Marmorblock schneiden', in: { marble: 4 }, out: ['marble_block', 1], time: 5, level: 5, xp: 10 },
  column:  { at: 'saw', name: 'Säulenpaar drehen', in: { marble_block: 1 }, out: ['column', 1], time: 8, level: 5, xp: 16 },
  slab:    { at: 'saw', name: 'Bodenplatte schneiden', in: { marble_block: 2 }, out: ['floor_slab', 1], time: 9, level: 5, xp: 22 },
};

// Halle: jede Stufe verlängert sie um 6 m und kostet Geld und Material.
export const HALL = { x: 10, zFront: 7, zBack: -7, step: 6 };
// Fitnessstudio hinter der Halle. Es rückt mit, wenn die Halle wächst.
export const DOOR = { x: 0.45, w: 1.5 };
export const GYM = { w: 11, d: 7, x: { run: -2.6, lift: 2.2 }, max: 10, carry: 4, speed: 0.02, name: { run: 'Laufband', lift: 'Langhantel' } };
export const gymZ = hall => HALL.zBack - HALL.step * hall - 7.5;
export const gymLevel = pts => Math.min(GYM.max, Math.floor(Math.sqrt((pts || 0) / 12)));   // Punkte → Fitnessstufe
export const gymPts = lvl => lvl * lvl * 12;
// Wo steht der Zeiger? Pendelt zwischen 0 und 1.
export const gymMark = (g, time) => { const p = ((time - g.t0) * g.speed % 2 + 2) % 2; return p < 1 ? p : 2 - p; };
export const gymLoad = g => g.kind === 'lift' ? 20 + Math.floor(g.diff / 2) * 5 : Math.round((6 + g.diff * 0.45) * 10) / 10;   // kg oder km/h
export const HALL_UP = [
  { name: 'Hallenanbau I', level: 4, price: 900, mats: { steel_beam: 4, screws: 40, glass: 4 }, store: 400 },
  { name: 'Hallenanbau II', level: 9, price: 2800, mats: { steel_beam: 8, screws: 80, glass: 8, concrete: 10 }, store: 800 },
  { name: 'Hallenanbau III', level: 16, price: 8000, mats: { steel_beam: 16, screws: 160, glass: 16, concrete: 24 }, store: 1600 },
];
export const BASE_STORE = 500;

// Schiefer Turm von Pisa im Maßstab 1:2 (Original: 55,86 m hoch, rund 15,5 m Durchmesser, 3,97° Neigung).
export const TOWER = { x: 0, z: 42, r: 3.9, tilt: 3.97 };
const F = { need: { concrete: 2, stone: 4, formwork: 1 }, xp: 35, name: 'Fundamentsegment', n: 8 };
const storey = {
  wall:   { need: { marble_block: 2, mortar: 2, copper_clamp: 2 }, xp: 40, name: 'Mauerviertel', n: 4 },
  column: { need: { column: 1, copper_clamp: 1 }, xp: 26, name: 'Säulenpaar', n: 12 },
  floor:  { need: { floor_slab: 1, mortar: 1, copper_clamp: 2 }, xp: 45, name: 'Bogen- und Bodenviertel', n: 4 },
};
export const STAGES = [
  { name: 'Fundament', level: 3, y: -0.7, h: 1.0, kinds: { base: F } },
  ...Array.from({ length: 7 }, (_, i) => ({
    name: i ? `${i}. Galerie` : 'Erdgeschoss', level: 5 + i,
    y: i ? 5.6 + (i - 1) * 2.95 : 0.3, h: i ? 2.95 : 5.3, kinds: storey })),
  { name: 'Glockenstube', level: 12, y: 23.3, h: 4.3, kinds: {
    pillar: { need: { column: 2, copper_clamp: 2 }, xp: 60, name: 'Glockenpfeiler', n: 6 },
    bell:   { need: { bell: 1, steel_beam: 1 }, xp: 400, name: 'Glocke', n: 1 },
    roof:   { need: { roof_sheet: 2, copper_clamp: 2 }, xp: 70, name: 'Dachviertel', n: 4 } } },
];
// Handgriffe je Bauteil: Text, Werkzeugart, Sekunden bei Tempo 1. Ohne passendes Werkzeug geht es langsamer.
export const STEPS = {
  base:   [['Schalung aufstellen', 'hammer', 2.5], ['Beton einschaufeln', 'shovel', 4], ['Bruchsteine setzen', 'build', 4]],
  wall:   [['Mörtel auftragen', 'build', 2], ['Marmorsteine setzen', 'build', 7], ['Kupferklammern einschlagen', 'hammer', 2]],
  column: [['Säulen aufrichten', 'build', 4], ['Kupferklammer einschlagen', 'hammer', 1.5]],
  floor:  [['Bogensteine setzen', 'build', 4], ['Mörtel auftragen', 'build', 1.5], ['Bodenplatten einlegen', 'build', 4], ['Kupferklammern einschlagen', 'hammer', 2]],
  pillar: [['Pfeiler aufmauern', 'build', 5], ['Kupferklammern einschlagen', 'hammer', 2]],
  bell:   [['Stahlträger einbauen', 'hammer', 4], ['Glocke aufhängen', 'build', 6]],
  roof:   [['Dachring mauern', 'build', 4], ['Kupferbleche auflegen', 'build', 3], ['Bleche festklopfen', 'hammer', 2.5]],
};
export const SITE_CAP = 1000, BASKET = 120, WINCH = { x: -3.4, z: -7.6 };   // Seilwinde, relativ zur Turmmitte
export const platY = stage => stage < 2 ? 0 : STAGES[Math.min(stage, 8)].y - 0.3;   // Höhe der Gerüstbühne
export const PIECES = STAGES.flatMap((s, si) => Object.entries(s.kinds).flatMap(([kind, k]) =>
  Array.from({ length: k.n }, (_, i) => ({ id: `${si}:${kind}:${i}`, stage: si, kind, i }))));

export const MAX_LEVEL = 100;
export const xpNeed = l => Math.round(80 * Math.pow(l, 1.35));   // XP von Level l nach l+1

export const ORDER_TPL = [
  { kind: 'Kunde', who: 'Schreinerei Holm', item: 'crate', q: [2, 5], level: 2 },
  { kind: 'Kunde', who: 'Gasthof Zum Anker', item: 'lantern', q: [1, 4], level: 4 },
  { kind: 'Kunde', who: 'Elektro Brandt', item: 'copper_bar', q: [2, 6], level: 1 },
  { kind: 'Kunde', who: 'Heizwerk Süd', item: 'coal', q: [20, 50], level: 1 },
  { kind: 'Produktion', who: 'Blechwerk Lorenz', item: 'copper_plate', q: [4, 12], level: 1 },
  { kind: 'Produktion', who: 'Dachdeckerei Falk', item: 'roof_sheet', q: [2, 6], level: 9 },
  { kind: 'Produktion', who: 'Metallbau Winter', item: 'copper_clamp', q: [8, 30], level: 1 },
  { kind: 'Bau', who: 'Bauhof der Stadt', item: 'mortar', q: [8, 20], level: 2 },
  { kind: 'Bau', who: 'Steinmetz Riva', item: 'marble_block', q: [2, 6], level: 3 },
  { kind: 'Bau', who: 'Kloster San Zeno', item: 'column', q: [2, 6], level: 6 },
];

export function unlocksAt(level) {
  const o = [];
  for (const t of Object.values(TOOLS)) if (t.level === level) o.push(['Werkzeug', t.name]);
  for (const m of Object.values(MACHINES)) if (m.level === level) o.push(['Maschine', m.name]);
  for (const r of Object.values(RECIPES)) if (r.level === level) o.push(['Rezept', r.name]);
  for (const i of Object.values(ITEMS)) if (i.buy === level) o.push(['Baumarkt', i.name]);
  for (const h of HALL_UP) if (h.level === level) o.push(['Halle', h.name]);
  for (const s of STAGES) if (s.level === level) o.push(['Bauprojekt', 'Turm: ' + s.name]);
  return o;
}
