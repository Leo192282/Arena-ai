// S07 (Adegan 8) — Penutup: Leo menutup Buku Waktu, jempol, kamera mundur, title card.
import { txt, showText, cutsAt } from './lib/common.js';
import { LEO_STYLE, leoRoom, bukuWaktu } from './lib/leo.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#0d1424', bottom: '#1d2840' },
    ambient: 0.95, sunDir: [-0.3, 0.85, 0.45], lightColor: '#ffd9a8', shadow: 0.24,
  },
  camera: { handheld: { amp: 0.016, rot: 0.24, freq: 0.3 }, defaults: { fov: 44 } },
  grade: { tint: '#8fb0d8', amount: 0.07, vignette: 0.32 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;
  leoRoom(W, P, { night: true, chair: true });

  const book = bukuWaktu(W, { pos: [0.45, 0.74, -1.2], size: 0.4, st: { open: 1, glow: 0.5, rot: -0.2 } });

  const leo = W.character({ id: 'leo', pos: [-0.35, 0, 0.35], yaw: 12, height: 1.72, style: LEO_STYLE });
  leo.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: at('bukan') - 0.2, pose: 'pointUp', blend: 0.35 },
    { t: at('Nipkow') - 0.2, pose: 'think', blend: 0.35 },
    { t: at('diperbaiki') - 0.3, pose: 'holdUp', blend: 0.4 },
    { t: at('orang') - 0.2, pose: 'reach', blend: 0.4 },
    { t: duration - 3.2, pose: 'stand', blend: 0.5 },
  ]);
  leo.face([
    { t: 0, eyes: 'normal', mouth: 'smile' },
    { t: at('Nipkow'), eyes: 'happy', mouth: 'open' },
    { t: at('diperbaiki'), eyes: 'happy', mouth: 'grin' },
    { t: at('saja'), eyes: 'happy', mouth: 'grin', look: [0.1, 0] },
  ]);

  // jempol ke kamera di kalimat terakhir
  const tThumb = at('saja') - 0.6;
  const tCard = duration - 5.2;
  cutsAt(cam, [
    { t: 0, pos: [0.15, 1.55, 3.5], target: [-0.1, 1.1, -0.3], fov: 44 },
    { t: at('Nipkow') - 0.2, cut: true, pos: [1.15, 1.62, 3.2], target: [0.1, 1.05, -0.7], fov: 44 },
    { t: at('diperbaiki') - 0.3, cut: true, pos: [-0.9, 1.58, 3.0], target: [-0.2, 1.1, -0.5], fov: 42 },
    { t: tThumb, cut: true, pos: [0.05, 1.5, 2.15], target: [-0.3, 1.2, 0.2], fov: 40 },
    { t: tCard, cut: true, pos: [0.3, 1.55, 4.3], target: [-0.2, 1.05, -0.4], fov: 46 },
    { t: duration + 0.3, pos: [0.45, 1.5, 5.0], target: [-0.15, 1.0, -0.45], fov: 46 },
  ]);

  let card = 0;
  return {
    update(t) {
      // buku menutup pelan saat Leo selesai bicara
      const close = S.prog(t, at('saja') + 1.2, at('saja') + 2.6, 'inOutSine');
      book.st.open = 1 - close;
      book.st.glow = 0.5 * (1 - close);
      leo.hold = [{ hand: 'R', draw: (ctx) => {
        if (t < tThumb) return;
        ctx.save(); ctx.strokeStyle = '#141414'; ctx.lineWidth = 0.026; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, 0.05, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-0.02, -0.03); ctx.lineTo(-0.02, -0.11); ctx.stroke();
        ctx.restore();
      } }];
      card = S.prog(t, tCard + 0.6, tCard + 1.4, 'outCubic');
    },
    overlay(ctx, t, Wd, Hd) {
      if (card > 0.01) {
        showText(true);
        ctx.save(); ctx.globalAlpha = card * 0.6; ctx.fillStyle = '#06101c';
        ctx.fillRect(0, 0, Wd, Hd); ctx.restore();
        txt(ctx, 'DARI CAKRAM', Wd * 0.5, Hd * 0.245, Wd * 0.082, { color: '#ffffff', alpha: card, tracking: 3 });
        txt(ctx, 'KE SMART TV', Wd * 0.5, Hd * 0.315, Wd * 0.082, { color: '#ffffff', alpha: card, tracking: 3 });
        txt(ctx, 'TV BUKAN KARYA SATU ORANG', Wd * 0.5, Hd * 0.372, Wd * 0.029, { color: '#9fe0ff', alpha: card, tracking: 3 });
      }
    },
  };
}
