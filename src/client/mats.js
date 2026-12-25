// Prozedurale PBR-Materialien: Farbe, Normalen und Rauheit entstehen aus einem Höhenfeld.
import * as THREE from 'three';
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const P = Array.from({ length: 4096 }, rnd);
const h2 = (x, y, w) => P[(((y % w + w) % w) * 57 + ((x % w + w) % w) * 131 + w * 17) & 4095];
function noise(x, y, w) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); const a = h2(i, j, w), b = h2(i + 1, j, w), c = h2(i, j + 1, w), d = h2(i + 1, j + 1, w); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function fbm(x, y, w, o = 4) { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x * w, y * w, w); w *= 2; a *= 0.5; } return s / (1 - Math.pow(0.5, o)); }
const mix = (a, b, t) => a + (b - a) * t, cl = v => v < 0 ? 0 : v > 1 ? 1 : v, mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
function make(n, fn, bump = 2) {
  const H = new Float32Array(n * n), C = document.createElement('canvas'), N = document.createElement('canvas'), R = document.createElement('canvas');
  for (const c of [C, N, R]) c.width = c.height = n; const cx = C.getContext('2d'), nx = N.getContext('2d'), rx = R.getContext('2d'), ci = cx.createImageData(n, n), ni = nx.createImageData(n, n), ri = rx.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const [c, h, r, m = 0] = fn(x / n, y / n), i = y * n + x; H[i] = h; ci.data.set([c[0], c[1], c[2], 255], i * 4); ri.data.set([255, r * 255, m * 255, 255], i * 4); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = (H[y * n + (x + n - 1) % n] - H[y * n + (x + 1) % n]) * bump * n / 64, dy = (H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]) * bump * n / 64, l = 1 / Math.hypot(dx, dy, 1); ni.data.set([(dx * l + 1) * 127.5, (dy * l + 1) * 127.5, (l + 1) * 127.5, 255], i * 4); }
  cx.putImageData(ci, 0, 0); nx.putImageData(ni, 0, 0); rx.putImageData(ri, 0, 0);
  const T = (c, s) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: T(C, 1), normalMap: T(N), roughnessMap: T(R), metalnessMap: null, _r: T };
}
const std = (t, o = {}) => new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, metalnessMap: o.metalness ? t.roughnessMap : null, ...o });
export const M = {};
export function initMats() {
  const steel = (base, rust, amt) => make(256, (u, v) => { const n = fbm(u, v, 6, 5), f = fbm(u + 0.3, v, 32, 3), r = cl((n - amt) * 6), c = mixc(hex(base), hex(rust), r * 0.85), k = 0.8 + f * 0.4; return [[c[0] * k, c[1] * k, c[2] * k], n * 0.12 + r * f * 0.25, 0.42 + r * 0.4 + f * 0.15, 1 - r * 0.75]; }, 1.4);
  M.steel = std(steel(0x5c6064, 0x5a3520, 0.6), { metalness: 1, roughness: 1 });
  M.dark = std(steel(0x2b2d30, 0x40281b, 0.62), { metalness: 1, roughness: 1 });
  M.worn = std(steel(0x9a9c9c, 0x6d625a, 0.66), { metalness: 1, roughness: 0.75 });
  const paint = (h) => std(steel(h, 0x33291f, 0.63), { metalness: 0.25, roughness: 1 });
  M.green = paint(0x3d5a4c); M.yellow = paint(0xc99a28); M.red = paint(0xa5311f); M.blue = paint(0x35546b);
  const br = (a, b, mo) => make(512, (u, v) => { const R = 8, row = Math.floor(v * R), x = u * 4 + (row % 2) * 0.5, cx = Math.floor(x), fx = x - cx, fy = v * R - row, e = Math.min(fx * 2, (1 - fx) * 2, fy, 1 - fy), n = fbm(u, v, 16, 4), w = cl((e - 0.05 - n * 0.05) * 14), id = h2(cx % 4, row, 97); const c = mixc(hex(mo), mixc(hex(a), hex(b), id), w), k = 0.72 + n * 0.55; return [[c[0] * k, c[1] * k, c[2] * k], w * 0.5 + n * 0.25, 0.85 + n * 0.12]; }, 1.6);
  M.brick = std(br(0x8b4f37, 0x6b3a2a, 0x8d857a)); M.fire = std(br(0x9c8463, 0x7a6146, 0x4c4038));
  M.concrete = std(make(512, (u, v) => { const n = fbm(u, v, 4, 6), f = fbm(u, v, 64, 2), s = cl((fbm(u + 0.5, v, 5, 3) - 0.56) * 5), e = Math.min(u, 1 - u, v, 1 - v) < 0.004 ? 0 : 1, k = 0.72 + n * 0.45 - s * 0.22; return [mixc([50, 47, 43], [138 * k, 134 * k, 127 * k], e), f * 0.08 + n * 0.12 + e * 0.2, 0.92 - s * 0.35]; }, 1));
  M.ground = std(make(512, (u, v) => { const n = fbm(u, v, 5, 6), f = fbm(u, v, 48, 3), g = fbm(u + 0.4, v + 0.2, 90, 2), c = mixc([104, 88, 66], [128, 112, 86], n), k = 0.7 + f * 0.6; return [[c[0] * k, c[1] * k, c[2] * k], f * 0.4 + g * 0.3, 0.95]; }, 1.2));
  M.grass = std(make(512, (u, v) => { const n = fbm(u, v, 6, 5), f = fbm(u, v * 0.5, 100, 2), c = mixc([64, 76, 36], [104, 104, 54], n), k = 0.55 + f * 0.85; return [[c[0] * k, c[1] * k, c[2] * k], f * 0.7, 0.95]; }, 1.3));
  const rock = (a, b, vein, va) => make(256, (u, v) => { const n = fbm(u, v, 5, 6), f = fbm(u, v, 24, 4), w = cl((fbm(u + 0.2, v + 0.7, 7, 4) - va) * 12), c = mixc(mixc(hex(a), hex(b), n), hex(vein), w), k = 0.65 + f * 0.7; return [[c[0] * k, c[1] * k, c[2] * k], n * 0.6 + f * 0.6, 0.9 - w * 0.35]; }, 2.4);
  M.coal = std(rock(0x17181a, 0x2c2d30, 0x44474d, 0.62), { roughness: 0.75 }); M.copper_ore = std(rock(0x6b5d4e, 0x82705c, 0x2f9c7c, 0.52)); M.stone = std(rock(0x74726c, 0x918d84, 0x5f5d58, 0.6)); M.sand = std(rock(0xc2a570, 0xd2b884, 0xb89a63, 0.6));
  const mar = make(512, (u, v) => { const n = fbm(u, v, 4, 6), w = Math.pow(1 - Math.abs(fbm(u + 0.3, v + 0.1, 3, 5) * 2 - 1), 9), k = 0.92 + n * 0.12; return [mixc([232 * k, 226 * k, 212 * k], [168, 164, 156], w * 0.7), n * 0.1, 0.42 + n * 0.25]; }, 0.7);
  M.marble = std(mar); M.marble_block = M.marble;
  const wood = (a, b) => make(256, (u, v) => { const n = fbm(u * 0.25, v, 24, 4), g = fbm(u * 0.12, v, 60, 2), c = mixc(hex(a), hex(b), n * 0.7 + g * 0.4), e = (v * 4) % 1 < 0.03 ? 0.45 : 1; return [[c[0] * e, c[1] * e, c[2] * e], g * 0.3 + e * 0.4, 0.8]; }, 1);
  M.wood = std(wood(0x7a5836, 0xa98255)); M.bark = std(make(256, (u, v) => { const n = fbm(u, v * 0.25, 20, 4), k = 0.5 + n; return [[88 * k, 68 * k, 50 * k], n, 0.95]; }, 3));
  const cop = make(256, (u, v) => { const n = fbm(u, v, 7, 5), f = fbm(u, v * 0.2, 60, 3), s = cl((n - 0.58) * 5), c = mixc([222, 134, 92], [120, 66, 46], s * 0.6 + f * 0.18); return [c, n * 0.12 + f * 0.05, 0.26 + s * 0.28 + f * 0.12, 1]; }, 0.7); M.copperTex = cop;
  M.copper = std(cop, { metalness: 1, roughness: 1 });
  M.corr = std(make(256, (u, v) => { const w = Math.sin(u * Math.PI * 2 * 8) * 0.5 + 0.5, n = fbm(u, v, 5, 5), r = cl((n - 0.6) * 6), k = 0.75 + n * 0.4; return [mixc([126 * k, 134 * k, 134 * k], [112, 68, 44], r), w * 0.55, 0.55 + r * 0.35, 1 - r * 0.7]; }, 1), { metalness: 0.7, roughness: 1, side: THREE.DoubleSide });
  const lc = document.createElement('canvas'); lc.width = lc.height = 256; const lx = lc.getContext('2d'); for (let i = 0; i < 210; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 104, l = 26 + rnd() * 26; lx.save(); lx.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); lx.rotate(a + rnd() * 2 - 1); lx.scale(l / 40, l / 40); lx.fillStyle = `hsl(${74 + rnd() * 26},${32 + rnd() * 20}%,${20 + rnd() * 24}%)`; lx.beginPath(); lx.ellipse(0, 0, 12, 5.5, 0, 0, 7); lx.fill(); lx.strokeStyle = 'rgba(20,28,8,.35)'; lx.beginPath(); lx.moveTo(-12, 0); lx.lineTo(12, 0); lx.stroke(); lx.restore(); } const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
  M.leaf = new THREE.MeshStandardMaterial({ map: lt, alphaTest: 0.45, roughness: 0.85, side: THREE.DoubleSide });
  M.rubber = new THREE.MeshStandardMaterial({ color: 0x17171a, roughness: 0.85 }); M.leather = new THREE.MeshStandardMaterial({ color: 0x5e3a22, roughness: 0.8 }); M.glove = new THREE.MeshStandardMaterial({ color: 0x8a6a3f, roughness: 0.9 });
  M.glass = new THREE.MeshStandardMaterial({ color: 0xbfd4d8, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.32 }); M.dial = new THREE.MeshStandardMaterial({ color: 0xeee8da, roughness: 0.6 });
  M.lamp = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffdca8, emissiveIntensity: 5 });
  M.water = new THREE.MeshStandardMaterial({ color: 0x1d3f47, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.82 });
  M.concreteP = M.concrete;
}
// Glühfarbe eines schwarzen Körpers, vereinfacht für 500–1400 °C
const G = [[480, 0, 0, 0], [650, 0.16, 0.008, 0], [800, 0.62, 0.05, 0.004], [950, 1.15, 0.14, 0.01], [1085, 2.1, 0.42, 0.035], [1200, 3.1, 0.92, 0.12], [1400, 4.6, 2.0, 0.42]];
export function glow(T, c) { if (T <= 480) return c.setRGB(0, 0, 0); for (let i = 1; i < G.length; i++) if (T < G[i][0]) { const a = G[i - 1], b = G[i], t = (T - a[0]) / (b[0] - a[0]); return c.setRGB(mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)); } return c.setRGB(4.6, 2, 0.42); }
export const hotCopper = () => { const m = std(M.copperTex, { metalness: 1, roughness: 1 }); m.emissive = new THREE.Color(0); m.emissiveIntensity = 1; return m; };
// Flüssiges Metall: wandernde Schlackenhaut mit hellen Rissen, Glut nach Temperatur.
export function moltenMat() {
  return new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, c: { value: new THREE.Color(3, 0.8, 0.1) }, solid: { value: 0 }, flow: { value: 0.12 }, sc: { value: 5 } },
    vertexShader: 'varying vec3 p;varying vec3 n;varying vec3 v;void main(){p=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);v=normalize(cameraPosition-p);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `uniform float t,solid,flow,sc;uniform vec3 c;varying vec3 p;varying vec3 n;varying vec3 v;
      float h(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453);}
      float N(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){vec3 q=p*sc;float m=1.-solid;float a=N(q+vec3(t*flow*m,t*flow*2.*m,0.)),b=N(q*2.7-vec3(0.,t*flow*3.*m,t*flow*m)+a*2.);
      float crust=smoothstep(.45-.3*solid,.78-.3*solid,a*.6+b*.45);float fr=pow(1.-max(dot(n,v),0.),3.);
      vec3 col=c*(1.15-crust*.72)+c*b*b*.5+vec3(1.,.55,.2)*fr*.25*m;col=mix(col,col*.6+vec3(.17,.08,.05)*(.4+a),solid*.8);gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
}
