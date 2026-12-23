// Smoke, fire, spray, tracers, flashes and the wake/foam map.
import * as THREE from 'three';
import { rand, clamp, lerp, puffAtlas, scorchTexture } from './util.js';

class Particles {
  constructor(scene, max, atlas, lights, fire) {
    this.max = this.cap = max; this.fire = fire; this.list = [];
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.a = at('aP', 4); this.b = at('aC', 4); this.c = at('aR', 4); this.e = at('aV', 4); g.instanceCount = 0; // aR: rotation, puff picture, age, sprite kind; aV: axis and stretch
    this.u = { at: { value: atlas }, sunV: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, amb: { value: new THREE.Color() }, fogC: { value: new THREE.Color() }, fogD: { value: 0 }, L: { value: lights } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: fire ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec4 aP,aC,aR,aV; uniform vec4 L[3]; varying vec2 q,uvA; varying vec4 c; varying vec2 ro; varying vec3 r,gl; varying float d;
void main(){ q=position.xy; c=aC; r=aR.yzw; vec4 v=viewMatrix*vec4(aP.xyz,1.); d=length(v.xyz); vec2 X,Y; float sz=aP.w;
  if(aV.w>0.){ vec3 a=(viewMatrix*vec4(aV.xyz,0.)).xyz; float l=length(a.xy); Y=l>.001?a.xy/l:vec2(0.,1.); X=vec2(Y.y,-Y.x); v.xy+=X*position.x*sz+Y*position.y*(sz+aV.w*l); v.z+=a.z*aV.w*position.y; }
  else { float s=sin(aR.x),k=cos(aR.x); X=vec2(k,s); Y=vec2(-s,k); v.xy+=(X*position.x+Y*position.y)*sz; v.z+=min(sz*.35,d*.1); }
  ro=X; float n=floor(aR.y*15.99); uvA=(vec2(mod(n,4.),floor(n/4.))+q*.485+.5)/4.;
  gl=vec3(0.); for(int i=0;i<3;i++){ vec3 e=L[i].xyz-aP.xyz; gl+=vec3(1.,.46,.16)*L[i].w*.034/(dot(e,e)+500.); }
  gl_Position=projectionMatrix*v; }`,
      fragmentShader: `uniform sampler2D at; uniform vec3 sunV,sunCol,amb,fogC; uniform float fogD; varying vec2 q,uvA; varying vec4 c; varying vec2 ro; varying vec3 r,gl; varying float d; void main(){
        ${fire ? `float a; vec3 col=c.rgb; if(r.z<.5){ vec4 t=texture2D(at,uvA); float h=t.a*(.35+1.1*t.b); h=smoothstep(r.y*.62,r.y*.62+.5,h); a=h; col*=mix(vec3(.9,.2,.04),vec3(1.15,1.,.85),smoothstep(.15,.85,h*(1.15-r.y*.7))); } else if(r.z<1.5){ float l=length(q); a=exp(-l*l*5.)-.0067; } else if(r.z<2.5){ float x=q.x,y=q.y*.5+.5; float w=mix(.95,.22,y)*smoothstep(0.,.12,y+.04); a=smoothstep(w,0.,abs(x))*smoothstep(1.,.25,y); a*=a*1.6; } else { float l=length(q),n=atan(q.y,q.x); a=exp(-l*l*14.)*1.3+pow(max(0.,1.-l),2.)*pow(abs(cos(n*2.)),24.)*.8+pow(max(0.,1.-l*1.25),2.)*pow(abs(cos(n*3.+.6)),40.)*.5; } gl_FragColor=vec4(col*max(a,0.)*c.a*exp(-d*.0001)*.42,1.);`
          : `vec4 t=texture2D(at,uvA); float th=r.y*r.y*.55; float a=smoothstep(th+.02,th+.62,t.a)*c.a; if(a<.004)discard; vec2 n=t.rg*2.-1.; n=ro*n.x+vec2(-ro.y,ro.x)*n.y; vec3 N=normalize(vec3(n,.95)); float s=max(dot(N,sunV)*.62+.38,0.),ao=.62+.76*t.b; float rim=pow(max(-sunV.z,0.),3.)*(1.-t.a)*.9; vec3 col=c.rgb*(sunCol*(s*.36*ao+rim*.3)+amb*(.62+.18*N.y)*ao+gl*(.6+.6*N.z)); float f=1.-exp(-pow(d*fogD,2.)); gl_FragColor=vec4(mix(col,fogC,f),a*smoothstep(2.,14.,d));`} }`
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = fire ? 6 : 5; scene.add(this.mesh);
  }
  add(p) { if (this.list.length < this.cap) { p.t = 0; p.rot = rand(6.28); p.s1 = Math.random(); this.list.push(p); } }
  update(dt, cam, wind) {
    const L = this.list; let n = 0;
    for (let i = 0; i < L.length; i++) { const p = L[i]; p.t += dt; if (p.t >= p.life) continue; const dr = Math.exp(-(p.drag || 0) * dt); p.vx *= dr; p.vy = p.vy * dr - (p.grav || 0) * dt; p.vz *= dr; const w = p.wind || 0; p.x += (p.vx + wind[0] * w) * dt; p.y += p.vy * dt; p.z += (p.vz + wind[1] * w) * dt; p.rot += (p.spin || 0) * dt; if (p.y < -2) continue; L[n++] = p; }
    L.length = n; if (!this.fire) { for (const p of L) p.d = (p.x - cam.x) ** 2 + (p.y - cam.y) ** 2 + (p.z - cam.z) ** 2; L.sort((a, b) => b.d - a.d); }
    const A = this.a.array, B = this.b.array, C = this.c.array, E = this.e.array;
    for (let i = 0; i < n; i++) { const p = L[i], t = p.t / p.life, j = i * 4, al = p.a * Math.min(1, t / (p.in || .06)) * Math.pow(1 - t, p.fade || 1.2); A[j] = p.x; A[j + 1] = p.y; A[j + 2] = p.z; A[j + 3] = lerp(p.r0, p.r1, 1 - Math.pow(1 - t, 2)); const h = this.fire && p.cool ? 1 - t * .8 : 1; B[j] = p.c[0]; B[j + 1] = p.c[1] * h; B[j + 2] = p.c[2] * h * h; B[j + 3] = al; C[j] = p.rot; C[j + 1] = p.s1; C[j + 2] = t; C[j + 3] = p.kind || 0; const st = p.st || 0; if (st) { const dx = p.ax ?? p.vx, dy = p.ay ?? p.vy, dz = p.az ?? p.vz, l = Math.hypot(dx, dy, dz) || 1; E[j] = dx / l; E[j + 1] = dy / l; E[j + 2] = dz / l; } E[j + 3] = p.ax === undefined ? st * Math.min(1, Math.hypot(p.vx, p.vy, p.vz) * .03 + .15) : st; }
    this.g.instanceCount = n; for (const a of [this.a, this.b, this.c, this.e]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
}

const TR = 80, COLS = 5;
export class FX {
  constructor(renderer, scene, noiseTex) {
    this.r = renderer; this.scene = scene; this.lv = [0, 1, 2].map(() => new THREE.Vector4()); const at = puffAtlas(); this.smoke = new Particles(scene, 4600, at, this.lv, false); this.fire = new Particles(scene, 2600, at, this.lv, true); this.shocks = []; this.scorch = new THREE.MeshStandardMaterial({ map: scorchTexture(), transparent: true, depthWrite: false, roughness: .95, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); this.decalG = new THREE.PlaneGeometry(1, 1);
    this.shockG = new THREE.SphereGeometry(1, 40, 20); this.shockM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: 1 } }, vertexShader: 'varying float f;void main(){vec4 v=modelViewMatrix*vec4(position,1.);f=1.-abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz)));gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform float a;varying float f;void main(){gl_FragColor=vec4(vec3(.75,.85,1.)*pow(f,7.)*a,1.);}' }); this.wind = [3.2, 2.2]; this.shake = 0;
    // tracers
    this.trN = 420; const g = this.trG = new THREE.BufferGeometry(); this.trP = new Float32Array(this.trN * 12); this.trC = new Float32Array(this.trN * 12); const ix = []; for (let i = 0; i < this.trN; i++) { const a = i * 4; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.trP, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.trC, 3)); g.setIndex(ix); g.setAttribute('sd', new THREE.BufferAttribute(new Float32Array(this.trN * 4).map((_, i) => i % 2 ? -1 : 1), 1)); this.trM = new THREE.Mesh(g, new THREE.ShaderMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec3 color;attribute float sd;varying vec3 c;varying float s;void main(){c=color;s=sd;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 c;varying float s;void main(){float x=s*s;gl_FragColor=vec4(c*(exp(-x*22.)*1.3+exp(-x*4.)*.22-.006),1.);}' })); this.trM.frustumCulled = false; scene.add(this.trM); this.tr = [];
    this.lights = [0, 1, 2].map(() => ({ position: new THREE.Vector3(), intensity: 0 })); this.lamp = new THREE.PointLight(0xffa050, 0, 420, 1.6); scene.add(this.lamp); // smoke feels all three flashes, solid things the brightest
    this.buildWake();
  }
  setMood(w) { for (const p of [this.smoke, this.fire]) { p.u.sunCol.value.set(w.mood.sunCol).multiplyScalar(w.mood.sunI); p.u.amb.value.set(w.mood.horizon).lerp(new THREE.Color(0xffffff), .3); p.u.fogC.value.set(w.mood.fog); p.u.fogD.value = w.mood.fogD; } this.sunDir = w.sunDir; }
  get hidden() { return [this.smoke.mesh, this.trM, ...this.shocks.map(s => s.m)]; }
  flash(x, y, z, I, c = 0xffa050) { const l = this.lights.reduce((a, b) => a.intensity < b.intensity ? a : b); l.position.set(x, y + 4, z); l.intensity = I; }

  puff(x, y, z, o = {}) { this.smoke.add({ x, y, z, vx: rand(-1, 1), vy: rand(.5, 2), vz: rand(-1, 1), r0: 1.5, r1: 7, life: 3, a: .5, c: [.6, .6, .62], drag: .8, wind: 1, spin: rand(-.3, .3), ...o }); }
  // kind 0 burning gas, 1 soft glow, 2 tapered flame along (ax,ay,az), 3 star flash
  glow(x, y, z, o = {}) { this.fire.add({ x, y, z, vx: 0, vy: 0, vz: 0, r0: 2, r1: 5, life: .3, a: 1, c: [9, 4.2, 1.2], cool: 1, spin: rand(-.8, .8), kind: 0, ...o }); }
  sparks(x, y, z, n, v0, s = 1, up = .5, dir) { for (let i = 0; i < n; i++) { const a = rand(6.28), e = rand(-.15, 1.4), v = rand(.35, 1) * v0; let vx = Math.cos(a) * Math.cos(e) * v, vy = Math.sin(e) * v * (.6 + up), vz = Math.sin(a) * Math.cos(e) * v; if (dir) { vx = vx * .3 + dir[0] * v; vy = vy * .3 + dir[1] * v; vz = vz * .3 + dir[2] * v; } this.fire.add({ x, y, z, vx, vy, vz, r0: .24 * s, r1: .09 * s, st: 2.6 * s, kind: 1, life: rand(.5, 1.8), a: 1, grav: 24, drag: .45, c: [16, 8.5, 3], cool: 1, fade: .7 }); } }
  shock(x, y, z, R, life = .42, a = .5) { const m = new THREE.Mesh(this.shockG, this.shockM.clone()); m.position.set(x, y, z); m.renderOrder = 7; this.scene.add(m); this.shocks.push({ m, R, life, a, t: 0 }); if (this.shocks.length > 8) this.dropShock(this.shocks.shift()); }
  dropShock(s) { this.scene.remove(s.m); s.m.material.dispose(); }
  explosion(x, y, z, s = 1) {
    this.flash(x, y, z, 11000 * s); this.glow(x, y, z, { kind: 3, r0: 26 * s, r1: 40 * s, life: .13, c: [16, 11, 6] }); this.glow(x, y, z, { kind: 1, r0: 16 * s, r1: 34 * s, life: .34, c: [7, 3.2, 1], fade: 2 });
    if (s > .7) this.shock(x, y, z, 62 * s);
    for (let i = 0; i < 15 * s + 5; i++) { const a = rand(6.28), e = rand(-.2, 1.4), v = rand(5, 25) * s; this.glow(x + rand(-2, 2) * s, y + rand(-1, 2) * s, z + rand(-2, 2) * s, { vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v + 6, vz: Math.sin(a) * Math.cos(e) * v, r0: 3.4 * s, r1: rand(8, 15) * s, life: rand(.45, 1.35), drag: 2.3, c: [4.6, 2.5, .85], fade: .8, in: .02 }); }
    this.sparks(x, y, z, 22 * s, 95 * Math.sqrt(s), .7 + s * .5);
    if (s > .9) for (let i = 0; i < 7; i++) { const a = rand(6.28), v = rand(24, 46), up = rand(20, 42); for (let j = 0; j < 8; j++) { const t = j * .11, k = .07 + j * .02; this.puff(x + Math.cos(a) * v * t, y + up * t - 9 * t * t, z + Math.sin(a) * v * t, { vx: Math.cos(a) * v * .25, vy: up * .2, vz: Math.sin(a) * v * .25, r0: 2.1 - j * .2, r1: 5.8 - j * .45, life: 1.6 + j * .25, a: .7, c: [k, k, k], grav: 2, in: .02 }); if (j > 4) this.glow(x + Math.cos(a) * v * t, y + up * t - 9 * t * t, z + Math.sin(a) * v * t, { r0: 1.3, r1: .4, life: .3 + j * .05 }); } }
    if (y < 25) this.foam(x, z, 6 * s, 34 * s, 3.2, .8);
    for (let i = 0; i < 17 * s + 4; i++) { const a = rand(6.28), v = rand(3, 13) * s, k = rand(.05, .16); this.puff(x, y, z, { vx: Math.cos(a) * v, vy: rand(4, 16) * s, vz: Math.sin(a) * v, r0: 4 * s, r1: rand(13, 25) * s, life: rand(3, 7.5), a: .9, c: [k * 1.06, k, k * .94], drag: .9, in: .1 }); }
    for (let i = 0; i < 6 * s; i++) { const k = rand(.05, .1); this.puff(x + rand(-3, 3) * s, y + 3 * s, z + rand(-3, 3) * s, { vx: 0, vy: rand(15, 24) * s, vz: 0, r0: 4 * s, r1: rand(15, 22) * s, life: rand(5, 9), a: .85, c: [k, k, k], drag: .55, in: .12 }); }
  }
  splash(x, z, s = 1) {
    for (let i = 0; i < 6 * s + 4; i++) this.puff(x + rand(-.8, .8) * s, 1, z + rand(-.8, .8) * s, { vx: rand(-1.4, 1.4) * s, vy: rand(17, 34) * Math.sqrt(s), vz: rand(-1.4, 1.4) * s, ax: rand(-.08, .08), ay: 1, az: 0, st: rand(3, 8) * s, r0: .9 * s, r1: rand(1.8, 3.2) * s, life: rand(1.3, 2.3), a: .8, c: [1, 1.04, 1.08], grav: 17, drag: .2, wind: .2 });
    for (let i = 0; i < 10 * s + 6; i++) { const a = rand(6.28), v = rand(4, 13) * s; this.puff(x, .8, z, { vx: Math.cos(a) * v, vy: rand(5, 15) * Math.sqrt(s), vz: Math.sin(a) * v, st: rand(.6, 2.2) * s, r0: .5 * s, r1: rand(1.2, 2.6) * s, life: rand(.9, 1.7), a: .7, c: [.95, 1, 1.05], grav: 17, drag: .25, wind: .3 }); }
    for (let i = 0; i < 4 * s + 2; i++) this.puff(x, 2, z, { vx: rand(-3, 3) * s, vy: rand(3, 9) * s, vz: rand(-3, 3) * s, r0: 2 * s, r1: rand(6, 10) * s, life: rand(2, 3.6), a: .3, c: [.9, .96, 1.02], drag: 1 });
    this.foam(x, z, 5 * s, 17 * s, 8);
  }
  muzzle(x, y, z, dx, dy, dz, s = 1) {
    this.flash(x, y, z, 5200 * s); const F = (ax, ay, az, len, w, life, c) => this.glow(x + ax * len * .5, y + ay * len * .5, z + az * len * .5, { kind: 2, ax, ay, az, st: len * .5, r0: w * .8, r1: w, life, c, spin: 0, fade: .8, in: .01 });
    F(dx, dy, dz, 15 * s, 2.6 * s, .12, [15, 8.5, 3.4]); F(dx, dy, dz, 9 * s, 1.5 * s, .09, [18, 15, 10]); for (const q of [-1, 1]) F(dx * .35 + dz * q * .9, dy + .15, dz * .35 - dx * q * .9, 6 * s, 1.5 * s, .09, [12, 6, 2]);
    this.glow(x + dx, y + dy, z + dz, { kind: 3, r0: 6 * s, r1: 9 * s, life: .09, c: [14, 9, 4.5] }); this.glow(x + dx * 3 * s, y + dy * 3 * s, z + dz * 3 * s, { r0: 1.6 * s, r1: 4.6 * s, vx: dx * 22, vy: dy * 22, vz: dz * 22, life: .26, c: [6, 3, 1], drag: 5 }); this.sparks(x, y, z, 9 * s, 85, .55 * s, .1, [dx, dy, dz]);
    for (let i = 0; i < 12 * s; i++) { const v = rand(6, 42) * s, k = rand(.5, .72); this.puff(x + dx * 2, y + dy * 2, z + dz * 2, { vx: dx * v + rand(-2, 2), vy: dy * v + rand(0, 2), vz: dz * v + rand(-2, 2), r0: 1 * s, r1: rand(4, 8.5) * s, life: rand(1.4, 3.2), a: .55, c: [k, k * .98, k * .95], drag: 2.2, in: .03 }); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, c = Math.cos(a) * 11 * s, n = Math.sin(a) * 11 * s; this.puff(x + dx * 3, y + dy * 3, z + dz * 3, { vx: dz * c + dx * 9, vy: n + dy * 9, vz: -dx * c + dz * 9, r0: .7 * s, r1: 2.8 * s, life: .95, a: .38, c: [.75, .74, .72], drag: 2.6 }); } // smoke ring
    this.foam(x + dx * 14 * s, z + dz * 14 * s, 4 * s, 15 * s, 1.5, .6); for (let i = 0; i < 6 * s; i++) this.puff(x + dx * rand(6, 20) * s, 1, z + dz * rand(6, 20) * s, { vx: dx * 9 + rand(-3, 3), vy: rand(1, 4), vz: dz * 9 + rand(-3, 3), r0: 1.2, r1: 5 * s, life: 1.2, a: .3, c: [.92, .97, 1], drag: 1.6 });
  }
  // fire and smoke pouring out of a launch cell or canister; dir points along the exhaust
  blast(x, y, z, dir, s = 1) {
    const [a, b, c] = dir; this.flash(x, y, z, 4200 * s); this.glow(x + a * 4 * s, y + b * 4 * s, z + c * 4 * s, { kind: 2, ax: a, ay: b, az: c, st: 5 * s, r0: 1.5 * s, r1: 2.3 * s, life: .16, c: [14, 8, 3.2], spin: 0, in: .01 }); this.glow(x, y, z, { kind: 1, r0: 4 * s, r1: 7 * s, life: .14, c: [9, 5, 2] });
    for (let i = 0; i < 3; i++) this.glow(x, y, z, { vx: a * 14 + rand(-7, 7), vy: b * 14 + rand(0, 5), vz: c * 14 + rand(-7, 7), r0: 1.2 * s, r1: 4.2 * s, life: rand(.2, .5), drag: 2 }); this.sparks(x, y, z, 4, 45, .5, .3, [a * .5, Math.abs(b) * .4, c * .5]);
    for (let i = 0; i < 6; i++) { const q = rand(6.28), v = rand(7, 21), k = rand(.74, .98); this.puff(x, y, z, { vx: Math.cos(q) * v + a * 12, vy: rand(0, 5) + Math.max(0, b) * 7, vz: Math.sin(q) * v + c * 12, r0: 1.8 * s, r1: rand(7, 13) * s, life: rand(2.4, 5.2), a: .72, c: [k, k * .985, k * .96], drag: 1.5, in: .03 }); }
  }
  // burn mark stuck to whatever the shot hit
  mark(ship, from, at, size) {
    const now = performance.now(); if (now - (this.markT || -1e3) < 90) return; this.markT = now; const d = new THREE.Vector3().subVectors(at, from); if (d.lengthSq() < .01) return; d.normalize(); this.ray ||= new THREE.Raycaster(); this.ray.set(new THREE.Vector3().copy(at).addScaledVector(d, -30), d); this.ray.far = 75; const h = this.ray.intersectObjects(ship.hitMeshes ||= ship.root.children.filter(o => o.isMesh && o.castShadow), false)[0]; if (!h || !h.face) return;
    const n = h.face.normal.clone(), local = ship.root.worldToLocal(h.point.clone()); const back = ship.root.worldToLocal(h.point.clone().sub(d)).sub(local); if (n.dot(back) < 0) n.negate(); const m = new THREE.Mesh(this.decalG, this.scorch); m.position.copy(local).addScaledVector(n, .12); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); m.rotateZ(rand(6.28)); m.scale.setScalar(size); m.receiveShadow = true; ship.root.add(m); (ship.marks ||= []).push(m); if (ship.marks.length > 16) ship.root.remove(ship.marks.shift()); this.sparks(h.point.x, h.point.y, h.point.z, 10, 55, .6, .4, [-d.x * .5, .3, -d.z * .5]);
  }
  tracer(ax, ay, az, bx, by, bz, life = .12, w = .22, c = [9, 5, 1.6]) { if (this.tr.length < this.trN) this.tr.push({ ax, ay, az, bx, by, bz, t: life, life, w, c }); }

  // ---- foam map: world-space top view, r = foam, b = hull shade
  wakeSize(n) { if (this.rt.width != n) { this.rt.setSize(n, n); this.wakeH = n < 2048 ? 820 : 1000; this.wu.H.value = this.wakeH; this.oceanU.wakeH.value = this.wakeH; } }
  // one of everything, so no shader compiles in the middle of a fight
  warm(s) { const p = s.pos; this.explosion(p.x, 10, p.z, 1); this.tracer(p.x, 9, p.z, p.x + 9, 9, p.z); const o = p.clone(); o.y = 5; const f = o.clone(); f.x += 30; f.z += 30; this.mark(s, f, o, 1); }
  buildWake() {
    this.wakeH = 1000; this.wakeC = new THREE.Vector2(); this.rt = new THREE.WebGLRenderTarget(2048, 2048, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
    this.ws = new THREE.Scene(); this.wc = new THREE.Camera(); this.wu = { c: { value: this.wakeC }, H: { value: this.wakeH } };
    const vs = 'attribute vec4 d; varying vec4 v; varying vec2 w; uniform vec2 c; uniform float H; void main(){v=d; w=position.xz; gl_Position=vec4((position.x-c.x)/H,(position.z-c.y)/H,0.,1.);}';
    const mk = fs => new THREE.ShaderMaterial({ uniforms: this.wu, vertexShader: vs, fragmentShader: 'varying vec4 v; varying vec2 w;' + fs, depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    // v: across, age 0..1, strength
    this.wakeMat = mk(`void main(){float x=abs(v.x),a=v.y; float core=smoothstep(.36+a*.12,.05,x)*exp(-a*2.6)*1.1; float arm=smoothstep(.62,.9,x)*smoothstep(1.,.94,x)*exp(-a*3.4)*.95; float mid=smoothstep(1.,.5,x)*.42*exp(-a*3.2); float f=max(max(core,arm),mid)*v.z*smoothstep(1.,.8,a); gl_FragColor=vec4(f,0.,0.,1.);}`);
    // v: x,z in hull units, speed
    this.hullMat = mk(`void main(){float h=pow(max(v.y,0.),2.2); float r=abs(v.x)-(1.-h)*.95; float in_=1.-smoothstep(-.1,.75,r+max(abs(v.y)-1.,0.)*3.); float edge=smoothstep(.5,.0,abs(r-.12))*step(abs(v.y),1.03); float f=edge*(.35+.65*smoothstep(-1.,.9,v.y))*v.z; gl_FragColor=vec4(f,0.,in_,1.);}`);
    this.spotMat = mk(`void main(){float l=length(v.xy); gl_FragColor=vec4(smoothstep(1.,.3,l)*v.z,0.,0.,1.);}`);
    this.spots = []; const n = 90; const geo = (verts, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts * 3), 3)); g.setAttribute('d', new THREE.BufferAttribute(new Float32Array(verts * 4), 4)); g.setIndex(idx); return g; }; this.geo = geo;
    const q = n => { const ix = []; for (let i = 0; i < n; i++) { const a = i * 4; ix.push(a, a + 1, a + 2, a, a + 2, a + 3); } return ix; };
    this.spotG = geo(n * 4, q(n)); this.spotM = new THREE.Mesh(this.spotG, this.spotMat); this.hullG = geo(12 * 4, q(12)); this.hullM = new THREE.Mesh(this.hullG, this.hullMat); for (const m of [this.spotM, this.hullM]) { m.frustumCulled = false; this.ws.add(m); } this.trails = new Map();
  }
  foam(x, z, r0, r1, life, a = 1) { if (this.spots.length >= 90) this.spots.shift(); this.spots.push({ x, z, r0, r1, life, t: 0, a }); }
  addTrail(s) { const ix = []; for (let i = 0; i < TR - 1; i++) for (let c = 0; c < COLS - 1; c++) { const a = i * COLS + c; ix.push(a, a + 1, a + COLS, a + 1, a + COLS + 1, a + COLS); } const m = new THREE.Mesh(this.geo(TR * COLS, ix), this.wakeMat); m.frustumCulled = false; this.ws.add(m); this.trails.set(s, { m, pts: [] }); }
  clear() { this.shocks.forEach(s => this.dropShock(s)); this.shocks = []; for (const t of this.trails.values()) { this.ws.remove(t.m); t.m.geometry.dispose(); } this.trails.clear(); this.spots.length = 0; this.smoke.list.length = this.fire.list.length = this.tr.length = 0; }
  updateWake(dt, ships, focus) {
    const tx = this.wakeH * 2 / this.rt.width; this.wakeC.set(Math.round(focus.x / tx) * tx, Math.round(focus.z / tx) * tx);
    let h = 0; const hp = this.hullG.attributes.position.array, hd = this.hullG.attributes.d.array;
    for (const s of ships) {
      const T = this.trails.get(s); if (!T) continue; const L = s.def.L, B = s.def.B, sx = Math.sin(s.heading), cx = Math.cos(s.heading), P = T.pts; for (const p of P) p.t += dt;
      const st = { x: s.pos.x - sx * L * .36, z: s.pos.z - cx * L * .36, h: s.heading, t: 0, v: Math.min(1, Math.abs(s.speed) / 13) };
      if (!P.length || Math.hypot(st.x - P[0].x, st.z - P[0].z) > 11) { if (s.alive || P.length) P.unshift(s.alive ? st : { ...st, v: 0 }); if (P.length > TR - 1) P.pop(); }
      const A = T.m.geometry.attributes.position.array, D = T.m.geometry.attributes.d.array;
      for (let i = 0; i < TR; i++) { const p = i == 0 ? st : P[Math.min(i - 1, P.length - 1)], w = B * .52 + Math.min(p.t * 1.5, 60) * (.35 + p.v * .65), c = Math.cos(p.h), n = Math.sin(p.h), age = Math.min(1, p.t / 58); for (let j = 0; j < COLS; j++) { const u = j / (COLS - 1) * 2 - 1, k = i * COLS + j; A[k * 3] = p.x + c * u * w; A[k * 3 + 2] = p.z - n * u * w; D[k * 4] = u; D[k * 4 + 1] = age; D[k * 4 + 2] = Math.pow(p.v, .7); } }
      T.m.geometry.attributes.position.needsUpdate = T.m.geometry.attributes.d.needsUpdate = true;
      if (h < 12 && s.pos.y > -8) { const v = Math.min(1, Math.abs(s.speed) / 13); [[-1.8, -1.12], [1.8, -1.12], [1.8, 1.12], [-1.8, 1.12]].forEach(([a, b], i) => { const k = h * 4 + i, lx = a * B / 2, lz = b * L / 2; hp[k * 3] = s.pos.x + cx * lx + sx * lz; hp[k * 3 + 2] = s.pos.z - sx * lx + cx * lz; hd[k * 4] = a; hd[k * 4 + 1] = b; hd[k * 4 + 2] = .16 + v * .85; }); h++; }
    }
    this.hullG.setDrawRange(0, h * 6); this.hullG.attributes.position.needsUpdate = this.hullG.attributes.d.needsUpdate = true;
    this.spots = this.spots.filter(s => (s.t += dt) < s.life); const A = this.spotG.attributes.position.array, D = this.spotG.attributes.d.array;
    this.spots.forEach((s, i) => { const t = s.t / s.life, r = lerp(s.r0, s.r1, Math.sqrt(t)), a = (1 - t) * s.a; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], j) => { const k = i * 4 + j; A[k * 3] = s.x + u * r; A[k * 3 + 2] = s.z + v * r; D[k * 4] = u; D[k * 4 + 1] = v; D[k * 4 + 2] = a; }); });
    this.spotG.setDrawRange(0, this.spots.length * 6); this.spotG.attributes.position.needsUpdate = this.spotG.attributes.d.needsUpdate = true;
    const r = this.r, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(); r.setClearColor(0, 1); r.setRenderTarget(this.rt); r.clear(); r.render(this.ws, this.wc); r.setRenderTarget(null); r.setClearColor(cc, ca);
  }
  update(dt, cam) {
    const v = this.sunDir.clone().transformDirection(cam.matrixWorldInverse); this.smoke.u.sunV.value.copy(v); { const l = this.lights.reduce((a, b) => a.intensity > b.intensity ? a : b); this.lamp.position.copy(l.position); this.lamp.intensity = l.intensity; } this.lights.forEach((l, i) => this.lv[i].set(l.position.x, l.position.y, l.position.z, l.intensity)); this.smoke.update(dt, cam.position, this.wind); this.fire.update(dt, cam.position, this.wind); this.shocks = this.shocks.filter(s => { s.t += dt; const t = s.t / s.life; if (t >= 1) { this.dropShock(s); return false; } s.m.scale.setScalar(s.R * (.12 + .88 * Math.sqrt(t))); s.m.material.uniforms.a.value = s.a * (1 - t) * (1 - t); return true; });
    for (const l of this.lights) { l.intensity *= Math.exp(-dt * 9); if (l.intensity < 5) l.intensity = 0; } this.shake *= Math.exp(-dt * 5);
    this.tr = this.tr.filter(t => (t.t -= dt) > 0); const P = this.trP, C = this.trC, a = new THREE.Vector3(), b = new THREE.Vector3(), o = new THREE.Vector3();
    this.tr.forEach((t, i) => { a.set(t.ax, t.ay, t.az); b.set(t.bx, t.by, t.bz); o.copy(b).sub(a).cross(a.clone().sub(cam.position)).normalize().multiplyScalar(2.4 * t.w * Math.max(1, a.distanceTo(cam.position) / 420)); const k = i * 12, f = t.t / t.life; [[a, 1, .1], [a, -1, .1], [b, 1, 1], [b, -1, 1]].forEach(([p, s, h], j) => { P[k + j * 3] = p.x + o.x * s; P[k + j * 3 + 1] = p.y + o.y * s; P[k + j * 3 + 2] = p.z + o.z * s; for (let q = 0; q < 3; q++) C[k + j * 3 + q] = t.c[q] * f * h; }); });
    this.trG.setDrawRange(0, this.tr.length * 6); this.trG.attributes.position.needsUpdate = this.trG.attributes.color.needsUpdate = true;
  }
}
