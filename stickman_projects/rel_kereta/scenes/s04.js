// S04 — Siang membara: kereta barang melaju; di jalur sebelah rel melengkung seperti ular, gerbong terakhir keluar jalur.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#f7d79a', bottom: '#ffeccd' },
    ambient: 0.92,
    sunDir: [0.2, 0.95, 0.2],
    lightColor: '#ffd79a',
    shadow: 0.26,
    fog: { color: '#f0d8ae', near: 24, far: 70, max: 0.35 },
  },
  grade: { tint: '#ffb457', amount: 0.12, vignette: 0.3, light: { at: [0.5, 0.06], color: 'rgba(255,214,140,0.35)' } },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const ZL = -2.2;   // jalur kiri (yang bengkok)
  const ZR = 1.6;    // jalur kanan (tempat kereta melaju)

  props.ground(W, { color: '#d8c191', hillColor: '#c2a877' });
  for (const Z of [ZL, ZR]) {
    W.plane({ pos: [0, 0.01, Z], size: [44, 3.0], color: '#a89d88', seg: 2, outline: false });
    for (let i = -14; i <= 14; i++) W.box({ pos: [i * 1.15, 0.02, Z], size: [0.28, 0.16, 2.3], color: '#6b5138' });
    for (const dz of [-0.72, 0.72]) W.box({ pos: [0, 0.19, Z + dz], size: [38, 0.09, 0.12], color: '#b9bec6', mat: 'steel' });
  }

  // rel jalur kiri melengkung karena panas (dua segmen berputar)
  const bend = (dz, sign, delay) => {
    const seg = W.box({ pos: [2.2, 0.19, ZL + dz], size: [7.2, 0.09, 0.12], color: '#b9bec6', mat: 'steel' });
    seg.update = (t, o) => {
      const k = S.tween(t, delay, delay + 1.6, 0, 1, 'inOutSine');
      o.rot = [0, sign * 7 * k, 0];
      o.pos = [2.2, 0.19 - 0.02 * k, ZL + dz + sign * 0.16 * k];
    };
    W.updaters.push(seg);
  };
  bend(-0.72, 1, at('melengkung') - 0.6);
  bend(0.72, 1, at('melengkung') - 0.6);

  // kereta barang di jalur kanan
  const train = W.group({ id: 'train', pos: [-34, 0, ZR] });
  const loco = W.group({ parent: train });
  W.box({ parent: loco, pos: [0, 0.34, 0], size: [3.4, 0.5, 1.5], color: '#3d4a5c' });
  W.box({ parent: loco, pos: [1.5, 0.84, 0], size: [1.2, 0.9, 1.4], color: '#2f3a4a' });
  W.box({ parent: loco, pos: [1.55, 1.28, 0.55], size: [0.9, 0.28, 0.1], color: '#ffe9a8', emissive: '#ffe9a8' });
  W.cylinder({ parent: loco, pos: [-0.6, 0.36, 0], r: 0.26, h: 1.4, rot: [0, 0, 90], color: '#c8503a', sides: 12 });
  for (const x of [-1.1, 0.2, 1.4]) for (const z of [-0.62, 0.62]) {
    W.cylinder({ parent: loco, pos: [x, 0.26, z], r: 0.26, h: 0.14, rot: [90, 0, 0], color: '#22262e', sides: 12 });
  }
  // 3 gerbong
  for (let i = 0; i < 3; i++) {
    const wg = W.group({ parent: train, pos: [-4.2 - i * 3.6, 0, 0], id: i === 2 ? 'gerbong' : undefined });
    W.box({ parent: wg, pos: [0, 0.42, 0], size: [3.2, 0.7, 1.45], color: i === 2 ? '#7a5a3a' : '#8a6a44' });
    W.box({ parent: wg, pos: [0, 0.78, 0], size: [3.3, 0.1, 1.5], color: '#5c4429' });
    for (const x of [-1.1, 1.1]) for (const z of [-0.6, 0.6]) {
      W.cylinder({ parent: wg, pos: [x, 0.24, z], r: 0.24, h: 0.12, rot: [90, 0, 0], color: '#22262e', sides: 10 });
    }
    if (i === 2) {
      // gerbong terakhir keluar jalur: miring + turun
      wg.update = (t, o) => {
        const k = S.tween(t, at('keluar') - 0.2, at('keluar') + 0.9, 0, 1, 'inOutQuad');
        o.rot = [0, 0, -9 * k];
        o.pos = [-4.2 - i * 3.6, -0.18 * k, -0.9 * k];
      };
      W.updaters.push(wg);
    }
  }
  train.update = (t, o) => { o.pos = [-10 + S.tween(t, 0, duration, 0, 26, 'linear'), 0, ZR]; };
  W.updaters.push(train);

  // Kepulan debu saat keluar jalur
  W.particles({
    origin: [-16, 0.3, ZR - 0.8], spread: [2.2, 0.6, 0.8], count: 40, velocity: [0.4, 1.1, 0.2],
    gravity: -1.4, life: 1.8, size: 0.22, color: 'rgba(196,178,142,0.55)', kind: 'dot',
    start: at('keluar'), loop: false,
  });

  // Kamera (posisi eksplisit — tidak mengorbit menembus geometri)
  cam.at(0, { pos: [0.0, 3.6, 10.6], target: [0.5, 0.8, 1.0], fov: 45 });
  cam.at(at('kereta') + 0.2, { pos: [1.0, 3.0, 9.4], target: [1.5, 0.9, 1.0], fov: 44, ease: 'inOutSine' });
  cam.at(at('melengkung'), { pos: [3.0, 1.5, 3.0], target: [3.2, 0.28, -2.2], fov: 42, ease: 'inOutCubic' });
  cam.hold(at('melengkung') + 0.05, 0.2);
  cam.at(at('keluar') - 0.3, { pos: [3.6, 2.2, 6.6], target: [3.0, 0.8, 1.0], fov: 44, ease: 'inOutCubic' });
  cam.shake(at('keluar'), 1.1, 0.045);
  cam.at(duration, { pos: [4.4, 1.9, 5.6], target: [3.4, 0.6, 1.0], fov: 43 });
}
