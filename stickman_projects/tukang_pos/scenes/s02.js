// S02 — Tetangga menertawakan: "Malas, kata mereka." Lalu mereka memasang kamera.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#b3d8f2', bottom: '#f0f8ff' },
    ambient: 0.86,
    sunDir: [0.4, 0.85, 0.35],
    lightColor: '#fff4dc',
    shadow: 0.2,
  },
  grade: { vignette: 0.24 },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  props.ground(W, { color: '#7cc45a', hillColor: '#68b04c' });
  W.plane({ pos: [0, 0.012, 1.4], size: [16, 2.6], color: '#d9cdb4', seg: 2, outline: false });
  const house = props.house(W, { pos: [0.4, 0, -3], w: 6, d: 4.5, doorX: 1.2, door: '#b7553f', color: '#d2dae7', roof: '#9a4f3b' });
  props.tree(W, { pos: [3.8, 0, -1.0], h: 3.2, color: '#4fae4a' });

  W.box({ pos: [-2.6, 0, 0.2], size: [1.5, 0.06, 0.06], color: '#3a4150' });

  const tCam = Math.max(1.0, at('kamera'));
  const tLaugh = Math.max(0.4, at('malas'));

  // dua tetangga
  const a = W.character({
    id: 'tA', pos: [-0.8, 0, 1.45], yaw: 16,
    style: { shirt: '#c85a3a', hair: 'buzz', skin: '#eabf95', beard: 'stubble' },
  });
  const b = W.character({
    id: 'tB', pos: [-2.0, 0, 1.75], yaw: 8, height: 1.62,
    style: { shirt: '#7a9a3a', hair: 'curly', hairColor: '#241a12', skin: '#d9a976' },
  });
  a.act([{ t: 0, pose: 'point', blend: 0 }, { t: tLaugh, pose: 'laughHard', speed: 1.0, blend: 0.2 }, { t: tCam + 0.4, pose: 'idle', blend: 0.3 }]);
  a.face([{ t: 0, eyes: 'half', mouth: 'smirk', look: [-0.9, 0] }, { t: tLaugh, eyes: 'happy', mouth: 'grin', brows: 'raised', look: [-0.8, -0.1] }, { t: tCam + 0.5, eyes: 'normal', mouth: 'flat', look: [0, 0.5] }]);
  b.act([{ t: 0, pose: 'handsHips', blend: 0 }, { t: tLaugh + 0.2, pose: 'laughHard', speed: 0.9, blend: 0.2 }, { t: tCam, pose: 'reach', blend: 0.25 }]);
  b.face([{ t: 0, eyes: 'normal', mouth: 'smile', look: [-0.7, 0] }, { t: tLaugh + 0.2, eyes: 'happy', mouth: 'grin', look: [-0.7, -0.1] }, { t: tCam, eyes: 'normal', mouth: 'flat', look: [0, 0.6] }]);

  // tukang pos lewat di latar (dia yang ditertawakan)
  const pos = W.character({
    id: 'pos', pos: [4.0, 0, 2.6], yaw: 270, height: 1.68,
    style: { shirt: '#2f6fb6', hat: 'cap', hatColor: '#1f4c86', hair: 'short', skin: '#e8b98f' },
  });
  pos.act([{ t: 0, pose: 'walk' }]);
  pos.move([{ t: 0, v: [4.0, 0, 2.6] }, { t: 4.2, v: [-4.4, 0, 2.6], ease: 'linear' }]);
  pos.show([{ t: 4.25, v: true }, { t: 4.35, v: false }]);
  pos.face([{ t: 0, eyes: 'half', mouth: 'flat' }]);

  // kamera kecil dipasang tetangga B di dinding
  const camBox = W.group({ id: 'cctv', pos: [0.2, 2.45, -0.66] });
  W.box({ parent: camBox, size: [0.2, 0.17, 0.42], color: '#ececf2' });
  W.cylinder({ parent: camBox, r: 0.07, rTop: 0.07, h: 0.07, pos: [0, 0, 0.24], rot: [90, 0, 0], color: '#20242c', sides: 10 });
  const led = W.sphere({ parent: camBox, pos: [0.06, 0.06, 0.1], r: 0.018, color: '#5cff8a', emissive: '#5cff8a' });
  camBox.update = (t, o) => { camBox.visible = t > tCam - 0.5; };
  W.updaters.push(camBox);
  led.update = (t, o) => { o.opacity = 0.35 + 0.65 * (Math.sin(t * 6) * 0.5 + 0.5); };
  W.updaters.push(led);

  // tangga kecil
  const ladder = W.group({ pos: [0.2, 0, -0.2], rot: [0, 0, 6] });
  for (let i = 0; i < 6; i++) W.box({ parent: ladder, pos: [0, 0.28 + i * 0.32, 0], size: [0.44, 0.05, 0.05], color: '#c9a06a' });
  for (const x of [-0.2, 0.2]) W.box({ parent: ladder, pos: [x, 0, 0], size: [0.05, 2.0, 0.05], color: '#b98d57' });

  // Kamera: two-shot mengejek → tilt ke kamera CCTV → kembali
  cam.shot(0, { target: [-1.3, 1.2, 1.4], yaw: 26, pitch: 6, dist: 4.0, fov: 46 });
  cam.shot(tLaugh, { target: a, yaw: 18, pitch: 4, dist: 3.0, fov: 43, ease: 'inOutCubic' });
  cam.shot(tCam + 0.35, { target: { obj: 'cctv', offset: [0, -0.15, 0] }, yaw: 8, pitch: -3, dist: 3.4, fov: 43, ease: 'outCubic' });
  cam.hold(tCam + 0.4, 0.3);
  cam.shot(duration, { target: [-1.2, 1.3, 1.1], yaw: 12, pitch: 5, dist: 3.8, fov: 45, ease: 'outCubic' });
}
