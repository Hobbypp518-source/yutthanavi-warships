// All sound is synthesised; nothing is downloaded.
let ac, master, nb, sea, eng; export const sound = { on: true };
export function initSound() {
  if (ac) { ac.resume?.(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const cp = ac.createDynamicsCompressor(); master = ac.createGain(); master.gain.value = sound.on ? .7 : 0; master.connect(cp).connect(ac.destination);
  nb = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (f, q, g, type = 'lowpass') => { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const G = ac.createGain(); G.gain.value = g; s.connect(b).connect(G).connect(master); s.start(); return { b, G }; };
  sea = loop(520, .3, .05); eng = loop(75, 3, .0);
}
export function setSound(v) { sound.on = v; if (master) master.gain.setTargetAtTime(v ? .7 : 0, ac.currentTime, .05); }
export function engine(v) { if (eng) { eng.G.gain.setTargetAtTime(.10 + v * .34, ac.currentTime, .4); eng.b.frequency.setTargetAtTime(58 + v * 55, ac.currentTime, .6); sea.G.gain.setTargetAtTime(.04 + v * .06, ac.currentTime, .5); } }
function burst(f0, f1, dur, g, type = 'lowpass', q = .7, delay = 0, atk = .004) { const t = ac.currentTime + delay, s = ac.createBufferSource(); s.buffer = nb; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); const G = ac.createGain(); G.gain.setValueAtTime(.0001, t); G.gain.exponentialRampToValueAtTime(g, t + atk); G.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b).connect(G).connect(master); s.start(t, Math.random() * 2); s.stop(t + dur + .05); }
function tone(f0, f1, dur, g, type = 'sine', delay = 0) { const t = ac.currentTime + delay, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); const G = ac.createGain(); G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(G).connect(master); o.start(t); o.stop(t + dur + .05); }
export function play(n, dist = 0) {
  if (!ac || !sound.on || ac.state != 'running') return; const v = 1 / (1 + dist / 260), d = Math.min(dist / 900, 2.5); if (v < .04) return; const lp = 1 / (1 + dist / 700);
  if (n == 'gun') { burst(2600 * lp, 90, .5, .55 * v, 'lowpass', .7, d); tone(130, 38, .3, .6 * v, 'sine', d); }
  else if (n == 'boom') { burst(1500 * lp, 45, 2.1, .85 * v, 'lowpass', .7, d); tone(85, 24, 1, .8 * v, 'sine', d); }
  else if (n == 'launch') { burst(500, 1900 * lp, 2.3, .42 * v, 'bandpass', .6, d, .12); burst(300, 80, 1.4, .4 * v, 'lowpass', .7, d); }
  else if (n == 'rocket') burst(1100, 2600 * lp, .7, .25 * v, 'bandpass', .8, d, .03);
  else if (n == 'ciws') burst(1900 * lp, 700, .16, .2 * v, 'bandpass', 1.6, d);
  else if (n == 'splash') burst(900, 260, .9, .22 * v, 'bandpass', .5, d, .05);
  else if (n == 'alarm') { tone(980, 980, .09, .12, 'square'); tone(780, 780, .09, .12, 'square', .12); }
  else if (n == 'lock') { tone(1500, 1500, .06, .09, 'triangle'); tone(2000, 2000, .1, .09, 'triangle', .08); }
  else if (n == 'click') tone(720, 520, .05, .10, 'triangle'); else if (n == 'hit') tone(1250, 900, .07, .11, 'triangle'); else if (n == 'heal') { tone(520, 780, .25, .1, 'sine'); tone(780, 1040, .3, .1, 'sine', .15); }
}
