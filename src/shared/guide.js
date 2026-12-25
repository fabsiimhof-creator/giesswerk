// Handbuch und Ratgeber: Woher kommt was, und was ist als Nächstes zu tun?
import { ITEMS, RECIPES, STAGES, PIECES, MACHINES, TOOLS, TOOL_KINDS } from './data.js'; import { GOALS } from './core.js';
// short: ein Satz für Hinweise, steps: Anleitung im Handbuch, at: Ziel für den Wegweiser
const NODE = (type, wo, tool) => ({ short: `${wo} mit ${tool} abbauen.`, steps: [`${wo} suchen.`, `${tool} in die Hand nehmen und die Aktion gedrückt halten.`, 'Die Brocken am Boden mit E aufheben.'], at: type });
export const HOW = {
  coal: NODE('coal', 'Schwarzes Gestein links vor der Halle', 'der Spitzhacke'), copper_ore: NODE('copper', 'Grünliches Gestein links neben der Halle', 'der Spitzhacke'), stone: NODE('stone', 'Graue Felsen rechts vor der Halle', 'der Spitzhacke'), marble: NODE('marble', 'Weiße Felsen rechts neben der Halle', 'der Spitzhacke'), sand: NODE('sand', 'Sandgrube rechts vor der Halle', 'der Schaufel'), wood: NODE('tree', 'Bäume links hinten auf dem Gelände', 'der Axt'),
  copper_bar: { short: 'Kupfererz im Schmelzofen schmelzen, in eine Form gießen, im Kühlbecken abkühlen.', steps: ['10 kg Kupfererz und 15 kg Kohle abbauen. Das reicht für zwei Barren.', 'Beides in den Schmelzofen legen und den Ofen anzünden: E an der Ofentür.', 'Am Blasebalg links am Ofen E gedrückt halten, bis alles flüssig und über 1130 °C heiß ist.', 'Am roten Hebel rechts am Ofen E gedrückt halten. Das Kupfer läuft in die Gießpfanne.', 'Pfanne mit E nehmen, am Gießtisch auf eine Form zielen und die Aktion gedrückt halten.', 'Pfanne zurück an den Ofen stellen. Nach etwa 25 Sekunden ist das Kupfer fest.', 'Form mit E nehmen und ins Kühlbecken setzen. Unter 60 °C kommt der Barren mit E heraus.'], at: 'furnace' },
  copper_plate: { short: 'Kupferbarren in der Hydraulischen Presse zu zwei Platten pressen.', steps: ['Einen Kupferbarren dabeihaben.', 'An der Hydraulischen Presse E drücken: Barren einlegen.', 'E gedrückt halten, bis der Stempel den Barren flach gepresst hat.', 'Loslassen, der Stempel fährt hoch. Dann die zwei Platten mit E entnehmen.', 'Ab Level 8 macht die Walzmaschine drei Platten aus einem Barren.'], at: 'press', needs: { copper_bar: 1 } },
};
const WS = { bench: 'Werkbank', saw: 'Schneidemaschine' };
export const recipesFor = k => Object.entries(RECIPES).filter(([, r]) => r.out[0] === k);
for (const k in ITEMS) {
  const R = recipesFor(k), I = ITEMS[k]; let h = HOW[k];
  if (!h && R.length) { const r = R[0][1], z = Object.entries(r.in).map(([i, n]) => `${n} × ${ITEMS[i].name}`).join(' und '); h = { short: `An der ${WS[r.at]} aus ${z} herstellen.`, steps: [`${z} besorgen.${r.tool ? ` Dazu brauchst du ein Werkzeug aus der Gruppe ${TOOL_KINDS[r.tool]}.` : ''}`, `Zur ${WS[r.at]} gehen, E drücken und „${r.name}“ starten${r.level > 1 ? ` (ab Level ${r.level})` : ''}.`, r.at === 'bench' ? 'An der Werkbank E gedrückt halten, bis das Teil fertig ist.' : 'Die Maschine arbeitet von allein.', `Mit E entnehmen. Du bekommst ${r.out[1]} Stück.`], at: r.at, needs: r.in }; }
  if (!h) h = { short: 'Im Baumarkt kaufen.', steps: [], at: null };
  h = { ...h, steps: [...h.steps] }; if (I.buy) { if (h.steps.length) h.short += ` Oder ab Level ${I.buy} im Baumarkt kaufen.`; h.steps.push(`${h.steps.length ? 'Oder kaufen' : 'Kaufen'}: Menü, Baumarkt, ab Level ${I.buy}.`); } HOW[k] = h;
}
export const usedIn = k => [...Object.values(RECIPES).filter(r => r.in[k]).map(r => r.name), ...new Set(STAGES.flatMap(s => Object.values(s.kinds)).filter(q => q.need[k]).map(q => 'Turm: ' + q.name))];

// Kleinster nächster Schritt, um n Stück von k zu bekommen
export function getAdvice(s, v, k, n, depth = 0) {
  const I = ITEMS[k], N = `${Math.ceil(n)} × ${I.name}`, buy = I.buy && s.level >= I.buy, R = recipesFor(k).sort((a, b) => a[1].level - b[1].level).find(([, r]) => s.level >= r.level && (r.at === 'bench' || s.machines.some(m => MACHINES[m.type].kind === r.at)));
  if (k === 'copper_plate') { const m = s.machines.find(m => m.out > 0 || m.item); if (m) return { t: 'Hole die Kupferplatten', d: 'In der Presse liegt noch Kupfer. Fertig pressen und entnehmen.', at: MACHINES[m.type].kind }; if (v.have('copper_bar') >= 1) return { t: 'Presse Kupferplatten', d: `Du brauchst ${N}. ${HOW.copper_plate.steps[1]}`, at: 'press' }; return getAdvice(s, v, 'copper_bar', Math.ceil(n / 2), depth + 1); }
  if (k === 'copper_bar') {
    const f = s.moulds.find(f => f.kg > 4.6); if (f) return { t: 'Hole den Kupferbarren', d: 'In einer Gussform ist schon Kupfer. Erstarren lassen, im Kühlbecken abkühlen und mit E entnehmen.', at: 'mould:' + f.id };
    const F = s.machines.filter(m => MACHINES[m.type].kind === 'furnace'), hot = F.find(m => m.melt >= 4.5); if (s.ladle.kg >= 4.6) return { t: 'Gieße Kupferbarren', d: HOW.copper_bar.steps[4], at: 'caster' }; if (hot) return { t: 'Lass das Kupfer ab', d: HOW.copper_bar.steps[3], at: 'furnace' }; if (F.some(m => m.ore + m.scrap * 2 >= 9 && m.lit)) return { t: 'Schmelze das Kupfer', d: HOW.copper_bar.steps[2], at: 'furnace' };
    if (F.some(m => m.ore + m.scrap * 2 >= 9 && m.coal >= 8)) return { t: 'Zünde den Ofen an', d: 'E an der Ofentür drücken.', at: 'furnace' }; const ore = v.have('copper_ore') + F.reduce((a, m) => a + m.ore, 0), coal = v.have('coal') + F.reduce((a, m) => a + m.coal, 0); if (ore < 10) return { t: 'Baue Kupfererz ab', d: `Für ${N} brauchst du Erz und Kohle. ${HOW.copper_ore.short}`, at: 'copper' }; if (coal < 14) return { t: 'Baue Kohle ab', d: `Der Ofen braucht etwa 15 kg. ${HOW.coal.short}`, at: 'coal' }; return { t: 'Fülle den Schmelzofen', d: HOW.copper_bar.steps[1], at: 'furnace' };
  }
  if (R && depth < 8) { const [, r] = R, runs = Math.ceil(n / r.out[1]), m = s.machines.find(m => m.job && RECIPES[m.job].out[0] === k || m.out && m.out[k]); if (m) return { t: `Stelle fertig: ${I.name}`, d: 'An der Maschine weiterarbeiten oder die fertigen Teile entnehmen.', at: r.at }; if (r.tool && !v.bestTool(r.tool)) { const t = Object.values(TOOLS).filter(t => t.kind === r.tool).sort((a, b) => a.level - b.level)[0]; return { t: `Kaufe: ${t.name}`, d: `Du brauchst sie für ${I.name}. Menü, Werkzeug-Shop, ${t.price} Taler, ab Level ${t.level}.`, tab: 'tools' }; } for (const i in r.in) { const miss = r.in[i] * runs - v.have(i); if (miss > 0) { const a = getAdvice(s, v, i, miss, depth + 1); return { ...a, d: a.d + ` (für ${I.name})` }; } } return { t: `Stelle her: ${N}`, d: `${WS[r.at]}: E drücken, „${r.name}“ starten.`, at: r.at }; }
  if (buy) return { t: `Besorge ${N}`, d: HOW[k].short, at: HOW[k].at && HOW[k].at !== 'saw' ? HOW[k].at : null, tab: 'market' };
  if (I.buy && !HOW[k].at) return { t: `Erreiche Level ${I.buy}`, d: `Dann gibt es ${I.name} im Baumarkt. ${XP}`, tab: 'orders' };
  const rr = recipesFor(k)[0]?.[1]; if (rr && s.level < rr.level) return { t: `Erreiche Level ${rr.level}`, d: `Dann kannst du ${I.name} herstellen. ${XP}`, tab: 'orders' }; if (rr) return { t: `Kaufe: ${WS[rr.at]}`, d: `Sie stellt ${I.name} her. Menü, Maschinen-Shop, danach in der Halle aufstellen.`, tab: 'mach' };
  return { t: `Besorge ${N}`, d: HOW[k].short, at: HOW[k].at };
}
const XP = 'XP bekommst du am schnellsten mit Aufträgen, Kupferbarren und Platten.';
export function advice(s, v) {
  if (s.goal < 13) { const g = GOALS[s.goal]; if (s.goal === 11 && v.have('copper_plate') < 1 && !s.machines.some(m => m.job === 'clamp' || m.out?.copper_clamp)) return { ...getAdvice(s, v, 'copper_plate', 1), n: s.goal }; if (s.goal === 10 && v.have('copper_bar') < 1 && !s.machines.some(m => m.item)) return { ...getAdvice(s, v, 'copper_bar', 1), n: s.goal }; return { t: g[0], d: g[1], at: g[3], tab: s.goal === 12 ? 'orders' : undefined, n: s.goal }; }
  const st = v.stage(), S = STAGES[st]; if (!S) return { t: 'Der Schiefe Turm steht', d: 'Erfülle weiter Aufträge und baue deine Werkstatt aus.', tab: 'orders' };
  if (s.install) return { t: 'Baue das Teil fertig', d: st > 1 ? 'Auf dem Gerüst vor dem angefangenen Bauteil E gedrückt halten.' : 'Vor dem angefangenen Bauteil E gedrückt halten.', at: 'piece' };
  if (s.level < S.level) return { t: `Erreiche Level ${S.level}`, d: `Dann geht es am Turm weiter: ${S.name}. ${XP}`, tab: 'orders' };
  const K = S.kinds[v.nextKind(st)];
  for (const k in K.need) { const n = K.need[k], cart = s.cart.inv[k] || 0; if (v.siteHave(k) >= n) continue; const all = v.have(k) + (s.site[k] || 0) + (s.basket[k] || 0) + cart; if (all < n) { const a = getAdvice(s, v, k, n - all); return { ...a, d: `${a.d} Nächstes Bauteil: ${K.name}.` }; }
    if (cart || s.basket[k]) return st > 1 ? { t: 'Zieh das Material hoch', d: 'Wagen neben die Seilwinde am Turm schieben, dann an der Winde E gedrückt halten.', at: 'winch' } : { t: 'Schiebe den Wagen zum Turm', d: 'Am Wagen F drücken und zum Bauplatz vor der Halle schieben.', at: 'tower' }; return { t: `Lade den Wagen: ${ITEMS[k].name}`, d: 'Wagen ans Lagerregal schieben, dort E drücken und das Material in den Wagen laden.', at: 'cart' }; }
  return { t: `Baue: ${K.name}`, d: st > 1 ? 'Leiter hochklettern, einen orangen Umriss anschauen und E gedrückt halten.' : 'Am Bauplatz einen orangen Umriss anschauen und E gedrückt halten.', at: 'piece' };
}
// Findet im Text genannte Gegenstände, damit Meldungen gleich die Herkunft nennen können
const BYLEN = Object.entries(ITEMS).sort((a, b) => b[1].name.length - a[1].name.length);
export const itemIn = txt => BYLEN.find(([, i]) => txt.includes(i.name))?.[0];
