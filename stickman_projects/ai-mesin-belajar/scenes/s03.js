// ADEGAN 3 — DARTMOUTH 1956: AI PUNYA NAMA  (kerumunan + 4 tokoh + Logic Theorist) — PREVIEW
// Sync kunci: "31 Agustus 1955" · 4 nama muncul satu-satu · "artificial intelligence" papan menyala ·
// "1956" · "dua puluh ilmuwan" · "AI resmi punya nama" · "Logic Theorist".
import { figure, label, crowd, panel, dataStream, shots } from './lib/set.js';
import { makeNEX } from './lib/nex.js';

export const meta = {
  mode: '3d',
  world: { sky: { top: '#7fc0ff', bottom: '#e8f4ff' }, ambient: 0.72, sunDir: [-0.55, 0.85, 0.4], shadow: 0.26, outline: '#1b1b22' },
  camera: { handheld: { amp: 0.026, rot: 0.32, freq: 0.3 }, defaults: { fov: 46 } },
  grade: { vignette: 0.2 },
};

export default function (S) {
  const { W, cam, props, at, span, duration, M } = S;

  // ---------- lingkungan: halaman kampus Dartmouth, musim panas ----------
  props.ground(W, { color: '#63b247', hills: false });
  const walk = W.plane({ size: [3.2, 9], pos: [0, 0.014, 0.4], color: '#cbb894', layer: 0 });
  const house = props.house(W, { pos: [0, 0, -7.6], w: 7.8, d: 4.4, h: 3.4, color: '#efe6d4', roof: '#8d4a3c', door: '#3f5f8f' });
  props.tree(W, { pos: [-5.2, 0, -5.2] }); props.tree(W, { pos: [5.4, 0, -5.6] });
  props.bush(W, { pos: [-3.2, 0, -4.6] }); props.bush(W, { pos: [3.4, 0, -4.8] });
  props.sign(W, { pos: [-1.15, 0, -1.35], text: 'DARTMOUTH', size: [1.15, 0.4], bg: '#f7f2e2', color: '#1f4f9e', rotY: 10 });

  // papan tulis besar: "ARTIFICIAL INTELLIGENCE" (menyala saat frasa diucapkan)
  const board = panel(S, { pos: [1.75, 1.78, -3.9], size: [2.9, 1.15], rot: [0, -14, 0], bg: '#17342a', frame: '#7a5230',
    title: 'ARTIFICIAL', sub: 'INTELLIGENCE', titleColor: '#eaf7ef', subColor: '#8fe3ff', glow: 0 });
  const boardLight = W.light({ pos: [1.75, 1.7, -3.6], color: '#8fe3ff', radius: 3.2, intensity: 0 });

  // kotak LOGIC THEORIST (muncul dengan baris teorema)
  props.table(W, { pos: [3.05, 0, -1.35], size: [1.6, 0.92, 0.95], color: '#6f4a2c' });
  const lt = panel(S, { pos: [3.05, 1.5, -1.35], size: [1.45, 1.0], rot: [0, -24, 0], bg: '#101c2e', frame: '#3a4f6d',
    title: 'LOGIC THEORIST', titleColor: '#ffd23f', sub: 'Q.E.D.', subColor: '#9fb6d4', glow: 0, lines: ['1', '2', '3', '4'] });
  const ltGlow = W.light({ pos: [3.05, 1.7, -1.1], color: '#ffd88a', radius: 2.4, intensity: 0 });

  // ---------- 4 ilmuwan memegang satu dokumen proposal ----------
  const names = [
    { n: 'JOHN McCARTHY', x: -0.9, hair: 'side', hairColor: '#2c2620', shirt: '#5a6a86' },
    { n: 'MARVIN MINSKY', x: -0.35, hair: 'short', hairColor: '#3a2b1e', shirt: '#6d5a86' },
    { n: 'NATHANIEL ROCHESTER', x: 0.35, hair: 'side', hairColor: '#463a2c', shirt: '#4f6f5e' },
    { n: 'CLAUDE SHANNON', x: 0.9, hair: 'curly', hairColor: '#241f1a', shirt: '#7d6146' },
  ];
  const figs = names.map((d) => figure(S, { pos: [d.x, 0, 0.9 + Math.abs(d.x) * 0.16], name: null, yaw: 0,
    shirt: d.shirt, hair: d.hair, hairColor: d.hairColor, height: 1.62,
    act: [{ t: 0, pose: 'idle' }],
    faceKeys: [{ t: 0, eyes: 'normal', mouth: 'flat', brows: 'flat' }] }));
  // label nama: pop satu-satu mengikuti pengucapan 4 nama
  const nameAt = [at('mccarthy', 1), at('minsky', 1), at('rochester', 1), at('shannon', 1)];
  const tags = names.map((d, i) => label(S, { text: d.n, pos: [d.x, 1.86 + (i % 2) * 0.5, 0.9 + Math.abs(d.x) * 0.16],
    size: [Math.max(0.8, d.n.length * 0.062), 0.2], accent: '#ffd23f' }));
  tags.forEach((t) => { t.visible = false; });
  // dokumen proposal bersama
  const doc = label(S, { text: 'PROPOSAL 1955', pos: [0, 2.45, 1.15], size: [0.78, 0.2], bg: 'rgba(246,238,214,0.96)',
    color: '#3a2b1e', accent: '#c85f16' });

  // siluet ~20 ilmuwan lain (muncul saat "dua puluh ilmuwan")
  let sil = null;
  const tCrowd = at('dua', 1);

  // Newell & Simon di samping Logic Theorist
  const nf = figure(S, { pos: [-3.15, 0, -2.35], name: 'ALLEN NEWELL', labelSize: [0.78, 0.2], yaw: 20, shirt: '#8a5a3a', hair: 'short', height: 1.58,
    act: [{ t: 0, pose: 'idle' }, { t: at('logic', 1), pose: 'point', blend: 0.3 }] });
  const sf = figure(S, { pos: [-3.75, 0, -3.0], name: 'HERBERT SIMON', labelSize: [0.78, 0.2], labelY: 1.95, yaw: 28, shirt: '#3f6b6b', hair: 'bun', hairColor: '#3a2f22', height: 1.56 });

  // GAG "bukan nama robot": siluet robot generik muncul lalu mengecil & hilang
  const robo = W.sprite({ mode: 'fixed', pos: [1.72, 0.78, -1.15], size: [1.15, 1.35], anchor: 'center', layer: 6,
    draw: (ctx) => { ctx.save(); ctx.scale(0.001, -0.001);
      ctx.fillStyle = '#4b5872'; ctx.strokeStyle = '#141a24'; ctx.lineWidth = 24;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-190, 40, 380, 360, 46); else ctx.rect(-190, 40, 380, 360); ctx.fill(); ctx.stroke();
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-145, 430, 290, 310, 62); else ctx.rect(-145, 430, 290, 310); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#39e0ff'; ctx.beginPath(); ctx.arc(-64, 590, 42, 0, 7); ctx.arc(64, 590, 42, 0, 7); ctx.fill();
      ctx.strokeStyle = '#39e0ff'; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(0, 740); ctx.lineTo(0, 850); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 900, 36, 0, 7); ctx.fillStyle = '#ffd23f'; ctx.fill();
      ctx.strokeStyle = '#141a24'; ctx.lineWidth = 28;
      ctx.beginPath(); ctx.moveTo(-190, 320); ctx.lineTo(-300, 150); ctx.moveTo(190, 320); ctx.lineTo(300, 150);
      ctx.moveTo(-90, 40); ctx.lineTo(-90, 0); ctx.moveTo(90, 40); ctx.lineTo(90, 0); ctx.stroke();
      ctx.restore(); } });
  robo.opacity = 0;
  // percikan bintang "kayak sulap"
  let spark = null;

  // NEX — era 1: masih redup, duduk diam di pojok seperti bayi menonton kelahiran dirinya
  const nex = makeNEX(S, { pos: [1.35, 0.72, 2.05], size: 0.34, bright: [0.26, 0.34], blink: 5.6, agility: 0.55,
    floorY: 0.012, id: 'nex' });

  // ---------- kamera ----------
  const tBoard = span('artificial intelligence');
  const tLT = at('logic', 1);
  shots(cam, [
    { t: 0, target: [0, 1.5, -4.2], yaw: 4, pitch: 9, dist: 12.6, fov: 45 },
    { t: 2.0, target: [0, 1.35, 1.0], yaw: 16, pitch: 8, dist: 8.2, fov: 46 },
    { t: tBoard[0] - 0.5, target: [0, 1.35, 1.05], yaw: -4, pitch: 7, dist: 7.4, fov: 46 },
    { t: tBoard[1], target: [1.62, 1.72, -3.85], yaw: -44, pitch: 8, dist: 4.6, fov: 44 },
    { t: at('jadi', 1), target: [0.7, 1.5, -2.2], yaw: 2, pitch: 8, dist: 7.6, fov: 46 },
    { t: at('musim', 2), target: [0.1, 1.5, -3.0], yaw: 8, pitch: 10, dist: 9.0, fov: 46 },
    { t: at('resmi', 1), target: [0.1, 1.4, 0.7], yaw: 10, pitch: 9, dist: 8.0, fov: 46 },
    { t: tLT, target: [3.05, 1.45, -1.35], yaw: 28, pitch: 8, dist: 5.2, fov: 45 },
    { t: tLT + 1.4, target: [2.9, 1.45, -1.2], yaw: 24, pitch: 7, dist: 4.0, fov: 44, ease: 'outCubic' },
    { t: duration, target: nex.body, yaw: -20, pitch: 8, dist: 3.4, fov: 44 },
  ], duration);

  // papan perlu id untuk target kamera

  return {
    update(t) {
      nex.tick(t);
      // label nama pop satu-satu (ditutup lagi menjelang close-up Logic Theorist supaya tidak jadi raksasa)
      const nearLT = t > tLT - 1.6;
      tags.forEach((tg, i) => {
        const k = S.pop(t, nameAt[i] - 0.12, 0.42) * (nearLT ? 0 : 1);
        tg.visible = k > 0.01;
        tg.size = [Math.max(0.8, names[i].n.length * 0.062) * (0.6 + 0.4 * k), 0.2 * (0.6 + 0.4 * k)];
      });
      // dokumen proposal muncul saat "proposal", hilang lagi sebelum close-up Logic Theorist
      doc.visible = t > at('proposal', 1) - 0.2 && !nearLT;
      if (nf.nameLabel) nf.nameLabel.opacity = nearLT ? 0 : M.clamp((t - tLT + 2.6) / 0.5, 0, 1);
      if (sf.nameLabel) sf.nameLabel.opacity = nearLT ? 0 : M.clamp((t - tLT + 2.4) / 0.5, 0, 1);
      // papan menyala saat frasa "artificial intelligence"
      const on = S.envelope(t, tBoard[0] - 0.1, tBoard[1] + 0.6, 0.35, 0.5);
      board.__glow = on; boardLight.intensity = 1.5 * on;
      // "AI resmi punya nama" = kilatan kedua
      const flash = S.pop(t, at('resmi', 1), 0.5);
      boardLight.intensity = 1.5 * on + 1.1 * Math.max(0, 1 - Math.abs(flash - 1) * 2);
      // kerumunan siluet
      if (!sil && t > tCrowd - 0.3) sil = crowd(S, { center: [0, -5.6], n: 12, spread: [5.2, 1.1], h: [1.36, 1.52],
        color: '#33415a', alpha: 0.2, layer: 3, seed: 21 });
      else if (sil) {                                   // hanya tampil di shot kerumunan
        const show = t > 15.6 && t < 24.6;
        for (const sp of sil) { sp.opacity = show ? 0.2 : 0;
          sp.pos = [sp.pos[0], sp.pos[1] + Math.sin(t * 1.1 + sp.pos[0]) * 0.004, sp.pos[2]]; } }
      // GAG robot: muncul tepat pada kata "robot", hilang sebelum kalimat selesai
      const tr = M.clamp((t - at('robot', 1)) / 0.45, 0, 1) * M.clamp((at('ya', 1) + 0.5 - t) / 0.45, 0, 1);
      robo.opacity = tr;
      robo.opacity = tr * 0.97;
      // "kayak sulap" = percikan bintang di sekitar Logic Theorist
      if (!spark && t > at('kayak', 1) - 0.15) spark = dataStream(S, { origin: [3.05, 1.9, -1.3],
        toward: [3.05, 3.0, -1.5], n: 16, chars: '*+\u2726\u2727', color: '#ffe08a', size: 0.13, life: 1.6, spread: [1.5, 0.9, 0.7] });
      if (spark && t < at('sulap', 1) + 2.2) spark.tick(t);
      // Logic Theorist menyala
      const k = S.pop(t, tLT - 0.25, 0.55);
      lt.__glow = k; ltGlow.intensity = 1.0 * k;
      lt.visible = k > 0.01;
      if (k > 0.01) lt.size = [1.5 * (0.7 + 0.3 * k), 1.05 * (0.7 + 0.3 * k)];
      // NEX menoleh ke papan / dokumen sesuai momen
      nex.face([{ t: 0, look: [0, 0] }, { t: tBoard[0], look: [0.7, 0.15] }, { t: tLT, look: [-0.8, -0.1] }]);
    },
  };
}
