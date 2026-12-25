// Partikel, Metallstrahl, Spritzer.
import * as THREE from 'three'; import { moltenMat, glow } from './mats.js';
const VS = 'attribute float s;attribute vec4 c;varying vec4 k;uniform float px;void main(){k=c;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(s*px/-m.z,400.);}';
class Pool {
  constructor(scene, n, add) {
    this.n = n; this.i = 0; this.a = Array.from({ length: n }, () => ({ l: 0 })); const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.s = new Float32Array(n); this.c = new Float32Array(n * 4);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('s', new THREE.BufferAttribute(this.s, 1)); g.setAttribute('c', new THREE.BufferAttribute(this.c, 4));
    this.m = new THREE.ShaderMaterial({ uniforms: { px: { value: 900 } }, vertexShader: VS, fragmentShader: add ? 'varying vec4 k;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(k.rgb*k.a*(1.-d),1.);}' : 'varying vec4 k;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(k.rgb,k.a*smoothstep(1.,.1,d));}', transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
    const o = new THREE.Points(g, this.m); o.frustumCulled = false; scene.add(o);
  }
  add(o) { this.a[this.i++ % this.n] = { vx: 0, vy: 0, vz: 0, g: 0, drag: 0, grow: 0, L: o.l, ...o }; }
  tick(dt) { for (let i = 0; i < this.n; i++) { const q = this.a[i]; if (q.l <= 0) { this.s[i] = 0; continue; } q.l -= dt; q.vy -= q.g * dt; const d = Math.exp(-q.drag * dt); q.vx *= d; q.vy *= d; q.vz *= d; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.g && q.y < 0.02) { q.y = 0.02; q.vy *= -0.35; q.vx *= 0.6; q.vz *= 0.6; } q.s += q.grow * dt; const f = Math.max(0, q.l / q.L); this.p[i * 3] = q.x; this.p[i * 3 + 1] = q.y; this.p[i * 3 + 2] = q.z; this.s[i] = q.s; this.c[i * 4] = q.r; this.c[i * 4 + 1] = q.gr * (q.g ? 0.4 + 0.6 * f : 1); this.c[i * 4 + 2] = q.b * (q.g ? f : 1); this.c[i * 4 + 3] = q.a * (q.g ? f : Math.min(1, (1 - f) * 6) * f); } for (const k in this.g.attributes) this.g.attributes[k].needsUpdate = true; }
}
const R = (a) => (Math.random() - 0.5) * 2 * a;
export class FX {
  constructor(scene) { this.scene = scene; this.hot = new Pool(scene, 700, true); this.soft = new Pool(scene, 420, false); this.streams = {}; this.pud = []; this.pg = new THREE.CircleGeometry(1, 14); }
  sparks(p, n, v = 2, up = 2) { for (let i = 0; i < n; i++) this.hot.add({ x: p.x, y: p.y, z: p.z, vx: R(v), vy: Math.random() * up + 0.4, vz: R(v), g: 9, l: 0.35 + Math.random() * 0.8, s: 0.022 + Math.random() * 0.025, r: 6, gr: 2.6, b: 0.6, a: 1 }); }
  dust(p, n, c = [0.5, 0.46, 0.4], v = 0.8) { for (let i = 0; i < n; i++) this.soft.add({ x: p.x + R(0.1), y: p.y, z: p.z + R(0.1), vx: R(v), vy: Math.random() * v, vz: R(v), drag: 2, l: 0.7 + Math.random() * 0.8, s: 0.15, grow: 0.5, r: c[0], gr: c[1], b: c[2], a: 0.35 }); }
  steam(p, a = 0.4, w = 0.2) { this.soft.add({ x: p.x + R(w), y: p.y, z: p.z + R(w), vx: R(0.15), vy: 0.7 + Math.random() * 0.6, vz: R(0.15), drag: 0.4, l: 1.4 + Math.random(), s: 0.25, grow: 0.7, r: 0.86, gr: 0.88, b: 0.9, a }); }
  smoke(p, a = 0.3) { this.soft.add({ x: p.x + R(0.1), y: p.y, z: p.z + R(0.1), vx: 0.5 + R(0.2), vy: 1.1 + Math.random() * 0.5, vz: R(0.2), drag: 0.15, l: 4 + Math.random() * 2, s: 0.5, grow: 0.8, r: 0.2, gr: 0.19, b: 0.18, a }); }
  ember(p) { this.hot.add({ x: p.x + R(0.25), y: p.y, z: p.z + R(0.2), vx: R(0.2), vy: 0.6 + Math.random(), vz: 0.15 + R(0.2), l: 0.8 + Math.random(), s: 0.02, r: 5, gr: 1.5, b: 0.2, a: 1 }); }
  // Strahl als Schlauch entlang einer Wurfparabel; Querschnitt folgt dem Durchfluss und dünnt beim Fallen aus.
  stream(id, a, b, flow, T, t) {
    let o = this.streams[id]; const S = 18, K = 8;
    if (!o) { const g = new THREE.CylinderGeometry(1, 1, 1, K, S, true); o = this.streams[id] = new THREE.Mesh(g, moltenMat()); o.frustumCulled = false; o.material.uniforms.sc.value = 14; o.material.uniforms.flow.value = 6; o.k = 0; this.scene.add(o); }
    o.want = flow; o.k += (Math.min(1, flow) - o.k) * 0.25; o.visible = true; const fall = Math.max(0.03, a.y - b.y), T0 = Math.sqrt(2 * fall / 9.8), p = o.geometry.attributes.position, r0 = 0.012 + 0.03 * Math.sqrt(o.k);
    for (let j = 0; j <= S; j++) { const u = j / S, x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, y = a.y - 4.9 * (u * T0) ** 2, r = r0 * (1 - 0.45 * u) * (1 + 0.16 * Math.sin(u * 22 - t * 30) * u); for (let i = 0; i <= K; i++) { const q = i / K * Math.PI * 2; p.setXYZ(j * (K + 1) + i, x + Math.cos(q) * r, y, z + Math.sin(q) * r); } }
    p.needsUpdate = true; o.geometry.computeVertexNormals(); o.material.uniforms.t.value = t; glow(T, o.material.uniforms.c.value).multiplyScalar(1.25); if (Math.random() < 0.5) this.sparks(b, 1, 0.9, 1.6); o.seen = t;
  }
  puddle(p, T) { if (this.pud.length > 46) { const o = this.pud.shift(); this.scene.remove(o); o.material.dispose(); } const m = new THREE.Mesh(this.pg, new THREE.MeshStandardMaterial({ color: 0x5b3020, metalness: 0.8, roughness: 0.5, emissive: 0, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.position.set(p.x + R(0.08), p.y + 0.006 + Math.random() * 0.004, p.z + R(0.08)); const s = 0.03 + Math.random() * 0.06; m.scale.set(s, s * (0.7 + Math.random() * 0.5), 1); m.T = T; this.scene.add(m); this.pud.push(m); }
  tick(dt, t, h) { this.hot.m.uniforms.px.value = this.soft.m.uniforms.px.value = h * 0.8; this.hot.tick(dt); this.soft.tick(dt); for (const k in this.streams) { const o = this.streams[k]; if (o.visible && t - o.seen > 0.05) { o.visible = false; o.k = 0; } } for (const m of this.pud) { m.T += (20 - m.T) * dt * 0.12; glow(m.T, m.material.emissive); } }
}
