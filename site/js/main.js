// Boot, camera, input and the frame loop.
import * as THREE from 'three';
import { Pipe } from './pipe.js';
import { World, MOODS } from './world.js';
import { FX } from './fx.js';
import { Game, WEAPONS, LEVELS, TELE } from './game.js';
import { CLASSES, setNight } from './ships.js';
import { NATIONS, TYPES } from './fleet.js';
import { Hud, $, press, icon } from './hud.js';
import { clamp, lerp, wrapAngle } from './util.js';
import { initSound, setSound, sound, play, engine } from './sound.js';

const store = { get(k, d) { try { return localStorage.getItem('yutha-' + k) || d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('yutha-' + k, v); } catch { } } };
const coarse = matchMedia('(pointer:coarse)').matches; 
const tick = (p, t) => { document.querySelector('.bar i').style.width = p + '%'; if (t) document.querySelector('#load p').textContent = t; return new Promise(r => setTimeout(r, 20)); };

const QUAL = { auto: { name: 'อัตโนมัติ' }, high: { name: 'สูงสุด' }, low: { name: 'ลื่น' } };
const opt = { ship: store.get('ship', 'shenzhen'), mood: store.get('mood', 'arctic'), level: store.get('level', 'normal'), qual: store.get('qual', 'auto') };
if (!CLASSES[opt.ship]) opt.ship = 'shenzhen'; if (!MOODS[opt.mood]) opt.mood = 'arctic'; if (!LEVELS[opt.level]) opt.level = 'normal'; if (!QUAL[opt.qual]) opt.qual = 'auto';

// comfort settings, remembered per device; phones start with more help
const cfg = { size: store.get('size', 'm'), sens: +store.get('sens', 100) || 100 }; for (const [k, d] of [['follow', coarse], ['autogun', coarse], ['quick', false], ['full', coarse], ['vib', true]]) cfg[k] = store.get(k, d ? '1' : '0') == '1';
const SIZES = { s: { name: 'เล็ก', z: .88 }, m: { name: 'กลาง', z: 1 }, l: { name: 'ใหญ่', z: 1.14 } }; if (!SIZES[cfg.size]) cfg.size = 'm';
let touch = false; const setTouch = v => { touch = v; document.body.classList.toggle('touch', v); }; setTouch(coarse); const buzz = n => { if (touch && cfg.vib) try { navigator.vibrate?.(n); } catch { } };
let renderer, scene, cam, pipe, world, fx, game, hud, mode = 'menu', pr = 1, gradeP;
const look = { yaw: Math.PI, pitch: -.02, dist: 185, scope: false, sf: 0 }, keys = {}, st = { weapon: 0, aimDist: 0, good: false, scope: false, yaw: 0, fov: 1, intercepts: 0 }; let firing = false, menuA = .7, last = 0, alarmT = 0, slow = 0, settle = 2, fpsT = 0, fpsN = 0, noLock = false, dead = null;

async function boot() {
  await tick(8, 'กำลังเตรียมทะเล');
  try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }); } catch { $('load').querySelector('p').textContent = 'เครื่องนี้เปิด WebGL 2 ไม่ได้ ลองใช้ Chrome, Edge หรือ Safari รุ่นใหม่'; return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.setClearColor(0, 1); renderer.info.autoReset = false;
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(50, 1, 2, 30000); world = new World(renderer, scene); await tick(45, 'กำลังสร้างหมู่เกาะ');
  fx = new FX(renderer, scene, world.noiseTex); world.ocean.material.uniforms.wake.value = fx.rt.texture; world.ocean.material.uniforms.wakeC.value = fx.wakeC; world.ocean.material.uniforms.wakeH.value = fx.wakeH; fx.oceanU = world.ocean.material.uniforms; game = new Game(scene, world, fx, on); hud = new Hud(renderer, world);
  pipe = new Pipe(renderer); gradeP = { uniforms: pipe.u };
  await tick(80, 'กำลังต่อเรือ ' + CLASSES[opt.ship].short);
  setQuality(); mood(); buildMenu(); input(); resize(); addEventListener('resize', resize); await tick(94, 'กำลังอุ่นเครื่อง'); port(); fx.warm(game.me); sim(.016); draw(0); fx.clear(); fx.addTrail(game.me); game.me.marks?.forEach(m => game.me.root.remove(m)); game.me.marks = null; await tick(99, 'พร้อมออกทะเล'); $('load').remove(); last = performance.now(); if (!window.__manual) requestAnimationFrame(frame);
}
function mood() { world.setMood(opt.mood); fx.setMood(world); const m = world.mood; pipe.u.bloom.value = m.night ? .62 : m.sunI > 3 && m.disc ? .3 : .38; setNight(m.night ? 1.5 : m.rain ? .7 : 0); gradeP.uniforms.rain.value = m.rain || 0; gradeP.uniforms.shaft.value = m.disc ? (opt.mood == 'sunset' ? .8 : .4) : m.night ? .45 : .18; world.onBolt = () => play('boom', 700); }
// Each step down trades a little detail for speed; "auto" walks this ladder to hold 60 fps.
const TIERS = [
  { pr: 1.25, msaa: 4, refl: 1, reflK: .5, shadow: 2, smoke: 3000 }, { pr: 1, msaa: 2, refl: 2, reflK: .4, shadow: 2, smoke: 2400 }, { pr: .85, msaa: 2, refl: 2, reflK: .35, shadow: 2, smoke: 2000 },
  { pr: .8, msaa: 0, refl: 3, reflK: .3, shadow: 3, smoke: 1600 }, { pr: .7, msaa: 0, refl: 0, reflK: .3, shadow: 3, smoke: 1300 }, { pr: .55, msaa: 0, refl: 0, reflK: .3, shadow: 4, smoke: 900 }, { pr: .45, msaa: 0, refl: 0, reflK: .3, shadow: 6, smoke: 700 }
], HIGH = { pr: 2, msaa: 4, refl: 1, reflK: .7, shadow: 1, smoke: 4600 }; let tier = 1, Q = TIERS[1], worst = 0, before = 0, before0 = 1, noGain = 0, capped = false;
function applyTier(n) { tier = clamp(n, 0, TIERS.length - 1); Q = opt.qual == 'high' ? HIGH : TIERS[tier]; pr = Math.min(devicePixelRatio || 1, 2) * (Q.pr > 1 ? Math.min(1, Q.pr / (devicePixelRatio || 1)) : Q.pr / Math.max(1, devicePixelRatio || 1)); if (coarse && opt.qual != 'high') pr *= 1.15; pipe.samples = Q.msaa; world.ocean.material.uniforms.hasRefl.value = Q.refl ? 1 : 0; fx.smoke.cap = Q.smoke; fx.fire.cap = Math.round(Q.smoke * .6); resize(); }
function setQuality() { const hi = opt.qual == 'high', sz = hi ? 4096 : opt.qual == 'low' || coarse ? 1024 : 2048, sh = world.sun.shadow; if (sh.mapSize.x != sz) { sh.mapSize.set(sz, sz); sh.map?.dispose(); sh.map = null; } fx.wakeSize(hi ? 2048 : 1024); worst = -1; before = noGain = 0; capped = false; const seen = parseInt(store.get('tier', '')); applyTier(opt.qual == 'low' ? 4 : opt.qual == 'auto' && seen >= 0 ? Math.min(seen, 5) : coarse ? 2 : 1); }
function resize() { const w = innerWidth, h = innerHeight; if (!w || !h) return; cam.aspect = w / h; if (mode == 'menu' && !$('menu').hidden) freeArea(); renderer.setPixelRatio(pr); renderer.setSize(w, h, false); pipe.setSize(renderer.domElement.width, renderer.domElement.height); const k = Q.reflK; world.reflRT.setSize(Math.round(w * pr * k), Math.round(h * pr * k)); }

// ---------- port
function buildMenu() {
  const seg = (id, src, obj, key, cb) => { const f = $(id); for (const k in src) { const b = document.createElement('button'); b.textContent = src[k].name; b.classList.toggle('on', obj[key] == k); b.setAttribute('aria-pressed', obj[key] == k); if (id == 'moods') { b.style.setProperty('--a', '#' + src[k].zenith.toString(16).padStart(6, '0')); b.style.setProperty('--b', '#' + src[k].horizon.toString(16).padStart(6, '0')); } b.onclick = () => { obj[key] = k; store.set(key, k); for (const o of f.querySelectorAll('button')) { o.classList.toggle('on', o == b); o.setAttribute('aria-pressed', o == b); } initSound(); play('click'); cb?.(); }; f.append(b); } };
  const scale = () => document.documentElement.style.setProperty('--z', SIZES[cfg.size].z); scale(); seg('moods', MOODS, opt, 'mood', mood); seg('levels', LEVELS, opt, 'level'); seg('quals', QUAL, opt, 'qual', () => { setQuality(); }); seg('sizes', SIZES, cfg, 'size', scale);
  for (const [id, k] of [['cFollow', 'follow'], ['cAutogun', 'autogun'], ['cQuick', 'quick'], ['cFull', 'full'], ['cVib', 'vib']]) { $(id).checked = cfg[k]; $(id).onchange = e => { cfg[k] = e.target.checked; store.set(k, cfg[k] ? '1' : '0'); }; }
  const sv = () => $('sensV').textContent = cfg.sens + '%'; $('sens').value = cfg.sens; sv(); $('sens').oninput = e => { cfg.sens = +e.target.value; store.set('sens', cfg.sens); sv(); };
  $('bSet').onclick = $('pSet').onclick = () => { $('settings').hidden = false; }; $('setOk').onclick = () => { $('settings').hidden = true; };
  const ids = Object.keys(CLASSES); // card pictures sit in img/fleet.webp in this order (test/atlas.mjs redraws them)
  $('ships').append(...ids.map((id, i) => { const c = CLASSES[id], b = document.createElement('button'), im = document.createElement('i'), n = document.createElement('small'); im.style.backgroundPosition = `${(i % 16) / 15 * 100}% ${Math.floor(i / 16) / (Math.ceil(ids.length / 16) - 1) * 100}%`; n.textContent = `${TYPES[c.type]} ${NATIONS[c.nat][0]}`; b.append(im, c.short, n); b.dataset.id = id; b.dataset.q = `${c.name} ${c.short} ${c.number} ${n.textContent}`.toLowerCase(); b.setAttribute('role', 'radio'); b.onclick = () => { opt.ship = id; store.set('ship', id); initSound(); play('click'); show(); }; return b; }));
  const count = (k, v) => ids.filter(i => CLASSES[i][k] == v).length, fT = $('fType'), fN = $('fNat'), fill = (el, all, list) => el.append(new Option(all, ''), ...list.map(([v, t]) => new Option(t, v)));
  fill(fT, 'ทุกประเภท', Object.keys(TYPES).map(t => [t, `${TYPES[t]} (${count('type', t)})`])); fill(fN, 'ทุกประเทศ', Object.keys(NATIONS).map(n => [n, `${NATIONS[n][0]} (${count('nat', n)})`]));
  const filter = () => { const q = $('fText').value.trim().toLowerCase(); let k = 0; for (const b of $('ships').children) { const c = CLASSES[b.dataset.id], ok = (!fT.value || c.type == fT.value) && (!fN.value || c.nat == fN.value) && (!q || b.dataset.q.includes(q)); b.hidden = !ok; k += ok; } $('fCount').textContent = k ? `${k} ลำ` : 'ไม่พบเรือ ลองเปลี่ยนตัวกรอง'; $('ships').scrollTop = 0; }; fT.onchange = fN.onchange = $('fText').oninput = filter; filter();
  $('fRand').onclick = () => { const l = [...$('ships').children].filter(b => !b.hidden); l[Math.floor(Math.random() * l.length)]?.click(); };
  $('start').onclick = start; $('resume').onclick = resume; $('quit').onclick = port; $('port').onclick = port; $('again').onclick = start; press($('bPause'), pause); press($('bSound'), () => { setSound(!sound.on); $('bSound').classList.toggle('off', !sound.on); }); $('coachOk').onclick = () => { $('coach').hidden = true; store.set('coach', '1'); initSound(); mode = 'play'; last = performance.now(); };
  for (const b of $('tele').querySelectorAll('button')) press(b, () => { if (mode == 'play') { game.me.tele = +b.dataset.t; play('click'); } });
}
function show() {
  let sel; for (const b of $('ships').children) { const on = b.dataset.id == opt.ship; if (on) sel = b; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); } if (sel && !sel.hidden) sel.scrollIntoView({ block: 'nearest' });
  const c = CLASSES[opt.ship], R = (v, a, b) => clamp((v - a) / (b - a), .06, 1) * 100, traits = c.sub ? 'ศัตรูมองไม่เห็นจนกว่าจะเข้าใกล้ 1.7 กม. ไม่มีปืน' : c.cv ? 'ส่งอากาศยานโจมตีได้ถี่กว่าเรืออื่น' : c.tons < 1500 ? 'ลำเล็ก หักหลบไว รบกับเรือเล็กด้วยกัน' : '';
  $('info').innerHTML = `<h2></h2><p></p><dl>${[['เกราะ', R(c.hp, 180000, 545000)], ['พลังยิง', R(c.atk / c.reload, .65, 1.5)], ['ความเร็ว', R(c.knots, 20, 40)], ['การเลี้ยว', R(c.turn, .4, 1.4)], ['ป้องกันภัยอากาศ', R(c.aa, .25, 1.35)]].map(([n, v]) => `<dt>${n}</dt><dd><i style="width:${v}%"></i></dd>`).join('')}</dl><div class="has">${c.arms.map(i => icon(i, c.cv)).join('')}</div>`; const I = $('info').children; I[0].textContent = c.name; I[1].textContent = `เรือ${TYPES[c.type]} ${NATIONS[c.nat][0]} ${c.tons.toLocaleString('en-US')} ตัน ยาว ${Math.round(c.L)} ม. ${c.kn} นอต${traits ? ' · ' + traits : ''}`; I[3].querySelectorAll('svg').forEach((v, k) => { const i = c.arms[k]; v.setAttribute('role', 'img'); v.setAttribute('aria-label', i == 5 && c.cv ? 'ฝูงบินโจมตี' : WEAPONS[i].name); }); game.showcase(opt.ship);
}
function port() { mode = 'menu'; document.exitPointerLock?.(); $('menu').hidden = false; $('hud').hidden = $('pause').hidden = $('end').hidden = true; $('labels').textContent = ''; look.scope = false; gradeP.uniforms.dead.value = 0; engine(.1); show(); freeArea(); }
// where the ship should stand: the part of the screen no panel covers
function freeArea() { const W = innerWidth, H = innerHeight, y = $('yard_').getBoundingClientRect(), i = $('info').getBoundingClientRect(), g = $('go_').getBoundingClientRect(), port = W < H; let x0 = y.right, x1 = Math.min(i.left, g.width > W * .4 ? W : g.left), y0 = 0, y1 = H; if (port) { x0 = 0; x1 = W; y0 = 40; y1 = i.top + 10; } else if (H <= 560) { x1 = i.left; y0 = 30; y1 = g.top; } st.free = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0 }; }
function start() {
  initSound(); cam.clearViewOffset(); $('menu').hidden = $('end').hidden = $('pause').hidden = true; $('hud').hidden = false; game.start(opt.ship, opt.level); hud.begin(game, { weapon: selectWeapon, skill: i => useSkill(i) }); Object.assign(look, { yaw: Math.PI, pitch: -.02, dist: 95 + CLASSES[opt.ship].L * .6, scope: false }); st.weapon = game.me.def.arms[0]; st.intercepts = 0; dead = null; firing = false; gradeP.uniforms.dead.value = 0; mode = 'play'; if (!touch) lockPtr(); st.wait = st.steer = 0; st.lookT = 9; hud.say('ศัตรูอยู่ข้างหน้า เร่งเครื่องเข้าระยะแล้วเล็งเพื่อล็อกเป้า', 6);
  if (touch) { if (cfg.full && document.fullscreenEnabled && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => { }); if (store.get('coach', '0') != '1') { mode = 'pause'; $('coach').hidden = false; } }
}
function dragMode() { if (!noLock) hud.say('ลากเมาส์เพื่อเล็ง กด Space เพื่อยิง', 6); noLock = true; }
function lockPtr() { try { const p = $('view').requestPointerLock?.(); p?.catch?.(dragMode); if (!$('view').requestPointerLock) noLock = true; } catch { noLock = true; } }
function pause() { if (mode != 'play') return; mode = 'pause'; $('pause').hidden = false; document.exitPointerLock?.(); firing = false; for (const k in keys) keys[k] = false; }
function resume() { mode = 'play'; $('pause').hidden = true; last = performance.now(); if (!touch) lockPtr(); }

// ---------- events from the battle
function on(e, d) {
  if (mode == 'menu') return; if (e == 'damage') { hud.damage(d); play('hit'); } if (e == 'hurt') buzz(d.dmg > 6000 ? 60 : 20); if (e == 'fired') buzz(12); if (e == 'hurt') hud.hurtA = Math.min(.6, hud.hurtA + .15 + d.dmg / 40000); if (e == 'intercept') st.intercepts++; if (e == 'edge') hud.say('สุดเขตการรบ หันหัวเรือกลับ'); if (e == 'ground') hud.say('เรือเกยตื้น');
  if (e == 'kill') { const n = (s, c) => { const b = document.createElement('span'); b.className = s.team ? 'f' : 'a'; b.textContent = s.name; return b; }; hud.feed(d.from ? [n(d.from), ' จม ', n(d.t)] : [n(d.t), ' จมแล้ว']); if (d.from?.player) hud.say('จมเรือ ' + d.t.def.short + ' สำเร็จ', 3); if (d.t.player) { hud.say('เรือของคุณจมแล้ว กำลังติดตามเรือฝ่ายเดียวกัน', 5); look.scope = false; } }
  if (e == 'end') finish(d);
}
function finish(r) {
  mode = 'end'; document.exitPointerLock?.(); $('hud').hidden = true; $('labels').textContent = ''; $('end').hidden = false; $('eT').textContent = r.win > 0 ? 'ชัยชนะ' : r.win < 0 ? 'พ่ายแพ้' : 'เสมอ'; $('eS').textContent = `เหลือเรือฝ่ายเรา ${r.a} ลำ ฝ่ายศัตรู ${r.b} ลำ`; $('eD').textContent = Math.round(game.me.dealt).toLocaleString('en-US'); $('eK').textContent = game.me.kills; $('eI').textContent = st.intercepts; const T = $('eTab'); T.innerHTML = '<tr><th>ผู้เล่น<th>เรือ<th class="n">ความเสียหาย<th class="n">จม</tr>'; for (const s of [...game.ships].sort((a, b) => b.dealt - a.dealt)) { const tr = T.insertRow(); if (s.player) tr.className = 'me'; const c = tr.insertCell(); c.textContent = s.name; c.className = s.team ? 'f' : 'a'; tr.insertCell().textContent = s.def.short; for (const v of [Math.round(s.dealt).toLocaleString('en-US'), s.kills]) { const q = tr.insertCell(); q.className = 'n'; q.textContent = v; } }
}

// ---------- input
function selectWeapon(i) { if (mode != 'play' || !game.me.def.arms.includes(i)) return; if (cfg.quick || (touch && st.weapon == i)) st.wait = 1.8; const same = st.weapon == i; st.weapon = i; if (same) return; play('click'); const jets = i == 5 && game.me.def.cv; hud.say(jets ? 'ฝูงบินโจมตี · บินไปโจมตีเป้าที่ล็อกเอง' : WEAPONS[i].name + ' · ' + WEAPONS[i].hint, 2.4); }
function useSkill(i) { if (mode == 'play' && game.me.alive) game.skill(game.me, i); }
function cycle() { const L = game.foes(game.me).filter(f => f.seen).sort((a, b) => bearing(a) - bearing(b)); if (!L.length) return hud.say('ยังไม่พบศัตรู'); game.target = L[(L.indexOf(game.target) + 1) % L.length]; game.manual = 8; game.lock = 0; }
const bearing = s => wrapAngle(Math.atan2(s.pos.x - cam.position.x, s.pos.z - cam.position.z) - look.yaw);
function turn(dx, dy, k) { st.lookT = 0; const z = (look.scope ? .22 : 1) * cfg.sens / 100; look.yaw = wrapAngle(look.yaw - dx * k * z); look.pitch = clamp(look.pitch - dy * k * z, -.75, .42); }
// letting go while the lock is still building queues the shot
function release() { if (firing && mode == 'play' && WEAPONS[st.weapon].lock && game.target && game.lock < 1) st.wait = 1.6; firing = false; }
function input() {
  const v = $('view'), locked = () => document.pointerLockElement == v, touches = new Map(); let gap = 0;
  addEventListener('keydown', e => { if (mode == 'menu' || !$('settings').hidden || !$('coach').hidden) { if (e.code == 'Escape') $('settings').hidden = true; return; } const k = e.code; if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(k)) e.preventDefault(); if (k == 'Escape' || k == 'KeyP') { if (mode == 'pause') resume(); else pause(); return; } if (mode != 'play' || e.repeat) return; keys[k] = true; const m = game.me; if (k == 'KeyW' || k == 'ArrowUp') m.tele = Math.min(3, m.tele + 1); if (k == 'KeyS' || k == 'ArrowDown') m.tele = Math.max(0, m.tele - 1); if (/^Digit[1-6]$/.test(k)) selectWeapon(+k[5] - 1); const s = ['KeyQ', 'KeyE', 'KeyF', 'KeyG'].indexOf(k); if (s >= 0) useSkill(s); if (k == 'Tab' || k == 'KeyX') cycle(); if (k == 'KeyM') $('mapBox').classList.toggle('big'); if (k == 'ShiftLeft' && m.alive) look.scope = !look.scope; if (k == 'Space') firing = true; });
  addEventListener('keyup', e => { keys[e.code] = false; if (e.code == 'Space') release(); });
  document.addEventListener('pointerlockchange', () => { if (!locked() && mode == 'play' && !noLock && !touch) pause(); });
  document.addEventListener('pointerlockerror', dragMode);
  v.addEventListener('pointerdown', e => {
    if (e.pointerType == 'touch' && !touch) setTouch(true); else if (e.pointerType == 'mouse' && touch && !coarse) setTouch(false);
    if (mode == 'play' && e.pointerType == 'mouse') { if (!locked() && !noLock) return lockPtr(); if (e.button == 2) { if (game.me.alive) look.scope = !look.scope; return; } if (locked()) { firing = true; return; } }
    touches.set(e.pointerId, [e.clientX, e.clientY]); gap = 0;
  });
  addEventListener('pointerup', e => { touches.delete(e.pointerId); gap = 0; if (e.pointerType == 'mouse' && locked()) release(); }); addEventListener('pointercancel', e => touches.delete(e.pointerId));
  addEventListener('pointermove', e => { if (mode == 'play' && locked()) return turn(e.movementX, e.movementY, .0019); const t = touches.get(e.pointerId); if (!t) return; if (touches.size > 1 && mode == 'play') { t[0] = e.clientX; t[1] = e.clientY; const [a, b] = [...touches.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap && q > 20) look.dist = clamp(look.dist * gap / q, 60, 520); gap = q; return; } const dx = e.clientX - t[0], dy = e.clientY - t[1]; t[0] = e.clientX; t[1] = e.clientY; if (mode == 'play') turn(dx, dy, e.pointerType == 'mouse' ? -.0035 : .0045); else menuA -= dx * .005; });
  addEventListener('wheel', e => { if (mode == 'play') look.dist = clamp(look.dist * (1 + Math.sign(e.deltaY) * .09), 60, 520); }, { passive: true }); addEventListener('contextmenu', e => e.preventDefault());
  // fire: tap to shoot, hold and slide to aim at the same time
  let fx0 = 0, fy0 = 0; press($('tF'), e => { firing = true; fx0 = e.clientX; fy0 = e.clientY; }, release, e => { turn(e.clientX - fx0, e.clientY - fy0, .0045); fx0 = e.clientX; fy0 = e.clientY; });
  press($('tZ'), () => { if (game.me.alive) look.scope = !look.scope; }); press($('tT'), cycle); press($('mapBox'), () => $('mapBox').classList.toggle('big'));
  // stick: sideways is the rudder and springs back, up and down picks a speed that stays
  const S = $('stick'), K = $('knob'), stick = e => { const b = S.getBoundingClientRect(), R = b.width / 2; let x = (e.clientX - b.left - R) / R, y = (e.clientY - b.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } K.style.transform = `translate(${x * R * .62}px,${y * R * .62}px)`; st.steer = Math.abs(x) < .14 ? 0 : clamp(-x * 1.25, -1, 1); if (mode == 'play' && Math.abs(y) > .38 && Math.abs(y) > Math.abs(x) * .6) { const t = y < -.8 ? 3 : y < 0 ? 2 : y > .8 ? 0 : 1, m = game.me; if (m.tele != t && !(t == 2 && m.tele == 3 && y < -.62)) { m.tele = t; buzz(8); } } };
  press(S, stick, () => { st.steer = 0; K.style.transform = ''; }, stick);
  addEventListener('blur', () => { firing = false; for (const k in keys) keys[k] = false; }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
}

// ---------- per-frame player logic
const DD = new THREE.Vector3(), D = new THREE.Vector3(), T0 = new THREE.Vector3();
function control(dt) {
  const m = game.me; m.rudder = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0) || st.steer || 0;
  D.set(Math.sin(look.yaw) * Math.cos(look.pitch), Math.sin(look.pitch), Math.cos(look.yaw) * Math.cos(look.pitch)); let r = D.y < -.0005 ? cam.position.y / -D.y : 1e9; r = Math.min(r, 4300); const aim = new THREE.Vector3().copy(cam.position).addScaledVector(D, r); aim.y = Math.max(aim.y, 3); if (aim.y > 6) aim.y = 6;
  // target: the enemy closest to the reticle
  game.manual = (game.manual || 0) - dt; const near = game.foes(m).filter(f => f.seen).map(f => [Math.abs(bearing(f)), f]).sort((a, b) => a[0] - b[0])[0]; if (game.target && (!game.target.alive || !game.target.seen)) { game.target = null; game.lock = 0; } if (near && near[0] < .16 && near[1] != game.target && !(game.manual > 0) && (!game.target || near[0] < Math.abs(bearing(game.target)) - .035)) { game.target = near[1]; game.lock = 0; }
  st.wait = Math.max(0, (st.wait || 0) - dt); const pull = firing || st.wait > 0; if (pull && !game.target && near && WEAPONS[st.weapon].lock) { game.target = near[1]; game.lock = 0; game.manual = 5; st.wait = Math.max(st.wait, 1.8); st.chase = 2.5; }
  const t = game.target, was = game.lock; if (t) { game.lock = Math.min(1, game.lock + dt / 1.3); if (was < 1 && game.lock >= 1) play('lock'); } const w = WEAPONS[st.weapon], b = t ? Math.abs(bearing(t)) : 9; st.good = false;
  if (t && b < .085 && !w.lock) { const v = w.id == 'rocket' ? [230, 16] : w.id == 'torp' ? null : [430, 14]; aim.copy(v ? game.lead(m, t, ...v) : T0.copy(t.pos).addScaledVector(t.vel(D), m.dist(t) / 38 * .92)); st.good = m.dist(t) < w.range; } else if (w.lock) st.good = !!t && game.lock >= 1 && m.dist(t) < w.range;
  const dd = Math.hypot(aim.x - m.pos.x, aim.z - m.pos.z); if (dd > w.range && !w.lock) { const k = w.range / dd; aim.x = m.pos.x + (aim.x - m.pos.x) * k; aim.z = m.pos.z + (aim.z - m.pos.z) * k; } st.aimDist = t && (w.lock || b < .085) ? m.dist(t) : dd; game.aim = aim; m.aimAt = aim;
  // the view drifts back to the locked ship once the thumb has rested
  st.lookT += dt; st.chase = Math.max(0, (st.chase || 0) - dt); if (t && ((cfg.follow && st.lookT > .9 && b < 1.1) || st.chase > 0)) { look.yaw = wrapAngle(look.yaw + bearing(t) * (1 - Math.exp(-dt * 2.4))); if (cfg.follow) look.pitch += (-.035 - look.pitch) * (1 - Math.exp(-dt * .8)); }
  if (cfg.autogun && t && m.alive && game.lock >= 1 && m.def.arms.includes(2) && m.dist(t) < 2900 && (st.weapon != 2 || b < .085)) { const g = game.lead(m, t); m.aimAt = g; if (game.ready(m, 2) && !world.blocked(m.pos.x, m.pos.z, t.pos.x, t.pos.z, 9)) game.fire(m, 2, t, g); }
  if (pull && m.alive) { if (w.lock && t && game.lock < 1) { if (!st.said) hud.say('กำลังล็อกเป้า'); st.said = true; return; } if (w.id == 'heli' && m.bird) { firing = false; return hud.say('อากาศยานกำลังปฏิบัติการ'); } const res = game.fire(m, st.weapon, t, aim); if (res == 'nolock') hud.say('หันเล็งไปที่ศัตรูเพื่อล็อกเป้าก่อน'); if (res == 'range') hud.say('เป้าอยู่นอกระยะ ' + (w.range / 1000).toFixed(1) + ' กม.'); if (res == 'ok' && w.id == 'asm' && world.blocked(m.pos.x, m.pos.z, t.pos.x, t.pos.z, 9)) hud.say('ระวัง เกาะบังวิถีจรวด', 2); if (res != 'wait') st.wait = 0; if (st.weapon != 2) firing = false; } else st.said = false;
  if (game.shots.some(s => s.air && s.target == m && s.pos.distanceTo(m.pos) < 1500) && (alarmT -= dt) < 0 && m.alive) { alarmT = .75; play('alarm'); }
}
function camera(dt) {
  if (mode == 'menu') { const s = game.me, L = s.def.L; menuA += dt * .035; const W = innerWidth, H = innerHeight, F = st.free || { cx: W / 2, cy: H / 2, w: W }, R = Math.max(L * .8, L * .5 / (.364 * F.w / H * .95)), a = s.heading + menuA + .25; cam.fov = 40; cam.position.set(s.pos.x + Math.sin(a) * R, 7 + L * .155 + (s.def.cv ? 22 : 0), s.pos.z + Math.cos(a) * R); cam.lookAt(s.pos.x, 9, s.pos.z); cam.setViewOffset(W, H, W / 2 - F.cx, H / 2 - F.cy, W, H); game.zoom = 1; return; }
  let s = game.me; if (!s.alive && s.sink > 6) { if (!dead?.alive) dead = game.ships.filter(o => o.alive && o.team == 0)[0] || game.ships.find(o => o.alive); if (dead) s = dead; } gradeP.uniforms.dead.value = lerp(gradeP.uniforms.dead.value, !game.me.alive && game.me.sink < 6 ? 1 : 0, dt * 2);
  look.sf = lerp(look.sf, look.scope ? 1 : 0, 1 - Math.exp(-dt * 12)); const f = look.sf, c = Math.cos(look.pitch), dir = D.set(Math.sin(look.yaw) * c, Math.sin(look.pitch), Math.cos(look.yaw) * c).clone(), up = 22 + look.dist * .175, back = look.dist * (1 - f), H = s.m.H + 8;
  if (!st.anchor || st.who != s) { st.anchor = s.pos.clone(); st.who = s; } st.anchor.lerp(s.pos, 1 - Math.exp(-dt * 14)); const x = st.anchor.x - Math.sin(look.yaw) * back, z = st.anchor.z - Math.cos(look.yaw) * back; let y = lerp(up - dir.y * look.dist * .75, H, f); y = Math.max(y, 7, world.height(x, z) + 9);
  const k = fx.shake * fx.shake * 2.2; cam.position.set(x + (Math.random() - .5) * k, y + (Math.random() - .5) * k, z + (Math.random() - .5) * k); cam.lookAt(cam.position.x + dir.x, cam.position.y + dir.y, cam.position.z + dir.z); const fov = innerWidth < innerHeight ? 68 : 50; cam.fov = lerp(fov, 13, f); cam.updateProjectionMatrix(); game.zoom = lerp(1, 3.2, f); s.root.visible = s.sink < 36 && f < .6; st.scope = look.scope; st.yaw = look.yaw; st.fov = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect);
}
let menuT = 0, wakeDt = 0;
function sim(dt) {
  if (mode == 'play' && !game.over) control(dt); else if (mode == 'play') game.me.rudder = 0; if (mode == 'menu') { game.me.rudder = Math.sin(menuT += dt * .1) * .06; if (Math.abs(game.me.pos.x) > 1500) game.me.pos.x = -900; }
  world.update(dt); game.cam.copy(cam.position); game.update(dt); camera(dt); cam.updateMatrixWorld(); fx.update(dt, cam);
}
function draw(t) {
  const focus = T0.copy(cam.position); if (cam.fov < 25 && game.target) focus.copy(game.target.pos); else { cam.getWorldDirection(D); focus.x += D.x * 480; focus.z += D.z * 480; }
  const n = draw.n = (draw.n || 0) + 1; wakeDt += draw.dt; if (n % 2 || opt.qual == 'high') { fx.updateWake(wakeDt, game.ships, focus); wakeDt = 0; }
  const shadowNow = n % Q.shadow == 0 || !world.sun.shadow.map; renderer.shadowMap.autoUpdate = shadowNow; if (shadowNow) { const s = game.me.alive || mode == 'menu' ? game.me : dead || game.me; world.follow(cam.fov < 25 && game.target ? game.target.pos : s.pos); }
  renderer.info.reset(); if (Q.refl && (n % Q.refl == 0 || n < 4)) { const hid = game.ships.filter(s => s.m.detail.visible).map(s => s.m.detail); world.renderReflection(cam, [...fx.hidden, world.trees, ...hid]); }
const gu = gradeP.uniforms; gu.time.value = t % 100; gu.asp.value = cam.aspect; gu.flash.value = world.flash > .55 || (world.flash > .2 && world.flash < .4) ? 1 : 0; D.copy(world.sunDir); T0.copy(cam.position).addScaledVector(D, 5000).project(cam); cam.getWorldDirection(DD); gu.sun.value.set(T0.x * .5 + .5, T0.y * .5 + .5, clamp((DD.dot(world.sunDir) - .3) * 2, 0, 1)); pipe.render(scene, cam);
}
draw.dt = .016;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; if (mode == 'pause') return; const dt = clamp(raw, .001, .05); draw.dt = dt; sim(dt); draw(now / 1000); if (mode == 'play') { hud.update(dt, cam, st); engine(Math.abs(game.me.speed) / game.me.vmax); }
  // hold 60 fps: step down quickly when late, back up only after a long steady stretch
  if (raw < 1) { fpsT += raw; fpsN++; } if (fpsT > .8) { const f = fpsN / fpsT; fpsT = fpsN = 0; $('fps').textContent = Math.round(f) + ' FPS'; if (settle > 0) settle--; else if (opt.qual != 'high' && !capped) {
    if (before && f < before * 1.08 && ++noGain > 1) { capped = true; applyTier(before0); } // lower detail is not helping: the screen or browser is the limit, so keep the nicer picture
    else if (f < 52 && tier < TIERS.length - 1) { if (!before) before0 = tier; if (f >= before * 1.08) noGain = 0; before = f; worst = tier; applyTier(tier + (f < 30 ? 2 : 1)); store.set('tier', tier); settle = 1; slow = 0; }
    else { before = noGain = 0; if (f > 58 && opt.qual == 'auto' && tier > 0 && tier - 1 > worst) { if (++slow > 9) { slow = 0; applyTier(tier - 1); store.set('tier', tier); settle = 1; } } else slow = 0; } } }
}
window.yutha = { frame, get tierNow() { return tier; }, get pipe() { return pipe; }, get passes() { return { bloom: { set enabled(v) { pipe.bloomOn = v; } } }; }, tier: v => applyTier(v), get game() { return game; }, get cam() { return cam; }, get renderer() { return renderer; }, get world() { return world; }, get hud() { return hud; }, look, st, opt, mood, start, port, set mode(m) { mode = m; }, get mode() { return mode; }, fire(v) { firing = v; }, step(n, dt = 1 / 30) { draw.dt = dt; for (let i = 0; i < n; i++) sim(dt); }, draw() { fx.updateWake(.001, game.ships, game.me.pos); draw(1); if (mode == 'play') hud.update(.03, cam, st); } };
boot();
