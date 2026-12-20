// S02 — Langkah Budi berhenti, ada suara dari dapur.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#040a1e', bottom: '#132347' },
    ambient: 0.82,
    lightColor: '#93a6f0',
    sunDir: [0.2, 0.85, 0.4],
    shadow: 0.34,
    fog: { color: '#0d1734', near: 10, far: 30, max: 0.5 },
  },
  grade: { tint: '#1f3468', amount: 0.16, vignette: 0.46 },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const r = props.room(W, { w: 7, d: 6, h: 3.1, wall: '#28304a', floor: '#221d2b', rug: '#372c46' });
  const door = props.doorOn(W, r.back, { x: 1.1, color: '#161c33' });
  props.windowOn(W, r.back, { x: -2.0, y: 1.3, size: [1.1, 1.0], sky: ['#0a1230', '#20335f'], curtain: '#2c3760', moon: true });
  props.fridge(W, { pos: [-2.7, 0, -2.5], rotY: 90 });

  // celah cahaya dari pintu dapur yang terbuka sedikit
  W.box({ pos: [1.1, 0, -2.92], size: [0.06, 2.0, 0.05], color: '#ffd79a', emissive: '#ffd79a', opacity: 0.9 });
  W.light({ pos: [1.15, 1.1, -2.8], color: '#ffcf8a', radius: 1.4, intensity: 0.5 });

  const tStop = Math.max(0.35, at('langkahnya') - 0.15);
  const budi = W.character({
    id: 'budi', pos: [-1.5, 0, 1.3], yaw: 70,
    style: { shirt: '#2fa39a', hair: 'short', hairColor: '#2b2118', skin: '#f0c9a5' },
  });
  budi.act([
    { t: 0, pose: 'walk' },
    { t: tStop, pose: 'stand', blend: 0.25 },
    { t: at('dapur') - 0.4, pose: 'scared', blend: 0.3 },
  ]);
  budi.move([{ t: 0, v: [-1.5, 0, 1.3] }, { t: tStop, v: [-0.5, 0, 0.2], ease: 'outSine' }]);
  budi.turn([{ t: 0, v: 70 }, { t: tStop + 0.15, v: 18 }]);
  budi.face([
    { t: 0, eyes: 'normal', mouth: 'flat' },
    { t: tStop + 0.2, eyes: 'wide', mouth: 'o', brows: 'worried', look: [1, 0] },
    { t: at('dapur') - 0.3, eyes: 'wide', mouth: 'wavy', brows: 'worried', look: [1, -0.2] },
  ]);

  // Kamera handheld: ikut dari samping → tahan → dorong ke wajah
  cam.shot(0, { target: budi, yaw: -36, pitch: 6, dist: 3.8, fov: 45 });
  cam.shot(tStop + 0.35, { target: budi, yaw: -12, pitch: 4, dist: 3.1, fov: 43 });
  cam.hold(tStop + 0.4, 0.3);
  cam.shot(at('dapur') - 0.3, { target: { obj: 'budi', offset: [0, 1.2, 0] }, yaw: 4, pitch: 3, dist: 2.5, fov: 41, ease: 'inOutCubic' });
  cam.shot(duration, { target: { obj: 'budi', offset: [0, 1.25, 0] }, yaw: -6, pitch: 2, dist: 2.05, fov: 40 });
  cam.shake(at('suara'), 0.35, 0.03);
}
