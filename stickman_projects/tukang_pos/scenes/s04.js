// S04 — Suatu pagi tidak ada jawaban. Dia menunggu. Lalu menelepon ambulans.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#8fa8bf', bottom: '#d8e2ea' },
    ambient: 0.72,
    sunDir: [-0.3, 0.8, 0.4],
    lightColor: '#e8eef5',
    shadow: 0.24,
  },
  grade: { tint: '#4a5a72', amount: 0.14, vignette: 0.3 },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  props.ground(W, { color: '#6fae55', hillColor: '#5d9a48' });
  W.plane({ pos: [0, 0.012, 1.3], size: [16, 2.6], color: '#cfc6b0', seg: 2, outline: false });
  props.house(W, { pos: [0, 0, -3], w: 6, d: 4.5, doorX: 0.2, door: '#b7553f', color: '#c3cddc', roof: '#8d4a38' });
  props.bush(W, { pos: [-2.4, 0, -0.6], color: '#48953f' });
  props.lampPost(W, { pos: [3.4, 0, 0.9], h: 3.0 });

  const pos = W.character({
    id: 'pos', pos: [0.2, 0, -0.15], yaw: 176, height: 1.68,
    style: { shirt: '#2f6fb6', hat: 'cap', hatColor: '#1f4c86', hair: 'short', skin: '#e8b98f' },
  });
  const tPhone = Math.max(1.2, at('ambulans') - 0.3);
  pos.act([
    { t: 0, pose: 'reach', blend: 0 },
    { t: 0.5, pose: 'idle', blend: 0.2 },
    { t: at('menunggu') - 0.2, pose: 'think', blend: 0.3 },
    { t: tPhone, pose: 'holdUp', blend: 0.25 },
    { t: tPhone + 0.6, pose: 'idle', blend: 0.25 },
  ]);
  pos.reach([{ hand: 'R', target: [0.2, 1.15, -0.66], from: 0.05, to: 0.45 }]);
  pos.turn([{ t: 0, v: 176 }, { t: at('jawaban') + 0.2, v: 22 }]);
  pos.face([
    { t: 0, eyes: 'normal', mouth: 'flat' },
    { t: at('jawaban') + 0.1, eyes: 'wide', mouth: 'flat', brows: 'raised', look: [-0.1, 0] },
    { t: at('menunggu'), eyes: 'half', mouth: 'frown', brows: 'worried', look: [-0.2, 0] },
    { t: tPhone, eyes: 'wide', mouth: 'o', brows: 'worried' },
  ]);

  // telepon di tangan kanan
  const phone = W.sprite({
    size: [0.07, 0.13], anchor: 'center',
    draw: (ctx) => {
      ctx.fillStyle = '#20242c'; ctx.fillRect(-0.035, -0.065, 0.07, 0.13);
      ctx.fillStyle = '#9fe4ff'; ctx.fillRect(-0.028, -0.055, 0.056, 0.1);
    },
  });
  W.attach(phone, pos, { hand: 'R', from: tPhone, to: duration });

  // ambulans masuk dari kiri
  const amb = W.group({ id: 'ambulans', pos: [-9, 0, 0.9] });
  W.box({ parent: amb, pos: [0, 0.28, 0], size: [2.4, 1.5, 1.15], color: '#f2f4f7' });
  W.box({ parent: amb, pos: [1.45, 0.28, 0], size: [0.6, 0.95, 1.1], color: '#f2f4f7' });
  W.box({ parent: amb, pos: [1.5, 0.85, 0.42], size: [0.5, 0.4, 0.06], color: '#28405c' });
  W.box({ parent: amb, pos: [-0.1, 0.9, 0.59], size: [1.5, 0.5, 0.03], color: '#28405c' });
  W.sprite({ mode: 'fixed', parent: amb, pos: [0.1, 1.0, 0.62], size: [0.42, 0.42], draw: (ctx) => {
    ctx.fillStyle = '#d33c3c'; ctx.fillRect(-0.06, -0.19, 0.12, 0.38); ctx.fillRect(-0.19, -0.06, 0.38, 0.12);
  } });
  for (const z of [-0.5, 0.5]) for (const x of [-0.75, 1.5]) {
    W.cylinder({ parent: amb, pos: [x, 0.3, z], r: 0.3, h: 0.16, rot: [90, 0, 0], color: '#22262e', sides: 14 });
  }
  const beacon = W.box({ parent: amb, pos: [1.4, 1.24, 0], size: [0.5, 0.16, 0.5], color: '#3f6cff', emissive: '#3f6cff' });
  const glow = W.light({ parent: amb, pos: [1.4, 1.4, 0], color: '#5b86ff', radius: 2.6, intensity: 0.9 });
  amb.update = (t, o) => { o.pos = [-9 + S.tween(t, tPhone + 0.15, duration, 0, 8.0, 'outCubic'), 0, 0.9]; };
  W.updaters.push(amb);
  glow.update = (t, o) => { o.intensity = 0.55 + 0.6 * (Math.sin(t * 9) * 0.5 + 0.5); };
  W.updaters.push(glow);
  beacon.update = (t, o) => { o.emissive = Math.sin(t * 9) > 0 ? '#3f6cff' : '#ffffff'; };
  W.updaters.push(beacon);

  // Kamera: wajah cemas → tunggu → ambulans datang (wide)
  cam.shot(0, { target: { obj: 'pos', offset: [0, 1.22, 0] }, yaw: 14, pitch: 5, dist: 2.6, fov: 43 });
  cam.shot(at('jawaban'), { target: { obj: 'pos', offset: [0, 1.22, 0] }, yaw: 6, pitch: 3, dist: 2.0, fov: 41, ease: 'inOutCubic' });
  cam.hold(at('jawaban'), 0.25);
  cam.shot(at('menunggu'), { target: { obj: 'pos', offset: [0, 1.2, 0] }, yaw: -4, pitch: 3, dist: 1.85, fov: 40 });
  cam.shot(tPhone + 0.3, { target: { obj: 'pos', offset: [0, 1.2, 0] }, yaw: 10, pitch: 4, dist: 2.3, fov: 42, ease: 'outCubic' });
  cam.shot(duration, { target: [0.4, 1.1, -0.3], yaw: 26, pitch: 8, dist: 6.2, fov: 46, ease: 'inOutCubic' });
}
