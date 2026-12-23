// ADEGAN 9 — PENUTUP (kamar Leo saat senja; tiga bingkai memori; Buku Waktu ditutup)
// Sync lokal: bukan@0.5 sihir · tujuh@4.5 angka 70 di dinding · Turing@8.3 bingkai 1 ·
// Dartmouth@9.6 bingkai 2 · layar@10.6 bingkai 3 · pake@13.2 · mentah-mentah@15.6 ·
// megang@17.7 kendali · manusia@19.4 (NEX meredup sopan, Leo tetap di tengah).
import { makeLeo } from './lib/leo.js';
import { makeNEX } from './lib/nex.js';
import { label, timeBook , shots } from './lib/set.js';

export const meta = {
  mode: '3d',
  world: { sky: { top: '#2f3a63', bottom: '#f0a86a' }, ambient: 0.66, sunDir: [-0.55, 0.5, 0.5], shadow: 0.3, outline: '#171720' },
  camera: { handheld: { amp: 0.018, rot: 0.24, freq: 0.28 }, defaults: { fov: 45 } },
  grade: { vignette: 0.22, warm: 0.12 },
};

export default function (S) {
  const { W, cam, props, at, duration, M } = S;

  // ---------- kamar senja ----------
  const r = props.room(W, { w: 7.4, d: 6.4, h: 2.9, wall: '#c9a98d', floor: '#8b6647', floorStyle: 'wood', rug: '#9a6f57' });
  props.windowOn(W, r.back, { x: 1.75, y: 1.3, size: [1.45, 1.3], sky: ['#f2a066', '#5a5f92'], frame: '#f6e6cf', animated: true });
  props.bed(W, { pos: [2.2, 0, -1.9], w: 1.15, l: 2.0, color: '#4f6fa8' });
  props.table(W, { pos: [-1.05, 0, -2.15], size: [1.7, 0.78, 0.9], color: '#8a5f38' });
  props.chair(W, { pos: [-1.05, 0, -1.4], yaw: 184, color: '#6f4a2c' });
  const sunset = W.light({ pos: [1.75, 1.7, -3.0], color: '#ffb066', radius: 4.2, intensity: 1.0 });

  // ---------- Leo + NEX (era 4: steady, paling dekat, antena nyala) ----------
  const leo = makeLeo(S, { pos: [0, 0, -0.75], yaw: 2, height: 1.68 });
  leo.act([{ t: 0, pose: 'idle' }, { t: at('boleh', 1), pose: 'shrug', blend: 0.4 },
           { t: at('jangan', 1), pose: 'pointRight', blend: 0.45 }, { t: at('megang', 1), pose: 'handsHips', blend: 0.4 }]);
  leo.face([{ t: 0, eyes: 'normal' }, { t: at('kagum', 1), eyes: 'happy' }, { t: at('manusia', 1), eyes: 'normal' }]);
  const nex = makeNEX(S, { pos: [0.58, 1.24, -0.8], size: 0.34, bright: [0.95, 1.0], blink: 3.6,
    agility: 2.3, antennaOn: true, mouth: 'smile' });

  // ---------- Buku Waktu di meja ----------
  const book = timeBook(S, { pos: [-1.05, 0.79, -2.25], open: 0.9, size: 0.34, glow: 1.0, id: 'bk' });

  // ---------- tiga bingkai memori di dinding ----------
  const art = [
    // 1) Turing: meja + lampu + bagan T
    (ctx, w, h) => {
      ctx.save(); ctx.translate(-w / 2, -h);                       // (0,0) = pojok kiri-atas bingkai
      ctx.fillStyle = '#dfe9f6'; ctx.fillRect(0, h * 0.6, w, h * 0.4);
      ctx.fillStyle = '#2b3245'; ctx.font = `800 ${h * 0.42}px Poppins, Arial`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('T', w * 0.06, h * 0.04);
      ctx.strokeStyle = '#2b3245'; ctx.lineWidth = h * 0.03;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(w * 0.36, h * (0.14 + i * 0.15)); ctx.lineTo(w * 0.92, h * (0.14 + i * 0.15)); ctx.stroke(); }
      ctx.restore();
    },
    // 2) Dartmouth: rumah + 5 figur
    (ctx, w, h) => {
      ctx.save(); ctx.translate(-w / 2, -h);
      ctx.fillStyle = '#8ccfd0'; ctx.fillRect(w * 0.1, h * 0.42, w * 0.8, h * 0.4);
      ctx.fillStyle = '#c8504a'; ctx.beginPath(); ctx.moveTo(w * 0.05, h * 0.44); ctx.lineTo(w * 0.5, h * 0.16); ctx.lineTo(w * 0.95, h * 0.44); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2b3245'; for (let i = 0; i < 5; i++) ctx.fillRect(w * (0.13 + i * 0.16), h * 0.84, w * 0.06, h * 0.14);
      ctx.restore();
    },
    // 3) Sekarang: HP + gelembung chat
    (ctx, w, h) => {
      ctx.save(); ctx.translate(-w / 2, -h);
      ctx.fillStyle = '#2b3245'; ctx.fillRect(w * 0.38, h * 0.12, w * 0.24, h * 0.76);
      ctx.fillStyle = '#bfe6ff'; ctx.fillRect(w * 0.41, h * 0.18, w * 0.18, h * 0.62);
      ctx.fillStyle = '#ff8f17'; ctx.beginPath(); ctx.arc(w * 0.2, h * 0.34, h * 0.08, 0, 7); ctx.fill();
      ctx.fillStyle = '#39e0ff'; ctx.beginPath(); ctx.arc(w * 0.79, h * 0.56, h * 0.08, 0, 7); ctx.fill();
      ctx.restore();
    },
  ];
  const tags = ['1950', '1956', '2023'];
  const frames = art.map((a, i) => props.frameOn(W, r.back, { x: -2.1 + i * 0.02, y: 1.62, size: [0.95, 1.15], frame: '#3a3229', bg: '#e8dcc2', art: a }));
  frames.forEach((f, i) => { f.pos = [-2.15 + i * 1.05, 1.62, 0.015]; f.opacity = 0; });
  const frameTags = tags.map((y, i) => label(S, { text: y, pos: [-2.15 + i * 1.05, 2.86, 0.02], size: [0.62, 0.22],
    fontSize: 0.135, bg: 'rgba(16,22,34,0.9)', color: '#ffe9b0', accent: '#f0b64a' }));
  frameTags.forEach((l) => { l.opacity = 0; });

  // ---------- angka 70 pudar di dinding ----------
  const ghost70 = W.sprite({ mode: 'fixed', pos: [0, 2.62, -3.05], size: [1.9, 0.8], anchor: 'center',
    draw: (ctx) => { ctx.save(); ctx.scale(0.001, 0.001); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.font = '800 820px Poppins, Arial'; ctx.fillText('70 TAHUN', 0, 0); ctx.restore(); } });
  ghost70.opacity = 0;

  // ---------- kamera ----------
  // ---------- TITLE CARD (setelah kata terakhir) ----------
  const card = W.sprite({ mode: 'fixed', pos: [0.3, 2.15, -0.55], size: [1.95, 0.72], anchor: 'center', layer: 9,
    draw: (ctx) => { ctx.save(); ctx.scale(0.001, 0.001);
      const fit = (txt, px, maxW) => { ctx.font = `800 ${px}px Poppins, Arial`;
        let f = px; if (ctx.measureText) { while (ctx.measureText(txt).width > maxW && f > 40) { f -= 4; ctx.font = `800 ${f}px Poppins, Arial`; } } return f; };
      ctx.fillStyle = 'rgba(8,12,22,0.88)'; ctx.strokeStyle = '#ff8f17'; ctx.lineWidth = 9;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-975, -720, 1950, 720, 42); else ctx.rect(-975, -720, 1950, 720); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff6e2';
      ctx.font = `800 ${fit('AI: MESIN YANG', 108, 1700)}px Poppins, Arial`; ctx.fillText('AI: MESIN YANG', 0, -520);
      ctx.font = `800 ${fit('BELAJAR BERPIKIR', 108, 1700)}px Poppins, Arial`; ctx.fillText('BELAJAR BERPIKIR', 0, -385);
      ctx.strokeStyle = '#ff8f17'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-210, -300); ctx.lineTo(210, -300); ctx.stroke();
      ctx.fillStyle = '#8fd8ff'; ctx.font = `700 ${fit('DARI TURING, SAMPAI HP LO', 62, 1640)}px Poppins, Arial`;
      ctx.fillText('DARI TURING, SAMPAI HP LO', 0, -195);
      ctx.restore(); } });
  card.opacity = 0;

  shots(cam, [
    { t: 0, target: [0.1, 1.4, -1.2], yaw: 4, pitch: 9, dist: 5.8, fov: 46 },
    { t: at('dari', 1), target: [-0.5, 1.5, -2.0], yaw: -8, pitch: 14, dist: 5.6, fov: 46 },
    { t: at('turing', 1) - 0.4, target: [-1.0, 1.95, -3.0], yaw: 6, pitch: 6, dist: 4.8, fov: 45 },
    { t: at('layar', 1), target: [0.2, 1.95, -3.0], yaw: -4, pitch: 6, dist: 5.2, fov: 45 },
    { t: at('boleh', 1), target: [0.2, 1.4, -0.95], yaw: 8, pitch: 9, dist: 5.0, fov: 45 },
    { t: at('megang', 1) - 0.4, target: [0.28, 1.35, -0.8], yaw: 0, pitch: 7, dist: 4.0, fov: 44 },
    { t: duration, target: [0.3, 1.35, -0.8], yaw: -6, pitch: 8, dist: 4.4, fov: 45 },
  ], duration);

  return {
    update(t) {
      nex.tick(t);
      sunset.intensity = 0.85 + Math.sin(t * 0.7) * 0.08;
      // tiga bingkai menyala berurutan
      const onset = [at('turing', 1), at('dartmouth', 1), at('layar', 1)];
      frames.forEach((f, i) => {
        const k = M.clamp((t - onset[i]) / 0.6, 0, 1) * M.clamp((at('megang', 1) + 1.4 - t) / 1.6, 0, 1);
        f.opacity = k; frameTags[i].opacity = k;
        f.pos = [-2.15 + i * 1.05, 1.62 + (1 - k) * 0.12, 0.015];
      });
      ghost70.opacity = M.clamp((t - at('tujuh', 1)) / 0.9, 0, 1) * M.clamp((at('megang', 1) - t) / 1.2, 0, 1);
      // Buku Waktu: terbuka saat perjalanan, menutup di kalimat terakhir
      const close = M.clamp((t - at('karena', 1)) / 1.1, 0, 1);
      book.setOpen(0.92 * (1 - close), t);
      // "harus tetap manusia": NEX meredup sedikit, tetap di sisi Leo
      // title card naik setelah "…tetep harus manusia."
      const tc = M.clamp((t - at('manusia', 1) - 0.7) / 0.55, 0, 1);
      card.opacity = tc * 0.98;
      card.pos = [0.3, 2.08 + 0.07 * tc, -0.55];
      sunset.intensity = 1.0 - 0.55 * tc;
      const hum = M.clamp((t - at('manusia', 1)) / 0.9, 0, 1);
      nex.glow.intensity = (0.1 + 1.15) * (1 - 0.45 * hum);
    },
  };
}
