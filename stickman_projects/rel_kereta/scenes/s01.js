// S01 — "Setahun lalu…" Suasana kerja: dua orang mengangkat rel, si pekerja muda memaku bantalan.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#8fc4e8', bottom: '#f6ecd6' },
    ambient: 0.9,
    sunDir: [-0.45, 0.8, 0.35],
    lightColor: '#fff3dc',
    shadow: 0.24,
  },
  grade: { vignette: 0.24, light: { at: [0.2, 0.1], color: 'rgba(255,236,190,0.2)' } },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const Z = 0;
  props.ground(W, { color: '#c9b98a', hillColor: '#ac9b6d' });
  W.plane({ pos: [0, 0.01, Z], size: [44, 4.4], color: '#9c9282', seg: 2, outline: false });
  for (let i = -14; i <= 14; i++) W.box({ pos: [i * 1.15, 0.02, Z], size: [0.3, 0.17, 2.6], color: '#6b5138' });
  for (const dz of [-0.76, 0.76]) W.box({ pos: [0, 0.19, Z + dz], size: [40, 0.1, 0.13], color: '#b9bec6', mat: 'steel' });

  // tumpukan batu kricak + gerobak alat + tiang sinyal
  W.cylinder({ pos: [3.6, 0, Z + 2.2], r: 0.7, rTop: 0.35, h: 0.5, color: '#8b8272', sides: 12 });
  W.box({ pos: [2.6, 0, Z + 2.4], size: [1.1, 0.5, 0.6], color: '#6d7a52' });
  W.cylinder({ pos: [2.3, 0.6, Z + 2.4], r: 0.14, h: 0.34, color: '#8a6a3f', sides: 10 });
  W.cylinder({ pos: [-4.4, 0, Z + 2.8], r: 0.09, h: 2.6, color: '#4a4a4e', sides: 8 });
  W.box({ pos: [-4.4, 2.6, Z + 2.8], size: [0.5, 0.3, 0.12], color: '#c8503a', emissive: '#c8503a' });

  // dua pekerja mengangkat potongan rel
  const wA = W.character({
    id: 'wA', pos: [3.4, 0, Z - 3.4], yaw: 346, height: 1.72,
    style: { shirt: '#7f9ab5', hat: 'helmet', hatColor: '#e8e8ee', hair: 'buzz', skin: '#d9a976' },
  });
  const wB = W.character({
    id: 'wB', pos: [2.1, 0, Z - 3.6], yaw: 356, height: 1.66,
    style: { shirt: '#5f7f6a', hair: 'curly', hairColor: '#241a12', skin: '#eabf95', beard: 'stubble' },
  });
  // potongan rel beristirahat di tanah, dua pekerja menonton sambil berhenti
  W.box({ pos: [3.6, 0.09, Z - 4.2], size: [2.6, 0.12, 0.14], color: '#b9bec6', mat: 'steel' });
  wA.act([{ t: 0, pose: 'handsHips', blend: 0 }, { t: 3.6, pose: 'stand', blend: 0.4 }]);
  wA.face([{ t: 0, eyes: 'normal', mouth: 'flat' }, { t: 3.6, eyes: 'normal', mouth: 'smile' }]);
  wB.act([{ t: 0, pose: 'idle', blend: 0 }, { t: 3.6, pose: 'handsHips', blend: 0.4 }]);
  wB.face([{ t: 0, eyes: 'half', mouth: 'flat' }, { t: 3.6, eyes: 'normal', mouth: 'smile' }]);

  // si pekerja muda memaku
  const hero = W.character({
    id: 'hero', pos: [-0.4, 0, Z - 1.0], yaw: 26, height: 1.7,
    style: { shirt: '#f2a33c', hat: 'helmet', hatColor: '#f2c230', hair: 'short', skin: '#e8b98f', beard: 'stubble' },
  });
  hero.act([
    { t: 0, pose: 'crouch', blend: 0 },
    { t: 1.4, pose: 'work', speed: 1.7, blend: 0.3 },
    { t: 5.2, pose: 'crouch', blend: 0.3 },
  ]);
  hero.face([
    { t: 0, eyes: 'normal', mouth: 'flat', look: [0, -0.5] },
    { t: 1.4, eyes: 'half', mouth: 'flat', brows: 'worried' },
    { t: 5.2, eyes: 'normal', mouth: 'smile' },
  ]);
  // palu di tangan kanan
  const hammer = W.sprite({
    size: [0.34, 0.34], anchor: 'center',
    draw(ctx) {
      ctx.save();
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 0.05; ctx.beginPath();
      ctx.moveTo(0, 0.28); ctx.lineTo(0, -0.1); ctx.stroke();
      ctx.fillStyle = '#4a4f58'; ctx.strokeStyle = '#22262e'; ctx.lineWidth = 0.022;
      ctx.beginPath(); ctx.rect(-0.15, -0.26, 0.3, 0.15); ctx.fill(); ctx.stroke();
      ctx.restore();
    },
  });
  W.attach(hammer, hero, { hand: 'R', from: 0.4, to: 5.4 });

  // percikan tiap pukulan
  for (const ts of [2.0, 2.6, 3.2, 3.8, 4.4]) {
    W.particles({
      origin: [-0.55, 0.22, Z - 0.95], spread: [0.1, 0.05, 0.08], count: 8,
      velocity: [0.5, 1.2, 0.3], gravity: -4, life: 0.4, size: 0.05, color: 'rgba(255,214,120,0.95)',
      kind: 'streak', start: ts, loop: false,
    });
  }

  // Kamera: lebar lokasi → angkat rel → close palu → wajah
  cam.at(0, { pos: [4.6, 2.9, 11.5], target: [1.4, 1.0, 0.6], fov: 46 });
  cam.at(1.6, { pos: [2.6, 2.2, 8.2], target: [1.2, 1.1, -0.4], fov: 44, ease: 'inOutSine' });
  cam.at(3.7, { pos: [1.4, 1.35, 2.9], target: [-0.45, 0.6, -0.9], fov: 42, ease: 'inOutCubic' });
  cam.hold(3.8, 0.25);
  cam.at(5.4, { pos: [0.35, 1.5, 2.4], target: [-0.5, 1.28, -0.95], fov: 40, ease: 'outCubic' });
  cam.at(duration, { pos: [1.1, 1.75, 3.4], target: [-0.4, 1.12, -0.9], fov: 42 });
}
