// Story: "Dua Kursi di Rapat Kampung: Misteri Bus Malam"
// Timing comes from work/scenes.json (vo.wav = 162.95 s @ 30 fps, 4888 frames).
// Every shot has a moving camera; every character keeps the locked rig.
import { stick } from './stick.js';

export const FPS = 30, TOTAL = 4870;
const R = (a, b) => ({ a, b });
export const SHOTS = [
  { id: 'hook',   a: 0,    b: 579,  set: 'room',   light: 'room' },
  { id: 'arrive', a: 580,  b: 1193, set: 'balai',  light: 'balai' },
  { id: 'secret', a: 1194, b: 1785, set: 'balai',  light: 'balaiDim' },
  { id: 'go',     a: 1786, b: 2442, set: 'road',   light: 'night' },
  { id: 'lost',   a: 2443, b: 3021, set: 'forest', light: 'fog' },
  { id: 'promise',a: 3022, b: 3599, set: 'balai',  light: 'balaiWarm' },
  { id: 'creak',  a: 3600, b: 4045, set: 'balai',  light: 'rain' },
  { id: 'outro',  a: 4046, b: 4869, set: 'room',   light: 'room' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));

// ---------- light ----------
export const LIGHTS = {
  room:      { az: 210, el: 22, sky: '#4a4e6b', ground: '#241d1a', hemi: 0.5, sun: '#9fb0d8', sunI: 0.5, fog: '#0d0f18', fogNear: 3, fogFar: 14, skyTop: '#0b1020', skyHor: '#131a2c', sat: 1.1, vig: 0.34, shadowExt: 5 },
  balai:     { az: 250, el: 30, sky: '#6a5b45', ground: '#2a2118', hemi: 0.72, sun: '#d9c39a', sunI: 0.75, fog: '#241c14', fogNear: 9, fogFar: 34, skyTop: '#1a1712', skyHor: '#2a2118', sat: 1.04, vig: 0.3, shadowExt: 12 },
  balaiDim:  { az: 250, el: 30, sky: '#5c4f3c', ground: '#241c14', hemi: 0.56, sun: '#c9b088', sunI: 0.55, fog: '#1d1610', fogNear: 7, fogFar: 26, skyTop: '#161310', skyHor: '#221a12', sat: 1.02, vig: 0.36, shadowExt: 10 },
  balaiWarm: { az: 250, el: 26, sky: '#7a6448', ground: '#2e2418', hemi: 0.82, sun: '#e8c98c', sunI: 0.8, fog: '#2a2016', fogNear: 10, fogFar: 36, skyTop: '#1c1712', skyHor: '#2e2418', sat: 1.06, vig: 0.28, shadowExt: 12 },
  night:     { az: 300, el: 34, sky: '#3d5480', ground: '#1b1f28', hemi: 0.72, sun: '#a9bee8', sunI: 0.75, fog: '#18202e', fogNear: 9, fogFar: 46, skyTop: '#070b16', skyHor: '#1a2436', sat: 1.06, vig: 0.34, shadowExt: 14 },
  fog:       { az: 300, el: 40, sky: '#3a4459', ground: '#181c22', hemi: 0.62, sun: '#b4c2d8', sunI: 0.6, fog: '#1b232e', fogNear: 6, fogFar: 34, skyTop: '#080b12', skyHor: '#161d28', sat: 1.0, vig: 0.38, shadowExt: 8 },
  rain:      { az: 250, el: 30, sky: '#5c4f3c', ground: '#241c14', hemi: 0.66, sun: '#c9b088', sunI: 0.65, fog: '#1d1a22', fogNear: 7, fogFar: 30, skyTop: '#0e1018', skyHor: '#1c1a22', sat: 1.0, vig: 0.4, shadowExt: 9 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

// ---------- cameras (every shot moves) ----------
const CAMS = {
  hook: [
    { f: 0,   pos: [1.9, 1.7, 3.6], look: [0.45, 1.12, -1.1], fov: 42 },
    { f: 300, pos: [1.35, 1.55, 2.5], look: [0.45, 1.14, -1.05], fov: 36 },
    { f: 579, pos: [1.0, 1.45, 1.75], look: [0.45, 1.16, -0.95], fov: 32, roll: 1.5 },
  ],
  arrive: [
    { f: 580,  pos: [1.3, 2.25, 3.3], look: [-0.35, 0.95, -1.5], fov: 46 },
    { f: 900,  pos: [1.0, 2.05, 2.6], look: [-0.45, 0.95, -1.5], fov: 42 },
    { f: 1193, pos: [0.5, 1.85, 1.95], look: [-0.55, 0.95, -1.55], fov: 37, roll: -1.2 },
  ],
  secret: [
    { f: 1194, pos: [0.5, 1.6, 3.0], look: [0.0, 0.95, -1.35], fov: 40 },
    { f: 1500, pos: [0.3, 1.45, 2.3], look: [0.0, 0.9, -1.35], fov: 36 },
    { f: 1785, pos: [0.1, 1.35, 1.9], look: [0.0, 0.85, -1.4], fov: 32, roll: 2 },
  ],
  go: [
    { f: 1786, pos: [3.4, 1.9, 0.4], look: [0.2, 1.4, 5.6], fov: 44 },
    { f: 2100, pos: [2.6, 1.7, 1.4], look: [0.3, 1.45, 6.0], fov: 40 },
    { f: 2442, pos: [1.6, 1.5, 2.6], look: [0.5, 1.5, 6.6], fov: 34, roll: 1.5 },
  ],
  lost: [
    { f: 2443, pos: [3.2, 2.2, 12.5], look: [0.0, 0.9, -3.0], fov: 44 },
    { f: 2750, pos: [1.6, 1.5, 7.4], look: [0.0, 0.6, -6.0], fov: 40 },
    { f: 3021, pos: [0.4, 1.05, 4.6], look: [0.0, 0.5, -7.0], fov: 36, roll: -2 },
  ],
  promise: [
    { f: 3022, pos: [-2.6, 0.8, 1.9], look: [0.0, 0.72, -1.45], fov: 40 },
    { f: 3300, pos: [-0.4, 0.66, 1.1], look: [0.0, 0.76, -1.45], fov: 34 },
    { f: 3599, pos: [2.5, 0.85, 1.7], look: [0.0, 0.74, -1.45], fov: 38, roll: 1.8 },
  ],
  creak: [
    { f: 3600, pos: [0.5, 1.7, 8.2], look: [0.0, 1.0, -1.3], fov: 40 },
    { f: 3820, pos: [0.35, 1.5, 6.6], look: [0.0, 0.9, -1.35], fov: 34 },
    { f: 4045, pos: [0.2, 1.35, 5.4], look: [0.0, 0.85, -1.4], fov: 31, roll: -1.5 },
  ],
  outro: [
    { f: 4046, pos: [1.25, 1.5, 2.6], look: [0.45, 1.12, -0.95], fov: 34 },
    { f: 4400, pos: [1.05, 1.42, 2.05], look: [0.45, 1.14, -0.95], fov: 30 },
    { f: 4869, pos: [1.45, 1.5, 2.9], look: [0.45, 1.12, -0.95], fov: 34, roll: 1 },
  ],
};
export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id];
  let c;
  if (f <= K[0].f) c = { ...K[0] };
  else if (f >= K[K.length - 1].f) c = { ...K[K.length - 1] };
  else for (let i = 0; i < K.length - 1; i++) if (f >= K[i].f && f <= K[i + 1].f) {
    const t = smooth((f - K[i].f) / (K[i + 1].f - K[i].f)), a = K[i], b = K[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
  }
  c.flash = 0;
  if (S.id !== 'hook' && f - S.a < 4) c.flash = 0.22 * (1 - (f - S.a) / 4);      // soft scene transition
  if (S.id === 'lost' && f - S.a < 4) c.flash = 0.5 * (1 - (f - S.a) / 4);
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  const eye = { hook: [0.42, 1.3, -0.6], arrive: [-0.4, 1.1, -0.9], secret: [0.0, 1.05, -1.1], go: [0.4, 1.4, 4.6], lost: [0.0, 0.9, 1.6], promise: [0.0, 0.8, -1.4], creak: [0.0, 1.0, -1.4], outro: [0.42, 1.25, -0.7] }[S.id];
  return { focus: dist(C.pos, eye), cinf: S.id === 'lost' ? 9 : S.id === 'go' ? 7 : 6, near: 1.2 };
};

// ---------- world state ----------
export const worldAt = (f) => {
  const S = shotAt(f);
  const W = { set: S.set, cups: false, bookOpen: 0, busRoll: 0, busLight: 1 };
  if (S.id === 'promise') W.cups = true;
  if (S.id === 'hook') W.bookOpen = smooth(ramp(f, 300, 380));
  if (S.id === 'outro') W.bookOpen = 1 - smooth(ramp(f, 4200, 4280));
  if (S.id === 'go') W.busRoll = smooth(ramp(f, 2180, 2430));
  return W;
};

// ---------- actors ----------
const A = (who, o, pos, extra = {}) => ({
  key: who + '|' + JSON.stringify(o), draw: (p) => stick(p, who, o),
  x: pos[0], y: pos[1], z: pos[2], ...extra,
});
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const bl = (f, seed) => { const per = 74 + (seed * 19) % 40, ph = (f + seed * 11) % per; return ph < 3 ? 1 : 0; };

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 'hook' || S.id === 'outro') {
    const talk = Math.sin(f * 0.14) * 3, nod = Math.sin(f * 0.09) * 2;
    const reading = S.id === 'hook' && f > 300;
    out.push(A('leo', {
      expr: S.id === 'outro' && f > 4300 ? (f > 4600 ? 'challenge' : 'warm') : 'warm',
      armL: 'hip', armR: reading ? 'reach' : 'point', look: q(reading ? -0.4 : 0.12, 2),
      headTilt: q(talk * 0.4 + nod, 1), blink: bl(f, 3), duck: -26,
    }, [0.5, 0, -0.62], { s: 1.02 }));
    return out;
  }

  if (S.id === 'arrive') {
    // Leo walks in toward the two chairs; Pak Darmo stops him
    const walkT = smooth(ramp(f, 640, 860));
    const lx = lerp(-2.5, -1.5, walkT), lz = lerp(1.5, 0.15, walkT);
    const grab = f > 860;
    out.push(A('leo', {
      expr: grab ? 'shock' : 'curious', armR: grab ? 'hang' : 'reach', armL: 'hang',
      walk: grab ? 0 : q(((f - 640) / 34) % 1, 3), look: 0.5, blink: bl(f, 3),
      headTilt: grab ? -6 : 0,
    }, [lx, 0, lz], { s: 1.0 }));
    out.push(A('darmo', {
      expr: grab ? 'tense' : 'neutral', armR: grab ? 'grab' : 'behind', armL: 'hip',
      look: grab ? 0.7 : 0.2, blink: bl(f, 7), facing: -1,
    }, [-1.95, 0, -0.15], { s: 1.0 }));
    // the hall is packed: villagers on the benches
    const cols = ['#5f6f57', '#6b4a3a', '#3f5266', '#6d5a34', '#4a4a58', '#74523f'];
    let i = 0;
    for (let r = 0; r < 2; r++) for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) {
      const z = -1.1 + r * 1.2, x = sx * 3.15 + (k - 1) * 0.95;
      out.push(A('warga', {
        col: cols[i % cols.length], col2: '#3a4232', expr: (i + r) % 3 ? 'neutral' : 'curious',
        armL: 'hip', armR: 'belly', look: sx > 0 ? -0.5 : 0.5, blink: bl(f, 11 + i), facing: sx > 0 ? -1 : 1,
      }, [x, 0.3, z], { s: 0.98, tint: i % 4 === 0 ? '#e8dcc8' : '#ffffff' }));
      i++;
    }
    return out;
  }

  if (S.id === 'secret') {
    const lean = smooth(ramp(f, 1300, 1420));
    out.push(A('darmo', { expr: 'tense', armR: lean > 0.4 ? 'reach' : 'hip', armL: 'behind', look: 0.3, blink: bl(f, 7), lean: q(lean * 6, 1) },
      [-1.85, 0, -0.95], { s: 1.0, facing: 1 }));
    out.push(A('leo', { expr: f > 1500 ? 'curious' : 'shock', armR: f > 1560 ? 'temple' : 'hang', armL: 'hang', look: -0.4, blink: bl(f, 3), headTilt: q(Math.sin(f * 0.06) * 3, 1) },
      [1.7, 0, -0.85], { s: 1.0, facing: -1 }));
    return out;
  }

  if (S.id === 'go') {
    const bag = smooth(ramp(f, 1900, 2150)), turn = smooth(ramp(f, 2150, 2260));
    const walk = f > 1900 && f < 2160 ? q(((f - 1900) / 40) % 1, 3) : 0;
    out.push(A('bagus', { expr: turn > 0.5 ? 'sad' : 'neutral', armR: turn > 0.5 ? 'wave' : 'hang', armL: 'hang', walk, blink: bl(f, 5), facing: 1 },
      [lerp(-0.9, 0.45, bag), 0, lerp(2.4, 5.6, bag)], { s: 1.0 }));
    out.push(A('aris', { expr: turn > 0.5 ? 'sad' : 'warm', armR: 'hold', armL: 'hang', walk, blink: bl(f, 9), facing: 1 },
      [lerp(0.2, 1.35, bag), 0, lerp(2.8, 5.8, bag)], { s: 1.0 }));
    // villagers waving them off under the gate
    out.push(A('warga', { col: '#6b4a3a', col2: '#3a2a20', expr: 'sad', armR: 'wave', armL: 'hang', blink: bl(f, 14) }, [-4.4, 0, 1.2], { s: 0.98, facing: 1 }));
    out.push(A('warga', { col: '#3f5266', col2: '#2a3646', expr: 'sad', armR: 'hang', armL: 'wave', blink: bl(f, 15) }, [4.6, 0, 1.6], { s: 0.98, facing: -1 }));
    return out;
  }

  if (S.id === 'lost') {
    // the search party with torches, staring at the road that simply stops
    out.push(A('darmo', { expr: 'sad', armR: 'hang', armL: 'hang', look: 0.2, blink: bl(f, 7), headTilt: -8 }, [-1.9, 0, 2.6], { s: 0.98, facing: 1 }));
    out.push(A('warga', { col: '#5f6f57', col2: '#3a4232', expr: 'sad', armR: 'hang', armL: 'hang', headTilt: 6, blink: 0 }, [0.1, 0, 3.1], { s: 0.98 }));
    out.push(A('warga', { col: '#6d5a34', col2: '#443620', expr: 'sad', armR: 'hang', armL: 'hang', headTilt: -4, blink: 0 }, [2.1, 0, 2.8], { s: 0.98, facing: -1 }));
    return out;
  }

  if (S.id === 'promise') {
    out.push(A('darmo', { expr: 'warm', armR: 'cup', armL: 'behind', look: 0.1, blink: bl(f, 7) }, [-0.15, 0, -2.35], { s: 1.0, order: 1 }));
    out.push(A('leo', { expr: f > 3400 ? 'wonder' : 'warm', armL: 'hip', armR: 'hang', look: 0.3, blink: bl(f, 3) }, [2.35, 0, -1.9], { s: 0.98, facing: -1, order: 1 }));
    return out;
  }

  if (S.id === 'creak') {
    const ghost = smooth(ramp(f, 3800, 3920)) * (1 - smooth(ramp(f, 3980, 4035)));
    if (ghost > 0.02) {
      out.push(A('bagus', { expr: 'warm', armR: 'hip', armL: 'hang', blink: 0, alpha: q(ghost * 0.8, 2) },
        [-0.95, 0.28, -1.5], { s: 0.95, alpha: q(ghost * 0.8, 2), tint: '#bcd4ff', shadow: false }));
      out.push(A('aris', { expr: 'warm', armR: 'hip', armL: 'hold', blink: 0, alpha: q(ghost * 0.8, 2) },
        [0.95, 0.28, -1.5], { s: 0.95, alpha: q(ghost * 0.8, 2), tint: '#bcd4ff', shadow: false }));
    }
    out.push(A('leo', { expr: 'wonder', armR: 'hang', armL: 'hang', look: 0.1, blink: bl(f, 3) }, [1.9, 0, 1.4], { s: 0.95, facing: -1 }));
    return out;
  }
  return out;
};

// ---------- fx (rain, dust, steam) ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  const streak = (p) => { p.stroke([[300, 60], [270, 420]], 9, '#cfe0ff'); };
  if (S.id === 'creak' || S.id === 'go' || S.id === 'lost') {
    const n = S.id === 'lost' ? 10 : 16;
    for (let i = 0; i < n; i++) {
      const t = ((f * 0.055 + i * 0.137) % 1);
      const x = -3.6 + ((i * 1.37) % 7.2), z = -3 + ((i * 2.71) % 9);
      out.push(FX('rain' + (i % 4), streak, [x, 3.4 - t * 3.3, z], 0.09, { alpha: 0.55, roll: q(8 + i, 1) }));
    }
  }
  if (S.id === 'promise') {
    for (let i = 0; i < 2; i++) {
      const t = ((f * 0.03 + i * 0.5) % 1);
      out.push(FX('steam' + (i ? 'b' : 'a'), (p) => { p.stroke([[300, 300], [286, 210], [306, 120]], 10, '#efe6d6'); },
        [i ? 0.95 : -0.95, 0.78 + t * 0.35, -1.15], 0.22, { alpha: q(0.35 * (1 - t), 2) }));
    }
  }
  if (S.id === 'balai' || S.id === 'secret') {
    for (let i = 0; i < 7; i++) {
      const t = ((f * 0.004 + i * 0.14) % 1);
      out.push(FX('dust' + (i % 3), (p) => p.dot(300, 300, 7, '#ffe8bf'),
        [-3 + ((i * 2.3) % 6), 1.2 + t * 1.6, -2 + ((i * 1.7) % 5)], 0.05, { alpha: 0.5 }));
    }
  }
  return out;
};

// ---------- captions + title cards ----------
const CAP = [
  { f: 12, t: 100, s: 'HI, GUE LEO!', y: 1500 },
  { f: 300, t: 420, s: 'DUA KURSI KOSONG', y: 1500 },
  { f: 640, t: 800, s: 'BALAI DESA', y: 1490 },
  { f: 900, t: 1010, s: 'PAK DARMO', y: 1400, size: 62 },
  { f: 1030, t: 1170, s: 'JANGAN DUDUK!', y: 1500, fill: '#ffd9a0' },
  { f: 1240, t: 1420, s: 'BUKAN BUAT KITA', y: 1500 },
  { f: 1480, t: 1600, s: 'RAHASIA KELAM', y: 1500 },
  { f: 1830, t: 1990, s: 'BAGUS & ARIS', y: 1470, size: 66 },
  { f: 2010, t: 2110, s: 'MERANTAU 1990', y: 1560, size: 58 },
  { f: 2150, t: 2270, s: 'BUS MALAM', y: 1470, size: 62 },
  { f: 2470, t: 2620, s: 'HILANG TOTAL', y: 1450 },
  { f: 2700, t: 2820, s: 'TANPA BEKAS', y: 1470, size: 62 },
  { f: 2880, t: 3010, s: 'KEMANA MEREKA?', y: 1560, size: 58 },
  { f: 3060, t: 3200, s: 'BELUM PULANG', y: 1440 },
  { f: 3260, t: 3400, s: 'DUA CANGKIR KOPI', y: 1530, size: 58 },
  { f: 3440, t: 3580, s: 'SELALU DIINGAT', y: 1440, size: 62 },
  { f: 3660, t: 3790, s: 'KAYU BERDERIT', y: 1450, size: 62 },
  { f: 3900, t: 4040, s: 'MEREKA PULANG', y: 1530, size: 60, fill: '#cfe0ff' },
  { f: 4180, t: 4340, s: 'BERANI DUDUK?', y: 1440 },
  { f: 4400, t: 4560, s: 'KEMANA BUSNYA?', y: 1440, size: 62 },
  { f: 4620, t: 4800, s: 'TULIS KOMENTAR!', y: 1440, fill: '#ffd9a0' },
];
export const captionAt = (f) => {
  const out = [];
  for (const c of CAP) if (f >= c.f && f <= c.t) {
    const k = Math.min(1, (f - c.f) / 6, (c.t - f) / 6);
    out.push({ t: c.s, y: c.y, size: c.size || 74, alpha: k, box: 'rgba(12,10,14,0.72)', fill: c.fill || '#fff8ea' });
  }
  // end cards: the [BERANI] vs [OGAH] choice + closing title
  if (f >= 4560 && f <= 4800) {
    const k = Math.min(1, (f - 4560) / 8, (4800 - f) / 8);
    out.push({ t: 'BERANI', x: 300, y: 1180, size: 66, align: 'center', alpha: k, box: 'rgba(60,120,80,0.85)' });
    out.push({ t: 'OGAH', x: 780, y: 1180, size: 66, align: 'center', alpha: k, box: 'rgba(120,50,50,0.85)' });
  }
  if (f >= 4700) {
    const k = Math.min(1, (f - 4700) / 10);
    out.push({ t: 'KALAU LO... BERANI DUDUK NGGAK?', y: 980, size: 62, alpha: k, box: 'rgba(12,10,14,0.8)' });
  }
  return out;
};
