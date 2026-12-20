// S05 — Siang membara: kereta melaju, rel jalur sebelah melengkung, gerbong terakhir keluar jalur.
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
  grade: { tint: '#ffb457', amount: 0.13, vignette: 0.32, light: { at: [0.5, 0.06], color: 'rgba(255,214,140,0.35)' } },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const ZL = -2.2;   // jalur kiri (yang bengkok)
  const ZR = 1.6;    // jalur kanan (tempat kereta melaju)

  props.ground(W, { color: '#d8c191', hillColor: '#c2a877' });
  for (const Z of [ZL, ZR]) {
    W.plane({ pos: [0, 0.01, Z], size: [44, 3.0], color: '#a89d88', seg: 2, outline: false });
    for (let i = -14; i <= 14; i++) W.box({ pos: [i * 1.15, 0.02, Z], size: [0.28, 0.16, 2.3], color: '#6b5138' });
  }
  // jalur kanan: rel utuh (kereta melaju di sini)
  for (const dz of [-0.72, 0.72]) W.box({ pos: [0, 0.19, ZR + dz], size: [38, 0.09, 0.12], color: '#b9bec6', mat: 'steel' });
  // jalur kiri: rel bersegmen — dua potong tengah yang melengkung karena panas
  const railSeg = (x, len, dz) => W.box({ pos: [x, 0.19, ZL + dz], size: [len, 0.09, 0.12], color: '#b9bec6', mat: 'steel' });
  for (const dz of [-0.72, 0.72]) {
    railSeg(-12.0, 15.0, dz);
    railSeg(12.0, 15.0, dz);
  }

  // dua potong rel tengah melengkung (makin parah saat panas)
  const bend = (x, dz, dir, delay) => {
    const seg = W.box({ pos: [x, 0.19, ZL + dz], size: [9.4, 0.09, 0.12], color: '#b9bec6', mat: 'steel' });
    seg.update = (t, o) => {
      const k = S.tween(t, delay, delay + 2.4, 0, 1, 'inOutSine');
      o.rot = [0, dir * 13 * k, 0];
      o.pos = [x, 0.19 - 0.03 * k, ZL + dz + dir * 0.55 * k];
    };
    W.updaters.push(seg);
  };
  const tBend = at('melengkung') - 0.7;
  bend(-4.4, -0.72, 1, tBend);
  bend(-4.4, 0.72, 1, tBend);
  bend(4.4, -0.72, -1, tBend + 0.3);
  bend(4.4, 0.72, -1, tBend + 0.3);

  // kereta barang
  const train = W.group({ id: 'train', pos: [-8, 0, ZR] });
  const loco = W.group({ parent: train });
  W.box({ parent: loco, pos: [0, 0.34, 0], size: [3.4, 0.5, 1.5], color: '#3d4a5c' });
  W.box({ parent: loco, pos: [1.5, 0.84, 0], size: [1.2, 0.9, 1.4], color: '#2f3a4a' });
  W.box({ parent: loco, pos: [1.55, 1.28, 0.55], size: [0.9, 0.28, 0.1], color: '#ffe9a8', emissive: '#ffe9a8' });
  W.cylinder({ parent: loco, pos: [-0.6, 0.36, 0], r: 0.26, h: 1.4, rot: [0, 0, 90], color: '#c8503a', sides: 12 });
  for (const x of [-1.1, 0.2, 1.4]) for (const z of [-0.62, 0.62]) {
    W.cylinder({ parent: loco, pos: [x, 0.26, z], r: 0.26, h: 0.14, rot: [90, 0, 0], color: '#22262e', sides: 12 });
  }
  for (let i = 0; i < 3; i++) {
    const wg = W.group({ parent: train, pos: [-4.2 - i * 3.6, 0, 0], id: i === 2 ? 'gerbong' : undefined });
    W.box({ parent: wg, pos: [0, 0.42, 0], size: [3.2, 0.7, 1.45], color: i === 2 ? '#7a5a3a' : '#8a6a44' });
    W.box({ parent: wg, pos: [0, 0.78, 0], size: [3.3, 0.1, 1.5], color: '#5c4429' });
    for (const x of [-1.1, 1.1]) for (const z of [-0.6, 0.6]) {
      W.cylinder({ parent: wg, pos: [x, 0.24, z], r: 0.24, h: 0.12, rot: [90, 0, 0], color: '#22262e', sides: 10 });
    }
    if (i === 2) {
      wg.update = (t, o) => {
        const k = S.tween(t, at('terangkat') - 0.2, at('keluar') + 1.2, 0, 1, 'inOutQuad');
        o.rot = [0, 0, -10 * k];
        o.pos = [-4.2 - i * 3.6, -0.2 * k, -1.0 * k];
      };
      W.updaters.push(wg);
    }
  }
  train.update = (t, o) => { const k = Math.min(1, Math.max(0, t / 11.5)); o.pos = [-8 + 19.4 * k, 0, ZR]; };
  W.updaters.push(train);

  // debu saat gerbong keluar jalur
  W.particles({
    origin: [0.4, 0.3, ZR - 0.9], spread: [2.4, 0.6, 0.8], count: 46, velocity: [0.4, 1.2, 0.2],
    gravity: -1.4, life: 1.9, size: 0.24, color: 'rgba(196,178,142,0.55)', kind: 'dot',
    start: at('keluar') - 0.2, loop: false,
  });

  // dua pekerja berlari ke arah gerbong setelah kejadian
  for (const [i, x0] of [[0, -6.5], [1, -8.0]].entries()) {
    const w = W.character({
      id: `w${i}`, pos: [x0[1], 0, ZR - 2.2], yaw: 90, height: 1.7,
      style: i === 0
        ? { shirt: '#7f9ab5', hat: 'helmet', hatColor: '#e8e8ee', hair: 'buzz', skin: '#d9a976' }
        : { shirt: '#5f7f6a', hair: 'curly', hairColor: '#241a12', skin: '#eabf95', beard: 'stubble' },
    });
    w.act([{ t: 0, pose: 'idle' }, { t: at('korban') - 0.6, pose: 'run' }]);
    w.move([
      { t: at('korban') - 0.6, v: [x0[1], 0, ZR - 2.2] },
      { t: duration, v: [x0[1] + 6.0, 0, ZR - 2.2], ease: 'linear' },
    ]);
    w.face([{ t: 0, eyes: 'normal', mouth: 'flat' }, { t: at('korban') - 0.4, eyes: 'wide', mouth: 'o', brows: 'worried' }]);
  }

  // Kamera: kereta datang → rel melengkung → gerbong terangkat & keluar → suasana setelahnya
  cam.at(0, { pos: [0.0, 3.6, 10.6], target: [0.5, 0.8, 1.0], fov: 45 });
  cam.at(at('melaju') - 0.2, { pos: [1.2, 3.0, 9.2], target: [2.2, 0.9, 1.0], fov: 44, ease: 'inOutSine' });
  cam.at(at('sebelah') + 0.2, { pos: [2.2, 0.85, 1.2], target: [2.6, 0.22, ZL + 0.4], fov: 44, ease: 'inOutCubic' });
  cam.hold(at('sebelah') + 0.25, 0.2);
  cam.at(at('ular') + 0.2, { pos: [4.4, 0.8, 0.2], target: [3.4, 0.22, ZL + 0.3], fov: 42, ease: 'inOutCubic' });
  cam.at(at('terangkat') + 0.1, { pos: [3.8, 2.1, 6.6], target: [2.4, 0.9, 1.0], fov: 44, ease: 'inOutCubic' });
  cam.shake(at('keluar'), 1.2, 0.05);
  cam.at(at('keluar') + 0.4, { pos: [5.2, 2.2, 7.4], target: [0.6, 0.9, 0.8], fov: 44, ease: 'inOutCubic' });
  cam.at(at('korban') + 0.2, { pos: [3.4, 1.9, 6.0], target: [-0.2, 1.0, 0.9], fov: 43, ease: 'inOutCubic' });
  cam.at(at('ditutup') - 0.4, { pos: [-1.0, 3.2, 9.6], target: [0.6, 0.8, 0.8], fov: 46, ease: 'inOutSine' });
  cam.at(duration, { pos: [0.4, 2.8, 8.4], target: [0.9, 0.7, 0.8], fov: 45 });
}
