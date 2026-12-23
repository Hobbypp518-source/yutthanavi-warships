// Battle simulation: ships, weapons, air defence, bots, rules.
import * as THREE from 'three';
import { clamp, lerp, rand, pick, wrapAngle, smooth } from './util.js';
import { CLASSES, shipModel, weaponMeshes, makeHeli, jetMesh, trimModels } from './ships.js';
import { HALF } from './world.js';
import { play } from './sound.js';

export const WEAPONS = [
  { id: 'asm', name: 'จรวดต่อต้านเรือ', hint: 'ล็อกเป้า บินเลียดน้ำ เกาะบังได้', n: 4, reload: 23, range: 4200, dmg: 15000, lock: 1 },
  { id: 'vls', name: 'จรวดยิงแนวดิ่ง', hint: 'ล็อกเป้า พุ่งลงจากด้านบน ข้ามเกาะได้', n: 6, reload: 28, range: 3700, dmg: 9200, lock: 1 },
  { id: 'gun', name: 'ปืนใหญ่เรือ', hint: 'กดค้างยิงต่อเนื่อง ช่วยเล็งเมื่ออยู่ใกล้เป้า', n: 1, reload: 1.7, range: 3200, dmg: 3500 },
  { id: 'rocket', name: 'จรวดพื้นสู่พื้นชุด', hint: 'ยิงถล่มเป็นชุด ระยะใกล้', n: 16, reload: 19, range: 1900, dmg: 2400 },
  { id: 'torp', name: 'ตอร์ปิโด', hint: 'ช้าแต่แรงมาก สกัดไม่ได้', n: 2, reload: 34, range: 2600, dmg: 29000 },
  { id: 'heli', name: 'เฮลิคอปเตอร์', hint: 'บินไปโจมตีเป้าที่ล็อกเอง', n: 1, reload: 75, range: 4200, dmg: 6000, lock: 1 }
];
export const SKILLS = [
  { key: 'Q', id: 'repair', name: 'ซ่อมเรือ', n: 4, cd: 45 }, { key: 'E', id: 'decoy', name: 'เป้าลวง', n: 6, cd: 28 },
  { key: 'F', id: 'load', name: 'เร่งบรรจุ', n: 2, cd: 60 }, { key: 'G', id: 'radar', name: 'เรดาร์', n: 3, cd: 50 }
];
export const TELE = [-.3, 0, .5, 1];
const SIGHT = 3500, SUBSIGHT = 1700, V = new THREE.Vector3();
const NAMES = [['กัปตันนาวา', 'WaterMAN', 'RIFF', 'ฉลามอันดามัน'], ['Iceberg', 'พายุเหนือ', 'KRAKEN', 'Seawolf', 'Typhoon']];
export const LEVELS = { easy: { name: 'ง่าย', foe: .8, reload: 1.3, aim: 1.8 }, normal: { name: 'ปกติ', foe: 1, reload: 1.12, aim: 1.15 }, hard: { name: 'ยาก', foe: 1.12, reload: 1, aim: .75 } };

// Nested additive cones: white-hot core, orange plume, both fading to nothing at the tail.
function makeFlame(k = 1) {
  const g = new THREE.Group(), cone = (r, l, c) => { const G = new THREE.CylinderGeometry(r * .3, r, l, 14, 6, true).rotateX(-Math.PI / 2).translate(0, 0, -l / 2), p = G.attributes.position, C = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const t = -p.getZ(i) / l, f = Math.pow(1 - t, 1.8) * (.75 + .25 * Math.cos(t * 26) * (1 - t)); C.set([c[0] * f, c[1] * f * (1 - t * .3), c[2] * f * (1 - t * .7)], i * 3); } G.setAttribute('color', new THREE.BufferAttribute(C, 3)); return new THREE.Mesh(G, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); };
  g.add(cone(.5 * k, 9 * k, [1.9, .85, .25]), cone(.28 * k, 4.6 * k, [4, 3.1, 2])); g.position.z = -3.4; return g;
}

class Ship {
  constructor(game, id, team, name, x, z, h, player) {
    Object.assign(this, { game, id, team, name, player, def: CLASSES[id], heading: h, speed: 0, tele: 1, rudder: 0, alive: true, cool: WEAPONS.map(() => 0), sk: SKILLS.map(s => ({ n: s.n, cd: 0 })), boost: 0, regen: 0, fires: [], pitch: 0, roll: 0, sink: 0, aaT: rand(.3), samT: rand(3, 7), dealt: 0, kills: 0, taken: 0, hits: 0, shot: 0, seen: 0, seenT: 0, ai: { t: rand(), side: pick([-1, 1]), hold: rand(4, 9) }, aimYaw: h, smokeT: 0 });
    this.pos = new THREE.Vector3(x, 0, z); this.max = this.hp = this.def.hp; this.m = shipModel(id); this.root = this.m.root; this.root.rotation.order = 'YXZ'; this.root.position.copy(this.pos); this.root.rotation.y = h; game.scene.add(this.root); game.fx.addTrail(this);
  }
  get vmax() { return this.def.knots * .5144 * 1.12; }
  world(p, o = new THREE.Vector3()) { return o.set(p[0], p[1], p[2]).applyMatrix4(this.root.matrixWorld); }
  vel(o = new THREE.Vector3()) { return o.set(Math.sin(this.heading) * this.speed, 0, Math.cos(this.heading) * this.speed); }
  dist(s) { return Math.hypot(s.pos.x - this.pos.x, s.pos.z - this.pos.z); }
  contains(p, pad = 1.5) { const dx = p.x - this.pos.x, dz = p.z - this.pos.z, s = Math.sin(this.heading), c = Math.cos(this.heading), lz = dx * s + dz * c, lx = dx * c - dz * s, L = this.def.L / 2; if (Math.abs(lz) > L + pad || Math.abs(lx) > this.def.B / 2 + pad) return false; return p.y < (Math.abs(lz) < L * .55 ? this.m.H * .72 : this.def.free + 5); }
}

export class Game {
  constructor(scene, world, fx, emit) { Object.assign(this, { scene, world, fx, emit, ships: [], shots: [], events: [], time: 0, left: 600, over: false, running: false }); this.meshes = weaponMeshes(); this.shellG = new THREE.SphereGeometry(.4, 6, 4); this.cam = new THREE.Vector3(); this.flame = makeFlame(); this.after_ = makeFlame(1.25); this.shotG = null; }
  clear() { for (const s of this.ships) { this.scene.remove(s.root); if (s.bird) this.scene.remove(s.bird.g); } for (const m of this.shots) m.g && this.scene.remove(m.g); this.ships = []; this.shots = []; this.events = []; this.fx.clear(); }
  start(id, level) {
    this.clear(); this.level = LEVELS[level]; this.time = 0; this.left = 600; this.over = false; this.running = true; const ids = this.pickFleet(id), slots = [0, -520, 520, -1040, 1040];
    trimModels(new Set(ids));
    // both fleets field the same five classes
    ids.forEach((k, i) => this.ships.push(new Ship(this, k, 0, i ? NAMES[0][i - 1] : 'คุณ', slots[i], 2280 - Math.abs(slots[i]) * .1, Math.PI, i == 0)));
    ids.forEach((k, i) => this.ships.push(new Ship(this, k, 1, NAMES[1][i], -slots[i], -2280 + Math.abs(slots[i]) * .1, 0, false)));
    this.me = this.ships[0]; this.target = null; this.lock = 0; for (const s of this.ships) if (!s.player) s.tele = 3;
  }
  // four escorts that suit the flagship; the enemy gets the same five
  pickFleet(id) {
    const me = CLASSES[id], all = Object.keys(CLASSES).filter(k => k != id), out = [id], take = f => { const l = all.filter(k => !out.includes(k) && f(CLASSES[k])); if (l.length) out.push(pick(l)); };
    const small = me.tons < 1500 && !me.sub, main = c => small ? c.tons < 2700 && !c.sub && !c.cv : ['FF', 'DD', 'CG'].includes(c.type) && c.tons > 2500; if (!small && Math.random() < .45) take(c => (c.cv || c.sub || c.type == 'LH') && c.tons > 1500 && c.type != me.type); while (out.length < 5) take(main); return out;
  }
  // a single ship cruising, for the port screen
  showcase(id) { this.clear(); this.level = LEVELS.normal; this.over = this.running = false; this.time = 0; this.left = 600; this.target = null; trimModels(new Set([id]), 3); const s = this.me = new Ship(this, id, 0, 'คุณ', -250, 2350, Math.PI / 2, true); s.tele = 2; s.speed = 6; this.ships.push(s); }
  after(t, fn) { this.events.push({ t: this.time + t, fn }); }
  dcam(p) { return p.distanceTo(this.cam); }
  foes(s) { return this.ships.filter(o => o.team != s.team && o.alive); }

  // ---------- firing
  ready(s, i) { return s.alive && s.def.arms.includes(i) && s.cool[i] <= 0; }
  fire(s, i, target, aim) {
    const w = WEAPONS[i]; if (!s.def.arms.includes(i)) return 'none'; if (!this.ready(s, i)) return 'wait'; if (w.lock && (!target || !target.alive)) return 'nolock'; if (target && w.lock && s.dist(target) > w.range) return 'range';
    const rl = s.player || s.team == 0 ? (s.player ? 1 : 1.12) : this.level.reload; s.cool[i] = w.reload * s.def.reload * rl * (i == 5 && s.def.cv ? .55 : 1) * (i == 4 && s.def.sub ? .6 : 1); s.shot++; const dmg = w.dmg * s.def.atk * (s.team ? this.level.foe : 1), P = s.m.pts;
    if (w.id == 'asm') { const rel = wrapAngle(Math.atan2(target.pos.x - s.pos.x, target.pos.z - s.pos.z) - s.heading), side = rel > 0 ? 1 : -1; let pts = P.asm.filter(p => p[3] == side); if (!pts.length) pts = P.asm; for (let k = 0; k < w.n; k++) this.after(k * .55, () => s.alive && this.missile(s, 'asm', pts[(k * 3 + (s.shot % 3)) % pts.length], target, dmg)); }
    if (w.id == 'vls') for (let k = 0; k < w.n; k++) this.after(k * .42, () => s.alive && this.missile(s, 'vls', pick(P.vls), target, dmg));
    if (w.id == 'gun') this.gun(s, aim, dmg);
    if (w.id == 'rocket') for (let k = 0; k < w.n; k++) this.after(k * .14, () => { if (!s.alive) return; const a = s.player && !this.auto ? this.aim : aim, p = s.world(P.rocket[k % P.rocket.length]); const d = Math.hypot(a.x - p.x, a.z - p.z), sp = 14 + d * .022; this.ball(s, p, { x: a.x + rand(-sp, sp), y: 3, z: a.z + rand(-sp, sp) }, 230, 16, dmg, 'rocket'); play('rocket', this.dcam(p)); const dx = a.x - p.x, dz = a.z - p.z, l = Math.hypot(dx, dz) || 1; this.fx.blast(p.x, p.y, p.z, [-dx / l, -.2, -dz / l], .55); this.fx.glow(p.x + dx / l * 2, p.y + 1, p.z + dz / l * 2, { kind: 3, r0: 3, r1: 5, life: .08, c: [11, 7, 3] }); });
    if (w.id == 'torp') for (let k = 0; k < w.n; k++) this.after(k * .8, () => { if (!s.alive) return; const a = s.player && !this.auto ? this.aim : aim, rel = wrapAngle(Math.atan2(a.x - s.pos.x, a.z - s.pos.z) - s.heading), pt = P.torp.find(p => p[3] == (rel > 0 ? 1 : -1)) || P.torp[0], p = s.world(pt), g = this.meshes.torp.clone(); this.scene.add(g); const h = Math.atan2(a.x - p.x, a.z - p.z) + (k - .5) * .05; this.shots.push({ kind: 'torp', s, team: s.team, pos: p, h, v: 38, y: 0, t: 0, life: 75, dmg, g, puff: 0 }); play('splash', this.dcam(p)); });
    if (w.id == 'heli') this.launchHeli(s, target, dmg);
    if (s.player) this.emit('fired', i); s.seenT = Math.max(s.seenT, 5); return 'ok';
  }
  solve(p, to, v, g) { const d = Math.hypot(to.x - p.x, to.z - p.z), a = .5 * Math.asin(clamp(g * d / (v * v), 0, .98)); return { d, a, t: d / (v * Math.cos(a)) }; }
  lead(s, t, v = 430, g = 14) { let tt = s.dist(t) / v; const vel = t.vel(), o = new THREE.Vector3(); for (let i = 0; i < 3; i++) { o.copy(t.pos).addScaledVector(vel, tt); tt = this.solve(s.pos, o, v, g).t; } o.y = 5; return o; }
  ball(s, p, to, v, g, dmg, kind) { const q = this.solve(p, to, v, g), h = Math.atan2(to.x - p.x, to.z - p.z), vy = Math.sin(q.a) * v + (to.y - p.y) / Math.max(q.t, .5), c = Math.cos(q.a) * v; let m = null; if (kind == 'rocket') { m = this.meshes.rocket.clone(); this.scene.add(m); } this.shots.push({ kind, s, team: s.team, pos: new THREE.Vector3().copy(p), vel: new THREE.Vector3(Math.sin(h) * c, vy, Math.cos(h) * c), grav: g, t: 0, life: 14, dmg, g: m, puff: 0 }); return h; }
  gun(s, aim, dmg) {
    const g = s.m.guns[(s.gi = (s.gi || 0) + 1) % s.m.guns.length], b = g.children.find(c => c.name == 'barrel'), big = g.userData.big, p = b.localToWorld(new THREE.Vector3(0, 0, g.userData.len)), d = Math.hypot(aim.x - p.x, aim.z - p.z), sp = 3 + d * .0075;
    const h = this.ball(s, p, { x: aim.x + rand(-sp, sp), y: aim.y ?? 4, z: aim.z + rand(-sp, sp) }, 430, 14, dmg, 'shell'); const el = this.solve(p, aim, 430, 14).a; this.fx.muzzle(p.x, p.y, p.z, Math.sin(h), Math.sin(el), Math.cos(h), big ? 2.6 : 1); b.position.z -= big ? 2 : 1.1; s.recoil = 1; play('gun', this.dcam(p)); if (s.player) this.fx.shake = Math.max(this.fx.shake, .25);
  }
  missile(s, kind, pt, target, dmg) {
    const p = s.world(pt), g = this.meshes[kind].clone(); this.scene.add(g); let d = new THREE.Vector3(0, 1, 0); if (kind == 'asm' && pt[3]) { const c = Math.cos(s.heading), n = Math.sin(s.heading); d.set(c * pt[3] * .9, .5, -n * pt[3] * .9).normalize(); }
    this.shots.push({ kind, s, team: s.team, pos: p, dir: d, v: 32, vmax: kind == 'asm' ? 165 : 150, target, dmg, t: 0, life: 52, g, puff: 0, jx: rand(-1, 1), jz: rand(-1, 1), air: 1 }); play('launch', this.dcam(p)); this.fx.flash(p.x, p.y, p.z, 4000);
    const o = kind == 'asm' && pt[3] ? [-d.x, -d.y * .4, -d.z] : [0, 1, 0]; for (let i = 0; i < 6; i++) this.after(i * .07, () => { const q = s.world(pt); this.fx.blast(q.x, q.y, q.z, i % 2 ? [0, 1, 0] : o, 1.1 - i * .07); });
  }
  launchHeli(s, target, dmg) { const j = s.def.cv && s.def.arms.includes(5) && s.m.helo.userData.jet, g = j ? jetMesh(s.def.nat, true) : makeHeli(s.def.nat); g.traverse(o => { if (o.name == 'disc') o.visible = true; }); g.position.copy(s.m.helo.getWorldPosition(V)); g.rotation.y = s.heading; this.scene.add(g); s.m.helo.visible = false; s.bird = { g, jet: j, target, dmg, t: 0, left: 6, cd: 5, h: s.heading, v: 0, back: false, ang: rand(6.28) }; }
  skill(s, i) {
    const k = s.sk[i]; if (!s.alive || k.n <= 0 || k.cd > 0) return false; k.n--; k.cd = SKILLS[i].cd; const id = SKILLS[i].id;
    if (id == 'repair') { s.regen = 8; s.fires.length = 0; if (s.player) play('heal'); }
    if (id == 'decoy') { const p = s.pos; for (let j = 0; j < 26; j++) { const a = rand(6.28), v = rand(18, 40); this.fx.glow(p.x, 16, p.z, { vx: Math.cos(a) * v, vy: rand(14, 34), vz: Math.sin(a) * v, kind: 3, r0: 5.5, r1: 3, life: rand(1.8, 3.4), grav: 14, drag: .7, c: [13, 9.5, 5.5], cool: 0, fade: .5 }); for (let k = 1; k < 7; k++) { const t = k * .13; this.fx.puff(p.x + Math.cos(a) * v * t * .85, 16 + 22 * t - 7 * t * t, p.z + Math.sin(a) * v * t * .85, { vx: Math.cos(a) * 3, vy: 1, vz: Math.sin(a) * 3, r0: .7, r1: 2.8, life: 2.6, a: .4, c: [.9, .9, .92], in: .1 + k * .03 }); } if (j % 2) this.fx.puff(p.x + Math.cos(a) * 30, 22, p.z + Math.sin(a) * 30, { vx: Math.cos(a) * 7, vz: Math.sin(a) * 7, vy: 3, r0: 6, r1: 20, life: 6, a: .55, c: [.85, .85, .88] }); } play('rocket', this.dcam(p)); for (const m of this.shots) if (m.air && m.target == s && m.pos.distanceTo(p) < 1700 && Math.random() < .78) { const a = rand(6.28); m.target = null; m.lost = new THREE.Vector3(p.x + Math.cos(a) * 190, 0, p.z + Math.sin(a) * 190); } }
    if (id == 'load') s.boost = 14; if (id == 'radar') for (const f of this.foes(s)) f.seenT = Math.max(f.seenT, 20); if (s.player) play('click'); return true;
  }

  // ---------- damage
  hurt(t, dmg, from, at, kind) {
    if (!t.alive || this.over) return; dmg *= rand(.88, 1.12); const crit = Math.random() < .08; if (crit) dmg *= 1.5; dmg = Math.min(dmg, t.hp); t.hp -= dmg; t.taken += dmg; if (from) { from.dealt += dmg; from.hits++; }
    if (kind && dmg > 5000 && Math.random() < .5 && t.fires.length < 4) { const s = Math.sin(t.heading), c = Math.cos(t.heading), dx = at.x - t.pos.x, dz = at.z - t.pos.z; t.fires.push({ x: clamp(dx * c - dz * s, -t.def.B * .3, t.def.B * .3), z: clamp(dx * s + dz * c, -t.def.L * .36, t.def.L * .36), t: 16, from }); }
    if (kind && from?.player) this.emit('damage', { dmg, at, crit, t }); if (t.player && kind) { this.fx.shake = Math.max(this.fx.shake, Math.min(1, dmg / 12000)); this.emit('hurt', { from, dmg }); }
    if (t.hp <= 0) this.kill(t, from);
  }
  kill(t, from) {
    t.alive = false; t.hp = 0; t.list = pick([-1, 1]); t.trim = pick([-1, 1]); if (from) from.kills++; this.emit('kill', { t, from }); play('boom', this.dcam(t.pos)); if (this.target == t) this.target = null;
    for (let i = 0; i < 6; i++) this.after(i * .45 + rand(.3), () => { const z = rand(-.36, .36) * t.def.L, p = t.world([rand(-3, 3), 9, z]); this.fx.explosion(p.x, p.y, p.z, rand(1, 1.9)); play('boom', this.dcam(p)); });
    for (let i = 0; i < 4; i++) t.fires.push({ x: rand(-3, 3), z: lerp(-.32, .32, i / 3) * t.def.L, t: 30 }); this.check();
  }
  check() { const a = this.ships.filter(s => s.team == 0 && s.alive), b = this.ships.filter(s => s.team == 1 && s.alive); if (this.over) return; const hp = l => l.reduce((n, s) => n + s.hp / s.max, 0); if (!a.length || !b.length || this.left <= 0) { this.over = true; const d = hp(a) - hp(b); this.after(4.5, () => this.emit('end', { win: Math.abs(d) < .05 ? 0 : Math.sign(d), a: a.length, b: b.length, hpA: hp(a), hpB: hp(b) })); } }

  // ---------- main step
  update(dt) {
    this.time += dt; if (this.running && !this.over) { this.left -= dt; if (this.left <= 0) { this.left = 0; this.check(); } }
    const due = this.events.filter(e => e.t <= this.time); if (due.length) { this.events = this.events.filter(e => e.t > this.time); due.forEach(e => e.fn()); }
    for (const s of this.ships) { if (s.alive) { this.sense(s, dt); if (!s.player || this.auto) this.think(s, dt); this.timers(s, dt); this.defend(s, dt); } this.move(s, dt); if (s.bird) this.flyHeli(s, dt); }
    this.collide(); this.updateShots(dt);
  }
  timers(s, dt) { const f = dt * (s.boost > 0 ? 2 : 1); s.boost -= dt; for (let i = 0; i < 6; i++) if (!(i == 5 && s.bird)) s.cool[i] = Math.max(0, s.cool[i] - f); for (const k of s.sk) k.cd = Math.max(0, k.cd - dt); if (s.regen > 0) { s.regen -= dt; s.hp = Math.min(s.max, s.hp + s.max * .2 / 8 * dt); } for (const q of s.fires) if (!this.over) this.hurt(s, 420 * dt, q.from, s.pos, null); }
  sense(s, dt) { s.seenT -= dt; s.seen = s.seenT > 0 || this.ships.some(o => o.alive && o.team != s.team && o.dist(s) < (s.def.sub ? SUBSIGHT : SIGHT)); }
  move(s, dt) {
    const w = this.world, d = s.def, want = s.alive ? TELE[s.tele] * s.vmax : 0, acc = s.alive ? 1.15 : .8; s.speed += clamp(want - s.speed, -acc * dt * 1.2, acc * dt); s.rud = (s.rud || 0) + clamp((s.alive ? s.rudder : 0) - (s.rud || 0), -dt * .9, dt * .9);
    const tr = s.rud * d.turn * .062 * clamp(Math.abs(s.speed) / (s.vmax * .55), 0, 1) * Math.sign(s.speed || 1); s.heading = wrapAngle(s.heading + tr * dt); s.speed *= 1 - Math.abs(tr) * dt * .8; const n = Math.sin(s.heading), c = Math.cos(s.heading); s.pos.x += n * s.speed * dt; s.pos.z += c * s.speed * dt;
    const lim = HALF - 120; if (Math.abs(s.pos.x) > lim || Math.abs(s.pos.z) > lim) { s.pos.x = clamp(s.pos.x, -lim, lim); s.pos.z = clamp(s.pos.z, -lim, lim); s.speed *= 1 - dt * .6; if (s.player) this.emit('edge'); }
    for (const q of [.5, .25, 0, -.25, -.5]) { const x = s.pos.x + n * d.L * q, z = s.pos.z + c * d.L * q; if (w.height(x, z) > -2.8) { const e = 12, gx = w.height(x + e, z) - w.height(x - e, z), gz = w.height(x, z + e) - w.height(x, z - e), l = Math.hypot(gx, gz) || 1; s.pos.x -= gx / l * dt * 14; s.pos.z -= gz / l * dt * 14; s.speed *= 1 - dt * .9; if (s.player) this.emit('ground'); } }
    const L = d.L * .36, B = d.B * .5, h1 = w.waveHeight(s.pos.x + n * L, s.pos.z + c * L), h2 = w.waveHeight(s.pos.x - n * L, s.pos.z - c * L), h3 = w.waveHeight(s.pos.x + c * B, s.pos.z - n * B), h4 = w.waveHeight(s.pos.x - c * B, s.pos.z + n * B), k = 1 - Math.exp(-dt * 1.3), y = (h1 + h2 + h3 + h4) * .18;
    s.pitch += ((h2 - h1) / (2 * L) * .8 - s.pitch) * k; s.roll += ((h3 - h4) / (2 * B) * .28 + tr * Math.abs(s.speed) / s.vmax * 1.1 - s.roll) * k; s.bob = (s.bob || 0) + (y - (s.bob || 0)) * k; if (!s.alive) s.sink += dt; const k2 = smooth(3, 34, s.sink);
    s.pos.y = s.bob - k2 * (s.m.H + 22); s.root.position.copy(s.pos); s.root.rotation.set(s.pitch + k2 * .42 * (s.trim || 0), s.heading, s.roll + smooth(0, 26, s.sink) * .75 * (s.list || 0)); s.root.visible = s.sink < 36; s.root.updateMatrixWorld();
    const dc = this.dcam(s.pos); s.m.detail.visible = dc < 1300 * (this.zoom || 1); for (const r of s.m.radars) r.rotation.y += dt * 1.6;
    // turret follows its aim point
    const a = s.aimAt; if (s.alive) for (const g of s.m.guns) { const ty = a ? Math.atan2(a.x - s.pos.x, a.z - s.pos.z) - s.heading : g.userData.rest; g.rotation.y += clamp(wrapAngle(ty - g.rotation.y), -dt * 1.5, dt * 1.5); const b = g.children.find(o => o.name == 'barrel'), el = a ? this.solve(s.pos, a, 430, 14).a + .02 : .03; b.rotation.x += (-el - b.rotation.x) * Math.min(1, dt * 4); const rz = g.userData.z; b.position.z += (rz - b.position.z) * Math.min(1, dt * 7); }
    // funnel haze, bow spray, fires
    if ((s.smokeT -= dt) <= 0 && dc < 2600 * (this.zoom || 1) && s.root.visible) {
      s.smokeT = .11; if (s.alive) { for (const f of s.m.pts.funnel) if (Math.random() < .5) { const p = s.world(f, V); this.fx.puff(p.x, p.y, p.z, { vy: 5, r0: 1.4, r1: 9, life: 3.2, a: .10 + .1 * Math.abs(s.speed) / s.vmax, c: [.22, .22, .24] }); } }
      const v = Math.abs(s.speed) / s.vmax; if (v > .35 && dc < 1500 && s.alive) for (const q of [-1, 1]) { const p = s.world([q * d.B * .16, 1, d.L * .44], V); this.fx.puff(p.x, 1.2 + s.bob, p.z, { vx: q * c * 6 * v + n * s.speed * .5, vz: -q * n * 6 * v + c * s.speed * .5, vy: rand(3, 8) * v, r0: .9, r1: 3.8, life: 1.3, a: .42 * v, c: [.92, .97, 1], grav: 9, drag: .4, rough: 1.3 }); }
      for (const f of s.fires) { const p = s.world([f.x, d.free + 4, f.z], V); if (p.y < -1) continue; const k = rand(.03, .1); this.fx.puff(p.x, p.y + 2, p.z, { vx: rand(-1, 1), vy: rand(6, 10), vz: rand(-1, 1), r0: 2.5, r1: rand(13, 21), life: rand(5, 8), a: .6, c: [k, k, k], drag: .25, wind: 1.6 }); this.fx.glow(p.x + rand(-2, 2), p.y, p.z + rand(-2, 2), { vy: rand(5, 9), r0: 2.6, r1: 1.2, life: rand(.4, .8), c: [6, 2.3, .5], in: .2 }); }
    }
    s.fires = s.fires.filter(f => (f.t -= dt) > 0); if (!s.alive && s.sink > 6 && s.sink < 32 && Math.random() < dt * 7) this.fx.foam(s.pos.x + rand(-.4, .4) * d.L * n, s.pos.z + rand(-.4, .4) * d.L * c, 8, 26, 8);
  }
  collide() { const A = this.ships; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j]; if (!a.root.visible || !b.root.visible || a.dist(b) > 260) continue; for (const p of [-.36, -.12, .12, .36]) for (const q of [-.36, -.12, .12, .36]) { const dx = b.pos.x + Math.sin(b.heading) * b.def.L * q - a.pos.x - Math.sin(a.heading) * a.def.L * p, dz = b.pos.z + Math.cos(b.heading) * b.def.L * q - a.pos.z - Math.cos(a.heading) * a.def.L * p, d = Math.hypot(dx, dz) || 1, r = (a.def.L + b.def.L) * .075 + 3; if (d < r) { const o = (r - d) * .12; a.pos.x -= dx / d * o; a.pos.z -= dz / d * o; b.pos.x += dx / d * o; b.pos.z += dz / d * o; a.speed *= .985; b.speed *= .985; } } } }

  defend(s, dt) {
    s.aaT -= dt; s.samT -= dt; if (s.aaT > 0) return; s.aaT = .17; let best = null, bd = 1050, far = null, fd = 2500;
    for (const m of this.shots) { if (!m.air || m.team == s.team || m.kind == 'sam' || m.dead) continue; const d = m.pos.distanceTo(s.pos), mine = m.target == s; if (d < bd && (mine || d < 620)) { bd = d; best = m; } if (d > 700 && d < fd && !m.sam && m.t > 2.2) { fd = d; far = m; } }
    if (far && s.samT <= 0) { s.samT = 7.5 / s.def.aa; far.sam = 1; const p = s.world(pick(s.m.pts.vls)), g = this.meshes.sam.clone(); this.scene.add(g); this.shots.push({ kind: 'sam', s, team: s.team, pos: p, dir: new THREE.Vector3(0, 1, 0), v: 60, vmax: 330, target: far, t: 0, life: 14, g, puff: 0 }); play('rocket', this.dcam(p)); }
    if (!best) return; for (const g of s.m.ciws) { const p = g.getWorldPosition(new THREE.Vector3()); p.y += 2; g.rotation.y = Math.atan2(best.pos.x - p.x, best.pos.z - p.z) - s.heading; const j = () => rand(-1, 1) * bd * .012; for (let i = 0; i < 4; i++) { const a = rand(.02, .75), b = a + rand(.05, .14); this.fx.tracer(lerp(p.x, best.pos.x + j(), a), lerp(p.y, best.pos.y + j(), a), lerp(p.z, best.pos.z + j(), a), lerp(p.x, best.pos.x + j(), b), lerp(p.y, best.pos.y + j(), b), lerp(p.z, best.pos.z + j(), b), .13); } const hx = Math.sin(g.rotation.y + s.heading), hz = Math.cos(g.rotation.y + s.heading), up = clamp((best.pos.y - p.y) / bd, -.1, .8); this.fx.glow(p.x + hx * 4.4, p.y + up * 3, p.z + hz * 4.4, { kind: 2, ax: hx, ay: up, az: hz, st: 1.7, r0: .7, r1: .9, life: .07, c: [14, 8, 3], spin: 0, in: .01 }); this.fx.glow(p.x + hx * 3, p.y, p.z + hz * 3, { kind: 3, r0: 1.6, r1: 2.4, life: .05, c: [11, 7, 3] }); this.fx.puff(p.x + hx * 3.4, p.y, p.z + hz * 3.4, { vx: hx * 9, vy: 1, vz: hz * 9, r0: .5, r1: 2.6, life: 1.1, a: .3, c: [.7, .7, .7], drag: 2 }); if (Math.random() < .35 && best.pos.y < 40) this.fx.puff(best.pos.x + rand(-26, 26), .6, best.pos.z + rand(-26, 26), { vx: 0, vy: rand(6, 12), vz: 0, ax: 0, ay: 1, az: 0, st: 1.6, r0: .4, r1: 1, life: .8, a: .6, c: [1, 1, 1], grav: 16 }); }
    play('ciws', this.dcam(s.pos)); if (Math.random() < .046 * s.def.aa * (.75 + (1 - bd / 1050) * .6)) { this.fx.explosion(best.pos.x, best.pos.y, best.pos.z, .55); play('boom', this.dcam(best.pos) * 1.6); best.dead = 1; if (s.player) this.emit('intercept'); }
  }

  updateShots(dt) {
    const w = this.world; for (const m of this.shots) {
      if (m.dead) continue; m.t += dt; if (m.t > m.life) { if (m.air) this.fx.explosion(m.pos.x, m.pos.y, m.pos.z, .4); m.dead = 1; continue; } const p = m.pos;
      if (m.kind == 'torp') {
        const t = this.ships.find(s => s.alive && s.team != m.team && Math.hypot(s.pos.x - p.x, s.pos.z - p.z) < 420); if (t && m.t > 2) m.h += clamp(wrapAngle(Math.atan2(t.pos.x - p.x, t.pos.z - p.z) - m.h), -dt * .16, dt * .16); p.x += Math.sin(m.h) * m.v * dt; p.z += Math.cos(m.h) * m.v * dt; p.y = m.t < 1 ? Math.max(-1.2, p.y - dt * 9) : -1.2; m.g.position.copy(p); m.g.rotation.set(0, m.h, 0); if ((m.puff -= dt) <= 0) { m.puff = .42; this.fx.foam(p.x, p.z, 2.2, 7, 7, .85); }
        if (m.t > .8) for (const s of this.ships) if (s != m.s && s.root.visible && s.contains(V.set(p.x, 0, p.z), 1)) { m.dead = 1; this.fx.splash(p.x, p.z, 3); this.fx.explosion(p.x, 4, p.z, 1.5); play('boom', this.dcam(p)); if (s.team != m.team) this.hurt(s, m.dmg, m.s, p, 'torp'); break; } if (w.height(p.x, p.z) > -1.5) { m.dead = 1; this.fx.splash(p.x, p.z, 2); play('boom', this.dcam(p)); } continue;
      }
      if (m.vel) { m.vel.y -= m.grav * dt; const o = p.clone(); p.addScaledVector(m.vel, dt); if (m.kind == 'shell') { const l = Math.min(1, m.t * 8) * .055; this.fx.tracer(p.x - m.vel.x * l, p.y - m.vel.y * l, p.z - m.vel.z * l, p.x, p.y, p.z, .02, .34, [14, 7.5, 2.8]); if (m.t < 5 && this.dcam(p) < 900) this.fx.glow(p.x, p.y, p.z, { kind: 1, r0: 1.1, r1: 1, life: .03, c: [8, 4.5, 1.8], in: .001, fade: .1 }); } else { m.g.position.copy(p); m.g.lookAt(p.x + m.vel.x, p.y + m.vel.y, p.z + m.vel.z); if ((m.puff -= dt) <= 0 && m.t < 2.6) { m.puff = .035; this.fx.puff(p.x, p.y, p.z, { vx: 0, vy: 0, vz: 0, r0: .7, r1: 3.2, life: 2, a: .5, c: [.8, .8, .82] }); const v = m.vel.length(); this.fx.glow(p.x - m.vel.x / v * 3, p.y - m.vel.y / v * 3, p.z - m.vel.z / v * 3, { kind: 2, ax: -m.vel.x / v, ay: -m.vel.y / v, az: -m.vel.z / v, st: 2.6, r0: .7, r1: .5, life: .09, c: [13, 7, 2.6], vx: m.vel.x, vy: m.vel.y, vz: m.vel.z, spin: 0 }); } }
        this.impact(m, o, m.kind == 'shell' ? .62 : .6); continue; }
      // guided
      const t = m.target; let g; if (m.kind == 'sam') { if (!t || t.dead) { m.dead = 1; this.fx.puff(p.x, p.y, p.z, { r1: 9 }); continue; } g = t.pos; if (p.distanceTo(g) < 16 + m.v * dt) { m.dead = 1; if (Math.random() < .6) { t.dead = 1; this.fx.explosion(p.x, p.y, p.z, .6); if (m.s.player) this.emit('intercept'); } else { this.fx.explosion(p.x, p.y, p.z, .28); t.sam = 0; } play('boom', this.dcam(p) * 1.5); continue; } }
      else { const T = t && (t.alive || t.sink < 8) ? t.pos : (m.lost ||= t ? t.pos.clone() : new THREE.Vector3(p.x + m.dir.x * 900, 0, p.z + m.dir.z * 900)), d = Math.hypot(T.x - p.x, T.z - p.z); g = V; const lt = t ? clamp(d / m.vmax, 0, 8) * .9 : 0; g.set(T.x, 5, T.z); if (t) { g.x += Math.sin(t.heading) * (t.speed * lt + m.jx * t.def.L * .3); g.z += Math.cos(t.heading) * (t.speed * lt + m.jx * t.def.L * .3); }
        if (m.kind == 'vls') { if (m.t < 2) g.set(p.x + m.jx * 20, 400, p.z + m.jz * 20); else if (d > 620) g.y = Math.min(330, d * .4) + 40; } else { if (m.t < 1.1) g.set(p.x + m.dir.x * 100, p.y + 45, p.z + m.dir.z * 100); else g.y = d > 420 ? 11 + Math.sin(m.t * 1.7 + m.jx * 3) * 1.5 : 6; if (m.t >= 1.1) { const k = Math.min(d, 230) / (d || 1); g.x = p.x + (g.x - p.x) * k; g.z = p.z + (g.z - p.z) * k; } } if (m.t > 1.2) { const nx = m.jx * Math.sin(m.t * 1.3) * Math.min(28, d * .03), l = d || 1; g.x += (T.z - p.z) / l * nx; g.z -= (T.x - p.x) / l * nx; } }
      m.v = Math.min(m.vmax, m.v + dt * (m.kind == 'sam' ? 190 : 62)); const want = new THREE.Vector3().subVectors(g, p).normalize(), ang = m.dir.angleTo(want), mx = (m.kind == 'sam' ? 3.4 : m.kind == 'heliM' ? 1.8 : 1.35) * dt; if (ang > .0001) m.dir.lerp(want, Math.min(1, mx / ang)).normalize(); const o = p.clone(); p.addScaledVector(m.dir, m.v * dt); m.g.position.copy(p); m.g.lookAt(V.copy(p).add(m.dir));
      const near = this.dcam(p) < 1500, gap = near ? (m.t < 2.6 ? 2.6 : 5) : 16, big = m.kind == 'sam' ? 3.4 : near ? 5 : 8; m.puff += m.v * dt;
      while (m.puff >= gap) { m.puff -= gap; const k = rand(.78, .95), q = 5 + m.puff; this.fx.puff(p.x - m.dir.x * q, p.y - m.dir.y * q, p.z - m.dir.z * q, { vx: rand(-.6, .6), vy: rand(-.2, .8), vz: rand(-.6, .6), r0: near ? 1.7 : 2.4, r1: big * 1.15, life: near ? 3 : 3.6, a: .5, c: [k, k, k], drag: .4 }); }
      if (!m.fl) { m.fl = this.flame.clone(); m.g.add(m.fl); } const boost = m.t < 1.6 ? 1.7 : 1; m.fl.scale.set(boost, boost, rand(.75, 1.2) * boost);
      this.fx.glow(p.x - m.dir.x * 5, p.y - m.dir.y * 5, p.z - m.dir.z * 5, { kind: 1, r0: 2.6 * boost, r1: 2.2 * boost, life: Math.max(.034, dt * 1.6), c: [5, 2.8, 1.1], vx: m.dir.x * m.v, vy: m.dir.y * m.v, vz: m.dir.z * m.v, in: .001, fade: .2, cool: 0 });
      if (near && m.t < 2.2) for (let i = 0; i < 2; i++) this.fx.glow(p.x - m.dir.x * rand(7, 13), p.y - m.dir.y * rand(7, 13), p.z - m.dir.z * rand(7, 13), { vx: rand(-2, 2) - m.dir.x * 12, vy: rand(-2, 2) - m.dir.y * 12, vz: rand(-2, 2) - m.dir.z * 12, r0: .9, r1: 2.3, life: rand(.12, .3), c: [6, 3, 1] });
      if (m.kind == 'asm' && near && p.y < 16 && Math.random() < dt * 24) this.fx.puff(p.x - m.dir.x * 10, 1, p.z - m.dir.z * 10, { vx: m.dir.z * rand(-9, 9), vy: rand(2, 6), vz: -m.dir.x * rand(-9, 9), r0: 1, r1: 4.5, life: 1.3, a: .34, c: [.93, .98, 1.03], grav: 5 });
      if (m.kind != 'sam') this.impact(m, o, m.kind == 'heliM' ? .7 : 1.05);
    }
    this.shots = this.shots.filter(m => { if (m.dead && m.g) this.scene.remove(m.g); return !m.dead; });
  }
  impact(m, o, size) {
    const p = m.pos, n = Math.max(1, Math.ceil(o.distanceTo(p) / 6)), q = new THREE.Vector3(); for (let i = 1; i <= n; i++) {
      q.lerpVectors(o, p, i / n); if (m.t > .35 && q.y < 60) for (const s of this.ships) if (s != m.s && s.team != m.team && s.root.visible && s.sink < 12 && s.contains(q)) { m.dead = 1; q.y = Math.max(q.y, 5); this.fx.explosion(q.x, q.y, q.z, size); play('boom', this.dcam(q)); if (this.dcam(q) < 1500) this.fx.mark(s, o, q, (m.kind == 'shell' || m.kind == 'rocket' ? 5 : 10) * rand(.8, 1.3)); this.hurt(s, m.dmg, m.s, q.clone(), m.kind); return; }
      const h = this.world.height(q.x, q.z); if (h > 0 && q.y < h) { m.dead = 1; this.fx.explosion(q.x, h + 1, q.z, size * .8); play('boom', this.dcam(q)); return; } if (q.y < 0 && m.t > .3) { m.dead = 1; this.fx.splash(q.x, q.z, m.vel ? 1.15 : 2); play('splash', this.dcam(q)); return; } }
  }
  flyHeli(s, dt) {
    const b = s.bird, J = b.jet, VM = J ? 125 : 52, g = b.g, p = g.position; b.t += dt; g.traverse(o => { if (o.name == 'rotor') o.rotation.y += dt * 24 * (o.userData.dir || 1); if (o.name == 'tail') o.rotation.x += dt * 30; });
    const home = s.m.helo.getWorldPosition(new THREE.Vector3()); if (!s.alive && s.sink > 4) { b.back = true; if (b.t > 90) { this.scene.remove(g); s.bird = null; } } if (!b.target?.alive && !b.back) { b.target = this.foes(s).filter(f => f.seen).sort((x, y) => x.dist(s) - y.dist(s))[0]; if (!b.target) b.back = true; }
    let to = home, alt = J ? 150 : 75; if (!b.back) { b.ang += dt * (J ? .125 : .1); to = V.set(b.target.pos.x + Math.cos(b.ang) * 900, 0, b.target.pos.z + Math.sin(b.ang) * 900); } alt = Math.max(alt, this.world.height(p.x + Math.sin(b.h) * 120, p.z + Math.cos(b.h) * 120) + 45); const d = Math.hypot(to.x - p.x, to.z - p.z);
    if (b.t < 5) alt = Math.min(alt, home.y + b.t * (J ? 4 : 7)); if (b.back && d < (J ? 420 : 160)) alt = home.y + d * .4; const vm = b.back ? Math.min(VM, d * .4 + s.speed + 1) : VM; b.v += clamp((b.t < (J ? .4 : 2.5) ? s.speed : vm) - b.v, -dt * (J ? 26 : 14), dt * (J ? 34 : 9)); const dh = clamp(wrapAngle(Math.atan2(to.x - p.x, to.z - p.z) - b.h), -dt * .75, dt * .75); if (b.t > (J ? 2 : 2.5)) b.h += dh; p.x += Math.sin(b.h) * b.v * dt; p.z += Math.cos(b.h) * b.v * dt; p.y += clamp(alt - p.y, -dt * 11, dt * (J ? 24 : 11)); g.rotation.order = 'YXZ'; g.rotation.set(J ? -clamp((alt - p.y) * .01, -.2, .3) : b.v * .004, b.h, -dh / dt * (J ? 1.1 : .35) || 0); if (J) { if (!b.ab) { b.ab = new THREE.Group(); for (const [x, y, z] of g.userData.noz) { const f = this.after_.clone(); f.position.set(x, y, z - .8); b.ab.add(f); } g.add(b.ab); if (this.dcam(p) < 1200) for (let i = 0; i < 26; i++) this.fx.puff(p.x + Math.sin(b.h) * i * 2.4, p.y + .4, p.z + Math.cos(b.h) * i * 2.4, { vx: rand(-3, 3), vy: rand(.5, 2.5), vz: rand(-3, 3), r0: .8, r1: rand(2.5, 5), life: rand(1.6, 3.4), a: .3, c: [.95, .97, 1] }); } b.ab.visible = b.t < 11 || Math.abs(dh / dt) > .5; b.ab.children.forEach(f => f.scale.set(1, 1, rand(.8, 1.15))); const bank = Math.abs(dh / dt); if ((b.vp = (b.vp || 0) + b.v * dt) > 7 && this.dcam(p) < 1600) { b.vp = 0; const c = Math.cos(g.rotation.z), n = Math.sin(g.rotation.z); if (bank > .22 && b.t > 3) for (const q of [-1, 1]) this.fx.puff(p.x + Math.cos(b.h) * q * 5.4 * c, p.y + 2 + q * 5.4 * n, p.z - Math.sin(b.h) * q * 5.4 * c, { vx: 0, vy: 0, vz: 0, r0: .35, r1: 1.2, life: 1.3, a: .4, c: [1, 1, 1], wind: .3 }); if (b.t < 11) this.fx.puff(p.x - Math.sin(b.h) * 14, p.y + 2, p.z - Math.cos(b.h) * 14, { vx: 0, vy: 0, vz: 0, r0: .8, r1: 4, life: 1.6, a: .13, c: [.3, .3, .32] }); } }
    if (!b.back) { b.cd -= dt; const T = b.target, dd = Math.hypot(T.pos.x - p.x, T.pos.z - p.z); if (b.cd <= 0 && dd < 1700 && T.seen) { b.cd = J ? 2.6 : 3.6; b.left--; const m = this.meshes.heliM.clone(); this.scene.add(m); this.shots.push({ kind: 'heliM', s, team: s.team, pos: p.clone().setY(p.y - 1), dir: new THREE.Vector3(Math.sin(b.h), -.1, Math.cos(b.h)), v: 60, vmax: 185, target: T, dmg: b.dmg, t: .4, life: 20, g: m, puff: 0, jx: rand(-1, 1), jz: 0, air: 1 }); play('rocket', this.dcam(p)); this.fx.glow(p.x, p.y, p.z, { kind: 3, r0: 4, r1: 7, life: .1, c: [12, 8, 4] }); if (!b.left) b.back = true; } }
    else if (d < (J ? 16 : 9) && s.alive) { this.scene.remove(g); s.m.helo.visible = true; s.bird = null; }
  }

  // ---------- bots
  think(s, dt) {
    const a = s.ai, L = this.level; a.t -= dt; a.hold -= dt; if (a.hold < 0) { a.hold = rand(14, 28); a.side = Math.random() < .6 ? a.side : -a.side; a.pref = rand(1500, 2600); }
    if (a.t <= 0) {
      a.t = rand(.5, .9); const vis = this.foes(s).filter(f => f.seen); let best = null, bs = 1e9; for (const f of vis) { const q = s.dist(f) * (.65 + .35 * f.hp / f.max) * (f == a.target ? .8 : 1) + this.ships.filter(o => o.ai.target == f && o != s && o.team == s.team).length * 260; if (q < bs) { bs = q; best = f; } } a.target = best;
      const near = best || this.foes(s).sort((x, y) => x.dist(s) - y.dist(s))[0]; let h = near ? Math.atan2(near.pos.x - s.pos.x, near.pos.z - s.pos.z) : s.heading, d = near ? s.dist(near) : 9e9; const weak = s.hp < s.max * .3, pf = (a.pref || 2100) * (weak ? 1.5 : 1); s.tele = 3;
      if (best) { if (d < pf * .62) { h += a.side * 2.2; } else if (d < pf) { h += a.side * 1.45; s.tele = weak ? 3 : 2; } else h += a.side * .45; }
      for (const o of this.ships) if (o != s && o.root.visible && s.dist(o) < 330) { const r = Math.atan2(o.pos.x - s.pos.x, o.pos.z - s.pos.z), k = wrapAngle(h - r); if (Math.abs(k) < 1.1) h = r + Math.sign(k || 1) * 1.1; }
      const safe = q => { for (const r of [110, 200, 300, 420, 560]) { const x = s.pos.x + Math.sin(q) * r, z = s.pos.z + Math.cos(q) * r; if (Math.max(Math.abs(x), Math.abs(z)) > HALF - 170 || this.world.height(x, z) > -6) return false; } return true; }; let ok = h; for (const o of [0, .3, -.3, .6, -.6, .95, -.95, 1.35, -1.35, 1.8, -1.8, 2.4, -2.4, 3.1]) if (safe(h + o * a.side)) { ok = h + o * a.side; break; } a.h = ok; if (Math.abs(wrapAngle(ok - s.heading)) > 1.2) s.tele = Math.min(s.tele, 3);
      const inc = this.shots.filter(m => m.air && m.target == s && m.pos.distanceTo(s.pos) < 1100).length; if (inc >= 3 && Math.random() < .45 / L.aim) this.skill(s, 1); if (s.hp < s.max * .55 && Math.random() < .5) this.skill(s, 0); if (best && s.hp < s.max * .75 && Math.random() < .03) this.skill(s, 2);
      a.los = best && !this.world.blocked(s.pos.x, s.pos.z, best.pos.x, best.pos.z, 9);
    }
    s.rudder = clamp(wrapAngle((a.h ?? s.heading) - s.heading) * 2.2, -1, 1); s.jam = Math.abs(s.speed) < 1.6 && this.time > 15 ? (s.jam || 0) + dt : 0; if (s.jam > 5 && !(s.back > 0)) s.back = 9; if ((s.back = (s.back || 0) - dt) > 0) { s.tele = 0; s.rudder = -s.rudder; s.jam = 0; } const t = a.target; if (!t || !t.alive || this.over) { s.aimAt = null; return; } const d = s.dist(t), er = (s.team ? L.aim : 1.1) * (5 + d * .011), ld = this.lead(s, t); s.aimAt = ld;
    if ((a.f = (a.f ?? rand(1, 7)) - dt) < 0) { a.f = rand(1.2, 4); const o = WEAPONS.map((w, i) => i).filter(i => i != 2 && !(i == 5 && s.bird) && this.ready(s, i) && d < WEAPONS[i].range * .92 && !(i == 0 && !a.los) && !(i == 4 && (d > 1700 || !a.los)) && !(i == 3 && !a.los)); if (o.length) { const i = pick(o); this.fire(s, i, t, i == 3 ? this.lead(s, t, 230, 16) : i == 4 ? V.copy(t.pos).addScaledVector(t.vel(), d / 38 * .9).clone() : ld); } }
    if (d < 2900 && this.ready(s, 2) && a.los) this.fire(s, 2, t, { x: ld.x + rand(-er, er), y: 5, z: ld.z + rand(-er, er) });
  }
}
