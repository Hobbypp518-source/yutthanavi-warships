// Boot, camera, input and the frame loop.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { World, MOODS } from './world.js';
import { FX } from './fx.js';
import { Game, WEAPONS, LEVELS, TELE } from './game.js';
import { CLASSES, setNight } from './ships.js';
import { NATIONS, TYPES } from './fleet.js';
import { Hud, $ } from './hud.js';
import { clamp, lerp, wrapAngle } from './util.js';
import { initSound, setSound, sound, play, engine } from './sound.js';

const store = { get(k, d) { try { return localStorage.getItem('yutha-' + k) || d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('yutha-' + k, v); } catch { } } };
const coarse = matchMedia('(pointer:coarse)').matches; if (coarse) document.body.classList.add('coarse');
const tick = (p, t) => { document.querySelector('.bar i').style.width = p + '%'; if (t) document.querySelector('#load p').textContent = t; return new Promise(r => setTimeout(r, 20)); };

const QUAL = { auto: { name: 'อัตโนมัติ' }, high: { name: 'สูงสุด' }, low: { name: 'ลื่น' } };
const opt = { ship: store.get('ship', 'shenzhen'), mood: store.get('mood', 'arctic'), level: store.get('level', 'normal'), qual: store.get('qual', 'auto') };
if (!CLASSES[opt.ship]) opt.ship = 'shenzhen'; if (!MOODS[opt.mood]) opt.mood = 'arctic'; if (!LEVELS[opt.level]) opt.level = 'normal'; if (!QUAL[opt.qual]) opt.qual = 'auto';

let renderer, scene, cam, composer, bloom, world, fx, game, hud, mode = 'menu', pr = 1, gradeP;
const look = { yaw: Math.PI, pitch: -.02, dist: 185, scope: false, sf: 0 }, keys = {}, st = { weapon: 0, aimDist: 0, good: false, scope: false, yaw: 0, fov: 1, intercepts: 0 }; let firing = false, menuA = .7, last = 0, alarmT = 0, slow = 0, fpsT = 0, fpsN = 0, noLock = false, dead = null;

async function boot() {
  await tick(8, 'กำลังเตรียมทะเล');
  try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }); } catch { $('load').querySelector('p').textContent = 'เครื่องนี้เปิด WebGL 2 ไม่ได้ ลองใช้ Chrome, Edge หรือ Safari รุ่นใหม่'; return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.setClearColor(0, 1); renderer.info.autoReset = false;
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(50, 1, 2, 30000); world = new World(renderer, scene); await tick(45, 'กำลังสร้างหมู่เกาะ');
  fx = new FX(renderer, scene, world.noiseTex); world.ocean.material.uniforms.wake.value = fx.rt.texture; world.ocean.material.uniforms.wakeC.value = fx.wakeC; world.ocean.material.uniforms.wakeH.value = fx.wakeH; game = new Game(scene, world, fx, on); hud = new Hud(renderer, world);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: coarse ? 0 : 4 }); composer = new EffectComposer(renderer, rt); composer.addPass(new RenderPass(scene, cam));
  // one bad pixel would spread through the bloom blur and black out the frame
  composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;varying vec2 u;float k(float x){return x>=0.&&x<60.?x:(x>=60.?60.:0.);}void main(){vec3 c=texture2D(tDiffuse,u).rgb;c=vec3(k(c.r),k(c.g),k(c.b));float m=max(max(c.r,c.g),c.b);if(m>1.5)c*=(1.5+3.2*(1.-exp(-(m-1.5)*.16)))/m;gl_FragColor=vec4(c,1.);}' })); bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .32, .55, 1.15); composer.addPass(bloom); composer.addPass(new OutputPass());
  gradeP = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, dead: { value: 0 }, rain: { value: 0 }, flash: { value: 0 }, shaft: { value: 0 }, asp: { value: 1 }, sun: { value: new THREE.Vector3() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D tDiffuse;uniform float t,dead,rain,flash,shaft,asp;uniform vec3 sun;varying vec2 u;
float h(float n){return fract(sin(n)*43758.5453);}
float drops(vec2 p,float s,float v){p.x+=p.y*.12;float c=floor(p.x*s),r=h(c*7.31);float y=fract(p.y*(1.1+r*.5)+t*v*(1.+r*.4)+r*9.);float x=abs(fract(p.x*s)-.5);return smoothstep(.5,.1,x*3.)*smoothstep(.0,.12,y)*smoothstep(.34,.12,y)*step(.45,h(c*3.7+floor(p.y*(1.1+r*.5)+t*v*(1.+r*.4)+r*9.)));}
void main(){vec3 c=texture2D(tDiffuse,u).rgb;
if(sun.z*shaft>.01){vec2 d=(sun.xy-u)/18.,p=u+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);vec3 a=vec3(0.);float w=1.;for(int i=0;i<18;i++){vec3 q=texture2D(tDiffuse,clamp(p,.001,.999)).rgb;float l=max(max(q.r,q.g),q.b);a+=q*smoothstep(.62,1.,l)*w;w*=.93;p+=d;}c+=a/18.*shaft*sun.z*exp(-length((sun.xy-u)*vec2(asp,1.))*1.7);}
if(rain>0.){vec2 p=u*vec2(asp,1.);float r=drops(p,90.,2.6)*.5+drops(p+3.,46.,3.2)*.7+drops(p+7.,24.,3.9)*.6;c+=r*vec3(.55,.62,.68)*.16*rain;}
c*=1.+flash*.5;vec2 q=u-.5;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,mix(1.1,.25,dead));c=mix(c,c*c*(3.-2.*c),.28);c*=1.-dot(q,q)*.62;c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;gl_FragColor=vec4(c,1.);}` }); composer.addPass(gradeP);
  await tick(80, 'กำลังต่อเรือ ' + CLASSES[opt.ship].short);
  setQuality(); mood(); buildMenu(); input(); resize(); addEventListener('resize', resize); await tick(98, 'พร้อมออกทะเล'); port(); $('load').remove(); last = performance.now(); if (!window.__manual) requestAnimationFrame(frame);
}
function mood() { world.setMood(opt.mood); fx.setMood(world); const m = world.mood; bloom.strength = m.night ? .55 : m.sunI > 3 && m.disc ? .24 : .3; setNight(m.night ? 1.5 : m.rain ? .7 : 0); gradeP.uniforms.rain.value = m.rain || 0; gradeP.uniforms.shaft.value = m.disc ? (opt.mood == 'sunset' ? .8 : .4) : m.night ? .45 : .18; world.onBolt = () => play('boom', 700); }
function setQuality() { const max = Math.min(devicePixelRatio || 1, opt.qual == 'high' ? 2 : opt.qual == 'low' ? 1 : 1.5); pr = opt.qual == 'low' ? .72 : coarse ? Math.min(max, 1.1) : max; world.ocean.material.uniforms.hasRefl.value = opt.qual == 'low' ? 0 : 1; const sz = opt.qual == 'high' ? 4096 : 2048, sh = world.sun.shadow; if (sh.mapSize.x != sz) { sh.mapSize.set(sz, sz); sh.map?.dispose(); sh.map = null; } }
function resize() { const w = innerWidth, h = innerHeight; if (!w || !h) return; cam.aspect = w / h; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h); const k = opt.qual == 'high' ? .75 : .5; world.reflRT.setSize(Math.round(w * pr * k), Math.round(h * pr * k)); }

// ---------- port
function buildMenu() {
  const seg = (id, src, key, cb) => { const f = $(id); for (const k in src) { const b = document.createElement('button'); b.textContent = src[k].name; b.classList.toggle('on', opt[key] == k); b.setAttribute('aria-pressed', opt[key] == k); b.onclick = () => { opt[key] = k; store.set(key, k); for (const o of f.querySelectorAll('button')) { o.classList.toggle('on', o == b); o.setAttribute('aria-pressed', o == b); } initSound(); play('click'); cb?.(); }; f.append(b); } };
  seg('moods', MOODS, 'mood', mood); seg('levels', LEVELS, 'level'); seg('quals', QUAL, 'qual', () => { setQuality(); resize(); });
  const ids = Object.keys(CLASSES); // card pictures sit in img/fleet.webp in this order (test/atlas.mjs redraws them)
  $('ships').append(...ids.map((id, i) => { const c = CLASSES[id], b = document.createElement('button'), im = document.createElement('i'), n = document.createElement('small'); im.style.backgroundPosition = `${(i % 16) / 15 * 100}% ${Math.floor(i / 16) / (Math.ceil(ids.length / 16) - 1) * 100}%`; n.textContent = `${TYPES[c.type]} ${NATIONS[c.nat][0]}`; b.append(im, c.short, n); b.dataset.id = id; b.dataset.q = `${c.name} ${c.short} ${c.number} ${n.textContent}`.toLowerCase(); b.setAttribute('role', 'radio'); b.onclick = () => { opt.ship = id; store.set('ship', id); initSound(); play('click'); show(); }; return b; }));
  const count = (k, v) => ids.filter(i => CLASSES[i][k] == v).length, fT = $('fType'), fN = $('fNat'), fill = (el, all, list) => el.append(new Option(all, ''), ...list.map(([v, t]) => new Option(t, v)));
  fill(fT, 'ทุกประเภท', Object.keys(TYPES).map(t => [t, `${TYPES[t]} (${count('type', t)})`])); fill(fN, 'ทุกประเทศ', Object.keys(NATIONS).map(n => [n, `${NATIONS[n][0]} (${count('nat', n)})`]));
  const filter = () => { const q = $('fText').value.trim().toLowerCase(); let k = 0; for (const b of $('ships').children) { const c = CLASSES[b.dataset.id], ok = (!fT.value || c.type == fT.value) && (!fN.value || c.nat == fN.value) && (!q || b.dataset.q.includes(q)); b.hidden = !ok; k += ok; } $('fCount').textContent = k ? `${k} ลำ` : 'ไม่พบเรือ ลองเปลี่ยนตัวกรอง'; $('ships').scrollLeft = 0; }; fT.onchange = fN.onchange = $('fText').oninput = filter; filter();
  $('fRand').onclick = () => { const l = [...$('ships').children].filter(b => !b.hidden); l[Math.floor(Math.random() * l.length)]?.click(); }; $('ships').addEventListener('wheel', e => { if (!e.deltaX) { $('ships').scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  $('start').onclick = start; $('resume').onclick = resume; $('quit').onclick = port; $('port').onclick = port; $('again').onclick = start; $('bPause').onclick = pause; $('bSound').onclick = () => { setSound(!sound.on); $('bSound').classList.toggle('off', !sound.on); };
  for (const b of $('tele').querySelectorAll('button')) b.onclick = () => { if (mode == 'play') { game.me.tele = +b.dataset.t; play('click'); } };
}
function show() {
  let sel; for (const b of $('ships').children) { const on = b.dataset.id == opt.ship; if (on) sel = b; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); } if (sel && !sel.hidden) sel.scrollIntoView({ block: 'nearest', inline: 'center' });
  const c = CLASSES[opt.ship], R = (v, a, b) => clamp((v - a) / (b - a), .06, 1) * 100, traits = c.sub ? 'ศัตรูมองไม่เห็นจนกว่าจะเข้าใกล้ 1.7 กม. ไม่มีปืน' : c.cv ? 'ส่งอากาศยานโจมตีได้ถี่กว่าเรืออื่น' : c.tons < 1500 ? 'ลำเล็ก หักหลบไว รบกับเรือเล็กด้วยกัน' : '';
  $('info').innerHTML = `<h2></h2><p></p><dl>${[['เกราะ', R(c.hp, 180000, 545000)], ['พลังยิง', R(c.atk / c.reload, .65, 1.5)], ['ความเร็ว', R(c.knots, 20, 40)], ['การเลี้ยว', R(c.turn, .4, 1.4)], ['ป้องกันภัยอากาศ', R(c.aa, .25, 1.35)]].map(([n, v]) => `<dt>${n}</dt><dd><i style="width:${v}%"></i></dd>`).join('')}</dl><p class="arms"></p>`; const I = $('info').children; I[0].textContent = c.name; I[1].textContent = `เรือ${TYPES[c.type]} ${NATIONS[c.nat][0]} ${c.tons.toLocaleString('en-US')} ตัน ยาว ${Math.round(c.L)} ม. ${c.kn} นอต${traits ? ' · ' + traits : ''}`; I[3].textContent = 'อาวุธ: ' + c.arms.map(i => i == 5 && c.cv ? 'ฝูงบินโจมตี' : WEAPONS[i].name).join(', '); game.showcase(opt.ship);
}
function port() { mode = 'menu'; document.exitPointerLock?.(); $('menu').hidden = false; $('hud').hidden = $('pause').hidden = $('end').hidden = true; $('labels').textContent = ''; look.scope = false; gradeP.uniforms.dead.value = 0; engine(.1); show(); }
function start() {
  initSound(); $('menu').hidden = $('end').hidden = $('pause').hidden = true; $('hud').hidden = false; game.start(opt.ship, opt.level); hud.begin(game, { weapon: selectWeapon, skill: i => useSkill(i) }); Object.assign(look, { yaw: Math.PI, pitch: -.02, dist: 95 + CLASSES[opt.ship].L * .6, scope: false }); st.weapon = game.me.def.arms[0]; st.intercepts = 0; dead = null; firing = false; gradeP.uniforms.dead.value = 0; mode = 'play'; if (!coarse) lockPtr(); hud.say('ศัตรูอยู่ทางเหนือ เดินหน้าเข้าระยะแล้วเล็งเพื่อล็อกเป้า', 6);
}
function dragMode() { if (!noLock) hud.say('ลากเมาส์เพื่อเล็ง กด Space เพื่อยิง', 6); noLock = true; }
function lockPtr() { try { const p = $('view').requestPointerLock?.(); p?.catch?.(dragMode); if (!$('view').requestPointerLock) noLock = true; } catch { noLock = true; } }
function pause() { if (mode != 'play') return; mode = 'pause'; $('pause').hidden = false; document.exitPointerLock?.(); firing = false; for (const k in keys) keys[k] = false; }
function resume() { mode = 'play'; $('pause').hidden = true; last = performance.now(); if (!coarse) lockPtr(); }

// ---------- events from the battle
function on(e, d) {
  if (mode == 'menu') return; if (e == 'damage') { hud.damage(d); play('hit'); } if (e == 'hurt') hud.hurtA = Math.min(.6, hud.hurtA + .15 + d.dmg / 40000); if (e == 'intercept') st.intercepts++; if (e == 'edge') hud.say('สุดเขตการรบ หันหัวเรือกลับ'); if (e == 'ground') hud.say('เรือเกยตื้น');
  if (e == 'kill') { const n = (s, c) => { const b = document.createElement('span'); b.className = s.team ? 'f' : 'a'; b.textContent = s.name; return b; }; hud.feed(d.from ? [n(d.from), ' จม ', n(d.t)] : [n(d.t), ' จมแล้ว']); if (d.from?.player) hud.say('จมเรือ ' + d.t.def.short + ' สำเร็จ', 3); if (d.t.player) { hud.say('เรือของคุณจมแล้ว กำลังติดตามเรือฝ่ายเดียวกัน', 5); look.scope = false; } }
  if (e == 'end') finish(d);
}
function finish(r) {
  mode = 'end'; document.exitPointerLock?.(); $('hud').hidden = true; $('labels').textContent = ''; $('end').hidden = false; $('eT').textContent = r.win > 0 ? 'ชัยชนะ' : r.win < 0 ? 'พ่ายแพ้' : 'เสมอ'; $('eS').textContent = `เหลือเรือฝ่ายเรา ${r.a} ลำ ฝ่ายศัตรู ${r.b} ลำ`; const T = $('eTab'); T.innerHTML = '<tr><th>ผู้เล่น<th>เรือ<th class="n">ความเสียหาย<th class="n">จม</tr>'; for (const s of [...game.ships].sort((a, b) => b.dealt - a.dealt)) { const tr = T.insertRow(); if (s.player) tr.className = 'me'; const c = tr.insertCell(); c.textContent = s.name; c.className = s.team ? 'f' : 'a'; tr.insertCell().textContent = s.def.short; for (const v of [Math.round(s.dealt).toLocaleString('en-US'), s.kills]) { const q = tr.insertCell(); q.className = 'n'; q.textContent = v; } }
}

// ---------- input
function selectWeapon(i) { if (!game.me.def.arms.includes(i)) return; st.weapon = i; play('click'); const jets = i == 5 && game.me.def.cv; hud.say(jets ? 'ฝูงบินโจมตี · บินไปโจมตีเป้าที่ล็อกเอง' : WEAPONS[i].name + ' · ' + WEAPONS[i].hint, 2.4); }
function useSkill(i) { if (mode == 'play' && game.me.alive) game.skill(game.me, i); }
function cycle() { const L = game.foes(game.me).filter(f => f.seen).sort((a, b) => bearing(a) - bearing(b)); if (!L.length) return hud.say('ยังไม่พบศัตรู'); game.target = L[(L.indexOf(game.target) + 1) % L.length]; game.manual = 8; game.lock = 0; }
const bearing = s => wrapAngle(Math.atan2(s.pos.x - cam.position.x, s.pos.z - cam.position.z) - look.yaw);
function turn(dx, dy, k) { const z = look.scope ? .22 : 1; look.yaw = wrapAngle(look.yaw - dx * k * z); look.pitch = clamp(look.pitch - dy * k * z, -.75, .42); }
function input() {
  const v = $('view'), locked = () => document.pointerLockElement == v, touches = new Map();
  addEventListener('keydown', e => { if (mode == 'menu') return; const k = e.code; if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(k)) e.preventDefault(); if (k == 'Escape' || k == 'KeyP') { if (mode == 'pause') resume(); else pause(); return; } if (mode != 'play' || e.repeat) return; keys[k] = true; const m = game.me; if (k == 'KeyW' || k == 'ArrowUp') m.tele = Math.min(3, m.tele + 1); if (k == 'KeyS' || k == 'ArrowDown') m.tele = Math.max(0, m.tele - 1); if (/^Digit[1-6]$/.test(k)) selectWeapon(+k[5] - 1); const s = ['KeyQ', 'KeyE', 'KeyF', 'KeyG'].indexOf(k); if (s >= 0) useSkill(s); if (k == 'Tab' || k == 'KeyX') cycle(); if (k == 'KeyM') $('mapBox').classList.toggle('big'); if (k == 'ShiftLeft' && m.alive) look.scope = !look.scope; if (k == 'Space') firing = true; });
  addEventListener('keyup', e => { keys[e.code] = false; if (e.code == 'Space') firing = false; });
  document.addEventListener('pointerlockchange', () => { if (!locked() && mode == 'play' && !noLock && !coarse) pause(); });
  document.addEventListener('pointerlockerror', dragMode);
  v.addEventListener('pointerdown', e => { if (mode != 'play') { touches.set(e.pointerId, [e.clientX, e.clientY]); return; } if (e.pointerType == 'mouse') { if (!locked() && !noLock) { lockPtr(); return; } if (e.button == 2) { if (game.me.alive) look.scope = !look.scope; return; } if (locked()) firing = true; else touches.set(e.pointerId, [e.clientX, e.clientY]); } else touches.set(e.pointerId, [e.clientX, e.clientY]); });
  addEventListener('pointerup', e => { touches.delete(e.pointerId); if (e.pointerType == 'mouse') firing = false; }); addEventListener('pointercancel', e => touches.delete(e.pointerId));
  addEventListener('pointermove', e => { if (mode == 'play' && locked()) return turn(e.movementX, e.movementY, .0019); const t = touches.get(e.pointerId); if (!t) return; const dx = e.clientX - t[0], dy = e.clientY - t[1]; t[0] = e.clientX; t[1] = e.clientY; if (mode == 'play') turn(dx, dy, e.pointerType == 'mouse' ? -.0035 : .0045); else menuA -= dx * .005; });
  addEventListener('wheel', e => { if (mode == 'play') look.dist = clamp(look.dist * (1 + Math.sign(e.deltaY) * .09), 60, 520); }, { passive: true }); addEventListener('contextmenu', e => e.preventDefault());
  const hold = (id, a, b) => { const x = $(id); x.addEventListener('pointerdown', e => { e.preventDefault(); x.classList.add('dn'); a(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) x.addEventListener(n, () => { x.classList.remove('dn'); b?.(); }); };
  hold('tL', () => keys.KeyA = true, () => keys.KeyA = false); hold('tR', () => keys.KeyD = true, () => keys.KeyD = false); hold('tF', () => firing = true, () => firing = false); hold('tZ', () => look.scope = !look.scope); hold('tT', cycle); $('mapBox').addEventListener('click', () => $('mapBox').classList.toggle('big')); $('mapBox').style.pointerEvents = 'auto';
  addEventListener('blur', () => { firing = false; for (const k in keys) keys[k] = false; }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
}

// ---------- per-frame player logic
const DD = new THREE.Vector3(), D = new THREE.Vector3(), T0 = new THREE.Vector3();
function control(dt) {
  const m = game.me; m.rudder = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
  D.set(Math.sin(look.yaw) * Math.cos(look.pitch), Math.sin(look.pitch), Math.cos(look.yaw) * Math.cos(look.pitch)); let r = D.y < -.0005 ? cam.position.y / -D.y : 1e9; r = Math.min(r, 4300); const aim = new THREE.Vector3().copy(cam.position).addScaledVector(D, r); aim.y = Math.max(aim.y, 3); if (aim.y > 6) aim.y = 6;
  // target: the enemy closest to the reticle
  game.manual = (game.manual || 0) - dt; const near = game.foes(m).filter(f => f.seen).map(f => [Math.abs(bearing(f)), f]).sort((a, b) => a[0] - b[0])[0]; if (game.target && (!game.target.alive || !game.target.seen)) { game.target = null; game.lock = 0; } if (near && near[0] < .16 && near[1] != game.target && !(game.manual > 0) && (!game.target || near[0] < Math.abs(bearing(game.target)) - .035)) { game.target = near[1]; game.lock = 0; }
  const t = game.target, was = game.lock; if (t) { game.lock = Math.min(1, game.lock + dt / 1.3); if (was < 1 && game.lock >= 1) play('lock'); } const w = WEAPONS[st.weapon], b = t ? Math.abs(bearing(t)) : 9; st.good = false;
  if (t && b < .085 && !w.lock) { const v = w.id == 'rocket' ? [230, 16] : w.id == 'torp' ? null : [430, 14]; aim.copy(v ? game.lead(m, t, ...v) : T0.copy(t.pos).addScaledVector(t.vel(D), m.dist(t) / 38 * .92)); st.good = m.dist(t) < w.range; } else if (w.lock) st.good = !!t && game.lock >= 1 && m.dist(t) < w.range;
  const dd = Math.hypot(aim.x - m.pos.x, aim.z - m.pos.z); if (dd > w.range && !w.lock) { const k = w.range / dd; aim.x = m.pos.x + (aim.x - m.pos.x) * k; aim.z = m.pos.z + (aim.z - m.pos.z) * k; } st.aimDist = t && (w.lock || b < .085) ? m.dist(t) : dd; game.aim = aim; m.aimAt = aim;
  if (firing && m.alive) { if (w.lock && t && game.lock < 1) { if (!st.said) hud.say('กำลังล็อกเป้า'); st.said = true; return; } if (w.id == 'heli' && m.bird) { firing = false; return hud.say('อากาศยานกำลังปฏิบัติการ'); } const res = game.fire(m, st.weapon, t, aim); if (res == 'nolock') hud.say('หันเล็งไปที่ศัตรูเพื่อล็อกเป้าก่อน'); if (res == 'range') hud.say('เป้าอยู่นอกระยะ ' + (w.range / 1000).toFixed(1).replace('.', ',') + ' KM'); if (res == 'ok' && w.id == 'asm' && world.blocked(m.pos.x, m.pos.z, t.pos.x, t.pos.z, 9)) hud.say('ระวัง เกาะบังวิถีจรวด', 2); if (st.weapon != 2) firing = false; } else st.said = false;
  if (game.shots.some(s => s.air && s.target == m && s.pos.distanceTo(m.pos) < 1500) && (alarmT -= dt) < 0 && m.alive) { alarmT = .75; play('alarm'); }
}
function camera(dt) {
  if (mode == 'menu') { const s = game.me, L = s.def.L; menuA += dt * .035; const port = innerWidth < innerHeight, R = L * (port ? 1.75 : .93), a = s.heading + menuA + .25; cam.fov = 40; cam.position.set(s.pos.x + Math.sin(a) * R, 7 + L * .155 + (s.def.cv ? 22 : 0), s.pos.z + Math.cos(a) * R); cam.lookAt(s.pos.x, 8 - L * (port ? .2 : .075), s.pos.z); cam.updateProjectionMatrix(); game.zoom = 1; return; }
  let s = game.me; if (!s.alive && s.sink > 6) { if (!dead?.alive) dead = game.ships.filter(o => o.alive && o.team == 0)[0] || game.ships.find(o => o.alive); if (dead) s = dead; } gradeP.uniforms.dead.value = lerp(gradeP.uniforms.dead.value, !game.me.alive && game.me.sink < 6 ? 1 : 0, dt * 2);
  look.sf = lerp(look.sf, look.scope ? 1 : 0, 1 - Math.exp(-dt * 12)); const f = look.sf, c = Math.cos(look.pitch), dir = D.set(Math.sin(look.yaw) * c, Math.sin(look.pitch), Math.cos(look.yaw) * c).clone(), up = 22 + look.dist * .175, back = look.dist * (1 - f), H = s.m.H + 8;
  if (!st.anchor || st.who != s) { st.anchor = s.pos.clone(); st.who = s; } st.anchor.lerp(s.pos, 1 - Math.exp(-dt * 14)); const x = st.anchor.x - Math.sin(look.yaw) * back, z = st.anchor.z - Math.cos(look.yaw) * back; let y = lerp(up - dir.y * look.dist * .75, H, f); y = Math.max(y, 7, world.height(x, z) + 9);
  const k = fx.shake * fx.shake * 2.2; cam.position.set(x + (Math.random() - .5) * k, y + (Math.random() - .5) * k, z + (Math.random() - .5) * k); cam.lookAt(cam.position.x + dir.x, cam.position.y + dir.y, cam.position.z + dir.z); const fov = innerWidth < innerHeight ? 68 : 50; cam.fov = lerp(fov, 13, f); cam.updateProjectionMatrix(); game.zoom = lerp(1, 3.2, f); s.root.visible = s.sink < 36 && f < .6; st.scope = look.scope; st.yaw = look.yaw; st.fov = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect);
}
let menuT = 0;
function sim(dt) {
  if (mode == 'play' && !game.over) control(dt); else if (mode == 'play') game.me.rudder = 0; if (mode == 'menu') { game.me.rudder = Math.sin(menuT += dt * .1) * .06; if (Math.abs(game.me.pos.x) > 1500) game.me.pos.x = -900; }
  world.update(dt); game.cam.copy(cam.position); game.update(dt); camera(dt); cam.updateMatrixWorld(); fx.update(dt, cam);
}
function draw(t) {
  const focus = T0.copy(cam.position); if (cam.fov < 25 && game.target) focus.copy(game.target.pos); else { cam.getWorldDirection(D); focus.x += D.x * 480; focus.z += D.z * 480; }
  fx.updateWake(draw.dt, game.ships, focus); const s = game.me.alive || mode == 'menu' ? game.me : dead || game.me; world.follow(cam.fov < 25 && game.target ? game.target.pos : s.pos);
  if (world.ocean.material.uniforms.hasRefl.value) world.renderReflection(cam, fx.hidden); const gu = gradeP.uniforms; gu.t.value = t % 100; gu.asp.value = cam.aspect; gu.flash.value = world.flash > .55 || (world.flash > .2 && world.flash < .4) ? 1 : 0; D.copy(world.sunDir); T0.copy(cam.position).addScaledVector(D, 5000).project(cam); cam.getWorldDirection(DD); gu.sun.value.set(T0.x * .5 + .5, T0.y * .5 + .5, clamp((DD.dot(world.sunDir) - .3) * 2, 0, 1)); renderer.info.reset(); composer.render();
}
draw.dt = .016;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; if (mode == 'pause') return; const dt = clamp(raw, .001, .05); draw.dt = dt; sim(dt); draw(now / 1000); if (mode == 'play') { hud.update(dt, cam, st); engine(Math.abs(game.me.speed) / game.me.vmax); }
  // hold a smooth frame rate by trading resolution
  if (raw < .5) { fpsT += raw; fpsN++; } if (fpsT > 1.6) { const f = fpsN / fpsT; fpsT = fpsN = 0; if (opt.qual != 'high') { const cap = Math.min(devicePixelRatio || 1, 1.5); if (f < 33 && pr > .5) { pr = Math.max(.5, pr * .84); resize(); if (++slow > 4) world.ocean.material.uniforms.hasRefl.value = 0; } else if (f > 57 && pr < cap && slow < 3 && opt.qual == 'auto') { pr = Math.min(cap, pr * 1.08); resize(); } } }
}
window.yutha = { get game() { return game; }, get cam() { return cam; }, get renderer() { return renderer; }, get world() { return world; }, get hud() { return hud; }, look, st, opt, mood, start, port, set mode(m) { mode = m; }, get mode() { return mode; }, fire(v) { firing = v; }, step(n, dt = 1 / 30) { draw.dt = dt; for (let i = 0; i < n; i++) sim(dt); }, draw() { fx.updateWake(.001, game.ships, game.me.pos); draw(1); if (mode == 'play') hud.update(.03, cam, st); } };
boot();
