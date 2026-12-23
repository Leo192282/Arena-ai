// S08 — Penutup: Buku Waktu ditutup, NEX di samping Leo, title card.
import { makeNex, txt, pill, cuts, showText } from './lib/common.js';
import { LEO_STYLE, leoRoom, bukuWaktu } from './lib/leo.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#0d1526', bottom: '#221d33' },
    ambient: 0.95, sunDir: [-0.35, 0.8, 0.5], lightColor: '#ffd9a8', shadow: 0.26,
  },
  camera: { handheld: { amp: 0.02, rot: 0.26, freq: 0.3 }, defaults: { fov: 58 } },
  grade: { tint: '#e8b884', amount: 0.1, vignette: 0.32 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;

  leoRoom(W, P, { night: true, chair: false });
  W.light({ pos: [0.3, 1.9, -0.9], color: '#ffcf8a', radius: 3.2, intensity: 0.85 });

  const leo = W.character({
    id: 'leo', pos: [-0.35, 0, 0.05], yaw: 6, height: 1.72,
    style: LEO_STYLE,
  });
  leo.act([
    { t: 0, pose: 'think', blend: 0 },
    { t: 1.2, pose: 'stand', blend: 0.4 },
    { t: at('kagum') - 0.3, pose: 'point', blend: 0.4 },
    { t: at('mentah-mentah') - 0.4, pose: 'pointUp', blend: 0.4 },
    { t: at('kendali') - 0.3, pose: 'handsHips', blend: 0.5 },
    { t: duration - 3.0, pose: 'handsHips', blend: 0.6 },
  ]);
  leo.face([
    { t: 0, eyes: 'normal', mouth: 'smile', look: [0.2, -0.1] },
    { t: at('kagum'), eyes: 'happy', mouth: 'grin', look: [0.3, 0] },
    { t: at('mentah-mentah') - 0.3, eyes: 'wide', mouth: 'flat', brows: 'raised', look: [0.4, 0] },
    { t: at('kendali'), eyes: 'normal', mouth: 'smile', look: [0.2, 0] },
    { t: duration - 3.2, eyes: 'happy', mouth: 'grin', look: [0.5, 0.1] },
  ]);

  const nex = makeNex(W, { id: 'nex', pos: [0.55, 1.32, -0.35], size: 0.62, st: { bright: 0.95, mood: 'smile', glow: 0.5, ant: 1, blink: 0.4 } });
  const book = bukuWaktu(W, { pos: [0.55, 1.12, -1.3], size: 0.46, st: { open: 1, glow: 0.9 } });

  /* kamera */
  cuts(cam, [
    { t: 0, target: [-0.1, 1.3, -0.5], yaw: 0, pitch: 3, dist: 4.4, fov: 56 },
    { t: at('tujuh') + 0.4, target: [0.0, 1.3, -0.5], yaw: 8, pitch: 3, dist: 4.6, fov: 56 },
    { t: at('kagum') + 0.2, cut: true, target: [0.35, 1.35, -0.8], yaw: -6, pitch: 3, dist: 4.4, fov: 56 },
    { t: at('mentah-mentah') + 0.3, cut: true, target: [0.2, 1.3, -0.7], yaw: 4, pitch: 3, dist: 4.6, fov: 56 },
    { t: at('kendali') - 0.3, cut: true, target: [0, 1.25, -0.4], yaw: -6, pitch: 4, dist: 5.4, fov: 58 },
    { t: duration + 0.4, target: [0, 1.2, -0.3], yaw: 4, pitch: 5, dist: 7.0, fov: 58 },
  ]);


  return {
    update(t) {
      // buku ditutup perlahan
      const close = S.prog(t, at('bukan') - 0.4, at('bukan') + 1.6, 'inOutSine');
      book.st.open = 1 - close;
      book.st.glow = 0.9 * (1 - close * 0.8);
      nex.st.blink = Math.sin(t * 1.2) > 0.94 ? 1 : 0;
      nex.st.bright = 0.95 + 0.05 * Math.sin(t * 2);
      nex.obj.pos = [0.55 + Math.sin(t * 0.7) * 0.03, 1.32 + Math.sin(t * 1.3) * 0.035, -0.35];
      nex.shadow.pos = [nex.obj.pos[0], 0.012, nex.obj.pos[2]];
    },
    overlay(ctx, t, Wd, Hd) {
      // tahun-tahun kecil yang lewat
      const yrs = ['1950', '1966', '1997', '2012', '2017', '2022'];
      const q = S.prog(t, 0.2, 1.2, 'outCubic');
      yrs.forEach((y, i) => {
        const ph = ((t * 0.22 + i * 0.16) % 1);
        txt(ctx, y, Wd * (0.12 + i * 0.15), Hd * (0.30 + Math.sin(t * 0.6 + i) * 0.02) , Wd * 0.026, { color: '#ffd9a8', alpha: q * (1 - ph) * 0.55 * (1 - S.prog(t, duration - 6.0, duration - 5.2)) });
      });
      // title card
      const tq = S.prog(t, duration - 5.4, duration - 4.5, 'outCubic');
      if (tq > 0.01) {
        showText(true);
        ctx.save();
        ctx.globalAlpha = tq * 0.62;
        ctx.fillStyle = '#070b14';
        ctx.fillRect(0, 0, Wd, Hd);
        ctx.restore();
        txt(ctx, 'AI:', Wd * 0.5, Hd * 0.175, Wd * 0.05, { color: '#ffd9a8', alpha: tq, tracking: 6 });
        txt(ctx, 'MESIN YANG', Wd * 0.5, Hd * 0.245, Wd * 0.078, { color: '#ffffff', alpha: tq, tracking: 3 });
        txt(ctx, 'BELAJAR BERPIKIR', Wd * 0.5, Hd * 0.312, Wd * 0.066, { color: '#ffffff', alpha: tq, tracking: 2 });
        txt(ctx, 'DARI TURING, SAMPAI HP LO', Wd * 0.5, Hd * 0.372, Wd * 0.03, { color: '#9fe6ff', alpha: tq, tracking: 3 });
        const lq = S.prog(t, duration - 3.6, duration - 2.9, 'outCubic');
        if (lq > 0.01) txt(ctx, 'EPISODE 1', Wd * 0.5, Hd * 0.428, Wd * 0.026, { color: '#ffd9a8', alpha: lq * 0.8, tracking: 5 });
      }
    },
  };
}
