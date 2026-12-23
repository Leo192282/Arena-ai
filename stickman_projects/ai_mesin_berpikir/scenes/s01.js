// S01 — Alan Turing 1950: paper MIND, tes lima menit, mesin vs manusia, 1954.
import { makeNex, textCanvas, blit, txt, pill, projector, label3d, cuts, tag } from './lib/common.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#2c2318', bottom: '#4a3a26' },
    ambient: 0.9, sunDir: [-0.4, 0.85, 0.45], lightColor: '#ffd9a3', shadow: 0.26,
  },
  camera: { handheld: { amp: 0.018, rot: 0.26, freq: 0.28 }, defaults: { fov: 42 } },
  grade: { tint: '#c79a5c', amount: 0.16, vignette: 0.3 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;

  // ruang kerja bergaya 1950
  const r = P.room(W, { w: 5.4, d: 5.0, h: 2.9, wall: '#6b5335', floor: '#4a3620', floorStyle: 'wood', ceiling: '#3a2c1c', stripes: true });
  // jendela sore
  P.windowOn(W, r.left, { x: 0.4, y: 1.6, size: [1.5, 1.15], sky: ['#e0a86a', '#f7d9a8'], frame: '#3a2a18' });
  // rak buku
  W.box({ pos: [1.9, 0, -2.2], size: [1.4, 2.0, 0.32], color: '#4a3520', mat: 'wood' });
  for (let i = 0; i < 9; i++) W.box({ pos: [1.28 + i * 0.14, 1.1, -2.2], size: [0.09, 0.3, 0.24], color: ['#8a3a2a', '#2f5a52', '#a8802f'][i % 3] });
  // meja tinggi + mesin ketik
  P.table(W, { pos: [0, 0, -0.85], size: [2.0, 0.95, 0.75], color: '#6e4a28' });
  const tw = W.group({ id: 'tw', pos: [-0.15, 0.95, -0.9] });
  W.box({ parent: tw, pos: [0, 0, 0], size: [0.62, 0.12, 0.34], color: '#2b2b33' });
  W.box({ parent: tw, pos: [0, 0.16, -0.1], size: [0.56, 0.24, 0.06], color: '#23232b', rot: [-18, 0, 0] });
  for (let i = 0; i < 3; i++) W.box({ parent: tw, pos: [-0.2 + i * 0.2, 0.1, 0.1], size: [0.16, 0.03, 0.1], color: '#e8e3d6' });
  W.light({ pos: [-0.2, 1.7, -0.6], color: '#ffcf8a', radius: 2.4, intensity: 0.85 });
  P.chair(W, { pos: [0.1, 0, -2.0], rotY: 180, color: '#5a3d22' });
  W.box({ pos: [0, 0.012, 0.2], size: [2.2, 0.02, 1.6], color: '#6a2f28' });
  for (let i = 0; i < 4; i++) W.box({ pos: [-1.35 + i * 0.02, 0.08 + i * 0.07, -0.4], size: [0.3, 0.06, 0.22], color: ['#8a3a2a', '#2f5a52', '#a8802f', '#6a5540'][i] });
  W.box({ pos: [-0.75, 0.95, -0.75], size: [0.1, 0.1, 0.1], color: '#2b2b33' });

  // Turing
  const turing = W.character({
    id: 'turing', pos: [-0.1, 0, -0.05], yaw: 4, height: 1.7,
    style: { shirt: '#6a5540', hair: 'side', hairColor: '#2e2418', skin: '#e8c49a', body: 'shirt', belt: '#3a2c1c' },
  });
  turing.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: 0.8, pose: 'work', blend: 0.35 },
    { t: at('bikin') - 0.4, pose: 'point', blend: 0.3 },
    { t: at('lima') - 0.3, pose: 'think', blend: 0.3 },
    { t: at('1954') - 0.4, pose: 'sad', blend: 0.4 },
  ]);
  turing.face([
    { t: 0, eyes: 'normal', mouth: 'flat', look: [0.1, 0] },
    { t: at('paper') - 0.3, eyes: 'normal', mouth: 'smile', look: [0, -0.1] },
    { t: at('bikin') - 0.2, eyes: 'wide', mouth: 'open', brows: 'raised', look: [0.4, 0] },
    { t: at('1954') - 0.3, eyes: 'half', mouth: 'frown', brows: 'sad', look: [0, 0.1] },
  ]);
  turing.reach([{ hand: 'both', target: { obj: 'tw', offset: [0, 0.12, 0.1] }, from: 0.4, to: at('bikin') - 0.5 }]);

  // kertas paper MIND 1950 di meja
  const paper = W.sprite({
    id: 'paper', pos: [0.62, 0.96, -0.78], size: [0.5, 0.64], mode: 'fixed', rot: [-72, 0, 0], layer: 1, texRes: 512,
    draw: (ctx) => {
      const w = 0.5, h = 0.64;
      ctx.fillStyle = '#efe7d2'; ctx.fillRect(-w / 2, -h, w, h);
      const t1 = textCanvas('MIND', { ph: 150, color: '#4a3a24' });
      const t2 = textCanvas('1950', { ph: 210, color: '#8a3a2a' });
      blit(ctx, t1, -w * 0.36, -h * 0.86, w * 0.72, (w * 0.72) / t1.aspect);
      blit(ctx, t2, -w * 0.38, -h * 0.52, w * 0.76, (w * 0.76) / t2.aspect);
      ctx.strokeStyle = 'rgba(90,70,40,0.5)'; ctx.lineWidth = 0.008;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-w * 0.34, -h * 0.3 + i * h * 0.07); ctx.lineTo(w * 0.34, -h * 0.3 + i * h * 0.07); ctx.stroke(); }
    },
  });

  // dua kotak percakapan: MANUSIA vs MESIN (jawaban sama → tak bisa dibedakan)
  const cxv = textCanvas('HALO?', { ph: 190, color: '#3a2c1c' });
  const mkBox = (x, label, col) => {
    const b = W.sprite({
      id: 'box' + label, pos: [x, 2.05, -1.5], size: [0.8, 0.5], anchor: 'bottom', layer: 2, opacity: 0,
      draw: (ctx) => {
        const w = 0.8, h = 0.5;
        ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 0.1);
        ctx.fillStyle = '#efe7d2'; ctx.fill(); ctx.lineWidth = 0.035; ctx.strokeStyle = col; ctx.stroke();
        const tw2 = w * 0.7, th2 = tw2 / cxv.aspect;
        blit(ctx, cxv, -tw2 / 2, -h * 0.62, tw2, th2);
      },
    });
    const tg = tag(W, label, [x, 2.62, -1.5], { h: 0.15, bg: '#f7efdc', color: '#3a2c1c', border: col });
    tg.opacity = 0;
    return { b, tg };
  };
  const boxH = mkBox(-0.66, 'MANUSIA', '#3c7a5a');
  const boxM = mkBox(0.66, 'MESIN', '#8a3a2a');

  // jam lima menit
  const clock = W.sprite({
    id: 'clock', pos: [0, 2.05, -1.0], size: [0.72, 0.72], anchor: 'center', layer: 2, opacity: 0,
    draw: (ctx, t) => {
      const p = Math.max(0, Math.min(1, (t - at('lima')) / 5.2));
      ctx.beginPath(); ctx.arc(0, 0, 0.27, 0, 7); ctx.fillStyle = '#f4ead4'; ctx.fill();
      ctx.lineWidth = 0.03; ctx.strokeStyle = '#3a2c1c'; ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 0.21, Math.sin(a) * 0.21); ctx.lineTo(Math.cos(a) * 0.25, Math.sin(a) * 0.25);
        ctx.lineWidth = 0.012; ctx.stroke();
      }
      const a = -Math.PI / 2 + p * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 0.19, Math.sin(a) * 0.19);
      ctx.lineWidth = 0.02; ctx.strokeStyle = '#8a3a2a'; ctx.stroke();
    },
  });

  // NEX menonton dari samping, masih redup
  const nex = makeNex(W, { id: 'nex', pos: [-1.52, 1.45, -0.2], size: 0.62, st: { bright: 0.22, mood: 'flat', glow: 0.1, ant: 0.15, blink: 0.6 } });

  // label "TES TURING"
  const turingTest = tag(W, 'TES TURING', [0, 1.95, -2.1], { h: 0.2, bg: '#f7efdc', color: '#8a3a2a', border: '#8a3a2a', id: 'tt' });
  turingTest.opacity = 0;

  /* kamera (kalibrasi: fov 58 ≈ full body pada dist 4,2 m) */
  cuts(cam, [
    { t: 0, target: [0, 1.15, -0.6], yaw: 6, pitch: 4, dist: 3.8, fov: 58 },
    { t: at('paper') + 0.3, cut: true, target: [0.16, 1.06, -0.92], yaw: 32, pitch: 8, dist: 3.1, fov: 56 },
    { t: at('bikin') + 0.5, cut: true, target: [0, 1.3, -0.7], yaw: 2, pitch: 3, dist: 3.9, fov: 58 },
    { t: at('Turing', 2) + 0.5, cut: true, target: [0, 1.38, -0.6], yaw: 12, pitch: 4, dist: 3.2, fov: 54 },
    { t: duration + 0.4, target: [0.05, 1.3, -0.7], yaw: 18, pitch: 4, dist: 3.4, fov: 54 },
  ]);


  return {
    update(t) {
      // kotak percakapan muncul saat "ngusulin tes"
      const q = S.prog(t, at('bikin') + 0.2, at('bikin') + 1.0, 'outBack');
      for (const g of [boxH, boxM]) {
        g.b.visible = q > 0.02; g.b.opacity = Math.min(1, q * 1.6); g.tg.opacity = q;
        const sc = 0.92 + 0.08 * q;
        g.b.scale = [sc, sc, 1]; g.tg.scale = [sc, sc, 0];
      }
      // label tes turing
      turingTest.opacity = S.prog(t, at('Turing', 2, 'start') + 0.1, at('Turing', 2, 'start') + 0.7, 'outCubic');
      // jam lima menit
      clock.opacity = S.envelope(t, at('lima') - 0.2, at('lima'), 0.25, 0.9);
      // NEX berkedip pelan
      nex.st.blink = Math.sin(t * 0.7) > 0.95 ? 1 : 0;
      nex.st.bright = 0.2 + 0.12 * Math.sin(t * 1.3) + 0.1 * S.prog(t, at('Turing', 2, 'start'), at('Turing', 2, 'start') + 2);
      nex.obj.pos = [-1.52, 1.45 + Math.sin(t * 1.1) * 0.04, -0.2];
      nex.shadow.pos = [-1.52, 0.012, -0.2];
      paper.visible = t < at('1954') - 0.2;
    },
    overlay(ctx, t, Wd, Hd) {
      // nama tokoh di atas kepala
      const pr = projector(S);
      label3d(ctx, pr(t, [-0.1, 1.95, -0.05]), 'ALAN TURING', { size: Hd * 0.016, W: Wd, H: Hd });
      // tahun besar di kiri atas
      const y = Hd * 0.115;
      pill(ctx, Wd * 0.235, y, Wd * 0.28, Hd * 0.062, { fill: 'rgba(20,14,8,0.55)', stroke: 'rgba(240,215,170,0.45)' });
      txt(ctx, '1950', Wd * 0.235, y, Wd * 0.042, { color: '#f7e3ac', tracking: 3 });
      // 1954 memudar
      const a = S.envelope(t, at('1954') - 0.3, at('1954') + 0.2, 0.35, 2.6);
      if (a > 0.01) txt(ctx, '1954', Wd * 0.5, Hd * 0.42, Wd * 0.16, { color: '#f3e6cf', alpha: a * 0.85, glow: 24 });
    },
  };
}
