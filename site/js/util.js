// Shared maths, noise and procedurally painted textures.
import * as THREE from 'three';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const wrapAngle = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };

export function rng(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function hash(x, y) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
// Value noise; `per` makes it tile.
export function noise(x, y, per = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const w = v => per ? ((v % per) + per) % per : v;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const x0 = w(xi), x1 = w(xi + 1), y0 = w(yi), y1 = w(yi + 1);
  return lerp(lerp(hash(x0, y0), hash(x1, y0), u), lerp(hash(x0, y1), hash(x1, y1), u), v);
}
export function fbm(x, y, oct = 5, per = 0) { let s = 0, a = .5, n = 0; for (let i = 0; i < oct; i++) { s += a * noise(x, y, per); n += a; x *= 2; y *= 2; per *= 2; a *= .5; } return s / n; }
export function ridged(x, y, oct = 6) {
  let s = 0, a = .5, n = 0, prev = 1;
  for (let i = 0; i < oct; i++) { let v = 1 - Math.abs(noise(x, y) * 2 - 1); v *= v; s += a * v * prev; n += a; prev = v * .7 + .3; const X = x; x = x * 1.7 - y * 1.1 + 13.1; y = X * 1.1 + y * 1.7 + 7.7; a *= .5; }
  return s / n;
}

function dataTex(size, data, linear = true) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8;
  if (!linear) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true; return t;
}

// rg = ripple slope, b = height, a = foam lace. Tiles.
export function waterTexture(S = 512) {
  const r = rng(7), H = new Float32Array(S * S), waves = [];
  for (let i = 0; i < 46; i++) {
    const k = 2 + Math.pow(r(), 1.7) * 30, a = (r() - .5) * 2.3 + .5;
    const kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k), m = Math.hypot(kx, ky) || 1;
    waves.push([kx, ky, r() * 6.283, .9 / Math.pow(m, 1.15)]);
  }
  const T = 2048, sin = new Float32Array(T); for (let i = 0; i < T; i++) { const s = Math.sin(i / T * 6.2831853); sin[i] = 1 - Math.pow(1 - (s * .5 + .5), .8) * 2; }
  for (const [kx, ky, p, a] of waves) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++)
    H[y * S + x] += a * sin[(((kx * x + ky * y) / S + p / 6.283) * T) & (T - 1)];
  const d = new Uint8Array(S * S * 4), at = (x, y) => H[((y + S) % S) * S + (x + S) % S];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4, dx = (at(x + 1, y) - at(x - 1, y)), dy = (at(x, y + 1) - at(x, y - 1));
    d[i] = clamp(128 + dx * 420, 0, 255); d[i + 1] = clamp(128 + dy * 420, 0, 255); d[i + 2] = clamp(128 + at(x, y) * 60, 0, 255);
    const u = x / S * 8, v = y / S * 8, wx = fbm(u + 3, v, 3, 8) * 2.4, wy = fbm(u, v + 5, 3, 8) * 2.4;
    const cell = 1 - Math.abs(fbm(u + wx, v + wy, 4, 8) * 2 - 1);
    const cell2 = 1 - Math.abs(fbm(u * 3 + wy, v * 3 + wx, 3, 24) * 2 - 1);
    d[i + 3] = clamp((Math.pow(cell, 5) * .65 + Math.pow(cell2, 4) * .45) * 255, 0, 255);
  }
  return dataTex(S, d);
}
let nt; export const noiseTexture = () => nt ||= makeNoise();
function makeNoise(S = 256) {
  const d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4, u = x / S * 8, v = y / S * 8;
    d[i] = fbm(u, v, 5, 8) * 255; d[i + 1] = fbm(u + 31, v + 11, 5, 8) * 255;
    d[i + 2] = (1 - Math.abs(fbm(u + 5, v + 71, 5, 8) * 2 - 1)) * 255; d[i + 3] = noise(x * .5, y * .5, S / 2) * 255;
  }
  return dataTex(S, d);
}

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// Near-white steel plating with fittings, multiplied by vertex colours. 14 m per tile. Broad dirt comes from the shader.
export function platingTextures() {
  const S = 2048, c = canvas(S, S), g = c.getContext('2d'), b = canvas(S, S), h = b.getContext('2d'), r = rng(3), M = S / 14; // M: pixels per metre
  g.fillStyle = '#e2e3e3'; g.fillRect(0, 0, S, S); h.fillStyle = '#808080'; h.fillRect(0, 0, S, S);
  const rust = (x, y, l, w, a = .4) => { const q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(112,66,36,${a})`); q.addColorStop(.3, `rgba(104,66,42,${a * .5})`); q.addColorStop(1, 'rgba(96,62,40,0)'); g.fillStyle = q; g.fillRect(x, y, w, l); };
  const edge = (x, y, w, hh, up = '#bdbdbd') => { h.fillStyle = up; h.fillRect(x, y, w, hh); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y, w, 2); g.fillRect(x, y, 2, hh); g.fillStyle = 'rgba(10,14,18,.42)'; g.fillRect(x, y + hh - 2, w, 3); g.fillRect(x + w - 2, y, 3, hh); };
  for (let row = 0; row < 6; row++) {
    const y = Math.round(row * S / 6), H = S / 6; let x = 0;
    while (x < S) {
      const w = Math.min(S - x, 260 + r() * 340), v = r() * 10 - 5;
      g.fillStyle = v > 0 ? `rgba(255,255,255,${v / 80})` : `rgba(0,0,0,${-v / 80})`; g.fillRect(x, y, w, H);
      // raised weld beads with a shadow either side
      h.fillStyle = '#a8a8a8'; h.fillRect(x, y, 4, H); h.fillRect(x, y, w, 4); g.fillStyle = 'rgba(20,26,32,.16)'; g.fillRect(x + 4, y, 2, H); g.fillRect(x, y + 4, w, 2); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y, 3, H); g.fillRect(x, y, w, 3);
      for (let i = 1; i < 4; i++) { h.fillStyle = 'rgba(150,150,150,.35)'; h.fillRect(x + w * i / 4, y + 6, 3, H - 8); }
      const k = r(), a = x + 40 + r() * Math.max(10, w - 220), q = y + 60 + r() * 60;
      if (k < .2) { // watertight hatch with dogs
        const W = .72 * M, HH = 1.1 * M; g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(a, q, W, HH); edge(a, q, W, HH); for (const [u, f] of [[-6, .15], [-6, .5], [-6, .85], [W - 4, .15], [W - 4, .5], [W - 4, .85]]) { g.fillStyle = '#6d7377'; g.fillRect(a + u, q + HH * f, 11, 5); h.fillStyle = '#e8e8e8'; h.fillRect(a + u, q + HH * f, 11, 5); } rust(a + W * .2, q + HH, 60, 5); rust(a + W * .8, q + HH, 40 + r() * 70, 4);
      } else if (k < .38) { // louvre
        const W = .9 * M, HH = .75 * M; edge(a, q, W, HH); for (let z = 8; z < HH - 6; z += 9) { g.fillStyle = 'rgba(8,10,14,.62)'; g.fillRect(a + 7, q + z, W - 14, 5); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(a + 7, q + z + 5, W - 14, 1.5); h.fillStyle = '#4a4a4a'; h.fillRect(a + 7, q + z, W - 14, 5); }
      } else if (k < .52) { // electrical box and conduit
        const W = .4 * M, HH = .55 * M; edge(a, q, W, HH, '#d8d8d8'); g.fillStyle = '#b3a13a'; g.fillRect(a + W * .3, q + HH * .25, W * .4, 7); h.fillStyle = '#c8c8c8'; h.fillRect(a + W / 2, y, 6, q - y); g.fillStyle = 'rgba(20,26,32,.4)'; g.fillRect(a + W / 2 + 6, y, 3, q - y); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(a + W / 2, y, 4, q - y); rust(a + 6, q + HH, 90, 5, .3);
      } else if (k < .62) { // rungs
        for (let z = y + 16; z < y + H - 12; z += .3 * M) { g.fillStyle = 'rgba(15,18,22,.5)'; g.fillRect(a, z + 4, .42 * M, 4); g.fillStyle = '#c9cdcf'; g.fillRect(a, z, .42 * M, 4); h.fillStyle = '#ececec'; h.fillRect(a, z, .42 * M, 5); }
      } else if (k < .7) { g.fillStyle = 'rgba(28,34,40,.7)'; g.font = `700 ${.2 * M}px Arial`; g.fillText(['NO STEP', 'DANGER', '3-42-1', 'FIRE STA 4', '2-110-3', 'KEEP CLEAR'][Math.floor(r() * 6)], a, q); } else if (k < .715) { g.fillStyle = '#9c2f27'; edge(a, q, .5 * M, .5 * M, '#dcdcdc'); g.fillStyle = 'rgba(156,47,39,.9)'; g.fillRect(a + 4, q + 4, .5 * M - 8, .5 * M - 8); g.fillStyle = 'rgba(230,230,230,.7)'; g.fillRect(a + .2 * M, q + .08 * M, 5, .34 * M); }
      for (let z = x + 12; z < x + w - 6 && row % 2; z += 21) { g.fillStyle = 'rgba(30,36,42,.17)'; g.fillRect(z, y + 11, 4, 4); h.fillStyle = '#b4b4b4'; h.fillRect(z, y + 11, 4, 4); }
      if (r() < .55) rust(x + r() * w, y + 4, 60 + r() * 200, 3 + r() * 8, .12 + r() * .24);
      for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '70,78,84'},.10)`; g.fillRect(x + r() * w, y + r() * H, 30 + r() * 110, 20 + r() * 60); } // touch-up paint
      x += w;
    }
  }
  const m = tex(c), bm = tex(b, false); for (const t of [m, bm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; }
  return { map: m, bump: bm };
}

// Top half of the image: starboard. Bottom half: port. x runs along the ship.
export function hullTexture({ number, color, L, draft, top, name = '' }) {
  const W = L < 90 ? 2048 : 4096, HH = 512, c = canvas(W, HH * 2), g = c.getContext('2d'), r = rng(number.length * 91 + L);
  const wl = Math.min(.9, top * .09), bt = Math.min(1.75, top * .19);
  const Y = (m, o) => o + HH * (1 - (m + draft) / (top + draft));
  for (let side = 0; side < 2; side++) {
    const o = side * HH; g.save(); g.beginPath(); g.rect(0, o, W, HH); g.clip();
    g.fillStyle = color; g.fillRect(0, o, W, HH);
    const pw = W / L, ph = HH / (top + draft);
    for (let y = 0, k = 0; y < top; y += 2.3, k++) for (let x = (k % 2) * 3.5; x < L; x += 6 + r() * 3) {
      const v = r() * .11 - .055; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(x * pw, Y(y + 2.3, o), 8 * pw, 2.3 * ph);
      g.fillStyle = 'rgba(18,24,30,.2)'; g.fillRect(x * pw, Y(y + 2.3, o), 1.6, 2.3 * ph); g.fillRect(x * pw, Y(y + 2.3, o), 8 * pw, 1.3);
    }
    for (let i = 0; i < 130; i++) { // weather streaks
      const x = r() * W, y0 = Y(r() * top, o), l = (1 + r() * 4) * ph, gr = g.createLinearGradient(0, y0, 0, y0 + l), rust = r() < .4;
      const q = rust ? '104,62,36' : '20,24,28', a = rust ? .34 * r() : .22 * r(); gr.addColorStop(0, `rgba(${q},${a})`); gr.addColorStop(1, `rgba(${q},0)`); g.fillStyle = gr; g.fillRect(x, y0, 2 + r() * 9, l);
    }
    g.fillStyle = 'rgba(10,13,17,.75)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((.12 + r() * .76) * W, Y(top * .35 + r(), o), 3.4, 0, 7); g.fill(); }
    g.fillStyle = '#6b1d1a'; g.fillRect(0, Y(wl, o), W, HH);
    for (let i = 0; i < 260; i++) { g.fillStyle = r() < .5 ? 'rgba(40,8,8,.18)' : 'rgba(190,120,100,.10)'; g.fillRect(r() * W, Y(wl - r() * draft, o), 40 + r() * 160, 3 + r() * 9); }
    g.fillStyle = '#101214'; g.fillRect(0, Y(bt, o), W, (bt - wl + .1) * ph);
    for (let i = 0; i < L / 5; i++) { // scuppers with salt and rust trails
      const x = (.06 + r() * .86) * W, y0 = Y(top * (.45 + r() * .4), o), l = (.8 + r() * 2.6) * ph; g.fillStyle = '#1b2024'; g.fillRect(x - 3, y0 - 3, 9, 6); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x - 3, y0 - 5, 9, 2);
      const q = g.createLinearGradient(0, y0, 0, y0 + l), k = r() < .55 ? '128,74,40' : '214,220,222'; q.addColorStop(0, `rgba(${k},.6)`); q.addColorStop(.25, `rgba(${k},.3)`); q.addColorStop(1, `rgba(${k},0)`); g.fillStyle = q; g.fillRect(x - 2, y0 + 3, 5 + r() * 5, l); }
    g.fillStyle = 'rgba(232,236,238,.92)'; g.textBaseline = 'middle'; g.textAlign = 'center'; for (const u of [.925, .5, .035]) for (let m = 0; m < Math.min(5, top * .55); m++) { g.save(); g.translate((side ? 1 - u : u) * W, Y(m * .9 + .5, o)); g.scale(pw / ph, 1); g.font = `700 ${.42 * ph}px Arial`; g.fillText(String(Math.round(draft) + m), 0, 0); g.restore(); }
    if (L > 90) for (const u of [.9, .86]) { g.strokeStyle = 'rgba(232,236,238,.85)'; g.lineWidth = 3; g.beginPath(); const X = (side ? 1 - u : u) * W, yy = Y(bt + .75, o), R = .42; g.ellipse(X, yy, R * pw, R * ph, 0, 0, 7); g.moveTo(X - R * .7 * pw, yy - R * .7 * ph); g.lineTo(X + R * .7 * pw, yy + R * .7 * ph); g.moveTo(X + R * .7 * pw, yy - R * .7 * ph); g.lineTo(X - R * .7 * pw, yy + R * .7 * ph); g.stroke(); }
    if (L > 60) { g.save(); g.translate((side ? .93 : .07) * W, Y(top * .52, o)); g.scale(pw / ph, 1); g.font = `700 ${Math.min(1.05, top * .16) * ph}px Arial`; g.fillStyle = 'rgba(8,10,14,.6)'; g.fillText(name.toUpperCase(), 2, 3); g.fillStyle = '#dfe4e6'; g.fillText(name.toUpperCase(), 0, 0); g.restore(); }
    // pennant number; port side runs bow-left
    const u = .885, x = (side ? 1 - u : u) * W;
    g.save(); g.translate(x, Y(top * .47, o)); g.scale(pw / ph, 1); g.font = `700 ${Math.min(3.7, top * .46) * ph}px "Arial Narrow",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(8,10,14,.8)'; g.fillText(number, 5, 5); g.fillStyle = '#eceff0'; g.fillText(number, 0, 0); g.restore();
    const ax = (side ? .055 : .945) * W; g.fillStyle = '#15181b'; g.beginPath(); g.ellipse(ax, Y(top * .55, o), Math.min(1.3, top * .13) * pw, Math.min(1.2, top * .12) * ph, 0, 0, 7); g.fill();
    g.restore();
  }
  return tex(c);
}

// Atlas of 16 billowing puffs: rg = normal, b = crevice shade, a = density.
export function puffAtlas(C = 192) {
  const S = C * 4, d = new Uint8Array(S * S * 4), r = rng(21), H = new Float32Array(C * C);
  for (let n = 0; n < 16; n++) {
    const balls = [[0, 0, .5]]; for (let i = 0; i < 26; i++) { const a = r() * 6.283, q = .2 + Math.sqrt(r()) * .5; balls.push([Math.cos(a) * q, Math.sin(a) * q, .13 + r() * .22 * (1.15 - q)]); } for (let i = 0; i < 60; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * .78; balls.push([Math.cos(a) * q, Math.sin(a) * q, .05 + r() * .09]); }
    H.fill(0); for (const [bx, by, R] of balls) { const base = Math.sqrt(Math.max(0, .62 - bx * bx - by * by)) * .55, x0 = Math.max(0, ((bx - R + 1) / 2 * C) | 0), x1 = Math.min(C - 1, ((bx + R + 1) / 2 * C) | 0), y0 = Math.max(0, ((by - R + 1) / 2 * C) | 0), y1 = Math.min(C - 1, ((by + R + 1) / 2 * C) | 0); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = x / C * 2 - 1 - bx, v = y / C * 2 - 1 - by, q = R * R - u * u - v * v; if (q > 0) { const h = base + Math.sqrt(q); if (h > H[y * C + x]) H[y * C + x] = h; } } }
    const blur = R => { const T = new Float32Array(C * C); for (let y = 0; y < C; y++) { let s = 0; for (let x = -R; x < C; x++) { s += (H[y * C + x + R] || 0) * (x + R < C) - (x - R - 1 >= 0 ? H[y * C + x - R - 1] : 0); if (x >= 0) T[y * C + x] = s / (2 * R + 1); } } const O = new Float32Array(C * C); for (let x = 0; x < C; x++) { let s = 0; for (let y = -R; y < C; y++) { s += (y + R < C ? T[(y + R) * C + x] : 0) - (y - R - 1 >= 0 ? T[(y - R - 1) * C + x] : 0); if (y >= 0) O[y * C + x] = s / (2 * R + 1); } } return O; };
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const h = H[y * C + x]; if (h) H[y * C + x] = h * (.72 + .56 * fbm(x * .055 + n * 9, y * .055, 5)); }
    const soft = blur(3), wide = blur(16), ox = (n % 4) * C, oy = (n >> 2) * C;
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const i = y * C + x, j = ((oy + y) * S + ox + x) * 4, gx = (soft[i + (x < C - 1)] - soft[i - (x > 0)]) * C / 4, gy = (soft[i + (y < C - 1 ? C : 0)] - soft[i - (y > 0 ? C : 0)]) * C / 4, l = 1 / Math.hypot(gx, gy, 1), R = Math.hypot(x / C * 2 - 1, y / C * 2 - 1); d[j] = 128 - gx * l * 127; d[j + 1] = 128 - gy * l * 127; d[j + 2] = clamp(128 + (soft[i] - wide[i]) * 400, 0, 255); d[j + 3] = clamp((wide[i] * 1.15 + soft[i] * .25) * smooth(1, .55, R) * (.7 + .6 * fbm(x * .04 + 40 + n * 5, y * .04, 4)), 0, 1) * 255; }
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export function scorchTexture(S = 256) {
  const d = new Uint8Array(S * S * 4), r = rng(8); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S * 2 - 1, v = y / S * 2 - 1, a = Math.atan2(v, u), n = fbm(a * 2.2 + 20, 3, 3) * .5 + fbm(u * 5 + 9, v * 5 + 9, 4) * .5, l = Math.hypot(u, v) * (1.5 - n * 1.0), i = (y * S + x) * 4, hole = l < .2 + n * .1, burn = l < .34 + n * .14; d[i] = hole ? 3 : burn ? 62 * n : 16; d[i + 1] = hole ? 2 : burn ? 40 * n : 14; d[i + 2] = hole ? 2 : burn ? 28 * n : 13; d[i + 3] = 255 * Math.min(1, smooth(1, .3, l) * (.75 + n * .4)) * smooth(1, .85, Math.hypot(u, v)); }
  const t = dataTex(S, d, false); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
