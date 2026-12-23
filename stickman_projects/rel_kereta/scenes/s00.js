// S00 — HOOK: "Cuma dua milimeter." Tiga shot cepat + judul besar di layar.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#f0b46a', bottom: '#ffe2b0' },
    ambient: 0.8,
    sunDir: [-0.55, 0.5, 0.35],
    lightColor: '#ffca85',
    shadow: 0.3,
    fog: { color: '#f6d3a2', near: 18, far: 55, max: 0.3 },
  },
  grade: { tint: '#ff9d4d', amount: 0.14, vignette: 0.34 },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const Z = 0;
  props.ground(W, { color: '#c2a978', hillColor: '#a68f60' });
  W.plane({ pos: [0, 0.01, Z], size: [44, 4.4], color: '#9a8f7c', seg: 2, outline: false });
  for (let i = -14; i <= 14; i++) W.box({ pos: [i * 1.15, 0.02, Z], size: [0.3, 0.17, 2.6], color: '#6a5238' });
  for (const dz of [-0.76, 0.76]) W.box({ pos: [0, 0.19, Z + dz], size: [40, 0.1, 0.13], color: '#aeb4bd', mat: 'steel' });

  // celah 2 mm — dua ujung rel yang beradu
  W.box({ pos: [0.32, 0.2, Z + 0.76], size: [0.36, 0.11, 0.135], color: '#cfd4dc', mat: 'steel' });
  W.box({ pos: [0.32, 0.2, Z - 0.76], size: [0.36, 0.11, 0.135], color: '#cfd4dc', mat: 'steel' });

  const hero = W.character({
    id: 'hero', pos: [2.5, 0, Z - 1.2], yaw: 250, height: 1.7,
    style: { shirt: '#f2a33c', hat: 'helmet', hatColor: '#f2c230', hair: 'short', skin: '#e8b98f', beard: 'stubble' },
  });
  hero.act([
    { t: 0, pose: 'crouch', blend: 0 },
    { t: 3.0, pose: 'stand', blend: 0.4 },
  ]);
  hero.move([{ t: 2.2, v: [2.5, 0, Z - 1.2] }, { t: 4.0, v: [0.55, 0, Z - 1.05], ease: 'inOutSine' }]);
  hero.turn([{ t: 2.2, v: 250 }, { t: 4.0, v: 30 }]);
  hero.face([
    { t: 0, eyes: 'normal', mouth: 'flat', look: [0.2, -0.5] },
    { t: 2.4, eyes: 'normal', mouth: 'smile' },
    { t: 4.4, eyes: 'normal', mouth: 'flat', brows: 'flat' },
  ]);

  const boss = W.character({
    id: 'boss', pos: [-2.2, 0, Z + 1.5], yaw: 320, height: 1.78,
    style: { shirt: '#3c4a5c', hat: 'cap', hatColor: '#243040', hair: 'short', skin: '#d9a976', beard: 'full' },
  });
  boss.act([{ t: 0, pose: 'walk' }, { t: 4.9, pose: 'angry', blend: 0.3 }]);
  boss.move([{ t: 3.6, v: [-2.4, 0, Z + 1.6] }, { t: 5.4, v: [-0.9, 0, Z + 0.95], ease: 'outCubic' }]);
  boss.face([{ t: 0, eyes: 'angry', mouth: 'flat', brows: 'angry' }, { t: 4.9, eyes: 'angry', mouth: 'scream', brows: 'angry' }]);

  // Kamera: extreme close celah → lebar → wajah mandor
  cam.at(0, { pos: [0.4, 0.26, 1.30], target: [0.35, 0.20, -0.45], fov: 36 });
  cam.at(2.2, { pos: [1.6, 1.6, 4.8], target: [0.5, 0.75, 0.0], fov: 44, ease: 'inOutCubic' });
  cam.at(3.4, { pos: [0.2, 1.7, 4.4], target: [-0.3, 0.95, 0.3], fov: 43, ease: 'inOutSine' });
  cam.at(4.5, { pos: [-4.0, 2.0, 5.0], target: { obj: 'boss', offset: [0, 1.25, 0] }, fov: 41, ease: 'inOutCubic' });
  cam.at(duration, { pos: [-3.4, 1.9, 4.6], target: { obj: 'boss', offset: [0, 1.2, 0] }, fov: 41, ease: 'outCubic' });

  // Judul di layar
  const titleIn = 0.35, titleHold = 3.5, subIn = 1.5, out = 5.4;
  const drawText = (ctx, txt, x, y, size, color, alpha, outline) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${size}px Poppins, Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.miterLimit = 2;
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = size * 0.3; ctx.shadowOffsetY = size * 0.08;
    ctx.strokeStyle = outline; ctx.lineWidth = size * 0.2;
    ctx.strokeText(txt, x, y);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = color; ctx.fillText(txt, x, y);
    ctx.restore();
  };

  return {
    update() {},
    overlay(ctx, t, Wd, H) {
      if (t < titleIn || t > out + 0.4) return;
      // garis aksen tipis
      const k = S.prog(t, titleIn, titleIn + 0.5, 'outCubic');
      const a = t > out ? Math.max(0, 1 - S.prog(t, out, out + 0.4)) : 1;
      const size = Wd * 0.155 * (0.86 + 0.14 * S.getEase('outBack')(k));
      ctx.save();
      ctx.globalAlpha = 0.55 * a;
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(Wd * 0.5 - Wd * 0.19 * k, H * 0.105, Wd * 0.38 * k, Wd * 0.008);
      ctx.restore();
      drawText(ctx, '2 MILIMETER', Wd / 2, H * 0.165, size, '#ffffff', a, '#1a1410');
      if (t > subIn) {
        const sa = Math.min(1, (t - subIn) / 0.4) * a;
        drawText(ctx, 'celah yang menyelamatkan kereta', Wd / 2, H * 0.232, Wd * 0.046, '#ffd23f', sa, '#241a10');
      }
    },
  };
}
