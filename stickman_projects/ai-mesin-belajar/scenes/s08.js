// ADEGAN 8 — ZAMAN SEKARANG (kamar Leo siang; kartu aplikasi melayang; plot: AI bisa salah)
// Sync lokal: sekarang@0.1 · GPT@2.7 · Gemini@3.7 · Claude@5.1 · baca@7.8 · dengar@8.5 ·
// ngomong@9.5 · nulis@10.2 · agent@11.8 · komputer@12.7 · video@14.9 · Versi@15.7 · inget@18.3 ·
// salah@19.8 · percaya@20.3 (kartu jawab santai padahal ada tanda silang) · bener@22.2.
import { makeLeo } from './lib/leo.js';
import { makeNEX } from './lib/nex.js';
import { label, panel , shots } from './lib/set.js';

export const meta = {
  mode: '3d',
  world: { sky: { top: '#8dc0f5', bottom: '#dcecff' }, ambient: 0.78, sunDir: [0.3, 0.85, 0.55], shadow: 0.26, outline: '#171720' },
  camera: { handheld: { amp: 0.02, rot: 0.26, freq: 0.32 }, defaults: { fov: 45 } },
  grade: { vignette: 0.18 },
};

const APPS = [
  { tag: 'GPT', x: -0.92, y: 2.12, col: '#5cd6a8' },
  { tag: 'GEMINI', x: 0.02, y: 2.38, col: '#6fb6ff' },
  { tag: 'CLAUDE', x: 0.92, y: 2.12, col: '#e8a06a' },
];
const SKILLS = [
  { t: 'baca', txt: 'BACA GAMBAR', pos: [-1.18, 1.5, -0.6] },
  { t: 'dengar', txt: 'DENGAR SUARA', pos: [1.22, 1.5, -0.6] },
  { t: 'ngomong', txt: 'NGOMONG', pos: [-1.18, 1.14, -0.6] },
  { t: 'nulis', txt: 'NULIS KODE', pos: [1.22, 1.14, -0.6] },
];

export default function (S) {
  const { W, cam, props, at, duration, M } = S;

  // ---------- kamar, siang ----------
  const r = props.room(W, { w: 7.4, d: 6.4, h: 2.9, wall: '#dcd2c0', floor: '#a8825a', floorStyle: 'wood', rug: '#7f9fc4' });
  props.windowOn(W, r.back, { x: 1.7, y: 1.35, size: [1.4, 1.25], sky: ['#8ec9ff', '#e8f4ff'], frame: '#fffaf0' });
  props.lamp(W, { pos: [-2.7, 0, -1.8], h: 1.5, color: '#e8c07a' });
  props.bed(W, { pos: [2.2, 0, -1.9], w: 1.15, l: 2.0, color: '#4f6fa8' });
  props.table(W, { pos: [-0.9, 0, -2.1], size: [1.7, 0.78, 0.9], color: '#9a6f42' });
  props.chair(W, { pos: [-0.9, 0, -1.35], yaw: 184, color: '#7a5330' });

  // laptop di meja + kursor "AI agent" yang mengklik sendiri
  const lap = W.group({ pos: [-0.9, 0.79, -2.15] });
  W.box({ parent: lap, size: [0.62, 0.03, 0.42], color: '#3b4150', mat: 'metal' });
  const lid = W.box({ parent: lap, size: [0.62, 0.42, 0.03], color: '#3b4150', mat: 'metal', pos: [0, 0.2, -0.2], rot: [-12, 0, 0] });
  const lapScreen = W.sprite({ parent: lap, pos: [0, 0.2, -0.18], size: [0.56, 0.36], anchor: 'center', rot: [-12, 0, 0],
    draw: (ctx) => { ctx.fillStyle = '#bfe6ff'; ctx.fillRect(-0.28, -0.18, 0.56, 0.36); } });
  const cursor = W.sprite({ pos: [-0.9, 1.0, -2.0], size: [0.1, 0.1], anchor: 'center',
    draw: (ctx) => { ctx.fillStyle = '#101820'; ctx.beginPath(); ctx.moveTo(-0.03, 0.04); ctx.lineTo(0.03, 0.01); ctx.lineTo(-0.02, -0.04); ctx.closePath(); ctx.fill(); } });
  const check = [];
  for (let i = 0; i < 3; i++) {
    check.push(W.sprite({ pos: [-0.58 + i * 0.28, 1.62, -2.2], size: [0.2, 0.2], anchor: 'center',
      draw: (ctx) => { ctx.strokeStyle = '#5cd6a8'; ctx.lineWidth = 0.045; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-0.06, 0); ctx.lineTo(-0.015, -0.055); ctx.lineTo(0.07, 0.06); ctx.stroke(); } }));
    check[i].opacity = 0;
  }

  // ---------- Leo + NEX (era 4: steady, dekat) ----------
  const leo = makeLeo(S, { pos: [0, 0, -0.55], yaw: 0, height: 1.68 });
  leo.act([{ t: 0, pose: 'idle' }, { t: at('gpt', 1), pose: 'pointRight', blend: 0.45 },
           { t: at('agent', 1), pose: 'armsCrossed', blend: 0.4 }, { t: at('salah', 1), pose: 'handsHips', blend: 0.45 }]);
  leo.face([{ t: 0, eyes: 'happy' }, { t: at('bener', 1), eyes: 'flat' }, { t: at('salah', 1), eyes: 'wide' }]);
  const nex = makeNEX(S, { pos: [0.72, 1.2, -0.35], size: 0.34, bright: [0.85, 1.0], blink: 3.8,
    agility: 2.1, antennaOn: true, mouth: 'smile' });

  // ---------- kartu aplikasi ----------
  const cards = APPS.map((a) => panel(S, { pos: [a.x, a.y, -1.5], size: [0.62, 0.86], title: a.tag,
    bg: '#141b2c', frame: a.col, titleColor: '#f4f7ff', sub: '', glow: 0 }));
  cards.forEach((c) => { c.opacity = 0; });
  // tumpukan "versi baru"
  const vers = [];
  for (let i = 0; i < 5; i++) {
    vers.push(W.box({ pos: [1.5 - i * 0.02, 0.02 + i * 0.07, -0.2 + i * 0.03], size: [0.5, 0.06, 0.36],
      color: ['#4fb6e0', '#6fb6ff', '#8fc9ff', '#b0dbff', '#d6ecff'][i], rot: [0, i * 7, 0], opacity: 0 }));
  }
  // chip kemampuan
  const chips = SKILLS.map((sk) => label(S, { text: sk.txt, pos: sk.pos, size: [1.0, 0.24], fontSize: 0.125,
    bg: 'rgba(16,24,40,0.9)', color: '#dff0ff', accent: '#7fd0ff' }));
  chips.forEach((c) => { c.opacity = 0; });

  // ---------- kartu "jawaban salah tapi percaya diri" ----------
  const wrong = panel(S, { pos: [0.78, 1.72, -1.5], size: [1.5, 0.9], title: '', rows: null,
    bg: '#fff6df', frame: '#e0463f', glow: 0 });
  const wrongFace = W.sprite({ pos: [0.78, 1.72, -1.44], size: [1.34, 0.8], anchor: 'center',
    draw: (ctx) => {                                    // kartu jawaban: tiga baris "teks" + titik yakin
      ctx.save(); ctx.scale(0.001, 0.001);
      ctx.fillStyle = '#4a5364';
      const rows = [[-560, 210, 900], [-560, 30, 760], [-560, -150, 520]];
      for (const [x, y, w] of rows) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, 110, 55); else ctx.rect(x, y, w, 110); ctx.fill(); }
      ctx.fillStyle = '#e0463f'; ctx.beginPath(); ctx.arc(430, -150, 95, 0, 7); ctx.fill();
      ctx.restore();
    } });
  const cross = W.sprite({ pos: [1.32, 2.06, -1.4], size: [0.34, 0.34], anchor: 'center',
    draw: (ctx) => { ctx.strokeStyle = '#e0463f'; ctx.lineWidth = 0.09; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-0.16, 0.16); ctx.lineTo(0.16, -0.16); ctx.moveTo(0.16, 0.16); ctx.lineTo(-0.16, -0.16); ctx.stroke(); } });
  wrong.opacity = 0; wrongFace.opacity = 0; cross.opacity = 0;
  const notAll = label(S, { text: 'CEK LAGI', pos: [0.28, 2.06, -1.4], size: [0.78, 0.24], fontSize: 0.135,
    bg: 'rgba(30,16,16,0.92)', color: '#ffd9d4', accent: '#e0463f' });
  notAll.opacity = 0;

  // ---------- kamera ----------
  shots(cam, [
    { t: 0, target: [0, 1.5, -1.1], yaw: 4, pitch: 9, dist: 5.6, fov: 46 },
    { t: at('gpt', 1), target: [0, 1.95, -1.4], yaw: -6, pitch: 6, dist: 5.2, fov: 45 },
    { t: at('semuanya', 1), target: [0, 1.5, -1.0], yaw: 8, pitch: 12, dist: 6.4, fov: 46 },
    { t: at('agent', 1) - 0.3, target: [-0.9, 1.0, -2.05], yaw: 12, pitch: 22, dist: 3.6, fov: 44 },
    { t: at('versi', 1), target: [0.5, 1.4, -1.1], yaw: -10, pitch: 11, dist: 5.6, fov: 46 },
    { t: at('salah', 1) - 0.4, target: [0.45, 1.65, -1.3], yaw: 2, pitch: 6, dist: 5.0, fov: 45 },
    { t: duration, target: [0.2, 1.4, -0.9], yaw: -4, pitch: 9, dist: 5.0, fov: 45 },
  ], duration);

  return {
    update(t) {
      nex.tick(t);
      // kartu aplikasi muncul satu-satu
      APPS.forEach((a, i) => {
        const k = M.clamp((t - (at('gpt', 1) + i * 0.95)) / 0.45, 0, 1);
        const out = M.clamp((t - at('salah', 1) + 0.6) / 0.6, 0, 1);
        cards[i].opacity = k * (1 - out * 0.85);
        cards[i].pos = [a.x, a.y + Math.sin(t * 1.6 + i * 2) * 0.02, -1.5];
        cards[i].__glow = k * 0.6;
      });
      // chip kemampuan
      SKILLS.forEach((sk, i) => {
        const k = M.clamp((t - at(sk.t, 1)) / 0.4, 0, 1) * M.clamp((at('agent', 1) - t) / 0.8, 0, 1);
        chips[i].opacity = k;
      });
      // agent mengklik sendiri
      const ag = M.clamp((t - at('agent', 1)) / 2.2, 0, 1);
      cursor.opacity = ag > 0.01 && t < at('versi', 1) ? 1 : 0;
      cursor.pos = [-1.05 + ag * 0.32, 0.86 + Math.abs(Math.sin(t * 6)) * 0.02, -1.98];
      lapScreen.pos = [lid.pos[0], lid.pos[1], lid.pos[2] + 0.02];
      check.forEach((c, i) => { c.opacity = M.clamp((t - (at('komputer', 1) + i * 0.35)) / 0.3, 0, 1) * M.clamp((at('versi', 1) - t) / 0.5, 0, 1); });
      // tumpukan versi
      vers.forEach((v, i) => {
        const k = M.clamp((t - (at('versi', 1) + i * 0.3)) / 0.35, 0, 1) * M.clamp((at('salah', 1) + 0.4 - t) / 0.6, 0, 1);
        v.opacity = k; v.pos = [v.pos[0], 0.02 + i * 0.07 + k * 0.02, v.pos[2]];
      });
      // kartu jawaban salah
      const wr = M.clamp((t - at('salah', 1)) / 0.5, 0, 1);
      wrong.opacity = wr; wrongFace.opacity = wr; wrong.__glow = wr * 0.4;
      const ck = M.clamp((t - at('nggak', 1)) / 0.35, 0, 1);
      cross.opacity = ck; notAll.opacity = ck * M.clamp((duration - t) / 1.2, 0, 1);
      wrong.pos = [0.78, 1.72 + Math.sin(t * 1.4) * 0.015, -1.5];
    },
  };
}
