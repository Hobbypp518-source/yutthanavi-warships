// Screen furniture: labels, minimap, panels.
import * as THREE from 'three';
import { WEAPONS, SKILLS } from './game.js';
import { HALF } from './world.js';
import { shipModel, CLASSES } from './ships.js';
export const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString('en-US').replace(/,/g, ' '), km = d => (d / 1000).toFixed(1) + ' กม.';

const G = (a, b, id) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const ICON = {
  asm: `<defs>${G('#fff', '#8d9a9f', 'i1')}</defs><g transform="rotate(-32 40 40)"><path fill="url(#i1)" d="M4 37h58l12 3-12 3H4z"/><path fill="#c9d3d6" d="M30 37l9-15h5l-3 15zM30 43l9 15h5l-3-15zM4 37l-2-9h5l6 9zM4 43l-2 9h5l6-9z"/><path fill="#b43a30" d="M62 37l12 3-12 3z"/></g>`,
  vls: `<g transform="rotate(-32 40 40)" fill="#dfe6e8"><path d="M8 27h48l10 2.500-10 2.500H8zM14 38h48l10 2.500-10 2.500H14zM8 49h48l10 2.500-10 2.500H8z"/><path fill="#9fb0b5" d="M8 27l-4-5h8l4 5zM8 32l-4 5h8l4-5zM8 49l-4-5h8l4 5zM8 54l-4 5h8l4-5z"/></g>`,
  gun: `<defs>${G('#c5ced2', '#5d6a70', 'i3')}</defs><path fill="url(#i3)" d="M30 58V34l8-12h22l12 12v24z"/><path fill="#8b989d" d="M30 34l8-12h22l-6 12z"/><path fill="#d5dde0" d="M38 38L4 46v4l34-5z"/><path fill="#3b454a" d="M24 58h52v7H24z"/>`,
  rocket: `<path fill="#aab5b9" d="M10 20l50-6 10 8v26l-10 6-50-4z"/><g fill="#1d2529">${[0, 1, 2, 3].map(r => [0, 1, 2, 3, 4].map(c => `<circle cx="${17 + c * 9.500}" cy="${24 + r * 7.500}" r="2.900"/>`).join('')).join('')}</g><path fill="#5d6a70" d="M28 52h22l6 16H22z"/>`,
  torp: `<defs>${G('#e2bb6c', '#6d5220', 'i5')}</defs><g transform="rotate(-32 40 40)"><path fill="url(#i5)" d="M10 34h52q14 0 14 6t-14 6H10z"/><path fill="#3b454a" d="M10 34l-6 4v4l6 4zM2 30h4v20H2z"/><path fill="#b43a30" d="M62 34q14 0 14 6t-14 6z"/></g>`,
  heli: `<g fill="#dfe6e8"><path d="M8 38q6-12 22-12h12l6 8 26-3v5l-26 8q-4 10-18 10-18 0-22-16z"/><path d="M2 20h62v3H2zM30 20h4v8h-4zM70 20h4v22h-4zM14 58h36v3H14zM22 52h3v7h-3zM40 50h3v9h-3z"/><path fill="#26343b" d="M11 38q5-9 14-9v9z"/></g>`
};
ICON.jet = `<g transform="rotate(40 40 40)"><path fill="#dfe6e8" d="M40 6q5 8 5 20l24 20v7l-24-7-1 14 9 8v5l-13-4-13 4v-5l9-8-1-14-24 7v-7l24-20q0-12 5-20z"/><path fill="#26343b" d="M40 14q2.500 5 2.500 11h-5q0-6 2.500-11z"/></g>`;
const SHORT = ['ต่อต้านเรือ', 'แนวดิ่ง', 'ปืนใหญ่', 'จรวดชุด', 'ตอร์ปิโด', 'ฮ. โจมตี'];
// thumb arc around the fire button, in design pixels: near ring first
const ARC = [[-84, 10], [-62, -60], [8, -84], [-146, -12], [-116, -92], [-34, -144]];
export const icon = (i, cv) => `<svg viewBox="0 0 80 80">${ICON[i == 5 && cv ? 'jet' : WEAPONS[i].id]}</svg>`;
const SK = { repair: '<path d="M6 6l6 6M4 9l5-5 5 5-5 5zM13 13l14 14M26 5a7 7 0 0 0-9 9L6 25l4 4 11-11a7 7 0 0 0 9-9l-5 4-4-4z"/>', decoy: '<circle cx="17" cy="17" r="11" stroke-dasharray="12 5.300"/><path d="M17 1v8M17 25v8M1 17h8M25 17h8M12 19l9-5M13 14h8v6"/>', load: '<path d="M6 30V14q0-8 4-11 4 3 4 11v16zM18 30V14q0-8 4-11 4 3 4 11v16zM6 24h8M18 24h8M29 8v8M25 12h8" />', radar: '<path d="M17 18L9 32M17 18l8 14M11 12a8 8 0 0 0 0 11M23 12a8 8 0 0 1 0 11M6 7a15 15 0 0 0 0 21M28 7a15 15 0 0 1 0 21M17 16v3"/>' };

// fires on touch-down: a click never comes while another finger is holding the stick
export function press(el, down, up, move) {
  el.onpointerdown = e => { if (e.button) return; e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch { } el.classList.add('dn'); el.pid = e.pointerId; down(e); };
  el.onpointerup = el.onpointercancel = e => { if (e.pointerId != el.pid) return; el.pid = null; el.classList.remove('dn'); up?.(e); }; if (move) el.onpointermove = e => { if (e.pointerId === el.pid) move(e); };
  el.onclick = e => { if (!e.detail) { down(e); up?.(e); } };
}

export class Hud {
  constructor(renderer, world) { this.renderer = renderer; this.world = world; this.sil = {}; this.lab = new Map(); this.dm = []; this.v = new THREE.Vector3(); this.msgT = 0; this.hurtA = 0; this.mapBase(); }
  // side-view cut-out of the real model, used as a CSS mask
  silhouette(id) {
    if (this.sil[id]) return this.sil[id]; const m = shipModel(id), d = CLASSES[id], W = 512, H = Math.round(W * (m.H + 9) / (d.L + 4)), sc = new THREE.Scene(); sc.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }); sc.add(m.root);
    const c = new THREE.OrthographicCamera(-d.L / 2 - 2, d.L / 2 + 2, m.H + 9, 0, 1, 400); c.position.set(-200, 0, 0); c.lookAt(0, 0, 0); const rt = new THREE.WebGLRenderTarget(W, H), r = this.renderer, a = r.getClearAlpha(); r.setClearAlpha(0); r.setRenderTarget(rt); r.clear(); r.render(sc, c); const px = new Uint8Array(W * H * 4); r.readRenderTargetPixels(rt, 0, 0, W, H, px); r.setRenderTarget(null); r.setClearAlpha(a); rt.dispose();
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, j = ((H - 1 - y) * W + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = px[j] > 20 ? 255 : 0; } g.putImageData(im, 0, 0); return this.sil[id] = `url(${cv.toDataURL()})`;
  }
  mapBase() { const S = 280, c = this.base = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = (x / S * 2 - 1) * HALF, Z = (y / S * 2 - 1) * HALF, h = this.world.height(X, Z), i = (y * S + x) * 4; let r = 10, gg = 34, b = 70; if (h > 0) { const s = this.world.height(X - 25, Z - 25), l = Math.max(.35, Math.min(1.2, .8 + (h - s) * .02)); r = 190 * l; gg = 200 * l; b = 212 * l; } im.data.set([r, gg, b, h > 0 ? 255 : 215], i); } g.putImageData(im, 0, 0); g.strokeStyle = 'rgba(160,190,215,.28)'; for (let i = 0; i <= 7; i++) { const p = Math.round(i * S / 7) + .5; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.moveTo(0, p); g.lineTo(S, p); g.stroke(); } }
  begin(game, act) {
    this.game = game; const me = game.me; $('labels').textContent = ''; this.lab.clear(); this.dm = []; $('feed').textContent = ''; $('sName').textContent = me.def.name; $('sSil').style.setProperty('--m', this.silhouette(me.id)); $('sMax').textContent = ' / ' + fmt(me.max);
    $('weapons').innerHTML = WEAPONS.map((w, i) => `<button data-i="${i}" title="${w.name}" aria-label="${w.name}"><kbd>${i + 1}</kbd>${icon(i, me.def.cv)}<b></b><span class="cd"></span><small>${i == 5 && me.def.cv ? 'ฝูงบิน' : SHORT[i]}</small></button>`).join(''); $('skills').innerHTML = SKILLS.map((w, i) => `<button data-i="${i}" title="${w.name}" aria-label="${w.name}"><kbd>${w.key}</kbd><svg viewBox="0 0 34 34">${SK[w.id]}</svg><b></b><span class="cd"></span><small>${w.name}</small></button>`).join('');
    const w = this.W = [...$('weapons').children], k = this.K = [...$('skills').children]; let n = 0; w.forEach((b, i) => { press(b, () => act.weapon(i)); b.hidden = !me.def.arms.includes(i); if (!b.hidden) { const [x, y] = ARC[n++]; b.style.setProperty('--x', x); b.style.setProperty('--y', y); } }); k.forEach((b, i) => press(b, () => act.skill(i))); this.fi = -1;
    for (const t of [0, 1]) { const L = game.ships.filter(s => s.team == t); $(t ? 'fleetB' : 'fleetA').innerHTML = L.map(s => `<i class="${s.player ? 'me' : ''}"></i>`).join(''); }
    for (const s of game.ships) if (!s.player) { const d = document.createElement('div'); d.className = 'lb ' + (s.team ? 'f' : 'a'); d.innerHTML = '<div></div><i><b></b></i><span></span><em></em>'; d.firstChild.textContent = s.name; $('labels').append(d); this.lab.set(s, d); }
  }
  say(t, d = 1.6) { $('msg').textContent = t; $('msg').style.opacity = 1; this.msgT = d; }
  feed(html) { const d = document.createElement('div'); d.append(...html); $('feed').append(d); setTimeout(() => d.style.opacity = 0, 5000); setTimeout(() => d.remove(), 5800); while ($('feed').children.length > 5) $('feed').firstChild.remove(); }
  damage({ dmg, at, crit, t }) { const o = this.dm.find(d => d.s == t && d.t < .35 && !d.crit && !crit); if (o) { o.v += dmg; o.e.textContent = fmt(o.v); return; } const e = document.createElement('div'); e.className = 'dm' + (crit ? ' c' : ''); e.textContent = fmt(dmg); $('labels').append(e); this.dm.push({ e, s: t, v: dmg, crit, p: at.clone(), t: 0, x: Math.random() * 50 - 25 }); }
  project(p, cam) { const v = this.v.copy(p).project(cam); return { x: (v.x * .5 + .5) * innerWidth, y: (-v.y * .5 + .5) * innerHeight, ok: v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.2, vx: v.x, vy: v.y }; }
  update(dt, cam, st) {
    const g = this.game, me = g.me, p = new THREE.Vector3();
    for (const [s, d] of this.lab) { let show = s.alive && (s.team == 0 || s.seen); if (show) { p.copy(s.pos); p.y = s.m.H + 12; const q = this.project(p, cam); show = q.ok; if (show) { const top = Math.max(q.y, 74); d.style.transform = `translate(${q.x.toFixed(1)}px,${top.toFixed(1)}px) translate(-50%,-100%)`; d.children[1].firstChild.style.width = s.hp / s.max * 100 + '%'; d.children[2].textContent = km(me.dist(s)); d.classList.toggle('sel', s == g.target); d.classList.toggle('lock', s == g.target && g.lock >= 1); } } d.style.display = show ? '' : 'none'; }
    this.dm = this.dm.filter(o => { o.t += dt; const q = this.project(o.p, cam); if (o.t > 1.5) { o.e.remove(); return false; } o.e.style.display = q.ok ? '' : 'none'; o.e.style.transform = `translate(${q.x + o.x}px,${q.y - 40 - o.t * 46}px) translate(-50%,-50%)`; o.e.style.opacity = Math.min(1, (1.5 - o.t) * 2.5); return true; });
    if ((this.ht = (this.ht || 0) - dt) > 0 && !window.__manual) return; this.ht = .05; dt = .05;
    const T = Math.ceil(g.left); $('clock').textContent = Math.floor(T / 60) + ':' + String(T % 60).padStart(2, '0');
    for (const t of [0, 1]) g.ships.filter(s => s.team == t).forEach((s, i) => { const e = $(t ? 'fleetB' : 'fleetA').children[i]; e.style.setProperty('--h', s.hp / s.max * 100 + '%'); e.classList.toggle('x', !s.alive); });
    $('sHp').textContent = fmt(me.hp); const f = me.hp / me.max; $('sSil').firstChild.style.width = $('hpBar').style.width = f * 100 + '%'; const col = f > .5 ? '' : f > .25 ? '#ffb02e' : '#ff3b34'; $('sSil').firstChild.style.background = $('hpBar').style.background = $('sHp').style.color = col; $('sFx').textContent = me.regen > 0 ? 'กำลังซ่อม' : me.fires.length ? 'ไฟไหม้ ' + me.fires.length + ' จุด' : me.boost > 0 ? 'เร่งบรรจุ' : '';
    $('kn').textContent = Math.round(Math.abs(me.speed) / me.vmax * me.def.knots) + ' นอต'; for (const b of $('tele').querySelectorAll('button')) b.classList.toggle('on', +b.dataset.t == me.tele);
    this.W.forEach((b, i) => { const w = WEAPONS[i], c = me.cool[i], full = w.reload * me.def.reload; b.classList.toggle('on', i == st.weapon); b.children[3].style.setProperty('--c', Math.min(1, c / full).toFixed(3)); b.children[2].textContent = i == 5 && me.bird ? '' : c > .9 && w.id != 'gun' ? Math.ceil(c) : ''; b.style.opacity = i == 5 && me.bird ? .55 : 1; }); this.K.forEach((b, i) => { const k = me.sk[i]; b.children[2].textContent = k.n; b.children[3].style.setProperty('--c', (k.cd / SKILLS[i].cd).toFixed(3)); b.classList.toggle('off', !k.n); });
    const w = WEAPONS[st.weapon], c = me.cool[st.weapon]; $('rDist').textContent = st.aimDist < 1000 ? Math.round(st.aimDist) + ' ม.' : km(st.aimDist); $('rAmmo').textContent = c > 0 ? c.toFixed(1) + ' วิ' : w.n > 1 ? '×' + w.n : 'พร้อม'; $('rLoad').style.strokeDasharray = (1 - Math.min(1, c / (w.reload * me.def.reload))) * 100 + ' 100'; $('ret').classList.toggle('on', st.good); const F = $('tF'); F.style.setProperty('--c', Math.min(1, c / (w.reload * me.def.reload)).toFixed(3)); F.classList.toggle('wait', c > 0 && w.id != 'gun'); if (this.fi != st.weapon) { this.fi = st.weapon; $('fIco').innerHTML = icon(st.weapon, me.def.cv); } $('scope').style.opacity = st.scope ? 1 : 0;
    this.hurtA *= Math.exp(-dt * 3); $('hurt').style.opacity = Math.max(this.hurtA, me.alive && f < .25 ? .22 : 0); if ((this.msgT -= dt) < 0) $('msg').style.opacity = 0;
    const inc = me.alive ? g.shots.filter(m => m.air && m.target == me) : []; $('warn').style.opacity = inc.length ? .65 + .35 * Math.sin(performance.now() / 90) : 0; $('warn').textContent = 'จรวดพุ่งเข้ามา ' + inc.length + ' ลูก'; const A = $('arrows'), R = Math.min(innerWidth, innerHeight) * .27, list = inc.slice(0, 6); while (A.children.length < list.length) A.append(document.createElement('i')); [...A.children].forEach((e, i) => { const m = list[i]; e.style.display = m ? '' : 'none'; if (m) { const a = st.yaw - Math.atan2(m.pos.x - me.pos.x, m.pos.z - me.pos.z); e.style.transform = `rotate(${a}rad) translateY(${-R}px)`; } });
    $('score').firstChild.textContent = fmt(me.dealt); $('intercepts').firstChild.textContent = st.intercepts; if ((this.mt = (this.mt || 0) - dt) < 0) { this.mt = .08; this.map(st); }
  }
  map(st) {
    const c = $('map'), g = c.getContext('2d'), S = c.width, k = S / 2 / HALF, G = this.game, me = G.me, X = v => (v + HALF) * k; g.clearRect(0, 0, S, S); g.drawImage(this.base, 0, 0, S, S); const x = X(me.pos.x), z = X(me.pos.z), ring = (r, s, w = 3) => { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.arc(x, z, r * k, 0, 7); g.stroke(); };
    ring(WEAPONS[st.weapon].range, '#18d43c'); ring(3500, '#d5dde2', 2); ring(1050, '#2a35ff', 2); g.fillStyle = 'rgba(210,225,235,.22)'; g.beginPath(); g.moveTo(x, z); const a = Math.PI / 2 - st.yaw, h = st.fov / 2; g.arc(x, z, 4200 * k, a - h, a + h); g.fill();
    for (const m of G.shots) if (m.air || m.kind == 'torp') { if (m.kind == 'torp' && m.team && Math.hypot(m.pos.x - me.pos.x, m.pos.z - me.pos.z) > 900) continue; g.fillStyle = m.team ? '#ff7a4d' : '#9dffd6'; g.fillRect(X(m.pos.x) - 3, X(m.pos.z) - 3, 6, 6); }
    for (const s of G.ships) { if (!s.alive || (s.team && !s.seen)) continue; g.save(); g.translate(X(s.pos.x), X(s.pos.z)); g.rotate(Math.PI - s.heading); g.fillStyle = s.player ? '#fff' : s.team ? '#ff3b34' : '#0fdc8f'; if (s == G.target) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 21, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(0, -16); g.lineTo(7, -5); g.lineTo(7, 12); g.lineTo(-7, 12); g.lineTo(-7, -5); g.fill(); g.restore(); }
  }
}
