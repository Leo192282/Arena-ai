// S08 — ENDING: kereta melintas mulus di rel yang sudah selesai; kesimpulan + ajakan komentar.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#f6b168', bottom: '#ffe6bd' },
    ambient: 0.86,
    sunDir: [-0.6, 0.42, 0.4],
    lightColor: '#ffbf7d',
    shadow: 0.3,
    fog: { color: '#f8d9ad', near: 20, far: 60, max: 0.3 },
  },
  grade: { tint: '#ff9f52', amount: 0.16, vignette: 0.36, light: { at: [0.2, 0.1], color: 'rgba(255,200,140,0.3)' } },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const Z = 0;
  props.ground(W, { color: '#c6ab79', hillColor: '#a68f60' });
  W.plane({ pos: [0, 0.01, Z], size: [50, 4.6], color: '#9a8f7c', seg: 2, outline: false });
  for (let i = -16; i <= 16; i++) W.box({ pos: [i * 1.15, 0.02, Z], size: [0.3, 0.17, 2.6], color: '#6a5238' });
  for (const dz of [-0.76, 0.76]) W.box({ pos: [0, 0.19, Z + dz], size: [44, 0.1, 0.13], color: '#b9bec6', mat: 'steel' });
  // sambungan dengan celah 2 mm — rapi dan disengaja
  for (const dz of [-0.76, 0.76]) {
    W.box({ pos: [0.32, 0.2, Z + dz], size: [0.36, 0.11, 0.135], color: '#cfd4dc', mat: 'steel' });
  }
  // tiang sinyal hijau: jalur aman
  W.cylinder({ pos: [-3.8, 0, Z + 3.0], r: 0.09, h: 2.8, color: '#4a4a4e', sides: 8 });
  W.box({ pos: [-3.8, 2.8, Z + 3.0], size: [0.5, 0.3, 0.12], color: '#4fc47a', emissive: '#4fc47a' });

  // kereta barang melintas mulus
  const train = W.group({ id: 'train', pos: [-16, 0, Z - 1.0] });
  const loco = W.group({ parent: train });
  W.box({ parent: loco, pos: [0, 0.34, 0], size: [3.4, 0.5, 1.5], color: '#3d4a5c' });
  W.box({ parent: loco, pos: [1.5, 0.84, 0], size: [1.2, 0.9, 1.4], color: '#2f3a4a' });
  W.box({ parent: loco, pos: [1.55, 1.28, 0.55], size: [0.9, 0.28, 0.1], color: '#ffe9a8', emissive: '#ffe9a8' });
  W.cylinder({ parent: loco, pos: [-0.6, 0.36, 0], r: 0.26, h: 1.4, rot: [0, 0, 90], color: '#c8503a', sides: 12 });
  for (const x of [-1.1, 0.2, 1.4]) for (const z of [-0.62, 0.62]) {
    W.cylinder({ parent: loco, pos: [x, 0.26, z], r: 0.26, h: 0.14, rot: [90, 0, 0], color: '#22262e', sides: 12 });
  }
  for (let i = 0; i < 3; i++) {
    const wg = W.group({ parent: train, pos: [-4.2 - i * 3.6, 0, 0] });
    W.box({ parent: wg, pos: [0, 0.42, 0], size: [3.2, 0.7, 1.45], color: '#8a6a44' });
    W.box({ parent: wg, pos: [0, 0.78, 0], size: [3.3, 0.1, 1.5], color: '#5c4429' });
    for (const x of [-1.1, 1.1]) for (const z of [-0.6, 0.6]) {
      W.cylinder({ parent: wg, pos: [x, 0.24, z], r: 0.24, h: 0.12, rot: [90, 0, 0], color: '#22262e', sides: 10 });
    }
  }
  train.update = (t, o) => { o.pos = [-16 + S.tween(t, 0.2, 5.0, 0, 38, 'linear'), 0, Z - 1.0]; };
  W.updaters.push(train);

  // dua tokoh menyaksikan dari sisi rel
  const hero = W.character({
    id: 'hero', pos: [0.9, 0, Z - 3.4], yaw: 8, height: 1.7,
    style: { shirt: '#f2a33c', hat: 'helmet', hatColor: '#f2c230', hair: 'short', skin: '#e8b98f', beard: 'stubble' },
  });
  const boss = W.character({
    id: 'boss', pos: [-0.7, 0, Z - 3.4], yaw: 4, height: 1.78,
    style: { shirt: '#3c4a5c', hat: 'cap', hatColor: '#243040', hair: 'short', skin: '#c79670', beard: 'full' },
  });
  hero.act([{ t: 0, pose: 'idle', blend: 0 }, { t: at('komentar') - 0.4, pose: 'handsHips', blend: 0.3 }]);
  hero.face([{ t: 0, eyes: 'normal', mouth: 'smile', look: [-0.4, 0] }, { t: at('komentar') - 0.4, eyes: 'happy', mouth: 'grin' }]);
  boss.act([{ t: 0, pose: 'handsHips', blend: 0 }, { t: at('komentar') - 0.4, pose: 'idle', blend: 0.3 }]);
  boss.face([{ t: 0, eyes: 'normal', mouth: 'smile', brows: 'flat' }, { t: at('komentar') - 0.4, eyes: 'happy', mouth: 'grin' }]);

  // Kamera: lebar rel selesai → kereta melintas dekat sambungan → dua tokoh menonton
  cam.at(0, { pos: [-3.0, 2.4, 8.2], target: [0.5, 0.9, -0.8], fov: 46 });
  cam.at(2.0, { pos: [-1.8, 1.0, 2.4], target: [0.35, 0.28, 0.2], fov: 41, ease: 'inOutCubic' });
  cam.hold(2.1, 0.25);
  cam.at(5.6, { pos: [-2.6, 2.2, 7.8], target: [0.5, 0.95, -1.4], fov: 46, ease: 'inOutCubic' });
  cam.at(7.4, { pos: [0.3, 1.75, 2.3], target: [0.35, 1.15, -3.3], fov: 43, ease: 'inOutCubic' });
  cam.at(duration, { pos: [0.8, 1.7, 2.6], target: [0.35, 1.15, -3.3], fov: 42, ease: 'outCubic' });

  // Overlay: kesimpulan + ajakan komentar
  const drawText = (ctx, txt, x, y, size, color, alpha, outline) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${size}px Poppins, Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.miterLimit = 2;
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = size * 0.28; ctx.shadowOffsetY = size * 0.07;
    ctx.strokeStyle = outline; ctx.lineWidth = size * 0.19;
    ctx.strokeText(txt, x, y);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = color; ctx.fillText(txt, x, y);
    ctx.restore();
  };

  const tQ = 0.9;
  const tCta = 6.6;
  return {
    update() {},
    overlay(ctx, t, Wd, H) {
      if (t > tQ) {
        const a = Math.min(1, (t - tQ) / 0.35);
        drawText(ctx, 'Rel lurus bukan karena besinya kuat,', Wd / 2, H * 0.135, Wd * 0.042, '#ffffff', a, '#1a1410');
        drawText(ctx, 'tapi karena ruang yang diberikan.', Wd / 2, H * 0.185, Wd * 0.042, '#ffd23f', a, '#1a1410');
      }
      if (t > tCta) {
        const k = Math.min(1, (t - tCta) / 0.4);
        const pulse = 1 + 0.03 * Math.sin((t - tCta) * 6.5);
        ctx.save();
        ctx.translate(Wd / 2, H * 0.255);
        ctx.scale(pulse, pulse);
        drawText(ctx, 'KOMENTAR DI BAWAH!', 0, 0, Wd * 0.058, '#ffffff', k, '#1a1410');
        ctx.restore();
      }
    },
  };
}
