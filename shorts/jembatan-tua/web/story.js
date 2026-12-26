// Story: "Jembatan yang Tidak Pernah Dilewati" — original short, timed to voice.mp3 (20.77 s, 30 fps, 623 f).
// Phrase times (s): 0.18-2.13 "Kota ini cuma punya satu aturan:" | 2.53-4.88 "nggak ada yang boleh nyebrang
// jembatan tua itu." | 5.36-6.00 "Tiap pagi," | 6.32-7.93 "para pedagang berhenti di tepi," | 8.25-10.04 "doa
// bareng biar jembatannya kuat." | 10.53-12.13 "Mereka doa bertahun-tahun." | 12.54-15.04 "Nggak ada satu pun
// yang berani melangkah." | 15.36-17.59 "Jembatannya masih berdiri sampai sekarang." | 18.09-18.55 "Kokoh." |
// 18.93-20.54 "Karena nggak pernah ada yang nginjak."
export const FPS = 30, TOTAL = 670, DECK = 6;
export const SHOTS = [
  { id: 'rule', a: 0, b: 146, light: 'day' },      // the town, the gate, the board that states the one rule
  { id: 'arrive', a: 147, b: 237, light: 'golden' }, // traders walk up and stop at the edge
  { id: 'pray', a: 238, b: 301, light: 'golden' },  // hands together, eyes to the planks
  { id: 'years', a: 302, b: 451, light: 'golden' }, // years pass; one of them leans in and pulls back
  { id: 'stands', a: 452, b: 556, light: 'day' },   // the bridge, whole and unbothered
  { id: 'never', a: 557, b: 622, light: 'day' },    // insert: clean planks, a cobweb, nobody's footprint
];
const WARP = [[0, 146, 0, 176], [147, 237, 176, 281], [238, 301, 281, 357], [302, 451, 357, 503], [452, 556, 503, 606], [557, 622, 606, 669]];
const warp = (f) => { for (const [o0, o1, n0, n1] of WARP) if (f >= n0 && f <= n1) return o0 + (f - n0) * (o1 - o0) / (n1 - n0); return f; };
const _shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
export const shotAt = (f) => _shotAt(warp(f));

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));

// ---------- lights ----------
export const LIGHTS = {
  day: { az: 140, el: 46, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.15, sun: '#fff1dc', sunI: 2.5, fog: '#cadcf0', fogNear: 70, fogFar: 900,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.1, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 18 },
  golden: { az: 8, el: 9, sky: '#9a90c8', ground: '#6a4c40', hemi: 1.0, sun: '#ffb46c', sunI: 2.9, fog: '#f0b88c', fogNear: 60, fogFar: 760,
    skyTop: '#6f6eb0', skyHor: '#ffc27e', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.12, gain: '#fff2e2', waterDeep: '#3d5a86', waterShal: '#d99a6e',
    glint: '#ffe2a8', vig: 0.26, shadowExt: 18 },
};
const _lightFor = (S, f) => {
  const L = { ...LIGHTS[S.light] };
  if (S.id === 'rule') L.shadowExt = lerp(26, 16, smooth(ramp(f, 0, 146)));
  if (S.id === 'pray') { L.sunI = 2.5; L.hemi = 1.15; }        // softer, church-like
  if (S.id === 'years') L.shadowExt = 22;
  if (S.id === 'stands') { L.sunI = 2.9; L.exposure = 1.04; }   // the hero: bright, confident
  if (S.id === 'never') { L.shadowExt = 10; L.hemi = 1.25; }    // tight insert, even light
  return L;
};
export const lightFor = (S, f) => _lightFor(S, warp(f));

// ---------- cameras ----------
// keys: { f, pos, look, fov, roll }. Smootherstep glides between keys; every hold creeps.
const CAMS = {
  rule: [
    { f: 0, pos: [-32.5, 10.2, 15.0], look: [-19.5, 7.3, 1.2], fov: 46 },
    { f: 70, pos: [-28.6, 8.6, 10.2], look: [-21.2, 7.45, 2.6], fov: 40 },
    { f: 146, pos: [-26.9, 8.05, 8.7], look: [-22.1, 7.5, 3.35], fov: 37 },
  ],
  arrive: [
    { f: 147, pos: [-14.6, 7.85, 0.45], look: [-23.4, 7.05, 0.4], fov: 44 },
    { f: 200, pos: [-14.9, 7.75, 0.42], look: [-23.1, 7.03, 0.35], fov: 42 },
    { f: 237, pos: [-15.2, 7.68, 0.4], look: [-22.9, 7.02, 0.3], fov: 40 },
  ],
  pray: [
    { f: 238, pos: [-15.4, 7.55, 0.6], look: [-22.2, 7.10, 0.15], fov: 34 },
    { f: 301, pos: [-15.75, 7.5, 0.55], look: [-22.2, 7.08, 0.1], fov: 32 },
  ],
  years: [
    { f: 302, pos: [-15.0, 7.62, 0.75], look: [-22.6, 7.05, 0.25], fov: 40 },
    { f: 380, pos: [-16.4, 7.5, 0.6], look: [-22.2, 7.04, 0.2], fov: 36 },
    { f: 451, pos: [-17.2, 7.32, 0.45], look: [-21.6, 7.05, 0.18], fov: 38 },
  ],
  stands: [
    { f: 452, pos: [9.5, 2.6, 34.0], look: [-7.0, 6.6, 0.0], fov: 43 },
    { f: 505, pos: [6.6, 4.5, 33.5], look: [-7.0, 6.7, 0.0], fov: 41 },
    { f: 556, pos: [5.4, 6.6, 31.0], look: [-6.5, 6.9, 0.0], fov: 38 },
  ],
  never: [
    { f: 557, pos: [-19.15, 6.58, 1.3], look: [-23.6, 6.62, 1.45], fov: 32 },
    { f: 622, pos: [-19.55, 6.54, 1.36], look: [-23.4, 6.6, 1.45], fov: 30 },
  ],
};
const KICKS = [{ f: 542, a: 1.6 }]; // "Kokoh." — a small, solid accent
const _camAt = (f) => {
  const S = _shotAt(f), K = CAMS[S.id];
  let c;
  if (f <= K[0].f) c = { ...K[0] };
  else if (f >= K[K.length - 1].f) c = { ...K[K.length - 1] };
  else for (let i = 0; i < K.length - 1; i++) if (f >= K[i].f && f <= K[i + 1].f) {
    const t = smooth((f - K[i].f) / (K[i + 1].f - K[i].f)), a = K[i], b = K[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
  }
  for (const k of KICKS) { const d = f - k.f; if (d >= 0 && d < 7) { const s = (d % 2 ? -1 : 1) * k.a * (1 - d / 7); c.roll = (c.roll || 0) + s; c.look = [c.look[0], c.look[1] + s * 0.6, c.look[2]]; } }
  c.flash = f >= 302 && f < 309 ? (1 - (f - 302) / 7) * 0.45 : 0;  // the years pass
  return c;
};
export const camAt = (f) => _camAt(warp(f));

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const _dofAt = (f) => {
  const S = _shotAt(f), C = _camAt(f);
  switch (S.id) {
    case 'rule': return { focus: lerp(dist(C.pos, [-24.6, 7.4, 2.0]), dist(C.pos, [-22.1, 7.5, 3.35]), smooth(ramp(f, 40, 120))), cinf: lerp(0, 12, smooth(ramp(f, 50, 110))) };
    case 'arrive': return { focus: dist(C.pos, [-22.8, 7.1, 0.4]), cinf: 10 };
    case 'pray': return { focus: dist(C.pos, [-22.2, 7.1, 0.4]), cinf: 8 };
    case 'years': return { focus: dist(C.pos, [-22.0, 7.05, 0.3]), cinf: lerp(8, 11, smooth(ramp(f, 350, 420))) };
    case 'stands': return { focus: dist(C.pos, [-7.0, 6.6, 0.0]), cinf: lerp(3, 6, smooth(ramp(f, 470, 530))) };
    case 'never': return { focus: dist(C.pos, [-21.0, 6.95, 1.6]), cinf: 9 };
  }
  return { focus: 10, cinf: 0 };
};
export const dofAt = (f) => _dofAt(warp(f));

// ---------- world state ----------
const _worldAt = (f) => {
  const W = { collapse: 0, banner: 'up', bannerFall: 0, old: f > 392, braceFall: 0, helmet: null };
  return W; // nothing ever breaks here — that is the whole joke
};
export const worldAt = (f) => _worldAt(warp(f));

// ---------- actors (2D cards) ----------
const PRAY = { L: 'belly', R: 'belly' };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const breathe = (f, seed) => q(0.006 * Math.sin(f * 0.11 + seed), 3);

const _actorsAt = (f, T) => {
  const S = _shotAt(f), out = [];
  const tint = S.light === 'golden' ? '#ffe2c8' : '#ffffff';
  const blink = (s) => { const per = 38 + (s * 17) % 31, ph = (f + s * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
  const C = (who, o, pos, extra = {}) => out.push(R(T, who, { seed: 11, blink: blink(11), ...o }, pos, { tint, ...extra }));

  switch (S.id) {
    case 'rule': {
      // the guard, and two traders arriving with their loads
      out.push(R(T, 'legion', { L: 'spear', R: 'hip', expr: 'stern', seed: 3, blink: blink(3), look: 0.1 }, [-21.4, DECK, -1.5], { tint }));
      // a trader strolls up, reads the board, and stops short
      const up = smooth(ramp(f, 34, 96));
      C('civA', { expr: 'neutral', look: 0.35, facing: 1, step: f < 96 ? q((f / 30 * 1.15 / 1.6) % 1) : 0 }, [lerp(-30.5, -23.6, up), DECK, 1.25]);
      break;
    }
    case 'arrive': {
      const inA = smooth(ramp(f, 149, 214)), inB = smooth(ramp(f, 152, 224));
      const stopA = f > 210 ? 0 : q(((f - 147) / 30 * 1.85 / 1.6) % 1);
      const stopB = f > 220 ? 0 : q(((f - 147) / 30 * 1.6 / 1.6 + 0.35) % 1);
      C('civA', { expr: f > 225 ? 'nervous' : 'neutral', look: 0.35, facing: 1, step: stopA }, [lerp(-26.6, -22.6, inA), DECK, 0.85]);
      C('civB', { expr: 'neutral', look: 0.3, facing: 1, step: stopB }, [lerp(-27.6, -23.3, inB), DECK, -0.95]);
      C('civC', { expr: f > 218 ? 'nervous' : 'neutral', look: 0.45, facing: -1 }, [-21.6, DECK, 1.95]);
      out.push(R(T, 'old', { L: 'hip', R: 'hang', expr: 'stern', seed: 51, blink: blink(51), look: 0.15 }, [-24.4, DECK, 2.1], { tint }));
      break;
    }
    case 'pray': {
      const bob = breathe(f, 1);
      out.push(R(T, 'old', { ...PRAY, expr: 'smile', seed: 51, blink: blink(51), look: 0, headTilt: q(1.5 * Math.sin(f * 0.07), 1), bob }, [-22.1, DECK, 0.6], { tint }));
      C('civA', { ...PRAY, expr: 'smile', look: 0, facing: -1, headTilt: q(-1.2 * Math.sin(f * 0.08), 1), bob: breathe(f, 4) }, [-22.35, DECK, -0.75]);
      break;
    }
    case 'years': {
      // one of them leans in, then loses his nerve; the rest wait
      const lean = smooth(ramp(f, 380, 414)) - smooth(ramp(f, 418, 444));
      const tilt = q(7.5 * lean, 1);
      C('civC', { expr: f > 418 ? 'relief' : 'nervous', look: 0.5 - 0.4 * lean, tilt, bob: breathe(f, 2) }, [-21.6, DECK, 0.15]);
      C('civA', { ...PRAY, expr: 'nervous', look: 0.2, bob: breathe(f, 5), blink: blink(5) }, [-22.5, DECK, 1.25]);
      C('civB', { ...PRAY, expr: 'nervous', look: 0.1, facing: -1, bob: breathe(f, 7) }, [-22.8, DECK, -0.9]);
      out.push(R(T, 'old', { L: 'cross', R: 'cross', expr: 'stern', seed: 51, blink: blink(51), look: 0.35 }, [-23.4, DECK, 2.0], { tint }));
      break;
    }
    case 'stands': {
      // two tiny figures for scale, well out on the deck
      C('civA', { expr: 'neutral', look: 0, facing: 1, step: q((f * 0.9 / 1.6 / 30) % 1) }, [-14.0 + (f - 452) * 0.016, DECK, 0.7]);
      C('civB', { expr: 'neutral', look: 0, facing: -1, step: q((f * 0.9 / 1.6 / 30 + 0.5) % 1) }, [6.0 - (f - 452) * 0.014, DECK, -0.75]);
      break;
    }
    case 'never': break; // empty deck: that is the point
  }
  return out;
};
export const actorsAt = (f, T) => _actorsAt(warp(f), T);

// ---------- 2D effects ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
const LEAF_COLS = ['#d9822b', '#c4452c', '#e6b13a'];
const _fxAt = (f, T) => {
  const S = _shotAt(f), out = [];
  const leaves = (n, from, spread, speed) => {
    for (let i = 0; i < n; i++) {
      const t = (((f - from) * speed + i / n) % 1);
      if (f < from) continue;
      const x = -25 + t * spread + Math.sin(i * 3.1 + f * 0.02) * 0.7;
      const y = DECK + 3.4 - t * 3.6 + Math.sin(t * 9 + i) * 0.22;
      out.push(FX('leaf' + (i % 3), (p) => T.fxLeaf(p, LEAF_COLS[i % 3]), [x, y, -1.4 + i * 0.5], 0.11, { roll: q(t * 8 + i, 1) }));
    }
  };
  if (S.id === 'rule' && f > 78) leaves(5, 78, 9, 0.011);
  if (S.id === 'years') leaves(11, 302, 7, 0.014);
  if (S.id === 'arrive' && f > 190) leaves(4, 190, 8, 0.012);

  if (S.id === 'years' && f >= 420 && f < 436) { // the nervous little dust as he pulls back
    const t = q((f - 420) / 16);
    out.push(FX('puff' + t, (p) => { p.g.translate(150, 720); p.g.scale(1.0, 0.8); T.fxDust(p, t); }, [-21.0, DECK - 0.05, 0.3], 0.42));
  }
  if (S.id === 'never') {
    // a cobweb nobody has walked through, dust in the light, one leaf landing
    out.push(FX('web', (p) => {
      const g = p.g; g.save(); g.strokeStyle = 'rgba(38,26,18,0.85)'; g.lineWidth = 2.6; g.lineCap = 'round';
      const cx = 300, cy = 470, R0 = 215, SP = 16;
      const pt = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.82];
      for (let i = 0; i < SP; i++) { // spokes, slightly wandering
        const a = i / SP * Math.PI * 2 + 0.18, w = 0.06 * Math.sin(i * 2.7);
        g.beginPath(); g.moveTo(cx, cy);
        for (let r = 40; r <= R0; r += 40) { const q2 = pt(a + w * (r / R0), r); g.lineTo(q2[0], q2[1]); }
        g.stroke();
      }
      for (let r = 44; r <= R0; r += 27) { // rings with sag, so it reads as a web
        g.beginPath();
        for (let i = 0; i <= SP; i++) {
          const a = i / SP * Math.PI * 2 + 0.18, sag = r * (1 - 0.14 * Math.sin(Math.PI * (i / SP)));
          const q2 = pt(a, sag); i ? g.lineTo(q2[0], q2[1]) : g.moveTo(q2[0], q2[1]);
        }
        g.closePath(); g.stroke();
      }
      g.restore();
    }, [-21.15, DECK + 0.8, 1.6], 0.42));
    const mph = q((f - 557) / 66, 2);
    out.push(FX('motes' + mph, (p) => {
      const g = p.g; g.save();
      for (let i = 0; i < 14; i++) {
        const ph = (((f - 557) * 0.006 + i * 0.137) % 1);
        const x = 90 + ((i * 173) % 430) + Math.sin(f * 0.02 + i) * 26, y = 940 - ph * 780;
        g.globalAlpha = 0.55 * Math.sin(ph * Math.PI); g.fillStyle = '#fff6d8';
        g.beginPath(); g.arc(x, y, 3 + (i % 3), 0, 6.283); g.fill();
      }
      g.restore();
    }, [-22.4, DECK - 0.6, 1.15], 1.15));
    const t = ramp(f, 584, 614);
    if (f >= 584) out.push(FX('leafLast', (p) => T.fxLeaf(p, LEAF_COLS[2]), [-22.6 + t * 0.5, DECK + 0.42 - t * 0.34, 1.5], 0.095, { roll: q(t * 220, 1) }));
  }
  return out;
};
export const fxAt = (f, T) => _fxAt(warp(f), T);
