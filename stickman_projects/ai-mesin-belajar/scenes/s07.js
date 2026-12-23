// ADEGAN 7 — TRANSFORMER 2017 & CHATGPT 2022 (studio terang; NEX era 3: antena nyala, gesit)
// Sync lokal: 2017@0.3 · delapan@1.1 delapan peneliti · Attention@4.2 judul paper ·
// Transformer@7.5 balok arsitektur · tanggal@11.9 pil "30 NOV 2022" · ChatGPT@15.5 logo ·
// Satu@16.4 bar "1 JUTA" · Seratus@18.7 bar "100 JUTA" · dunia@23.2 pull-back.
import { makeNEX } from './lib/nex.js';
import { figure, label, panel, dataStream, shots } from './lib/set.js';

export const meta = {
  mode: '3d',
  world: { sky: { top: '#2a3d6b', bottom: '#5576ad' }, ambient: 0.64, sunDir: [-0.35, 0.85, 0.5], shadow: 0.24, outline: '#141420' },
  camera: { handheld: { amp: 0.02, rot: 0.28, freq: 0.3 }, defaults: { fov: 45 } },
  grade: { vignette: 0.2 },
};

export default function (S) {
  const { W, cam, props, at, duration, M } = S;

  // ---------- studio ----------
  props.ground(W, { color: '#26324f', hills: false });
  W.box({ pos: [0, 0, -2.4], size: [9.4, 0.3, 7.6], color: '#31405f', anchor: 'bottom', mat: 'concrete' });
  const key = W.light({ pos: [0.5, 3.0, 1.8], color: '#fff3d6', radius: 6.0, intensity: 0.55 });
  const rim = W.light({ pos: [-2.4, 2.4, -3.6], color: '#7fd0ff', radius: 5.0, intensity: 0.35 });

  // ---------- delapan peneliti mengangkat paper ----------
  for (let i = 0; i < 8; i++) {
    const x = -1.75 + i * 0.5, z = -2.6 + (i % 2) * 0.55;
    figure(S, { pos: [x, 0.15, z], name: null, yaw: (i % 2 ? 8 : -8), height: 1.54 + (i % 3) * 0.05,
      shirt: ['#3f6b8c', '#8a5a3a', '#5a6a86', '#4d6b52', '#7d5f8c', '#8c6a3f', '#46617d', '#6b4d5e'][i],
      hair: ['short', 'buzz', 'curly', 'long', 'side', 'short', 'buzz', 'curly'][i],
      hairColor: ['#241a12', '#3a2b1e', '#1c1c22', '#4a2f1e', '#2c2620', '#3d2a1c', '#20242c', '#513a26'][i],
      act: [{ t: 0, pose: 'idle' }, { t: at('delapan', 1), pose: 'pointRight', blend: 0.5 }] });
  }
  const pap = panel(S, { pos: [0.1, 2.15, -5.15], size: [3.1, 0.72], title: 'ATTENTION IS ALL YOU NEED',
    bg: '#f7f4ea', frame: '#d9cfb4', titleColor: '#22304f' });
  const papTag = label(S, { text: '2017', pos: [0.1, 1.52, -5.0], size: [0.62, 0.22], fontSize: 0.14,
    bg: 'rgba(14,22,34,0.9)', color: '#ffe9b0', accent: '#f0b64a' });
  pap.opacity = 0; papTag.opacity = 0;

  // ---------- balok arsitektur Transformer ----------
  const blocks = [];
  for (let i = 0; i < 4; i++) {
    blocks.push(W.box({ pos: [1.75, 0.75 + i * 0.5, -3.4], size: [1.45, 0.42, 0.95], rot: [0, -12, 0],
      color: i % 2 ? '#3b74b8' : '#2f5d94', mat: 'metal', opacity: 0 }));
  }
  const tfLines = panel(S, { pos: [1.75, 1.65, -2.9], size: [1.8, 2.0], bg: 'rgba(0,0,0,0)', frame: 'rgba(0,0,0,0)',
    title: '', lines: [0, 1, 2, 3, 4, 5], lineColor: '#7fe8ff' });
  const tfTag = label(S, { text: 'TRANSFORMER', pos: [1.75, 2.85, -3.3], size: [1.4, 0.24], fontSize: 0.14,
    bg: 'rgba(12,20,34,0.92)', color: '#dff6ff', accent: '#39e0ff' });
  tfLines.opacity = 0; tfTag.opacity = 0;

  // GAG "bukan robot Transformer yang di film itu": siluet robot-truk abu-abu disilang merah
  const truk = W.group({ id: 'trukG', pos: [-0.05, 0.3, -0.95] });
  const TGRAY = '#5b6779', TDK = '#232b38';
  const tp = [];
  tp.push(W.box({ parent: truk, pos: [-0.18, 0.3, 0], size: [1.0, 0.26, 0.56], color: TGRAY, anchor: 'center', mat: 'metal' }));
  tp.push(W.box({ parent: truk, pos: [0.42, 0.46, 0], size: [0.44, 0.58, 0.56], color: TGRAY, anchor: 'center', mat: 'metal' }));
  tp.push(W.box({ parent: truk, pos: [-0.5, 0.66, 0], size: [0.42, 0.5, 0.5], color: TDK, anchor: 'center', mat: 'metal' }));
  tp.push(W.box({ parent: truk, pos: [-0.5, 0.78, 0.26], size: [0.1, 0.08, 0.03], color: '#ff5a4a', anchor: 'center' }));
  tp.push(W.box({ parent: truk, pos: [-0.34, 0.78, 0.26], size: [0.1, 0.08, 0.03], color: '#ff5a4a', anchor: 'center' }));
  for (const wx of [-0.62, -0.1, 0.44]) {
    tp.push(W.cylinder({ parent: truk, pos: [wx, 0.08, 0.29], r: 0.15, rTop: 0.15, h: 0.09, sides: 12, rot: [90, 0, 0], color: '#191d24' }));
    tp.push(W.cylinder({ parent: truk, pos: [wx, 0.08, -0.29], r: 0.15, rTop: 0.15, h: 0.09, sides: 12, rot: [90, 0, 0], color: '#191d24' }));
  }
  // tanda silang merah besar di depan siluetnya
  const cross = [];
  for (const rot of [42, -42]) {
    cross.push(W.box({ parent: truk, pos: [0, 0.5, 0.62], size: [2.0, 0.19, 0.05], rot: [0, 0, rot], color: '#e0463f', anchor: 'center' }));
  }
  truk.visible = false;
  // "Transformer versi ngitung": tumpukan angka & panah yang berputar tenang
  let angka = null;

  // ---------- panggung ChatGPT (kiri depan) ----------
  W.cylinder({ pos: [-1.75, 0.15, -1.2], r: 0.85, rTop: 0.8, h: 0.3, sides: 20, color: '#3a5580', mat: 'metal' });
  const logo = W.sprite({ pos: [-1.75, 1.42, -1.2], size: [0.85, 0.85], anchor: 'center',
    draw: (ctx, t) => {
      const rot = t * 0.55;
      ctx.save(); ctx.rotate(rot);
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i === 1 ? '#8ff2cf' : '#5cd6a8'; ctx.lineWidth = 0.055; ctx.lineCap = 'round';
        ctx.beginPath();
        const a0 = (i * 2 * Math.PI) / 3 - Math.PI / 3;
        ctx.arc(0, 0, 0.36, a0, a0 + 1.55);
        ctx.stroke();
      }
      ctx.fillStyle = '#eafff6'; ctx.beginPath(); ctx.arc(0, 0, 0.09, 0, 7); ctx.fill();
      ctx.restore();
    } });
  const logoLight = W.light({ pos: [-1.75, 1.5, -0.9], color: '#7ff0c8', radius: 2.6, intensity: 0 });
  const gptTag = label(S, { text: 'CHATGPT', pos: [-1.75, 2.05, -1.2], size: [1.0, 0.24], fontSize: 0.14,
    bg: 'rgba(10,24,20,0.92)', color: '#c9ffe8', accent: '#5cd6a8' });
  const datePill = label(S, { text: '30 NOV 2022', pos: [-1.75, 2.42, -1.2], size: [1.15, 0.24], fontSize: 0.135,
    bg: 'rgba(14,22,34,0.92)', color: '#ffe9b0', accent: '#f0b64a' });
  logo.opacity = 0; gptTag.opacity = 0; datePill.opacity = 0;

  // ---------- dua bar pertumbuhan ----------
  const mkBar = (x, tag, col) => {
    const b = W.box({ pos: [x, 0.31, -5.2], size: [0.5, 0.02, 0.5], color: col, anchor: 'bottom', mat: 'metal', opacity: 0 });
    const lb = label(S, { text: tag, pos: [x, 1.0, -5.2], size: [1.15, 0.24], fontSize: 0.13,
      bg: 'rgba(14,22,34,0.9)', color: '#f4f7ff', accent: col, opacity: 0 });
    return { b, lb };
  };
  const b1 = mkBar(-0.7, '1 JUTA / 5 HARI', '#4fb6e0');
  const b2 = mkBar(0.7, '100 JUTA / 2 BULAN', '#ffd23f');

  // ---------- NEX era 3 ----------
  const nex = makeNEX(S, { pos: [0.2, 1.2, 1.25], size: 0.34, bright: [0.72, 1.0], blink: 4.0,
    agility: 1.9, antennaOn: true, mouth: 'smile' });

  // ---------- kamera (semua target di dalam frame 9:16) ----------
  shots(cam, [
    { t: 0, target: [0, 1.55, -3.2], yaw: 4, pitch: 6, dist: 7.8, fov: 46 },
    { t: at('attention', 1) - 0.4, target: [0.1, 2.0, -5.0], yaw: -2, pitch: 3, dist: 5.4, fov: 45 },
    { t: at('transformer', 1) - 0.5, target: [1.75, 1.75, -3.3], yaw: -20, pitch: 7, dist: 5.0, fov: 44 },
    { t: at('tapi', 1), target: [-0.2, 1.0, -1.1], yaw: -4, pitch: 6, dist: 4.4, fov: 45 },
    { t: at('versi', 1), target: [1.75, 1.7, -3.0], yaw: -8, pitch: 6, dist: 5.4, fov: 45 },
    { t: at('terus', 1), target: [-0.2, 1.5, -2.0], yaw: 6, pitch: 11, dist: 7.6, fov: 47 },
    { t: at('tanggal', 1), target: [-1.75, 1.95, -1.2], yaw: 18, pitch: 6, dist: 4.6, fov: 44 },
    { t: at('chatgpt', 1), target: [-1.75, 1.5, -1.2], yaw: 12, pitch: 5, dist: 4.0, fov: 43 },
    { t: at('seratus', 1) - 0.5, target: [0, 1.7, -4.2], yaw: 0, pitch: 10, dist: 6.6, fov: 45 },
    { t: duration, target: [0.2, 1.5, 0.2], yaw: -12, pitch: 12, dist: 7.0, fov: 47 },
  ], duration);

  return {
    update(t) {
      nex.tick(t);
      const k1 = M.clamp((t - at('attention', 1)) / 0.6, 0, 1);
      pap.opacity = k1; pap.__glow = k1;
      papTag.opacity = M.clamp((t - 0.15) / 0.4, 0, 1);
      const k2 = M.clamp((t - at('transformer', 1) - 0.1) / 1.1, 0, 1);
      blocks.forEach((b, i) => {
        const kb = M.clamp((k2 - i * 0.15) / 0.45, 0, 1), sc = 0.25 + 0.75 * kb;
        b.opacity = kb; b.scale = [sc, sc, sc];
      });
      tfLines.opacity = k2; tfTag.opacity = k2; tfLines.__glow = k2 * 0.7;
      // GAG truk: pop pada "film itu ya", silang, lalu lenyap sebelum "Ini Transformer versi ngitung"
      const tk = M.clamp((t - at('film', 1)) / 0.35, 0, 1) * M.clamp((at('truk', 1) + 1.5 - t) / 0.4, 0, 1);
      truk.visible = tk > 0.02;
      for (const o of tp) o.opacity = tk;
      for (const o of cross) o.opacity = M.clamp((t - at('truk', 1)) / 0.3, 0, 1) * (tk > 0.02 ? 1 : 0);
      const ts = 1.15 * (0.85 + 0.15 * tk);
      truk.scale = [ts, ts, ts];
      // "tumpukan angka dan panah" = hujan digit & panar pelan di sekitar balok
      if (!angka && t > at('angka', 1) - 0.2) angka = dataStream(S, { origin: [1.75, 2.3, -2.9],
        toward: [1.75, 0.8, -3.1], n: 18, chars: '01279\u2192\u2190\u2191\u2193', color: '#7fe8ff', size: 0.11, life: 2.6, spread: [1.6, 1.0, 0.5] });
      if (angka && t < at('apa-apa', 1) + 0.6) { angka.tick(t); tfLines.opacity = M.clamp((at('apa-apa', 1) + 0.6 - t) / 0.8, 0, 1); }
      datePill.opacity = M.clamp((t - at('tanggal', 1)) / 0.5, 0, 1);
      const k4 = M.clamp((t - at('chatgpt', 1)) / 0.7, 0, 1);
      logo.opacity = k4; gptTag.opacity = k4;
      logoLight.intensity = k4 * (1.2 + Math.sin(t * 3) * 0.25);
      const h1 = M.clamp((t - at('satu', 1)) / 1.2, 0, 1), h2 = M.clamp((t - at('seratus', 1)) / 1.5, 0, 1);
      b1.b.opacity = h1 > 0.01 ? 1 : 0; b1.b.size = [0.5, 0.02 + h1 * 1.7, 0.5];
      b1.lb.opacity = h1 * h1; b1.lb.pos = [b1.lb.pos[0], 0.95 + h1 * h1 * 1.4, -5.0];
      b2.b.opacity = h2 > 0.01 ? 1 : 0; b2.b.size = [0.5, 0.02 + h2 * 1.7, 0.5];
      b2.lb.opacity = h2 * h2; b2.lb.pos = [b2.lb.pos[0], 0.95 + h2 * h2 * 1.4, -5.0];
      const up = M.clamp((t - at('terus', 1)) / 6, 0, 1);
      key.intensity = 0.55 + up * 0.3; rim.intensity = 0.35 + up * 0.35;
    },
  };
}
