// S06 — Penutup: mandor memanggilnya ke kantor, bukan untuk memecat. Celah kecil itu sekarang ada di mana-mana.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#a9cdeb', bottom: '#f4ecd8' },
    ambient: 0.86,
    sunDir: [-0.3, 0.85, 0.4],
    lightColor: '#fff2dc',
    shadow: 0.22,
  },
  grade: { vignette: 0.24, light: { at: [0.82, 0.12], color: 'rgba(255,220,160,0.24)' } },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const r = props.room(W, { w: 6, d: 5, h: 3.0, wall: '#e3d6bd', floor: '#a98a63', rug: '#8a6a4a' });
  props.windowOn(W, r.back, { x: 1.5, y: 1.15, size: [1.8, 1.1], sky: ['#9dcbee', '#eaf6ff'], frame: '#f6f1e4' });
  props.doorOn(W, r.left, { x: 1.0, color: '#7a5a3f' });
  props.table(W, { pos: [-0.6, 0, -1.9], size: [1.7, 0.75, 0.8], color: '#8a6a48' });
  props.chair(W, { pos: [1.0, 0, -1.6], rotY: -20, color: '#7a5a3c' });
  W.box({ pos: [-0.9, 0.78, -1.95], size: [0.5, 0.03, 0.35], color: '#f2ecdd', rot: [0, 12, 0] });
  W.light({ pos: [0.2, 2.3, -0.6], color: '#ffe3b8', radius: 3.2, intensity: 0.7 });

  const tCall = Math.max(0.8, at('memecat') - 1.6);
  const hero = W.character({
    id: 'hero', pos: [-1.7, 0, -0.2], yaw: 96, height: 1.7,
    style: { shirt: '#f2a33c', hat: 'helmet', hatColor: '#f2c230', hair: 'short', skin: '#e8b98f', beard: 'stubble' },
  });
  const boss = W.character({
    id: 'boss', pos: [0.5, 0, -0.9], yaw: 262, height: 1.78,
    style: { shirt: '#3c4a5c', hat: 'cap', hatColor: '#243040', hair: 'short', skin: '#c79670', beard: 'full' },
  });
  hero.act([{ t: 0, pose: 'walk' }, { t: tCall, pose: 'stand', blend: 0.3 }, { t: at('sekarang') - 0.4, pose: 'stand', blend: 0.2 }]);
  hero.move([{ t: 0, v: [-1.7, 0, -0.2] }, { t: tCall, v: [-0.6, 0, -0.45], ease: 'inOutSine' }]);
  hero.face([{ t: 0, eyes: 'normal', mouth: 'flat' }, { t: tCall + 0.3, eyes: 'wide', mouth: 'flat', brows: 'raised' }, { t: at('sekarang') - 0.2, eyes: 'normal', mouth: 'smile' }]);
  boss.act([{ t: 0, pose: 'idle' }, { t: tCall + 0.2, pose: 'reach', blend: 0.3 }, { t: at('sekarang') - 0.4, pose: 'idle', blend: 0.3 }]);
  boss.face([{ t: 0, eyes: 'normal', mouth: 'flat', brows: 'sad' }, { t: tCall + 0.3, eyes: 'normal', mouth: 'smile', brows: 'flat' }, { t: at('sekarang') - 0.2, eyes: 'happy', mouth: 'grin' }]);

  // jabat tangan
  const hand = [-0.05, 1.02, -0.62];
  hero.reach([{ hand: 'R', target: hand, from: tCall + 0.35, to: at('sekarang') - 0.3 }]);
  boss.reach([{ hand: 'R', target: hand, from: tCall + 0.35, to: at('sekarang') - 0.3 }]);

  // kereta lewat di luar jendela
  const train = W.box({ pos: [-14, 0.9, -3.6], size: [5.0, 1.2, 0.5], color: '#4a5a6c' });
  train.update = (t, o) => { o.pos = [-14 + S.tween(t, 0, duration, 0, 30, 'linear'), 0.9, -3.6]; };
  W.updaters.push(train);

  // Kamera (posisi eksplisit, lebih lebar agar dua tokoh utuh)
  cam.at(0, { pos: [0.9, 2.1, 5.4], target: [-0.4, 1.15, -0.7], fov: 46 });
  cam.at(tCall + 0.4, { pos: [0.5, 1.95, 4.6], target: [-0.2, 1.1, -0.6], fov: 44, ease: 'inOutSine' });
  cam.hold(tCall + 0.45, 0.3);
  cam.at(at('sekarang') + 0.3, { pos: [0.0, 1.8, 3.8], target: [-0.05, 1.05, -0.62], fov: 42, ease: 'outCubic' });
  cam.at(at('celah'), { pos: [1.5, 1.95, 3.6], target: [1.5, 1.15, -2.2], fov: 43, ease: 'inOutCubic' });
  cam.at(duration, { pos: [1.7, 1.75, 3.1], target: [1.5, 1.2, -2.2], fov: 42, ease: 'outCubic' });
}
