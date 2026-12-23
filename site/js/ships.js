// Procedural modern warships. Local axes: +Z bow, +Y up, +X port. 1 unit = 1 m.
import * as THREE from 'three';
import { lerp, smooth, clamp, rng, platingTextures, hullTexture, noiseTexture } from './util.js';
import { drawFighter, nozzles, drawHeli, fighterOf, kamov } from './aircraft.js';

import { FLEET, NATIONS, stats } from './fleet.js';
import { buildAuto } from './yard.js';

const HAND = {
  bhumibol: { name: 'HTMS Bhumibol Adulyadej', short: 'Bhumibol', number: '471', L: 124, B: 14.4, free: 6.2, rise: 3.2, draft: 5, knots: 34, nat: 'TH', type: 'FF', tons: 3700, lay: 'g1 v4x2 bs mp x8 c1 h p', hand: 1 },
  shenzhen: { name: 'Type 051B Shenzhen', short: 'Shenzhen', number: '167', L: 153, B: 16.5, free: 6.6, rise: 3.4, draft: 6, knots: 31, nat: 'CN', type: 'DD', tons: 6100, lay: 'g1 v4x4 bo mp x16 c2 h p', hand: 1 },
  burke: { name: 'USS Arleigh Burke', short: 'Arleigh Burke', number: '51', L: 155, B: 20, free: 7, rise: 4.6, draft: 6.3, knots: 31, nat: 'US', type: 'DD', tons: 8900, lay: 'g1 v8x4 w8x8 x8 c2 p', hand: 1 },
  nanchang: { name: 'Type 055 Nanchang', short: 'Nanchang', number: '101', L: 180, B: 20.5, free: 7.4, rise: 4, draft: 6.6, knots: 29, nat: 'CN', type: 'DD', tons: 12500, lay: 'g1 v8x8 w6x8 c2 h p', hand: 1 },
  kirov: { name: 'Admiral Nakhimov', short: 'Nakhimov', number: '080', L: 235, B: 27, free: 9, rise: 5, draft: 8, knots: 26, nat: 'RU', type: 'CG', tons: 28000, lay: 'g1 v8x9 c6 p', hand: 1 },
};
export const CLASSES = {}; for (const [id, c] of [...Object.entries(HAND), ...Object.entries(FLEET)]) CLASSES[id] = stats(c);

const TINT = { hull: 0x7f8a92, grey: 0x87929a, light: 0x9aa4aa, dark: 0x4a5258, black: 0x17191b, deck: 0x4b5257, white: 0xd8dcdc, red: 0x8c2a22, sat: 0xc9cfd0, tan: 0x9b8f72, wood: 0x6e5038 };
// zero-area triangles have no normal, which would shade as NaN
function fixNormals(g) { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (!(n.getX(i) ** 2 + n.getY(i) ** 2 + n.getZ(i) ** 2 > .01)) n.setXYZ(i, 0, 1, 0); }
let MAT;
// Large-scale weathering drawn in the shader: non-skid decks with wet patches, rain and rust streaks, salt line, dented plating.
function weather(m, hull) {
  m.onBeforeCompile = s => {
    s.uniforms.nt = { value: noiseTexture() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 oP,oN;').replace('#include <begin_vertex>', '#include <begin_vertex>\noP=position;oN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 oP,oN; uniform sampler2D nt; float wR,wH;
vec3 pnorm(vec3 n,float h){vec3 p=-vViewPosition,sx=dFdx(p),sy=dFdy(p),r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(max(abs(d),1e-9)*n-g);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float far=length(vViewPosition), k=1.-smoothstep(220.,800.,far), k2=1.-smoothstep(60.,240.,far); vec3 n=normalize(oN); float up=smoothstep(.8,.97,n.y); bool ax=abs(n.x)>abs(n.z); float u=ax?oP.z:oP.x;
  vec4 big=texture2D(nt,(up>.5?oP.xz:vec2(u,oP.y*1.6))*.021), mid=texture2D(nt,(up>.5?oP.xz:vec2(u,oP.y))*.11+.37), fine=texture2D(nt,(up>.5?oP.xz:vec2(u,oP.y))*1.3);
  float st=texture2D(nt,vec2(u*.23,oP.y*.012)).g, st2=texture2D(nt,vec2(u*.61+.5,oP.y*.02)).r; vec3 c=diffuseColor.rgb;
  c*=.84+.32*big.r; c*=mix(1.,.9+.2*mid.g,k);
  float side=1.-up; c*=1.-side*k*smoothstep(.55,.78,st)*.24; c=mix(c,c*vec3(1.12,1.12,1.1)+.02,side*k*smoothstep(.56,.8,st2)*.35);
  c=mix(c,vec3(.17,.085,.04),side*k*smoothstep(.63,.84,st*.6+mid.b*.45)*.25*smoothstep(.03,.16,dot(c,vec3(.33))));
  float wet=up*smoothstep(.46,.78,big.g*.6+mid.r*.4); c*=1.-wet*.34; c*=mix(1.,.72+.56*fine.a,up*k2); c=mix(c,c*1.22,up*k*smoothstep(.6,.78,mid.b*.5+big.b*.5)*.5);
  ${hull ? `float salt=smoothstep(3.4,1.6,oP.y)*smoothstep(1.2,2.,oP.y)*smoothstep(.42,.72,mid.r+st*.25); c=mix(c,vec3(.56,.6,.62),salt*.34*k); float wl=smoothstep(2.6+mid.r*1.4,.6,oP.y); c*=1.-wl*.32;` : 'float wl=0.;'}
  diffuseColor.rgb=c; wR=mix(.05*(mid.g-.5)+.05*(big.r-.5),.26-wet*.4,up)-wl*.34; wH=(fine.r-.5)*.012*k2*up+(mid.r-.5)*.05*side*k ${hull ? '+side*k*.018*(1.-abs(sin(oP.z*1.31)))*(.4+big.r)+side*k*.012*(1.-abs(sin(oP.y*2.4)))' : ''}; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+wR,.08,1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=pnorm(normal,wH);');
  }; m.customProgramCacheKey = () => 'wx' + hull; return m;
}
function materials() {
  if (MAT) return MAT; const { map, bump } = platingTextures();
  MAT = {
    paint: weather(new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.6, vertexColors: true, roughness: .6, metalness: .24, side: THREE.DoubleSide }), false), skin: new THREE.MeshStandardMaterial({ color: 0xc4c8ca, vertexColors: true, roughness: .46, metalness: .3, side: THREE.DoubleSide }), canopy: new THREE.MeshStandardMaterial({ color: 0x2a2413, roughness: .04, metalness: .9, envMapIntensity: 2.2, side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ color: 0x0b1218, roughness: .08, metalness: .85, envMapIntensity: 1.7, side: THREE.DoubleSide }),
    lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.9, 2.4) }), red: new THREE.MeshBasicMaterial({ color: new THREE.Color(6, .5, .3) }), green: new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 5, 1.4) }), bump
  };
  return MAT;
}

// Rounds off edges gentler than 38 degrees so barrels, domes and fuselages shade smoothly while plates stay crisp.
function smoothNormals(P, N) {
  const n = P.length / 3, size = 1 << Math.ceil(Math.log2(n * 2 + 2)), head = new Int32Array(size).fill(-1), next = new Int32Array(n), key = new Int32Array(n), O = N.slice();
  for (let i = 0; i < n; i++) { const h = (Math.imul(Math.round(P[i * 3] * 250), 73856093) ^ Math.imul(Math.round(P[i * 3 + 1] * 250), 19349663) ^ Math.imul(Math.round(P[i * 3 + 2] * 250), 83492791)); key[i] = h; const s = h & (size - 1); next[i] = head[s]; head[s] = i; }
  for (let i = 0; i < n; i++) { const a = i * 3; let x = 0, y = 0, z = 0, c = 0; for (let j = head[key[i] & (size - 1)]; j >= 0 && c < 64; j = next[j], c++) if (key[j] == key[i]) { const b = j * 3, d = O[a] * O[b] + O[a + 1] * O[b + 1] + O[a + 2] * O[b + 2]; if (d > .788) { x += O[b]; y += O[b + 1]; z += O[b + 2]; } else if (d < -.985) { /* back face of a sheet */ } } const l = Math.hypot(x, y, z); if (l > .01) { N[a] = x / l; N[a + 1] = y / l; N[a + 2] = z / l; } }
}

// Collects flat-shaded triangles with tint and world-scale UVs.
class Kit {
  constructor(tints) { this.p = []; this.c = []; this.g = []; this.T = tints; }
  col(t) { return new THREE.Color(typeof t == 'string' ? this.T[t] : t); }
  tri(a, b, c, ca, cb, cc) { this.p.push(...a, ...b, ...c); for (const q of [ca, cb, cc]) this.c.push(q.r, q.g, q.b); }
  geo(g, x, y, z, t = 'grey', rx = 0, ry = 0, rz = 0) {
    g = g.index ? g.toNonIndexed() : g; const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z); g.applyMatrix4(m);
    const a = g.attributes.position.array, c = this.col(t); for (let i = 0; i < a.length; i++) this.p.push(a[i]); for (let i = 0; i < a.length / 3; i++) this.c.push(c.r, c.g, c.b); return this;
  }
  box(x, y, z, w, h, l, t, rx, ry, rz) { return this.geo(new THREE.BoxGeometry(w, h, l), x, y, z, t, rx, ry, rz); }
  cyl(x, y, z, r1, r2, h, t, seg = 14, rx, ry, rz) { return this.geo(new THREE.CylinderGeometry(r2, r1, h, seg), x, y, z, t, rx, ry, rz); }
  ball(x, y, z, r, t = 'sat', seg = 16) { return this.geo(new THREE.SphereGeometry(r, seg, 10), x, y, z, t); }
  bar(a, b, r, t = 'grey') { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 4, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return this.geo(g, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, t); }
  // tapered solid between two outlines ([x,z] lists of equal length)
  loft(b, t, y0, y1, tint = 'grey', topTint = 'deck', ao = .62) {
    const c1 = this.col(tint), c0 = c1.clone().multiplyScalar(ao), ct = this.col(topTint), n = b.length, faces = [];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = [b[i][0], y0, b[i][1]], B = [b[j][0], y0, b[j][1]], D = [t[i][0], y1, t[i][1]], E = [t[j][0], y1, t[j][1]]; this.tri(A, B, E, c0, c0, c1); this.tri(A, E, D, c0, c1, c1); faces.push([A, B, E, D]); }
    for (let i = 1; i < n - 1; i++) this.tri([t[0][0], y1, t[0][1]], [t[i][0], y1, t[i][1]], [t[i + 1][0], y1, t[i + 1][1]], ct, ct, ct);
    return faces;
  }
  // block from z0 (aft) to z1 (fore); w bottom width, inset at top, optional corner cuts
  block(z0, z1, y0, h, w, { in: q = .5, front = q, back = q, cut = 0, x = 0, tint, top } = {}) {
    const o = (a, b, hw, c) => c ? [[x - hw, a + c], [x - hw, b - c], [x - hw + c, b], [x + hw - c, b], [x + hw, b - c], [x + hw, a + c], [x + hw - c, a], [x - hw + c, a]] : [[x - hw, a], [x - hw, b], [x + hw, b], [x + hw, a]];
    return this.loft(o(z0, z1, w / 2, cut), o(z0 + back, z1 - front, w / 2 - q, cut * .9), y0, y0 + h, tint, top);
  }
  merge(o, x, y, z, ry = 0, s = 1) { const c = Math.cos(ry) * s, n = Math.sin(ry) * s; for (let i = 0; i < o.p.length; i += 3) this.p.push(x + o.p[i] * c + o.p[i + 2] * n, y + o.p[i + 1] * s, z - o.p[i] * n + o.p[i + 2] * c); for (const v of o.c) this.c.push(v); return this; }
  build(mat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); smoothNormals(g.attributes.position.array, g.attributes.normal.array);
    const p = this.p, n = g.attributes.normal.array, uv = new Float32Array(p.length / 3 * 2);
    for (let i = 0, j = 0; i < p.length; i += 3, j += 2) { const ax = Math.abs(n[i]), ay = Math.abs(n[i + 1]), az = Math.abs(n[i + 2]); if (ay > ax && ay > az) { uv[j] = p[i] / 14; uv[j + 1] = p[i + 2] / 14; } else if (ax > az) { uv[j] = p[i + 2] / 14; uv[j + 1] = p[i + 1] / 14; } else { uv[j] = p[i] / 14; uv[j + 1] = p[i + 1] / 14; } }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); fixNormals(g); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
  }
}

const tints = s => { const n = NATIONS[s.nat]; return { ...(n[1] ? { hull: n[1], grey: new THREE.Color(n[1]).lerp(new THREE.Color(0xffffff), .07).getHex() } : {}), ...(n[2] ? { deck: n[2] } : {}) }; };
class Builder {
  constructor(id) {
    const s = this.s = CLASSES[id]; this.id = id; this.M = materials(); this.T = { ...TINT, ...tints(s) };
    this.root = new THREE.Group(); this.k = new Kit(this.T); this.d = new Kit(this.T); this.gl = new Kit({}); this.lamps = new Kit({}); this.air = new Kit(TINT); this.airGl = new Kit({}); this.deckJet = deckJet; this.pts = { asm: [], vls: [], rocket: [], torp: [], funnel: [] }; this.R = rng(s.L * 7 + s.tons); if (!s.sub) this.hull();
  }
  // hull lines: t 0 stern … 1 bow
  wl(t) { return this.s.B / 2 * (t < .35 ? lerp(.78, 1, smooth(0, .35, t)) : t < .5 ? 1 : 1 - Math.pow((t - .5) / .5, 1.95)) * .95; }
  dk(t) { return this.s.B / 2 * (this.s.lay == 'zum' ? .74 : 1) * (t < .3 ? lerp(.86, 1, smooth(0, .3, t)) : t < .56 ? 1 : 1 - Math.pow((t - .56) / .44, 2.5)); }
  dy(t) { return this.s.free + this.s.rise * Math.pow(clamp((t - .5) / .5, 0, 1), 1.7); }
  y(z) { return this.dy(clamp(z / this.s.L + .5, 0, 1)); }
  half(z) { return this.dk(clamp(z / this.s.L + .5, 0, 1)); }
  hull() {
    const s = this.s, N = 72, top = s.free + s.rise, pos = [], uv = [], idx = [], lv = [-1, -.72, -.3, 0, .12, .3, .5, .7, .86, 1];
    for (let side = 0; side < 2; side++) { const o = pos.length / 3, sg = side ? 1 : -1;
      for (let i = 0; i <= N; i++) { const t = i / N; for (const l of lv) {
        const y = l <= 0 ? l * s.draft : l * this.dy(t), a = this.wl(t), b = this.dk(t), hb = l <= 0 ? a * Math.pow(1 - l * l * l * l * .92, .6) * (1 + l * .12) : lerp(a, b, Math.pow(l, t > .6 ? 1.35 : .8));
        const Lz = s.L * (.925 + .075 * clamp(this.s.lay == 'zum' ? 1 - y / top * 1.3 : y / top, -.5, 1)), z = -s.L / 2 + t * Lz + (l < 0 && t < .12 ? (1 - t / .12) * -l * 7 : 0); pos.push(hb * sg, y, z); uv.push(side ? 1 - (z / s.L + .5) : z / s.L + .5, (y + s.draft) / (top + s.draft) * .5 + (side ? 0 : .5)); } }
      const W = lv.length; for (let i = 0; i < N; i++) for (let j = 0; j < W - 1; j++) { const a = o + i * W + j, b = a + W; side ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); fixNormals(g);
    const map = this.map = hullTexture({ name: s.short, number: s.number, color: '#' + new THREE.Color(this.T.hull).getHexString(), L: s.L, draft: s.draft, top }); map.flipY = true;
    const m = new THREE.Mesh(g, weather(new THREE.MeshStandardMaterial({ map, roughness: .54, metalness: .24, side: THREE.DoubleSide }), true)); m.castShadow = m.receiveShadow = true; this.root.add(m);
    // deck + transom
    const c = this.k.col('deck'), M = 60, z = t => -s.L / 2 + t * s.L * (this.s.lay == 'zum' ? .905 : .925 + .075 * this.dy(t) / top); for (let i = 0; i < M; i++) { const a = i / M, b = (i + 1) / M, A = [this.dk(a), this.dy(a), z(a)], B = [this.dk(b), this.dy(b), z(b)], An = [-A[0], A[1], A[2]], Bn = [-B[0], B[1], B[2]]; this.k.tri(A, An, B, c, c, c); this.k.tri(An, Bn, B, c, c, c); }
    const w = this.dk(0), h = this.k.col('hull').multiplyScalar(.8), zz = -s.L / 2; this.k.tri([-w, s.free, zz], [w, s.free, zz], [this.wl(0), 0, zz], h, h, h); this.k.tri([-w, s.free, zz], [this.wl(0), 0, zz], [-this.wl(0), 0, zz], h, h, h);
    if (s.cv) { this.pts.funnel = []; return; } this.rail(-s.L / 2 + 26, s.L / 2 - 4);
    // bow fittings
    const by = this.y(s.L * .42); for (const x of [-1.4, 1.4]) { this.d.cyl(x, by + .5, s.L * .4, .55, .45, 1, 'dark', 10); this.d.box(x, by + .12, s.L * .43, .28, .2, 8, 'black'); }
    this.d.bar([0, by + 1, s.L * .492], [0, by + 6, s.L * .492], .06, 'light');
    for (let i = 0; i < 14; i++) for (const q of [-1, 1]) { const Z = lerp(-s.L * .47, s.L * .43, i / 13); this.d.cyl(q * (this.half(Z) - .6), this.y(Z) + .28, Z, .16, .2, .55, 'dark', 8); }
  }
  rail(z0, z1) {
    const n = Math.round((z1 - z0) / 2.4); for (const q of [-1, 1]) { let P; for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n), p = [q * (this.half(z) - .15), this.y(z), z]; this.d.bar(p, [p[0], p[1] + 1.1, z], .035, 'light'); if (P) for (const h of [.55, 1.08]) this.d.bar([P[0], P[1] + h, P[2]], [p[0], p[1] + h, p[2]], .025, 'light'); P = p; } }
  }
  boxRail(z0, z1, y, w) { const e = [[-w / 2, z0], [-w / 2, z1], [w / 2, z1], [w / 2, z0]]; for (let i = 0; i < 4; i++) { const a = e[i], b = e[(i + 1) % 4], n = Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 2.4)); for (const h of [.55, 1.05]) this.d.bar([a[0], y + h, a[1]], [b[0], y + h, b[1]], .025, 'light'); for (let j = 0; j < n; j++) { const x = lerp(a[0], b[0], j / n), z = lerp(a[1], b[1], j / n); this.d.bar([x, y, z], [x, y + 1.05, z], .035, 'light'); } } }
  // window band on faces of a lofted block, v0..v1 in height
  windows(faces, v0, v1, size = 1.5, gap = .28, sel = () => true) {
    const P = (f, u, v, o) => { const a = f[0].map((q, i) => lerp(q, f[1][i], u)), b = f[3].map((q, i) => lerp(q, f[2][i], u)); return a.map((q, i) => lerp(q, b[i], v) + o[i]); }, w = new THREE.Color(1, 1, 1);
    let cx = 0, cz = 0, n = 0; for (const f of faces) { cx += f[0][0]; cz += f[0][2]; n++; } cx /= n; cz /= n;
    faces.forEach((f, i) => { if (!sel(f, i)) return; const A = new THREE.Vector3(...f[0]), e1 = new THREE.Vector3(...f[1]).sub(A), e2 = new THREE.Vector3(...f[3]).sub(A), nn = e1.clone().cross(e2).normalize(); if (nn.x * (A.x + e1.x / 2 - cx) + nn.z * (A.z + e1.z / 2 - cz) < 0) nn.negate(); const o = nn.multiplyScalar(.06).toArray(), len = e1.length(), c = Math.floor((len - gap) / (size + gap)); if (c < 1) return; const pad = (len - c * (size + gap) + gap) / 2 / len;
      for (let j = 0; j < c; j++) { const u0 = pad + j * (size + gap) / len, u1 = u0 + size / len, a = P(f, u0, v0, o), b = P(f, u1, v0, o), d = P(f, u1, v1, o), q = P(f, u0, v1, o); this.gl.tri(a, b, d, w, w, w); this.gl.tri(a, d, q, w, w, w); } });
  }
  ports(z0, z1, x, y, n) { for (let i = 0; i < n; i++) for (const q of [-1, 1]) this.gl.geo(new THREE.CircleGeometry(.26, 10), q * x, y, lerp(z0, z1, i / (n - 1)), 0xffffff, 0, q * Math.PI / 2, 0); }
  doors(z, x, y) { for (const q of [-1, 1]) { this.d.box(q * x, y + 1.05, z, .12, 2.1, 1, 'dark'); this.lamps.box(q * (x + .1), y + 2.5, z, .16, .16, .3, 0xffffff); } }
  panel(x, y, z, r, ry, tilt = -.2) { this.k.geo(new THREE.CylinderGeometry(r, r, .22, 8).rotateY(Math.PI / 8).rotateX(Math.PI / 2), x, y, z, 'light', tilt, ry, 0); this.k.geo(new THREE.CylinderGeometry(r * .86, r * .86, .3, 8).rotateY(Math.PI / 8).rotateX(Math.PI / 2), x, y, z, 'tan', tilt, ry, 0); }
  vls(z, cols, rows, y = this.y(z), cs = 1.25, x = 0) { const w = cols * cs, l = rows * cs * 1.12; this.k.box(x, y + .22, z, w + 1, .5, l + 1, 'grey'); for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const px = x + (i - (cols - 1) / 2) * cs, pz = z + (j - (rows - 1) / 2) * cs * 1.12; this.k.box(px, y + .5, pz, cs * .8, .14, cs * .92, (i + j) % 5 ? 'light' : 'grey'); this.pts.vls.push([px, y + 1, pz]); } }
  mount(name, x, y, z, k, extra) { const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); g.add(k.build(this.M.paint)); if (extra) g.add(extra); this.root.add(g); return g; }
  gun(z, y = this.y(z), sc = 1, style = 0, back = false) {
    const k = new Kit(this.T); this.k.cyl(0, y + .25, z, 2.7 * sc, 2.6 * sc, .5, 'dark', 20);
    const o = (a, b, w, c) => [[-w, a], [-w, b - c], [-w * .45, b], [w * .45, b], [w, b - c], [w, a]].map(p => p.map(v => v * sc));
    k.loft(o(-2.4, 2.5, 1.95, 1), o(-1.9, style ? .9 : 1.5, style ? 1.0 : 1.5, .8), .4 * sc, 3 * sc, 'light', 'light', .7); k.box(0, 1.5 * sc, 2 * sc, .9 * sc, 1.4 * sc, 1 * sc, 'dark');
    const b = new Kit(this.T); b.cyl(0, 0, 2.3 * sc, .26 * sc, .17 * sc, 7.4 * sc, 'grey', 10, Math.PI / 2); b.cyl(0, 0, 0, .42 * sc, .36 * sc, 3 * sc, 'grey', 10, Math.PI / 2);
    const br = b.build(this.M.paint); br.name = 'barrel'; br.position.set(0, 1.8 * sc, 1.8 * sc); const g = this.mount('gun', 0, y + .1, z, k, br); g.rotation.y = back ? Math.PI : 0; g.userData = { rest: g.rotation.y, z: 1.8 * sc, len: 6.2 * sc };
  }
  turret(z, y, back) { // triple battleship turret
    const k = new Kit(this.T), b = new Kit(this.T); k.loft([[-6.2, -9], [-6.2, 3], [-3.4, 7.5], [3.4, 7.5], [6.2, 3], [6.2, -9]], [[-5.6, -8.4], [-5.6, 2], [-3.2, 5.2], [3.2, 5.2], [5.6, 2], [5.6, -8.4]], 0, 4, 'light', 'light', .6); k.box(0, 3.4, -5.6, 14.6, 1.3, 1.6, 'grey'); for (const x of [-3, 0, 3]) { b.cyl(x, 0, 9, .78, .42, 18, 'grey', 14, Math.PI / 2); b.cyl(x, 0, 1.4, 1, .95, 3, 'white', 14, Math.PI / 2); } const br = b.build(this.M.paint); br.name = 'barrel'; br.position.set(0, 2, 6); const g = this.mount('gun', 0, y, z, k, br); g.rotation.y = back ? Math.PI : 0; g.userData = { rest: g.rotation.y, z: 6, len: 18, big: 1 };
  }
  ciws(x, y, z, style = 0, back = false) {
    const k = new Kit(this.T); k.cyl(0, .5, 0, 1.1, .95, 1, 'grey', 14); k.box(0, 1.9, 0, 1.6, 1.9, 1.5, 'light'); if (style) { k.box(-1.1, 2, .3, .5, 1.3, 1.6, 'grey'); k.box(1.1, 2, .3, .5, 1.3, 1.6, 'grey'); k.ball(0, 3.3, -.2, .55, 'sat', 12); } else { k.cyl(0, 3.4, -.1, .72, .72, 1.3, 'white', 16); k.ball(0, 4.05, -.1, .72, 'white', 16); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.cyl(Math.cos(a) * .13, 1.9 + Math.sin(a) * .13, 1.7, .05, .05, 2.4, 'black', 5, Math.PI / 2); } const g = this.mount('ciws', x, y, z, k); g.rotation.y = back ? Math.PI : 0;
  }
  radar(x, y, z, w = 5, h = 1.6) { const k = new Kit(this.T); k.cyl(0, .4, 0, .25, .25, .9, 'dark', 8); for (let i = 0; i <= 5; i++) k.box(0, .9 + h * i / 5, .25 * Math.cos(i / 5 * 3.14), w, .09, .09, 'light'); for (let i = 0; i <= 10; i++) k.box(-w / 2 + w * i / 10, .9 + h / 2, 0, .07, h, .3, 'light'); k.box(0, .9 + h / 2, -.6, .5, .4, .9, 'dark'); this.mount('radar', x, y, z, k); }
  nav(x, y, z) { const k = new Kit(this.T); k.cyl(0, .2, 0, .2, .2, .5, 'dark', 8); k.box(0, .55, 0, 2.4, .28, .3, 'white'); this.mount('radar', x, y, z, k); }
  mast(z, y, h, w, { x = 0, rake = 0, yards = 2, arms = w * 1.7 } = {}) {
    const o = q => (s, d) => [[x - s, z - s + d], [x - s, z + s + d], [x + s, z + s + d], [x + s, z - s + d]], f = o(); this.k.loft(f(w / 2, 0), f(w * .24, rake), y, y + h, 'grey', 'grey', .75);
    for (let i = 0; i < yards; i++) { const t = .55 + .36 * i / Math.max(1, yards - 1), Y = y + h * t, Z = z + rake * t, a = arms * (1 - .28 * i); this.k.box(x, Y, Z, a * 2, .28, .4, 'grey'); for (const q of [-1, 1]) { this.d.bar([x + q * a * .95, Y - .8, Z], [x + q * a * .95, Y + 1.5, Z], .05, 'light'); this.d.box(x + q * a * .6, Y + .35, Z, .4, .5, .4, 'white'); this.d.bar([x + q * a, Y, Z], [x + q * w * .3, Y - 1.8, Z], .06, 'grey'); this.d.bar([x + q * a * .9, Y, Z], [x + q * 4, this.s.free + 7, Z - 9], .012, 'black'); } }
    this.k.box(x, y + h * .5, z + rake * .5 + w * .35, w * .9, .25, w * .9, 'dark'); this.k.bar([x, y + h, z + rake], [x, y + h + 5.5, z + rake], .1, 'light'); this.d.box(x, y + h + 3.4, z + rake, 1.3, .08, .08, 'light');
    const r = new Kit({}); r.box(x, y + h + 5.6, z + rake, .28, .28, .28, 0xffffff); this.root.add(this.lite(r, 'red'));
  }
  lite(k, m) { const q = k.build(this.M[m]); q.castShadow = q.receiveShadow = false; return q; }
  lattice(z, y, h, w) { const l = 7; for (let i = 0; i < l; i++) { const a = i / l, b = (i + 1) / l, A = w / 2 * (1 - a * .62), B = w / 2 * (1 - b * .62), Y = y + h * a, Z = y + h * b, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; c.forEach((p, j) => { const q = c[(j + 1) % 4]; this.k.bar([p[0] * A, Y, z + p[1] * A], [p[0] * B, Z, z + p[1] * B], .13); this.k.bar([p[0] * A, Y, z + p[1] * A], [q[0] * B, Z, z + q[1] * B], .07); this.k.bar([p[0] * B, Z, z + p[1] * B], [q[0] * B, Z, z + q[1] * B], .07); }); } }
  funnel(z, y, h, w, l, { x = 0, rake = -1, caps = 2 } = {}) { this.k.block(z - l / 2, z + l / 2, y, h, w, { x, in: w * .16, front: l * .16 - rake, back: l * .1 + rake * .2, tint: 'grey', top: 'black', cut: .7 }); const Y = y + h, zz = z + rake * .55; this.k.block(zz - l * .36, zz + l * .36, Y, .7, w * .72, { x, in: .15, tint: 'black', top: 'black' }); for (let i = 0; i < caps; i++) this.k.cyl(x, Y + .9, zz + (i - (caps - 1) / 2) * l * .34, l * .12, l * .12, 1.1, 'black', 12); for (const q of [-1, 1]) for (let i = 0; i < 5; i++) this.d.box(x + q * (w * .47 - i * .07 * w / 4), y + h * .28 + i * .42, z, .16, .2, l * .5, 'black'); this.pts.funnel.push([x, Y + 1.5, zz]); }
  tubes(z, y, n, { rows = 2, len = 5.6, r = .42, side = 1, tilt = .3, w } = {}) { // angled canister pack facing one beam
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const Z = z + (i - (n - 1) / 2) * r * 2.35, Y = y + 1.2 + j * r * 2.3 + Math.sin(tilt) * 1.4; w ? this.k.box(0, Y, Z, len, r * 2.05, r * 2.05, 'light', 0, 0, side * tilt) : this.k.cyl(0, Y, Z, r, r, len, 'light', 12, 0, 0, Math.PI / 2 + side * tilt); this.d.box(side * Math.cos(tilt) * len * .5, Y + Math.sin(tilt) * len * .5, Z, .1, r * 1.7, r * 1.7, 'dark', 0, 0, side * tilt); this.pts.asm.push([side * len * .55, Y + 1.6, Z, side]); }
    this.k.box(side * .9, y + .7, z, .3, 1.5, n * r * 2.3, 'dark'); this.k.box(-side * 1.6, y + .35, z, .3, .7, n * r * 2.3, 'dark');
  }
  rafts(z, x, y, n) { for (let i = 0; i < n; i++) for (const q of [-1, 1]) { const g = new THREE.CapsuleGeometry(.42, .95, 4, 10).rotateX(Math.PI / 2); this.d.geo(g, q * x, y + .75, z + i * 2.1, 'white'); this.d.box(q * x, y + .22, z + i * 2.1, .8, .3, 1.3, 'dark'); } }
  dome(x, y, z, r, t = 'sat') { this.k.cyl(x, y + r * .35, z, r * .55, r * .5, r * .8, 'grey', 14); this.k.ball(x, y + r * 1.35, z, r, t, 22); }
  whips(list) { for (const [x, y, z, h = 9, l = 0] of list) { this.d.cyl(x, y + .4, z, .14, .1, .8, 'white', 8); this.d.bar([x, y, z], [x + l, y + h, z], .035, 'light'); } }
  boat(z, x, y) { for (const q of [-1, 1]) { this.d.geo(new THREE.CapsuleGeometry(.85, 5, 4, 10).rotateX(Math.PI / 2).scale(1, .75, 1), q * x, y + 1.3, z, 'dark'); this.d.box(q * x, y + 1.75, z, 1.1, .5, 4, 'red'); this.d.box(q * x, y + 2.3, z - .8, .8, .9, .7, 'grey'); this.d.bar([q * (x - 1.4), y, z + 2], [q * x, y + 4, z + 2], .12); this.d.bar([q * (x - 1.4), y, z - 2], [q * x, y + 4, z - 2], .12); } }
  recess(z0, z1, y, h, x) { for (const q of [-1, 1]) this.d.box(q * x, y + h / 2, (z0 + z1) / 2, .14, h, z1 - z0, 'black'); }
  torps(z, x, y) { for (const q of [-1, 1]) { for (const [a, b] of [[-.34, .5], [.34, .5], [0, 1.1]]) this.d.cyl(q * x + a, y + .5 + b, z, .27, .27, 3.8, 'light', 10, Math.PI / 2); this.d.cyl(q * x, y + .3, z, .5, .4, .7, 'dark', 10); this.pts.torp.push([q * (x + 1), y + 1, z, q]); } }
  decoys(z, x, y) { for (const q of [-1, 1]) { const g = new Kit(this.T); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.cyl((i - 1.5) * .42, 1.5 + j * .36, .2, .15, .15, 2, 'dark', 7, -.9 + Math.PI / 2); g.box(0, .5, 0, 1.2, 1, 1.2, 'grey'); const m = this.mount('rocket', q * x, y, z, g); m.rotation.y = q * .5; this.pts.rocket.push([q * x, y + 2.5, z]); } }
  pad(z, l, w) { const y = this.y(z) + .07, ring = (r0, r1) => this.d.geo(new THREE.RingGeometry(r0, r1, 40).rotateX(-Math.PI / 2), 0, y, z, 'white'); ring(3.3, 3.55); ring(5.2, 5.4); for (const x of [-w / 2 + .6, w / 2 - .6]) this.d.box(x, y, z, .22, .03, l - 1, 'white'); for (const q of [-l / 2 + .6, l / 2 - .6]) this.d.box(0, y, z + q, w - 1.2, .03, .22, 'white'); this.d.box(0, y, z, .22, .03, l - 1.4, 'white'); this.d.box(0, y, z + l * .3, w - 2, .03, .22, 'white'); for (const q of [-1, 1]) { this.d.box(q * (this.half(z) + .5), y - .3, z, 1.3, .06, l, 'dark', 0, 0, q * .25); for (let i = 0; i < 6; i++) this.lamps.box(q * (w / 2 - .5), y + .08, z - l / 2 + i * l / 5, .14, .1, .14, 0xffffff); } const h = makeHeli(this.s.nat); h.position.set(0, y, z - 1); h.name = 'helo'; h.scale.setScalar(.95); this.root.add(h); this.k.bar([0, y, -this.s.L / 2 + .6], [0, y + 5, -this.s.L / 2 + .1], .06, 'light'); }
  hangar(z0, z1, y, h, w, o = {}) { const f = this.k.block(z0, z1, y, h, w, { in: .55, back: .12, ...o }); for (const x of w > 13 && !o.one ? [-w * .22, w * .22] : [0]) { const dw = w > 13 && !o.one ? w * .36 : w * .5; this.d.box(x, y + h * .42, z0 - .02, dw, h * .8, .16, 'dark'); for (let i = 1; i < 8; i++) this.d.box(x, y + h * .8 * i / 8, z0 - .1, dw, .07, .08, 'black'); this.lamps.box(x, y + h * .9, z0 - .12, 1.2, .16, .16, 0xffffff); } return f; }
  birds(b, xs, top, n) { for (let i = 0; i < 3; i++) { const h = makeHeli(this.s.nat); h.position.set(xs * .3, top, n * (.5 - i * .24)); h.rotation.y = .5; this.root.add(h); } }
  done() {
    if (this.birdAt) { const h = this.jets ? jetMesh(this.s.nat) : makeHeli(this.s.nat); h.name = 'helo'; h.position.set(...this.birdAt); this.root.add(h); }
    if (this.air.p.length) this.root.add(this.air.build(this.M.skin), this.airGl.build(this.M.canopy));
    const M = this.M, main = this.k.build(M.paint); this.root.add(main); const det = new THREE.Group(); det.name = 'detail'; const d = this.d.build(M.paint); d.castShadow = false; det.add(d, this.lite(this.lamps, 'lamp')); this.root.add(det); this.root.add(this.lite(this.gl, 'glass'));
    for (const [m, q] of [['red', 1], ['green', -1]]) { const l = new Kit({}); l.box(q * this.navX, this.navY, this.navZ, .4, .4, .5, 0xffffff); this.root.add(this.lite(l, m)); }
    if (!this.pts.asm.length) this.pts.asm = this.pts.vls; return { root: this.root, pts: this.pts, H: this.H };
  }
}

const air = {}; // geometry shared by every copy of an aircraft
function aircraft(key, draw) { if (!air[key]) { const M = materials(), k = new Kit(TINT), gl = new Kit({}), g = new THREE.Group(); draw(k, gl, g); g.add(k.build(M.skin), gl.build(M.canopy)); g.children.slice(-2).forEach(m => m.castShadow = true); air[key] = g; } return air[key].clone(true); }
export const deckJet = (() => { const c = {}; return nat => { const t = fighterOf(nat); if (!c[t]) { const k = new Kit(TINT), gl = new Kit({}); drawFighter(k, gl, t); c[t] = { k, gl }; } return c[t]; }; })();
export function makeHeli(nat = 'US') {
  const ka = kamov(nat); return aircraft('h' + ka + (['CN', 'RU', 'IN'].includes(nat) ? nat : ''), (k, gl, g) => {
    drawHeli(k, gl, null, ka, nat); const M = materials(), blade = (n, y, dir) => { const r = new Kit(TINT), R = ka ? 6.6 : 7.4; r.cyl(0, 0, 0, .32, .26, .4, 'dark', 12); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .4; r.geo(new THREE.BoxGeometry(.14, .12, 1.4).translate(0, .05, .8), 0, 0, 0, 'light', 0, a); r.geo(new THREE.BoxGeometry(.46, .05, R - 1).translate(0, .05, R / 2 + .6), 0, 0, 0, 0x24292c, .03, a, .06); r.geo(new THREE.BoxGeometry(.47, .055, .3).translate(0, .05, R - .15), 0, 0, 0, 0xb59a35, .03, a, .06); } const m = r.build(M.skin); m.name = 'rotor'; m.userData.dir = dir; m.position.set(0, y, .25); g.add(m); };
    if (ka) { blade(3, 4.6, 1); blade(3, 5.75, -1); } else { blade(4, 4.2, 1); const t = new Kit(TINT); t.cyl(0, 0, 0, .16, .16, .3, 'dark', 10, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) t.geo(new THREE.BoxGeometry(.04, 1.5, .2).translate(0, .8, 0), 0, 0, 0, 0x24292c, i * 1.571); const m = t.build(M.skin); m.name = 'tail'; m.position.set(.55, 4.65, -9.5); g.add(m); }
    // blurred disc, shown only while the rotor turns
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), q = x.createRadialGradient(64, 64, 4, 64, 64, 63); q.addColorStop(0, 'rgba(30,34,38,.5)'); q.addColorStop(.8, 'rgba(40,45,50,.2)'); q.addColorStop(.95, 'rgba(180,160,80,.25)'); q.addColorStop(1, 'rgba(180,160,80,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128);
    const D = new THREE.Mesh(new THREE.CircleGeometry(ka ? 6.9 : 7.8, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, side: THREE.DoubleSide })); D.name = 'disc'; D.position.set(0, ka ? 5.2 : 4.3, .25); D.visible = false; g.add(D);
  });
}
export function jetMesh(nat = 'US', flying) {
  const t = fighterOf(nat), g = aircraft('j' + t + !!flying, (k, gl, g) => { drawFighter(k, gl, t, { gear: !flying, burn: flying }); }); g.userData.jet = 1; g.userData.noz = nozzles(t); return g;
}

const front = f => (f[0][2] + f[1][2]) / 2, face = b => { const z = b.map(front), hi = Math.max(...z), lo = Math.min(...z); return f => front(f) > lerp(lo, hi, .3); };

const BUILD = {
  shenzhen(b) {
    const k = b.k, y = b.s.free; b.gun(51, b.y(51), 1.05); // forward SAM box
    k.block(35, 41, b.y(38), 1.3, 7, { in: .3 }); b.vls(38, 4, 4, b.y(38) + 1.1, 1.25);
    const a = k.block(8, 30, y, 4.2, 15.6, { in: .35, front: .8, cut: 1.2 }); b.windows(a, .45, .62, .5, 2.2); const c = k.block(9, 28.5, y + 4.2, 3.4, 13.6, { in: .4, front: .7, cut: 1.6 }); b.windows(c, .4, .62, .6, 2.2, (f, i) => i < 5); const d = k.block(12, 27, y + 7.6, 3.3, 14.6, { in: .5, front: .6, cut: 2.2 }); b.windows(d, .42, .8, 1.3, .22, face(d)); k.block(13, 23, y + 10.9, 2.4, 8.5, { in: .6, cut: 1 }); b.boxRail(12.5, 26, y + 10.9, 13); b.boxRail(9, 28, y + 7.6, 13);
    b.mast(15.5, y + 13.3, 13, 5, { rake: -1, yards: 3, arms: 6.5 }); b.radar(0, y + 26, 13.8, 7, 2.6); b.dome(4.6, y + 10.9, 24, .9); b.dome(-4.6, y + 10.9, 24, .9); k.box(0, y + 14, 21, 2.2, 1.6, 2, 'light'); k.cyl(0, y + 15.2, 22, 1, 1, .4, 'white', 16, 1.1);
    b.funnel(2, y + 1, 10.4, 7.2, 8.5); b.recess(-8, 1, y - 2.6, 2.7, b.half(-2) + .02); b.boat(-3, b.half(-3) - 1.6, y - .4);
    k.block(-15.5, -4, y, 1.2, 12, { in: .2 }); for (const [z, s] of [[-7, 1], [-12.4, -1]]) b.tubes(z, y + 1.1, 4, { side: s, r: .58, len: 9.5, w: 1, tilt: .22 });
    k.block(-24, -17, y, 5, 8, { in: .7, cut: .8 }); k.cyl(0, y + 8, -20.5, 2, 1.4, 6.5, 'grey', 12); b.dome(0, y + 10.6, -20.5, 2.35, 'white'); b.whips([[5, y + 4, -19, 12], [-5, y + 4, -19, 12]]);
    b.funnel(-31, y + .6, 8, 6.4, 7.6); b.recess(-37, -29, y - 2.6, 2.7, b.half(-33) + .02); b.torps(-26, 6.2, y);
    const h = b.hangar(-56, -38, y, 6.6, 15.6, { one: 1, cut: .5 }); b.windows(h, .5, .6, .5, 3); k.block(-50, -40, y + 6.6, 2, 8, { in: .4 }); b.dome(0, y + 8.6, -47, 1.5); b.ciws(5, y + 6.6, -52.5, 1, true); b.ciws(-5, y + 6.6, -52.5, 1, true); b.rafts(-49, 6.7, y + 6.6, 3); b.rafts(31, 6.6, y, 2); b.decoys(32.5, 4.4, y + .8); b.boxRail(-55.5, -38.6, y + 6.6, 14.2);
    b.pad(-65.5, 19, 14.4); b.whips([[6.4, y, 5, 13, 1], [-6.4, y, 5, 13, -1], [6.5, y + 6.6, -39, 11, .5], [-6.5, y + 6.6, -39, 11, -.5]]); b.doors(20, 7.85, y); b.doors(-44, 7.8, y); b.navX = 7.4; b.navY = y + 9; b.navZ = 25; b.H = 26;
  },
  burke(b) {
    const k = b.k, y = b.s.free; b.gun(57, b.y(57), 1.1); b.vls(42, 8, 4, b.y(42), 1.3);
    k.block(6, 35, y, 4, 19.4, { in: .4, front: .8, cut: 2.4 }); const a = k.block(8, 33.5, y + 4, 8, 18.2, { in: 1.6, front: 1.8, back: 1, cut: 5 }); for (const [x, z, r] of [[6.3, 30.2, Math.PI / 4], [-6.3, 30.2, -Math.PI / 4], [6.3, 11.3, Math.PI * .75], [-6.3, 11.3, -Math.PI * .75]]) b.panel(x * .99, y + 8.4, z, 2.05, r);
    const d = k.block(17, 31.5, y + 12, 3.1, 16.6, { in: .6, front: .6, cut: 3.2 }); b.windows(d, .42, .82, 1.35, .22, face(d)); k.block(14, 27, y + 15.1, 2.2, 8, { in: .6 }); b.boxRail(17.5, 30, y + 15.1, 12.5); k.cyl(0, y + 17.6, 25, .9, .8, 1, 'grey', 12); k.cyl(0, y + 19, 25.4, 1.25, 1.25, .35, 'white', 18, 1.2); b.dome(4.6, y + 15.1, 22, .85, 'white'); b.dome(-4.6, y + 15.1, 22, .85, 'white');
    b.mast(16, y + 16, 17, 3.4, { rake: -4.6, yards: 3, arms: 7.5 }); b.nav(0, y + 25.6, 15.4); b.ciws(0, b.y(36.5) + .1, 36.6);
    b.funnel(3, y, 13.5, 8.6, 9.5, { caps: 3, rake: -2 }); k.block(-10, 0, y, 4, 15, { in: .5 }); b.funnel(-16, y, 12.4, 8.6, 9.5, { caps: 3, rake: -2 }); b.recess(-9, 0, y - 3, 2.9, b.half(-4) + .02); b.boat(-4.5, b.half(-4) - 1.6, y + 3.7); b.torps(-24, 7.5, y);
    b.tubes(-24.5, y, 4, { side: 1, r: .42, len: 4.8, rows: 1, tilt: .5 }); b.tubes(-29, y, 4, { side: -1, r: .42, len: 4.8, rows: 1, tilt: .5 });
    k.block(-34, -31.5, y, 7.4, 7, { in: .8 }); k.cyl(0, y + 8.6, -32.8, .9, .8, 1.4, 'grey', 12); k.cyl(0, y + 10, -33.4, 1.25, 1.25, .35, 'white', 18, -1.2);
    b.hangar(-52, -34, y, 6.8, 18.6, { cut: .8 }); b.vls(-43, 8, 5, y + 6.8, 1.3); b.ciws(0, y + 6.8, -50, 0, true); b.rafts(-50, 8.2, y + 6.8, 4); b.rafts(10, 9, y, 0); b.decoys(38, 7.2, b.y(38)); b.boxRail(-51.5, -34.5, y + 6.8, 17.2);
    b.pad(-63.5, 21, 17); b.whips([[8, y + 4, 9, 13, 1], [-8, y + 4, 9, 13, -1], [8, y + 6.8, -36, 11, .6], [-8, y + 6.8, -36, 11, -.6]]); b.doors(9, 9.6, y); b.doors(-40, 9.2, y); b.navX = 8.2; b.navY = y + 13.4; b.navZ = 27; b.H = 32;
  },
  nanchang(b) {
    const k = b.k, y = b.s.free; b.gun(67, b.y(67), 1.15, 1); b.vls(50, 8, 8, b.y(50) - .1, 1.35); b.ciws(0, b.y(41) + .4, 41, 1);
    const a = k.block(6, 39, y, 8.4, 19.8, { in: 1.5, front: 2.2, back: 1, cut: 4.6 }); b.windows(a, .45, .52, .45, 3.5, (f, i) => i == 0 || i == 4); const d = k.block(13, 35.5, y + 8.4, 3.6, 16.8, { in: .8, front: 1, cut: 4 }); b.windows(d, .4, .8, 1.5, .2, face(d));
    k.block(14, 32, y + 12, 6.6, 13.6, { in: 1.7, front: 2.2, back: 1.6, cut: 4 }); for (const [x, z, r] of [[4.5, 28.5, Math.PI / 4], [-4.5, 28.5, -Math.PI / 4], [4.5, 17.3, Math.PI * .75], [-4.5, 17.3, -Math.PI * .75]]) b.panel(x, y + 15.2, z, 2, r, -.26);
    k.block(17.5, 28, y + 18.6, 9, 7.4, { in: 1.9, front: 2.6, back: 2.6, cut: 1.7 }); for (const [x, z, r] of [[0, 26.7, 0], [2.7, 22.7, Math.PI / 2], [-2.7, 22.7, -Math.PI / 2]]) b.panel(x, y + 23.2, z, 1.25, r, -.24); k.cyl(0, y + 28.6, 22.7, .8, .5, 2.2, 'light', 12); k.bar([0, y + 29, 22.7], [0, y + 35, 22.7], .1, 'light'); k.box(0, y + 31.3, 22.7, 5, .18, .22, 'light'); b.nav(0, y + 18.6, 30);
    b.dome(5.2, y + 12, 30.4, 1, 'white'); b.dome(-5.2, y + 12, 30.4, 1, 'white');
    k.block(-24, 7, y, 4.4, 19.6, { in: .9 }); b.funnel(-3, y + 4.2, 9.2, 9, 12, { caps: 3 }); k.block(-23, -13, y + 4.4, 7, 11, { in: 1.2, cut: 2 }); k.block(-21, -15, y + 11.4, 6, 5, { in: 1, cut: 1 }); b.dome(0, y + 17.2, -18, 1.5, 'white'); b.dome(4, y + 11.4, -20, 1.15); b.dome(-4, y + 11.4, -20, 1.15); b.recess(-22, -10, y - 2.8, 5, b.half(-16) + .02);
    b.vls(-30, 6, 8, y + .4, 1.35); const h = b.hangar(-60, -36, y, 7.6, 19.4, { cut: 1, in: 1.2 }); b.windows(h, .5, .58, .5, 4); const r = new Kit(b.T); r.box(0, .6, 0, 1.6, 1.2, 1.6, 'grey'); r.box(0, 2.2, .2, 2.8, 1.9, 2.4, 'light', -.2); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) r.box(-1.1 + i * .44, 1.7 + j * .42, 1.42, .3, .3, .1, 'black', -.2); b.mount('ciws', 0, y + 7.6, -55, r).rotation.y = Math.PI;
    b.decoys(-10, 8, y + 4.4); b.torps(-28, 8.4, y); b.rafts(-52, 7.6, y + 7.6, 5); b.rafts(-8, 8.6, y + 4.4, 0); b.boxRail(-59.5, -37, y + 7.6, 16.6); b.boat(-4, 8.2, y + 4.2);
    b.pad(-74, 23, 17); b.whips([[7.5, y + 7.6, -38, 12, .8], [-7.5, y + 7.6, -38, 12, -.8], [8.5, y + 4.4, 5, 12, 1], [-8.5, y + 4.4, 5, 12, -1]]); b.doors(9, 9.6, y); b.doors(-45, 9.6, y); b.navX = 8.2; b.navY = y + 10; b.navZ = 31; b.H = 33;
  },
  bhumibol(b) {
    const k = b.k, y = b.s.free; b.gun(43.5, b.y(43.5), .92, 1); k.block(27.5, 36, b.y(32), 1, 8, { in: .3 }); b.vls(32, 4, 2, b.y(32) + .8, 1.4);
    const a = k.block(4, 27, y, 6, 14, { in: 1.1, front: 1.6, cut: 2.4 }); b.windows(a, .5, .6, .45, 2.8, (f, i) => i == 0 || i == 4); const d = k.block(9, 24.5, y + 6, 3.2, 12.8, { in: .8, front: 1.1, cut: 3 }); b.windows(d, .38, .8, 1.3, .2, face(d)); k.block(9.5, 20, y + 9.2, 2.6, 8, { in: .8, cut: 1.4 }); b.boxRail(9.6, 22.5, y + 9.2, 10);
    b.mast(13.5, y + 11.8, 11.5, 5, { rake: -.8, yards: 2, arms: 5 }); b.radar(0, y + 23.4, 12.8, 4, 1.8); b.nav(0, y + 11.8, 18.8); b.dome(3.6, y + 9.2, 19.8, .8, 'white'); b.dome(-3.6, y + 9.2, 19.8, .8, 'white'); k.cyl(0, y + 13, 17, .8, .8, .35, 'white', 16, 1.2);
    k.block(-19, 5, y, 3.8, 13.4, { in: .7 }); b.funnel(-1, y + 3.6, 7.6, 6.2, 8); b.recess(-16, -9, y - 2.4, 4.6, b.half(-12) + .02); b.boat(-12.5, 5.2, y + 3.4); b.tubes(-9, y + 3.6, 4, { side: 1, r: .4, len: 4.8, tilt: .4 }); b.tubes(-13.6, y + 3.6, 4, { side: -1, r: .4, len: 4.8, tilt: .4 }); b.mast(-18, y + 3.8, 9, 3, { yards: 1, arms: 3 }); b.radar(0, y + 12.8, -18, 5, 1.7);
    const h = b.hangar(-41, -20, y, 6.4, 13.6, { cut: .8, in: 1, one: 1 }); b.windows(h, .5, .6, .5, 3); b.ciws(0, y + 6.4, -37.5, 0, true); b.dome(3.4, y + 6.4, -25, 1, 'white'); b.dome(-3.4, y + 6.4, -25, 1, 'white'); b.rafts(-34, 5, y + 6.4, 3); b.decoys(-22, 5, y + 6.4); b.torps(-4, 5.6, y + 3.7); b.boxRail(-40.5, -21, y + 6.4, 11.4);
    b.pad(-51.5, 19, 12.4); b.whips([[5.4, y + 3.8, 3, 11, .8], [-5.4, y + 3.8, 3, 11, -.8]]); b.doors(8, 6.8, y); b.doors(-30, 6.7, y); b.navX = 6.2; b.navY = y + 7.5; b.navZ = 21; b.H = 28;
  },
  kirov(b) {
    const k = b.k, y = b.s.free; k.block(80, 92, b.y(86), 1.2, 9, { in: .5 }); b.vls(66, 8, 4, b.y(66), 2.1); b.vls(48, 8, 5, b.y(48) - .1, 2.3); // S-300 + anti-ship hatches
    b.ciws(7.6, b.y(82), 78, 1); b.ciws(-7.6, b.y(82), 78, 1);
    k.block(-6, 34, y, 5, 24.6, { in: .5, front: 1, cut: 3 }); const a = k.block(-2, 31, y + 5, 5, 20, { in: .8, front: 1.2, cut: 3 }); b.windows(a, .45, .6, .5, 2.2, (f, i) => i < 5); const d = k.block(6, 29, y + 10, 3.5, 21.4, { in: .5, front: .7, cut: 3.6 }); b.windows(d, .42, .8, 1.4, .24, face(d)); k.block(3, 25, y + 13.5, 4, 14, { in: 1, cut: 2 }); k.block(4, 19, y + 17.5, 7, 10.5, { in: 1.5, front: 2, cut: 1.6 }); k.block(5.5, 16, y + 24.5, 6, 7, { in: 1.1, cut: 1 });
    b.mast(10.5, y + 30.5, 11, 4, { rake: 0, yards: 3, arms: 6 }); b.radar(0, y + 41, 10.5, 9, 4); k.cyl(0, y + 19.4, 21, 2.2, 1.7, 3.6, 'light', 18); b.dome(0, y + 20.8, 21, 1.5, 'white'); for (const q of [-1, 1]) { b.dome(q * 7.2, y + 13.5, 20, 1.5); b.dome(q * 4.9, y + 24.5, 7, 1.1, 'white'); b.dome(q * 8, y + 10, 1, 1.7); b.ciws(q * 10.4, y + 5, 2, 1); } b.boxRail(6.5, 27.5, y + 13.5, 18);
    k.block(-32, -6, y, 5, 22, { in: .6 }); b.funnel(-15, y + 5, 14, 11, 15, { caps: 3, rake: -1 }); b.lattice(-26, y + 5, 21, 8); b.radar(0, y + 26, -26, 8, 3.2); k.box(0, y + 5.3, -26, 9, .6, 9, 'dark'); b.boat(-14, 9.2, y + 4.7); b.recess(-30, -10, y - 3.4, 3, b.half(-20) + .02); b.torps(-36, 10.6, y);
    k.block(-60, -33, y, 5.4, 20, { in: .8, cut: 2 }); k.block(-54, -38, y + 5.4, 4.6, 13, { in: 1, cut: 1.5 }); k.cyl(0, y + 12.2, -46, 2.4, 1.8, 4.6, 'light', 18); b.dome(0, y + 13.8, -46, 1.9, 'white'); for (const q of [-1, 1]) { b.ciws(q * 8, y + 5.4, -55, 1, true); b.dome(q * 5, y + 10, -40, 1.3); }
    b.gun(-69, y + 2.6, 1.35, 0, true); k.block(-76, -60, y, 2.6, 15, { in: .5 }); b.decoys(37, 9, y); b.rafts(-30, 10, y + 5, 7); b.rafts(8, 11.2, y + 5, 3);
    b.pad(-98, 27, 22); b.whips([[11, y + 5, -4, 14, 1], [-11, y + 5, -4, 14, -1], [9, y + 5.4, -58, 13, .8], [-9, y + 5.4, -58, 13, -.8]]); b.doors(20, 12.2, y); b.doors(-45, 9.9, y); b.navX = 10.8; b.navY = y + 11.5; b.navZ = 24; b.H = 46;
  }
};

const cache = new Map();
function make(id) { const b = new Builder(id); (BUILD[id] || buildAuto)(b); const c = b.done(); c.map = b.map; return c; }
export function shipModel(id) {
  if (!cache.has(id)) cache.set(id, make(id)); const c = cache.get(id); cache.delete(id); cache.set(id, c);
  const root = c.root.clone(true), get = n => { const r = []; root.traverse(o => o.name == n && r.push(o)); return r; };
  return { root, pts: c.pts, H: c.H, guns: get('gun'), ciws: get('ciws'), radars: get('radar'), rockets: get('rocket'), helo: get('helo')[0], detail: get('detail')[0] };
}
// frees the oldest models nobody on screen uses
export function trimModels(keep, max = 7) { for (const [id, c] of cache) { if (cache.size <= max) break; if (keep.has(id)) continue; c.root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map == c.map) o.material.dispose(); } }); c.map?.dispose(); cache.delete(id); } }
export const setNight = v => { const g = materials().glass; g.emissive.set(0xffc27a); g.emissiveIntensity = v; };

export function weaponMeshes() {
  const M = materials(), mk = (len, r, o = {}) => { const { tint = 'white', nose = 0x8c3a2e, fins, band = 0xb08a2e, intake, boost, prop } = o, k = new Kit(TINT), S = 18, H = Math.PI / 2;
    k.cyl(0, 0, 0, r, r, len, tint, S, H); for (let i = 0; i < 4; i++) k.cyl(0, 0, len / 2 + r * (.45 + i * .9), r * [1, .92, .74, .44][i], r * [.92, .74, .44, .04][i], r * .9, i ? nose : tint, S, H);
    for (const z of [.3, -.12]) k.cyl(0, 0, len * z, r * 1.015, r * 1.015, .07, z > 0 ? band : 'dark', S, H); k.cyl(0, 0, -len / 2 - r * .3, r * .72, r * .9, r * .7, 0x2b2724, S, H);
    for (let i = 0; i < 4; i++) { const a = i * H + .785, c = Math.cos(a), n = Math.sin(a), fin = (z0, z1, h, sw) => { const w = .03, P = (q, z, s) => [c * q - n * s, n * q + c * s, z], C = k.col('light'); for (const s of [-w, w]) { k.tri(P(r * .9, z0, s), P(r + h, z0 - sw, 0), P(r + h, z1 - sw * .4, 0), C, C, C); k.tri(P(r * .9, z0, s), P(r + h, z1 - sw * .4, 0), P(r * .9, z1, s), C, C, C); } }; if (!prop) fin(-len * .34, -len * .49, r * 2, .35); else fin(-len * .42, -len * .5, r * .9, .1); if (fins) fin(len * .1, -len * .1, r * 2.6, .5); }
    if (intake) k.box(0, -r * 1.1, -len * .02, r * .9, r * .9, len * .2, 'dark'); k.box(0, r, 0, r * .3, r * .22, len * .72, tint); if (boost) { k.cyl(0, 0, -len / 2 - boost / 2, r * 1.15, r * 1.15, boost, 'light', S, H); k.cyl(0, 0, -len / 2 - boost - r * .3, r * .7, r, r * .7, 0x2b2724, S, H); }
    if (prop) { for (let i = 0; i < 7; i++) k.box(Math.cos(i * .898) * r * .55, Math.sin(i * .898) * r * .55, -len / 2 - .35, r * .8, .1, .05, 0xa98242, .5, 0, i * .898); }
    const m = k.build(M.skin); m.castShadow = false; return m; };
  return { asm: mk(6.2, .4, { fins: 1, intake: 1 }), vls: mk(5.6, .34, { tint: 0xc3cacc, nose: 0xe4e6e4, boost: 1.1 }), sam: mk(4.6, .19, { fins: 1, nose: 0xd6d8d2 }), rocket: mk(2.4, .15, { tint: 0x59646a, nose: 0x3a4145 }), torp: mk(6, .3, { tint: 0x31453a, nose: 0xa9542c, prop: 1 }), heliM: mk(3, .17, { fins: 1, nose: 0x33393c }) };
}
